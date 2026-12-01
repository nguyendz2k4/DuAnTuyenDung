/**
 * Tier 6: Comprehensive Verification for CV Reset (2-level), Full User Control,
 * Live A4 Gallery Previews, and 9 Enriched CV Templates
 */

import React from "react";
let mockUserId = 1;
jest.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: { id: mockUserId } }) }));
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CvBuilderPage from "../../pages/users/cvBuilder";
import CvTemplatesPage from "../../pages/users/cvTemplates";
import { TEMPLATES } from "../../pages/users/cvTemplates/templateData";
import {
  createDefaultCvData,
  createBlankCvData,
  cvStorageKeys,
  saveToLibrary,
  getDefaultSectionData,
  getBlankSectionData,
} from "../../pages/users/cvBuilder/utils/defaultCvData";

describe("Tier 6: 9 Enriched CV Templates & Live Gallery Previews (/cv/templates)", () => {
  test("T6.1: TEMPLATES exports all 9 templates including 3 new creative/expert/friendly designs", () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "standard",
        "entry-level",
        "elegant",
        "creative-designer",
        "minimal-expert",
        "friendly-modern",
        "modern",
        "harvard",
        "ats",
      ])
    );
    expect(TEMPLATES.length).toBe(9);
  });

  test("T6.2: /cv/templates renders live A4 CV previews directly on gallery cards without needing to open modal first", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/cv/templates"]}>
        <CvTemplatesPage />
      </MemoryRouter>
    );

    const liveSheets = container.querySelectorAll(".live-a4-scaled-sheet");
    expect(liveSheets.length).toBe(9);

    // Kiểm tra các mẫu CV thật hiển thị tên ứng viên mẫu ngay ngoài thẻ Gallery
    expect(screen.getAllByText(/Lê Quang Dũng/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Nguyễn Minh Trang/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Nguyễn Quỳnh Như/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Chuyên gia Phần mềm/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Xin chào!/i).length).toBeGreaterThanOrEqual(1);
  });
});

describe("Tier 6: Two-Level Reset (Reset cả thảy & Reset tuỳ đoạn) + Full User Control (/cv/builder)", () => {
  beforeEach(() => {
    mockUserId = 1;
    localStorage.clear();
  });

  test("Switching accounts replaces the draft and library, including when shared legacy CVs exist", () => {
    const first = { ...createDefaultCvData(), title: "CV riêng A" };
    const second = { ...createDefaultCvData(), title: "CV riêng B" };
    localStorage.setItem("cv_builder_library", JSON.stringify([{ ...first, title: "CV cũ" }]));
    localStorage.setItem("cv_builder_active_draft", JSON.stringify(first));
    saveToLibrary(first, cvStorageKeys(1));
    saveToLibrary(second, cvStorageKeys(2));
    const page = () => <MemoryRouter initialEntries={["/cv/builder?tab=library"]}><CvBuilderPage /></MemoryRouter>;
    const { rerender } = render(page());
    expect(screen.getAllByText("CV riêng A").length).toBeGreaterThan(0);
    mockUserId = 2;
    rerender(page());
    expect(screen.queryByText("CV riêng A")).not.toBeInTheDocument();
    expect(screen.queryByText("CV cũ")).not.toBeInTheDocument();
    expect(screen.getAllByText("CV riêng B").length).toBeGreaterThan(0);
    mockUserId = 3;
    rerender(page());
    expect(screen.queryByText("CV riêng B")).not.toBeInTheDocument();
    expect(screen.queryByText("CV riêng A")).not.toBeInTheDocument();
    expect(screen.queryByText("CV cũ")).not.toBeInTheDocument();
  });

  test("T6.3: Global Reset ('Reset cả thảy') supports both restoring sample CV and clearing to blank CV", () => {
    render(
      <MemoryRouter initialEntries={["/cv/builder?template=standard&mode=sample"]}>
        <CvBuilderPage />
      </MemoryRouter>
    );

    // Mở menu Đặt lại CV trên TopControlBar
    const resetMenuBtn = screen.getByTestId("btn-global-reset");
    fireEvent.click(resetMenuBtn);

    const blankBtn = screen.getByTestId("btn-reset-all-blank");
    expect(blankBtn).toBeInTheDocument();

    // Bấm Làm trắng toàn bộ CV
    fireEvent.click(blankBtn);

    // Mở lại menu và bấm Khôi phục CV mẫu gốc
    fireEvent.click(screen.getByTestId("btn-global-reset"));
    const sampleBtn = screen.getByTestId("btn-reset-all-sample");
    fireEvent.click(sampleBtn);

    expect(screen.getAllByText(/Lê Quang Dũng/i).length).toBeGreaterThanOrEqual(1);
  });

  test("T6.4: Per-Section Reset ('Reset tuỳ đoạn') and Clear section utilities work independently", () => {
    const sampleExp = getDefaultSectionData("experience", "business_development");
    expect(Array.isArray(sampleExp)).toBe(true);
    expect(sampleExp.length).toBeGreaterThanOrEqual(2);
    expect(sampleExp[0].company).toContain("ABC");

    const blankExp = getBlankSectionData("experience");
    expect(Array.isArray(blankExp)).toBe(true);
    expect(blankExp.length).toBe(1);
    expect(blankExp[0].company).toContain("Tên công ty");
  });

  test("T6.5: User can add a Custom Section ('Mục tự do') directly on the CV canvas", () => {
    render(
      <MemoryRouter initialEntries={["/cv/builder?template=standard&mode=sample"]}>
        <CvBuilderPage />
      </MemoryRouter>
    );

    const addCustomSecBtn = screen.getByTestId("btn-add-custom-section");
    expect(addCustomSecBtn).toBeInTheDocument();

    fireEvent.click(addCustomSecBtn);
    expect(screen.getAllByText(/MỤC TUỲ CHỈNH MỚI/i).length).toBeGreaterThanOrEqual(1);
  });

  test("T6.6: New templates (creative-designer, minimal-expert, friendly-modern) render with full interactive controls", () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/cv/builder?template=creative-designer&mode=sample"]}>
        <CvBuilderPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/CHUYÊN VIÊN THIẾT KẾ ĐỒ HOẠ/i).length).toBeGreaterThanOrEqual(1);
    unmount();

    const { unmount: unmount2 } = render(
      <MemoryRouter initialEntries={["/cv/builder?template=minimal-expert&mode=sample"]}>
        <CvBuilderPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/Đại học Trí Đức/i).length).toBeGreaterThanOrEqual(1);
    unmount2();

    render(
      <MemoryRouter initialEntries={["/cv/builder?template=friendly-modern&mode=sample"]}>
        <CvBuilderPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/Xin chào!/i).length).toBeGreaterThanOrEqual(1);
  });

  test("T6.7: createDefaultCvData and createBlankCvData include sectionTitles and customSections for full user control", () => {
    const sample = createDefaultCvData({ settings: { templateId: "creative-designer" } });
    expect(sample.settings.sectionTitles).toBeDefined();
    expect(Array.isArray(sample.data.customSections)).toBe(true);
    expect(sample.data.personal.fullName).toBe("Hoàng Quỳnh");

    const blank = createBlankCvData({ settings: { templateId: "creative-designer" } });
    expect(blank.settings.sectionTitles).toBeDefined();
    expect(Array.isArray(blank.data.customSections)).toBe(true);
  });
});
