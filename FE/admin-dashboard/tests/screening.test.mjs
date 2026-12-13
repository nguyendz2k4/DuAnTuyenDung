import assert from "node:assert/strict";
import test from "node:test";
import { compareScreening, selectScreeningItems, topScoredIds } from "../src/pages/Forms/applicationReview.ts";

const date = day => `2026-12-${String(day).padStart(2, "0")}T09:00:00Z`;
const result = (applicationId, state, score, day, version = "current", runId = 1) => ({
  applicationId, runId, version, state, score, appliedAt: date(day),
});
const row = item => ({ application: { application_id: item.applicationId, applied_at: item.appliedAt }, item });

test("Điểm giữa các lượt dùng cùng phiên bản, xem riêng được lượt cũ", () => {
  const current = result(1, "scored", 78, 1);
  const next = result(2, "verify", null, 2, "current", 2);
  const historical = result(1, "scored", 99, 1, "old", 3);
  const data = {version: "current", items: [current, next, historical]};
  assert.deepEqual(selectScreeningItems(data, null), [current, next]);
  assert.deepEqual(selectScreeningItems(data, 3), [historical]);
});

test("CV không đạt ở cuối theo cả điểm và ngày, điểm 0 vẫn là điểm đã chấm", () => {
  const rows = [
    result(1, "failed", null, 1), result(2, "waiting", null, 2), result(3, "scored", 0, 3),
    result(4, "scored", 92, 5), result(5, "scored", 92, 5), result(6, "scored", 92, 4),
  ].map(row).reverse();
  assert.deepEqual([...rows].sort((a,b) => compareScreening(a,b,"score")).map(r => r.item.applicationId), [6,4,5,3,2,1]);
  assert.deepEqual([...rows].sort((a,b) => compareScreening(a,b,"date")).map(r => r.item.applicationId), [2,3,6,4,5,1]);
});

test("Nhóm 20% chỉ tính CV đã chấm và xử lý hòa điểm ổn định", () => {
  const items = [
    result(7, "scored", 91, 2), result(6, "scored", 91, 1), result(5, "scored", 91, 1),
    result(4, "scored", 88, 1), result(3, "scored", 80, 1), result(2, "scored", 72, 1),
    result(8, "waiting", null, 2), result(9, "failed", null, 1),
  ];
  assert.deepEqual([...topScoredIds(items)], [5,6]);
  assert.deepEqual([...topScoredIds(items.filter(i => i.score === null))], []);
});
