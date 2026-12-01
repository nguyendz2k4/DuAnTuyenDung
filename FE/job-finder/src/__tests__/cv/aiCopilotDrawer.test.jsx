import React from "react";
jest.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: { id: 1 } }) }));
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CVBuilderPage from "../../pages/users/cvBuilder";
import AiCopilotDrawer from "../../pages/users/cvBuilder/components/drawers/AiCopilotDrawer";
import { createBlankCvData } from "../../pages/users/cvBuilder/utils/defaultCvData";
import { applyReviewChanges } from "../../pages/users/cvBuilder/utils/cvReview";
import { analyzeCv, draftCv, improveText } from "../../services/cvAiService";

jest.mock("../../services/cvAiService", () => ({
    analyzeCv: jest.fn(), draftCv: jest.fn(), improveText: jest.fn(),
}));

function createDocument() {
    const cv = createBlankCvData();
    cv.data.personal.title = "Lập trình viên";
    cv.data.summary = "Xây dựng một cổng thông tin.";
    return cv;
}

function selectMode(name) {
    fireEvent.click(within(screen.getByRole("group", { name: "Công cụ AI cho CV" })).getByRole("button", { name }));
}

beforeEach(() => jest.clearAllMocks());

test("opening a selection for rewriting preserves the user's draft notes and job description", () => {
    const cv = createDocument();
    const props = { cvData: cv, onApplyChanges: jest.fn() };
    const view = render(<AiCopilotDrawer {...props} />);
    selectMode("Tạo bản nháp");
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/), { target: { value: "Xây dựng web" } });
    fireEvent.change(screen.getByLabelText("Dự án"), { target: { value: "Cổng thông tin sinh viên" } });
    view.rerender(<AiCopilotDrawer {...props} inlineSelection={{ text: "một cổng", sourceText: cv.data.summary }} />);
    expect(screen.getByRole("button", { name: "Đề xuất cách viết" })).toBeVisible();
    expect(screen.getByText("một cổng")).toBeVisible();
    selectMode("Tạo bản nháp");
    expect(screen.getByLabelText(/Mô tả công việc/)).toHaveValue("Xây dựng web");
    expect(screen.getByLabelText("Dự án")).toHaveValue("Cổng thông tin sinh viên");
});

test("reports evidence and offers skill development without changing the CV", async () => {
    const document = createDocument();
    const onApplyChanges = jest.fn(() => true);
    analyzeCv.mockResolvedValue({
        status: "success",
        analysis: {
            cv_score: 72,
            overall_feedback: "Cần nêu rõ đóng góp.",
            improved_summary: "Phát triển cổng thông tin.",
            content_suggestions: [{ section: "experience", suggestion: "Nêu phần API bạn phụ trách." }],
            missing_skills: [{ skill: "Kiểm thử", reason: "Công việc cần viết test.", importance: "Cao" }],
            job_fit: { requirements: [{ requirement: "Dự án web", status: "supported", evidence: "Xây dựng một cổng thông tin.", action: "Nêu công nghệ." }] },
        },
    });
    render(<AiCopilotDrawer cvData={document} onApplyChanges={onApplyChanges} pageCount={2} />);
    expect(screen.getByText("Bố cục hiện tại khoảng 2 trang A4.")).toBeVisible();
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/), { target: { value: "Dự án web" } });
    fireEvent.click(screen.getByRole("button", { name: "Phân tích CV" }));
    expect(await screen.findByText("Có bằng chứng")).toBeVisible();
    expect(screen.getByText("Công việc cần viết test.")).toBeVisible();
    expect(screen.getByText("Nêu phần API bạn phụ trách.")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Thêm kỹ năng/ })).not.toBeInTheDocument();
    expect(analyzeCv).toHaveBeenCalledWith(document, expect.objectContaining({ jobDescription: "Dự án web" }));
    expect(onApplyChanges).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng tóm tắt" }));
    expect(onApplyChanges).toHaveBeenCalledWith(document, [{ section: "summary", text: "Phát triển cổng thông tin." }]);
});

