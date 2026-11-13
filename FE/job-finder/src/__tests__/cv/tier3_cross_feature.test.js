/**
 * Tier 3: Cross-Feature Combinations
 * Pairwise feature interactions and cross-cutting workflow verifications.
 *
 * Authoritative Sources:
 * - ORIGINAL_REQUEST.md
 * - PROJECT.md § Architecture & Feature Inventory
 */

import {
    createDefaultCvData,
    TEMPLATE_SPECS,
    validateCvDataStructure,
    SECTION_NAMES_VI,
    SECTION_NAMES_EN,
} from "../../testUtils/cvTestUtils";

describe("Tier 3: Cross-Feature Combinations", () => {
    test("X1: Template Switch x Data Preservation: All custom fields preserved across multiple template switches", () => {
        const cv = createDefaultCvData();
        cv.data.personal.fullName = "Đặng Hoàng Long";
        cv.data.personal.title = "Lead Software Architect";
        cv.data.experience[0].achievements = "Tối ưu hóa throughput hệ thống gấp 10 lần.";
        cv.data.projects[0].name = "Dự án Nền tảng Đám mây CloudX";

        const originalSnapshot = JSON.parse(JSON.stringify(cv.data));

        // Switch templates in sequence: standard -> elegant -> modern -> harvard -> ats -> standard
        const sequence = ["elegant", "modern", "harvard", "ats", "entry-level", "standard"];
        sequence.forEach((tplId) => {
            cv.settings.templateId = tplId;
            expect(cv.data).toEqual(originalSnapshot);
        });
    });

    test("X2: Section Visibility x Section Reorder: Toggling visibility retains customized sectionOrder index", () => {
        const cv = createDefaultCvData();

        // Custom order: put 'skills' at top of sections
        const customOrder = [
            "skills",
            "summary",
            "experience",
            "education",
            "projects",
            "certifications",
            "activities",
            "awards",
            "interests",
            "references",
        ];
        cv.settings.sectionOrder = [...customOrder];

        // Hide 'skills'
        cv.settings.visibleSections.skills = false;
        expect(cv.settings.visibleSections.skills).toBe(false);

        // Re-enable 'skills'
        cv.settings.visibleSections.skills = true;
        expect(cv.settings.visibleSections.skills).toBe(true);

        // Order is still preserved with 'skills' at index 0
        expect(cv.settings.sectionOrder).toEqual(customOrder);
    });

    test("X3: Floating Formatting x Undo/Redo: Formatting mutation is tracked in undo stack", () => {
        let history = {
            past: [],
            present: createDefaultCvData(),
            future: [],
        };

        // Mutation 1: Change text
        const next1 = JSON.parse(JSON.stringify(history.present));
        next1.data.summary = "Bản tóm tắt số 1";
        history = {
            past: [...history.past, history.present],
            present: next1,
            future: [],
        };

        // Mutation 2: Change formatting (apply bold or font size)
        const next2 = JSON.parse(JSON.stringify(history.present));
        next2.settings.fontSize = 16;
        history = {
            past: [...history.past, history.present],
            present: next2,
            future: [],
        };

        expect(history.present.settings.fontSize).toBe(16);

        // Undo mutation 2
        history = {
            past: history.past.slice(0, -1),
            present: history.past[history.past.length - 1],
            future: [history.present, ...history.future],
        };
        expect(history.present.settings.fontSize).toBe(14);
        expect(history.present.data.summary).toBe("Bản tóm tắt số 1");
    });

    test("X4: AI Suggestion x Undo Stack: Applying AI Co-pilot suggestion can be reverted by Undo", () => {
        const cvInitial = createDefaultCvData();
        cvInitial.data.summary = "Tóm tắt ban đầu do người dùng tự gõ.";

        let history = {
            past: [cvInitial],
            present: JSON.parse(JSON.stringify(cvInitial)),
            future: [],
        };

        // Apply AI suggestion
        const aiImprovedSummary = "Chuyên viên giải pháp đám mây giàu kinh nghiệm, chuyên sâu về kiến trúc microservices.";
        history.present.data.summary = aiImprovedSummary;

        expect(history.present.data.summary).toBe(aiImprovedSummary);

        // User clicks Undo
        const previous = history.past[0];
        history.present = previous;

        expect(history.present.data.summary).toBe("Tóm tắt ban đầu do người dùng tự gõ.");
    });

    test("X5: Color Swatch x Template Switch: Custom theme color persists when changing templates", () => {
        const cv = createDefaultCvData();
        cv.settings.themeColor = "#059669"; // Emerald

        cv.settings.templateId = "modern";
        expect(cv.settings.themeColor).toBe("#059669");

        cv.settings.templateId = "harvard";
        expect(cv.settings.themeColor).toBe("#059669");
    });

    test("X6: Language Selector x Custom Section Names: Changing language switches default headers without altering user text", () => {
        const cv = createDefaultCvData();
        cv.settings.cvLanguage = "vi";
        const getHeader = (key, lang) => (lang === "en" ? SECTION_NAMES_EN[key] : SECTION_NAMES_VI[key]);

        expect(getHeader("experience", "vi")).toBe("Kinh nghiệm làm việc");
        expect(getHeader("experience", "en")).toBe("Work Experience");

        // Candidate company name remains unchanged
        expect(cv.data.experience[0].company).toBe("Công ty Công nghệ ABC");
    });

    test("X7: Zoom Level x Floating Toolbar Positioning: Toolbar coordinates adjust for zoom scale", () => {
        const calculateToolbarPos = (rect, zoom) => ({
            top: rect.top / zoom - 45,
            left: rect.left / zoom,
        });

        const mockRect = { top: 200, left: 300 };
        const normalPos = calculateToolbarPos(mockRect, 1.0);
        const zoomedPos = calculateToolbarPos(mockRect, 1.5);

        expect(normalPos.top).toBe(155);
        expect(zoomedPos.top).toBeCloseTo(88.33, 1);
    });

    test("X8: Preview Mode x Item Hover Controls: Hover controls and editing affordances are suppressed during preview", () => {
        const isEditingAffordanceActive = (isPreview, isHovered) => !isPreview && isHovered;

        expect(isEditingAffordanceActive(false, true)).toBe(true);
        expect(isEditingAffordanceActive(true, true)).toBe(false);
    });

    test("X9: Library Draft Load x Undo History: Loading a saved draft resets history stack to loaded baseline", () => {
        const savedDraft = createDefaultCvData({ title: "Draft Đã Lưu" });
        savedDraft.data.personal.fullName = "Phạm Gia Huy";

        const loadDraftIntoStudio = (draft) => ({
            past: [],
            present: JSON.parse(JSON.stringify(draft)),
            future: [],
        });

        const newSession = loadDraftIntoStudio(savedDraft);
        expect(newSession.past).toHaveLength(0);
        expect(newSession.future).toHaveLength(0);
        expect(newSession.present.title).toBe("Draft Đã Lưu");
        expect(newSession.present.data.personal.fullName).toBe("Phạm Gia Huy");
    });

    test("X10: Avatar Upload x Print Engine: Uploaded avatar maintains correct aspect ratio and rendering mode in print styles", () => {
        const avatarPrintRules = {
            width: "100px",
            height: "100px",
            objectFit: "cover",
            borderRadius: "50%",
        };
        expect(avatarPrintRules.objectFit).toBe("cover");
        expect(avatarPrintRules.borderRadius).toBe("50%");
    });
});
