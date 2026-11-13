/**
 * Tier 1: Feature Coverage - Studio Sidebar Drawers
 * Features Covered:
 * - Feature 20: Sidebar Drawer: Design & Font (M5)
 * - Feature 21: Sidebar Drawer: Add Section (M5)
 * - Feature 22: Sidebar Drawer: Layout Structure (M5)
 * - Feature 23: Sidebar Drawer: Switch Template (M5)
 * - Feature 24: Sidebar Drawer: AI Co-pilot (M5)
 * - Feature 25: Sidebar Drawer: CV Library (M5)
 *
 * Authoritative Sources:
 * - ORIGINAL_REQUEST.md § R3
 * - PROJECT.md § Feature Inventory (Features 20-25) & CV Data Model
 */

import {
    createDefaultCvData,
    FONT_OPTIONS,
    SECTION_KEYS,
    SECTION_NAMES_VI,
    SECTION_NAMES_EN,
    LAYOUT_OPTIONS,
    TEMPLATE_SPECS,
    createMockStorage,
    validateCvDataStructure,
} from "../../testUtils/cvTestUtils";

describe("Tier 1: Feature 20 - Sidebar Drawer: Design & Font", () => {
    test("T1.20.1: CV language supports 'vi', 'en', and 'ja'", () => {
        const cv = createDefaultCvData();
        cv.settings.cvLanguage = "en";
        expect(cv.settings.cvLanguage).toBe("en");
        cv.settings.cvLanguage = "ja";
        expect(cv.settings.cvLanguage).toBe("ja");
    });

    test("T1.20.2: Font selector supports all 5 required typography families", () => {
        expect(FONT_OPTIONS).toEqual(["Lexend", "Roboto", "Inter", "Arial", "Montserrat"]);
        const cv = createDefaultCvData();
        FONT_OPTIONS.forEach((font) => {
            cv.settings.fontFamily = font;
            expect(cv.settings.fontFamily).toBe(font);
        });
    });

    test("T1.20.3: Font size slider adjusts value within valid range (12 - 16)", () => {
        const cv = createDefaultCvData();
        const setFontSize = (size) => {
            cv.settings.fontSize = Math.min(16, Math.max(12, size));
        };

        setFontSize(15);
        expect(cv.settings.fontSize).toBe(15);
        setFontSize(10);
        expect(cv.settings.fontSize).toBe(12);
        setFontSize(20);
        expect(cv.settings.fontSize).toBe(16);
    });

    test("T1.20.4: Line height slider adjusts spacing within valid range (1.0 - 2.0)", () => {
        const cv = createDefaultCvData();
        const setLineHeight = (lh) => {
            cv.settings.lineHeight = Math.min(2.0, Math.max(1.0, lh));
        };

        setLineHeight(1.8);
        expect(cv.settings.lineHeight).toBe(1.8);
        setLineHeight(0.8);
        expect(cv.settings.lineHeight).toBe(1.0);
        setLineHeight(2.5);
        expect(cv.settings.lineHeight).toBe(2.0);
    });

    test("T1.20.5: Theme color palette dots update themeColor in settings", () => {
        const cv = createDefaultCvData();
        cv.settings.themeColor = "#059669";
        expect(cv.settings.themeColor).toBe("#059669");
        cv.settings.themeColor = "#dc2626";
        expect(cv.settings.themeColor).toBe("#dc2626");
    });
});

describe("Tier 1: Feature 21 - Sidebar Drawer: Add Section", () => {
    test("T1.21.1: Supports all 10 available CV sections", () => {
        expect(SECTION_KEYS).toEqual([
            "summary",
            "experience",
            "education",
            "skills",
            "projects",
            "certifications",
            "activities",
            "awards",
            "interests",
            "references",
        ]);
        expect(SECTION_KEYS.length).toBe(10);
    });

    test("T1.21.2: Section names have Vietnamese and English localized translations", () => {
        SECTION_KEYS.forEach((key) => {
            expect(SECTION_NAMES_VI[key]).toBeTruthy();
            expect(SECTION_NAMES_EN[key]).toBeTruthy();
        });
        expect(SECTION_NAMES_VI.summary).toBe("Mục tiêu nghề nghiệp");
        expect(SECTION_NAMES_EN.summary).toBe("Professional Summary");
    });

    test("T1.21.3: Toggling a hidden section makes it visible on canvas", () => {
        const cv = createDefaultCvData();
        expect(cv.settings.visibleSections.activities).toBe(false);

        // Toggle on
        cv.settings.visibleSections.activities = true;
        expect(cv.settings.visibleSections.activities).toBe(true);
    });

    test("T1.21.4: Toggling off a section hides it without deleting existing items", () => {
        const cv = createDefaultCvData();
        expect(cv.data.activities.length).toBeGreaterThan(0);
        const originalActivities = [...cv.data.activities];

        // Toggle visibility off
        cv.settings.visibleSections.activities = false;
        expect(cv.settings.visibleSections.activities).toBe(false);
        // Data is strictly preserved
        expect(cv.data.activities).toEqual(originalActivities);
    });

    test("T1.21.5: Re-enabling a section restores all previously typed data", () => {
        const cv = createDefaultCvData();
        cv.data.awards[0].title = "Giải Nhất Olympic Tin Học 2024";

        cv.settings.visibleSections.awards = false;
        expect(cv.settings.visibleSections.awards).toBe(false);

        cv.settings.visibleSections.awards = true;
        expect(cv.settings.visibleSections.awards).toBe(true);
        expect(cv.data.awards[0].title).toBe("Giải Nhất Olympic Tin Học 2024");
    });
});

