import React, { useRef, useEffect, useState } from "react";
import {
    FiPlus,
    FiTrash2,
    FiCamera,
    FiX,
    FiRotateCcw,
    FiArrowUp,
    FiArrowDown,
    FiCopy,
    FiFilePlus,
    FiEyeOff,
    FiRefreshCw,
} from "react-icons/fi";
import {
    DEFAULT_SECTION_TITLES,
    getDefaultSectionData,
    getBlankSectionData,
    getPresetForTemplate,
} from "../utils/defaultCvData";

/**
 * Ô nhập văn bản trực tiếp Inline ContentEditable
 * Đồng bộ chặt chẽ với state khi Reset toàn bộ / Reset từng đoạn / Undo / Redo
 */
export const EditableField = ({
    value = "",
    onChange,
    placeholder = "Nhập nội dung...",
    className = "",
    style = {},
    tagName = "span",
    isEditing = true,
    multiline = false,
}) => {
    const elRef = useRef(null);
    const lastValueRef = useRef(value);

    // Đồng bộ DOM innerText mỗi khi prop value thay đổi từ bên ngoài (Reset, Undo, Redo, AI, Preset)
    useEffect(() => {
        const el = elRef.current;
        if (!el) return;
        const normalizedProp = value ?? "";
        if (el.innerText !== normalizedProp) {
            el.innerText = normalizedProp;
        }
        lastValueRef.current = normalizedProp;
    }, [value]);

    const handleBlur = (e) => {
        const newText = (e.currentTarget.innerText || "").replace(/\r\n/g, "\n").trimEnd();
        if (newText !== (lastValueRef.current ?? "")) {
            lastValueRef.current = newText;
            if (onChange) {
                onChange(newText);
            }
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && tagName === "span" && !multiline) {
            e.preventDefault();
            e.currentTarget.blur();
        }
    };

    const Tag = tagName;
    const isEmpty = !value || String(value).trim().length === 0;

    return (
        <Tag
            ref={elRef}
            contentEditable={isEditing}
            suppressContentEditableWarning
            className={`editable-inline ${className} ${isEmpty ? "is-empty" : ""}`}
            style={style}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            data-placeholder={placeholder}
        >
            {value}
        </Tag>
    );
};

export const EducationDescription = ({ value, onChange, isEditing }) => (
    value || isEditing ? (
        <EditableField
            value={value}
            onChange={onChange}
            placeholder="Mô tả học vấn..."
            tagName="div"
            multiline
            isEditing={isEditing}
            style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        />
    ) : null
);

/**
 * Avatar Uploader với xem trước ảnh, khôi phục ảnh mẫu và xóa ảnh
 */
export const AvatarUploader = ({
    avatarUrl,
    onUpload,
    onRemove,
    onReset,
    themeColor = "#00b14f",
    isEditing = true,
    shape = "circle", // "circle" | "square" | "rounded"
    className = "",
    frameStyle = {},
}) => {
    const fileInputRef = useRef(null);
    const [failedAvatar, setFailedAvatar] = useState("");
    const hasImage = avatarUrl && failedAvatar !== avatarUrl;

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (uploadEvent) => {
                if (onUpload) onUpload(uploadEvent.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className={`avatar-uploader-container shape-${shape} ${className}`}>
            <input
                type="file"
                ref={fileInputRef}
                style={{ display: "none" }}
                accept="image/*"
                onChange={handleFileChange}
            />

            <div
                className="avatar-image-frame"
                style={{ borderColor: themeColor, ...frameStyle }}
                onClick={() => isEditing && fileInputRef.current?.click()}
                title={isEditing ? "Nhấp để đổi ảnh đại diện" : ""}
            >
                {hasImage ? (
                    <img src={avatarUrl} alt="Ảnh đại diện" className="avatar-img" onError={() => setFailedAvatar(avatarUrl)} />
                ) : (
                    <div
                        className="avatar-empty-placeholder"
                        style={{ backgroundColor: `${themeColor}15`, color: themeColor }}
                    >
                        <FiCamera size={24} />
                        {isEditing && <span className="upload-tip">Tải ảnh</span>}
                    </div>
                )}
            </div>

            {isEditing && (
                <div className="avatar-hover-controls">
                    {onReset && (
                        <button
                            type="button"
                            className="btn-reset-avatar"
                            onClick={(e) => {
                                e.stopPropagation();
                                onReset();
                            }}
                            title="Khôi phục ảnh mẫu mặc định"
                        >
                            <FiRotateCcw size={11} />
                        </button>
                    )}
                    {avatarUrl && onRemove && (
                        <button
                            type="button"
                            className="btn-remove-avatar"
                            onClick={(e) => {
                                e.stopPropagation();
                                onRemove();
                            }}
                            title="Xóa ảnh đại diện"
                        >
                            <FiX size={12} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

/**
 * Nút hover thao tác hàng / đoạn con (Thêm dòng, Nhân bản, Đổi thứ tự, Reset dòng, Xóa dòng)
 */
export const RowHoverActions = ({
    onAdd,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onReset,
    onDelete,
    isEditing = true,
}) => {
    if (!isEditing) return null;

    return (
        <div className="row-hover-actions" data-testid="row-hover-actions">
            {onAdd && (
                <button
                    type="button"
                    className="btn-row-action add"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onAdd();
                    }}
                    title="Thêm đoạn mới bên dưới"
                    aria-label="Thêm mục"
                >
                    <FiPlus size={12} />
                </button>
            )}
            {onDuplicate && (
                <button
                    type="button"
                    className="btn-row-action duplicate"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onDuplicate();
                    }}
                    title="Nhân bản đoạn này"
                    aria-label="Nhân bản"
                >
                    <FiCopy size={11} />
                </button>
            )}
            {onMoveUp && (
                <button
                    type="button"
                    className="btn-row-action move"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onMoveUp();
                    }}
                    title="Đẩy đoạn lên trên"
                    aria-label="Lên trên"
                >
                    <FiArrowUp size={11} />
                </button>
            )}
            {onMoveDown && (
                <button
                    type="button"
                    className="btn-row-action move"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onMoveDown();
                    }}
                    title="Đẩy đoạn xuống dưới"
                    aria-label="Xuống dưới"
                >
                    <FiArrowDown size={11} />
                </button>
            )}
            {onReset && (
                <button
                    type="button"
                    className="btn-row-action reset"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onReset();
                    }}
                    title="Reset đoạn này về nội dung gốc"
                    aria-label="Reset đoạn"
                >
                    <FiRotateCcw size={11} />
                </button>
            )}
            {onDelete && (
                <button
                    type="button"
                    className="btn-row-action delete"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete();
                    }}
                    title="Xóa đoạn này"
                    aria-label="Xóa mục"
                >
                    <FiTrash2 size={12} />
                </button>
            )}
        </div>
    );
};

