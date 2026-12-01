import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useSearchParams } from "react-router-dom";
import { FiEdit3, FiEye, FiX } from "react-icons/fi";
import { BsStars } from "react-icons/bs";
import TopControlBar from "./components/TopControlBar";
import LeftSidebar from "./components/LeftSidebar";
import CanvasA4 from "./components/CanvasA4";
import FloatingToolbar from "./components/FloatingToolbar";
import DesignFontDrawer from "./components/drawers/DesignFontDrawer";
import AddSectionDrawer from "./components/drawers/AddSectionDrawer";
import LayoutDrawer from "./components/drawers/LayoutDrawer";
import SwitchTemplateDrawer from "./components/drawers/SwitchTemplateDrawer";
import AiCopilotDrawer from "./components/drawers/AiCopilotDrawer";
import CvLibraryDrawer from "./components/drawers/CvLibraryDrawer";
import {
    createDefaultCvData,
    createBlankCvData,
    getPresetForTemplate,
    saveToLibrary,
    cvStorageKeys,
} from "./utils/defaultCvData";
import { applyReviewChanges } from "./utils/cvReview";
import { TEMPLATES } from "../cvTemplates/templateData";
import "./style.scss";

const MOBILE_WIDTH = 760;
const fitPaper = width => Math.min(1, Math.max(0.35, Math.floor(width / 794 * 100) / 100));
const fitWithAssistant = width => fitPaper(width - 78 - 384 - 48);

const CVBuilderPage = () => {
    const { user } = useAuth();
    if (!user?.id) return null;
    return <AccountCvBuilder key={user.id} userId={user.id} />;
};

