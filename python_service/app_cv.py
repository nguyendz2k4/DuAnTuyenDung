"""CV AI API. Run: python app_cv.py (see README.md for configuration)."""

import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException

from ai_service import GeminiService, ServiceError
from schemas import (CVData, RewriteRequest, GenerateSkillQuizRequest,
                     SkillQuizEvaluationRequest, CareerChatRequest)


def create_app(config=None):
    load_dotenv(Path(__file__).with_name(".env"), override=False)
    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.config.from_mapping(
        GEMINI_API_KEY=os.getenv("GEMINI_API_KEY", "").strip(),
        GEMINI_MODEL=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip(),
        GEMINI_TIMEOUT_MS=int(os.getenv("GEMINI_TIMEOUT_MS", "45000")),
        CV_ALLOWED_ORIGINS=os.getenv(
            "CV_ALLOWED_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001,http://localhost:5173,http://127.0.0.1:5173",
        ),
        MAX_CONTENT_LENGTH=2 * 1024 * 1024,
        PORT=int(os.getenv("PORT", "5000")),
    )
    if config:
        app.config.update(config)
    if not app.config["GEMINI_MODEL"] or app.config["GEMINI_TIMEOUT_MS"] <= 0:
        raise ValueError("GEMINI_MODEL phải có giá trị và GEMINI_TIMEOUT_MS phải lớn hơn 0.")
    if not 1 <= app.config["PORT"] <= 65535:
        raise ValueError("PORT phải nằm trong khoảng 1–65535.")

    CORS(app, resources={r"/(?:api/.*|health)": {
        "origins": [origin.strip() for origin in app.config["CV_ALLOWED_ORIGINS"].split(",") if origin.strip()],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
    }})
    app.extensions["cv_ai"] = GeminiService(
        app.config["GEMINI_API_KEY"], app.config["GEMINI_MODEL"], app.config["GEMINI_TIMEOUT_MS"],
    )

    def parse_body(schema):
        if not request.is_json:
            raise ServiceError("unsupported_media_type", "Gửi dữ liệu dưới dạng application/json.", 415)
        body = request.get_json()
        if not isinstance(body, dict):
            raise ServiceError("invalid_request", "Dữ liệu phải là một JSON object.", 400)
        try:
            return schema.model_validate(body)
        except ValidationError as error:
            # Locations help the editor identify invalid fields, without echoing PII.
            fields = sorted({".".join(map(str, item["loc"])) or "body" for item in error.errors()})
            raise ServiceError("invalid_request", "Dữ liệu không hợp lệ ở: " + ", ".join(fields), 400) from None

    @app.after_request
    def prevent_cv_caching(response):
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.errorhandler(ServiceError)
    def service_error(error):
        return jsonify(status="error", code=error.code, message=error.message), error.status

    @app.errorhandler(HTTPException)
    def http_error(error):
        messages = {
            400: ("invalid_json", "JSON không hợp lệ."),
            413: ("request_too_large", "Dữ liệu vượt quá giới hạn 2 MB. Hãy bỏ ảnh hoặc lịch sử chỉnh sửa khỏi request."),
            404: ("not_found", "API không tồn tại."),
            405: ("method_not_allowed", "Phương thức HTTP không được hỗ trợ."),
        }
        code, message = messages.get(error.code, ("http_error", "Không thể xử lý yêu cầu."))
        return jsonify(status="error", code=code, message=message), error.code

    @app.errorhandler(Exception)
    def unexpected_error(error):
        # Avoid logging CV contents, provider payloads, API keys or contact data.
        app.logger.error("CV service failure: %s", type(error).__name__)
        return jsonify(status="error", code="internal_error", message="Service gặp lỗi khi xử lý."), 500

    @app.post("/api/process-cv")
    def process_cv():
        cv = parse_body(CVData)
        analysis = app.extensions["cv_ai"].analyze(cv)
        return jsonify(
            status="success",
            candidate={"name": cv.fullName, "email": cv.email, "targetRole": cv.targetRole},
            analysis=analysis.model_dump(),
        )

    @app.post("/api/ai/improve-text")
    def improve_text():
        payload = parse_body(RewriteRequest)
        result = app.extensions["cv_ai"].improve(payload)
        return jsonify(status="success", data={
            "original_text": payload.text, **result.model_dump(),
        })

    @app.post("/api/ai/generate-skill-quiz")
    def generate_skill_quiz():
        result = app.extensions["cv_ai"].generate_skill_quiz(parse_body(GenerateSkillQuizRequest))
        return jsonify(status="success", data=result.model_dump())

    @app.post("/api/ai/evaluate-skill-quiz")
    def evaluate_skill_quiz():
        result = app.extensions["cv_ai"].evaluate_skill_quiz(parse_body(SkillQuizEvaluationRequest))
        return jsonify(status="success", data=result.model_dump())

    @app.post("/api/ai/career-chat")
    def career_chat():
        result = app.extensions["cv_ai"].career_orientation_chat(parse_body(CareerChatRequest))
        return jsonify(status="success", data=result.model_dump())

    @app.post("/api/generate-pdf")
    def retired_pdf():
        # The old fixed-layout ReportLab export silently rewrote user content.
        # The planned 1:1 PDF must render the editor's approved canvas instead.
        raise ServiceError(
            "pdf_export_moved",
            "Xuất PDF từ canvas CV để giữ đúng nội dung, font và bố cục. API PDF cũ đã ngừng sử dụng.",
            410,
        )

    @app.get("/health")
    def health():
        return jsonify(
            status="healthy", service="cv-ai-service", ai_provider="Google Gemini",
            gemini_key_set=bool(app.config["GEMINI_API_KEY"]),
            model=app.config["GEMINI_MODEL"],
        )

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=app.config["PORT"], debug=False)
