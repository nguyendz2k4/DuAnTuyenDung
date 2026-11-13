import React from "react";
import { FiPhoneCall, FiMapPin, FiMail, FiLinkedin } from "react-icons/fi";
import {
    EditableField,
    AvatarUploader,
    RowHoverActions,
    SectionBlockWrapper,
    EmptySectionPrompt,
    ExtraSectionsAndComposer,
    useCvTemplateController,
} from "./TemplateHelpers";

/**
 * Mẫu CV: Chuyên Gia Tối Giản (Minimal Expert)
 * Khớp 100% Ảnh mẫu "PHẠM MỸ LINH - Chuyên gia Phần mềm"
 */
const MinimalExpertTemplate = ({ cvData, onChangeData, isPreviewMode }) => {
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
        updateExpertise,
        updateItem,
        addItem,
        hideSection,
        getSectionWrapperProps,
        getRowActionProps,
    } = ctrl;

    const eduList = data.education || [];
    const expList = data.experience || [];
    const skillList = data.skills || [];

    return (
        <div className="template-minimal-expert-container">
            <div className="me-two-col-grid">
                {/* Cột Trái: Ảnh vuông + Chức danh căn giữa + Thông tin liên hệ xếp dọc kèm Icon lớn */}
                <div className="me-left-sidebar">
                    <SectionBlockWrapper
                        sectionKey="personal"
                        title="THÔNG TIN LIÊN HỆ"
                        isEditing={isEditing}
                        onAddItem={addCustomPersonalField}
                        onResetSection={resetPersonal}
                        onClearSection={clearPersonal}
                    >
                        <div className="me-photo-box">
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

                        <div className="me-role-under-photo" style={{ color }}>
                            <EditableField
                                value={personal.title}
                                onChange={(val) => updatePersonal("title", val)}
                                placeholder="Chuyên gia Phần mềm"
                                isEditing={isEditing}
                            />
                        </div>

                        <div className="me-contact-section">
                            <h3 className="me-contact-heading" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("personal", "THÔNG TIN LIÊN HỆ")}
                                    onChange={(val) => updateSectionTitle("personal", val)}
                                    placeholder="THÔNG TIN LIÊN HỆ"
                                    isEditing={isEditing}
                                />
                            </h3>

                            <div className="me-contact-stack">
                                {/* Điện thoại */}
                                <div className="me-contact-block">
                                    <div className="me-icon-wrap" style={{ color }}>
                                        <FiPhoneCall size={22} />
                                    </div>
                                    <div className="me-contact-text">
                                        <EditableField
                                            value={personal.phone}
                                            onChange={(val) => updatePersonal("phone", val)}
                                            placeholder="+84 123 456 789"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                </div>

                                {/* Địa chỉ */}
                                <div className="me-contact-block">
                                    <div className="me-icon-wrap" style={{ color }}>
                                        <FiMapPin size={22} />
                                    </div>
                                    <div className="me-contact-text">
                                        <EditableField
                                            value={personal.address}
                                            onChange={(val) => updatePersonal("address", val)}
                                            placeholder="123 Đường ABC, Thành phố DEF"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                </div>

                                {/* Email & Website */}
                                <div className="me-contact-block">
                                    <div className="me-icon-wrap" style={{ color }}>
                                        <FiMail size={22} />
                                    </div>
                                    <div className="me-contact-text">
                                        <div>
                                            <EditableField
                                                value={personal.email}
                                                onChange={(val) => updatePersonal("email", val)}
                                                placeholder="xinchao@trangwebhay.vn"
                                                isEditing={isEditing}
                                            />
                                        </div>
                                        {(personal.website || isEditing) && (
                                            <div>
                                                <EditableField
                                                    value={personal.website}
                                                    onChange={(val) => updatePersonal("website", val)}
                                                    placeholder="www.trangwebhay.vn"
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* LinkedIn */}
                                {(personal.linkedin || isEditing) && (
                                    <div className="me-contact-block">
                                        <div className="me-icon-wrap me-linkedin-badge" style={{ backgroundColor: color }}>
                                            <FiLinkedin size={16} color="#ffffff" />
                                        </div>
                                        <div className="me-contact-text">
                                            <div>LinkedIn:</div>
                                            <div>
                                                <EditableField
                                                    value={personal.linkedin || personal.website}
                                                    onChange={(val) => updatePersonal("linkedin", val)}
                                                    placeholder="www.trangwebhay.vn"
                                                    isEditing={isEditing}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Trường liên hệ tự thêm */}
                                {(personal.customFields || []).map((cf, cIdx) => (
                                    <div key={cf.id || cIdx} className="me-contact-block cv-row-item">
                                        <div className="me-contact-text">
                                            <strong>
                                                <EditableField
                                                    value={cf.label}
                                                    onChange={(val) => updateCustomPersonalField(cIdx, "label", val)}
                                                    placeholder="Nhãn"
                                                    isEditing={isEditing}
                                                />
                                                :{" "}
                                            </strong>
                                            <EditableField
                                                value={cf.value}
                                                onChange={(val) => updateCustomPersonalField(cIdx, "value", val)}
                                                placeholder="Giá trị"
                                                isEditing={isEditing}
                                            />
                                        </div>
                                        <RowHoverActions
                                            isEditing={isEditing}
                                            onAdd={addCustomPersonalField}
                                            onDelete={() => deleteCustomPersonalField(cIdx)}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </SectionBlockWrapper>
                </div>

                {/* Cột Phải: Tên lớn in hoa + Giới thiệu + Lĩnh vực chuyên môn + Học vấn + Kinh nghiệm */}
                <div className="me-right-main">
                    {/* Tên & Giới thiệu */}
                    <SectionBlockWrapper
                        sectionKey="summary"
                        title="TÊN & GIỚI THIỆU"
                        isEditing={isEditing}
                        onResetSection={() => ctrl.resetSection("summary")}
                        onClearSection={() => ctrl.clearSection("summary")}
                    >
                        <h1 className="me-candidate-name" style={{ color }}>
                            <EditableField
                                value={personal.fullName}
                                onChange={(val) => updatePersonal("fullName", val)}
                                placeholder="PHẠM MỸ LINH"
                                isEditing={isEditing}
                            />
                        </h1>

                        {visible.summary !== false && (
                            <div className="me-summary-p">
                                <EditableField
                                    value={data.summary}
                                    onChange={updateSummary}
                                    placeholder="Tôi là kỹ sư phần mềm với hơn 5 năm kinh nghiệm làm việc trong ngành công nghệ, cung cấp chuyên môn có giá trị cho các công ty khởi nghiệp."
                                    tagName="div"
                                    multiline
                                    isEditing={isEditing}
                                />
                            </div>
                        )}
                    </SectionBlockWrapper>

                    {/* LĨNH VỰC CHUYÊN MÔN & KỸ NĂNG */}
                    {visible.skills !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("skills")}>
                            <h3 className="me-sec-heading" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("expertise", "LĨNH VỰC CHUYÊN MÔN")}
                                    onChange={(val) => updateSectionTitle("expertise", val)}
                                    placeholder="LĨNH VỰC CHUYÊN MÔN"
                                    isEditing={isEditing}
                                />
                            </h3>
                            <div className="me-summary-p">
                                <EditableField
                                    value={data.expertise || "Tôi đã làm việc với nhiều loại dự án khác nhau và thành thạo nhiều ngôn ngữ lập trình cũng như viết mã, cùng với kiểm thử và gỡ lỗi phần mềm."}
                                    onChange={updateExpertise}
                                    placeholder="Mô tả lĩnh vực chuyên môn..."
                                    tagName="div"
                                    multiline
                                    isEditing={isEditing}
                                />
                            </div>

                            {skillList.length > 0 && (
                                <ul className="me-bullet-list" style={{ marginTop: "8px" }}>
                                    {skillList.map((sk, idx) => (
                                        <li key={sk.id || idx} className="cv-row-item me-bullet-li">
                                            <EditableField
                                                value={sk.name}
                                                onChange={(val) => updateItem("skills", idx, "name", val)}
                                                placeholder="Kỹ năng chuyên môn..."
                                                isEditing={isEditing}
                                            />
                                            <RowHoverActions {...getRowActionProps("skills", idx)} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </SectionBlockWrapper>
                    )}

                    {/* HỌC VẤN */}
                    {visible.education !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("education")}>
                            <h3 className="me-sec-heading" style={{ color }}>
                                <EditableField
                                    value={getSectionTitle("education", "HỌC VẤN")}
                                    onChange={(val) => updateSectionTitle("education", val)}
                                    placeholder="HỌC VẤN"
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
                                <div key={edu.id || idx} className="cv-row-item me-entry-block">
                                    <div className="me-entry-title" style={{ color }}>
                                        <EditableField
                                            value={edu.school}
                                            onChange={(val) => updateItem("education", idx, "school", val)}
                                            placeholder="Đại học Trí Đức"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="me-entry-sub">
                                        <EditableField
                                            value={edu.degree}
                                            onChange={(val) => updateItem("education", idx, "degree", val)}
                                            placeholder="Thạc sĩ Kỹ sư phần mềm"
                                            isEditing={isEditing}
                                        />
                                        <span>, </span>
                                        <EditableField
                                            value={edu.field}
                                            onChange={(val) => updateItem("education", idx, "field", val)}
                                            placeholder="Khóa 2030"
                                            isEditing={isEditing}
                                        />
                                        {(edu.startDate || edu.endDate) && (
                                            <span>
                                                {" ("}
                                                <EditableField
                                                    value={edu.startDate}
                                                    onChange={(val) => updateItem("education", idx, "startDate", val)}
                                                    placeholder="2028"
                                                    isEditing={isEditing}
                                                />
                                                {" - "}
                                                <EditableField
                                                    value={edu.endDate}
                                                    onChange={(val) => updateItem("education", idx, "endDate", val)}
                                                    placeholder="2030"
                                                    isEditing={isEditing}
                                                />
                                                {")"}
                                            </span>
                                        )}
                                    </div>
                                    <div className="me-entry-desc">
                                        <EditableField
                                            value={
                                                edu.description ||
                                                [edu.grade, edu.courses, edu.honors]
                                                    .filter(Boolean)
                                                    .map((x) => `• ${x}`)
                                                    .join("\n")
                                            }
                                            onChange={(val) => updateItem("education", idx, "description", val)}
                                            placeholder="• Tốt nghiệp loại xuất sắc..."
                                            tagName="div"
                                            multiline
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <RowHoverActions {...getRowActionProps("education", idx)} />
                                </div>
                            ))}
                        </SectionBlockWrapper>
                    )}

                    {/* KINH NGHIỆM LÀM VIỆC */}
                    {visible.experience !== false && (
                        <SectionBlockWrapper {...getSectionWrapperProps("experience")}>
                            <h3 className="me-sec-heading" style={{ color }}>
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
                                <div key={exp.id || idx} className="cv-row-item me-entry-block">
                                    <div className="me-entry-title" style={{ color }}>
                                        <EditableField
                                            value={exp.role}
                                            onChange={(val) => updateItem("experience", idx, "role", val)}
                                            placeholder="Kỹ sư phần mềm cao cấp"
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <div className="me-entry-sub">
                                        <EditableField
                                            value={exp.company}
                                            onChange={(val) => updateItem("experience", idx, "company", val)}
                                            placeholder="Công ty VietMind"
                                            isEditing={isEditing}
                                        />
                                        <span> | </span>
                                        <EditableField
                                            value={exp.startDate}
                                            onChange={(val) => updateItem("experience", idx, "startDate", val)}
                                            placeholder="Tháng 5 năm 2033"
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
                                    <div className="me-entry-desc">
                                        <EditableField
                                            value={exp.description}
                                            onChange={(val) => updateItem("experience", idx, "description", val)}
                                            placeholder="• Quản lý một nhóm gồm 20 kỹ sư..."
                                            tagName="div"
                                            multiline
                                            isEditing={isEditing}
                                        />
                                    </div>
                                    <RowHoverActions {...getRowActionProps("experience", idx)} />
                                </div>
                            ))}
                        </SectionBlockWrapper>
                    )}

                    {/* Các mục bổ sung & Mục tuỳ chỉnh */}
                    <ExtraSectionsAndComposer
                        ctrl={ctrl}
                        excludeKeys={["summary", "skills", "education", "experience"]}
                        headingClassName="me-sec-heading"
                        headingStyle={{ color, borderBottom: "none" }}
                    />
                </div>
            </div>
        </div>
    );
};

export default MinimalExpertTemplate;
