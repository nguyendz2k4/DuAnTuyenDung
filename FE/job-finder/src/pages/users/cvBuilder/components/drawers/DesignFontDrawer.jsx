import React from "react";

const LANGUAGES = [
    { code: "vi", label: "Tiếng Việt" },
    { code: "en", label: "Tiếng Anh" },
    { code: "ja", label: "Tiếng Nhật" },
    { code: "zh", label: "Tiếng Trung" },
];

const FONTS = [
    { id: "Lexend", label: "Lexend (Hiện đại, dễ đọc)" },
    { id: "Roboto", label: "Roboto (Tiêu chuẩn công nghệ)" },
    { id: "Inter", label: "Inter (Sạch sẽ, thanh thoát)" },
    { id: "Arial", label: "Arial (Cổ điển, chuẩn ATS)" },
    { id: "Montserrat", label: "Montserrat (Mạnh mẽ, cá tính)" },
];

const THEME_COLORS = [
    "#00b14f", // Green TopCV
    "#1a3c5e", // Navy Classic
    "#2563eb", // Blue Modern
    "#ea580c", // Amber Orange
    "#dc2626", // Red Bold
    "#334155", // Slate Dark
    "#7c3aed", // Violet Indigo
    "#ec4899", // Rose Pink
];

const DesignFontDrawer = ({ settings, onUpdateSettings }) => {
    return (
        <div className="drawer-design-font">
            {/* 1. Ngôn ngữ CV */}
            <div className="drawer-section">
                <label className="section-label">NGÔN NGỮ CV</label>
                <div className="language-pills-grid">
                    {LANGUAGES.map((lang) => {
                        const isSelected = settings.cvLanguage === lang.code;
                        return (
                            <button
                                key={lang.code}
                                type="button"
                                className={`lang-pill ${isSelected ? "selected" : ""}`}
                                onClick={() => onUpdateSettings({ cvLanguage: lang.code })}
                            >
                                {lang.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 2. Font chữ */}
            <div className="drawer-section">
                <label className="section-label">FONT CHỮ</label>
                <div className="font-select-wrapper">
                    <select
                        className="custom-select"
                        value={settings.fontFamily}
                        onChange={(e) => onUpdateSettings({ fontFamily: e.target.value })}
                        aria-label="Chọn font chữ"
                    >
                        {FONTS.map((font) => (
                            <option key={font.id} value={font.id}>
                                {font.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* 3. Cỡ chữ */}
            <div className="drawer-section">
                <div className="label-with-value">
                    <label className="section-label">CỠ CHỮ</label>
                    <span className="current-value">{settings.fontSize}px</span>
                </div>
                <input
                    type="range"
                    className="custom-range"
                    min="12"
                    max="16"
                    step="1"
                    value={settings.fontSize}
                    onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                    aria-label="Cỡ chữ"
                />
                <div className="range-marks">
                    <span>Nhỏ (12)</span>
                    <span>Trung bình (14)</span>
                    <span>Siêu lớn (16)</span>
                </div>
            </div>

            {/* 4. Khoảng cách dòng */}
            <div className="drawer-section">
                <div className="label-with-value">
                    <label className="section-label">KHOẢNG CÁCH DÒNG</label>
                    <span className="current-value">{settings.lineHeight}</span>
                </div>
                <input
                    type="range"
                    className="custom-range"
                    min="1.0"
                    max="2.0"
                    step="0.1"
                    value={settings.lineHeight}
                    onChange={(e) => onUpdateSettings({ lineHeight: Number(e.target.value) })}
                    aria-label="Khoảng cách dòng"
                />
                <div className="range-marks">
                    <span>1.0</span>
                    <span>1.5</span>
                    <span>2.0</span>
                </div>
            </div>

            {/* 5. Màu chủ đề */}
            <div className="drawer-section">
                <label className="section-label">MÀU CHỦ ĐỀ</label>
                <div className="color-palette-grid">
                    {THEME_COLORS.map((color) => {
                        const isSelected = settings.themeColor?.toLowerCase() === color.toLowerCase();
                        return (
                            <button
                                key={color}
                                type="button"
                                className={`palette-dot ${isSelected ? "selected" : ""}`}
                                style={{ backgroundColor: color }}
                                onClick={() => onUpdateSettings({ themeColor: color })}
                                title={`Chọn màu ${color}`}
                                aria-label={`Màu ${color}`}
                            />
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default DesignFontDrawer;
