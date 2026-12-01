import api from "../../services/api";
import { analyzeCv, draftCv, improveText } from "../../services/cvAiService";

jest.mock("../../services/api", () => ({ post: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

test("sends relevant Studio content and JD via the authenticated API client", async () => {
    const document = {
        title: "My CV", history: ["old draft"],
        data: {
            personal: { fullName: "An", title: "Developer", avatar: "large-base64", phone: "12345", email: "a@example.com" },
            summary: "Built a CV editor.",
            skills: [{ name: "React", level: "Good" }],
            projects: [{ name: "CV editor", technologies: "React" }],
            references: [{ name: "A reference" }],
        },
        settings: { cvLanguage: "en", visibleSections: { interests: false }, fontFamily: "Inter" },
    };
    const before = JSON.stringify(document);
    const result = { status: "success", analysis: { cv_score: 70 } };
    api.post.mockResolvedValue(result);
    const controller = new AbortController();

    expect(await analyzeCv(document, { jobDescription: " React experience ", signal: controller.signal })).toEqual(result);
    expect(api.post).toHaveBeenCalledWith("/cv/analyze", {
        data: {
            personal: { title: "Developer" },
            summary: document.data.summary, projects: document.data.projects, skills: document.data.skills,
        },
        jobDescription: "React experience",
        contactPresence: { fullName: true, email: true, phone: true, address: false, linkedin: false },
        referencesPresent: true,
        settings: { cvLanguage: "en", visibleSections: { interests: false } },
    }, { timeout: 95000, signal: controller.signal });
    expect(JSON.stringify(document)).toBe(before);
});

test("sends the requested source text, tone and language to the rewrite route", async () => {
    const result = { status: "success", data: { improved_text: "Developed a tool." } };
    api.post.mockResolvedValue(result);
    const request = { text: "Built a tool", context: "projects", language: "en", tone: "concise" };
    expect(await improveText(request)).toEqual(result);
    expect(api.post).toHaveBeenCalledWith("/cv/rewrite", expect.objectContaining(request), expect.objectContaining({ timeout: 95000 }));
});

test("passes draft notes without applying them in the client", async () => {
    const result = { status: "success", data: { summary: "Developed a tool." } };
    const facts = { summaryNotes: "Built a tool", language: "en", jobDescription: "Tooling" };
    api.post.mockResolvedValue(result);
    expect(await draftCv(facts)).toEqual(result);
    expect(api.post).toHaveBeenCalledWith("/cv/draft", facts, expect.objectContaining({ timeout: 95000 }));
});

test("preserves backend quota errors and returns actionable timeout errors", async () => {
    const quota = { status: "error", code: "ai_monthly_limit", message: "Đã hết hạn mức AI tháng này." };
    api.post.mockRejectedValueOnce({ response: { status: 429, data: quota } });
    expect(await improveText({ text: "Built a tool" })).toEqual(quota);
    api.post.mockRejectedValueOnce({ code: "ECONNABORTED" });
    expect(await analyzeCv({ data: {} })).toMatchObject({ status: "error", code: "ai_timeout" });
});

test("skips empty requests and marks aborted work as cancelled", async () => {
    expect(await improveText({ text: 123 })).toMatchObject({ status: "error" });
    expect(api.post).not.toHaveBeenCalled();
    const controller = new AbortController();
    controller.abort();
    api.post.mockRejectedValueOnce(new Error("cancelled"));
    expect(await analyzeCv({ data: {} }, { signal: controller.signal })).toEqual({ status: "cancelled" });
});
