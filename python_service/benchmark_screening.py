"""Compare individual and grouped Gemini review on fictional CV excerpts."""

import argparse
import json
from dataclasses import dataclass
from time import monotonic

from ai_service import GeminiService, ServiceError
from cv_review import (eligible_criteria, find_quote, normalized_excerpt, review_job_context,
                       validate_review_evidence)
from schemas import ReviewInput


@dataclass(frozen=True)
class Example:
    id: str
    text: str
    expected: tuple[str, ...]


EXPERIMENTS = (
    (
        {"title": "Backend engineer", "industry": "Software", "description": "Maintain web services and database queries."},
        ("Backend .NET", "PostgreSQL"),
        (
            Example("tech-1", "Phát triển API REST bằng ASP.NET Core. Quản trị PostgreSQL.", ("equivalent", "exact")),
            Example("tech-2", "Maintained backend .NET services. Tuned indexes in SQL Server.", ("exact", "related")),
            Example("tech-3", "Chưa có kinh nghiệm Backend .NET hoặc PostgreSQL.", ("none", "none")),
            Example("tech-4", "Wrote PostgreSQL query plans. Maintained desktop Python scripts.", ("none", "exact")),
            Example("tech-5", "Viết backend .NET cho cổng quản lý kho. Tối ưu truy vấn Postgres.", ("exact", "equivalent")),
        ),
    ),
    (
        {"title": "Kế toán công nợ", "industry": "Tài chính", "description": "Theo dõi công nợ và khóa sổ định kỳ."},
        ("Accounts payable reconciliation", "Month-end close"),
        (
            Example("finance-1", "Đối soát công nợ phải trả nhà cung cấp. Khóa sổ cuối tháng.", ("equivalent", "equivalent")),
            Example("finance-2", "Performed accounts payable reconciliation. Assisted with annual financial close.", ("exact", "related")),
            Example("finance-3", "Đối chiếu số dư khách hàng với sổ công nợ phải thu.", ("related", "none")),
            Example("finance-4", "No experience with accounts payable reconciliation. Handled month-end close.", ("none", "exact")),
            Example("finance-5", "Lập kế hoạch bán hàng tháng. Gọi khách hàng để giới thiệu sản phẩm.", ("none", "none")),
        ),
    ),
)
PLANNED_REQUESTS = sum(len(examples) + 2 for _, _, examples in EXPERIMENTS)


class MeteredGemini(GeminiService):
    def __init__(self, provider, limit):
        super().__init__(provider.api_key, provider.model, provider.timeout_ms, self.reserve)
        self.shared_reserve = provider.reserve_call
        self.limit = limit
        self.requests = 0
        self.input_tokens = 0
        self.output_tokens = 0
        self.thinking_tokens = 0
        self.responses_with_usage = 0

    def reserve(self):
        if self.requests >= self.limit:
            raise ServiceError("benchmark_budget_exhausted", "Đã hết ngân sách yêu cầu của phép thử.", 429)
        self.shared_reserve()
        self.requests += 1

    def _request(self, content, config, timeout_ms):
        result = super()._request(content, config, timeout_ms)
        usage = result.usage_metadata
        if usage is not None:
            self.responses_with_usage += 1
            self.input_tokens += usage.prompt_token_count or 0
            self.output_tokens += usage.candidates_token_count or 0
            self.thinking_tokens += usage.thoughts_token_count or 0
        return result

    def usage_counts(self):
        return {"requests": self.requests, "responses_with_usage": self.responses_with_usage,
                "input_tokens": self.input_tokens, "output_tokens": self.output_tokens,
                "thinking_tokens": self.thinking_tokens}


def run_mode(service, mode):
    start = monotonic()
    previous_usage = service.usage_counts()
    metrics = {"criteria": 0, "correct_strengths": 0, "expected_matches": 0, "true_matches": 0,
               "predicted_matches": 0, "invalid_quotes": 0, "cross_cv_quotes": 0}
    predictions = {}
    for context, labels, examples in EXPERIMENTS:
        payload = ReviewInput.model_validate({"job_context": context, "criteria": [
            {"id": f"c{index}", "label": label, "priority": "required", "category": "required_skill"}
            for index, label in enumerate(labels, start=1)
        ]})
        eligible = eligible_criteria(payload)
        criteria = [payload.criteria[index] for index in eligible]
        context = review_job_context(payload)
        if mode == "single":
            results = [service.review_application(example.text, criteria, context) for example in examples]
        else:
            if mode == "reversed":
                examples = examples[::-1]
            results = service.review_application_group([example.text for example in examples], criteria, context)

        for example, result in zip(examples, results, strict=True):
            rows = validate_review_evidence(example.text, payload, eligible, result)
            predictions[example.id] = [row["strength"] for row in rows]
            for expected, predicted in zip(example.expected, predictions[example.id], strict=True):
                metrics["criteria"] += 1
                metrics["correct_strengths"] += expected == predicted
                metrics["expected_matches"] += expected != "none"
                metrics["predicted_matches"] += predicted != "none"
                metrics["true_matches"] += expected != "none" and predicted != "none"
            for item in result.criteria:
                quote = normalized_excerpt(item.quote)
                if not quote or find_quote(normalized_excerpt(example.text), quote)[0]:
                    continue
                metrics["invalid_quotes"] += 1
                if mode != "single" and any(find_quote(normalized_excerpt(other.text), quote)[0]
                                             for other in examples if other.id != example.id):
                    metrics["cross_cv_quotes"] += 1

    usage = {key: value - previous_usage[key] for key, value in service.usage_counts().items()}
    return {**metrics, **usage, "seconds": round(monotonic() - start, 2)}, predictions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Allow requests using the configured Gemini review model and quota.")
    parser.add_argument("--max-requests", type=int, help="Hard diagnostic request cap, including retries.")
    args = parser.parse_args()
    if not args.live:
        print(json.dumps({"mode": "dry-run", "fictional_cvs": sum(len(examples) for _, _, examples in EXPERIMENTS),
                          "planned_requests_before_retries": PLANNED_REQUESTS, "requests_sent": 0}))
        return 0
    if args.max_requests is None or args.max_requests < PLANNED_REQUESTS:
        parser.error(f"--live requires --max-requests of at least {PLANNED_REQUESTS}.")

    from app_cv import app

    service = None
    summary = {}
    try:
        service = MeteredGemini(app.extensions["create_application_reviewer"](), args.max_requests)
        predictions = {}
        for mode in ("single", "grouped", "reversed"):
            summary[mode], predictions[mode] = run_mode(service, mode)
        summary["group_order_changes"] = sum(
            left != right
            for example, group in predictions["grouped"].items()
            for left, right in zip(group, predictions["reversed"][example], strict=True)
        )
    except ServiceError as error:
        summary["error"] = error.code
    summary["total_usage"] = service.usage_counts() if service is not None else {"requests": 0}
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 1 if "error" in summary else 0


if __name__ == "__main__":
    raise SystemExit(main())
