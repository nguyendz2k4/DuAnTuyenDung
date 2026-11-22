import React from "react";
import { FiBriefcase, FiAward, FiCpu, FiPhone, FiMail } from "react-icons/fi";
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

/**
 * Mẫu CV: Hiện Đại Thân Thiện (Friendly Modern)
 * Khớp 100% Ảnh mẫu "Xin chào! Nguyễn Hoàng Quỳnh"
 */
const FriendlyModernTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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

    const PillHeader = ({ icon, sectionKey, defaultTitle }) => (
        <div className="fm-pill-header" style={{ backgroundColor: `${color}18` }}>
            <span className="fm-pill-icon" style={{ backgroundColor: color }}>
                {icon}
            </span>
            <h3 className="fm-pill-title">
                <EditableField
                    value={getSectionTitle(sectionKey, defaultTitle)}
                    onChange={(val) => updateSectionTitle(sectionKey, val)}
                    placeholder={defaultTitle}
                    isEditing={isEditing}
                />
            </h3>
        </div>
    );

    return (
        <div
            className="template-friendly-modern-container"
            style={{ backgroundColor: `${color}1c` }}
        >
            {/* Top Hero Card: Ảnh chân dung bo góc đè lên khung trắng + Tiêu đề "Xin chào!" */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="LỜI CHÀO & GIỚI THIỆU"
                isEditing={isEditing}
                onResetSection={() => {
                    resetPersonal();
                    ctrl.resetSection("summary");
                }}
                onClearSection={clearPersonal}
            >
                <div className="fm-top-hero-area">
                    <div className="fm-greeting-row">
                        <div className="fm-greeting-spacer" />
                        <div className="fm-greeting-title">
                            <EditableField
                                value={personal.greeting || "Xin chào!"}
                                onChange={(val) => updatePersonal("greeting", val)}
                                placeholder="Xin chào!"
                                isEditing={isEditing}
                            />
                        </div>
                    </div>

                    <div className="fm-bio-card" style={{ borderColor: `${color}90` }}>
                        <div className="fm-avatar-floating">
                            <AvatarUploader
                                avatarUrl={personal.avatar}
                                onUpload={(url) => updatePersonal("avatar", url)}
                                onRemove={() => updatePersonal("avatar", "")}
                                onReset={resetPersonal}
                                themeColor="#ffffff"
                                isEditing={isEditing}
                                shape="square"
                            />
                        </div>

                        <div className="fm-bio-content">
                            <div className="fm-name-role-line">
                                <strong style={{ color }}>
                                    <EditableField
                                        value={personal.fullName}
                                        onChange={(val) => updatePersonal("fullName", val)}
                                        placeholder="Nguyễn Hoàng Quỳnh"
                                        isEditing={isEditing}
                                    />
                                </strong>
                                <span> — </span>
                                <span className="fm-inline-role">
                                    <EditableField
                                        value={personal.title}
                                        onChange={(val) => updatePersonal("title", val)}
                                        placeholder="Chuyên viên kinh doanh"
                                        isEditing={isEditing}
                                    />
                                </span>
                            </div>

                            {visible.summary !== false && (
                                <div className="fm-bio-text">
                                    <EditableField
                                        value={data.summary}
                                        onChange={updateSummary}
                                        placeholder="Tôi là Nguyễn Hoàng Quỳnh, một Chuyên viên kinh doanh với tư duy chiến lược và kỹ năng đàm phán xuất sắc..."
                                        tagName="div"
                                        multiline
                                        isEditing={isEditing}
                                    />
                                </div>
                            )}

                            <div className="fm-bio-contacts">
                                <div className="fm-c-item">
                                    <span className="fm-c-circle">
                                        <FiPhone size={12} color="#ffffff" />
                                    </span>
                                    <EditableField
                                        value={personal.phone}
                                        onChange={(val) => updatePersonal("phone", val)}
                                        placeholder="0903414848"
                                        isEditing={isEditing}
                                    />
                                </div>
                                <div className="fm-c-item">
                                    <span className="fm-c-circle">
                                        <FiMail size={12} color="#ffffff" />
                                    </span>
                                    <EditableField
                                        value={personal.email}
                                        onChange={(val) => updatePersonal("email", val)}
                                        placeholder="hello@reallygreatsite.com"
                                        isEditing={isEditing}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </SectionBlockWrapper>

            {/* Main White Rounded Card */}
            <div className="fm-main-card" style={{ borderColor: `${color}90` }}>
                {/* 1. KINH NGHIỆM LÀM VIỆC */}
                {visible.experience !== false && (
                    <SectionBlockWrapper {...getSectionWrapperProps("experience")}>
                        <PillHeader
                            icon={<FiBriefcase size={15} color="#ffffff" />}
                            sectionKey="experience"
                            defaultTitle="KINH NGHIỆM LÀM VIỆC"
                        />
                        <div className="fm-section-body">
                            {expList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="experience"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("experience")}
                                    onHideSection={() => hideSection("experience")}
                                />
                            )}
                            {expList.map((exp, idx) => (
                                <div
                                    key={exp.id || idx}
                                    className={`cv-row-item fm-exp-block ${idx < expList.length - 1 ? "has-dashed-sep" : ""}`}
                                >
                                    <div className="fm-exp-top">
                                        <strong className="fm-exp-role">
                                            <EditableField
                                                value={exp.role}
                                                onChange={(val) => updateItem("experience", idx, "role", val)}
                                                placeholder="CHUYÊN VIÊN KINH DOANH"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        <div className="fm-exp-comp-date" style={{ color }}>
                                            <strong>
                                                <EditableField
                                                    value={exp.company}
                                                    onChange={(val) => updateItem("experience", idx, "company", val)}
                                                    placeholder="CÔNG TY NAM VIỆT"
                                                    isEditing={isEditing}
                                                />
                                            </strong>
                                            <span> | </span>
                                            <EditableField
                                                value={exp.startDate}
                                                onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                                placeholder="2028"
                                                isEditing={isEditing}
                                            />
                                            <span> - </span>
                                            <EditableField
                                                value={exp.endDate}
                                                onChange={(val) => updateItem("experience", idx, "endDate", val)}
                                                placeholder="2031"
                                                isEditing={isEditing}
                                            />
                                        </div>
                                    </div>
                                    <div className="fm-exp-desc">
                                        <EditableField
                                            value={exp.description}
                                            onChange={(val) => updateItem("experience", idx, "description", val)}
                                            placeholder="• Trực tiếp quản lý và chăm sóc danh mục khách hàng..."
                                            tagName="div"
                                            multiline
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <RowHoverActions {...getRowActionProps("experience", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                )}

                {/* 2. HỌC VẤN & CHỨNG CHỈ */}
                {visible.education !== false && (
                    <SectionBlockWrapper {...getSectionWrapperProps("education")}>
                        <PillHeader
                            icon={<FiAward size={15} color="#ffffff" />}
                            sectionKey="education"
                            defaultTitle="HỌC VẤN & CHỨNG CHỈ"
                        />
                        <div className="fm-section-body">
                            {eduList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="education"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("education")}
                                    onHideSection={() => hideSection("education")}
                                />
                            )}
                            {eduList.map((edu, idx) => (
                                <div key={edu.id || idx} className="cv-row-item fm-edu-row">
                                    <div className="fm-edu-left">
                                        <strong>
                                            <EditableField
                                                value={edu.school}
                                                onChange={(val) => updateItem("education", idx, "school", val)}
                                                placeholder="ĐẠI HỌC TRÍ ĐỨC"
                                                isEditing={isEditing}
                                            />
                                        </strong>
                                        <span className="fm-pipe"> | </span>
                                        <span>
                                            <EditableField
                                                value={edu.field}
                                                onChange={(val) => updateItem("education", idx, "field", val)}
                                                placeholder="Chuyên ngành Quản trị Kinh doanh"
                                                isEditing={isEditing}
                                            />
                                        </span>
                                    </div>
                                    <div className="fm-edu-right" style={{ color }}>
                                        <EditableField
                                            value={edu.startDate}
                                            onChange={(val) => updateItem("education", idx, "startDate", val)}
                                            placeholder="2026"
                                            isEditing={isEditing}
                                        />
                                        <span> - </span>
                                        <EditableField
                                            value={edu.endDate}
                                            onChange={(val) => updateItem("education", idx, "endDate", val)}
                                            placeholder="2028"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <EducationDescription
                                        value={edu.description}
                                        onChange={(val) => updateItem("education", idx, "description", val)}
                                        isEditing={isEditing}
                                    />
                                    <RowHoverActions {...getRowActionProps("education", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                )}

                {/* 3. KỸ NĂNG CHUYÊN MÔN */}
                {visible.skills !== false && (
                    <SectionBlockWrapper {...getSectionWrapperProps("skills")}>
                        <PillHeader
                            icon={<FiCpu size={15} color="#ffffff" />}
                            sectionKey="skills"
                            defaultTitle="KỸ NĂNG CHUYÊN MÔN"
                        />
                        <div className="fm-skills-grid">
                            {skillList.length === 0 && (
                                <EmptySectionPrompt
                                    sectionKey="skills"
                                    isEditing={isEditing}
                                    onAddFirstItem={() => addItem("skills")}
                                    onHideSection={() => hideSection("skills")}
                                />
                            )}
                            {skillList.map((sk, idx) => (
                                <div key={sk.id || idx} className="cv-row-item fm-skill-row">
                                    <span className="fm-skill-name">
                                        <EditableField
                                            value={sk.name}
                                            onChange={(val) => updateItem("skills", idx, "name", val)}
                                            placeholder="Thương lượng và đàm phán"
                                            isEditing={isEditing}
                                        />
                                    </span>
                                    <strong className="fm-skill-score" style={{ color }}>
                                        <EditableField
                                            value={sk.level || "8/10"}
                                            onChange={(val) => updateItem("skills", idx, "level", val)}
                                            placeholder="8/10"
                                            isEditing={isEditing}
                                        />
                                    </strong>
                                    <RowHoverActions {...getRowActionProps("skills", idx)} />
                                </div>
                            ))}
                        </div>
                    </SectionBlockWrapper>
                )}

                {/* Các mục bổ sung & Mục tuỳ chỉnh */}
                <ExtraSectionsAndComposer
                    ctrl={ctrl}
                    excludeKeys={["summary", "experience", "education", "skills"]}
                    headingClassName="fm-extra-heading"
                    headingStyle={{
                        backgroundColor: `${color}18`,
                        color: "#1e293b",
                        padding: "8px 16px",
                        borderRadius: "999px",
                        borderBottom: "none",
                    }}
                />
            </div>

            {/* Footer Address */}
            <div className="fm-footer-address">
                <u>
                    <strong>ĐỊA CHỈ:</strong>
                </u>{" "}
                <EditableField
                    value={personal.address}
                    onChange={(val) => updatePersonal("address", val)}
                    placeholder="14 ngõ 23 đường Hồng Bàng, quận 3, thành phố Hồ Chí Minh"
                    isEditing={isEditing}
                />
            </div>
        </div>
    );
};

export default FriendlyModernTemplate;
