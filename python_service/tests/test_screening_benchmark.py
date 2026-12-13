import unittest
from unittest.mock import Mock

from ai_service import GeminiService, ServiceError
from benchmark_screening import MeteredGemini
from cv_review import validate_review_evidence
from schemas import GroupedReviewResult, ReviewInput, ReviewResult


class GroupedReviewTests(unittest.TestCase):
    def setUp(self):
        self.payload = ReviewInput.model_validate({
            "criteria": [{"id": "language", "label": "C#", "priority": "required"}],
        })
        self.first = "Built an invoice service in C#."
        self.second = "Built a claims service in Python."
        self.model = GeminiService("offline", "offline", 1000)

    def test_groups_keep_verbatim_quotes_with_their_own_candidate(self):
        self.model.generate = Mock(return_value=GroupedReviewResult.model_validate({"applicants": [
            {"applicant_index": 2, "criteria": [{"index": 1, "strength": "exact", "status": "evidence", "quote": self.first}]},
            {"applicant_index": 1, "criteria": [{"index": 1, "strength": "exact", "status": "evidence", "quote": self.first}]},
        ]}))
        results = self.model.review_application_group([self.first, self.second], self.payload.criteria)
        self.assertEqual(validate_review_evidence(self.first, self.payload, [0], results[0])[0]["strength"], "exact")
        received = validate_review_evidence(self.second, self.payload, [0], results[1])[0]
        self.assertEqual((received["strength"], received["status"], received["quote"]), ("none", "verify", ""))

    def test_group_with_duplicate_candidate_index_fails(self):
        candidate = {"applicant_index": 1, "criteria": [{"index": 1, "status": "not_found", "quote": ""}]}
        self.model.generate = Mock(return_value=GroupedReviewResult.model_validate({"applicants": [candidate, candidate]}))
        with self.assertRaises(ServiceError) as caught:
            self.model.review_application_group([self.first, self.second], self.payload.criteria)
        self.assertEqual(caught.exception.code, "ai_invalid_response")

    def test_exact_named_skill_cannot_use_a_different_skill_as_its_quote(self):
        result = ReviewResult.model_validate({
            "criteria": [{"index": 1, "strength": "exact", "status": "evidence", "quote": self.second}],
        })
        received = validate_review_evidence(self.second, self.payload, [0], result)[0]
        self.assertEqual((received["strength"], received["status"]), ("none", "verify"))

    def test_diagnostic_budget_stops_before_consuming_shared_quota(self):
        self.model.reserve_call = Mock()
        meter = MeteredGemini(self.model, limit=1)
        meter.reserve()
        with self.assertRaises(ServiceError) as caught:
            meter.reserve()
        self.assertEqual(caught.exception.code, "benchmark_budget_exhausted")
        self.assertEqual(meter.requests, 1)
        self.model.reserve_call.assert_called_once()
