import React from "react";
import { FiCheck, FiFolderPlus, FiBriefcase, FiRefreshCw } from "react-icons/fi";
import { TEMPLATES } from "../../../cvTemplates/templateData";

const PRESET_OPTIONS = [
    {
        key: "business_development",
        title: "Kinh doanh & Phát triển thị trường (Sales / BD)",
        candidate: "Lê Quang Dũng",
        desc: "Chuẩn mực TopCV với đầy đủ KPI, doanh thu và mở rộng thị trường.",
    },
    {
        key: "audit_intern",
        title: "Tài chính - Kiểm toán / Thực tập sinh (Audit Intern)",
        candidate: "Nguyễn Minh Trang",
        desc: "Mẫu sinh viên nổi bật GPA, hoạt động CLB và mục tiêu ngắn/dài hạn.",
    },
    {
        key: "restaurant_manager",
        title: "Quản lý Nhà hàng - Khách sạn (Hospitality Manager)",
        candidate: "Nguyễn Quỳnh Như",
        desc: "Mẫu Thanh lịch với 5 năm kinh nghiệm vận hành dịch vụ và quản lý nhân sự.",
    },
    {
        key: "graphic_designer",
        title: "Chuyên viên Thiết kế Đồ hoạ (Graphic Designer)",
        candidate: "Hoàng Quỳnh",
        desc: "Mẫu Sáng tạo Nghệ thuật ấn tượng cho ngành Thiết kế, Đa phương tiện.",
    },
    {
        key: "software_expert",
        title: "Chuyên gia Phần mềm / Kỹ sư CNTT (Software Expert)",
        candidate: "Phạm Mỹ Linh",
        desc: "Mẫu Chuyên gia Tối giản làm nổi bật lĩnh vực chuyên môn và thành tựu kỹ thuật.",
    },
    {
        key: "friendly_sales",
        title: "Trưởng nhóm Kinh doanh / Chăm sóc KH (Sales Lead)",
        candidate: "Nguyễn Hoàng Quỳnh",
        desc: "Mẫu Hiện đại Thân thiện với lời chào ấn tượng và thang điểm kỹ năng trực quan.",
    },
    {
        key: "software_engineer",
        title: "Kỹ sư Fullstack / Kiến trúc hệ thống (Senior Dev)",
        candidate: "Nguyễn Thành Nam",
        desc: "Chuẩn Harvard & ATS với công nghệ hiện đại, kiến trúc Microservices & Cloud.",
    },
    {
        key: "digital_marketing",
        title: "Digital Marketing & Truyền thông số (Performance)",
        candidate: "Trần Mai Phương",
        desc: "Hồ sơ Marketing thực chiến với chỉ số ROAS, ngân sách Ads và chiến dịch SEO.",
    },
];

const SwitchTemplateDrawer = ({ currentTemplateId, onSelectTemplate, onLoadPreset }) => {
    return (
        <div className="drawer-switch-template">
            {/* Phân vùng 1: Đổi giao diện mẫu */}
            <div className="drawer-section-group">
                <h4 className="drawer-subgroup-title">
                    <FiBriefcase size={14} style={{ marginRight: 6 }} /> Kho 9 Mẫu Thiết Kế CV
                </h4>
                <p className="drawer-intro">
                    Nhấp vào mẫu để đổi khung thiết kế ngay lập tức (giữ nguyên chữ đã viết) hoặc nạp kèm nội dung mẫu gốc của thiết kế đó.
                </p>

                <div className="template-cards-drawer-list">
                    {TEMPLATES.map((tpl) => {
                        const isSelected = currentTemplateId === tpl.id;

                        return (
                            <div
                                key={tpl.id}
                                className={`tpl-switch-card ${isSelected ? "selected" : ""}`}
                                onClick={() => onSelectTemplate(tpl.id, tpl, false)}
                            >
                                <div className="tpl-card-top">
                                    <div className="tpl-name-wrap">
                                        <span
                                            className="tpl-color-dot"
                                            style={{
                                                width: 10,
                                                height: 10,
                                                borderRadius: "50%",
                                                backgroundColor: tpl.defaultColor,
                                                display: "inline-block",
                                            }}
                                        />
                                        <strong className="tpl-title">{tpl.name}</strong>
                                        <span className="tpl-category-badge">{tpl.category}</span>
                                    </div>
                                    {isSelected && (
                                        <span className="current-badge">
                                            <FiCheck size={14} style={{ marginRight: 4 }} /> Đang dùng
                                        </span>
                                    )}
                                </div>

                                <p className="tpl-desc-mini">{tpl.description}</p>

                                <div className="tpl-card-drawer-actions">
                                    <button
                                        type="button"
                                        className="btn-tpl-drawer-apply"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSelectTemplate(tpl.id, tpl, false);
                                        }}
                                    >
                                        Đổi khung thiết kế
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-tpl-drawer-sample"
                                        style={{ color: tpl.defaultColor, borderColor: `${tpl.defaultColor}50` }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSelectTemplate(tpl.id, tpl, true);
                                        }}
                                    >
                                        <FiRefreshCw size={11} /> Nạp cả nội dung mẫu
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Phân vùng 2: Nạp dữ liệu mẫu theo ngành nghề */}
            {onLoadPreset && (
                <div
                    className="drawer-section-group"
                    style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid #e2e8f0" }}
                >
                    <h4 className="drawer-subgroup-title" style={{ color: "#00b14f" }}>
                        <FiFolderPlus size={14} style={{ marginRight: 6 }} /> Bộ Nội Dung Mẫu Theo Ngành Nghề
                    </h4>
                    <p className="drawer-intro">
                        Nạp ngay bộ hồ sơ mẫu thực tế theo vị trí công việc để tham khảo hoặc chỉnh sửa nhanh (có thể bấm Hoàn tác Ctrl+Z bất cứ lúc nào).
                    </p>

                    <div
                        className="preset-cards-list"
                        style={{ display: "flex", flexDirection: "column", gap: 10 }}
                    >
                        {PRESET_OPTIONS.map((item) => (
                            <div
                                key={item.key}
                                className="preset-item-card"
                                style={{
                                    padding: "12px",
                                    border: "1.5px solid #e2e8f0",
                                    borderRadius: "10px",
                                    background: "#f8fafc",
                                    cursor: "pointer",
                                    transition: "all 0.2s ease",
                                }}
                                onClick={() => onLoadPreset(item.key)}
                            >
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                    <strong style={{ fontSize: "13px", color: "#1e293b" }}>{item.title}</strong>
                                </div>
                                <div
                                    style={{
                                        fontSize: "11.5px",
                                        color: "#00b14f",
                                        fontWeight: 600,
                                        marginBottom: 2,
                                    }}
                                >
                                    Ứng viên mẫu: {item.candidate}
                                </div>
                                <p style={{ margin: 0, fontSize: "11.5px", color: "#64748b", lineHeight: 1.4 }}>
                                    {item.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SwitchTemplateDrawer;
