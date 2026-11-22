import React from "react";
import {
    EditableField,
    EducationDescription,
    AvatarUploader,
    RowHoverActions,
    SectionBlockWrapper,
    EmptySectionPrompt,
    ExtraSectionsAndComposer,
    useCvTemplateController,
} from "./TemplateHelpers";

const StandardTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
    const ctrl = useCvTemplateController(cvData, onChangeData, isPreviewMode);
    const {
        data,
        personal,
        settings,
        color,
        isEditing,
        visible,
        getSectionTitle,
        updateSectionTitle,
        updatePersonal,
        resetPersonal,
        clearPersonal,
        addCustomPersonalField,
        updateCustomPersonalField,
        deleteCustomPersonalField,
        updateSummary,
        updateItem,
        addItem,
        hideSection,
        getSectionWrapperProps,
        getRowActionProps,
    } = ctrl;

    // Phân nhóm kỹ năng nhưng vẫn cho phép thêm/xoá/sửa trực tiếp từng kỹ năng
    const allSkills = data.skills || [];
    const hardSkills = allSkills.filter(
        (s) => s.category?.includes("cứng") || s.category?.includes("chuyên môn") || s.category?.includes("Công cụ") || s.category?.includes("Technical")
    );
    const softSkills = allSkills.filter(
        (s) => s.category?.includes("mềm") || s.category?.includes("Ngoại ngữ") || s.category?.includes("Soft")
    );
    const otherSkills = allSkills.filter(
        (s) => !hardSkills.includes(s) && !softSkills.includes(s)
    );

    const renderSectionByKey = (key) => {
        if (visible[key] === false) return null;

        switch (key) {
            case "summary":
                return (
                    <SectionBlockWrapper
                        key="summary"
                        {...getSectionWrapperProps("summary", false)}
                    >
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("summary", "MỤC TIÊU NGHỀ NGHIỆP")}
                                onChange={(val) => updateSectionTitle("summary", val)}
                                placeholder="MỤC TIÊU NGHỀ NGHIỆP"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="summary-paragraph">
                            <EditableField
                                value={data.summary}
                                onChange={updateSummary}
                                placeholder="Viết 3-4 câu tóm tắt kinh nghiệm, thế mạnh và định hướng nghề nghiệp..."
                                tagName="div"
                                multiline
                                isEditing={isEditing}
                            />
                        </div>
                    </SectionBlockWrapper>
                );

            case "education": {
                const eduList = data.education || [];
                if (!isEditing && eduList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="education" {...getSectionWrapperProps("education")}>
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("education", "HỌC VẤN")}
                                onChange={(val) => updateSectionTitle("education", val)}
                                placeholder="HỌC VẤN"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="section-items">
                            {eduList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="education"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("education")}
                                    onHideSection={() => hideSection("education")}
                                />
                            )}
                            {eduList.map((edu, idx) => (
                                <div key={edu.id || idx} className="cv-row-item timeline-layout">
                                    <div className="item-date-col">
                                        <EditableField
                                            value={edu.startDate}
                                            onChange={(val) => updateItem("education", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span className="date-sep"> - </span>
                                        <EditableField
                                            value={edu.endDate}
                                            onChange={(val) => updateItem("education", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </div>

                                    <div className="item-content-col">
                                        <h4 className="item-school-title">
                                            <EditableField
                                                value={edu.school}
                                                onChange={(val) => updateItem("education", idx, "school", val)}
                                                placeholder="Tên trường học"
                                                isEditing={isEditing}
                                            />
                                        </h4>
                                        <div className="item-major-line">
                                            <span>Chuyên ngành: </span>
                                            <strong>
                                                <EditableField
                                                    value={edu.field}
                                                    onChange={(val) => updateItem("education", idx, "field", val)}
                                                    placeholder="Chuyên ngành đào tạo"
                                                    isEditing={isEditing}
                                                />
                                            </strong>
                                            {(edu.degree || isEditing) && (
                                                <span>
                                                    {" ("}
                                                    <EditableField
                                                        value={edu.degree}
                                                        onChange={(val) => updateItem("education", idx, "degree", val)}
                                                        placeholder="Bằng cấp"
                                                        isEditing={isEditing}
                                                    />
                                                    {")"}
                                                </span>
                                            )}
                                        </div>
                                        {(edu.grade || isEditing) && (
                                            <div className="item-sub-bullet">
                                                • Xếp loại:{" "}
                                                <EditableField
                                                    value={edu.grade}
                                                    onChange={(val) => updateItem("education", idx, "grade", val)}
                                                    placeholder="Xuất sắc - GPA: 3.7/4.0 (Xoá trắng nếu muốn ẩn)"
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        )}
                                        {(edu.courses || isEditing) && (
                                            <div className="item-sub-bullet">
                                                • Môn học liên quan:{" "}
                                                <EditableField
                                                    value={edu.courses}
                                                    onChange={(val) => updateItem("education", idx, "courses", val)}
                                                    placeholder="Các môn học chính..."
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        )}
                                        {(edu.honors || isEditing) && (
                                            <div className="item-sub-bullet" style={{ whiteSpace: "pre-line" }}>
                                                <strong style={{ color: "#1e293b" }}>Thành tích nổi bật: </strong>
                                                <EditableField
                                                    value={edu.honors}
                                                    onChange={(val) => updateItem("education", idx, "honors", val)}
                                                    placeholder="Học bổng, giải thưởng nghiên cứu..."
                                                    tagName="div"
                                                    multiline
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        )}
                                        <EducationDescription
                                            value={edu.description}
                                            onChange={(val) => updateItem("education", idx, "description", val)}
                                            isEditing={isEditing}
                                        />
                                    </div>

                                    <RowHoverActions {...getRowActionProps("education", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            case "experience": {
                const expList = data.experience || [];
                if (!isEditing && expList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="experience" {...getSectionWrapperProps("experience")}>
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("experience", "KINH NGHIỆM LÀM VIỆC")}
                                onChange={(val) => updateSectionTitle("experience", val)}
                                placeholder="KINH NGHIỆM LÀM VIỆC"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="section-items">
                            {expList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="experience"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("experience")}
                                    onHideSection={() => hideSection("experience")}
                                />
                            )}
                            {expList.map((exp, idx) => (
                                <div key={exp.id || idx} className="cv-row-item timeline-layout">
                                    <div className="item-date-col">
                                        <EditableField
                                            value={exp.startDate}
                                            onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span className="date-sep"> - </span>
                                        <EditableField
                                            value={exp.endDate}
                                            onChange={(val) => updateItem("experience", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </div>

                                    <div className="item-content-col">
                                        <h4 className="item-company-title">
                                            <EditableField
                                                value={exp.company}
                                                onChange={(val) => updateItem("experience", idx, "company", val)}
                                                placeholder="Tên công ty"
                                                isEditing={isEditing}
                                            />
                                        </h4>
                                        <div className="item-role-title" style={{ color }}>
                                            <EditableField
                                                value={exp.role}
                                                onChange={(val) => updateItem("experience", idx, "role", val)}
                                                placeholder="Vị trí đảm nhiệm"
                                                isEditing={isEditing}
                                            />
                                        </div>

                                        <div className="item-bullets-wrapper">
                                            <EditableField
                                                value={exp.description}
                                                onChange={(val) => updateItem("experience", idx, "description", val)}
                                                placeholder="• Mô tả công việc và kết quả đạt được..."
                                                tagName="div"
                                                multiline
                                                isEditing={isEditing}
                                            />
                                        </div>

                                        {(exp.achievements || isEditing) && (
                                            <div className="item-achievements-block" style={{ borderLeftColor: color }}>
                                                <span className="achieve-title">Thành tích nổi bật:</span>
                                                <div className="achieve-desc" style={{ whiteSpace: "pre-line" }}>
                                                    <EditableField
                                                        value={exp.achievements}
                                                        onChange={(val) => updateItem("experience", idx, "achievements", val)}
                                                        placeholder="Nhập thành tích nổi bật tại công ty..."
                                                        tagName="div"
                                                        multiline
                                                        isEditing={isEditing}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <RowHoverActions {...getRowActionProps("experience", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            case "activities": {
                const actList = data.activities || [];
                if (!isEditing && actList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="activities" {...getSectionWrapperProps("activities")}>
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("activities", "HOẠT ĐỘNG")}
                                onChange={(val) => updateSectionTitle("activities", val)}
                                placeholder="HOẠT ĐỘNG"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="section-items">
                            {actList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="activities"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("activities")}
                                    onHideSection={() => hideSection("activities")}
                                />
                            )}
                            {actList.map((act, idx) => (
                                <div key={act.id || idx} className="cv-row-item timeline-layout">
                                    <div className="item-date-col">
                                        <EditableField
                                            value={act.startDate}
                                            onChange={(val) => updateItem("activities", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span className="date-sep"> - </span>
                                        <EditableField
                                            value={act.endDate}
                                            onChange={(val) => updateItem("activities", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </div>

                                    <div className="item-content-col">
                                        <h4 className="item-school-title">
                                            <EditableField
                                                value={act.organization}
                                                onChange={(val) => updateItem("activities", idx, "organization", val)}
                                                placeholder="Tên Câu lạc bộ / Tổ chức"
                                                isEditing={isEditing}
                                            />
                                        </h4>
                                        <div className="item-role-title" style={{ color }}>
                                            <EditableField
                                                value={act.role}
                                                onChange={(val) => updateItem("activities", idx, "role", val)}
                                                placeholder="Vị trí thành viên"
                                                isEditing={isEditing}
                                            />
                                        </div>
                                        <div className="item-bullets-wrapper">
                                            <EditableField
                                                value={act.description}
                                                onChange={(val) => updateItem("activities", idx, "description", val)}
                                                placeholder="• Mô tả các hoạt động, sự kiện phụ trách..."
                                                tagName="div"
                                                multiline
                                                isEditing={isEditing}
                                            />
                                        </div>
                                    </div>

                                    <RowHoverActions {...getRowActionProps("activities", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            case "certifications": {
                const certList = data.certifications || [];
                if (!isEditing && certList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="certifications" {...getSectionWrapperProps("certifications")}>
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("certifications", "CHỨNG CHỈ")}
                                onChange={(val) => updateSectionTitle("certifications", val)}
                                placeholder="CHỨNG CHỈ"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="section-items">
                            {certList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="certifications"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("certifications")}
                                    onHideSection={() => hideSection("certifications")}
                                />
                            )}
                            {certList.map((cert, idx) => (
                                <div key={cert.id || idx} className="cv-row-item timeline-layout compact">
                                    <div className="item-date-col">
                                        <EditableField
                                            value={cert.date}
                                            onChange={(val) => updateItem("certifications", idx, "date", val)}
                                            placeholder="Năm"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="item-content-col">
                                        <span className="cert-title">
                                            <EditableField
                                                value={cert.name}
                                                onChange={(val) => updateItem("certifications", idx, "name", val)}
                                                placeholder="Tên chứng chỉ"
                                                isEditing={isEditing}
                                            />
                                        </span>
                                        {(cert.issuer || isEditing) && (
                                            <span className="cert-issuer">
                                                {" - ("}
                                                <EditableField
                                                    value={cert.issuer}
                                                    onChange={(val) => updateItem("certifications", idx, "issuer", val)}
                                                    placeholder="Đơn vị cấp"
                                                    isEditing={isEditing}
                                                />
                                                {")"}
                                            </span>
                                        )}
                                    </div>
                                    <RowHoverActions {...getRowActionProps("certifications", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            case "awards": {
                const awardList = data.awards || [];
                if (!isEditing && awardList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="awards" {...getSectionWrapperProps("awards")}>
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("awards", "DANH HIỆU VÀ GIẢI THƯỞNG")}
                                onChange={(val) => updateSectionTitle("awards", val)}
                                placeholder="DANH HIỆU VÀ GIẢI THƯỞNG"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="section-items">
                            {awardList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="awards"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("awards")}
                                    onHideSection={() => hideSection("awards")}
                                />
                            )}
                            {awardList.map((award, idx) => (
                                <div key={award.id || idx} className="cv-row-item timeline-layout compact">
                                    <div className="item-date-col">
                                        <EditableField
                                            value={award.date}
                                            onChange={(val) => updateItem("awards", idx, "date", val)}
                                            placeholder="Năm"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="item-content-col">
                                        <strong className="award-title">
                                            <EditableField
                                                value={award.title}
                                                onChange={(val) => updateItem("awards", idx, "title", val)}
                                                placeholder="Tên giải thưởng / danh hiệu"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        {(award.issuer || isEditing) && (
                                            <span className="award-issuer">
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
                                    <RowHoverActions {...getRowActionProps("awards", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            case "skills": {
                if (!isEditing && allSkills.length === 0) return null;
                return (
                    <SectionBlockWrapper key="skills" {...getSectionWrapperProps("skills")}>
                        <h3 className="section-heading" style={{ borderBottomColor: color }}>
                            <EditableField
                                value={getSectionTitle("skills", "KỸ NĂNG")}
                                onChange={(val) => updateSectionTitle("skills", val)}
                                placeholder="KỸ NĂNG"
                                isEditing={isEditing}
                                style={{ color: "#0f172a" }}
                            />
                        </h3>
                        <div className="section-items">
                            {allSkills.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="skills"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("skills")}
                                    onHideSection={() => hideSection("skills")}
                                />
                            )}

                            {/* Kỹ năng cứng */}
                            {hardSkills.length > 0 && (
                                <div className="cv-row-item timeline-layout">
                                    <div className="item-date-col">
                                        <strong style={{ color: "#334155" }}>Kỹ năng cứng</strong>
                                    </div>
                                    <div className="item-content-col">
                                        <ul className="standard-skills-bullets">
                                            {hardSkills.map((sk) => {
                                                const originalIndex = allSkills.findIndex((s) => s.id === sk.id);
                                                return (
                                                    <li key={sk.id} className="skill-li-item cv-row-item">
                                                        <EditableField
                                                            value={sk.name}
                                                            onChange={(val) => updateItem("skills", originalIndex, "name", val)}
                                                            placeholder="Tên kỹ năng..."
                                                            isEditing={isEditing}
                                                        />
                                                        <RowHoverActions
                                                            {...getRowActionProps("skills", originalIndex, { category: "Kỹ năng cứng" })}
                                                        />
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            )}

                            {/* Kỹ năng mềm */}
                            {softSkills.length > 0 && (
                                <div className="cv-row-item timeline-layout">
                                    <div className="item-date-col">
                                        <strong style={{ color: "#334155" }}>Kỹ năng mềm</strong>
                                    </div>
                                    <div className="item-content-col">
                                        <ul className="standard-skills-bullets">
                                            {softSkills.map((sk) => {
                                                const originalIndex = allSkills.findIndex((s) => s.id === sk.id);
                                                return (
                                                    <li key={sk.id} className="skill-li-item cv-row-item">
                                                        <EditableField
                                                            value={sk.name}
                                                            onChange={(val) => updateItem("skills", originalIndex, "name", val)}
                                                            placeholder="Tên kỹ năng mềm..."
                                                            isEditing={isEditing}
                                                        />
                                                        <RowHoverActions
                                                            {...getRowActionProps("skills", originalIndex, { category: "Kỹ năng mềm" })}
                                                        />
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            )}

                            {/* Kỹ năng khác */}
                            {otherSkills.length > 0 && (
                                <div className="cv-row-item timeline-layout">
                                    <div className="item-date-col">
                                        <strong style={{ color: "#334155" }}>Khác / Ngoại ngữ</strong>
                                    </div>
                                    <div className="item-content-col">
                                        <ul className="standard-skills-bullets">
                                            {otherSkills.map((sk) => {
                                                const originalIndex = allSkills.findIndex((s) => s.id === sk.id);
                                                return (
                                                    <li key={sk.id} className="skill-li-item cv-row-item">
                                                        <EditableField
                                                            value={sk.name}
                                                            onChange={(val) => updateItem("skills", originalIndex, "name", val)}
                                                            placeholder="Kỹ năng..."
                                                            isEditing={isEditing}
                                                        />
                                                        <RowHoverActions {...getRowActionProps("skills", originalIndex)} />
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            default:
                return null;
        }
    };

    const orderedKeys = settings.sectionOrder || [
        "summary",
        "education",
        "experience",
        "activities",
        "certifications",
        "awards",
        "skills",
    ];

    return (
        <div className="template-standard-container">
            {/* Header Section: Avatar + Tên + 2 Cột thông tin liên hệ + Thanh điều khiển Reset/Thêm dòng */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="THÔNG TIN CÁ NHÂN"
                isEditing={isEditing}
                onAddItem={addCustomPersonalField}
                onResetSection={resetPersonal}
                onClearSection={clearPersonal}
            >
                <div className="tpl-standard-header">
                    <div className="header-avatar-col">
                        <AvatarUploader
                            avatarUrl={personal.avatar}
                            onUpload={(url) => updatePersonal("avatar", url)}
                            onRemove={() => updatePersonal("avatar", "")}
                            onReset={resetPersonal}
                            themeColor={color}
                            isEditing={isEditing}
                            shape="square"
                        />
                    </div>

                    <div className="header-info-col">
                        <h1 className="candidate-name" style={{ color }}>
                            <EditableField
                                value={personal.fullName}
                                onChange={(val) => updatePersonal("fullName", val)}
                                placeholder="Họ và tên ứng viên"
                                isEditing={isEditing}
                            />
                        </h1>
                        <p className="candidate-role" style={{ color: "#334155" }}>
                            <EditableField
                                value={personal.title}
                                onChange={(val) => updatePersonal("title", val)}
                                placeholder="Vị trí ứng tuyển"
                                isEditing={isEditing}
                            />
                        </p>

                        {/* Metadata Contact Grid */}
                        <div className="candidate-details-grid">
                            {(personal.dob || isEditing) && (
                                <div className="detail-item">
                                    <span className="detail-label">Ngày sinh:</span>
                                    <span className="detail-val">
                                        <EditableField
                                            value={personal.dob}
                                            onChange={(val) => updatePersonal("dob", val)}
                                            placeholder="DD/MM/YYYY"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                            )}
                            {(personal.gender || isEditing) && (
                                <div className="detail-item">
                                    <span className="detail-label">Giới tính:</span>
                                    <span className="detail-val">
                                        <EditableField
                                            value={personal.gender}
                                            onChange={(val) => updatePersonal("gender", val)}
                                            placeholder="Nam / Nữ"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                            )}
                            <div className="detail-item">
                                <span className="detail-label">Số điện thoại:</span>
                                <span className="detail-val">
                                    <EditableField
                                        value={personal.phone}
                                        onChange={(val) => updatePersonal("phone", val)}
                                        placeholder="0123 456 789"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>
                            <div className="detail-item">
                                <span className="detail-label">Email:</span>
                                <span className="detail-val">
                                    <EditableField
                                        value={personal.email}
                                        onChange={(val) => updatePersonal("email", val)}
                                        placeholder="email@example.com"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>
                            {(personal.website || isEditing) && (
                                <div className="detail-item">
                                    <span className="detail-label">Website:</span>
                                    <span className="detail-val">
                                        <EditableField
                                            value={personal.website}
                                            onChange={(val) => updatePersonal("website", val)}
                                            placeholder="linkedin.com/in/profile"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                            )}
                            <div className="detail-item">
                                <span className="detail-label">Địa chỉ:</span>
                                <span className="detail-val">
                                    <EditableField
                                        value={personal.address}
                                        onChange={(val) => updatePersonal("address", val)}
                                        placeholder="Quận/Huyện, Tỉnh/Thành phố"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>

                            {/* Các trường thông tin cá nhân tự thêm */}
                            {(personal.customFields || []).map((cf, cIdx) => (
                                <div key={cf.id || cIdx} className="detail-item cv-row-item">
                                    <span className="detail-label">
                                        <EditableField
                                            value={cf.label}
                                            onChange={(val) => updateCustomPersonalField(cIdx, "label", val)}
                                            placeholder="Nhãn:"
                                            isEditing={isEditing}
                                        />
                                        :
                                    </span>
                                    <span className="detail-val">
                                        <EditableField
                                            value={cf.value}
                                            onChange={(val) => updateCustomPersonalField(cIdx, "value", val)}
                                            placeholder="Giá trị..."
                                            isEditing={isEditing}
                                        />
                                    </span>
                                    <RowHoverActions
                                        isEditing={isEditing}
                                        onAdd={addCustomPersonalField}
                                        onDelete={() => deleteCustomPersonalField(cIdx)}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </SectionBlockWrapper>

            {/* Content Sections theo đúng thứ tự người dùng sắp xếp */}
            <div className="tpl-standard-content">
                {orderedKeys.map((key) => renderSectionByKey(key))}

                <ExtraSectionsAndComposer
                    ctrl={ctrl}
                    excludeKeys={["summary", "education", "experience", "activities", "certifications", "awards", "skills"]}
                    headingClassName="section-heading"
                    headingStyle={{ borderBottomColor: color, color: "#0f172a" }}
                />
            </div>
        </div>
    );
};

export default StandardTemplate;
