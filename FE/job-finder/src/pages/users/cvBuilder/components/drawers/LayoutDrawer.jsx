import React from "react";
import { FiChevronUp, FiChevronDown } from "react-icons/fi";

const LAYOUTS = [
    { id: "1-column", label: "1 cột dọc (Chuẩn ATS)", desc: "Tối ưu hóa cho hệ thống quét tự động" },
    { id: "2-column-left", label: "2 cột (Thông tin bên trái)", desc: "Cột phụ trái 30%, nội dung chính phải 70%" },
    { id: "2-column-right", label: "2 cột (Thông tin bên phải)", desc: "Nội dung chính trái 70%, cột phụ phải 30%" },
    { id: "2-column-balanced", label: "2 cột cân bằng", desc: "Hai cột chia đều tỷ lệ 50 / 50" },
];

const SECTION_LABELS = {
    summary: "Mục tiêu nghề nghiệp",
    experience: "Kinh nghiệm làm việc",
    education: "Học vấn",
    skills: "Kỹ năng chuyên môn",
    projects: "Dự án tiêu biểu",
    certifications: "Chứng chỉ",
    activities: "Hoạt động",
    awards: "Giải thưởng",
    interests: "Sở thích",
    references: "Người tham chiếu",
};

const LayoutDrawer = ({
    currentLayout = "2-column-left",
    onSelectLayout,
    sectionOrder = [],
    onReorderSections,
    visibleSections = {},
}) => {
    const handleMoveUp = (index) => {
        if (index <= 0) return;
        const newOrder = [...sectionOrder];
        const temp = newOrder[index - 1];
        newOrder[index - 1] = newOrder[index];
        newOrder[index] = temp;
        onReorderSections(newOrder);
    };

    const handleMoveDown = (index) => {
        if (index >= sectionOrder.length - 1) return;
        const newOrder = [...sectionOrder];
        const temp = newOrder[index + 1];
        newOrder[index + 1] = newOrder[index];
        newOrder[index] = temp;
        onReorderSections(newOrder);
    };

    return (
        <div className="drawer-layout">
            {/* 1. Kiểu Bố Cục */}
            <div className="drawer-section">
                <label className="section-label">KIỂU BỐ CỤC TRANG</label>
                <div className="layout-cards-list">
                    {LAYOUTS.map((layout) => {
                        const isSelected = currentLayout === layout.id;
                        return (
                            <div
                                key={layout.id}
                                className={`layout-option-card ${isSelected ? "selected" : ""}`}
                                onClick={() => onSelectLayout(layout.id)}
                            >
                                <div className="layout-card-header">
                                    <span className="layout-card-title">{layout.label}</span>
                                    {isSelected && <span className="active-dot" />}
                                </div>
                                <p className="layout-card-desc">{layout.desc}</p>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 2. Sắp Xếp Thứ Tự Các Mục */}
            <div className="drawer-section">
                <label className="section-label">THỨ TỰ HIỂN THỊ CÁC MỤC</label>
                <p className="order-hint">Sử dụng các mũi tên để đẩy mục lên trên hoặc xuống dưới.</p>

                <div className="reorder-items-list">
                    {sectionOrder.map((key, index) => {
                        const isVisible = visibleSections[key] !== false;
                        if (!isVisible) return null;

                        return (
                            <div key={key} className="reorder-item-row">
                                <span className="reorder-num">{index + 1}</span>
                                <span className="reorder-name">{SECTION_LABELS[key] || key}</span>

                                <div className="reorder-btn-group">
                                    <button
                                        type="button"
                                        className="btn-reorder"
                                        onClick={() => handleMoveUp(index)}
                                        disabled={index === 0}
                                        title="Di chuyển lên trên"
                                        aria-label="Lên trên"
                                    >
                                        <FiChevronUp size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-reorder"
                                        onClick={() => handleMoveDown(index)}
                                        disabled={index === sectionOrder.length - 1}
                                        title="Di chuyển xuống dưới"
                                        aria-label="Xuống dưới"
                                    >
                                        <FiChevronDown size={16} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default LayoutDrawer;
