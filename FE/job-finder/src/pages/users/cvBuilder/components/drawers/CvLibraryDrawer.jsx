import React, { useState, useEffect } from "react";
import { FiCopy, FiTrash2, FiExternalLink, FiPlus } from "react-icons/fi";
import {
    getSavedLibrary,
    STORAGE_KEY_LIBRARY,
    STORAGE_KEY_ACTIVE,
    createDefaultCvData,
} from "../../utils/defaultCvData";

const CvLibraryDrawer = ({ currentCvId, onLoadCv, onResetNewCv }) => {
    const [library, setLibrary] = useState([]);

    const refreshLibrary = () => {
        setLibrary(getSavedLibrary());
    };

    useEffect(() => {
        refreshLibrary();
    }, []);

    const handleDuplicate = (item) => {
        const newItem = {
            ...item,
            id: `cv_${Date.now()}`,
            title: `${item.title || "CV"} (Bản sao)`,
            updatedAt: new Date().toISOString(),
        };
        const updatedLib = [newItem, ...library];
        localStorage.setItem(STORAGE_KEY_LIBRARY, JSON.stringify(updatedLib));
        refreshLibrary();
    };

    const handleDelete = (id) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa bản CV này?")) return;
        const updatedLib = library.filter((item) => item.id !== id);
        localStorage.setItem(STORAGE_KEY_LIBRARY, JSON.stringify(updatedLib));
        refreshLibrary();
    };

    const handleOpen = (item) => {
        localStorage.setItem(STORAGE_KEY_ACTIVE, JSON.stringify(item));
        onLoadCv(item);
    };

    return (
        <div className="drawer-cv-library">
            <div className="library-top-bar">
                <span className="lib-count">{library.length} bản CV đã lưu</span>
                <button
                    type="button"
                    className="btn-new-cv"
                    onClick={onResetNewCv}
                    title="Tạo mới một bản CV"
                >
                    <FiPlus size={15} style={{ marginRight: 4 }} /> Tạo CV mới
                </button>
            </div>

            <div className="saved-cv-list">
                {library.map((item) => {
                    const isCurrent = item.id === currentCvId;
                    const dateStr = item.updatedAt
                        ? new Date(item.updatedAt).toLocaleDateString("vi-VN")
                        : "Gần đây";

                    return (
                        <div key={item.id} className={`saved-cv-card ${isCurrent ? "current" : ""}`}>
                            <div className="saved-card-header">
                                <strong className="saved-cv-title">{item.title || "CV chưa đặt tên"}</strong>
                                {isCurrent && <span className="active-pill">Đang mở</span>}
                            </div>

                            <div className="saved-card-meta">
                                <span className="saved-date">Cập nhật: {dateStr}</span>
                                <span className="saved-template-tag">
                                    {item.settings?.templateId || "standard"}
                                </span>
                            </div>

                            <div className="saved-card-actions">
                                <button
                                    type="button"
                                    className="btn-lib-action"
                                    onClick={() => handleOpen(item)}
                                    title="Mở bản CV này"
                                >
                                    <FiExternalLink size={14} style={{ marginRight: 4 }} /> Mở
                                </button>
                                <button
                                    type="button"
                                    className="btn-lib-action"
                                    onClick={() => handleDuplicate(item)}
                                    title="Tạo bản sao"
                                >
                                    <FiCopy size={14} style={{ marginRight: 4 }} /> Nhân bản
                                </button>
                                <button
                                    type="button"
                                    className="btn-lib-action delete"
                                    onClick={() => handleDelete(item.id)}
                                    title="Xóa bản CV này"
                                >
                                    <FiTrash2 size={14} />
                                </button>
                            </div>
                        </div>
                    );
                })}

                {library.length === 0 && (
                    <div className="empty-library">
                        <p>Bạn chưa lưu bản CV nào. Hãy bấm "Lưu CV" trên thanh công cụ để lưu trữ bản nháp.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CvLibraryDrawer;
