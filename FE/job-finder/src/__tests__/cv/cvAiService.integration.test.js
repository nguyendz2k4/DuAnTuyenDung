import { analyzeCv, checkHealth, improveText } from "../../services/cvAiService";

describe("CV client and Python service contract", () => {
    const originalFetch = global.fetch;
    beforeEach(() => {
        jest.useFakeTimers();
        global.fetch = jest.fn();
    });
    afterEach(() => {
        global.fetch = originalFetch;
        jest.useRealTimers();
    });

    test("sends full Studio content, language and visibility without avatar or draft mutations", async () => {
        const document = {
            title: "My CV", history: ["old draft"],
            data: {
                personal: { fullName: "An", title: "Developer", avatar: "large-base64" },
                summary: "Built a CV editor.",
                skills: [{ name: "React", level: "Good" }],
                experience: [{ role: "Developer", achievements: "Delivered 3 features" }],
                projects: [{ name: "CV editor", technologies: "React" }],
                interests: [{ name: "Reading" }],
            },
            settings: { cvLanguage: "en", visibleSections: { interests: false }, fontFamily: "Inter" },
        };
        const before = JSON.stringify(document);
        const result = { status: "success", analysis: { cv_score: 70 } };
        global.fetch.mockResolvedValue({ ok: true, json: async () => result });

        expect(await analyzeCv(document)).toEqual(result);
        const [url, request] = global.fetch.mock.calls[0];
        expect(url).toContain("/api/process-cv");
        const body = JSON.parse(request.body);
        expect(body.data.projects).toEqual(document.data.projects);
        expect(body.data.experience).toEqual(document.data.experience);
        expect(body.data.skills).toEqual(document.data.skills);
        expect(body.settings).toEqual({ cvLanguage: "en", visibleSections: { interests: false } });
        expect(body.data.personal.avatar).toBeUndefined();
        expect(body.history).toBeUndefined();
        expect(JSON.stringify(document)).toBe(before);
        expect(jest.getTimerCount()).toBe(0);
    });

    test("passes rewrite language and returns the nested Python response intact", async () => {
        const result = { status: "success", data: {
            original_text: "Built a tool", improved_text: "Developed a tool.",
            suggestions: [], keywords_added: [], explanation: "Used a clear action verb.",
        } };
        global.fetch.mockResolvedValue({ ok: true, json: async () => result });
        expect(await improveText("Built a tool", { context: "projects", language: "en", tone: "concise" }))
            .toEqual(result);
        const body = JSON.parse(global.fetch.mock.calls[0][1].body);
        expect(body.language).toBe("en");
        expect(body.tone).toBe("concise");
        expect(jest.getTimerCount()).toBe(0);
    });

    test("invalid rewrite input returns an error before calling Python", async () => {
        expect((await improveText({ text: 123 })).status).toBe("error");
        expect(global.fetch).not.toHaveBeenCalled();
        expect(jest.getTimerCount()).toBe(0);
    });

    test("a failed service keeps the existing visibly marked demo fallback", async () => {
        global.fetch.mockResolvedValue({ ok: false, status: 503 });
        expect((await improveText("Built a tool")).isOfflineFallback).toBe(true);
        expect((await analyzeCv({ data: {} })).isOfflineFallback).toBe(true);
        expect(jest.getTimerCount()).toBe(0);
    });

    test("allows AI work beyond eight seconds and cleans up after the sixty-second timeout", async () => {
        let signal;
        global.fetch.mockImplementation((_, request) => new Promise((resolve, reject) => {
            signal = request.signal;
            signal.addEventListener("abort", () => reject(new Error("timeout")));
        }));
        const pending = improveText("Built a tool");
        jest.advanceTimersByTime(8000);
        expect(signal.aborted).toBe(false);
        jest.advanceTimersByTime(52000);
        expect((await pending).isOfflineFallback).toBe(true);
        expect(jest.getTimerCount()).toBe(0);
    });

    test("health reports connectivity and cleans up timers on network rejection", async () => {
        global.fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status: "healthy" }) });
        expect((await checkHealth()).status).toBe("healthy");
        global.fetch.mockRejectedValueOnce(new Error("offline"));
        expect((await checkHealth()).status).toBe("offline");
        expect(jest.getTimerCount()).toBe(0);
    });
});
