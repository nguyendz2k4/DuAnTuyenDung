"""Exercise Gemini 4 routes, applicant evidence, and the shared request limit offline."""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from xml.sax.saxutils import escape
from zipfile import ZipFile

from google.genai import types
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from ai_service import ServiceError
from app_cv import create_app
from paid_usage import MONTHLY_LIMIT, reserve_paid_call


ANALYSIS = {
    "cv_score": 84,
    "improved_summary": "Làm API bằng Python.",
    "content_suggestions": [],
    "missing_skills": [],
    "strengths": [],
    "overall_feedback": "Hãy mô tả vai trò của bạn trong dự án.",
}
REWRITE = {"improved_text": "Xây dựng API bằng Python.", "suggestions": [],
           "keywords_added": [], "explanation": "Thêm động từ chủ động."}
DRAFT = {"summary": "Làm dự án Python.", "experience_bullets": ["Tạo API."],
         "project_bullets": ["Tạo một dự án."], "education_bullets": []}


def sample_docx(*lines):
    paragraphs = "".join(f"<w:p><w:r><w:t>{escape(line)}</w:t></w:r></w:p>" for line in lines)
    xml = ("<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'>"
           f"<w:body>{paragraphs}</w:body></w:document>")
    file = BytesIO()
    with ZipFile(file, mode="w") as docx:
        docx.writestr("word/document.xml", xml)
    file.seek(0)
    return file


def sample_pdf(text=""):
    writer = PdfWriter()
    page = writer.add_blank_page(width=595, height=842)
    if text:
        font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
                                 NameObject("/Subtype"): NameObject("/Type1"),
                                 NameObject("/BaseFont"): NameObject("/Helvetica")})
        page[NameObject("/Resources")] = DictionaryObject({
            NameObject("/Font"): DictionaryObject({NameObject("/F1"): font}),
        })
        stream = DecodedStreamObject()
        stream.set_data(f"BT /F1 12 Tf 40 740 Td ({text}) Tj ET".encode("ascii"))
        page[NameObject("/Contents")] = writer._add_object(stream)
    file = BytesIO()
    writer.write(file)
    file.seek(0)
    return file


class PaidGeminiTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.database = Path(temporary.name) / "quota.sqlite3"
        self.config = {
            "TESTING": True,
            "AI_INTERNAL_TOKEN": "offline-internal-token",
            "GEMINI_HYDROGEN_ENABLED": True,
            "GEMINI_DEMO_ENABLED": False,
            "GEMINI_PAID_ENABLED": False,
            "GEMINI_PAID_API_KEY": "",
            "GEMINI_PAID_QUOTA_DB": self.database,
            "GEMINI_MONTHLY_REQUEST_LIMIT": MONTHLY_LIMIT,
            "GEMINI_CV_MODEL": "gemini-4-hydrogen",
            "GEMINI_REVIEW_MODEL": "gemini-4-hydrogen",
            "GEMINI_API_KEY": "offline-legacy-key",
            "GEMINI_MODEL": "gemini-3.5-flash-lite",
        }
        self.client = create_app(self.config).test_client()
        self.headers = {"X-AI-Internal-Token": "offline-internal-token"}
        transport = patch("google.genai._api_client.BaseApiClient.request", autospec=True)
        self.transport = transport.start()
        self.addCleanup(transport.stop)
        self.criteria = [{"id": "c1", "label": "Python", "priority": "required"}]

    def reply(self, result):
        self.transport.return_value = types.HttpResponse(
            headers={"content-type": "application/json"},
            body=json.dumps({"candidates": [{
                "finishReason": "STOP",
                "content": {"role": "model", "parts": [{"text": json.dumps(result, ensure_ascii=False)}]},
            }]}),
        )

    def review(self, file, extension, criteria=None, redactions=None):
        return self.client.post("/internal/applications/review", headers=self.headers, data={
            "file": (file, f"cv.{extension}"),
            "criteria": json.dumps(self.criteria if criteria is None else criteria),
            "redactions": json.dumps(redactions or []),
        })

    def test_internal_routes_check_secret_key_and_model_opt_in(self):
        request = {"text": "Làm API", "context": "experience"}
        path = "/internal/cv/rewrite"
        response = self.client.post(path, json=request, headers={"Origin": "http://localhost:3000"})
        self.assertEqual(response.status_code, 403)
        self.assertNotIn("Access-Control-Allow-Origin", response.headers)
        for config in ({"GEMINI_HYDROGEN_ENABLED": False}, {"GEMINI_API_KEY": ""},
                       {"GEMINI_PAID_API_KEY": self.config["GEMINI_API_KEY"]},
                       {"GEMINI_CV_MODEL": "gemini-4-argon", "GEMINI_PAID_API_KEY": "offline-paid-key"},
                       {"GEMINI_CV_MODEL": "gemini-4-neon", "GEMINI_PAID_ENABLED": True},
                       {"GEMINI_CV_MODEL": "gemini-3.8-flash"}):
            client = create_app({**self.config, **config}).test_client()
            response = client.post(path, json=request, headers=self.headers)
            self.assertEqual(response.status_code, 503)
            self.assertEqual(response.json["code"], "ai_not_configured")
        self.transport.assert_not_called()
        self.assertFalse(self.database.exists())

    def test_explicitly_enabled_paid_models_still_use_the_paid_key(self):
        self.reply(REWRITE)
        for model in ("gemini-4-argon", "gemini-4-neon"):
            client = create_app({**self.config, "GEMINI_CV_MODEL": model,
                                 "GEMINI_PAID_ENABLED": True, "GEMINI_PAID_API_KEY": "offline-paid-key"}).test_client()
            response = client.post("/internal/cv/rewrite", headers=self.headers,
                                   json={"text": "Làm API", "context": "experience"})
            self.assertEqual(response.status_code, 200, response.json)
            api, _, path, _, _ = self.transport.call_args.args
            self.assertEqual(api.api_key, "offline-paid-key")
            self.assertEqual(path, f"models/{model}:generateContent")

    def test_hydrogen_analyzes_visible_cv_and_job_description_without_contact_values(self):
        self.reply({**ANALYSIS, "job_fit": {"requirements": [{
            "requirement": "Python", "status": "supported", "evidence": "Làm API bằng Python.",
            "action": "Nêu vai trò của bạn trong dự án.",
        }], "overall_feedback": "Có bằng chứng về Python."}})
        response = self.client.post("/internal/cv/analyze", json={
            "data": {"summary": "Làm API bằng Python.", "personal": {"title": "Backend", "fullName": "Nguyễn An"},
                     "experience": [{"description": "HIDDEN"}]},
            "settings": {"visibleSections": {"experience": False, "references": False}},
            "jobDescription": "Yêu cầu Python", "contactPresence": {"email": True}, "referencesPresent": True,
        }, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(response.json["analysis"]["job_fit"]["requirements"][0]["status"], "supported")
        api, method, path, body, _ = self.transport.call_args.args
        self.assertEqual(api.api_key, self.config["GEMINI_API_KEY"])
        self.assertEqual((method, path), ("post", "models/gemini-4-hydrogen:generateContent"))
        thinking = body["generationConfig"]["thinkingConfig"]
        self.assertEqual(thinking.get("thinkingLevel", thinking.get("thinking_level")), "LOW")
        content = json.loads(body["contents"][0]["parts"][0]["text"])
        self.assertEqual(content["job_description"], "Yêu cầu Python")
        self.assertTrue(content["contact_present"]["email"])
        self.assertTrue(content["contact_present"]["fullName"])
        self.assertFalse(content["references_present"])
        self.assertNotIn("Nguyễn An", str(content))
        self.assertNotIn("HIDDEN", str(content))

    def test_draft_requires_real_notes_and_clears_sections_without_notes(self):
        path = "/internal/cv/draft"
        requested_job = {"targetRole": "Backend", "jobDescription": "Yêu cầu Rust."}
        response = self.client.post(path, json=requested_job, headers=self.headers)
        self.assertEqual(response.status_code, 400)
        self.transport.assert_not_called()
        self.reply(DRAFT)
        response = self.client.post(path, json={**requested_job, "projectNotes": "Tạo dự án Python."}, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(response.json["data"], {**DRAFT, "experience_bullets": []})
        self.assertEqual(self.transport.call_args.args[2], "models/gemini-4-hydrogen:generateContent")

    def test_hydrogen_reviews_docx_with_redaction_and_verifies_quotes(self):
        self.reply({"criteria": [{"index": 2, "status": "evidence", "quote": "Golang"},
                                 {"index": 1, "status": "evidence", "quote": "Đã xây dựng API Python"}]})
        criteria = [*self.criteria, {"id": "c2", "label": "Chỉ nữ", "priority": "preferred"},
                    {"id": "c3", "label": "Golang", "priority": "required"}]
        file = sample_docx("Nguyễn An", "test@example.test", "+84 999 123 456",
                           "Ngày sinh: 1994", "Đã xây dựng API Python.")
        response = self.review(file, "docx", criteria, ["Nguyễn An"])
        self.assertEqual(response.status_code, 200, response.json)
        out = response.json["data"]
        self.assertEqual(out["state"], "reviewed")
        self.assertEqual([(item["id"], item["status"], item["quote"]) for item in out["criteria"]], [
            ("c1", "evidence", "Đã xây dựng API Python"), ("c2", "verify", ""), ("c3", "verify", ""),
        ])
        _, _, path, body, _ = self.transport.call_args.args
        self.assertEqual(path, "models/gemini-4-hydrogen:generateContent")
        sent = json.loads(body["contents"][0]["parts"][0]["text"])
        self.assertEqual([item["label"] for item in sent["criteria"]], ["Python", "Golang"])
        for private in ("Nguyễn An", "test@example.test", "999 123 456", "1994"):
            self.assertNotIn(private, sent["cv"])

    def test_pdf_text_extracts_and_unsupported_or_scan_requires_manual_review(self):
        self.reply({"criteria": [{"index": 1, "status": "evidence", "quote": "Built PDF API with Python"}]})
        response = self.review(sample_pdf("Built PDF API with Python."), "pdf")
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(response.json["data"]["criteria"][0]["status"], "evidence")
        for file, extension in ((sample_pdf(), "pdf"), (BytesIO(b"legacy"), "doc"),
                                (BytesIO(b"broken"), "docx")):
            response = self.review(file, extension)
            self.assertEqual(response.status_code, 200, response.json)
            self.assertEqual(response.json["data"]["state"], "manual")
        self.transport.assert_called_once()

    def test_extracts_redacted_text_and_merged_work_history_without_gemini(self):
        client = create_app({**self.config, "GEMINI_PAID_ENABLED": False, "GEMINI_DEMO_ENABLED": False,
                             "GEMINI_HYDROGEN_ENABLED": False, "GEMINI_API_KEY": ""}).test_client()
        path = "/internal/applications/extract"
        self.assertEqual(client.post(path).status_code, 403)
        response = client.post(path, headers=self.headers, data={
            "file": (sample_docx("Hà Anh", "test@example.test", "Kinh nghiệm làm việc",
                                 "01.2020 - 12.2021: Python", "Jan 2021 - Dec 2022: C# và .NET",
                                 "Học vấn", "09/2015 - 08/2019"), "fictional.docx"),
            "redactions": json.dumps(["Hà Anh"]),
        })
        self.assertEqual(response.status_code, 200, response.json)
        result = response.json["data"]
        self.assertEqual(result["state"], "extracted")
        self.assertEqual(result["experience_months"], 36)
        self.assertFalse(result["experience_needs_verification"])
        self.assertIn("C# và .NET", result["text"])
        self.assertNotIn("Hà Anh", result["text"])
        self.assertNotIn("test@example.test", result["text"])
        scan = client.post(path, headers=self.headers, data={"file": (sample_pdf(), "scan.pdf")})
        self.assertEqual(scan.json["data"]["state"], "manual")
        self.assertTrue(scan.json["data"]["experience_needs_verification"])
        self.transport.assert_not_called()

    def test_domain_context_strengths_and_evidence_validation(self):
        self.reply({"criteria": [
            {"index": 1, "status": "evidence", "strength": "equivalent", "quote": "Đối soát công nợ nhà cung cấp",
             "rationale": "Đối soát công nợ nhà cung cấp là nghiệp vụ kiểm tra số dư phải trả."},
            {"index": 2, "status": "evidence", "strength": "exact", "quote": "SAP"},
            {"index": 3, "status": "evidence", "strength": "related", "quote": "đối chiếu công nợ khách hàng"},
            {"index": 4, "status": "evidence", "strength": "exact", "quote": "Certified CPA"},
        ]})
        criteria = [
            {"id": "ap", "label": "Accounts payable reconciliation", "priority": "required", "category": "required_skill"},
            {"id": "sap", "label": "SAP", "priority": "required"},
            {"id": "erp", "label": "ERP ledger reconciliation", "priority": "preferred"},
            {"id": "cpa", "label": "CPA", "priority": "preferred"},
        ]
        response = self.client.post("/internal/applications/review", headers=self.headers, data={
            "file": (sample_docx("Đối soát công nợ nhà cung cấp hàng tuần.", "Chưa từng triển khai SAP.",
                                 "Thực hiện đối chiếu công nợ khách hàng."), "accounting.docx"),
            "criteria": json.dumps(criteria),
            "job_context": json.dumps({"title": "Kế toán", "description": "Đối soát công nợ.\nChỉ nữ", "industry": "Tài chính"}),
        })
        self.assertEqual(response.status_code, 200, response.json)
        rows = response.json["data"]["criteria"]
        self.assertEqual([(row["status"], row["strength"]) for row in rows], [
            ("evidence", "equivalent"), ("verify", "none"), ("evidence", "related"), ("verify", "none"),
        ])
        self.assertTrue(all(row["rationale"] for row in rows))
        self.assertIn("kiểm tra số dư phải trả", rows[0]["rationale"])
        self.assertEqual(rows[3]["quote"], "")
        body = self.transport.call_args.args[3]
        sent = json.loads(body["contents"][0]["parts"][0]["text"])
        self.assertEqual(sent["criteria"][0]["category"], "required_skill")
        self.assertEqual(sent["job_context"], {"title": "Kế toán", "description": "Đối soát công nợ.", "industry": "Tài chính"})

    def test_paid_cap_is_shared_across_routes_and_survives_restart(self):
        def reserve(_):
            try:
                reserve_paid_call(self.database)
                return True
            except ServiceError as error:
                self.assertEqual(error.code, "ai_monthly_limit")
                return False

        with ThreadPoolExecutor(max_workers=6) as pool:
            self.assertEqual(sum(pool.map(reserve, range(MONTHLY_LIMIT - 1))), MONTHLY_LIMIT - 1)
        self.reply(REWRITE)
        response = self.client.post("/internal/cv/rewrite", headers=self.headers,
                                    json={"text": "Làm API", "context": "experience"})
        self.assertEqual(response.status_code, 200, response.json)
        self.client = create_app(self.config).test_client()
        response = self.review(sample_docx("Đã xây dựng API Python."), "docx")
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.json["code"], "ai_monthly_limit")
        self.transport.assert_called_once()

    def test_long_job_criteria_fit_one_hydrogen_call(self):
        review_items = [{"index": index, "status": "not_found", "quote": ""}
                        for index in range(1, 124)]
        criteria = [{"id": f"c{index}", "label": f"Kỹ năng chuyên môn {index}", "priority": "required"}
                    for index in range(1, 124)]
        self.reply({"criteria": review_items})
        response = self.review(sample_docx("Đã xây dựng API Python."), "docx", criteria)
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(len(response.json["data"]["criteria"]), 123)
        self.transport.assert_called_once()
        self.assertGreater(self.transport.call_args.args[3]["generationConfig"]["maxOutputTokens"], 6000)

    def test_legacy_routes_do_not_use_paid_model_or_shared_paid_key(self):
        for config in ({"GEMINI_MODEL": "models/gemini-4-neon"},
                       {"GEMINI_PAID_API_KEY": self.config["GEMINI_API_KEY"]}):
            client = create_app({**self.config, **config}).test_client()
            response = client.post("/api/process-cv", json={"summary": "Làm API."})
            self.assertEqual(response.status_code, 503)
        self.transport.assert_not_called()

    def test_paid_features_share_key_and_quota_and_use_their_configured_models(self):
        key = "offline-billing-project"
        career_model = "gemini-3.6-flash"
        cv_model = "gemini-3.5-flash-lite"
        review_model = "gemini-4-hydrogen"
        self.client = create_app({**self.config, "GEMINI_PAID_ENABLED": True,
                                  "GEMINI_PAID_API_KEY": key, "GEMINI_API_KEY": key,
                                  "GEMINI_MODEL": career_model, "GEMINI_CV_MODEL": cv_model,
                                  "GEMINI_REVIEW_MODEL": review_model,
                                  "GEMINI_MONTHLY_REQUEST_LIMIT": 3}).test_client()
        chat = {"answers": [], "nextQuestion": {"text": "Sở thích?", "quickReplies": ["SQL"]}}
        self.assertEqual(self.client.post("/api/ai/career-chat", json=chat).status_code, 503)
        self.assertEqual(self.client.post("/internal/career/career-chat", json=chat).status_code, 403)
        self.transport.assert_not_called()
        self.reply({"message": "Bạn thích SQL?"})
        response = self.client.post("/internal/career/career-chat", headers=self.headers, json=chat)
        self.assertEqual(response.status_code, 200, response.json)
        self.reply(REWRITE)
        response = self.client.post("/internal/cv/rewrite", headers=self.headers,
                                    json={"text": "Làm API", "context": "experience"})
        self.assertEqual(response.status_code, 200, response.json)
        self.reply({"criteria": [{"index": 1, "status": "evidence", "quote": "Python"}]})
        response = self.review(sample_docx("Đã xây dựng API Python."), "docx")
        self.assertEqual(response.json["data"]["criteria"][0]["quote"], "Python")
        for call, model in zip(self.transport.call_args_list, (career_model, cv_model, review_model), strict=True):
            self.assertEqual(call.args[0].api_key, key)
            self.assertEqual(call.args[2], f"models/{model}:generateContent")
        limited = self.client.post("/internal/career/career-chat", headers=self.headers, json=chat)
        self.assertEqual(limited.status_code, 429)
        self.assertEqual(limited.json["code"], "ai_monthly_limit")
        self.assertEqual(self.transport.call_count, 3)


if __name__ == "__main__":
    unittest.main()
