import React, { useRef, useState, useEffect } from "react";
import StandardTemplate from "../templates/StandardTemplate";
import EntryLevelTemplate from "../templates/EntryLevelTemplate";
import ElegantTemplate from "../templates/ElegantTemplate";
import CreativeDesignerTemplate from "../templates/CreativeDesignerTemplate";
import MinimalExpertTemplate from "../templates/MinimalExpertTemplate";
import FriendlyModernTemplate from "../templates/FriendlyModernTemplate";
import ModernTemplate from "../templates/ModernTemplate";
import HarvardTemplate from "../templates/HarvardTemplate";
import AtsTemplate from "../templates/AtsTemplate";

export const TemplateRenderer = ({ cvData, onChangeData, isPreviewMode = false }) => {
    const templateId = cvData?.settings?.templateId || "standard";
    const props = {
        cvData,
        onChangeData,
        isPreviewMode,
    };

    switch (templateId) {
        case "entry-level":
            return <EntryLevelTemplate {...props} />;
        case "elegant":
            return <ElegantTemplate {...props} />;
        case "creative-designer":
            return <CreativeDesignerTemplate {...props} />;
        case "minimal-expert":
            return <MinimalExpertTemplate {...props} />;
        case "friendly-modern":
            return <FriendlyModernTemplate {...props} />;
        case "modern":
            return <ModernTemplate {...props} />;
        case "harvard":
            return <HarvardTemplate {...props} />;
        case "ats":
            return <AtsTemplate {...props} />;
        case "standard":
        default:
            return <StandardTemplate {...props} />;
    }
};

const CanvasA4 = ({
    cvData,
    onChangeData,
    isPreviewMode,
    zoom = 1.0,
    onTextSelection,
}) => {
    const canvasRef = useRef(null);
    const [pageCount, setPageCount] = useState(1);

    // Theo dõi chiều cao thực tế của tờ CV để hiển thị vạch báo ngắt trang A4 (mỗi trang 1123px)
    useEffect(() => {
        const el = canvasRef.current;
        if (!el) return;

        const updateHeight = () => {
            const h = el.scrollHeight || 1123;
            const pages = Math.max(1, Math.ceil((h - 20) / 1123));
            setPageCount(pages);
        };

        updateHeight();

        if (typeof ResizeObserver !== "undefined") {
            const observer = new ResizeObserver(updateHeight);
            observer.observe(el);
            return () => observer.disconnect();
        }
    }, [cvData]);

    // Bắt sự kiện bôi đen text để hiển thị Floating Toolbar
    const handleMouseUp = () => {
        if (isPreviewMode) return;
        if (typeof window === "undefined" || !window.getSelection) return;
        const selection = window.getSelection();
        if (selection && selection.toString().trim().length > 0 && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            if (onTextSelection) {
                onTextSelection({
                    visible: true,
                    top: Math.max(68, rect.top - 48),
                    left: Math.max(16, rect.left),
                    text: selection.toString().trim(),
                });
            }
        }
    };

    const fontFamily = cvData?.settings?.fontFamily || "Lexend";
    const fontSize = cvData?.settings?.fontSize || 14;
    const lineHeight = cvData?.settings?.lineHeight || 1.5;
    const templateId = cvData?.settings?.templateId || "standard";

    return (
        <div className="canvas-viewport-wrapper">
            <div
                className="canvas-zoom-container"
                style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "top center",
                    transition: "transform 0.15s ease",
                }}
            >
                <div
                    ref={canvasRef}
                    className={`cv-paper-a4 tpl-paper-${templateId} ${isPreviewMode ? "preview-mode" : "editing-mode"}`}
                    style={{
                        fontFamily: `${fontFamily}, sans-serif`,
                        fontSize: `${fontSize}px`,
                        lineHeight: lineHeight,
                    }}
                    onMouseUp={handleMouseUp}
                    data-testid="cv-paper-a4"
                >
                    <TemplateRenderer
                        cvData={cvData}
                        onChangeData={onChangeData}
                        isPreviewMode={isPreviewMode}
                    />

                    {/* Vạch kẻ đứt nét báo hiệu ranh giới trang A4 khi nội dung sang trang 2+ */}
                    {!isPreviewMode &&
                        pageCount > 1 &&
                        Array.from({ length: pageCount - 1 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="a4-page-break-indicator"
                                style={{ top: `${(idx + 1) * 1123}px` }}
                            >
                                <span className="page-break-badge">
                                    Hết trang {idx + 1} • Bắt đầu trang {idx + 2} (Khổ chuẩn A4)
                                </span>
                            </div>
                        ))}
                </div>
            </div>
        </div>
    );
};

export default CanvasA4;