const AccountCvBuilder = ({ userId }) => {
    const keys = React.useMemo(() => cvStorageKeys(userId), [userId]);
    const [searchParams] = useSearchParams();
    const templateParam = searchParams.get("template");
    const colorParam = searchParams.get("color");
    const langParam = searchParams.get("lang");
    const tabParam = searchParams.get("tab");
    const modeParam = searchParams.get("mode"); // "sample" | "blank" | "restore"
    const presetParam = searchParams.get("preset");

    const resolveDefaultColor = (tplId, fallbackColor) => {
        if (fallbackColor) return fallbackColor;
        const found = TEMPLATES.find((t) => t.id === tplId);
        return found?.defaultColor || "#00b14f";
    };

    // Khởi tạo trạng thái CV từ LocalStorage hoặc dữ liệu mẫu mặc định theo đúng mẫu đang chọn
    const [cvData, setCvData] = useState(() => {
        const targetTemplateId = templateParam || "standard";
        const targetColor = resolveDefaultColor(targetTemplateId, colorParam);
        const targetPreset = presetParam || getPresetForTemplate(targetTemplateId);

        if (modeParam === "blank") {
            return createBlankCvData({
                presetKey: targetPreset,
                settings: {
                    templateId: targetTemplateId,
                    themeColor: targetColor,
                    cvLanguage: langParam || "vi",
                },
            });
        }

        if (modeParam === "restore" || (!modeParam && !templateParam)) {
            try {
                const cached = localStorage.getItem(keys.draft);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (templateParam) parsed.settings.templateId = templateParam;
                    if (colorParam) parsed.settings.themeColor = colorParam;
                    if (langParam) parsed.settings.cvLanguage = langParam;
                    return parsed;
                }
            } catch {
                // fallback
            }
        }

        return createDefaultCvData({
            presetKey: targetPreset,
            settings: {
                templateId: targetTemplateId,
                themeColor: targetColor,
                cvLanguage: langParam || "vi",
            },
        });
    });

    // Ngăn xếp lịch sử thao tác Undo / Redo
    const [history, setHistory] = useState({ past: [], future: [] });

    // Drawer bên trái & Chế độ xem
    const [activeTab, setActiveTab] = useState(() => tabParam === "ai" ? null : tabParam || (window.innerWidth <= MOBILE_WIDTH ? null : "design"));
    const [isAiOpen, setIsAiOpen] = useState(tabParam === "ai");
    const [isAiMounted, setIsAiMounted] = useState(tabParam === "ai");
    const [reviewSession, setReviewSession] = useState(0);
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [zoom, setZoom] = useState(() => {
        const width = window.innerWidth;
        if (width <= MOBILE_WIDTH) return fitPaper(width - 24);
        return tabParam === "ai" ? fitWithAssistant(width) : 1;
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [pageCount, setPageCount] = useState(1);
    const [inlineRewrite, setInlineRewrite] = useState(null);
    const resetAiReview = useCallback(() => {
        setInlineRewrite(null);
        setReviewSession(value => value + 1);
    }, []);

    // Thanh công cụ nổi Floating Toolbar
    const [floatingToolbar, setFloatingToolbar] = useState({
        visible: false,
        top: 0,
        left: 0,
        text: "",
    });

    // Cập nhật dữ liệu có hỗ trợ Undo / Redo
    const updateCvState = useCallback((updater) => {
        setCvData((prev) => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            if (next === prev) return prev;
            setHistory((h) => ({
                past: [...h.past.slice(-30), prev],
                future: [],
            }));
            setIsSaved(false);
            return next;
        });
    }, []);

    // Cập nhật theo đường dẫn lồng nhau (deep path)
    const handleChangeData = useCallback(
        (path, value) => {
            updateCvState((prev) => {
                const copy = JSON.parse(JSON.stringify(prev));
                let curr = copy;
                for (let i = 0; i < path.length - 1; i++) {
                    if (curr[path[i]] === undefined || curr[path[i]] === null) {
                        curr[path[i]] = {};
                    }
                    curr = curr[path[i]];
                }
                curr[path[path.length - 1]] = value;
                copy.updatedAt = new Date().toISOString();
                return copy;
            });
        },
        [updateCvState]
    );

    // Undo / Redo Handlers
    const handleUndo = useCallback(() => {
        setHistory((h) => {
            if (h.past.length === 0) return h;
            const previous = h.past[h.past.length - 1];
            const newPast = h.past.slice(0, h.past.length - 1);
            setCvData(previous);
            return {
                past: newPast,
                future: [cvData, ...h.future],
            };
        });
    }, [cvData]);

    const handleRedo = useCallback(() => {
        setHistory((h) => {
            if (h.future.length === 0) return h;
            const next = h.future[0];
            const newFuture = h.future.slice(1);
            setCvData(next);
            return {
                past: [...h.past, cvData],
                future: newFuture,
            };
        });
    }, [cvData]);

    // Reset cả thảy: Khôi phục về CV mẫu gốc của mẫu đang dùng
    const handleResetToSample = useCallback(() => {
        resetAiReview();
        updateCvState((prev) => {
            const currentTplId = prev.settings?.templateId || "standard";
            const presetKey = prev.presetKey || getPresetForTemplate(currentTplId);
            return createDefaultCvData({
                presetKey,
                settings: {
                    templateId: currentTplId,
                    themeColor: prev.settings?.themeColor || resolveDefaultColor(currentTplId),
                    fontFamily: prev.settings?.fontFamily || "Lexend",
                    fontSize: prev.settings?.fontSize || 14,
                    lineHeight: prev.settings?.lineHeight || 1.5,
                    cvLanguage: prev.settings?.cvLanguage || "vi",
                },
            });
        });
    }, [resetAiReview, updateCvState]);

    // Reset cả thảy: Làm trống toàn bộ CV để tự viết lại từ đầu
    const handleResetToBlank = useCallback(() => {
        resetAiReview();
        updateCvState((prev) => {
            const currentTplId = prev.settings?.templateId || "standard";
            return createBlankCvData({
                presetKey: prev.presetKey || getPresetForTemplate(currentTplId),
                settings: {
                    templateId: currentTplId,
                    themeColor: prev.settings?.themeColor || resolveDefaultColor(currentTplId),
                    fontFamily: prev.settings?.fontFamily || "Lexend",
                    fontSize: prev.settings?.fontSize || 14,
                    lineHeight: prev.settings?.lineHeight || 1.5,
                    cvLanguage: prev.settings?.cvLanguage || "vi",
                },
            });
        });
    }, [resetAiReview, updateCvState]);

    // Lưu CV vào Thư viện tài khoản
    const handleSave = useCallback(() => {
        setIsSaving(true);
        try {
            const saved = saveToLibrary(cvData, keys);
            if (!cvData.id) setCvData(saved);
            setIsSaved(true);
            setTimeout(() => setIsSaved(false), 3000);
        } catch {
            window.alert("Không thể lưu CV vào bộ nhớ trình duyệt. Vui lòng kiểm tra dung lượng trống.");
        } finally {
            setIsSaving(false);
        }
    }, [cvData, keys]);

    // Phím tắt bàn phím: Ctrl+Z, Ctrl+Y, Ctrl+S
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.key.toLowerCase() === "z" || e.key.toLowerCase() === "y")
                && e.target.closest?.(".cv-ai-drawer input, .cv-ai-drawer textarea")) return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
                if (e.shiftKey) {
                    e.preventDefault();
                    handleRedo();
                } else {
                    e.preventDefault();
                    handleUndo();
                }
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
                e.preventDefault();
                handleRedo();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                handleSave();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handleUndo, handleRedo, handleSave]);

    // Tự động lưu bản nháp vào LocalStorage
    useEffect(() => {
        const timeout = setTimeout(() => {
            try {
                localStorage.setItem(keys.draft, JSON.stringify(cvData));
            } catch {
                // storage full
            }
        }, 800);
        return () => clearTimeout(timeout);
    }, [cvData, keys]);

    // Xuất PDF bằng vector print engine
    const handleExportPdf = async () => {
        setFloatingToolbar({ visible: false, top: 0, left: 0, text: "" });
        if (document.fonts?.status === "loading") await document.fonts.ready;
        window.print();
    };

    // Zoom Handlers
    const handleZoomIn = () => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 10) / 10));
    const handleZoomOut = () => setZoom((z) => Math.max(0.35, Math.round((z - 0.1) * 10) / 10));
    const handleZoomReset = () => setZoom(1.0);

    // Cập nhật cài đặt giao diện
    const handleUpdateSettings = (newSettings) => {
        updateCvState((prev) => ({
            ...prev,
            settings: {
                ...prev.settings,
                ...newSettings,
            },
        }));
    };

    // Toggle hiện/ẩn mục
    const handleToggleSection = (key, isVisible) => {
        updateCvState((prev) => ({
            ...prev,
            settings: {
                ...prev.settings,
                visibleSections: {
                    ...prev.settings.visibleSections,
                    [key]: isVisible,
                },
            },
        }));
    };

    // Sắp xếp lại thứ tự mục
    const handleReorderSections = (newOrder) => {
        updateCvState((prev) => ({
            ...prev,
            settings: {
                ...prev.settings,
                sectionOrder: newOrder,
            },
        }));
    };

    // Đổi mẫu CV bảo toàn dữ liệu (hoặc nạp luôn mẫu chuẩn nếu người dùng chọn)
    const handleSwitchTemplate = (templateId, templateConfig, alsoLoadPreset = false) => {
        if (alsoLoadPreset && templateConfig?.presetKey) {
            resetAiReview();
            const fresh = createDefaultCvData({
                presetKey: templateConfig.presetKey,
                settings: {
                    ...cvData.settings,
                    templateId,
                    themeColor: templateConfig?.defaultColor || cvData.settings.themeColor,
                    fontFamily: templateConfig?.fontFamily || cvData.settings.fontFamily,
                    layout: templateConfig?.layout || cvData.settings.layout,
                },
            });
            updateCvState(fresh);
            return;
        }

        updateCvState((prev) => ({
            ...prev,
            settings: {
                ...prev.settings,
                templateId,
                themeColor: templateConfig?.defaultColor || prev.settings.themeColor,
                fontFamily: templateConfig?.fontFamily || prev.settings.fontFamily,
                layout: templateConfig?.layout || prev.settings.layout,
            },
        }));
    };

    // Nạp dữ liệu mẫu chuyên nghiệp theo ngành nghề
    const handleLoadPreset = (presetKey) => {
        resetAiReview();
        const fresh = createDefaultCvData({
            presetKey,
            settings: {
                ...cvData.settings,
            },
        });
        updateCvState(fresh);
    };

    const handleApplyAiChanges = (snapshot, changes) => {
        if (cvData !== snapshot) return false;
        updateCvState(prev => prev === snapshot ? applyReviewChanges(prev, changes) : prev);
        return true;
    };

    const showAssistant = () => {
        const width = window.innerWidth;
        if (width > MOBILE_WIDTH && !isAiOpen) {
            setZoom(value => Math.min(value, fitWithAssistant(width)));
            setActiveTab(null);
        }
        setIsAiMounted(true);
        setIsAiOpen(true);
    };

    const handleOpenAi = () => {
        setIsPreviewMode(false);
        showAssistant();
    };

    const handleCloseAi = () => {
        setIsAiOpen(false);
    };

    const handleMobileView = preview => {
        handleCloseAi();
        setIsPreviewMode(preview);
    };

    const handleOpenInlineRewrite = selection => {
        if (document.activeElement?.isContentEditable) document.activeElement.blur();
        setFloatingToolbar({ visible: false, top: 0, left: 0, text: "" });
        setInlineRewrite(selection);
        showAssistant();
    };

    return (
        <div className="cv-studio-workspace" data-testid="cv-builder-page">
            {/* Top Control Bar (Cố định phía trên) */}
            <TopControlBar
                cvTitle={cvData.title}
                onChangeTitle={(title) => updateCvState((prev) => ({ ...prev, title }))}
                canUndo={history.past.length > 0}
                canRedo={history.future.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onResetToSample={handleResetToSample}
                onResetToBlank={handleResetToBlank}
                isPreviewMode={isPreviewMode}
                onTogglePreview={() => setIsPreviewMode(value => !value)}
                onSave={handleSave}
                onOpenAi={handleOpenAi}
                isSaving={isSaving}
                isSaved={isSaved}
                onExportPdf={handleExportPdf}
                zoom={zoom}
                onZoomIn={handleZoomIn}
                onZoomOut={handleZoomOut}
                onZoomReset={handleZoomReset}
            />

            <nav className="cv-studio-mobile-views" aria-label="Chế độ CV">
                <button type="button" aria-pressed={!isAiOpen && !isPreviewMode} onClick={() => handleMobileView(false)}><FiEdit3 /> Chỉnh sửa</button>
                <button type="button" aria-pressed={isPreviewMode} onClick={() => handleMobileView(true)}><FiEye /> Xem trước</button>
                <button type="button" aria-pressed={isAiOpen} onClick={handleOpenAi}><BsStars /> Trợ lý AI</button>
            </nav>

            {/* Studio Workspace Layout */}
            <div className={`studio-main-body ${isAiOpen ? "cv-ai-open" : ""}`}>
                {/* Left Sidebar Tools & Flyout Drawer */}
                {!isPreviewMode && (
                    <LeftSidebar
                        activeTab={activeTab}
                        isAiOpen={isAiOpen}
                        onSelectTab={(tab) => {
                            if (tab === "ai") {
                                if (isAiOpen) handleCloseAi();
                                else handleOpenAi();
                            } else {
                                setActiveTab((cur) => (cur === tab ? null : tab));
                            }
                        }}
                        onCloseDrawer={() => setActiveTab(null)}
                    >
                        {activeTab === "design" && (
                            <DesignFontDrawer
                                settings={cvData.settings}
                                onUpdateSettings={handleUpdateSettings}
                            />
                        )}
                        {activeTab === "sections" && (
                            <AddSectionDrawer
                                visibleSections={cvData.settings.visibleSections}
                                onToggleSection={handleToggleSection}
                            />
                        )}
                        {activeTab === "layout" && (
                            <LayoutDrawer
                                currentLayout={cvData.settings.layout}
                                onSelectLayout={(layout) => handleUpdateSettings({ layout })}
                                sectionOrder={cvData.settings.sectionOrder}
                                onReorderSections={handleReorderSections}
                                visibleSections={cvData.settings.visibleSections}
                            />
                        )}
                        {activeTab === "templates" && (
                            <SwitchTemplateDrawer
                                currentTemplateId={cvData.settings.templateId}
                                onSelectTemplate={handleSwitchTemplate}
                                onLoadPreset={handleLoadPreset}
                            />
                        )}
                        {activeTab === "library" && (
                            <CvLibraryDrawer
                                storageKeys={keys}
                                currentCvId={cvData.id}
                                onLoadCv={(loaded) => {
                                    resetAiReview();
                                    setCvData(loaded);
                                    setHistory({ past: [], future: [] });
                                }}
                                onResetNewCv={handleResetToSample}
                            />
                        )}
                    </LeftSidebar>
                )}

                {/* Center Canvas Viewport */}
                <main
                    className="studio-canvas-area"
                    onClick={() => {
                        if (!window.getSelection()?.toString().trim()) {
                            setFloatingToolbar({ visible: false, top: 0, left: 0, text: "" });
                        }
                    }}
                >
                    <CanvasA4
                        cvData={cvData}
                        onChangeData={handleChangeData}
                        isPreviewMode={isPreviewMode}
                        zoom={zoom}
                        onPageCountChange={setPageCount}
                        onTextSelection={setFloatingToolbar}
                    />

                    {/* Floating Formatting Toolbar */}
                    <FloatingToolbar
                        position={floatingToolbar}
                        selectedText={floatingToolbar.text}
                        onOpenRewrite={handleOpenInlineRewrite}
                        themeColor={cvData.settings.themeColor}
                    />
                </main>
                {isAiMounted && (
                    <aside className="cv-ai-drawer" aria-label="Trợ lý AI cho CV" hidden={!isAiOpen}>
                        <header>
                            <h2><BsStars aria-hidden="true" /> Trợ lý AI cho CV</h2>
                            <button type="button" onClick={handleCloseAi} aria-label="Đóng trợ lý AI"><FiX size={19} /></button>
                        </header>
                        <div className="cv-ai-drawer-content">
                            <AiCopilotDrawer
                                key={reviewSession}
                                cvData={cvData}
                                pageCount={pageCount}
                                inlineSelection={inlineRewrite}
                                onApplyChanges={handleApplyAiChanges}
                            />
                        </div>
                    </aside>
                )}
            </div>
        </div>
    );
};

export default CVBuilderPage;
