import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { FiCheck, FiEye, FiGlobe } from "react-icons/fi";
import { CATEGORIES, LANGUAGES, TEMPLATES } from "./templateData";
import TemplatePreviewModal from "./TemplatePreviewModal";
import { TemplateRenderer } from "../cvBuilder/components/CanvasA4";
import { createDefaultCvData, getPresetForTemplate } from "../cvBuilder/utils/defaultCvData";
import "../cvBuilder/style.scss";
import "./style.scss";

/**
 * Hiển thị trực tiếp bản vẽ CV thật thu nhỏ chuẩn tỉ lệ A4 ngay ngoài thẻ danh sách mẫu
 */
const LiveTemplateCardPreview = ({ template, activeColor }) => {
    const sampleCvData = useMemo(() => {
        const presetKey = template.presetKey || getPresetForTemplate(template.id);
        return createDefaultCvData({
            presetKey,
            settings: {
                templateId: template.id,
                themeColor: activeColor || template.defaultColor,
                fontFamily: template.fontFamily || "Lexend",
                fontSize: 13,
                lineHeight: 1.45,
            },
        });
    }, [template, activeColor]);

    return (
        <div className="live-a4-thumbnail-viewport" aria-hidden="true">
            <div className="live-a4-scaled-sheet cv-studio-workspace">
                <div
                    className={`cv-paper-a4 tpl-paper-${template.id} preview-mode`}
                    style={{
                        fontFamily: `${template.fontFamily || "Lexend"}, sans-serif`,
                        fontSize: "13px",
                        lineHeight: 1.45,
                    }}
                >
                    <TemplateRenderer cvData={sampleCvData} isPreviewMode={true} />
                </div>
            </div>
        </div>
    );
};

