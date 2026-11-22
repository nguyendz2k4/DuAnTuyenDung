import api from "./apiConfig";

export type ReviewPriority = "required" | "preferred";
export type ReviewEvidence = "evidence" | "not_found" | "verify";

export interface ReviewCriterionInput {
  label: string;
  priority: ReviewPriority;
}

export interface ReviewCriterion extends ReviewCriterionInput {
  id: string;
}

export interface ApplicationItem {
  application_id: number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  job_id: number;
  job_title: string | null;
  job_criteria?: ReviewCriterion[];
  status: string | null;
  applied_at: string | null;
  cover_letter?: string | null;
  cv_path?: string | null;
  seeker_user_id?: number | null;
}

export interface ApplicationReview {
  state: "reviewed" | "manual";
  message: string;
  criteria: Array<ReviewCriterion & { status: ReviewEvidence; quote: string }>;
}

export type ApplicationReviewRequest =
  | { source: "job" }
  | { source: "custom"; criteria: ReviewCriterionInput[] };

const applicationService = {
  getApplications: (signal: AbortSignal) => {
    return api.get<{ success: boolean; data: ApplicationItem[] }>("/api/admin/applications", { signal });
  },

  updateStatus: (applicationId: number, status: string) => {
    return api.put(`/api/admin/applications/${applicationId}/status`, {
      status,
    });
  },

  review: (applicationId: number, request: ApplicationReviewRequest, signal: AbortSignal) => {
    return api.post<{ status: "success"; data: ApplicationReview }>(
      `/api/admin/applications/${applicationId}/ai-review`, request, { signal, timeout: 90000 },
    );
  },
};

export default applicationService;
