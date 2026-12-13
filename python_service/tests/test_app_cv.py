"""API and provider-boundary tests; no API key or network access is needed."""

import copy
import json
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import httpx
from google.genai import errors, types

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app_cv import create_app


class CVServiceTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({
            "TESTING": True,
            "GEMINI_API_KEY": "test-key-never-send",
            "GEMINI_MODEL": "test-model",
            "GEMINI_TIMEOUT_MS": 12345,
            "CV_ALLOWED_ORIGINS": "http://localhost:3000,http://127.0.0.1:5173",
        })
        self.client = self.app.test_client()
        self.client_patch = patch("ai_service.genai.Client")
        self.client_factory = self.client_patch.start()
        self.addCleanup(self.client_patch.stop)
        self.provider = self.client_factory.return_value.__enter__.return_value
        self.generate = self.provider.models.generate_content
        self.analysis = {
            "cv_score": 72,
            "improved_summary": "Sinh viên có kinh nghiệm xây dựng ứng dụng quản lý CV.",
            "content_suggestions": [{
                "section": "projects", "suggestion": "Làm rõ vai trò trong dự án."
            }],
            "missing_skills": [{
                "skill": "Kiểm thử", "importance": "Trung bình",
                "reason": "Có thể học thêm để hỗ trợ phát triển ứng dụng."
            }],
            "strengths": ["Có dự án thực hành."],
            "overall_feedback": "Nội dung rõ ràng, cần mô tả vai trò cụ thể hơn.",
        }
        self.cv = {
            "fullName": "Nguyễn Văn An", "email": "private@example.test",
            "targetRole": "Lập trình viên", "language": "vi",
            "summary": "Sinh viên đã xây dựng ứng dụng quản lý CV.",
            "skills": ["Python", "SQL"],
        }
        self.reply(self.analysis)

    def test_support_chat_uses_latest_question_history_and_catalogue(self):
        app = create_app({"TESTING": True, "AI_INTERNAL_TOKEN": "support-test",
                          "GEMINI_PAID_ENABLED": False, "GEMINI_API_KEY": "public-test",
                          "GEMINI_PAID_API_KEY": "", "GEMINI_MODEL": "test-model"})
        client = app.test_client()
        question = {"audience": "Employer", "message": "Vậy với 500 nghìn thì sao?",
                    "history": [{"role": "user", "content": "Tuyển hai lập trình viên trong hai tuần."}],
                    "packages": [{"name": "Plus", "price": 500000, "durationDays": 14, "description": "Đề xuất CV."}]}
        url = "/internal/support/chat"
        self.assertEqual(client.post(url, json=question).status_code, 403)
        self.reply({"message": "Với ngân sách của bạn, hãy cân nhắc Plus."})
        response = client.post(url, json=question, headers={"X-AI-Internal-Token": "support-test"})
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(json.loads(self.generate.call_args.kwargs["contents"]), question)
        self.assertIn("Plus", response.json["data"]["message"])
        question.update(audience="JobSeeker", message="Viết một dòng CV cho đồ án Excel của em.",
                        history=[{"role": "user", "content": "Em có 2 bảng dữ liệu."}])
        self.reply({"message": "Đưa đồ án vào mục Dự án.", "cvExample": "Đối chiếu 2 bảng gồm 10.000+ dòng."})
        reply = client.post(url, json=question, headers={"X-AI-Internal-Token": "support-test"}).json["data"]["message"]
        self.assertIn("2 bảng gồm [số liệu thực tế] dòng", reply)

    def test_guest_without_public_key_gets_guidance_without_calling_paid_provider(self):
        client = create_app({"AI_INTERNAL_TOKEN": "support-test", "GEMINI_PAID_ENABLED": True,
                             "GEMINI_PAID_API_KEY": "paid-test", "GEMINI_API_KEY": ""}).test_client()
        response = client.post("/internal/support/guest-chat", headers={"X-AI-Internal-Token": "support-test"},
                               json={"audience": "Guest", "message": "Nộp CV chưa có phản hồi",
                                     "history": [], "packages": []})
        self.assertEqual(response.status_code, 200, response.json)
        self.assertIn("Việc làm đã ứng tuyển", response.json["data"]["message"])
        self.generate.assert_not_called()

    def reply(self, payload, finish_reason=types.FinishReason.STOP):
        self.generate.return_value = SimpleNamespace(
            text=json.dumps(payload, ensure_ascii=False),
            candidates=[SimpleNamespace(finish_reason=finish_reason)],
        )

    def assert_error(self, response, status, code):
        self.assertEqual(response.status_code, status, response.get_data(as_text=True))
        self.assertEqual(response.json["status"], "error")
        self.assertEqual(response.json["code"], code)
        self.assertIsInstance(response.json["message"], str)
        self.assertEqual(response.headers["Cache-Control"], "no-store")

    def test_analysis_returns_existing_contract_without_mutating_input(self):
        original = copy.deepcopy(self.cv)
        response = self.client.post("/api/process-cv", json=self.cv)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, {
            "status": "success",
            "candidate": {
                "name": self.cv["fullName"], "email": self.cv["email"],
                "targetRole": self.cv["targetRole"],
            },
            "analysis": self.analysis,
        })
        self.assertEqual(self.cv, original)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        self.generate.assert_called_once()
        kwargs = self.generate.call_args.kwargs
        self.assertEqual(kwargs["model"], "test-model")
        self.assertEqual(kwargs["config"].response_mime_type, "application/json")
        options = self.client_factory.call_args.kwargs["http_options"]
        self.assertEqual(options.timeout, 12345)
        self.assertEqual(options.retry_options.attempts, 1)
        self.client_factory.return_value.__exit__.assert_called_once()

    def test_analysis_includes_optional_content_without_contact_avatar_or_history(self):
        cv = {
            **self.cv,
            "phone": "SECRET_PHONE", "address": "SECRET_ADDRESS",
            "linkedin": "SECRET_LINKEDIN", "avatar": "data:image/png;base64,SECRET_AVATAR",
            "history": [{"summary": "SECRET_HISTORY"}],
            "template": "SECRET_TEMPLATE", "layout": {"name": "SECRET_LAYOUT"},
            "experience": [{"role": "Developer", "description": "Created a CV tool"}],
            "education": [{"school": "University", "degree": "Computing"}],
            "certifications": ["Python course"],
            "projects": [{"title": "CV project", "description": "Form and export"}],
            "activities": ["Coding club"], "awards": ["Project showcase"],
            "hobbies": ["Reading"], "languages": [{"name": "English", "level": "B1"}],
            "references": [{"name": "SECRET_REFERENCE", "email": "REFERENCE_EMAIL"}],
        }
        response = self.client.post("/api/process-cv", json=cv)
        self.assertEqual(response.status_code, 200)
        prompt = self.generate.call_args.kwargs["contents"]
        content = json.loads(prompt)
        for section in ("experience", "education", "skills", "certifications",
                        "projects", "activities", "awards", "hobbies", "languages"):
            self.assertEqual(content[section], cv[section], section)
        for private in (cv["fullName"], cv["email"], "SECRET_", "REFERENCE_EMAIL"):
            self.assertNotIn(private, prompt)
        self.assertEqual(content["contact_present"], {
            "fullName": True, "email": True, "phone": True,
            "address": True, "linkedin": True,
        })
        self.assertTrue(content["references_present"])

    def test_analysis_language_reaches_provider(self):
        for language, expected in (("vi", "Vietnamese"), ("en", "English"),
                                   ("ja", "Japanese"), ("zh", "Chinese")):
            with self.subTest(language=language):
                response = self.client.post("/api/process-cv", json={**self.cv, "language": language})
                self.assertEqual(response.status_code, 200)
                config = self.generate.call_args.kwargs["config"]
                self.assertIn(f"in {expected}", config.system_instruction)

    def test_rewrite_supports_two_field_contract_and_preserves_source_language(self):
        improved = "Đã phát triển chức năng quản lý CV bằng Python."
        result = {"improved_text": improved, "suggestions": [], "keywords_added": [],
                  "explanation": "Diễn đạt rõ công việc đã thực hiện."}
        self.reply(result)
        payload = {"text": "Làm quản lý CV bằng Python.", "context": "kinh nghiệm"}
        response = self.client.post("/api/ai/improve-text", json=payload)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, {"status": "success", "data": {
            "original_text": payload["text"], **result,
        }})
        call = self.generate.call_args.kwargs
        self.assertEqual(json.loads(call["contents"])["text"], payload["text"])
        self.assertIn("same language as the source text", call["config"].system_instruction)
        self.assertIn("Never invent", call["config"].system_instruction)

    def test_rewrite_requested_language_and_context_reach_provider(self):
        self.reply({"improved_text": "Developed a CV editor.", "suggestions": [],
                    "keywords_added": ["Developed"], "explanation": "Used a precise action verb."})
        payload = {
            "text": "Built CV editor.", "context": "projects",
            "targetRole": "Frontend developer", "language": "en", "tone": "concise",
        }
        response = self.client.post("/api/ai/improve-text", json=payload)
        self.assertEqual(response.status_code, 200)
        call = self.generate.call_args.kwargs
        self.assertEqual(json.loads(call["contents"]), payload)
        self.assertIn("in English", call["config"].system_instruction)

    def test_malformed_json_returns_structured_error_without_provider_call(self):
        response = self.client.post("/api/process-cv", data='{"summary":', content_type="application/json")
        self.assert_error(response, 400, "invalid_json")
        self.client_factory.assert_not_called()

    def test_non_object_json_is_rejected_for_both_endpoints(self):
        for path in ("/api/process-cv", "/api/ai/improve-text"):
            for body in (None, [], "private text", 42, True):
                with self.subTest(path=path, body=body):
                    response = self.client.post(path, data=json.dumps(body), content_type="application/json")
                    self.assert_error(response, 400, "invalid_request")
        self.client_factory.assert_not_called()

    def test_media_type_and_request_size_are_validated(self):
        response = self.client.post("/api/process-cv", data="summary=private")
        self.assert_error(response, 415, "unsupported_media_type")
        response = self.client.post("/api/process-cv", json={"summary": "x" * (2 * 1024 * 1024)})
        self.assert_error(response, 413, "request_too_large")
        self.client_factory.assert_not_called()

    def test_empty_or_bookkeeping_only_cv_is_rejected(self):
        for body in ({}, {"fullName": "A", "targetRole": "Developer"},
                     {"summary": "   ", "skills": [""]},
                     {"experience": [{"id": "row-1", "enabled": True, "visible": True}]}):
            with self.subTest(body=body):
                self.assert_error(self.client.post("/api/process-cv", json=body), 400, "invalid_request")
        self.client_factory.assert_not_called()

    def test_invalid_cv_field_types_lengths_or_language_are_rejected_without_echo(self):
        for extra in ({"skills": "PRIVATE_INPUT"}, {"skills": [42]},
                      {"experience": {"role": "PRIVATE_INPUT"}}, {"fullName": 123},
                      {"summary": False}, {"language": "fr"},
                      {"education": [{"gpa": float("nan")}]},
                      {"education": [{"gpa": float("inf")}]},
                      {"summary": "x" * 12001}, {"skills": ["Python"] * 51}):
            with self.subTest(extra=extra):
                response = self.client.post("/api/process-cv", json={**self.cv, **extra})
                self.assert_error(response, 400, "invalid_request")
                self.assertNotIn("PRIVATE_INPUT", response.get_data(as_text=True))
        self.client_factory.assert_not_called()

    def test_rewrite_requires_nonempty_text_context_and_supported_language(self):
        for payload in ({}, {"text": "text"}, {"context": "experience"},
                        {"text": " ", "context": "experience"},
                        {"text": "text", "context": " "},
                        {"text": ["text"], "context": "experience"},
                        {"text": "text", "context": "experience", "language": "fr"}):
            with self.subTest(payload=payload):
                self.assert_error(self.client.post("/api/ai/improve-text", json=payload), 400, "invalid_request")
        self.client_factory.assert_not_called()

    def test_scores_must_be_integers_from_zero_through_one_hundred(self):
        for score in (True, False, -1, 101, "72", 72.5):
            with self.subTest(score=score):
                self.reply({**self.analysis, "cv_score": score})
                self.assert_error(self.client.post("/api/process-cv", json=self.cv), 502, "ai_invalid_response")
        for score in (0, 100):
            with self.subTest(valid_score=score):
                self.reply({**self.analysis, "cv_score": score})
                response = self.client.post("/api/process-cv", json=self.cv)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json["analysis"]["cv_score"], score)

    def test_invalid_analysis_shape_is_rejected(self):
        missing = dict(self.analysis)
        del missing["overall_feedback"]
        invalid_importance = {**self.analysis, "missing_skills": [{
            "skill": "Testing", "importance": "High", "reason": "Useful skill."
        }]}
        for payload in (missing, invalid_importance, {**self.analysis, "strengths": [42]},
                        {**self.analysis, "extra": "unrequested"},
                        {**self.analysis, "content_suggestions": "bad"}):
            with self.subTest(payload=payload):
                self.reply(payload)
                self.assert_error(self.client.post("/api/process-cv", json=self.cv), 502, "ai_invalid_response")

    def test_raw_provider_json_is_validated_even_when_parsed_field_looks_valid(self):
        self.generate.return_value.text = "not valid JSON with PRIVATE_PROVIDER_CONTENT"
        self.generate.return_value.parsed = self.analysis
        response = self.client.post("/api/process-cv", json=self.cv)
        self.assert_error(response, 502, "ai_invalid_response")
        self.assertNotIn("PRIVATE_PROVIDER_CONTENT", response.get_data(as_text=True))

    def test_incomplete_or_blocked_response_never_succeeds(self):
        for finish_reason in (types.FinishReason.MAX_TOKENS, types.FinishReason.SAFETY, None):
            with self.subTest(finish_reason=finish_reason):
                self.reply(self.analysis, finish_reason=finish_reason)
                self.assert_error(self.client.post("/api/process-cv", json=self.cv), 502, "ai_invalid_response")
        for candidates in ([], None):
            with self.subTest(candidates=candidates):
                self.reply(self.analysis)
                self.generate.return_value.candidates = candidates
                self.assert_error(self.client.post("/api/process-cv", json=self.cv), 502, "ai_invalid_response")

    def test_invalid_or_empty_rewrite_output_is_rejected(self):
        valid = {"improved_text": "Built a tool.", "suggestions": [],
                 "keywords_added": [], "explanation": "Shortened wording."}
        for payload in ({**valid, "improved_text": " "}, {**valid, "improved_text": 10}, {},
                        {**valid, "explanation": ""}, {**valid, "suggestions": "wrong type"},
                        {**valid, "extra": "unexpected"}):
            with self.subTest(payload=payload):
                self.reply(payload)
                response = self.client.post("/api/ai/improve-text", json={"text": "Built a tool", "context": "projects"})
                self.assert_error(response, 502, "ai_invalid_response")

    def test_provider_api_errors_are_mapped_without_exposing_details(self):
        for provider_status, expected_status, expected_code in (
            (429, 429, "ai_rate_limited"), (408, 504, "ai_timeout"),
            (504, 504, "ai_timeout"), (400, 503, "ai_configuration_error"),
            (401, 503, "ai_configuration_error"), (403, 503, "ai_configuration_error"),
            (404, 503, "ai_configuration_error"), (500, 503, "ai_unavailable"),
        ):
            with self.subTest(provider_status=provider_status):
                self.generate.side_effect = errors.APIError(provider_status, {
                    "error": {"code": provider_status, "message": "PRIVATE_PROVIDER_DETAIL"}
                })
                response = self.client.post("/api/process-cv", json=self.cv)
                self.assert_error(response, expected_status, expected_code)
                self.assertNotIn("PRIVATE_PROVIDER_DETAIL", response.get_data(as_text=True))
        self.assertEqual(self.client_factory.return_value.__exit__.call_count, 8)

    @patch("ai_service.sleep")
    def test_google_503_retries_once_within_request_timeout(self, backoff):
        unavailable = errors.APIError(503, {"error": {"message": "Temporary provider overload"}})
        self.generate.side_effect = [unavailable, self.generate.return_value]
        response = self.client.post("/api/process-cv", json=self.cv)
        self.assertEqual(response.status_code, 200)
        backoff.assert_called_once_with(1)
        self.assertEqual(self.generate.call_count, 2)
        self.assertLessEqual(self.client_factory.call_args.kwargs["http_options"].timeout, 12345)

    def test_network_errors_are_mapped_without_exposing_details(self):
        for error, status, code in (
            (httpx.ReadTimeout("PRIVATE_NETWORK_DETAIL"), 504, "ai_timeout"),
            (httpx.ConnectError("PRIVATE_NETWORK_DETAIL"), 503, "ai_unavailable"),
        ):
            with self.subTest(error=type(error).__name__):
                self.generate.side_effect = error
                response = self.client.post("/api/process-cv", json=self.cv)
                self.assert_error(response, status, code)
                self.assertNotIn("PRIVATE_NETWORK_DETAIL", response.get_data(as_text=True))

    def test_unexpected_error_is_sanitized(self):
        self.generate.side_effect = RuntimeError("PRIVATE_INTERNAL_DETAIL")
        with self.assertLogs(self.app.logger, level="ERROR") as logs:
            response = self.client.post("/api/process-cv", json=self.cv)
        self.assert_error(response, 500, "internal_error")
        self.assertNotIn("PRIVATE_INTERNAL_DETAIL", response.get_data(as_text=True))
        self.assertNotIn("PRIVATE_INTERNAL_DETAIL", " ".join(logs.output))

    def test_cors_headers_apply_to_success_error_and_preflight(self):
        for origin in ("http://localhost:3000", "http://127.0.0.1:5173"):
            with self.subTest(origin=origin):
                success = self.client.post("/api/process-cv", json=self.cv, headers={"Origin": origin})
                error = self.client.post("/api/process-cv", json={}, headers={"Origin": origin})
                preflight = self.client.options("/api/ai/improve-text", headers={
                    "Origin": origin, "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "Content-Type, Authorization",
                })
                self.assertEqual(success.status_code, 200)
                self.assertEqual(error.status_code, 400)
                self.assertEqual(preflight.status_code, 200)
                for response in (success, error, preflight):
                    self.assertEqual(response.headers["Access-Control-Allow-Origin"], origin)
                self.assertIn("POST", preflight.headers["Access-Control-Allow-Methods"])
                self.assertIn("Content-Type", preflight.headers["Access-Control-Allow-Headers"])
                self.assertIn("Authorization", preflight.headers["Access-Control-Allow-Headers"])
                health = self.client.get("/health", headers={"Origin": origin})
                self.assertEqual(health.headers["Access-Control-Allow-Origin"], origin)

    def test_studio_document_maps_personal_settings_and_visible_content(self):
        document = {
            "title": "My CV", "updatedAt": "2026-10-06",
            "data": {
                "personal": {"fullName": "An", "email": "private@example.test",
                             "title": "Developer", "avatar": "SECRET_AVATAR"},
                "summary": "Built a CV editor.",
                "skills": [{"id": "sk-1", "name": "React", "level": "Good"}],
                "experience": [{"role": "Developer", "description": "HIDDEN_EXPERIENCE"}],
                "interests": [{"name": "Reading"}],
            },
            "settings": {"cvLanguage": "en", "fontFamily": "Inter",
                         "visibleSections": {"experience": False, "interests": True}},
        }
        original = copy.deepcopy(document)
        response = self.client.post("/api/process-cv", json=document)
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(response.json["candidate"], {
            "name": "An", "email": "private@example.test", "targetRole": "Developer",
        })
        call = self.generate.call_args.kwargs
        content = json.loads(call["contents"])
        self.assertEqual(content["language"], "en")
        self.assertEqual(content["skills"], document["data"]["skills"])
        self.assertEqual(content["hobbies"], [{"name": "Reading"}])
        self.assertEqual(content["experience"], [])
        self.assertNotIn("HIDDEN_EXPERIENCE", call["contents"])
        self.assertNotIn("SECRET_AVATAR", call["contents"])
        self.assertIn("in English", call["config"].system_instruction)
        self.assertEqual(document, original)

    def test_invalid_or_entirely_hidden_studio_document_is_rejected(self):
        for payload in (
            {"data": []}, {"data": {}, "settings": []},
            {"data": {"summary": "CV", "personal": "wrong type"}},
            {"data": {"summary": "CV"}, "settings": {"visibleSections": {"summary": "false"}}},
            {"data": {"summary": "CV"}, "settings": {"cvLanguage": "unsupported"}},
            {"data": {"summary": "CV", "interests": ["Reading"]},
             "settings": {"visibleSections": {"summary": False, "interests": False}}},
        ):
            with self.subTest(payload=payload):
                self.assert_error(self.client.post("/api/process-cv", json=payload), 400, "invalid_request")
        self.client_factory.assert_not_called()

    def test_unconfigured_origin_does_not_receive_cors_permission(self):
        response = self.client.options("/api/process-cv", headers={
            "Origin": "https://untrusted.example", "Access-Control-Request-Method": "POST",
        })
        self.assertNotIn("Access-Control-Allow-Origin", response.headers)
        self.client_factory.assert_not_called()

    def test_missing_key_allows_health_but_ai_returns_503(self):
        self.app = create_app({"TESTING": True, "GEMINI_API_KEY": ""})
        self.client = self.app.test_client()
        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertFalse(health.json["gemini_key_set"])
        self.assertNotIn("test-key-never-send", health.get_data(as_text=True))
        self.assert_error(self.client.post("/api/process-cv", json=self.cv), 503, "ai_not_configured")
        self.assert_error(self.client.post("/api/ai/improve-text", json={
            "text": "Built a tool", "context": "projects"
        }), 503, "ai_not_configured")
        self.client_factory.assert_not_called()

    def test_retired_pdf_is_explicit_and_never_calls_ai(self):
        response = self.client.post("/api/generate-pdf", json=self.cv)
        self.assert_error(response, 410, "pdf_export_moved")
        self.client_factory.assert_not_called()

    def test_unknown_route_and_wrong_method_have_json_errors(self):
        self.assert_error(self.client.get("/api/missing"), 404, "not_found")
        self.assert_error(self.client.get("/api/process-cv"), 405, "method_not_allowed")
        self.client_factory.assert_not_called()


if __name__ == "__main__":
    unittest.main()