const CVTemplatesPage = () => {
    const [activeCategory, setActiveCategory] = useState("Tất cả");
    const [activeLanguage, setActiveLanguage] = useState("vi");
    const [cardColors, setCardColors] = useState(() => {
        const initial = {};
        TEMPLATES.forEach((t) => {
            initial[t.id] = t.defaultColor;
        });
        return initial;
    });
    const [previewModal, setPreviewModal] = useState({ isOpen: false, template: null });

    const navigate = useNavigate();

    // Lọc mẫu theo danh mục
    const filteredTemplates = TEMPLATES.filter((tpl) => {
        if (activeCategory === "Tất cả") return true;
        return tpl.category === activeCategory;
    });

    const handleSelectColor = (templateId, color) => {
        setCardColors((prev) => ({
            ...prev,
            [templateId]: color,
        }));
    };

    const handleUseTemplate = (template) => {
        const selectedColor = cardColors[template.id] || template.defaultColor || "#1a3c5e";
        const presetKey = template.presetKey || getPresetForTemplate(template.id);
        navigate(
            `/cv/builder?template=${template.id}&color=${encodeURIComponent(selectedColor)}&lang=${activeLanguage}&preset=${presetKey}`
        );
    };

    const handleOpenPreview = (template) => {
        setPreviewModal({ isOpen: true, template });
    };

    const handleClosePreview = () => {
        setPreviewModal({ isOpen: false, template: null });
    };

    return (
        <div className="cv-templates-page" data-testid="cv-templates-page">
            {/* Header Hero Banner */}
            <div className="gallery-hero">
                <div className="hero-content">
                    <span className="hero-subtitle">KHO MẪU CV XIN VIỆC CHUẨN HÓA 2026</span>
                    <h1 className="hero-title">Mẫu CV xin việc chuyên nghiệp & ấn tượng</h1>
                    <p className="hero-desc">
                        Xem trực tiếp toàn bộ bố cục mẫu CV ngay bên dưới, đổi tông màu yêu thích và chỉnh sửa tự do từng đoạn trên giấy A4.
                    </p>
                </div>
            </div>

            {/* Filter Toolbar Bar */}
            <div className="gallery-toolbar-container">
                <div className="gallery-toolbar">
                    {/* Category Pills */}
                    <div className="category-pills">
                        {CATEGORIES.map((category) => (
                            <button
                                key={category}
                                type="button"
                                className={`pill-btn ${activeCategory === category ? "active" : ""}`}
                                onClick={() => setActiveCategory(category)}
                            >
                                {activeCategory === category && <FiCheck className="pill-check-icon" />}
                                {category}
                            </button>
                        ))}
                    </div>

                    {/* Language Selector Dropdown */}
                    <div className="language-selector-wrapper">
                        <FiGlobe className="lang-icon" />
                        <select
                            className="language-dropdown"
                            value={activeLanguage}
                            onChange={(e) => setActiveLanguage(e.target.value)}
                            aria-label="Chọn ngôn ngữ CV"
                        >
                            {LANGUAGES.map((lang) => (
                                <option key={lang.code} value={lang.code}>
                                    {lang.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Templates Grid */}
            <div className="templates-grid-wrapper">
                <div className="templates-grid">
                    {filteredTemplates.map((template) => {
                        const currentColor = cardColors[template.id] || template.defaultColor;

                        return (
                            <div
                                key={template.id}
                                className="template-card"
                                data-testid={`template-card-${template.id}`}
                            >
                                {/* Thumbnail Container: Hiển thị trực tiếp mẫu CV thật thu nhỏ (Khớp Ảnh 2 TopCV) */}
                                <div className="card-thumbnail-box">
                                    <LiveTemplateCardPreview
                                        template={template}
                                        activeColor={currentColor}
                                    />

                                    {/* Badge */}
                                    {template.badge && (
                                        <div
                                            className="template-badge"
                                            style={{
                                                backgroundColor: "#ffffffeb",
                                                color: currentColor,
                                                borderColor: `${currentColor}35`,
                                            }}
                                        >
                                            {template.badge}
                                        </div>
                                    )}

                                    {/* Hover Actions Overlay */}
                                    <div className="thumbnail-hover-overlay">
                                        <button
                                            type="button"
                                            className="btn-use-now"
                                            style={{ backgroundColor: currentColor }}
                                            onClick={() => handleUseTemplate(template)}
                                        >
                                            Dùng mẫu này
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-preview-now"
                                            onClick={() => handleOpenPreview(template)}
                                        >
                                            <FiEye size={16} style={{ marginRight: 6 }} /> Xem trước
                                        </button>
                                    </div>
                                </div>

                                {/* Color Swatch Palette Circles (Đổi màu trực tiếp mẫu CV ngay trên thẻ) */}
                                <div className="card-swatches">
                                    {template.swatches.map((color) => (
                                        <button
                                            key={color}
                                            type="button"
                                            className={`swatch-circle ${
                                                currentColor.toLowerCase() === color.toLowerCase()
                                                    ? "selected"
                                                    : ""
                                            }`}
                                            style={{ backgroundColor: color }}
                                            onClick={() => handleSelectColor(template.id, color)}
                                            title={`Chọn tông màu ${color}`}
                                            aria-label={`Màu ${color}`}
                                        />
                                    ))}
                                </div>

                                {/* Card Info */}
                                <div className="card-meta">
                                    <h3
                                        className="template-name"
                                        onClick={() => handleUseTemplate(template)}
                                        style={{ cursor: "pointer" }}
                                    >
                                        {template.name}
                                    </h3>
                                    <p className="template-desc">{template.description}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {filteredTemplates.length === 0 && (
                    <div className="empty-templates-state">
                        <p>Không tìm thấy mẫu CV nào thuộc phân loại này.</p>
                        <button
                            type="button"
                            className="btn-reset-filter"
                            onClick={() => setActiveCategory("Tất cả")}
                        >
                            Xem tất cả mẫu
                        </button>
                    </div>
                )}
            </div>

            {/* Preview Modal */}
            {previewModal.isOpen && (
                <TemplatePreviewModal
                    template={previewModal.template}
                    activeColor={cardColors[previewModal.template.id]}
                    onClose={handleClosePreview}
                />
            )}
        </div>
    );
};

export default CVTemplatesPage;
