import React, { useState } from "react";
import { FiBold, FiItalic, FiUnderline, FiCheck } from "react-icons/fi";
import { BsStars } from "react-icons/bs";
import { improveText } from "../../../../services/cvAiService";

const FONT_SIZES = ["12px", "13px", "14px", "14.3px", "15px", "16px"];
const FONT_FAMILIES = ["Lexend", "Roboto", "Inter", "Arial", "Montserrat"];

const FloatingToolbar = ({
    position,
    selectedText,
    onApplyFormat,
    onReplaceSelectedText,
    themeColor = "#00b14f",
}) => {
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiSuccess, setAiSuccess] = useState(false);

    if (!position || !position.visible) return null;

    const handleFormat = (command, value = null) => {
        document.execCommand(command, false, value);
        if (onApplyFormat) onApplyFormat(command, value);
    };

    const handleAiRewrite = async () => {
        const textToImprove = selectedText || window.getSelection()?.toString();
        if (!textToImprove || textToImprove.trim() === "") return;

        setIsAiLoading(true);
        setAiSuccess(false);

        try {
            const res = await improveText({ text: textToImprove });
            if (res && res.data && res.data.improved_text) {
                if (onReplaceSelectedText) {
                    onReplaceSelectedText(res.data.improved_text);
                } else {
                    document.execCommand("insertText", false, res.data.improved_text);
                }
                setAiSuccess(true);
                setTimeout(() => setAiSuccess(false), 2000);
            }
        } catch {
            // Error handling
        } finally {
            setIsAiLoading(false);
        }
    };

    return (
        <div
            className="floating-formatting-toolbar"
            style={{
                top: `${position.top}px`,
                left: `${position.left}px`,
            }}
            onMouseDown={(e) => e.preventDefault()} // Ngăn mất selection khi click toolbar
        >
            {/* Font size */}
            <select
                className="toolbar-select font-size-select"
                onChange={(e) => handleFormat("fontSize", e.target.value)}
                defaultValue="14.3px"
                aria-label="Cỡ chữ"
            >
                {FONT_SIZES.map((size) => (
                    <option key={size} value={size}>
                        {size}
                    </option>
                ))}
            </select>

            {/* Font family */}
            <select
                className="toolbar-select font-family-select"
                onChange={(e) => handleFormat("fontName", e.target.value)}
                defaultValue="Lexend"
                aria-label="Font chữ"
            >
                {FONT_FAMILIES.map((font) => (
                    <option key={font} value={font}>
                        {font}
                    </option>
                ))}
            </select>

            {/* Color Indicator */}
            <div
                className="toolbar-color-circle"
                style={{ backgroundColor: themeColor }}
                title="Màu chủ đề"
            />

            <div className="toolbar-divider" />

            {/* Bold */}
            <button
                type="button"
                className="btn-toolbar-format"
                onClick={() => handleFormat("bold")}
                title="In đậm (Bold)"
                aria-label="In đậm"
            >
                <FiBold size={14} />
            </button>

            {/* Italic */}
            <button
                type="button"
                className="btn-toolbar-format"
                onClick={() => handleFormat("italic")}
                title="In nghiêng (Italic)"
                aria-label="In nghiêng"
            >
                <FiItalic size={14} />
            </button>

            {/* Underline */}
            <button
                type="button"
                className="btn-toolbar-format"
                onClick={() => handleFormat("underline")}
                title="Gạch chân (Underline)"
                aria-label="Gạch chân"
            >
                <FiUnderline size={14} />
            </button>

            <div className="toolbar-divider" />

            {/* AI Viết Lại (Sparkles button) */}
            <button
                type="button"
                className={`btn-toolbar-ai ${aiSuccess ? "success" : ""}`}
                onClick={handleAiRewrite}
                disabled={isAiLoading}
                title="AI Viết lại câu chữ chuyên nghiệp chuẩn ATS"
            >
                {aiSuccess ? (
                    <>
                        <FiCheck size={13} style={{ marginRight: 4 }} /> Đã sửa
                    </>
                ) : isAiLoading ? (
                    "Đang sửa..."
                ) : (
                    <>
                        <BsStars size={13} style={{ marginRight: 4, color: "#f59e0b" }} /> AI Viết lại
                    </>
                )}
            </button>
        </div>
    );
};

export default FloatingToolbar;
