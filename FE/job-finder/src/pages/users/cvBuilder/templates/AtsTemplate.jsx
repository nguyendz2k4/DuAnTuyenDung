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

const AtsTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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

    const expList = data.experience || [];
    const eduList = data.education || [];
    const skillList = data.skills || [];

    return (
        <div className="template-ats-container">
            {/* Header ATS */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="THÔNG TIN CÁ NHÂN"
                isEditing={isEditing}
                onResetSection={resetPersonal}
                onClearSection={clearPersonal}
            >
                <div className="tpl-ats-header">
                    <h1 className="ats-name" style={{ color: "#000000" }}>
                        <EditableField
                            value={personal.fullName}
                            onChange={(val) => updatePersonal("fullName", val)}
                            placeholder="HỌ VÀ TÊN ỨNG VIÊN"
                            isEditing={isEditing}
                        />
                    </h1>
                    <div className="ats-title-text" style={{ color }}>
                        <EditableField
                            value={personal.title}
                            onChange={(val) => updatePersonal("title", val)}
                            placeholder="Chức Danh Nghề Nghiệp"
                            isEditing={isEditing}
                        />
                    </div>
                    <div className="ats-contacts">
                        <EditableField
                            value={personal.phone}
                            onChange={(val) => updatePersonal("phone", val)}
                            placeholder="Số điện thoại"
                            isEditing={isEditing}
                        />
                        {" | "}
                        <EditableField
                            value={personal.email}
                            onChange={(val) => updatePersonal("email", val)}
                            placeholder="email@example.com"
                            isEditing={isEditing}
                        />
                        {" | "}
                        <EditableField
                            value={personal.address}
                            onChange={(val) => updatePersonal("address", val)}
                            placeholder="Địa chỉ"
                            isEditing={isEditing}
                        />
                        {(personal.website || isEditing) && (
                            <>
                                {" | "}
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

            <hr className="ats-rule" style={{ borderColor: color }} />

            {/* Professional Summary */}
            {visible.summary !== false && (
                <>
                    <SectionBlockWrapper {...getSectionWrapperProps("summary", false)} className="ats-section">
                        <h3 className="ats-heading" style={{ color }}>
                            <EditableField
                                value={getSectionTitle("summary", "TÓM TẮT CHUYÊN MÔN")}
                                onChange={(val) => updateSectionTitle("summary", val)}
                                placeholder="TÓM TẮT CHUYÊN MÔN"
                                isEditing={isEditing}
                            />
                        </h3>
                        <div className="ats-body">
                            <EditableField
                                value={data.summary}
                                onChange={updateSummary}
                                placeholder="Tóm tắt chuyên môn theo chuẩn ATS..."
                                tagName="div"
                                multiline
                                isEditing={isEditing}
                            />
                        </div>
                    </SectionBlockWrapper>
                    <hr className="ats-rule-sub" />
                </>
            )}

            {/* Work Experience */}
            {visible.experience !== false && (
                <>
                    <SectionBlockWrapper {...getSectionWrapperProps("experience")} className="ats-section">
                        <h3 className="ats-heading" style={{ color }}>
                            <EditableField
                                value={getSectionTitle("experience", "KINH NGHIỆM LÀM VIỆC")}
                                onChange={(val) => updateSectionTitle("experience", val)}
                                placeholder="KINH NGHIỆM LÀM VIỆC"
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
                            <div key={exp.id || idx} className="cv-row-item ats-entry">
                                <div className="ats-entry-header">
                                    <div>
                                        <strong>
                                            <EditableField
                                                value={exp.company}
                                                onChange={(val) => updateItem("experience", idx, "company", val)}
                                                placeholder="Tên công ty"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        {" — "}
                                        <span>
                                            <EditableField
                                                value={exp.role}
                                                onChange={(val) => updateItem("experience", idx, "role", val)}
                                                placeholder="Vị trí công việc"
                                                isEditing={isEditing}
                                            />
                                        </span>
                                    </div>
                                    <span className="ats-date">
                                        <EditableField
                                            value={exp.startDate}
                                            onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                            placeholder="Bắt đầu"
                                            isEditing={isEditing}
                                        />
                                        {" - "}
                                        <EditableField
                                            value={exp.endDate}
                                            onChange={(val) => updateItem("experience", idx, "endDate", val)}
                                            placeholder="Kết thúc"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <div className="ats-desc" style={{ whiteSpace: "pre-line" }}>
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
                                    <div className="ats-desc">
                                        <strong>Thành tựu: </strong>
                                        <EditableField
                                            value={exp.achievements}
                                            onChange={(val) => updateItem("experience", idx, "achievements", val)}
                                            placeholder="Thành tựu đạt được..."
                                            isEditing={isEditing}
                                        />
                                    </div>
                                )}
                                <RowHoverActions {...getRowActionProps("experience", idx)} />
                            </div>
                        ))}
                    </SectionBlockWrapper>
                    <hr className="ats-rule-sub" />
                </>
            )}

            {/* Education */}
            {visible.education !== false && (
                <>
                    <SectionBlockWrapper {...getSectionWrapperProps("education")} className="ats-section">
                        <h3 className="ats-heading" style={{ color }}>
                            <EditableField
                                value={getSectionTitle("education", "HỌC VẤN")}
                                onChange={(val) => updateSectionTitle("education", val)}
                                placeholder="HỌC VẤN"
                                isEditing={isEditing}
                            />
                        </h3>
                        {eduList.map((edu, idx) => (
                            <div key={edu.id || idx} className="cv-row-item ats-entry">
                                <div className="ats-entry-header">
                                    <strong>
                                        <EditableField
                                            value={edu.school}
                                            onChange={(val) => updateItem("education", idx, "school", val)}
                                            placeholder="Tên trường"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    <span className="ats-date">
                                        <EditableField
                                            value={edu.startDate}
                                            onChange={(val) => updateItem("education", idx, "startDate", val)}
                                            placeholder="2018"
                                            isEditing={isEditing}
                                        />
                                        {" - "}
                                        <EditableField
                                            value={edu.endDate}
                                            onChange={(val) => updateItem("education", idx, "endDate", val)}
                                            placeholder="2022"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                </div>
                                <div className="ats-desc">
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
                                    {(edu.grade || isEditing) && (
                                        <span>
                                            {" ("}
                                            <EditableField
                                                value={edu.grade}
                                                onChange={(val) => updateItem("education", idx, "grade", val)}
                                                placeholder="GPA"
                                                isEditing={isEditing}
                                            />
                                            {")"}
                                        </span>
                                    )}
                                </div>
                                <EducationDescription
                                    value={edu.description}
                                    onChange={(val) => updateItem("education", idx, "description", val)}
                                    isEditing={isEditing}
                                />
                                <RowHoverActions {...getRowActionProps("education", idx)} />
                            </div>
                        ))}
                    </SectionBlockWrapper>
                    <hr className="ats-rule-sub" />
                </>
            )}

            {/* Skills */}
            {visible.skills !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("skills")} className="ats-section">
                    <h3 className="ats-heading" style={{ color }}>
                        <EditableField
                            value={getSectionTitle("skills", "KỸ NĂNG CHUYÊN MÔN")}
                            onChange={(val) => updateSectionTitle("skills", val)}
                            placeholder="KỸ NĂNG CHUYÊN MÔN"
                            isEditing={isEditing}
                        />
                    </h3>
                    <div className="ats-skills-list">
                        {skillList.map((sk, idx) => (
                            <span key={sk.id || idx} className="cv-row-item ats-skill-item">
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
                excludeKeys={["summary", "experience", "education", "skills"]}
                headingClassName="ats-heading"
                headingStyle={{ color }}
            />
        </div>
    );
};

export default AtsTemplate;
