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

const ModernTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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
    const projList = data.projects || [];
    const eduList = data.education || [];
    const skillList = data.skills || [];

    return (
        <div className="template-modern-container">
            {/* Top Accent Bar Header */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="THÔNG TIN CÁ NHÂN"
                isEditing={isEditing}
                onResetSection={resetPersonal}
                onClearSection={clearPersonal}
            >
                <div
                    className="tpl-modern-banner"
                    style={{ background: `linear-gradient(135deg, ${color} 0%, #1e1b4b 100%)` }}
                >
                    <div className="banner-avatar-wrap">
                        <AvatarUploader
                            avatarUrl={personal.avatar}
                            onUpload={(url) => updatePersonal("avatar", url)}
                            onRemove={() => updatePersonal("avatar", "")}
                            onReset={resetPersonal}
                            themeColor="#ffffff"
                            isEditing={isEditing}
                        />
                    </div>
                    <div className="banner-info">
                        <h1 className="modern-name">
                            <EditableField
                                value={personal.fullName}
                                onChange={(val) => updatePersonal("fullName", val)}
                                placeholder="HỌ VÀ TÊN ỨNG VIÊN"
                                isEditing={isEditing}
                            />
                        </h1>
                        <p className="modern-role">
                            <EditableField
                                value={personal.title}
                                onChange={(val) => updatePersonal("title", val)}
                                placeholder="Vị trí ứng tuyển"
                                isEditing={isEditing}
                            />
                        </p>
                        <div className="modern-contacts">
                            <span>
                                ✉️{" "}
                                <EditableField
                                    value={personal.email}
                                    onChange={(val) => updatePersonal("email", val)}
                                    placeholder="email@example.com"
                                    isEditing={isEditing}
                                />
                            </span>
                            <span>
                                📱{" "}
                                <EditableField
                                    value={personal.phone}
                                    onChange={(val) => updatePersonal("phone", val)}
                                    placeholder="0123 456 789"
                                    isEditing={isEditing}
                                />
                            </span>
                            <span>
                                📍{" "}
                                <EditableField
                                    value={personal.address}
                                    onChange={(val) => updatePersonal("address", val)}
                                    placeholder="Địa chỉ"
                                    isEditing={isEditing}
                                />
                            </span>
                        </div>
                    </div>
                </div>
            </SectionBlockWrapper>

            <div className="tpl-modern-body">
                {/* Main Content (Trái 65%) */}
                <div className="modern-main-content">
                    {visible.summary !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("summary", false)} className="modern-block">
                            <h3 className="modern-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("summary", "TÓM TẮT BẢN THÂN")}
                                    onChange={(val) => updateSectionTitle("summary", val)}
                                    placeholder="TÓM TẮT BẢN THÂN"
                                    isEditing={isEditing}
                                />
                            </h3>
                            <div className="modern-text">
                                <EditableField
                                    value={data.summary}
                                    onChange={updateSummary}
                                    placeholder="Tóm tắt bản thân..."
                                    tagName="div"
                                    multiline
                                    isEditing={isEditing}
                                />
                            </div>
                        </SectionBlockWrapper>
                    )}

                    {visible.experience !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("experience")} className="modern-block">
                            <h3 className="modern-title" style={{ color }}>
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
                                <div key={exp.id || idx} className="cv-row-item modern-exp-card">
                                    <div className="card-top">
                                        <strong>
                                            <EditableField
                                                value={exp.role}
                                                onChange={(val) => updateItem("experience", idx, "role", val)}
                                                placeholder="Vị trí công việc"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        <span className="card-period" style={{ color }}>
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
                                        </span>
                                    </div>
                                    <div className="card-company">
                                        <EditableField
                                            value={exp.company}
                                            onChange={(val) => updateItem("experience", idx, "company", val)}
                                            placeholder="Tên công ty"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="card-desc">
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
                                        <div className="card-achieve">
                                            🏆{" "}
                                            <EditableField
                                                value={exp.achievements}
                                                onChange={(val) => updateItem("experience", idx, "achievements", val)}
                                                placeholder="Thành tích nổi bật..."
                                                isEditing={isEditing}
                                            />
                                        </div>
                                    )}
                                    <RowHoverActions {...getRowActionProps("experience", idx)} />
                                </div>
                            ))}
                        </SectionBlockWrapper>
                    )}

                    {visible.projects !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("projects")} className="modern-block">
                            <h3 className="modern-title" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("projects", "DỰ ÁN TIÊU BIỂU")}
                                    onChange={(val) => updateSectionTitle("projects", val)}
                                    placeholder="DỰ ÁN TIÊU BIỂU"
                                    isEditing={isEditing}
                                />
                            </h3>
                            {projList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="projects"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("projects")}
                                    onHideSection={() => hideSection("projects")}
                                />
                            )}
                            {projList.map((proj, idx) => (
                                <div key={proj.id || idx} className="cv-row-item modern-proj-card">
                                    <strong>
                                        <EditableField
                                            value={proj.name}
                                            onChange={(val) => updateItem("projects", idx, "name", val)}
                                            placeholder="Tên dự án"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    {" - "}
                                    <span>
                                        <EditableField
                                            value={proj.role}
                                            onChange={(val) => updateItem("projects", idx, "role", val)}
                                            placeholder="Vai trò"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                    <div className="proj-desc">
                                        <EditableField
                                            value={proj.description}
                                            onChange={(val) => updateItem("projects", idx, "description", val)}
                                            placeholder="Mô tả dự án..."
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

                    <ExtraSectionsAndComposer
                        ctrl={ctrl}
                        excludeKeys={["summary", "experience", "projects", "education", "skills"]}
                        headingClassName="modern-title"
                        headingStyle={{ color, borderBottom: "none" }}
                    />
                </div>

                {/* Sidebar (Phải 35%) */}
                <div className="modern-sidebar">
                    {visible.education !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("education")} className="sidebar-box">
                            <h4 className="sidebar-heading" style={{ borderLeftColor: color }}>
                                <EditableField
                                    value={getSectionTitle("education", "HỌC VẤN")}
                                    onChange={(val) => updateSectionTitle("education", val)}
                                    placeholder="HỌC VẤN"
                                    isEditing={isEditing}
                                />
                            </h4>
                            {eduList.map((edu, idx) => (
                                <div key={edu.id || idx} className="cv-row-item modern-edu-item">
                                    <strong>
                                        <EditableField
                                            value={edu.school}
                                            onChange={(val) => updateItem("education", idx, "school", val)}
                                            placeholder="Tên trường"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    <div>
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
                                    </div>
                                    <small>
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
                                    </small>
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

                    {visible.skills !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("skills")} className="sidebar-box">
                            <h4 className="sidebar-heading" style={{ borderLeftColor: color }}>
                                <EditableField
                                    value={getSectionTitle("skills", "KỸ NĂNG NỔI BẬT")}
                                    onChange={(val) => updateSectionTitle("skills", val)}
                                    placeholder="KỸ NĂNG NỔI BẬT"
                                    isEditing={isEditing}
                                />
                            </h4>
                            <div className="modern-skill-chips">
                                {skillList.map((sk, idx) => (
                                    <span
                                        key={sk.id || idx}
                                        className="cv-row-item chip"
                                        style={{ backgroundColor: `${color}15`, color }}
                                    >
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
                </div>
            </div>
        </div>
    );
};

export default ModernTemplate;