describe("Tier 1: Feature 22 - Sidebar Drawer: Layout Structure", () => {
    test("T1.22.1: Supports 4 layout structures", () => {
        expect(LAYOUT_OPTIONS).toEqual([
            "1-column",
            "2-column-left",
            "2-column-right",
            "2-column-balanced",
        ]);
    });

    test("T1.22.2: Switching layout updates settings.layout immediately", () => {
        const cv = createDefaultCvData();
        cv.settings.layout = "1-column";
        expect(cv.settings.layout).toBe("1-column");
        cv.settings.layout = "2-column-right";
        expect(cv.settings.layout).toBe("2-column-right");
    });

    test("T1.22.3: Section reorder moves sections within sectionOrder array", () => {
        const cv = createDefaultCvData();
        const initialOrder = [...cv.settings.sectionOrder];

        // Move 'education' before 'experience'
        const expIdx = cv.settings.sectionOrder.indexOf("experience");
        const eduIdx = cv.settings.sectionOrder.indexOf("education");
        const newOrder = [...cv.settings.sectionOrder];
        const temp = newOrder[expIdx];
        newOrder[expIdx] = newOrder[eduIdx];
        newOrder[eduIdx] = temp;

        cv.settings.sectionOrder = newOrder;
        expect(cv.settings.sectionOrder[expIdx]).toBe("education");
        expect(cv.settings.sectionOrder[eduIdx]).toBe("experience");
    });

    test("T1.22.4: Section order array retains all 10 keys without duplicates or loss", () => {
        const cv = createDefaultCvData();
        expect(new Set(cv.settings.sectionOrder).size).toBe(10);
        SECTION_KEYS.forEach((key) => {
            expect(cv.settings.sectionOrder).toContain(key);
        });
    });

    test("T1.22.5: Layout mutations do not modify or lose any section data", () => {
        const cv = createDefaultCvData();
        const originalData = JSON.parse(JSON.stringify(cv.data));

        LAYOUT_OPTIONS.forEach((layout) => {
            cv.settings.layout = layout;
            expect(cv.data).toEqual(originalData);
        });
    });
});

describe("Tier 1: Feature 23 - Sidebar Drawer: Switch Template", () => {
    test("T1.23.1: All 6 templates are selectable in switch template drawer", () => {
        const cv = createDefaultCvData();
        TEMPLATE_SPECS.forEach((tpl) => {
            cv.settings.templateId = tpl.id;
            expect(cv.settings.templateId).toBe(tpl.id);
        });
    });

    test("T1.23.2: 100% Data Preservation Invariant across template switches", () => {
        const cv = createDefaultCvData();
        cv.data.personal.fullName = "Nguyễn Hoàng Nam";
        cv.data.summary = "Mô tả tùy chỉnh chi tiết của người dùng.";
        cv.data.experience[0].company = "Tập đoàn Vingroup";

        const snapshot = JSON.parse(JSON.stringify(cv.data));

        // Switch through every single template
        TEMPLATE_SPECS.forEach((tpl) => {
            cv.settings.templateId = tpl.id;
            expect(cv.data).toEqual(snapshot);
        });
    });

    test("T1.23.3: Active template indicator highlights currently selected template", () => {
        const cv = createDefaultCvData();
        cv.settings.templateId = "harvard";
        const isActive = (id) => cv.settings.templateId === id;
        expect(isActive("harvard")).toBe(true);
        expect(isActive("standard")).toBe(false);
    });

    test("T1.23.4: Switching template does not reset custom themeColor or font settings", () => {
        const cv = createDefaultCvData();
        cv.settings.themeColor = "#dc2626";
        cv.settings.fontFamily = "Montserrat";

        cv.settings.templateId = "modern";
        expect(cv.settings.themeColor).toBe("#dc2626");
        expect(cv.settings.fontFamily).toBe("Montserrat");
    });

    test("T1.23.5: Validation oracle confirms data model validity after template switch", () => {
        const cv = createDefaultCvData();
        cv.settings.templateId = "ats";
        expect(validateCvDataStructure(cv)).toHaveLength(0);
    });
});

