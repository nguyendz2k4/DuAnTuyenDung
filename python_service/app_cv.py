"""CV AI API. Run: python app_cv.py (see README.md for configuration)."""

import hmac
import json
import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException

from ai_service import GeminiService, ServiceError
from cv_review import MAX_FILE_BYTES, extract_document, review_document
from paid_usage import MONTHLY_LIMIT, reserve_paid_call
from schemas import (AdvancedCVData, CareerChatRequest, CVData, CVDraftRequest,
                     GenerateSkillQuizRequest, ReviewExtractInput, ReviewInput, RewriteRequest,
                     SkillQuizEvaluationRequest, SupportChatRequest)


HYDROGEN_MODEL = "gemini-4-hydrogen"
DEFAULT_MODEL = "gemini-3.1-flash-lite"
PAID_MODELS = {
    DEFAULT_MODEL, "gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash",
    HYDROGEN_MODEL, "gemini-4-argon", "gemini-4-neon",
}


def create_app(config=None):
    load_dotenv(Path(__file__).with_name(".env"), override=False)
    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.config.from_mapping(
        GEMINI_API_KEY=os.getenv("GEMINI_API_KEY", "").strip(),
        GEMINI_MODEL=os.getenv("GEMINI_MODEL", DEFAULT_MODEL).strip(),
        GEMINI_TIMEOUT_MS=int(os.getenv("GEMINI_TIMEOUT_MS", "75000")),
        GEMINI_HYDROGEN_ENABLED=os.getenv("GEMINI_HYDROGEN_ENABLED", "").strip().lower() == "true",
        GEMINI_DEMO_ENABLED=os.getenv("GEMINI_DEMO_ENABLED", "").strip().lower() == "true",
        GEMINI_PAID_ENABLED=os.getenv("GEMINI_PAID_ENABLED", "").strip().lower() == "true",
        GEMINI_PAID_API_KEY=os.getenv("GEMINI_PAID_API_KEY", "").strip(),
        GEMINI_CV_MODEL=os.getenv("GEMINI_CV_MODEL", DEFAULT_MODEL).strip(),
        GEMINI_REVIEW_MODEL=os.getenv("GEMINI_REVIEW_MODEL", DEFAULT_MODEL).strip(),
        GEMINI_PAID_QUOTA_DB=os.getenv("GEMINI_PAID_QUOTA_DB") or Path(app.instance_path) / "gemini-paid-usage.sqlite3",
        GEMINI_MONTHLY_REQUEST_LIMIT=int(os.getenv("GEMINI_MONTHLY_REQUEST_LIMIT", str(MONTHLY_LIMIT))),
        AI_INTERNAL_TOKEN=os.getenv("AI_INTERNAL_TOKEN", "").strip(),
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
    if app.config["GEMINI_MONTHLY_REQUEST_LIMIT"] < 1:
        raise ValueError("GEMINI_MONTHLY_REQUEST_LIMIT phải lớn hơn 0.")

    CORS(app, resources={r"/(?:api/.*|health)": {
        "origins": [origin.strip() for origin in app.config["CV_ALLOWED_ORIGINS"].split(",") if origin.strip()],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
    }})
    legacy_key = app.config["GEMINI_API_KEY"]
    paid_key = app.config["GEMINI_PAID_API_KEY"]
    legacy_model = app.config["GEMINI_MODEL"]
    public_model = legacy_model.lower().removeprefix("models/")
    if (legacy_key == paid_key or (app.config["GEMINI_PAID_ENABLED"] and not paid_key)
            or public_model.startswith(("gemini-4-argon", "gemini-4-neon", "gemini-4-carbon"))):
        legacy_key = ""
    timeout = app.config["GEMINI_TIMEOUT_MS"]
    app.extensions["cv_ai"] = GeminiService(legacy_key, legacy_model, timeout)

    def internal_service(model):
        if app.config["GEMINI_PAID_ENABLED"]:
            if model not in PAID_MODELS or not paid_key:
                raise ServiceError("ai_not_configured", "Hãy kiểm tra GEMINI_PAID_API_KEY và model trong cấu hình máy chủ.", 503)
            api_key = paid_key
        else:
            demo = model in (DEFAULT_MODEL, HYDROGEN_MODEL) and app.config["GEMINI_DEMO_ENABLED"]
            hydrogen = model == HYDROGEN_MODEL and app.config["GEMINI_HYDROGEN_ENABLED"]
            api_key = app.config["GEMINI_API_KEY"]
            if not (demo or hydrogen) or not api_key or api_key == paid_key:
                raise ServiceError("ai_not_configured", "Model AI cho chức năng này chưa được kích hoạt.", 503)
        return GeminiService(api_key, model, timeout,
                             lambda: reserve_paid_call(app.config["GEMINI_PAID_QUOTA_DB"],
                                                       app.config["GEMINI_MONTHLY_REQUEST_LIMIT"]))

    app.extensions["create_application_reviewer"] = lambda: internal_service(app.config["GEMINI_REVIEW_MODEL"])

    def career_service():
        if request.path.startswith("/internal/") and app.config["GEMINI_PAID_ENABLED"]:
            return internal_service(app.config["GEMINI_MODEL"])
        return app.extensions["cv_ai"]

    def validate(schema, body):
        try:
            return schema.model_validate(body)
        except ValidationError as error:
            # Locations help the editor identify invalid fields, without echoing PII.
            fields = sorted({".".join(map(str, item["loc"])) or "body" for item in error.errors()})
            raise ServiceError("invalid_request", "Dữ liệu không hợp lệ ở: " + ", ".join(fields), 400) from None

    def parse_body(schema):
        if not request.is_json:
            raise ServiceError("unsupported_media_type", "Gửi dữ liệu dưới dạng application/json.", 415)
        body = request.get_json()
        if not isinstance(body, dict):
            raise ServiceError("invalid_request", "Dữ liệu phải là một JSON object.", 400)
        return validate(schema, body)

    @app.before_request
    def protect_internal_ai():
        if request.path.startswith("/internal/"):
            expected = app.config["AI_INTERNAL_TOKEN"]
            supplied = request.headers.get("X-AI-Internal-Token", "")
            if not expected:
                raise ServiceError("ai_not_configured", "Chưa cấu hình kết nối AI nội bộ.", 503)
            if not hmac.compare_digest(supplied.encode(), expected.encode()):
                raise ServiceError("forbidden", "Yêu cầu AI nội bộ không hợp lệ.", 403)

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
        if error.code == 413 and request.endpoint in {"internal_application_extract", "internal_application_review"}:
            messages[413] = ("request_too_large", "CV hoặc dữ liệu tiêu chí vượt quá giới hạn tải lên.")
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

    @app.post("/internal/cv/analyze")
    def internal_cv_analyze():
        service = internal_service(app.config["GEMINI_CV_MODEL"])
        cv = parse_body(AdvancedCVData)
        analysis = service.analyze(cv, cv.jobDescription)
        return jsonify(status="success", analysis=analysis.model_dump())

    @app.post("/internal/cv/rewrite")
    def internal_cv_rewrite():
        service = internal_service(app.config["GEMINI_CV_MODEL"])
        payload = parse_body(RewriteRequest)
        result = service.improve(payload)
        return jsonify(status="success", data={"original_text": payload.text, **result.model_dump()})

    @app.post("/internal/cv/draft")
    def internal_cv_draft():
        service = internal_service(app.config["GEMINI_CV_MODEL"])
        result = service.draft(parse_body(CVDraftRequest))
        return jsonify(status="success", data=result.model_dump())

    def application_document(schema, **fields):
        request.max_content_length = MAX_FILE_BYTES + 1024 * 1024
        if request.mimetype != "multipart/form-data":
            raise ServiceError("unsupported_media_type", "Gửi CV dưới dạng multipart/form-data.", 415)
        file = request.files.get("file")
        if file is None:
            raise ServiceError("invalid_request", "Thiếu tệp CV cần đối chiếu.", 400)
        try:
            body = {name: json.loads(request.form.get(name, default)) for name, default in fields.items()}
        except (json.JSONDecodeError, RecursionError):
            raise ServiceError("invalid_request", "Tiêu chí hoặc dữ liệu ẩn danh không hợp lệ.", 400) from None
        return file, validate(schema, body)

    @app.post("/internal/applications/extract")
    def internal_application_extract():
        file, payload = application_document(ReviewExtractInput, redactions="[]")
        return jsonify(status="success", data=extract_document(file, payload))

    @app.post("/internal/applications/review")
    def internal_application_review():
        service = app.extensions["create_application_reviewer"]()
        file, payload = application_document(ReviewInput, criteria="", redactions="[]", job_context="{}")
        return jsonify(status="success", data=review_document(service, file, payload))

    @app.post("/api/ai/generate-skill-quiz")
    @app.post("/internal/career/generate-skill-quiz")
    def generate_skill_quiz():
        result = career_service().generate_skill_quiz(parse_body(GenerateSkillQuizRequest))
        return jsonify(status="success", data=result.model_dump())

    @app.post("/api/ai/evaluate-skill-quiz")
    @app.post("/internal/career/evaluate-skill-quiz")
    def evaluate_skill_quiz():
        result = career_service().evaluate_skill_quiz(parse_body(SkillQuizEvaluationRequest))
        return jsonify(status="success", data=result.model_dump())

    @app.post("/api/ai/career-chat")
    @app.post("/internal/career/career-chat")
    def career_chat():
        result = career_service().career_orientation_chat(parse_body(CareerChatRequest))
        return jsonify(status="success", data=result.model_dump())

    @app.post("/internal/support/chat")
    @app.post("/internal/support/guest-chat")
    def support_chat():
        payload = parse_body(SupportChatRequest)
        service = career_service() if request.path == "/internal/support/chat" else app.extensions["cv_ai"]
        if request.path == "/internal/support/guest-chat" and not service.api_key:
            question = payload.message.casefold()
            if any(word in question for word in ("lừa đảo", "đặt cọc", "thu phí", "nạp tiền", "an toàn")):
                advice = "Nếu bên tuyển dụng yêu cầu chuyển tiền để giữ suất phỏng vấn, hãy dừng thanh toán. Lưu lại tin đăng và yêu cầu thu tiền để gửi cho chuyên viên kiểm tra."
            elif any(word in question for word in ("phản hồi", "đã nộp", "đã ứng tuyển")):
                advice = "Mở Việc làm đã ứng tuyển để kiểm tra hồ sơ đã gửi và ngày nộp. Nếu đã qua ngày hẹn phản hồi, hãy nhắn một lần, nêu tên vị trí, ngày ứng tuyển và hỏi về bước tiếp theo."
            elif any(word in question for word in ("cv", "hồ sơ", "kinh nghiệm")):
                advice = "Chọn một yêu cầu quan trọng trong tin tuyển dụng và đưa ví dụ chứng minh lên gần đầu CV. Bạn có thể viết “Trong [dự án], tôi dùng [công cụ] để [việc đã làm] và bàn giao [sản phẩm thực tế]”. Đồ án hoặc công việc tình nguyện cũng dùng được nếu liên quan."
            else:
                advice = "Bạn có thể gửi câu hỏi cho chuyên viên qua nút hỗ trợ trực tiếp."
            return jsonify(status="success", data={"message": advice + "\n\nĐăng nhập để nhận tư vấn AI theo tình huống và trao đổi tiếp."})
        return jsonify(status="success", data={"message": service.support_chat(payload).message})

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
            gemini_key_set=bool(legacy_key),
            paid_enabled=app.config["GEMINI_PAID_ENABLED"],
            paid_key_set=bool(paid_key),
            model=app.config["GEMINI_MODEL"],
            cv_model=app.config["GEMINI_CV_MODEL"],
            review_model=app.config["GEMINI_REVIEW_MODEL"],
        )

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=app.config["PORT"], debug=False)
