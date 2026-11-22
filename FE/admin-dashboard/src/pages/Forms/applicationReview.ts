import type {
  ApplicationReview,
  ReviewCriterionInput,
  ReviewEvidence,
  ReviewPriority,
} from "../../services/applicationService";

export const MAX_REVIEW_BATCH = 5;
export const MAX_REVIEW_CRITERIA = 20;
export const MAX_CRITERION_LENGTH = 500;

export const PRIORITY_LABELS: Record<ReviewPriority, string> = {
  required: "Bắt buộc",
  preferred: "Ưu tiên",
};

export const EVIDENCE_LABELS: Record<ReviewEvidence, string> = {
  evidence: "Có bằng chứng",
  not_found: "Chưa thấy bằng chứng",
  verify: "Cần xác minh",
};

export type ReviewEntry = ApplicationReview | { state: "loading" } | { state: "error"; message: string };
export type ReviewStateFilter = "all" | "reviewed" | "manual" | "error" | "unreviewed";

export interface ReviewFilter {
  state: ReviewStateFilter;
  criterion: string;
  evidence: ReviewEvidence;
}

export const DEFAULT_REVIEW_FILTER: ReviewFilter = {
  state: "all",
  criterion: "",
  evidence: "evidence",
};

export function matchesReviewFilter(review: ReviewEntry | undefined, filter: ReviewFilter) {
  if (filter.state !== "all" && (review?.state ?? "unreviewed") !== filter.state) return false;
  if (!filter.criterion) return true;
  return review?.state === "reviewed" && review.criteria.some(
    (criterion) => String(criterion.id) === filter.criterion && criterion.status === filter.evidence,
  );
}

export function validateCustomCriteria(criteria: ReviewCriterionInput[]) {
  if (criteria.some(({ label }) => !label.trim())) return "Nhập nội dung cho từng tiêu chí.";
  const labels = criteria.map(({ label }) => label.trim().toLocaleLowerCase("vi-VN"));
  if (new Set(labels).size !== labels.length) return "Mỗi tiêu chí cần có nội dung riêng.";
  return "";
}

export function normalizeApplicationSearch(text: string) {
  return text.toLocaleLowerCase("vi-VN").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();
}
