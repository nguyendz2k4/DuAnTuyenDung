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

/**
 * Mẫu CV: Sáng Tạo Nghệ Thuật (Creative Designer)
 * Khớp 100% Ảnh mẫu "HOÀNG Quỳnh - CHUYÊN VIÊN THIẾT KẾ ĐỒ HOẠ"
 */
const CreativeDesignerTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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

    // Tách Họ (in hoa lớn) và Tên (chữ nghệ thuật) từ fullName nếu chưa có riêng
    const nameParts = (personal.fullName || "Hoàng Quỳnh").trim().split(/\s+/);
    const displayLastName = personal.lastName !== undefined
        ? personal.lastName
        : (nameParts.length > 1 ? nameParts[0].toUpperCase() : "HOÀNG");
    const displayFirstName = personal.firstName !== undefined
        ? personal.firstName
        : (nameParts.length > 1 ? nameParts.slice(1).join(" ") : nameParts[0]);

    const handleUpdateLastName = (val) => {
        updatePersonal("lastName", val);
        updatePersonal("fullName", `${val} ${displayFirstName}`.trim());
    };

    const handleUpdateFirstName = (val) => {
        updatePersonal("firstName", val);
        updatePersonal("fullName", `${displayLastName} ${val}`.trim());
    };

    const eduList = data.education || [];
    const skillList = data.skills || [];
    const expList = data.experience || [];

    return (
        <div className="template-creative-designer-container">
            {/* Top Hero: Ảnh đóng khung bên trái + Cụm Typography Họ & Tên bên phải */}
            <SectionBlockWrapper
                sectionKey="personal"
                title="THÔNG TIN & GIỚI THIỆU"
                isEditing={isEditing}
                onResetSection={() => {
                    resetPersonal();
                    ctrl.resetSection("summary");
                }}
                onClearSection={clearPersonal}
            >
                <div className="cd-hero-section">
                    <div className="cd-photo-frame">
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

                    <div className="cd-title-area">
                        <div className="cd-artistic-name">
                            <div className="cd-lastname-block" style={{ color }}>
                                <EditableField
                                    value={displayLastName}
                                    onChange={handleUpdateLastName}
                                    placeholder="HOÀNG"
                                    isEditing={isEditing}
                                />
                            </div>
                            <div className="cd-firstname-script">
                                <EditableField
                                    value={displayFirstName}
                                    onChange={handleUpdateFirstName}
                                    placeholder="Quỳnh"
                                    isEditing={isEditing}
                                />
                            </div>
                        </div>

                        <div className="cd-role-subtitle">
                            <EditableField
                                value={personal.title}
                                onChange={(val) => updatePersonal("title", val)}
                                placeholder="CHUYÊN VIÊN THIẾT KẾ ĐỒ HOẠ"
                                isEditing={isEditing}
                            />
                        </div>
                    </div>
                </div>

                {/* Đoạn giới thiệu trải ngang dưới ảnh */}
                {visible.summary !== false && (
                    <div className="cd-intro-paragraph">
                        <EditableField
                            value={data.summary}
                            onChange={updateSummary}
                            placeholder="Tôi là nhà Thiết kế Đồ họa chuyên nghiệp trong ngành, có khả năng kết hợp hình ảnh, chữ in nghệ thuật và ảnh động trong cùng một thiết kế."
                            tagName="div"
                            multiline
                            isEditing={isEditing}
                        />
                    </div>
                )}
            </SectionBlockWrapper>

            {/* Dải băng liên hệ 3 cột ngang (Email | Điện thoại | Trang web) */}
            <div className="cd-contact-strip">
                <div className="cd-contact-col">
                    <strong className="cd-contact-label">Email</strong>
                    <div className="cd-contact-val">
                        <EditableField
                            value={personal.email}
                            onChange={(val) => updatePersonal("email", val)}
                            placeholder="hello@reallygreatsite.com"
                            isEditing={isEditing}
                        />
                    </div>
                </div>
                <div className="cd-contact-col">
                    <strong className="cd-contact-label">Điện thoại</strong>
                    <div className="cd-contact-val">
                        <EditableField
                            value={personal.phone}
                            onChange={(val) => updatePersonal("phone", val)}
                            placeholder="0903414848"
                            isEditing={isEditing}
                        />
                    </div>
                </div>
                <div className="cd-contact-col">
                    <strong className="cd-contact-label">Trang web</strong>
                    <div className="cd-contact-val">
                        <EditableField
                            value={personal.website}
                            onChange={(val) => updatePersonal("website", val)}
                            placeholder="www.reallygreatsite.com"
                            isEditing={isEditing}
                        />
                    </div>
                </div>
            </div>

            {/* Phần Thân 2 Cột: Cột Trái (HỌC VẤN + KỸ NĂNG) | Cột Phải (KINH NGHIỆM với pill năm & nét đứt) */}
            <div className="cd-main-two-cols">
                {/* Cột Trái */}
                <div className="cd-left-col">
                    {visible.education !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("education")}>
                            <h3 className="cd-section-heading" style={{ color, borderBottomColor: color }}>
                                <EditableField
                                    value={getSectionTitle("education", "HỌC VẤN")}
                                    onChange={(val) => updateSectionTitle("education", val)}
                                    placeholder="HỌC VẤN"
                                    isEditing={isEditing}
                                />
                            </h3>
                            <div className="cd-edu-list">
                                {eduList.length === 0 && (
                                    <EmptySectionPrompt
                                        sectionKey="education"
                                        isEditing={isEditing}
                                        onAddFirstItem={() => addItem("education")}
                                        onHideSection={() => hideSection("education")}
                                    />
                                )}
                                {eduList.map((edu, idx) => (
                                    <div key={edu.id || idx} className="cv-row-item cd-edu-item">
                                        <div className="cd-edu-school">
                                            <span className="cd-bullet">•</span>
                                            <strong>
                                                <EditableField
                                                    value={edu.school}
                                                    onChange={(val) => updateItem("education", idx, "school", val)}
                                                    placeholder="ĐH Mỹ thuật Công nghiệp"
                                                    isEditing={isEditing}
                                                />
                                            </strong>
                                        </div>
                                        <div className="cd-edu-meta">
                                            <EditableField
                                                value={edu.startDate}
                                                onChange={(val) => updateItem("education", idx, "startDate", val)}
                                                placeholder="2024"
                                                isEditing={isEditing}
                                            />
                                            <span> - </span>
                                            <EditableField
                                                value={edu.endDate}
                                                onChange={(val) => updateItem("education", idx, "endDate", val)}
                                                placeholder="2028"
                                                isEditing={isEditing}
                                            />
                                            <span> | </span>
                                            <EditableField
                                                value={edu.field}
                                                onChange={(val) => updateItem("education", idx, "field", val)}
                                                placeholder="Nghệ thuật đa phương tiện"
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

                    {visible.skills !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("skills")}>
                            <h3 className="cd-section-heading" style={{ color, borderBottomColor: color }}>
                                <EditableField
                                    value={getSectionTitle("skills", "KỸ NĂNG")}
                                    onChange={(val) => updateSectionTitle("skills", val)}
                                    placeholder="KỸ NĂNG"
                                    isEditing={isEditing}
                                />
                            </h3>
                            <ul className="cd-skill-list">
                                {skillList.length === 0 && (
                                    <EmptySectionPrompt
                                        sectionKey="skills"
                                        isEditing={isEditing}
                                        onAddFirstItem={() => addItem("skills")}
                                        onHideSection={() => hideSection("skills")}
                                    />
                                )}
                                {skillList.map((sk, idx) => (
                                    <li key={sk.id || idx} className="cv-row-item cd-skill-item">
                                        <span className="cd-bullet">•</span>
                                        <EditableField
                                            value={sk.name}
                                            onChange={(val) => updateItem("skills", idx, "name", val)}
                                            placeholder="Thiết kế đồ họa"
                                            isEditing={isEditing}
                                        />
                                        <RowHoverActions {...getRowActionProps("skills", idx)} />
                                    </li>
                                ))}
                            </ul>
                        </SectionBlockWrapper>
                    )}
                </div>

                {/* Cột Phải: KINH NGHIỆM với nhãn năm bo tròn & trục dọc đứt nét */}
                <div className="cd-right-col">
                    {visible.experience !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("experience")}>
                            <h3 className="cd-section-heading" style={{ color, borderBottomColor: color }}>
                                <EditableField
                                    value={getSectionTitle("experience", "KINH NGHIỆM")}
                                    onChange={(val) => updateSectionTitle("experience", val)}
                                    placeholder="KINH NGHIỆM"
                                    isEditing={isEditing}
                                />
                            </h3>

                            <div className="cd-exp-timeline">
                                {expList.length === 0 && (
                                    <EmptySectionPrompt
                                        sectionKey="experience"
                                        isEditing={isEditing}
                                        onAddFirstItem={() => addItem("experience")}
                                        onHideSection={() => hideSection("experience")}
                                    />
                                )}
                                {expList.map((exp, idx) => (
                                    <div key={exp.id || idx} className="cv-row-item cd-exp-item">
                                        <div className="cd-year-rail">
                                            <span className="cd-year-pill">
                                                <EditableField
                                                    value={exp.startDate}
                                                    onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                                    placeholder="2028"
                                                    isEditing={isEditing}
                                                />
                                            </span>
                                            <span className="cd-dashed-line" />
                                        </div>

                                        <div className="cd-exp-body">
                                            <h4 className="cd-exp-company">
                                                <EditableField
                                                    value={exp.company}
                                                    onChange={(val) => updateItem("experience", idx, "company", val)}
                                                    placeholder="Công ty Thiết kế ABC"
                                                    isEditing={isEditing}
                                                />
                                            </h4>
                                            <div className="cd-exp-role">
                                                <EditableField
                                                    value={exp.role}
                                                    onChange={(val) => updateItem("experience", idx, "role", val)}
                                                    placeholder="Thực tập Thiết kế đồ họa"
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                            <div className="cd-exp-desc">
                                                <EditableField
                                                    value={exp.description}
                                                    onChange={(val) => updateItem("experience", idx, "description", val)}
                                                    placeholder="• Mô tả công việc thiết kế..."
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
                    )}
                </div>
            </div>

            {/* Các mục mở rộng hoặc mục tuỳ chỉnh nếu người dùng thêm */}
            <div className="cd-extra-zone">
                <ExtraSectionsAndComposer
                    ctrl={ctrl}
                    excludeKeys={["summary", "education", "skills", "experience"]}
                    headingClassName="cd-section-heading"
                    headingStyle={{ color, borderBottomColor: color }}
                />
            </div>

            {/* Chân trang: Địa chỉ in nghiêng góc phải */}
            <div className="cd-footer-address">
                <strong>Địa chỉ: </strong>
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

export default CreativeDesignerTemplate;