test("keeps a rewrite as a preview and stops a stale result from being applied", async () => {
    const document = createDocument();
    const onApplyChanges = jest.fn(() => true);
    improveText.mockResolvedValue({ status: "success", data: {
        original_text: document.data.summary,
        improved_text: "Phát triển cổng thông tin.",
        explanation: "Viết lại súc tích.",
    } });
    const { rerender } = render(<AiCopilotDrawer cvData={document} onApplyChanges={onApplyChanges} />);
    selectMode("Viết lại");
    fireEvent.click(screen.getByRole("button", { name: "Đề xuất cách viết" }));
    const apply = await screen.findByRole("button", { name: "Áp dụng đoạn viết lại" });
    expect(apply).toBeEnabled();
    expect(onApplyChanges).not.toHaveBeenCalled();
    rerender(<AiCopilotDrawer cvData={{ ...document, data: { ...document.data, summary: "Đã chỉnh sửa." } }} onApplyChanges={onApplyChanges} />);
    expect(screen.getByRole("status")).toHaveTextContent("Nội dung đã thay đổi");
    expect(apply).toBeDisabled();
});

test("a draft uses facts and JD, and applies only confirmed sections with real headings", async () => {
    const document = createDocument();
    const onApplyChanges = jest.fn(() => true);
    draftCv.mockResolvedValue({
        status: "success", data: {
            summary: "Phát triển cổng thông tin.", project_bullets: ["Tích hợp tính năng tìm kiếm."],
        },
    });
    render(<AiCopilotDrawer cvData={document} onApplyChanges={onApplyChanges} />);
    selectMode("Tạo bản nháp");
    fireEvent.change(screen.getByLabelText("Dự án"), { target: { value: "Làm tính năng tìm kiếm" } });
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/), { target: { value: "Xây công cụ tìm kiếm" } });
    fireEvent.submit(screen.getByLabelText("Dự án").closest("form"));
    expect(await screen.findByText("Tích hợp tính năng tìm kiếm.")).toBeVisible();
    expect(draftCv).toHaveBeenCalledWith(expect.objectContaining({
        projectNotes: "Làm tính năng tìm kiếm", jobDescription: "Xây công cụ tìm kiếm", targetRole: "Lập trình viên",
    }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    fireEvent.click(screen.getByLabelText("Thay tóm tắt của CV"));
    fireEvent.click(screen.getByLabelText("Thêm mục dự án"));
    const apply = screen.getByRole("button", { name: "Áp dụng phần đã chọn" });
    expect(apply).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Tên dự án"), { target: { value: "Cổng tuyển dụng" } });
    fireEvent.click(apply);
    const [, changes] = onApplyChanges.mock.calls[0];
    const updated = applyReviewChanges(document, changes);
    expect(updated.data.summary).toBe(document.data.summary);
    expect(updated.data.projects).toHaveLength(1);
    expect(updated.data.projects[0]).toMatchObject({
        name: "Cổng tuyển dụng", description: "• Tích hợp tính năng tìm kiếm.",
    });
    expect(updated.settings.visibleSections.projects).toBe(true);
    expect(document.settings.visibleSections.projects).toBe(false);
});

test("shows the provider error and keeps the manual checklist available", async () => {
    analyzeCv.mockResolvedValue({ status: "error", code: "ai_monthly_limit", message: "Đã hết hạn mức AI tháng này." });
    render(<AiCopilotDrawer cvData={createDocument()} onApplyChanges={jest.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Phân tích CV" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Đã hết hạn mức AI tháng này.");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("2/5 mục")).toBeVisible();
});

test("keeps AI inputs across Studio modes and clears them when starting another CV", () => {
    render(<MemoryRouter initialEntries={["/cv/builder?mode=sample&template=ats&tab=ai"]}><CVBuilderPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/Mô tả công việc/), { target: { value: "Nội dung JD" } });
    const modeNav = within(screen.getByRole("navigation", { name: "Chế độ CV" }));
    fireEvent.click(modeNav.getByRole("button", { name: "Xem trước" }));
    expect(screen.queryByRole("complementary", { name: "Trợ lý AI cho CV" })).not.toBeInTheDocument();
    fireEvent.click(modeNav.getByRole("button", { name: "Trợ lý AI" }));
    expect(screen.getByLabelText(/Mô tả công việc/)).toHaveValue("Nội dung JD");
    fireEvent.click(screen.getByTestId("btn-global-reset"));
    fireEvent.click(screen.getByTestId("btn-reset-all-blank"));
    expect(screen.getByLabelText(/Mô tả công việc/)).toHaveValue("");
});