/**
 * Khung bọc từng Mục lớn trên CV (Section Block Wrapper)
 * Cung cấp thanh công cụ nổi cho phép:
 * - Thêm dòng mới vào mục
 * - Reset riêng mục này về dữ liệu mẫu gốc (Reset tuỳ đoạn)
 * - Làm trống mục này để viết lại
 * - Đẩy mục lên / xuống
 * - Xoá / Ẩn mục khỏi CV
 */
export const SectionBlockWrapper = ({
    sectionKey,
    title,
    isEditing = true,
    onAddItem,
    onResetSection,
    onClearSection,
    onMoveUp,
    onMoveDown,
    onHideSection,
    className = "",
    style = {},
    children,
}) => {
    return (
        <div
            className={`cv-section-block cv-interactive-section ${className}`}
            style={style}
            data-section-key={sectionKey}
        >
            {isEditing && (
                <div className="section-floating-controls" data-testid={`section-controls-${sectionKey}`}>
                    <span className="sec-ctrl-badge">{title || DEFAULT_SECTION_TITLES[sectionKey] || "Mục CV"}</span>
                    {onAddItem && (
                        <button
                            type="button"
                            className="sec-ctrl-btn add"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onAddItem();
                            }}
                            title="Thêm mục con / dòng mới vào phần này"
                        >
                            <FiPlus size={12} /> <span>Thêm dòng</span>
                        </button>
                    )}
                    {onMoveUp && (
                        <button
                            type="button"
                            className="sec-ctrl-btn"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onMoveUp();
                            }}
                            title="Di chuyển cả mục này lên trên"
                        >
                            <FiArrowUp size={12} />
                        </button>
                    )}
                    {onMoveDown && (
                        <button
                            type="button"
                            className="sec-ctrl-btn"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onMoveDown();
                            }}
                            title="Di chuyển cả mục này xuống dưới"
                        >
                            <FiArrowDown size={12} />
                        </button>
                    )}
                    {onResetSection && (
                        <button
                            type="button"
                            className="sec-ctrl-btn reset"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onResetSection();
                            }}
                            title="Reset mục này về dữ liệu mẫu mặc định"
                        >
                            <FiRotateCcw size={12} /> <span>Reset đoạn</span>
                        </button>
                    )}
                    {onClearSection && (
                        <button
                            type="button"
                            className="sec-ctrl-btn clear"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onClearSection();
                            }}
                            title="Làm trống nội dung mục này để tự viết lại"
                        >
                            <FiRefreshCw size={11} /> <span>Làm trống</span>
                        </button>
                    )}
                    {onHideSection && (
                        <button
                            type="button"
                            className="sec-ctrl-btn delete"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onHideSection();
                            }}
                            title="Xóa / Ẩn mục này khỏi CV"
                        >
                            <FiTrash2 size={12} /> <span>Xóa mục</span>
                        </button>
                    )}
                </div>
            )}
            {children}
        </div>
    );
};

/**
 * Tạo phần tử mẫu mới khi người dùng bấm "+ Thêm dòng" trong một mục bất kỳ
 */
