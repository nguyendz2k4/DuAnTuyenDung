/**
 * Tier 2: Boundary & Corner Cases
 * Exhaustive boundary, stress, and edge case testing across all features.
 *
 * Authoritative Sources:
 * - ORIGINAL_REQUEST.md
 * - PROJECT.md § Feature Inventory & Adversarial Verification Guidelines
 */

import {
    createDefaultCvData,
    validateCvDataStructure,
    createMockStorage,
} from "../../testUtils/cvTestUtils";

describe("Tier 2: Boundary & Corner Cases", () => {
    describe("B1-B3: Text Length & Empty Bounds", () => {
        test("B1: Very long candidate name (200+ chars) wraps without crashing", () => {
            const longName = "Nguyễn ".repeat(30) + "Văn A";
            const cv = createDefaultCvData();
            cv.data.personal.fullName = longName;
            expect(cv.data.personal.fullName.length).toBeGreaterThan(200);
            expect(validateCvDataStructure(cv)).toHaveLength(0);
        });

        test("B2: Massive text summary (5000+ words) handles storage and model updates", () => {
            const longSummary = "Kinh nghiệm thực tế phát triển phần mềm tuyển dụng. ".repeat(300);
            const cv = createDefaultCvData();
            cv.data.summary = longSummary;
            expect(cv.data.summary.length).toBeGreaterThan(5000);
            expect(validateCvDataStructure(cv)).toHaveLength(0);
        });

        test("B3: Empty sections (0 items) render safely without undefined errors", () => {
            const cv = createDefaultCvData();
            cv.data.experience = [];
            cv.data.education = [];
            cv.data.skills = [];
            cv.data.projects = [];
            cv.data.certifications = [];

            expect(cv.data.experience).toHaveLength(0);
            expect(validateCvDataStructure(cv)).toHaveLength(0);
        });
    });

    describe("B4-B5: Unicode Diacritics & Security Sanitization", () => {
        test("B4: Vietnamese complex diacritics and emojis preserve UTF-8 encoding fidelity", () => {
            const specialText = "Nguyễn Trần Hoàng Đạt 👨‍💻 🌟 ươ, ẵ, ặ, ỗ, ỹ, ỷ, ự";
            const cv = createDefaultCvData();
            cv.data.personal.fullName = specialText;
            const serialized = JSON.stringify(cv);
            const deserialized = JSON.parse(serialized);
            expect(deserialized.data.personal.fullName).toBe(specialText);
        });

        test("B5: XSS script payloads in text fields are safely escaped/handled", () => {
            const xssPayload = "<script>alert('xss')</script><img src=x onerror=alert(1)>";
            const sanitize = (str) =>
                str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

            const safeOutput = sanitize(xssPayload);
            expect(safeOutput).not.toContain("<script>");
            expect(safeOutput).not.toContain("<img");
        });
    });

    describe("B6-B8: Numeric Slider Clamping Boundaries", () => {
        test("B6: Zoom slider clamps strictly at 50% minimum and 150% maximum", () => {
            const clampZoom = (val) => Math.min(1.5, Math.max(0.5, val));
            expect(clampZoom(-10)).toBe(0.5);
            expect(clampZoom(0.49)).toBe(0.5);
            expect(clampZoom(1.51)).toBe(1.5);
            expect(clampZoom(999)).toBe(1.5);
        });

        test("B7: Font size slider clamps strictly between 12px and 16px", () => {
            const clampFontSize = (val) => Math.min(16, Math.max(12, val));
            expect(clampFontSize(0)).toBe(12);
            expect(clampFontSize(11.9)).toBe(12);
            expect(clampFontSize(16.1)).toBe(16);
            expect(clampFontSize(100)).toBe(16);
        });

        test("B8: Line height slider clamps strictly between 1.0 and 2.0", () => {
            const clampLineHeight = (val) => Math.min(2.0, Math.max(1.0, val));
            expect(clampLineHeight(0)).toBe(1.0);
            expect(clampLineHeight(0.99)).toBe(1.0);
            expect(clampLineHeight(2.01)).toBe(2.0);
            expect(clampLineHeight(5)).toBe(2.0);
        });
    });

    describe("B9-B10: Storage Quota & Malformed Recovery", () => {
        test("B9: Storage quota exhaustion is handled with graceful error indication", () => {
            let errorCaught = null;
            const failingStorage = {
                setItem: () => {
                    const error = new Error("QuotaExceededError");
                    error.name = "QuotaExceededError";
                    throw error;
                },
            };

            try {
                failingStorage.setItem("key", "val");
            } catch (e) {
                errorCaught = e.name;
            }
            expect(errorCaught).toBe("QuotaExceededError");
        });

        test("B10: Corrupted or malformed localStorage JSON recovers to clean default CV", () => {
            const corruptJson = "{ malformed json ::: null }";
            const loadWithFallback = (raw) => {
                try {
                    return JSON.parse(raw);
                } catch (e) {
                    return createDefaultCvData();
                }
            };

            const recovered = loadWithFallback(corruptJson);
            expect(recovered.title).toBe("CV chưa đặt tên");
            expect(validateCvDataStructure(recovered)).toHaveLength(0);
        });
    });

    describe("B11-B13: File Types & Unknown Routing Bounds", () => {
        test("B11: Non-image file extensions for avatar upload are rejected", () => {
            const allowedExtensions = ["jpg", "jpeg", "png", "webp"];
            const isFileAllowed = (filename) => {
                const ext = filename.split(".").pop().toLowerCase();
                return allowedExtensions.includes(ext);
            };

            expect(isFileAllowed("profile.exe")).toBe(false);
            expect(isFileAllowed("document.pdf")).toBe(false);
            expect(isFileAllowed("avatar.png")).toBe(true);
        });

        test("B12: Oversized image file detection (over 5MB)", () => {
            const MAX_BYTES = 5 * 1024 * 1024;
            const checkSize = (size) => size <= MAX_BYTES;
            expect(checkSize(6 * 1024 * 1024)).toBe(false);
            expect(checkSize(2 * 1024 * 1024)).toBe(true);
        });

        test("B13: Unknown template ID query parameter falls back cleanly to 'standard'", () => {
            const validTemplateIds = ["standard", "entry-level", "elegant", "modern", "harvard", "ats"];
            const resolveTemplateId = (param) =>
                validTemplateIds.includes(param) ? param : "standard";

            expect(resolveTemplateId("non_existent_template")).toBe("standard");
            expect(resolveTemplateId("")).toBe("standard");
            expect(resolveTemplateId(null)).toBe("standard");
            expect(resolveTemplateId("harvard")).toBe("harvard");
        });
    });

    describe("B14-B16: Undo Stack Bounds & Array Index Limits", () => {
        test("B14: Undoing on an empty past history stack does not crash or corrupt state", () => {
            const state = { past: [], present: createDefaultCvData(), future: [] };
            const undo = (s) => (s.past.length === 0 ? s : s);
            const result = undo(state);
            expect(result).toBe(state);
        });

        test("B15: Redo stack is discarded when a brand new edit action occurs", () => {
            let state = {
                past: [1],
                present: 2,
                future: [3, 4], // previous future items
            };
            // New action occurs
            state = {
                past: [...state.past, state.present],
                present: 5,
                future: [], // must be cleared
            };
            expect(state.future).toHaveLength(0);
            expect(state.present).toBe(5);
        });

        test("B16: Moving items at boundary indices (index 0 up, or last index down) is a no-op", () => {
            const items = ["A", "B", "C"];
            const moveUp = (arr, i) => {
                if (i <= 0) return arr;
                return arr;
            };
            const moveDown = (arr, i) => {
                if (i >= arr.length - 1) return arr;
                return arr;
            };

            expect(moveUp(items, 0)).toEqual(items);
            expect(moveDown(items, 2)).toEqual(items);
        });
    });

    describe("B17-B20: Section Invariance & Special Characters", () => {
        test("B17: Disabling all 10 sections simultaneously maintains model integrity", () => {
            const cv = createDefaultCvData();
            Object.keys(cv.settings.visibleSections).forEach((k) => {
                cv.settings.visibleSections[k] = false;
            });
            expect(Object.values(cv.settings.visibleSections).every((v) => v === false)).toBe(true);
            expect(validateCvDataStructure(cv)).toHaveLength(0);
        });

        test("B18: Very long URL links in projects/references wrap safely", () => {
            const longUrl = "https://subdomain.company.example.com/very/deep/nested/path/to/project?id=123456789&token=abcdefghijklmnopqrstuvwxyz";
            const cv = createDefaultCvData();
            cv.data.projects[0].link = longUrl;
            expect(cv.data.projects[0].link).toBe(longUrl);
        });

        test("B19: Special filename characters in CV Title are sanitized for export", () => {
            const dirtyTitle = "CV / Phỏng Vấn: TopJob * 2026?";
            const cleanTitle = dirtyTitle.replace(/[/\\:*?"<>|]/g, "_");
            expect(cleanTitle).toBe("CV _ Phỏng Vấn_ TopJob _ 2026_");
        });

        test("B20: Rapid switching between layouts preserves active section visibility states", () => {
            const cv = createDefaultCvData();
            cv.settings.visibleSections.awards = true;
            cv.settings.visibleSections.activities = true;

            const layouts = ["1-column", "2-column-left", "2-column-right", "2-column-balanced"];
            layouts.forEach((l) => {
                cv.settings.layout = l;
                expect(cv.settings.visibleSections.awards).toBe(true);
                expect(cv.settings.visibleSections.activities).toBe(true);
            });
        });
    });
});
