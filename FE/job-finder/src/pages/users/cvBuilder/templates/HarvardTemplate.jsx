import React from "react";
import {
    EditableField,
    EducationDescription,
    RowHoverActions,
    SectionBlockWrapper,
    EmptySectionPrompt,
    ExtraSectionsAndComposer,
    useCvTemplateController,
} from "./TemplateHelpers";

const HarvardTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
    const ctrl = useCvTemplateController(cvData, onChangeData, isPreviewMode);
    const {
        data,
        personal,
        color,
        isEditing,
        visible,
        getSectionTitle,
        updateSectionTitle,
        updatePersonal,
        resetPersonal,
        clearPersonal,
        updateSummary,
        updateItem,
        addItem,
        hideSection,
        getSectionWrapperProps,
        getRowActionProps,
    } = ctrl;

    const eduList = data.education || [];
    const expList = data.experience || [];
    const projList = data.projects || [];
    const skillList = data.skills || [];

    return (
        <div className="template-harvard-container">
            {/* Header Centered Academic */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="THÔNG TIN LIÊN HỆ"
                isEditing={isEditing}
                onResetSection={resetPersonal}
                onClearSection={clearPersonal}
            >
                <div className="tpl-harvard-header">
                    <h1 className="harvard-name" style={{ color }}>
                        <EditableField
                            value={personal.fullName}
                            onChange={(val) => updatePersonal("fullName", val)}
                            placeholder="HỌ VÀ TÊN"
                            isEditing={isEditing}
                        />
                    </h1>
                    <div className="harvard-contact-line">
                        <EditableField
                            value={personal.address}
                            onChange={(val) => updatePersonal("address", val)}
                            placeholder="Hà Nội, Việt Nam"
                            isEditing={isEditing}
                        />
                        <span>•</span>
                        <EditableField
                            value={personal.phone}
                            onChange={(val) => updatePersonal("phone", val)}
                            placeholder="Số điện thoại"
                            isEditing={isEditing}
                        />
                        <span>•</span>
                        <EditableField
                            value={personal.email}
                            onChange={(val) => updatePersonal("email", val)}
                            placeholder="email@example.com"
                            isEditing={isEditing}
                        />
                        {(personal.website || isEditing) && (
                            <>
                                <span>•</span>
                                <EditableField
                                    value={personal.website}
                                    onChange={(val) => updatePersonal("website", val)}
                                    placeholder="linkedin.com/in/profile"
                                    isEditing={isEditing}
                                />
                            </>
                        )}
                    </div>
                </div>
            </SectionBlockWrapper>

            {/* Summary */}
            {visible.summary !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("summary", false)} className="harvard-section">
                    <h3 className="harvard-sec-title" style={{ borderBottomColor: color }}>
                        <EditableField
                            value={getSectionTitle("summary", "TÓM TẮT CHUYÊN MÔN")}
                            onChange={(val) => updateSectionTitle("summary", val)}
                            placeholder="TÓM TẮT CHUYÊN MÔN"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="harvard-text">
                        <EditableField
                            value={data.summary}
                            onChange={updateSummary}
                            placeholder="Tóm tắt chuyên môn..."
                            tagName="div"
                            multiline
                            isEditing={isEditing}
                        />
                    </div>
                </SectionBlockWrapper>
            )}

            {/* Education */}
            {visible.education !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("education")} className="harvard-section">
                    <h3 className="harvard-sec-title" style={{ borderBottomColor: color }}>
                        <EditableField
                            value={getSectionTitle("education", "HỌC VẤN (EDUCATION)")}
                            onChange={(val) => updateSectionTitle("education", val)}
                            placeholder="HỌC VẤN (EDUCATION)"
                            isEditing={isEditing}
                        />
                    </h3>
                    {eduList.length === 0 && (
                        <EmptySectionPrompt
                            sectionKey="education"
                            isEditing={isEditing}
                            onAddFirstItem={() => addItem("education")}
                            onHideSection={() => hideSection("education")}
                        />
                    )}
                    {eduList.map((edu, idx) => (
                        <div key={edu.id || idx} className="cv-row-item harvard-entry">
                            <div className="entry-row-header">
                                <strong className="school-name">
                                    <EditableField
                                        value={edu.school}
                                        onChange={(val) => updateItem("education", idx, "school", val)}
                                        placeholder="Tên trường Đại học"
                                        isEditing={isEditing}
                                    />
                                </strong>
                                <span className="entry-date">
                                    <EditableField
                                        value={edu.startDate}
                                        onChange={(val) => updateItem("education", idx, "startDate", val)}
                                        placeholder="2018"
                                        isEditing={isEditing}
                                    />
                                    {" – "}
                                    <EditableField
                                        value={edu.endDate}
                                        onChange={(val) => updateItem("education", idx, "endDate", val)}
                                        placeholder="2022"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>
                            <div className="degree-row">
                                <em>
                                    <EditableField
                                        value={edu.degree}
                                        onChange={(val) => updateItem("education", idx, "degree", val)}
                                        placeholder="Cử nhân"
                                        isEditing={isEditing}
                                    />
                                    {" - "}
                                    <EditableField
                                        value={edu.field}
                                        onChange={(val) => updateItem("education", idx, "field", val)}
                                        placeholder="Chuyên ngành"
                                        isEditing={isEditing}
                                    />
                                </em>
                                {(edu.grade || isEditing) && (
                                    <span>
                                        {" — Xếp loại: "}
                                        <EditableField
                                            value={edu.grade}
                                            onChange={(val) => updateItem("education", idx, "grade", val)}
                                            placeholder="Giỏi"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                )}
                            </div>
                            {(edu.honors || isEditing) && (
                                <div className="exp-bullet-text">
                                    •{" "}
                                    <EditableField
                                        value={edu.honors}
                                        onChange={(val) => updateItem("education", idx, "honors", val)}
                                        placeholder="Thành tích học tập..."
                                        isEditing={isEditing}
                                    />
                                </div>
                            )}
                            <EducationDescription
                                value={edu.description}
                                onChange={(val) => updateItem("education", idx, "description", val)}
                                isEditing={isEditing}
                            />
                            <RowHoverActions {...getRowActionProps("education", idx)} />
                        </div>
                    ))}
                </SectionBlockWrapper>
            )}

            {/* Work Experience */}
            {visible.experience !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("experience")} className="harvard-section">
                    <h3 className="harvard-sec-title" style={{ borderBottomColor: color }}>
                        <EditableField
                            value={getSectionTitle("experience", "KINH NGHIỆM LÀM VIỆC (EXPERIENCE)")}
                            onChange={(val) => updateSectionTitle("experience", val)}
                            placeholder="KINH NGHIỆM LÀM VIỆC (EXPERIENCE)"
                            isEditing={isEditing}
                        />
                    </h3>
                    {expList.length === 0 && (
                        <EmptySectionPrompt
                            sectionKey="experience"
                            isEditing={isEditing}
                            onAddFirstItem={() => addItem("experience")}
                            onHideSection={() => hideSection("experience")}
                        />
                    )}
                    {expList.map((exp, idx) => (
                        <div key={exp.id || idx} className="cv-row-item harvard-entry">
                            <div className="entry-row-header">
                                <strong className="company-name">
                                    <EditableField
                                        value={exp.company}
                                        onChange={(val) => updateItem("experience", idx, "company", val)}
                                        placeholder="Tên công ty"
                                        isEditing={isEditing}
                                    />
                                </strong>
                                <span className="entry-date">
                                    <EditableField
                                        value={exp.startDate}
                                        onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                        placeholder="2022"
                                        isEditing={isEditing}
                                    />
                                    {" – "}
                                    <EditableField
                                        value={exp.endDate}
                                        onChange={(val) => updateItem("experience", idx, "endDate", val)}
                                        placeholder="Nay"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>
                            <div className="role-row">
                                <em>
                                    <EditableField
                                        value={exp.role}
                                        onChange={(val) => updateItem("experience", idx, "role", val)}
                                        placeholder="Vị trí đảm nhiệm"
                                        isEditing={isEditing}
                                    />
                                </em>
                            </div>
                            <div className="exp-bullet-text" style={{ whiteSpace: "pre-line" }}>
                                <EditableField
                                    value={exp.description}
                                    onChange={(val) => updateItem("experience", idx, "description", val)}
                                    placeholder="• Mô tả công việc..."
                                    tagName="div"
                                    multiline
                                    isEditing={isEditing}
                                />
                            </div>
                            {(exp.achievements || isEditing) && (
                                <div className="exp-bullet-text" style={{ fontStyle: "italic", marginTop: "2px" }}>
                                    <strong>Thành tựu: </strong>
                                    <EditableField
                                        value={exp.achievements}
                                        onChange={(val) => updateItem("experience", idx, "achievements", val)}
                                        placeholder="Thành tựu..."
                                        isEditing={isEditing}
                                    />
                                </div>
                            )}
                            <RowHoverActions {...getRowActionProps("experience", idx)} />
                        </div>
                    ))}
                </SectionBlockWrapper>
            )}

            {/* Projects */}
            {visible.projects !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("projects")} className="harvard-section">
                    <h3 className="harvard-sec-title" style={{ borderBottomColor: color }}>
                        <EditableField
                            value={getSectionTitle("projects", "DỰ ÁN TIÊU BIỂU (PROJECTS)")}
                            onChange={(val) => updateSectionTitle("projects", val)}
                            placeholder="DỰ ÁN TIÊU BIỂU (PROJECTS)"
                            isEditing={isEditing}
                        />
                    </h3>
                    {projList.map((proj, idx) => (
                        <div key={proj.id || idx} className="cv-row-item harvard-entry">
                            <div className="entry-row-header">
                                <strong className="company-name">
                                    <EditableField
                                        value={proj.name}
                                        onChange={(val) => updateItem("projects", idx, "name", val)}
                                        placeholder="Tên dự án"
                                        isEditing={isEditing}
                                    />
                                </strong>
                                <span className="entry-date">
                                    <EditableField
                                        value={proj.startDate}
                                        onChange={(val) => updateItem("projects", idx, "startDate", val)}
                                        placeholder="2023"
                                        isEditing={isEditing}
                                    />
                                    {" – "}
                                    <EditableField
                                        value={proj.endDate}
                                        onChange={(val) => updateItem("projects", idx, "endDate", val)}
                                        placeholder="2024"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>
                            <div className="role-row">
                                <em>
                                    <EditableField
                                        value={proj.role}
                                        onChange={(val) => updateItem("projects", idx, "role", val)}
                                        placeholder="Vai trò"
                                        isEditing={isEditing}
                                    />
                                </em>
                            </div>
                            <div className="exp-bullet-text">
                                <EditableField
                                    value={proj.description}
                                    onChange={(val) => updateItem("projects", idx, "description", val)}
                                    placeholder="• Mô tả dự án..."
                                    tagName="div"
                                    multiline
                                    isEditing={isEditing}
                                />
                            </div>
                            <RowHoverActions {...getRowActionProps("projects", idx)} />
                        </div>
                    ))}
                </SectionBlockWrapper>
            )}

            {/* Skills */}
            {visible.skills !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("skills")} className="harvard-section">
                    <h3 className="harvard-sec-title" style={{ borderBottomColor: color }}>
                        <EditableField
                            value={getSectionTitle("skills", "KỸ NĂNG CHUYÊN MÔN (SKILLS)")}
                            onChange={(val) => updateSectionTitle("skills", val)}
                            placeholder="KỸ NĂNG CHUYÊN MÔN (SKILLS)"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="harvard-skills-grid">
                        {skillList.map((sk, idx) => (
                            <span key={sk.id || idx} className="cv-row-item harvard-skill-tag">
                                •{" "}
                                <EditableField
                                    value={sk.name}
                                    onChange={(val) => updateItem("skills", idx, "name", val)}
                                    placeholder="Kỹ năng..."
                                    isEditing={isEditing}
                                />
                                <RowHoverActions {...getRowActionProps("skills", idx)} />
                            </span>
                        ))}
                    </div>
                </SectionBlockWrapper>
            )}

            <ExtraSectionsAndComposer
                ctrl={ctrl}
                excludeKeys={["summary", "education", "experience", "projects", "skills"]}
                headingClassName="harvard-sec-title"
                headingStyle={{ borderBottomColor: color, color: "#0f172a" }}
            />
        </div>
    );
};

export default HarvardTemplate;
