import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { TemplateRenderer } from "../../pages/users/cvBuilder/components/CanvasA4";
import { applyReviewChanges } from "../../pages/users/cvBuilder/utils/cvReview";
import { createBlankCvData } from "../../pages/users/cvBuilder/utils/defaultCvData";
import { TEMPLATES } from "../../pages/users/cvTemplates/templateData";

test.each(TEMPLATES.map(({ id }) => id))("%s displays AI education draft and rewrite in edit and preview", (templateId) => {
    const document = createBlankCvData({ settings: { templateId } });
    const previous = { id: "legacy", school: "Đại học Giáo dục", courses: "Khoa học máy tính" };
    document.data.education = [previous];
    document.settings.visibleSections.education = false;
    const draftText = "• Tổ chức buổi giới thiệu công cụ thiết kế.\n• Hoàn thành bài tập nghiên cứu người dùng.";
    const draft = applyReviewChanges(document, [{
        section: "education", heading: "Trung tâm Thiết kế", text: draftText,
    }]);
    const onChange = jest.fn();
    const { rerender } = render(<TemplateRenderer cvData={draft} isPreviewMode onChangeData={onChange} />);

    expect(screen.getByText("Đại học Giáo dục")).toBeInTheDocument();
    expect(screen.getByText("Trung tâm Thiết kế")).toBeInTheDocument();
    expect(screen.getByText(/Hoàn thành bài tập nghiên cứu người dùng/)).toHaveAttribute("contenteditable", "false");
    expect(draft.data.education[0]).toEqual(previous);

    const edited = applyReviewChanges(draft, [{
        path: ["data", "education", 1, "description"], text: "Hoàn thành bài tập nghiên cứu người dùng và trình bày kết quả.",
    }]);
    const revisedText = edited.data.education[1].description;
    rerender(<TemplateRenderer cvData={edited} isPreviewMode onChangeData={onChange} />);
    expect(screen.getByText(revisedText)).toBeInTheDocument();
    expect(screen.queryByText(/Tổ chức buổi giới thiệu công cụ thiết kế/)).not.toBeInTheDocument();

    rerender(<TemplateRenderer cvData={edited} onChangeData={onChange} />);
    const editable = screen.getByText(revisedText);
    expect(editable).toHaveAttribute("contenteditable", "true");
    editable.innerText = "Mô tả được chỉnh sửa thủ công.";
    fireEvent.blur(editable);
    expect(onChange).toHaveBeenLastCalledWith(["data", "education"], [
        previous, { ...edited.data.education[1], description: "Mô tả được chỉnh sửa thủ công." },
    ]);
});