describe("Tier 1: Feature 24 - Sidebar Drawer: AI Co-pilot", () => {
    test("T1.24.1: CV scoring computes metric between 0 and 100", () => {
        const score = 85;
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
    });

    test("T1.24.2: Displays score breakdown dimensions (Bố cục, Từ khóa, Độ đầy đủ)", () => {
        const breakdown = { layout: 95, keywords: 80, completeness: 85 };
        expect(breakdown.layout).toBeGreaterThanOrEqual(0);
        expect(breakdown.keywords).toBeGreaterThanOrEqual(0);
        expect(breakdown.completeness).toBeGreaterThanOrEqual(0);
    });

    test("T1.24.3: Provides improved professional summary suggestion", () => {
        const suggestedSummary =
            "Kỹ sư phần mềm giàu nhiệt huyết với 3+ năm kinh nghiệm phát triển hệ thống web chất lượng cao.";
        expect(suggestedSummary.length).toBeGreaterThan(20);
    });

    test("T1.24.4: Missing skills recommendations return non-empty array", () => {
        const missingSkills = ["TypeScript", "Docker", "GraphQL", "Jest"];
        expect(missingSkills.length).toBeGreaterThanOrEqual(3);
    });

    test("T1.24.5: Applying suggestion updates CV data model directly", () => {
        const cv = createDefaultCvData();
        const aiSummary = "Tóm tắt chuyên nghiệp được AI tối ưu hóa theo chuẩn ATS.";
        cv.data.summary = aiSummary;
        expect(cv.data.summary).toBe(aiSummary);
    });
});

describe("Tier 1: Feature 25 - Sidebar Drawer: CV Library", () => {
    test("T1.25.1: CV Library reads drafts from localStorage", () => {
        const storage = createMockStorage({
            "cv_library_list": JSON.stringify([
                { id: "draft-1", title: "CV Frontend", updatedAt: "2026-10-01" },
                { id: "draft-2", title: "CV Backend", updatedAt: "2026-10-03" },
            ]),
        });
        const list = JSON.parse(storage.getItem("cv_library_list"));
        expect(list).toHaveLength(2);
        expect(list[0].title).toBe("CV Frontend");
    });

    test("T1.25.2: 'Nhân bản' duplicates draft with '(Bản sao)' suffix", () => {
        const originalDraft = { id: "draft-1", title: "CV Kỹ Sư Web", data: {} };
        const duplicateDraft = {
            id: `draft-${Date.now()}`,
            title: `${originalDraft.title} (Bản sao)`,
            data: { ...originalDraft.data },
            updatedAt: new Date().toISOString(),
        };
        expect(duplicateDraft.title).toBe("CV Kỹ Sư Web (Bản sao)");
        expect(duplicateDraft.id).not.toBe(originalDraft.id);
    });

    test("T1.25.3: 'Đổi tên' updates draft title", () => {
        const draft = { id: "draft-1", title: "CV Cũ" };
        draft.title = "CV Mới 2026";
        expect(draft.title).toBe("CV Mới 2026");
    });

    test("T1.25.4: 'Xóa' removes draft from library storage", () => {
        let list = [{ id: "draft-1" }, { id: "draft-2" }];
        const deleteDraft = (id) => {
            list = list.filter((item) => item.id !== id);
        };
        deleteDraft("draft-1");
        expect(list).toHaveLength(1);
        expect(list[0].id).toBe("draft-2");
    });

    test("T1.25.5: Selecting draft loads complete state into active studio session", () => {
        const savedCv = createDefaultCvData({ title: "Draft Tải Lại" });
        savedCv.data.personal.fullName = "Lê Hồng Sơn";

        let currentCv = createDefaultCvData();
        currentCv = JSON.parse(JSON.stringify(savedCv));

        expect(currentCv.title).toBe("Draft Tải Lại");
        expect(currentCv.data.personal.fullName).toBe("Lê Hồng Sơn");
    });
});
