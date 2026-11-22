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

const ElegantTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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

    const DoubleRuleHeading = ({ sectionKey, defaultText }) => (
        <div className="elegant-double-heading">
            <h4 className="elegant-sec-title">
                <EditableField
                    value={getSectionTitle(sectionKey, defaultText)}
                    onChange={(val) => updateSectionTitle(sectionKey, val)}
                    placeholder={defaultText}
                    isEditing={isEditing}
                />
            </h4>
            <div className="double-lines">
                <span className="line-thick" style={{ backgroundColor: color }} />
                <span className="line-thin" style={{ backgroundColor: `${color}60` }} />
            </div>
        </div>
    );

    const eduList = data.education || [];
    const certList = data.certifications || [];
    const expList = data.experience || [];
    const skillList = data.skills || [];

    return (
        <div className="template-elegant-container">
            {/* Top Hero: Ảnh lớn bên trái + Tên, Chức danh & Giới thiệu bên phải (Khớp Ảnh 2 phải) */}
            <SectionBlockWrapper
                sectionKey="summary"
                title="GIỚI THIỆU & MỤC TIÊU"
                isEditing={isEditing}
                onResetSection={() => {
                    resetPersonal();
                    ctrl.resetSection("summary");
                }}
                onClearSection={() => ctrl.clearSection("summary")}
            >
                <div className="tpl-elegant-top-hero">
                    <div className="hero-photo-col">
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
                    <div className="hero-bio-col">
                        <h1 className="elegant-candidate-name" style={{ color }}>
                            <EditableField
                                value={personal.fullName}
                                onChange={(val) => updatePersonal("fullName", val)}
                                placeholder="Nguyễn Quỳnh Như"
                                isEditing={isEditing}
                            />
                        </h1>
                        <div className="elegant-role-wrap">
                            <span className="elegant-role-text">
                                <EditableField
                                    value={personal.title}
                                    onChange={(val) => updatePersonal("title", val)}
                                    placeholder="Quản lý nhà hàng"
                                    isEditing={isEditing}
                                />
                            </span>
                            <div className="role-double-rule">
                                <span className="line-1" style={{ backgroundColor: color }} />
                                <span className="line-2" style={{ backgroundColor: `${color}55` }} />
                            </div>
                        </div>

                        {visible.summary !== false && (
                            <div className="elegant-hero-summary">
                                <EditableField
                                    value={data.summary}
                                    onChange={updateSummary}
                                    placeholder="Tóm tắt kinh nghiệm, kỹ năng quản lý và định hướng nghề nghiệp..."
                                    tagName="div"
                                    multiline
                                    isEditing={isEditing}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </SectionBlockWrapper>

            {/* Hàng Giữa: 3 Cột Ngang (THÔNG TIN CÁ NHÂN | HỌC VẤN | CHỨNG CHỈ) khớp Ảnh 2 phải */}
            <div className="tpl-elegant-three-cols">
                {/* Cột 1: Thông tin cá nhân */}
                <SectionBlockWrapper
                    sectionKey="personal"
                    title="THÔNG TIN CÁ NHÂN"
                    isEditing={isEditing}
                    onAddItem={addCustomPersonalField}
                    onResetSection={resetPersonal}
                    onClearSection={clearPersonal}
                    className="elegant-col-box"
                >
                    <DoubleRuleHeading sectionKey="personal" defaultText="THÔNG TIN CÁ NHÂN" />
                    <div className="elegant-contact-list">
                        {(personal.dob || isEditing) && (
                            <div className="e-contact-row">
                                <span className="e-icon-badge" style={{ backgroundColor: color }}>📅</span>
                                <EditableField
                                    value={personal.dob}
                                    onChange={(val) => updatePersonal("dob", val)}
                                    placeholder="15/05/1995"
                                    isEditing={isEditing}
                                />
                            </div>
                        )}
                        <div className="e-contact-row">
                            <span className="e-icon-badge" style={{ backgroundColor: color }}>✉️</span>
                            <EditableField
                                value={personal.email}
                                onChange={(val) => updatePersonal("email", val)}
                                placeholder="hotro@topcv.vn"
                                isEditing={isEditing}
                            />
                        </div>
                        <div className="e-contact-row">
                            <span className="e-icon-badge" style={{ backgroundColor: color }}>📞</span>
                            <EditableField
                                value={personal.phone}
                                onChange={(val) => updatePersonal("phone", val)}
                                placeholder="(024) 6680 5588"
                                isEditing={isEditing}
                            />
                        </div>
                        <div className="e-contact-row">
                            <span className="e-icon-badge" style={{ backgroundColor: color }}>📍</span>
                            <EditableField
                                value={personal.address}
                                onChange={(val) => updatePersonal("address", val)}
                                placeholder="Cầu Giấy, Hà Nội"
                                isEditing={isEditing}
                            />
                        </div>
                        {(personal.customFields || []).map((cf, cIdx) => (
                            <div key={cf.id || cIdx} className="e-contact-row cv-row-item">
                                <span className="e-icon-badge" style={{ backgroundColor: color }}>•</span>
                                <EditableField
                                    value={cf.value}
                                    onChange={(val) => updateCustomPersonalField(cIdx, "value", val)}
                                    placeholder="Thông tin thêm..."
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
                </SectionBlockWrapper>

                {/* Cột 2: Học vấn */}
                {visible.education !== false && (
                    <SectionBlockWrapper
                        {...getSectionWrapperProps("education")}
                        className="elegant-col-box"
                    >
                        <DoubleRuleHeading sectionKey="education" defaultText="HỌC VẤN" />
                        {eduList.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="education"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("education")}
                                onHideSection={() => hideSection("education")}
                            />
                        )}
                        {eduList.map((edu, idx) => (
                            <div key={edu.id || idx} className="cv-row-item elegant-mini-block">
                                <strong className="e-school-name">
                                    <EditableField
                                        value={edu.school}
                                        onChange={(val) => updateItem("education", idx, "school", val)}
                                        placeholder="Tên trường Đại học"
                                        isEditing={isEditing}
                                    />
                                </strong>
                                <div className="e-major">
                                    <EditableField
                                        value={edu.field}
                                        onChange={(val) => updateItem("education", idx, "field", val)}
                                        placeholder="Ngành học"
                                        isEditing={isEditing}
                                    />
                                </div>
                                <div className="e-period">
                                    <EditableField
                                        value={edu.startDate}
                                        onChange={(val) => updateItem("education", idx, "startDate", val)}
                                        placeholder="2013"
                                        isEditing={isEditing}
                                    />
                                    <span> - </span>
                                    <EditableField
                                        value={edu.endDate}
                                        onChange={(val) => updateItem("education", idx, "endDate", val)}
                                        placeholder="2017"
                                        isEditing={isEditing}
                                    />
                                </div>
                                {(edu.grade || isEditing) && (
                                    <div className="e-bullet">
                                        • Xếp loại:{" "}
                                        <EditableField
                                            value={edu.grade}
                                            onChange={(val) => updateItem("education", idx, "grade", val)}
                                            placeholder="Giỏi"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                )}
                                {(edu.honors || isEditing) && (
                                    <div className="e-bullet">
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

                {/* Cột 3: Chứng chỉ (hoặc Kỹ năng nếu ẩn Chứng chỉ) */}
                {visible.certifications !== false ? (
                    <SectionBlockWrapper
                        {...getSectionWrapperProps("certifications")}
                        className="elegant-col-box"
                    >
                        <DoubleRuleHeading sectionKey="certifications" defaultText="CHỨNG CHỈ" />
                        {certList.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="certifications"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("certifications")}
                                onHideSection={() => hideSection("certifications")}
                            />
                        )}
                        {certList.map((cert, idx) => (
                            <div key={cert.id || idx} className="cv-row-item elegant-mini-block">
                                <strong className="e-cert-year">
                                    <EditableField
                                        value={cert.date}
                                        onChange={(val) => updateItem("certifications", idx, "date", val)}
                                        placeholder="2022"
                                        isEditing={isEditing}
                                    />
                                </strong>
                                <div className="e-cert-name">
                                    <EditableField
                                        value={cert.name}
                                        onChange={(val) => updateItem("certifications", idx, "name", val)}
                                        placeholder="Tên chứng chỉ"
                                        isEditing={isEditing}
                                    />
                                </div>
                                <RowHoverActions {...getRowActionProps("certifications", idx)} />
                            </div>
                        ))}
                    </SectionBlockWrapper>
                ) : (
                    visible.skills !== false && (
                        <SectionBlockWrapper
                            {...getSectionWrapperProps("skills")}
                            className="elegant-col-box"
                        >
                            <DoubleRuleHeading sectionKey="skills" defaultText="KỸ NĂNG" />
                            {skillList.map((sk, idx) => (
                                <div key={sk.id || idx} className="cv-row-item e-bullet">
                                    •{" "}
                                    <EditableField
                                        value={sk.name}
                                        onChange={(val) => updateItem("skills", idx, "name", val)}
                                        placeholder="Kỹ năng..."
                                        isEditing={isEditing}
                                    />
                                    <RowHoverActions {...getRowActionProps("skills", idx)} />
                                </div>
                            ))}
                        </SectionBlockWrapper>
                    )
                )}
            </div>

            {/* Phần Dưới: KINH NGHIỆM LÀM VIỆC với Trục Thời Gian Chấm Tròn (Khớp Ảnh 2 phải) */}
            {visible.experience !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("experience")}>
                    <DoubleRuleHeading sectionKey="experience" defaultText="KINH NGHIỆM LÀM VIỆC" />
                    <div className="elegant-timeline-list">
                        {expList.length === 0 && (
                            <EmptySectionPrompt
                                sectionKey="experience"
                                isEditing={isEditing}
                                onAddFirstItem={() => addItem("experience")}
                                onHideSection={() => hideSection("experience")}
                            />
                        )}
                        {expList.map((exp, idx) => (
                            <div key={exp.id || idx} className="cv-row-item elegant-timeline-item">
                                <div className="e-tl-left">
                                    <span className="e-tl-dot" style={{ backgroundColor: color }} />
                                    <div className="e-tl-date">
                                        <EditableField
                                            value={exp.startDate}
                                            onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                            placeholder="01/2022"
                                            isEditing={isEditing}
                                        />
                                        <span> - </span>
                                        <EditableField
                                            value={exp.endDate}
                                            onChange={(val) => updateItem("experience", idx, "endDate", val)}
                                            placeholder="Hiện tại"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="e-tl-company">
                                        <EditableField
                                            value={exp.company}
                                            onChange={(val) => updateItem("experience", idx, "company", val)}
                                            placeholder="Tên công ty / Nhà hàng"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                </div>

                                <div className="e-tl-right">
                                    <h4 className="e-tl-role">
                                        <EditableField
                                            value={exp.role}
                                            onChange={(val) => updateItem("experience", idx, "role", val)}
                                            placeholder="Vị trí công việc"
                                            isEditing={isEditing}
                                        />
                                    </h4>
                                    <div className="e-tl-desc">
                                        <EditableField
                                            value={exp.description}
                                            onChange={(val) => updateItem("experience", idx, "description", val)}
                                            placeholder="• Mô tả công việc chi tiết..."
                                            tagName="div"
                                            multiline
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    {(exp.achievements || isEditing) && (
                                        <div className="e-tl-achieve">
                                            <EditableField
                                                value={exp.achievements}
                                                onChange={(val) => updateItem("experience", idx, "achievements", val)}
                                                placeholder="Thành tích đạt được (xoá trắng nếu không dùng)..."
                                                tagName="div"
                                                multiline
                                                isEditing={isEditing}
                                            />
                                        </div>
                                    )}
                                </div>

                                <RowHoverActions {...getRowActionProps("experience", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            )}

            {/* Kỹ năng (hiển thị nếu cả Chứng chỉ & Kỹ năng cùng bật) */}
            {visible.certifications !== false && visible.skills !== false && (
                <SectionBlockWrapper {...getSectionWrapperProps("skills")}>
                    <DoubleRuleHeading sectionKey="skills" defaultText="KỸ NĂNG CHUYÊN MÔN" />
                    <div className="elegant-skills-bottom-grid">
                        {skillList.map((sk, idx) => (
                            <div key={sk.id || idx} className="cv-row-item e-skill-item">
                                <span style={{ color, fontWeight: 700 }}>• </span>
                                <EditableField
                                    value={sk.name}
                                    onChange={(val) => updateItem("skills", idx, "name", val)}
                                    placeholder="Kỹ năng..."
                                    isEditing={isEditing}
                                />
                                <RowHoverActions {...getRowActionProps("skills", idx)} />
                            </div>
                        ))}
                    </div>
                </SectionBlockWrapper>
            )}

            <ExtraSectionsAndComposer
                ctrl={ctrl}
                excludeKeys={["summary", "education", "certifications", "experience", "skills"]}
            />
        </div>
    );
};

export default ElegantTemplate;
