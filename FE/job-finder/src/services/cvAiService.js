import api from "./api";
import { contactMetadata, cvAnalysisContent } from "../pages/users/cvBuilder/utils/cvReview";

const REQUEST_TIMEOUT_MS = 95000;

async function request(path, payload, signal) {
    try {
        return await api.post(`/cv/${path}`, payload, { timeout: REQUEST_TIMEOUT_MS, signal });
    } catch (error) {
        if (signal?.aborted) return { status: "cancelled" };
        const result = error.response?.data;
        if (result?.status === "error" && typeof result.message === "string") return result;
        const timeout = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
        const throttled = error.response?.status === 429;
        return {
            status: "error",
            code: throttled ? "ai_rate_limited" : timeout ? "ai_timeout" : "ai_unavailable",
            message: throttled ? "AI đang giới hạn lượt yêu cầu. Vui lòng thử lại sau."
                : timeout ? "AI xử lý quá thời gian. Vui lòng thử lại."
                : "Chưa kết nối được dịch vụ AI. Vui lòng thử lại sau.",
        };
    }
}

export function analyzeCv(cvData, { jobDescription = "", signal } = {}) {
    return request("analyze", {
        data: cvAnalysisContent(cvData),
        settings: {
            cvLanguage: cvData.settings?.cvLanguage,
            visibleSections: cvData.settings?.visibleSections,
        },
        jobDescription: jobDescription.trim(),
        ...contactMetadata(cvData),
    }, signal);
}

export function improveText({ text, context, targetRole, language, tone = "professional" }, { signal } = {}) {
    if (typeof text !== "string" || !text.trim()) {
        return Promise.resolve({ status: "error", message: "Nội dung văn bản không được để trống." });
    }
    return request("rewrite", { text: text.trim(), context, targetRole, language, tone }, signal);
}

export function draftCv(facts, { signal } = {}) {
    return request("draft", facts, signal);
}
