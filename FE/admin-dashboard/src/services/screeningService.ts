import api from "./apiConfig";

export interface ScreeningRules {
  questions: { key: string; label: string; expected: boolean }[];
  maxSalary: number | null;
  minYears: number | null;
  location: string;
  booleanQuery: string;
}

export type ScreeningState = "filtering" | "ready" | "scoring" | "scored" | "verify" | "failed" | "manual" | "error" | "waiting";
export interface ScreeningItem {
  runId: number;
  applicationId: number;
  version: string;
  fullName: string | null;
  appliedAt: string | null;
  cvPath: string | null;
  state: ScreeningState;
  score: number | null;
  summary: string[];
  checks: {key: string; label: string; status: "pass" | "unknown" | "fail"; reason: string}[];
  criteria: {id: string; label: string; priority: string; status: string; relation: string; quote: string; note: string}[];
  message: string;
}
export interface ScreeningOverview {
  version: string;
  remaining: number;
  runs: {id: number; version: string; createdAt: string; paused: boolean}[];
  items: ScreeningItem[];
}
export interface Verification {
  decisions: { key: string; passed: boolean }[];
  note: string;
}

const base = (jobId: number) => `/api/admin/jobs/${jobId}/screening`;
export const screeningService = {
  overview: (jobId: number, signal: AbortSignal) => api.get<ScreeningOverview>(base(jobId), { signal }),
  start: (jobId: number, requestId: string) => api.post<{id: number}>(`${base(jobId)}/runs`, { requestId }),
  resume: (jobId: number, runId: number) => api.post(`${base(jobId)}/runs/${runId}/resume`),
  retryFailed: (jobId: number, runId: number) => api.post(`${base(jobId)}/runs/${runId}/retry-failed`),
  verify: (jobId: number, item: ScreeningItem, data: Verification) => api.post(`${base(jobId)}/runs/${item.runId}/items/${item.applicationId}/verify`, data),
  retry: (jobId: number, item: ScreeningItem) => api.post(`${base(jobId)}/runs/${item.runId}/items/${item.applicationId}/retry`),
  rules: (jobId: number, signal: AbortSignal) => api.get<ScreeningRules>(`${base(jobId)}-rules`, { signal }),
  saveRules: (jobId: number, rules: ScreeningRules) => api.put<ScreeningRules>(`${base(jobId)}-rules`, rules),
};

