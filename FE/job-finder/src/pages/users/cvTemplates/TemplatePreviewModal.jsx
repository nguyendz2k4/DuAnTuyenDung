import React, { useState, useMemo } from "react";
import { FiX, FiZoomIn, FiZoomOut, FiCheck, FiArrowLeft, FiCheckCircle } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { TemplateRenderer } from "../cvBuilder/components/CanvasA4";
import { createDefaultCvData, getPresetForTemplate } from "../cvBuilder/utils/defaultCvData";

const TemplatePreviewModal = ({ template, activeColor, onClose }) => {
    const [zoom, setZoom] = useState(0.85);
    const [currentColor, setCurrentColor] = useState(activeColor || template?.defaultColor || "#00b14f");
    const [createMode, setCreateMode] = useState("sample"); // "sample" | "restore" | "blank"
    const navigate = useNavigate();

    const presetKey = template ? (template.presetKey || getPresetForTemplate(template.id)) : "business_development";

    const previewCvData = useMemo(() => {
        if (!template) return null;
        return createDefaultCvData({
            presetKey,
            settings: {
                templateId: template.id,
                themeColor: currentColor,
                fontFamily: template.fontFamily || "Lexend",
                fontSize: 14,
                lineHeight: 1.5,
            },
        });
    }, [template, presetKey, currentColor]);

    if (!template) return null;

    const handleZoomIn = () => {
        setZoom((prev) => Math.min(1.3, Math.round((prev + 0.1) * 10) / 10));
    };

    const handleZoomOut = () => {
        setZoom((prev) => Math.max(0.5, Math.round((prev - 0.1) * 10) / 10));
    };

    const handleProceedToBuilder = () => {
        const colorParam = currentColor;
        navigate(
            `/cv/builder?template=${template.id}&color=${encodeURIComponent(colorParam)}&mode=${createMode}&preset=${presetKey}`
        );
    };

    const colorSwatches = template.swatches || [
        currentColor,
        "#00b14f",
        "#1e293b",
        "#2563eb",
        "#e11d48",
    ];

    return (
        <div className="cv-preview-modal-overlay" onClick={onClose}>
            <div
                className="cv-preview-modal-dialog"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
            >
                {/* Header Modal */}
                <div className="modal-header">
                    <div className="header-info">
                        <h3>{template.name}</h3>
                        <span className="badge" style={{ backgroundColor: `${currentColor}15`, color: currentColor }}>
                            {template.category}
                        </span>

                        {/* Color Swatch Dots on Header */}
                        <div className="modal-swatch-list">
                            {colorSwatches.map((c, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    className={`swatch-circle-btn ${currentColor === c ? "active" : ""}`}
                                    style={{ backgroundColor: c }}
                                    onClick={() => setCurrentColor(c)}
                                    title={`Đổi màu sang ${c}`}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="header-actions">
                        <div className="zoom-controls">
                            <button
                                type="button"
                                className="zoom-btn"
                                onClick={handleZoomOut}
                                title="Thu nhỏ"
                                aria-label="Thu nhỏ"
                            >
                                <FiZoomOut size={16} />
                            </button>
                            <span className="zoom-label">{Math.round(zoom * 100)}%</span>
                            <button
                                type="button"
                                className="zoom-btn"
                                onClick={handleZoomIn}
                                title="Phóng to"
                                aria-label="Phóng to"
                            >
                                <FiZoomIn size={16} />
                            </button>
                        </div>

                        <button
                            type="button"
                            className="btn-use-template"
                            style={{ backgroundColor: currentColor }}
                            onClick={handleProceedToBuilder}
                        >
                            <FiCheck size={18} style={{ marginRight: 6 }} /> Dùng mẫu này
                        </button>

                        <button
                            type="button"
                            className="btn-close"
                            onClick={onClose}
                            title="Đóng xem trước"
                            aria-label="Đóng"
                        >
                            <FiX size={20} />
                        </button>
                    </div>
                </div>

                {/* Main Modal Body: Split view (Left: Real A4 Template Preview, Right: Options Card) */}
                <div className="modal-body-split">
                    {/* Left Column: Full-fidelity Live Template A4 Sheet Preview */}
                    <div className="modal-preview-scroll-area">
                        <div
                            className="preview-canvas-wrapper cv-studio-workspace"
                            style={{
                                transform: `scale(${zoom})`,
                                transformOrigin: "top center",
                                transition: "transform 0.15s ease",
                                height: "auto",
                                width: "auto",
                                background: "transparent",
                                overflow: "visible",
                            }}
                        >
                            <div
                                className={`cv-paper-a4 tpl-paper-${template.id} preview-mode`}
                                style={{
                                    fontFamily: `${template.fontFamily || "Lexend"}, sans-serif`,
                                    fontSize: "14px",
                                    lineHeight: 1.5,
                                }}
                            >
                                <TemplateRenderer cvData={previewCvData} isPreviewMode={true} />
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Interactive Creation Options Card */}
                    <div className="modal-right-options-panel">
                        <div className="options-card">
                            <h4 className="options-card-title">Bạn muốn tạo CV từ?</h4>

                            <div className="options-radio-group">
                                <label
                                    className={`radio-option-card ${createMode === "sample" ? "selected" : ""}`}
                                    onClick={() => setCreateMode("sample")}
                                >
                                    <input
                                        type="radio"
                                        name="create_mode"
                                        checked={createMode === "sample"}
                                        onChange={() => setCreateMode("sample")}
                                    />
                                    <div className="radio-content">
                                        <strong className="radio-title">Nội dung CV mẫu gợi ý</strong>
                                        <p className="radio-desc">
                                            Điền sẵn nội dung thực tế chuẩn theo mẫu thiết kế này để bạn dễ dàng sửa đổi, thêm/xoá mục tuỳ ý.
                                        </p>
                                    </div>
                                </label>

                                <label
                                    className={`radio-option-card ${createMode === "restore" ? "selected" : ""}`}
                                    onClick={() => setCreateMode("restore")}
                                >
                                    <input
                                        type="radio"
                                        name="create_mode"
                                        checked={createMode === "restore"}
                                        onChange={() => setCreateMode("restore")}
                                    />
                                    <div className="radio-content">
                                        <strong className="radio-title">Khôi phục bản đang soạn</strong>
                                        <p className="radio-desc">
                                            Áp dụng mẫu thiết kế này lên nội dung CV gần nhất bạn đã thao tác trên trình duyệt.
                                        </p>
                                    </div>
                                </label>

                                <label
                                    className={`radio-option-card ${createMode === "blank" ? "selected" : ""}`}
                                    onClick={() => setCreateMode("blank")}
                                >
                                    <input
                                        type="radio"
                                        name="create_mode"
                                        checked={createMode === "blank"}
                                        onChange={() => setCreateMode("blank")}
                                    />
                                    <div className="radio-content">
                                        <strong className="radio-title">Tạo CV từ đầu (Làm trống)</strong>
                                        <p className="radio-desc">
                                            Bắt đầu từ một khung CV sạch sẽ để tự tay nhập từng mục thông tin.
                                        </p>
                                    </div>
                                </label>
                            </div>

                            <div className="options-action-buttons">
                                <button
                                    type="button"
                                    className="btn-primary-create-cv"
                                    style={{ backgroundColor: currentColor }}
                                    onClick={handleProceedToBuilder}
                                >
                                    <FiCheckCircle size={18} style={{ marginRight: 6 }} /> Tạo CV
                                </button>

                                <button
                                    type="button"
                                    className="btn-outline-back"
                                    onClick={onClose}
                                >
                                    <FiArrowLeft size={16} style={{ marginRight: 6 }} /> Quay lại danh sách mẫu CV
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TemplatePreviewModal;
