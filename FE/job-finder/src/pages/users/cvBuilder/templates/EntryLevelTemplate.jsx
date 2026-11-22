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

const EntryLevelTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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

    const pastelBg = `${color}14`;

    const renderSectionByKey = (key) => {
        if (visible[key] === false) return null;

        switch (key) {
            case "summary":
                return (
                    <SectionBlockWrapper key="summary" {...getSectionWrapperProps("summary", false)}>
                        <div className="entry-pastel-heading-bar" style={{ backgroundColor: pastelBg }}>
                            <h3 className="entry-bar-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("summary", "MỤC TIÊU NGHỀ NGHIỆP")}
                                    onChange={(val) => updateSectionTitle("summary", val)}
                                    placeholder="MỤC TIÊU NGHỀ NGHIỆP"
                                    isEditing={isEditing}
                                />
                            </h3>
                        </div>
                        <div className="entry-summary-body">
                            <EditableField
                                value={data.summary}
                                onChange={updateSummary}
                                placeholder="Mô tả mục tiêu ngắn hạn và dài hạn..."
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
                        <div className="entry-pastel-heading-bar" style={{ backgroundColor: pastelBg }}>
                            <h3 className="entry-bar-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("education", "HỌC VẤN")}
                                    onChange={(val) => updateSectionTitle("education", val)}
                                    placeholder="HỌC VẤN"
                                    isEditing={isEditing}
                                />
                            </h3>
                        </div>
                        <div className="entry-section-items">
                            {eduList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="education"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("education")}
                                    onHideSection={() => hideSection("education")}
                                />
                            )}
                            {eduList.map((edu, idx) => (
                                <div key={edu.id || idx} className="cv-row-item entry-timeline-row">
                                    <div className="entry-date-col">
                                        <EditableField
                                            value={edu.startDate}
                                            onChange={(val) => updateItem("education", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span> - </span>
                                        <EditableField
                                            value={edu.endDate}
                                            onChange={(val) => updateItem("education", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="entry-main-col">
                                        <div className="entry-title-inline">
                                            <strong>
                                                <EditableField
                                                    value={edu.school}
                                                    onChange={(val) => updateItem("education", idx, "school", val)}
                                                    placeholder="Tên trường Đại học"
                                                    isEditing={isEditing}
                                                />
                                            </strong>
                                            <span className="pipe-sep"> | </span>
                                            <span>Chuyên ngành: </span>
                                            <EditableField
                                                value={edu.field}
                                                onChange={(val) => updateItem("education", idx, "field", val)}
                                                placeholder="Chuyên ngành"
                                                isEditing={isEditing}
                                            />
                                        </div>
                                        {(edu.grade || isEditing) && (
                                            <div className="entry-sub-line">
                                                • Xếp loại:{" "}
                                                <EditableField
                                                    value={edu.grade}
                                                    onChange={(val) => updateItem("education", idx, "grade", val)}
                                                    placeholder="Xuất sắc (GPA 3.6/4.0)"
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        )}
                                        {(edu.honors || isEditing) && (
                                            <div className="entry-sub-line">
                                                •{" "}
                                                <EditableField
                                                    value={edu.honors}
                                                    onChange={(val) => updateItem("education", idx, "honors", val)}
                                                    placeholder="Thành tích học tập nổi bật..."
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        )}
                                        {(edu.courses || isEditing) && (
                                            <div className="entry-sub-line">
                                                • Môn học liên quan:{" "}
                                                <EditableField
                                                    value={edu.courses}
                                                    onChange={(val) => updateItem("education", idx, "courses", val)}
                                                    placeholder="Các môn học liên quan..."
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

            case "activities": {
                const actList = data.activities || [];
                if (!isEditing && actList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="activities" {...getSectionWrapperProps("activities")}>
                        <div className="entry-pastel-heading-bar" style={{ backgroundColor: pastelBg }}>
                            <h3 className="entry-bar-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("activities", "HOẠT ĐỘNG")}
                                    onChange={(val) => updateSectionTitle("activities", val)}
                                    placeholder="HOẠT ĐỘNG"
                                    isEditing={isEditing}
                                />
                            </h3>
                        </div>
                        <div className="entry-section-items">
                            {actList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="activities"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("activities")}
                                    onHideSection={() => hideSection("activities")}
                                />
                            )}
                            {actList.map((act, idx) => (
                                <div key={act.id || idx} className="cv-row-item entry-timeline-row">
                                    <div className="entry-date-col">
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
                                    </div>
                                    <div className="entry-main-col">
                                        <div className="entry-title-inline">
                                            <strong>
                                                <EditableField
                                                    value={act.organization}
                                                    onChange={(val) => updateItem("activities", idx, "organization", val)}
                                                    placeholder="Tên CLB / Tổ chức"
                                                    isEditing={isEditing}
                                                />
                                            </strong>
                                            <span className="pipe-sep"> | </span>
                                            <span style={{ fontWeight: 600, color }}>
                                                <EditableField
                                                    value={act.role}
                                                    onChange={(val) => updateItem("activities", idx, "role", val)}
                                                    placeholder="Vai trò"
                                                    isEditing={isEditing}
                                                />
                                            </span>
                                        </div>
                                        <div className="entry-sub-desc">
                                            <EditableField
                                                value={act.description}
                                                onChange={(val) => updateItem("activities", idx, "description", val)}
                                                placeholder="• Mô tả hoạt động..."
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

            case "experience": {
                const expList = data.experience || [];
                if (!isEditing && expList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="experience" {...getSectionWrapperProps("experience")}>
                        <div className="entry-pastel-heading-bar" style={{ backgroundColor: pastelBg }}>
                            <h3 className="entry-bar-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("experience", "KINH NGHIỆM LÀM VIỆC")}
                                    onChange={(val) => updateSectionTitle("experience", val)}
                                    placeholder="KINH NGHIỆM LÀM VIỆC"
                                    isEditing={isEditing}
                                />
                            </h3>
                        </div>
                        <div className="entry-section-items">
                            {expList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="experience"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("experience")}
                                    onHideSection={() => hideSection("experience")}
                                />
                            )}
                            {expList.map((exp, idx) => (
                                <div key={exp.id || idx} className="cv-row-item entry-timeline-row">
                                    <div className="entry-date-col">
                                        <EditableField
                                            value={exp.startDate}
                                            onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        <span> - </span>
                                        <EditableField
                                            value={exp.endDate}
                                            onChange={(val) => updateItem("experience", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="entry-main-col">
                                        <div className="entry-title-inline">
                                            <strong>
                                                <EditableField
                                                    value={exp.company}
                                                    onChange={(val) => updateItem("experience", idx, "company", val)}
                                                    placeholder="Tên công ty / Cửa hàng"
                                                    isEditing={isEditing}
                                                />
                                            </strong>
                                            <span className="pipe-sep"> | </span>
                                            <span style={{ fontWeight: 600, color }}>
                                                <EditableField
                                                    value={exp.role}
                                                    onChange={(val) => updateItem("experience", idx, "role", val)}
                                                    placeholder="Vị trí công việc"
                                                    isEditing={isEditing}
                                                />
                                            </span>
                                        </div>
                                        <div className="entry-sub-desc">
                                            <EditableField
                                                value={exp.description}
                                                onChange={(val) => updateItem("experience", idx, "description", val)}
                                                placeholder="• Mô tả công việc..."
                                                tagName="div"
                                                multiline
                                                isEditing={isEditing}
                                            />
                                        </div>
                                    </div>
                                    <RowHoverActions {...getRowActionProps("experience", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            case "skills": {
                const skList = data.skills || [];
                if (!isEditing && skList.length === 0) return null;
                return (
                    <SectionBlockWrapper key="skills" {...getSectionWrapperProps("skills")}>
                        <div className="entry-pastel-heading-bar" style={{ backgroundColor: pastelBg }}>
                            <h3 className="entry-bar-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("skills", "KỸ NĂNG")}
                                    onChange={(val) => updateSectionTitle("skills", val)}
                                    placeholder="KỸ NĂNG"
                                    isEditing={isEditing}
                                />
                            </h3>
                        </div>
                        <div className="entry-skills-two-col">
                            {skList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="skills"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("skills")}
                                    onHideSection={() => hideSection("skills")}
                                />
                            )}
                            {skList.map((sk, idx) => (
                                <div key={sk.id || idx} className="cv-row-item entry-skill-bullet-item">
                                    <span className="bullet-dot" style={{ color }}>•</span>
                                    <EditableField
                                        value={sk.name}
                                        onChange={(val) => updateItem("skills", idx, "name", val)}
                                        placeholder="Tên kỹ năng..."
                                        isEditing={isEditing}
                                    />
                                    <RowHoverActions {...getRowActionProps("skills", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                );
            }

            default:
                return null;
        }
    };

    const defaultOrder = ["summary", "education", "activities", "experience", "skills"];
    const orderedKeys = settings.sectionOrder || defaultOrder;

    return (
        <div className="template-entry-level-container">
            {/* Header Pastel Banner khớp Ảnh 2 giữa (Nguyễn Minh Trang) */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="THÔNG TIN CÁ NHÂN"
                isEditing={isEditing}
                onAddItem={addCustomPersonalField}
                onResetSection={resetPersonal}
                onClearSection={clearPersonal}
            >
                <div className="tpl-entry-banner" style={{ backgroundColor: `${color}12` }}>
                    <div className="entry-avatar-col">
                        <AvatarUploader
                            avatarUrl={personal.avatar}
                            onUpload={(url) => updatePersonal("avatar", url)}
                            onRemove={() => updatePersonal("avatar", "")}
                            onReset={resetPersonal}
                            themeColor={color}
                            isEditing={isEditing}
                            shape="circle"
                        />
                    </div>
                    <div className="entry-info-col">
                        <h1 className="candidate-name" style={{ color }}>
                            <EditableField
                                value={personal.fullName}
                                onChange={(val) => updatePersonal("fullName", val)}
                                placeholder="Họ và tên ứng viên"
                                isEditing={isEditing}
                            />
                        </h1>
                        <p className="candidate-role">
                            <EditableField
                                value={personal.title}
                                onChange={(val) => updatePersonal("title", val)}
                                placeholder="Vị trí ứng tuyển"
                                isEditing={isEditing}
                            />
                        </p>

                        <div className="entry-contact-grid">
                            {(personal.dob || isEditing) && (
                                <div className="contact-cell">
                                    <span className="c-icon" style={{ color }}>📅</span>
                                    <EditableField
                                        value={personal.dob}
                                        onChange={(val) => updatePersonal("dob", val)}
                                        placeholder="06/12/2003"
                                        isEditing={isEditing}
                                    />
                                </div>
                            )}
                            <div className="contact-cell">
                                <span className="c-icon" style={{ color }}>📞</span>
                                <EditableField
                                    value={personal.phone}
                                    onChange={(val) => updatePersonal("phone", val)}
                                    placeholder="(024) 6680 5588"
                                    isEditing={isEditing}
                                />
                            </div>
                            <div className="contact-cell">
                                <span className="c-icon" style={{ color }}>✉️</span>
                                <EditableField
                                    value={personal.email}
                                    onChange={(val) => updatePersonal("email", val)}
                                    placeholder="email@topcv.vn"
                                    isEditing={isEditing}
                                />
                            </div>
                            {(personal.gender || isEditing) && (
                                <div className="contact-cell">
                                    <span className="c-icon" style={{ color }}>👤</span>
                                    <EditableField
                                        value={personal.gender}
                                        onChange={(val) => updatePersonal("gender", val)}
                                        placeholder="Nữ / Nam"
                                        isEditing={isEditing}
                                    />
                                </div>
                            )}
                            <div className="contact-cell">
                                <span className="c-icon" style={{ color }}>📍</span>
                                <EditableField
                                    value={personal.address}
                                    onChange={(val) => updatePersonal("address", val)}
                                    placeholder="Thanh Xuân, Hà Nội"
                                    isEditing={isEditing}
                                />
                            </div>
                            {(personal.website || isEditing) && (
                                <div className="contact-cell">
                                    <span className="c-icon" style={{ color }}>🔗</span>
                                    <EditableField
                                        value={personal.website}
                                        onChange={(val) => updatePersonal("website", val)}
                                        placeholder="linkedin.com/in/profile"
                                        isEditing={isEditing}
                                    />
                                </div>
                            )}

                            {(personal.customFields || []).map((cf, cIdx) => (
                                <div key={cf.id || cIdx} className="contact-cell cv-row-item">
                                    <span className="c-icon" style={{ color }}>•</span>
                                    <EditableField
                                        value={cf.label}
                                        onChange={(val) => updateCustomPersonalField(cIdx, "label", val)}
                                        placeholder="Nhãn"
                                        isEditing={isEditing}
                                    />
                                    <span>: </span>
                                    <EditableField
                                        value={cf.value}
                                        onChange={(val) => updateCustomPersonalField(cIdx, "value", val)}
                                        placeholder="Giá trị"
                                        isEditing={isEditing}
                                    />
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

            {/* Body Sections */}
            <div className="tpl-entry-body">
                {orderedKeys.map((key) => renderSectionByKey(key))}

                <ExtraSectionsAndComposer
                    ctrl={ctrl}
                    excludeKeys={["summary", "education", "activities", "experience", "skills"]}
                    headingClassName="entry-bar-title-standalone"
                    headingStyle={{
                        backgroundColor: pastelBg,
                        color,
                        textAlign: "center",
                        padding: "6px 12px",
                        borderBottom: "none",
                        borderRadius: "4px",
                    }}
                />
            </div>
        </div>
    );
};

export default EntryLevelTemplate;