export const createStarterItemForSection = (sectionKey) => {
    const uid = `${sectionKey}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    switch (sectionKey) {
        case "experience":
            return {
                id: uid,
                company: "Tên công ty / Tổ chức mới",
                role: "Vị trí công việc",
                startDate: "01/2024",
                endDate: "Hiện tại",
                current: true,
                description: "• Mô tả trách nhiệm chính và kết quả công việc đạt được...",
                achievements: "Thành tích nổi bật đạt được tại đơn vị.",
            };
        case "education":
            return {
                id: uid,
                school: "Tên trường Đại học / Học viện",
                degree: "Cử nhân",
                field: "Chuyên ngành đào tạo",
                startDate: "2020",
                endDate: "2024",
                grade: "Giỏi - GPA: 3.5/4.0",
                courses: "Các môn học chuyên ngành liên quan...",
                honors: "Học bổng / Giải thưởng sinh viên...",
                description: "• Tốt nghiệp chuyên ngành...",
            };
        case "activities":
            return {
                id: uid,
                organization: "Tên Câu lạc bộ / Tổ chức",
                role: "Vai trò đảm nhiệm",
                startDate: "2022",
                endDate: "2024",
                description: "• Lập kế hoạch và triển khai các hoạt động sự kiện...",
            };
        case "certifications":
            return {
                id: uid,
                name: "Tên chứng chỉ chuyên môn / Ngoại ngữ",
                issuer: "Tổ chức cấp",
                date: "2024",
                link: "",
            };
        case "awards":
            return {
                id: uid,
                title: "Tên danh hiệu / Giải thưởng",
                issuer: "Đơn vị trao giải",
                date: "2024",
                description: "",
            };
        case "skills":
            return {
                id: uid,
                name: "Kỹ năng chuyên môn mới",
                level: "8/10",
                category: "Kỹ năng cứng",
            };
        case "projects":
            return {
                id: uid,
                name: "Tên dự án tiêu biểu",
                role: "Vai trò phụ trách",
                link: "",
                startDate: "2023",
                endDate: "2024",
                description: "Mô tả quy mô dự án, giải pháp triển khai và kết quả định lượng...",
                technologies: "Công nghệ / Công cụ sử dụng",
            };
        case "interests":
            return {
                id: uid,
                name: "Sở thích / Hoạt động cá nhân",
            };
        case "references":
            return {
                id: uid,
                name: "Họ và tên người tham chiếu",
                company: "Tên công ty / Tổ chức",
                role: "Chức vụ",
                email: "email@company.com",
                phone: "0912 345 678",
            };
        default:
            return {
                id: uid,
                date: "2024",
                title: "Tiêu đề mục con mới",
                subtitle: "Thông tin bổ sung",
                description: "• Mô tả chi tiết nội dung...",
            };
    }
};

/**
 * Controller Hook dùng chung cho mọi Template CV
 * Cung cấp đầy đủ các hàm sửa trực tiếp, thêm/xoá/nhân bản/di chuyển/reset từng dòng & từng mục
 */
export const useCvTemplateController = (cvData, onChangeData, isPreviewMode) => {
    const data = cvData?.data || {};
    const personal = data.personal || {};
    const settings = cvData?.settings || {};
    const color = settings.themeColor || "#00b14f";
    const isEditing = !isPreviewMode;
    const visible = settings.visibleSections || {};
    const sectionTitles = settings.sectionTitles || DEFAULT_SECTION_TITLES;
    const presetKey = cvData?.presetKey || getPresetForTemplate(settings.templateId);

    const safeCallChange = (path, val) => {
        if (onChangeData) {
            onChangeData(path, val);
        }
    };

    const getSectionTitle = (key, fallback) => {
        return sectionTitles[key] || fallback || DEFAULT_SECTION_TITLES[key] || key.toUpperCase();
    };

    const updateSectionTitle = (key, val) => {
        safeCallChange(["settings", "sectionTitles"], {
            ...sectionTitles,
            [key]: val || DEFAULT_SECTION_TITLES[key] || "TIÊU ĐỀ MỤC",
        });
    };

    // Personal Info Handlers
    const updatePersonal = (field, val) => {
        safeCallChange(["data", "personal", field], val);
    };

    const resetPersonal = () => {
        const defPersonal = getDefaultSectionData("personal", presetKey);
        safeCallChange(["data", "personal"], defPersonal);
    };

    const clearPersonal = () => {
        const blankPersonal = getBlankSectionData("personal");
        safeCallChange(["data", "personal"], blankPersonal);
    };

    const addCustomPersonalField = () => {
        const current = [...(personal.customFields || [])];
        current.push({
            id: `pf-${Date.now()}`,
            label: "Thông tin thêm",
            value: "Nhập nội dung...",
        });
        safeCallChange(["data", "personal", "customFields"], current);
    };

    const updateCustomPersonalField = (idx, key, val) => {
        const current = [...(personal.customFields || [])];
        if (!current[idx]) return;
        current[idx] = { ...current[idx], [key]: val };
        safeCallChange(["data", "personal", "customFields"], current);
    };

    const deleteCustomPersonalField = (idx) => {
        const current = (personal.customFields || []).filter((_, i) => i !== idx);
        safeCallChange(["data", "personal", "customFields"], current);
    };

    // Summary & Expertise
    const updateSummary = (val) => safeCallChange(["data", "summary"], val);
    const updateExpertise = (val) => safeCallChange(["data", "expertise"], val);

    // Generic Array Section Item Handlers (experience, education, activities, certifications, awards, skills, projects, interests, references)
    const updateItem = (sectionKey, index, field, val) => {
        const list = [...(data[sectionKey] || [])];
        if (!list[index]) return;
        list[index] = { ...list[index], [field]: val };
        safeCallChange(["data", sectionKey], list);
    };

    const addItem = (sectionKey, index = null, overrides = {}) => {
        const list = [...(data[sectionKey] || [])];
        const newItem = {
            ...createStarterItemForSection(sectionKey),
            ...overrides,
        };
        if (index === null || index === undefined || index < 0 || index >= list.length) {
            list.push(newItem);
        } else {
            list.splice(index + 1, 0, newItem);
        }
        safeCallChange(["data", sectionKey], list);
        if (visible[sectionKey] === false) {
            safeCallChange(["settings", "visibleSections", sectionKey], true);
        }
    };

    const duplicateItem = (sectionKey, index) => {
        const list = [...(data[sectionKey] || [])];
        if (!list[index]) return;
        const copy = {
            ...JSON.parse(JSON.stringify(list[index])),
            id: `${sectionKey}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        };
        list.splice(index + 1, 0, copy);
        safeCallChange(["data", sectionKey], list);
    };

    const moveItem = (sectionKey, index, direction) => {
        const list = [...(data[sectionKey] || [])];
        const targetIdx = index + direction;
        if (targetIdx < 0 || targetIdx >= list.length) return;
        const temp = list[index];
        list[index] = list[targetIdx];
        list[targetIdx] = temp;
        safeCallChange(["data", sectionKey], list);
    };

    const resetItem = (sectionKey, index) => {
        const list = [...(data[sectionKey] || [])];
        const defaultList = getDefaultSectionData(sectionKey, presetKey);
        const fallbackItem =
            Array.isArray(defaultList) && defaultList[index]
                ? defaultList[index]
                : Array.isArray(defaultList) && defaultList[0]
                ? defaultList[0]
                : createStarterItemForSection(sectionKey);
        list[index] = {
            ...JSON.parse(JSON.stringify(fallbackItem)),
            id: list[index]?.id || `${sectionKey}-${Date.now()}`,
        };
        safeCallChange(["data", sectionKey], list);
    };

    const deleteItem = (sectionKey, index) => {
        const list = (data[sectionKey] || []).filter((_, i) => i !== index);
        safeCallChange(["data", sectionKey], list);
    };

    // Section-level Reset / Clear / Hide / Show / Reorder
    const resetSection = (sectionKey) => {
        const defaultVal = getDefaultSectionData(sectionKey, presetKey);
        safeCallChange(["data", sectionKey], defaultVal);
        if (DEFAULT_SECTION_TITLES[sectionKey]) {
            safeCallChange(["settings", "sectionTitles", sectionKey], DEFAULT_SECTION_TITLES[sectionKey]);
        }
    };

    const clearSection = (sectionKey) => {
        const blankVal = getBlankSectionData(sectionKey);
        safeCallChange(["data", sectionKey], blankVal);
    };

    const hideSection = (sectionKey) => {
        safeCallChange(["settings", "visibleSections", sectionKey], false);
    };

    const showSection = (sectionKey) => {
        safeCallChange(["settings", "visibleSections", sectionKey], true);
        if (Array.isArray(data[sectionKey]) && data[sectionKey].length === 0) {
            safeCallChange(["data", sectionKey], [createStarterItemForSection(sectionKey)]);
        }
    };

    const moveSection = (sectionKey, direction) => {
        const currentOrder = [
            ...(settings.sectionOrder || [
                "summary",
                "education",
                "experience",
                "activities",
                "certifications",
                "awards",
                "skills",
                "projects",
                "interests",
                "references",
            ]),
        ];
        const idx = currentOrder.indexOf(sectionKey);
        if (idx === -1) return;
        const targetIdx = idx + direction;
        if (targetIdx < 0 || targetIdx >= currentOrder.length) return;
        const temp = currentOrder[idx];
        currentOrder[idx] = currentOrder[targetIdx];
        currentOrder[targetIdx] = temp;
        safeCallChange(["settings", "sectionOrder"], currentOrder);
    };

    // Custom Freeform Sections (Mục tuỳ chỉnh tự do)
    const customSections = data.customSections || [];

    const addCustomSection = () => {
        const next = [
            ...customSections,
            {
                id: `custom-${Date.now()}`,
                title: "MỤC TUỲ CHỈNH MỚI",
                items: [
                    {
                        id: `citem-${Date.now()}`,
                        date: "2024 - Nay",
                        title: "Tiêu đề nội dung / Tên đơn vị",
                        subtitle: "Vị trí / Ghi chú phụ",
                        description: "• Nhập nội dung chi tiết cho mục tuỳ chỉnh của bạn tại đây...",
                    },
                ],
            },
        ];
        safeCallChange(["data", "customSections"], next);
    };

    const updateCustomSectionTitle = (secId, newTitle) => {
        const next = customSections.map((sec) =>
            sec.id === secId ? { ...sec, title: newTitle } : sec
        );
        safeCallChange(["data", "customSections"], next);
    };

    const addCustomSectionItem = (secId, idx = null) => {
        const next = customSections.map((sec) => {
            if (sec.id !== secId) return sec;
            const items = [...(sec.items || [])];
            const newItem = {
                id: `citem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                date: "2024",
                title: "Tiêu đề đoạn mới",
                subtitle: "Thông tin phụ",
                description: "• Mô tả chi tiết...",
            };
            if (idx === null || idx === undefined) {
                items.push(newItem);
            } else {
                items.splice(idx + 1, 0, newItem);
            }
            return { ...sec, items };
        });
        safeCallChange(["data", "customSections"], next);
    };

    const updateCustomSectionItem = (secId, idx, field, val) => {
        const next = customSections.map((sec) => {
            if (sec.id !== secId) return sec;
            const items = [...(sec.items || [])];
            if (!items[idx]) return sec;
            items[idx] = { ...items[idx], [field]: val };
            return { ...sec, items };
        });
        safeCallChange(["data", "customSections"], next);
    };

    const duplicateCustomSectionItem = (secId, idx) => {
        const next = customSections.map((sec) => {
            if (sec.id !== secId) return sec;
            const items = [...(sec.items || [])];
            if (!items[idx]) return sec;
            items.splice(idx + 1, 0, {
                ...JSON.parse(JSON.stringify(items[idx])),
                id: `citem-${Date.now()}`,
            });
            return { ...sec, items };
        });
        safeCallChange(["data", "customSections"], next);
    };

    const moveCustomSectionItem = (secId, idx, dir) => {
        const next = customSections.map((sec) => {
            if (sec.id !== secId) return sec;
            const items = [...(sec.items || [])];
            const target = idx + dir;
            if (target < 0 || target >= items.length) return sec;
            const tmp = items[idx];
            items[idx] = items[target];
            items[target] = tmp;
            return { ...sec, items };
        });
        safeCallChange(["data", "customSections"], next);
    };

    const deleteCustomSectionItem = (secId, idx) => {
        const next = customSections.map((sec) => {
            if (sec.id !== secId) return sec;
            return {
                ...sec,
                items: (sec.items || []).filter((_, i) => i !== idx),
            };
        });
        safeCallChange(["data", "customSections"], next);
    };

    const resetCustomSection = (secId) => {
        const next = customSections.map((sec) =>
            sec.id === secId
                ? {
                      ...sec,
                      title: "MỤC TUỲ CHỈNH",
                      items: [
                          {
                              id: `citem-${Date.now()}`,
                              date: "2024 - Nay",
                              title: "Tiêu đề nội dung / Tên đơn vị",
                              subtitle: "Vị trí / Ghi chú phụ",
                              description: "• Nhập nội dung chi tiết cho mục tuỳ chỉnh của bạn tại đây...",
                          },
                      ],
                  }
                : sec
        );
        safeCallChange(["data", "customSections"], next);
    };

    const deleteCustomSection = (secId) => {
        const next = customSections.filter((sec) => sec.id !== secId);
        safeCallChange(["data", "customSections"], next);
    };

    // Helper lấy props chuẩn cho SectionBlockWrapper
    const getSectionWrapperProps = (sectionKey, canAddItem = true) => ({
        sectionKey,
        title: getSectionTitle(sectionKey),
        isEditing,
        onAddItem: canAddItem ? () => addItem(sectionKey) : null,
        onResetSection: () => resetSection(sectionKey),
        onClearSection: () => clearSection(sectionKey),
        onMoveUp: () => moveSection(sectionKey, -1),
        onMoveDown: () => moveSection(sectionKey, 1),
        onHideSection: () => hideSection(sectionKey),
    });

    // Helper lấy props chuẩn cho RowHoverActions của một phần tử trong mảng
    const getRowActionProps = (sectionKey, idx, overrides = {}) => ({
        isEditing,
        onAdd: () => addItem(sectionKey, idx, overrides),
        onDuplicate: () => duplicateItem(sectionKey, idx),
        onMoveUp: () => moveItem(sectionKey, idx, -1),
        onMoveDown: () => moveItem(sectionKey, idx, 1),
        onReset: () => resetItem(sectionKey, idx),
        onDelete: () => deleteItem(sectionKey, idx),
    });

    return {
        data,
        personal,
        settings,
        color,
        isEditing,
        visible,
        presetKey,
        customSections,
        getSectionTitle,
        updateSectionTitle,
        updatePersonal,
        resetPersonal,
        clearPersonal,
        addCustomPersonalField,
        updateCustomPersonalField,
        deleteCustomPersonalField,
        updateSummary,
        updateExpertise,
        updateItem,
        addItem,
        duplicateItem,
        moveItem,
        resetItem,
        deleteItem,
        resetSection,
        clearSection,
        hideSection,
        showSection,
        moveSection,
        addCustomSection,
        updateCustomSectionTitle,
        addCustomSectionItem,
        updateCustomSectionItem,
        duplicateCustomSectionItem,
        moveCustomSectionItem,
        deleteCustomSectionItem,
        resetCustomSection,
        deleteCustomSection,
        getSectionWrapperProps,
        getRowActionProps,
    };
};

/**
 * Hiển thị nút "+ Thêm dòng đầu tiên" khi người dùng lỡ xoá hết các dòng trong 1 mục đang bật
 */
export const EmptySectionPrompt = ({ sectionKey, isEditing, onAddFirstItem, onHideSection }) => {
    if (!isEditing) return null;
    return (
        <div className="empty-section-inline-prompt">
            <span>Chưa có nội dung trong mục này.</span>
            <button
                type="button"
                className="btn-prompt-add"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onAddFirstItem}
            >
                <FiPlus size={12} /> Thêm dòng mới
            </button>
            {onHideSection && (
                <button
                    type="button"
                    className="btn-prompt-hide"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onHideSection}
                >
                    <FiEyeOff size={12} /> Ẩn mục này
                </button>
            )}
        </div>
    );
};

/**
 * Render các Mục Mở Rộng (Projects, Activities, Certifications, Awards, Interests, References)
 * chưa được vẽ riêng trong Template + Toàn bộ các Mục Tuỳ Chỉnh (Custom Sections)
 * + Thanh công cụ "+ Thêm mục mới / Mục tuỳ chỉnh" ngay cuối tờ CV
 */
export const ExtraSectionsAndComposer = ({
    ctrl,
    excludeKeys = [],
    headingClassName = "section-heading",
    headingStyle = {},
}) => {
    const {
        data,
        visible,
        color,
        isEditing,
        customSections,
        getSectionTitle,
        updateSectionTitle,
        updateItem,
        addItem,
        showSection,
        getSectionWrapperProps,
        getRowActionProps,
        addCustomSection,
        updateCustomSectionTitle,
        addCustomSectionItem,
        updateCustomSectionItem,
        duplicateCustomSectionItem,
        moveCustomSectionItem,
        deleteCustomSectionItem,
        resetCustomSection,
        deleteCustomSection,
    } = ctrl;

    const ALL_OPTIONAL_SECTIONS = [
        { key: "summary", label: "Mục tiêu nghề nghiệp" },
        { key: "education", label: "Học vấn" },
        { key: "experience", label: "Kinh nghiệm làm việc" },
        { key: "skills", label: "Kỹ năng" },
        { key: "activities", label: "Hoạt động" },
        { key: "certifications", label: "Chứng chỉ" },
        { key: "awards", label: "Giải thưởng" },
        { key: "projects", label: "Dự án tiêu biểu" },
        { key: "interests", label: "Sở thích" },
        { key: "references", label: "Người tham chiếu" },
    ];

    const renderExtraStandardSection = (key) => {
        if (excludeKeys.includes(key)) return null;
        if (visible[key] === false) return null;

        const items = data[key] || [];
        if (!isEditing && items.length === 0) return null;

        const defaultHeadStyle = {
            borderBottom: `1.5px solid ${color}`,
            color: color,
            paddingBottom: "4px",
            marginBottom: "10px",
            fontSize: "13.5px",
            fontWeight: 800,
            textTransform: "uppercase",
            ...headingStyle,
        };

        if (key === "projects") {
            return (
                <SectionBlockWrapper key="projects" {...getSectionWrapperProps("projects")}>
                    <h3 className={headingClassName} style={defaultHeadStyle}>
                        <EditableField
                            value={getSectionTitle("projects", "DỰ ÁN TIÊU BIỂU")}
                            onChange={(val) => updateSectionTitle("projects", val)}
                            placeholder="DỰ ÁN TIÊU BIỂU"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="section-items">
                        {items.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="projects"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("projects")}
                                onHideSection={() => ctrl.hideSection("projects")}
                            />
                        )}
                        {items.map((proj, idx) => (
                            <div key={proj.id || idx} className="cv-row-item universal-row-item">
                                <div className="uni-row-header">
                                    <strong className="uni-row-title">
                                        <EditableField
                                            value={proj.name}
                                            onChange={(val) => updateItem("projects", idx, "name", val)}
                                            placeholder="Tên dự án"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    <span className="uni-row-date">
                                        <EditableField
                                            value={proj.startDate}
                                            onChange={(val) => updateItem("projects", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span> - </span>
                                        <EditableField
                                            value={proj.endDate}
                                            onChange={(val) => updateItem("projects", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <div className="uni-row-sub" style={{ color }}>
                                    <EditableField
                                        value={proj.role}
                                        onChange={(val) => updateItem("projects", idx, "role", val)}
                                        placeholder="Vai trò trong dự án"
                                        isEditing={isEditing}
                                    />
                                    {(proj.technologies || isEditing) && (
                                        <span className="uni-row-tech">
                                            {" | Công nghệ: "}
                                            <EditableField
                                                value={proj.technologies}
                                                onChange={(val) => updateItem("projects", idx, "technologies", val)}
                                                placeholder="React, Node.js,..."
                                                isEditing={isEditing}
                                            />
                                        </span>
                                    )}
                                </div>
                                <div className="uni-row-desc">
                                    <EditableField
                                        value={proj.description}
                                        onChange={(val) => updateItem("projects", idx, "description", val)}
                                        placeholder="• Mô tả dự án và kết quả đạt được..."
                                        tagName="div"
                                        multiline
                                        isEditing={isEditing}
                                    />
                                </div>
                                <RowHoverActions {...getRowActionProps("projects", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            );
        }

        if (key === "activities") {
            return (
                <SectionBlockWrapper key="activities" {...getSectionWrapperProps("activities")}>
                    <h3 className={headingClassName} style={defaultHeadStyle}>
                        <EditableField
                            value={getSectionTitle("activities", "HOẠT ĐỘNG")}
                            onChange={(val) => updateSectionTitle("activities", val)}
                            placeholder="HOẠT ĐỘNG"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="section-items">
                        {items.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="activities"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("activities")}
                                onHideSection={() => ctrl.hideSection("activities")}
                            />
                        )}
                        {items.map((act, idx) => (
                            <div key={act.id || idx} className="cv-row-item universal-row-item">
                                <div className="uni-row-header">
                                    <strong className="uni-row-title">
                                        <EditableField
                                            value={act.organization}
                                            onChange={(val) => updateItem("activities", idx, "organization", val)}
                                            placeholder="Tên Câu lạc bộ / Tổ chức"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    <span className="uni-row-date">
                                        <EditableField
                                            value={act.startDate}
                                            onChange={(val) => updateItem("activities", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span> - </span>
                                        <EditableField
                                            value={act.endDate}
                                            onChange={(val) => updateItem("activities", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <div className="uni-row-sub" style={{ color }}>
                                    <EditableField
                                        value={act.role}
                                        onChange={(val) => updateItem("activities", idx, "role", val)}
                                        placeholder="Vai trò tham gia"
                                        isEditing={isEditing}
                                    />
                                </div>
                                <div className="uni-row-desc">
                                    <EditableField
                                        value={act.description}
                                        onChange={(val) => updateItem("activities", idx, "description", val)}
                                        placeholder="• Mô tả hoạt động..."
                                        tagName="div"
                                        multiline
                                        isEditing={isEditing}
                                    />
                                </div>
                                <RowHoverActions {...getRowActionProps("activities", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            );
        }

        if (key === "certifications") {
            return (
                <SectionBlockWrapper key="certifications" {...getSectionWrapperProps("certifications")}>
                    <h3 className={headingClassName} style={defaultHeadStyle}>
                        <EditableField
                            value={getSectionTitle("certifications", "CHỨNG CHỈ")}
                            onChange={(val) => updateSectionTitle("certifications", val)}
                            placeholder="CHỨNG CHỈ"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="section-items">
                        {items.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="certifications"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("certifications")}
                                onHideSection={() => ctrl.hideSection("certifications")}
                            />
                        )}
                        {items.map((cert, idx) => (
                            <div key={cert.id || idx} className="cv-row-item universal-row-item compact">
                                <div className="uni-row-header">
                                    <div>
                                        <strong className="uni-row-title">
                                            <EditableField
                                                value={cert.name}
                                                onChange={(val) => updateItem("certifications", idx, "name", val)}
                                                placeholder="Tên chứng chỉ"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        {(cert.issuer || isEditing) && (
                                            <span className="uni-row-issuer">
                                                {" - "}
                                                <EditableField
                                                    value={cert.issuer}
                                                    onChange={(val) => updateItem("certifications", idx, "issuer", val)}
                                                    placeholder="Đơn vị cấp"
                                                    isEditing={isEditing}
                                                />
                                            </span>
                                        )}
                                    </div>
                                    <span className="uni-row-date">
                                        <EditableField
                                            value={cert.date}
                                            onChange={(val) => updateItem("certifications", idx, "date", val)}
                                            placeholder="Năm"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <RowHoverActions {...getRowActionProps("certifications", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            );
        }

        if (key === "awards") {
            return (
                <SectionBlockWrapper key="awards" {...getSectionWrapperProps("awards")}>
                    <h3 className={headingClassName} style={defaultHeadStyle}>
                        <EditableField
                            value={getSectionTitle("awards", "DANH HIỆU VÀ GIẢI THƯỞNG")}
                            onChange={(val) => updateSectionTitle("awards", val)}
                            placeholder="DANH HIỆU VÀ GIẢI THƯỞNG"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="section-items">
                        {items.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="awards"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("awards")}
                                onHideSection={() => ctrl.hideSection("awards")}
                            />
                        )}
                        {items.map((award, idx) => (
                            <div key={award.id || idx} className="cv-row-item universal-row-item compact">
                                <div className="uni-row-header">
                                    <div>
                                        <strong className="uni-row-title">
                                            <EditableField
                                                value={award.title}
                                                onChange={(val) => updateItem("awards", idx, "title", val)}
                                                placeholder="Tên giải thưởng"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        {(award.issuer || isEditing) && (
                                            <span className="uni-row-issuer">
                                                {" - "}
                                                <EditableField
                                                    value={award.issuer}
                                                    onChange={(val) => updateItem("awards", idx, "issuer", val)}
                                                    placeholder="Đơn vị trao giải"
                                                    isEditing={isEditing}
                                                />
                                            </span>
                                        )}
                                    </div>
                                    <span className="uni-row-date">
                                        <EditableField
                                            value={award.date}
                                            onChange={(val) => updateItem("awards", idx, "date", val)}
                                            placeholder="Năm"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <RowHoverActions {...getRowActionProps("awards", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            );
        }

        if (key === "interests") {
            return (
                <SectionBlockWrapper key="interests" {...getSectionWrapperProps("interests")}>
                    <h3 className={headingClassName} style={defaultHeadStyle}>
                        <EditableField
                            value={getSectionTitle("interests", "SỞ THÍCH CÁ NHÂN")}
                            onChange={(val) => updateSectionTitle("interests", val)}
                            placeholder="SỞ THÍCH CÁ NHÂN"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="universal-interests-wrap">
                        {items.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="interests"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("interests")}
                                onHideSection={() => ctrl.hideSection("interests")}
                            />
                        )}
                        {items.map((intItem, idx) => (
                            <div key={intItem.id || idx} className="cv-row-item universal-interest-pill">
                                <span>• </span>
                                <EditableField
                                    value={intItem.name}
                                    onChange={(val) => updateItem("interests", idx, "name", val)}
                                    placeholder="Sở thích..."
                                    isEditing={isEditing}
                                />
                                <RowHoverActions {...getRowActionProps("interests", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            );
        }

        if (key === "references") {
            return (
                <SectionBlockWrapper key="references" {...getSectionWrapperProps("references")}>
                    <h3 className={headingClassName} style={defaultHeadStyle}>
                        <EditableField
                            value={getSectionTitle("references", "NGƯỜI THAM CHIẾU")}
                            onChange={(val) => updateSectionTitle("references", val)}
                            placeholder="NGƯỜI THAM CHIẾU"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="section-items">
                        {items.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="references"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("references")}
                                onHideSection={() => ctrl.hideSection("references")}
                            />
                        )}
                        {items.map((refItem, idx) => (
                            <div key={refItem.id || idx} className="cv-row-item universal-row-item compact">
                                <div className="uni-row-header">
                                    <strong className="uni-row-title">
                                        <EditableField
                                            value={refItem.name}
                                            onChange={(val) => updateItem("references", idx, "name", val)}
                                            placeholder="Họ và tên người tham chiếu"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    <span className="uni-row-sub">
                                        <EditableField
                                            value={refItem.role}
                                            onChange={(val) => updateItem("references", idx, "role", val)}
                                            placeholder="Chức vụ"
                                            isEditing={isEditing}
                                        />
                                        {" - "}
                                        <EditableField
                                            value={refItem.company}
                                            onChange={(val) => updateItem("references", idx, "company", val)}
                                            placeholder="Công ty"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <div className="uni-row-desc">
                                    <span>SĐT: </span>
                                    <EditableField
                                        value={refItem.phone}
                                        onChange={(val) => updateItem("references", idx, "phone", val)}
                                        placeholder="Số điện thoại"
                                        isEditing={isEditing}
                                    />
                                    <span> | Email: </span>
                                    <EditableField
                                        value={refItem.email}
                                        onChange={(val) => updateItem("references", idx, "email", val)}
                                        placeholder="email@company.com"
                                        isEditing={isEditing}
                                    />
                                </div>
                                <RowHoverActions {...getRowActionProps("references", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            );
        }

        return null;
    };

    const hiddenSectionsList = ALL_OPTIONAL_SECTIONS.filter(
        (s) => visible[s.key] === false
    );

    return (
        <div className="extra-and-custom-sections-zone">
            {/* Các mục chuẩn mở rộng nếu đang bật */}
            {["projects", "activities", "certifications", "awards", "interests", "references"].map((k) =>
                renderExtraStandardSection(k)
            )}

            {/* Các mục Tuỳ Chỉnh tự do (Custom Sections) do người dùng tự thêm */}
            {customSections.map((sec) => {
                const defaultHeadStyle = {
                    borderBottom: `1.5px solid ${color}`,
                    color: color,
                    paddingBottom: "4px",
                    marginBottom: "10px",
                    fontSize: "13.5px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    ...headingStyle,
                };

                return (
                    <SectionBlockWrapper
                        key={sec.id}
                        sectionKey={sec.id}
                        title={sec.title}
                        isEditing={isEditing}
                        onAddItem={() => addCustomSectionItem(sec.id)}
                        onResetSection={() => resetCustomSection(sec.id)}
                        onHideSection={() => deleteCustomSection(sec.id)}
                    >
                        <h3 className={headingClassName} style={defaultHeadStyle}>
                            <EditableField
                                value={sec.title}
                                onChange={(val) => updateCustomSectionTitle(sec.id, val)}
                                placeholder="TIÊU ĐỀ MỤC TUỲ CHỈNH"
                                isEditing={isEditing}
                            />
                        </h3>
                        <div className="section-items">
                            {(sec.items || []).map((item, idx) => (
                                <div key={item.id || idx} className="cv-row-item universal-row-item">
                                    <div className="uni-row-header">
                                        <strong className="uni-row-title">
                                            <EditableField
                                                value={item.title}
                                                onChange={(val) => updateCustomSectionItem(sec.id, idx, "title", val)}
                                                placeholder="Tiêu đề đoạn / Tên đơn vị"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        <span className="uni-row-date">
                                            <EditableField
                                                value={item.date}
                                                onChange={(val) => updateCustomSectionItem(sec.id, idx, "date", val)}
                                                placeholder="Thời gian"
                                                isEditing={isEditing}
                                            />
                                        </span>
                                    </div>
                                    <div className="uni-row-sub" style={{ color }}>
                                        <EditableField
                                            value={item.subtitle}
                                            onChange={(val) => updateCustomSectionItem(sec.id, idx, "subtitle", val)}
                                            placeholder="Vị trí / Ghi chú phụ"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="uni-row-desc">
                                        <EditableField
                                            value={item.description}
                                            onChange={(val) => updateCustomSectionItem(sec.id, idx, "description", val)}
                                            placeholder="• Nhập nội dung chi tiết..."
                                            tagName="div"
                                            multiline
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <RowHoverActions
                                        isEditing={isEditing}
                                        onAdd={() => addCustomSectionItem(sec.id, idx)}
                                        onDuplicate={() => duplicateCustomSectionItem(sec.id, idx)}
                                        onMoveUp={() => moveCustomSectionItem(sec.id, idx, -1)}
                                        onMoveDown={() => moveCustomSectionItem(sec.id, idx, 1)}
                                        onDelete={() => deleteCustomSectionItem(sec.id, idx)}
                                    />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            })}

            {/* Thanh điều khiển thêm nhanh Mục mới / Mục tuỳ chỉnh ngay trên mặt giấy CV */}
            {isEditing && (
                <div className="canvas-inline-add-section-bar" data-testid="canvas-add-section-bar">
                    <div className="composer-top-row">
                        <span className="composer-title">
                            <FiFilePlus size={14} /> Thêm mục hoặc đoạn mới trực tiếp vào CV:
                        </span>
                        <button
                            type="button"
                            className="btn-add-custom-sec"
                            data-testid="btn-add-custom-section"
                            style={{ backgroundColor: color }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={addCustomSection}
                        >
                            <FiPlus size={14} /> Thêm mục tự do (Tuỳ chỉnh)
                        </button>
                    </div>

                    {hiddenSectionsList.length > 0 && (
                        <div className="composer-hidden-pills">
                            <span className="pills-label">Bật nhanh các mục đang ẩn:</span>
                            {hiddenSectionsList.map((sec) => (
                                <button
                                    key={sec.key}
                                    type="button"
                                    className="btn-enable-sec-pill"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => showSection(sec.key)}
                                >
                                    <FiPlus size={11} /> {sec.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
