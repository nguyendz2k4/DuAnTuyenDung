import React from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

const ALL_SECTIONS = [
    { key: "summary", nameVi: "Mục tiêu nghề nghiệp", nameEn: "Career Objective", required: true },
    { key: "experience", nameVi: "Kinh nghiệm làm việc", nameEn: "Work Experience", required: true },
    { key: "education", nameVi: "Học vấn", nameEn: "Education", required: true },
    { key: "skills", nameVi: "Kỹ năng chuyên môn", nameEn: "Skills & Expertise", required: true },
    { key: "projects", nameVi: "Dự án cá nhân / tiêu biểu", nameEn: "Featured Projects", required: false },
    { key: "certifications", nameVi: "Chứng chỉ chuyên ngành", nameEn: "Certifications", required: false },
    { key: "activities", nameVi: "Hoạt động & Tình nguyện", nameEn: "Activities", required: false },
    { key: "awards", nameVi: "Giải thưởng & Thành tựu", nameEn: "Awards & Honors", required: false },
    { key: "interests", nameVi: "Sở thích cá nhân", nameEn: "Interests & Hobbies", required: false },
    { key: "references", nameVi: "Người tham chiếu (References)", nameEn: "References", required: false },
];

const AddSectionDrawer = ({ visibleSections = {}, onToggleSection }) => {
    return (
        <div className="drawer-add-section">
            <p className="drawer-intro">
                Bật hoặc tắt các mục thông tin trong CV. Các mục đang bật sẽ tự động xuất hiện trên trang giấy A4.
            </p>

            <div className="section-items-list">
                {ALL_SECTIONS.map((sec) => {
                    const isVisible = visibleSections[sec.key] !== false;

                    return (
                        <div key={sec.key} className={`section-toggle-card ${isVisible ? "active" : "inactive"}`}>
                            <div className="sec-info">
                                <span className="sec-name">{sec.nameVi}</span>
                                <span className="sec-sub">{sec.nameEn}</span>
                            </div>

                            <button
                                type="button"
                                className={`btn-toggle-switch ${isVisible ? "on" : "off"}`}
                                onClick={() => onToggleSection(sec.key, !isVisible)}
                                title={isVisible ? "Ẩn mục này" : "Hiển thị mục này"}
                                aria-label={`${sec.nameVi}: ${isVisible ? "Ẩn" : "Hiện"}`}
                            >
                                {isVisible ? <FiEye size={15} /> : <FiEyeOff size={15} />}
                                <span className="switch-text">{isVisible ? "Hiện" : "Ẩn"}</span>
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AddSectionDrawer;
