"""Exercise the real Gemini SDK serializer/parser without any network access."""

import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

from google.genai import types

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from ai_service import GeminiService
from schemas import AnalysisResult, RewriteResult


class SDKContractTests(unittest.TestCase):
    def generate_offline(self, result_type, output, content):
        response = types.HttpResponse(
            headers={"content-type": "application/json"},
            body=json.dumps({
                "candidates": [{
                    "content": {
                        "role": "model",
                        "parts": [{"text": json.dumps(output, ensure_ascii=False)}],
                    },
                    "finishReason": "STOP",
                }],
            }),
        )
        # Keep generate_content and its schema/response converters real; replace
        # only the API request boundary so no Google request can be sent.
        with patch(
            "google.genai._api_client.BaseApiClient.request",
            autospec=True,
            return_value=response,
        ) as transport:
            result = GeminiService(
                "offline-test-key", "gemini-3.1-flash-lite", 45000,
            ).generate("Return the requested CV result.", content, result_type)

        transport.assert_called_once()
        _, method, path, body, _ = transport.call_args.args
        self.assertEqual(method, "post")
        self.assertEqual(path, "models/gemini-3.1-flash-lite:generateContent")
        self.assertEqual(
            json.loads(body["contents"][0]["parts"][0]["text"]), content,
        )
        self.assertEqual(body["generationConfig"]["responseMimeType"], "application/json")
        self.assertEqual(result.model_dump(), output)
        return body["generationConfig"]["responseJsonSchema"]

    def test_analysis_schema_and_unicode_result_cross_sdk_boundary(self):
        output = {
            "cv_score": 76,
            "improved_summary": "Sinh viên có kinh nghiệm xây dựng ứng dụng Python.",
            "content_suggestions": [{
                "section": "projects", "suggestion": "Nêu rõ vai trò trong dự án.",
            }],
            "missing_skills": [{
                "skill": "SQL", "importance": "Cao", "reason": "Hữu ích cho vị trí mục tiêu.",
            }],
            "strengths": ["Có dự án thực tế."],
            "overall_feedback": "Bổ sung bằng chứng cụ thể cho các kỹ năng.",
        }
        schema = self.generate_offline(
            AnalysisResult, output,
            {"summary": "Đã xây dựng ứng dụng Python.", "language": "vi"},
        )
        self.assertEqual(set(schema["required"]), set(output))
        properties = schema["properties"]
        self.assertEqual(properties["cv_score"]["minimum"], 0)
        self.assertEqual(properties["cv_score"]["maximum"], 100)
        self.assertNotIn("maxItems", properties["content_suggestions"])
        self.assertEqual(
            schema["$defs"]["MissingSkill"]["properties"]["importance"]["enum"],
            ["Cao", "Trung bình", "Thấp"],
        )

    def test_rewrite_schema_and_multiline_result_cross_sdk_boundary(self):
        text = "Phát triển ứng dụng Python.\nViết tài liệu sử dụng."
        schema = self.generate_offline(
            RewriteResult, {"improved_text": text, "suggestions": [], "keywords_added": [],
                            "explanation": "Tách các nhiệm vụ thành hai dòng rõ ràng."},
            {"text": "Làm app Python và tài liệu.", "context": "kinh nghiệm"},
        )
        self.assertEqual(set(schema["required"]), {
            "improved_text", "suggestions", "keywords_added", "explanation",
        })
        self.assertNotIn("maxLength", schema["properties"]["improved_text"])
        with self.assertRaises(ValueError):
            RewriteResult(improved_text="x" * 12001, suggestions=[], keywords_added=[], explanation="ok")


if __name__ == "__main__":
    unittest.main()
