import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { BsStars } from "react-icons/bs";
import {
    FiArrowLeft,
    FiFileText,
    FiRotateCcw,
    FiRotateCw,
    FiEye,
    FiCheck,
    FiDownload,
    FiZoomIn,
    FiZoomOut,
    FiSave,
    FiRefreshCw,
    FiTrash2,
    FiChevronDown,
} from "react-icons/fi";

const TopControlBar = ({
    cvTitle,
    onChangeTitle,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onResetToSample,
    onResetToBlank,
    isPreviewMode,
    onTogglePreview,
    onOpenAi,
    onSave,
    isSaving,
    isSaved,
    onExportPdf,
    zoom,
    onZoomIn,
    onZoomOut,
    onZoomReset,
}) => {
    const [resetMenuOpen, setResetMenuOpen] = useState(false);
    const [resetFeedback, setResetFeedback] = useState("");
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setResetMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const triggerResetSample = () => {
        if (onResetToSample) onResetToSample();
        setResetMenuOpen(false);
        setResetFeedback("Đã khôi phục mẫu gốc!");
        setTimeout(() => setResetFeedback(""), 2500);
    };

    const triggerResetBlank = () => {
        if (onResetToBlank) onResetToBlank();
        setResetMenuOpen(false);
        setResetFeedback("Đã làm trống CV!");
        setTimeout(() => setResetFeedback(""), 2500);
    };

    return (
        <header className="top-control-bar">
            {/* Left: Back & Editable Title */}
            <div className="top-bar-left">
                <Link to="/cv/templates" className="cv-studio-back" title="Quay lại danh sách mẫu" aria-label="Quay lại danh sách mẫu">
                    <FiArrowLeft size={18} />
                </Link>

                <div className="doc-title-wrapper">
                    <FiFileText className="doc-icon" size={18} />
                    <span className="studio-header-label">Trình tạo CV online</span>
                    <input
                        type="text"
                        className="doc-title-input"
                        value={cvTitle}
                        onChange={(e) => onChangeTitle(e.target.value)}
                        placeholder="CV chưa đặt tên"
                        aria-label="Tên CV"
                    />
                </div>
            </div>

            {/* Center / Right: Actions */}
            <div className="top-bar-right">
                {/* Undo / Redo */}
                <div className="history-buttons">
                    <button
                        type="button"
                        className="btn-history"
                        onClick={onUndo}
                        disabled={!canUndo}
                        title="Hoàn tác (Undo - Ctrl+Z)"
                        aria-label="Hoàn tác"
                    >
                        <FiRotateCcw size={16} />
                    </button>
                    <button
                        type="button"
                        className="btn-history"
                        onClick={onRedo}
                        disabled={!canRedo}
                        title="Làm lại (Redo - Ctrl+Y)"
                        aria-label="Làm lại"
                    >
                        <FiRotateCw size={16} />
                    </button>
                </div>

                {/* Nút Đặt lại (Reset Toàn Bộ CV) */}
                <div className="reset-dropdown-wrapper" ref={menuRef}>
                    <button
                        type="button"
                        className={`btn-action-reset ${resetMenuOpen ? "active" : ""}`}
                        onClick={() => setResetMenuOpen((prev) => !prev)}
                        title="Đặt lại toàn bộ CV hoặc làm trống để viết lại"
                        data-testid="btn-global-reset"
                    >
                        <FiRefreshCw size={14} />
                        <span>{resetFeedback || "Đặt lại CV"}</span>
                        <FiChevronDown size={13} />
                    </button>

                    {resetMenuOpen && (
                        <div className="reset-dropdown-menu" data-testid="reset-dropdown-menu">
                            <div className="reset-menu-header">Đặt lại toàn bộ CV</div>
                            <button
                                type="button"
                                className="reset-menu-item sample"
                                onClick={triggerResetSample}
                                data-testid="btn-reset-all-sample"
                            >
                                <FiRotateCcw size={15} className="item-icon" />
                                <div className="item-text">
                                    <strong>Khôi phục nội dung CV mẫu gốc</strong>
                                    <span>Đưa toàn bộ CV về dữ liệu mẫu ban đầu của thiết kế này</span>
                                </div>
                            </button>
                            <button
                                type="button"
                                className="reset-menu-item blank"
                                onClick={triggerResetBlank}
                                data-testid="btn-reset-all-blank"
                            >
                                <FiTrash2 size={15} className="item-icon" />
                                <div className="item-text">
                                    <strong>Làm trống toàn bộ để tự viết mới</strong>
                                    <span>Xóa nội dung mẫu, giữ lại khung sườn gọn gàng để nhập từ đầu</span>
                                </div>
                            </button>
                            <div className="reset-menu-tip">
                                💡 <strong>Mẹo:</strong> Để reset riêng từng mục (Học vấn, Kinh nghiệm, Kỹ năng...), hãy di chuột vào mục đó trên CV và bấm nút <strong>"Reset đoạn"</strong>.
                            </div>
                        </div>
                    )}
                </div>

                <div className="bar-divider"></div>

                {/* Zoom Controls */}
                <div className="zoom-controls-wrapper">
                    <button
                        type="button"
                        className="btn-zoom"
                        onClick={onZoomOut}
                        title="Thu nhỏ"
                        aria-label="Thu nhỏ"
                    >
                        <FiZoomOut size={15} />
                    </button>
                    <button
                        type="button"
                        className="zoom-percentage-btn"
                        onClick={onZoomReset}
                        title="Đặt lại 100%"
                    >
                        {Math.round(zoom * 100)}%
                    </button>
                    <button
                        type="button"
                        className="btn-zoom"
                        onClick={onZoomIn}
                        title="Phóng to"
                        aria-label="Phóng to"
                    >
                        <FiZoomIn size={15} />
                    </button>
                </div>

                <div className="bar-divider"></div>

                {onOpenAi && (
                    <button type="button" className="btn-action-ai" onClick={onOpenAi}>
                        <BsStars size={16} /> Trợ lý CV
                    </button>
                )}

                {/* Preview Toggle */}
                <button
                    type="button"
                    className={`btn-action-preview ${isPreviewMode ? "active" : ""}`}
                    onClick={onTogglePreview}
                >
                    <FiEye size={16} />
                    <span>{isPreviewMode ? "Chỉnh sửa" : "Xem trước"}</span>
                </button>

                {/* Save CV (Emerald Green) */}
                <button
                    type="button"
                    className="btn-action-save"
                    onClick={onSave}
                    disabled={isSaving}
                >
                    {isSaved ? <FiCheck size={16} /> : <FiSave size={16} />}
                    <span>{isSaved ? "Đã lưu" : isSaving ? "Đang lưu..." : "Lưu CV"}</span>
                </button>

                {/* Export PDF */}
                <button
                    type="button"
                    className="btn-action-export"
                    onClick={onExportPdf}
                    title="Tải bản PDF in ấn nét cao A4"
                >
                    <FiDownload size={16} />
                    <span>Tải PDF</span>
                </button>
            </div>
        </header>
    );
};

export default TopControlBar;
