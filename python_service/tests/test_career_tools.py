import json
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from google.genai import types
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app_cv import create_app


class CareerToolsTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({"TESTING": True, "GEMINI_API_KEY": "test-key"})
        self.client = self.app.test_client()
        self.patch = patch("ai_service.genai.Client")
        self.provider = self.patch.start().return_value.__enter__.return_value.models.generate_content
        self.addCleanup(self.patch.stop)
        self.analysis = {"summary": "Gợi ý", "strengths": [], "improvements": [],
                         "roadmap": [{"title": "Học", "description": "Thực hành"}], "jobMatches": []}
        self.questions = [{"id": f"q-{i}", "text": f"Câu {i}", "options": ["A", "B", "C", "D"],
                           "correctIndex": 0, "explanation": "Giải thích", "dimension":
                           ["Lý thuyết cốt lõi", "Kỹ năng thực chiến", "Xử lý tình huống"][i % 3]} for i in range(10)]

    def reply(self, data):
        self.provider.return_value = SimpleNamespace(text=json.dumps(data), candidates=[SimpleNamespace(finish_reason=types.FinishReason.STOP)])

    def test_generation_requires_exact_count_unique_ids_and_three_dimensions(self):
        self.reply({"questions": self.questions})
        response = self.client.post('/api/ai/generate-skill-quiz', json={"specialty": "frontend", "count": 10})
        self.assertEqual(response.status_code, 200)
        self.reply({"questions": self.questions})
        response = self.client.post('/api/ai/generate-skill-quiz', json={"specialty": "frontend", "count": 15})
        self.assertEqual(response.status_code, 502)

    def test_invalid_exam_rejected_before_calling_provider(self):
        payload = {"specialty": "frontend", "count": 10, "questions": self.questions, "answers": {"not-in-exam": 3}}
        response = self.client.post('/api/ai/evaluate-skill-quiz', json=payload)
        self.assertEqual(response.status_code, 400)
        self.provider.assert_not_called()

    def test_evaluation_uses_fixed_answer_review_and_filters_job_ids(self):
        self.reply({**self.analysis, "jobMatches": [{"id": 1, "score": 70, "reason": "Liên quan"}, {"id": 999, "score": 99, "reason": "Bịa"}]})
        response = self.client.post('/api/ai/evaluate-skill-quiz', json={"specialty": "frontend", "count": 10, "questions": self.questions, "answers": {"q-0": 0}, "jobs": [{"id": 1, "title": "Frontend"}]})
        self.assertEqual(response.status_code, 200)
        self.assertEqual([m['id'] for m in response.json['data']['jobMatches']], [1])
        content = json.loads(self.provider.call_args.kwargs['contents'])
        self.assertEqual(content['score'], 10)
        self.assertEqual(sum(row['correct'] for row in content['review']), 1)

    def test_chat_requires_ordered_answers_and_does_not_finalize_early(self):
        self.reply({"message": "Bạn thích hoạt động nào?"})
        response = self.client.post('/api/ai/career-chat', json={"answers": [], "nextQuestion": {"text": "Sở thích?", "quickReplies": ["Phân tích"]}})
        self.assertEqual(response.status_code, 200)
        self.assertIn('message', response.json['data'])
        response = self.client.post('/api/ai/career-chat', json={"answers": [{"questionId": "career-12", "text": "Phân tích"}]})
        self.assertEqual(response.status_code, 400)

    def test_final_report_and_missing_key_behavior(self):
        self.reply({**self.analysis, "riasec": {c: 50 for c in 'RIASEC'}, "careers": [{"specialty": s, "name": s, "score": 50, "reason": "Khám phá"} for s in ['frontend', 'backend', 'seo']]})
        answers = [{"questionId": f"career-{i+1}", "text": "Phân tích", "code": "I"} for i in range(12)]
        response = self.client.post('/api/ai/career-chat', json={"answers": answers})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json['data']['careers']), 3)
        unconfigured = create_app({"TESTING": True, "GEMINI_API_KEY": ""}).test_client()
        response = unconfigured.post('/api/ai/career-chat', json={"answers": answers})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json['code'], 'ai_not_configured')
