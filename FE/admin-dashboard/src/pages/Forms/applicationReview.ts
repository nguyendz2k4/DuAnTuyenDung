import type { ApplicationItem } from "../../services/applicationService";
import type { ScreeningItem, ScreeningOverview, ScreeningState } from "../../services/screeningService";

export const MAX_REVIEW_BATCH = 50;
export const stateLabels: Record<ScreeningState, string> = {
  filtering: "Đang lọc điều kiện", ready: "Sẵn sàng chấm", scoring: "Đang chấm điểm",
  scored: "Đã chấm điểm", verify: "Cần xác minh", failed: "Không đạt điều kiện",
  manual: "Cần xem CV thủ công", error: "Gặp lỗi", waiting: "Chờ Gemini",
};

export function normalizeApplicationSearch(text: string) {
  return text.toLocaleLowerCase("vi-VN").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();
}

export function selectScreeningItems(data: ScreeningOverview, runId: number | null) {
  return data.items.filter(item => runId === null ? item.version === data.version : item.runId === runId);
}

export function compareScreening(
  left: {application: ApplicationItem; item?: ScreeningItem},
  right: {application: ApplicationItem; item?: ScreeningItem},
  order: "score" | "date",
) {
  const failedLast = Number(left.item?.state === "failed") - Number(right.item?.state === "failed");
  if (failedLast) return failedLast;
  if (order === "score") {
    const score = (item?: ScreeningItem) => item?.state === "scored" ? item.score ?? -1 : -1;
    const difference = score(right.item) - score(left.item);
    if (difference) return difference;
  }
  const date = (application: ApplicationItem) => Date.parse(application.applied_at ?? "") || 0;
  return date(left.application) - date(right.application) || left.application.application_id - right.application.application_id;
}

export function topScoredIds(items: ScreeningItem[]) {
  const ranked = items.filter(item => item.state === "scored" && item.score !== null).sort((a, b) =>
    b.score! - a.score! || (Date.parse(a.appliedAt ?? "") || 0) - (Date.parse(b.appliedAt ?? "") || 0) || a.applicationId - b.applicationId);
  return new Set(ranked.slice(0, Math.ceil(ranked.length / 5)).map(item => item.applicationId));
}
