/**
 * Test Utilities and Contract Fixtures for CV Creation Ecosystem ("Hồ sơ & CV")
 * Authoritative contracts derived from ORIGINAL_REQUEST.md & PROJECT.md
 */

import React from "react";
import { render } from "@testing-library/react";

// ── Default CV Data Model Contract (PROJECT.md § CV Data Model) ──────────────
export const createDefaultCvData = (overrides = {}) => ({
    title: overrides.title !== undefined ? overrides.title : "CV chưa đặt tên",
    updatedAt: overrides.updatedAt || new Date().toISOString(),
    data: {
        personal: {
            fullName: "Nguyễn Văn A",
            email: "nguyenvana@example.com",
            phone: "0901234567",
            address: "Hà Nội, Việt Nam",
            website: "https://myportfolio.dev",
            github: "https://github.com/nguyenvana",
            linkedin: "https://linkedin.com/in/nguyenvana",
            avatar: "",
            title: "Frontend Developer",
            ...overrides.personal,
        },
        summary: "Kỹ sư phần mềm nhiệt huyết với hơn 3 năm kinh nghiệm phát triển ứng dụng web React và giao diện người dùng hiện đại.",
        experience: [
            {
                id: "exp-1",
                company: "Công ty Công nghệ ABC",
                role: "Senior Frontend Developer",
                startDate: "2023-01",
                endDate: "Hiện tại",
                current: true,
                description: "Chịu trách nhiệm thiết kế kiến trúc FE cho hệ thống tuyển dụng.",
                achievements: "Tối ưu tốc độ tải trang 45%, dẫn dắt đội ngũ 4 kỹ sư.",
            },
            {
                id: "exp-2",
                company: "Công ty Cổ phần XYZ",
                role: "Junior Web Developer",
                startDate: "2021-06",
                endDate: "2022-12",
                current: false,
                description: "Phát triển giao diện người dùng và tích hợp RESTful API.",
                achievements: "Hoàn thành 12 tính năng đúng tiến độ dự án.",
            },
        ],
        education: [
            {
                id: "edu-1",
                school: "Đại học Bách Khoa Hà Nội",
                degree: "Cử nhân",
                field: "Công nghệ Thông tin",
                startDate: "2017-09",
                endDate: "2021-06",
                grade: "Giỏi (3.4 / 4.0)",
                description: "Chuyên ngành Kỹ thuật Phần mềm.",
            },
        ],
        skills: [
            { id: "sk-1", name: "JavaScript / TypeScript", level: "Thành thạo", category: "Technical" },
            { id: "sk-2", name: "React / Redux / Next.js", level: "Thành thạo", category: "Technical" },
            { id: "sk-3", name: "HTML5 / SCSS / Tailwind", level: "Thành thạo", category: "Technical" },
            { id: "sk-4", name: "Git / CI-CD / Docker", level: "Khá", category: "DevOps" },
            { id: "sk-5", name: "Làm việc nhóm & Giao tiếp", level: "Tốt", category: "Soft Skills" },
        ],
        projects: [
            {
                id: "proj-1",
                name: "Hệ thống Quản lý Tuyển dụng TopJob",
                role: "Trưởng nhóm Frontend",
                link: "https://topjob.demo.vn",
                startDate: "2023-03",
                endDate: "2023-11",
                description: "Xây dựng cổng ứng tuyển và quản lý CV cho 50,000 người dùng.",
                technologies: "React, Sass, Node.js, PostgreSQL",
            },
        ],
        certifications: [
            {
                id: "cert-1",
                name: "AWS Certified Solutions Architect – Associate",
                issuer: "Amazon Web Services",
                date: "2023-08",
                link: "https://aws.amazon.com/verify/cert123",
            },
        ],
        activities: [
            {
                id: "act-1",
                organization: "Câu lạc bộ Tin học BKIT",
                role: "Phó chủ nhiệm",
                startDate: "2019-09",
                endDate: "2021-05",
                description: "Tổ chức các hội thảo chia sẻ công nghệ cho hơn 300 sinh viên.",
            },
        ],
        awards: [
            {
                id: "award-1",
                title: "Giải Nhì Hackathon TechFest 2022",
                issuer: "Bộ Khoa học và Công nghệ",
                date: "2022-11",
                description: "Ứng dụng AI phân tích CV tìm việc thông minh.",
            },
        ],
        interests: [
            { id: "int-1", name: "Đọc sách công nghệ" },
            { id: "int-2", name: "Chạy bộ marathon" },
            { id: "int-3", name: "Nhiếp ảnh đường phố" },
        ],
        references: [
            {
                id: "ref-1",
                name: "Trần Văn Bình",
                company: "Công ty ABC",
                role: "Engineering Director",
                email: "binh.tran@abc.vn",
                phone: "0912345678",
            },
        ],
        ...overrides.data,
    },
    settings: {
        templateId: "standard",
        themeColor: "#6366f1",
        fontFamily: "Inter",
        fontSize: 14,
        lineHeight: 1.5,
        cvLanguage: "vi",
        layout: "2-column-left",
        visibleSections: {
            summary: true,
            experience: true,
            education: true,
            skills: true,
            projects: true,
            certifications: true,
            activities: false,
            awards: false,
            interests: false,
            references: false,
            ...overrides.settings?.visibleSections,
        },
        sectionOrder: [
            "summary",
            "experience",
            "education",
            "skills",
            "projects",
            "certifications",
            "activities",
            "awards",
            "interests",
            "references",
        ],
        ...overrides.settings,
    },
});

// ── Specifications & Enumerations ───────────────────────────────────────────
export const TEMPLATE_SPECS = [
    { id: "standard", name: "Tiêu chuẩn", category: "Chuyên nghiệp" },
    { id: "entry-level", name: "Tiêu chuẩn ít kinh nghiệm", category: "Đơn giản" },
    { id: "elegant", name: "Thanh lịch", category: "Hiện đại" },
    { id: "modern", name: "Hiện đại", category: "Ấn tượng" },
    { id: "harvard", name: "Harvard", category: "Harvard" },
    { id: "ats", name: "ATS", category: "ATS" },
];

export const CATEGORY_PILLS = [
    "Tất cả",
    "Đơn giản",
    "Chuyên nghiệp",
    "Hiện đại",
    "Ấn tượng",
    "Harvard",
    "ATS",
];

export const LANGUAGE_OPTIONS = [
    { code: "vi", label: "Tiếng Việt" },
    { code: "en", label: "Tiếng Anh" },
    { code: "ja", label: "Tiếng Nhật" },
];

export const FONT_OPTIONS = [
    "Lexend",
    "Roboto",
    "Inter",
    "Arial",
    "Montserrat",
];

export const SECTION_KEYS = [
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
    "activities",
    "awards",
    "interests",
    "references",
];

export const SECTION_NAMES_VI = {
    summary: "Mục tiêu nghề nghiệp",
    experience: "Kinh nghiệm làm việc",
    education: "Học vấn",
    skills: "Kỹ năng",
    projects: "Dự án",
    certifications: "Chứng chỉ",
    activities: "Hoạt động",
    awards: "Giải thưởng",
    interests: "Sở thích",
    references: "Người tham chiếu",
};

export const SECTION_NAMES_EN = {
    summary: "Professional Summary",
    experience: "Work Experience",
    education: "Education",
    skills: "Skills",
    projects: "Key Projects",
    certifications: "Certifications",
    activities: "Activities",
    awards: "Honors & Awards",
    interests: "Interests",
    references: "References",
};

export const LAYOUT_OPTIONS = [
    "1-column",
    "2-column-left",
    "2-column-right",
    "2-column-balanced",
];

// ── Progressive Module Resolver ──────────────────────────────────────────────
export const tryLoadSrcModule = (subpath) => {
    try {
        return require(`../${subpath}`);
    } catch (e) {
        return null;
    }
};

// ── Mock Storage ─────────────────────────────────────────────────────────────
export const createMockStorage = (initial = {}) => {
    let store = { ...initial };
    return {
        getItem: (key) => (key in store ? store[key] : null),
        setItem: (key, val) => {
            store[key] = String(val);
        },
        removeItem: (key) => {
            delete store[key];
        },
        clear: () => {
            store = {};
        },
        get length() {
            return Object.keys(store).length;
        },
        key: (i) => Object.keys(store)[i] || null,
        _getRawStore: () => store,
    };
};

// ── Contract Verification Oracles ───────────────────────────────────────────
export const validateCvDataStructure = (cv) => {
    const errors = [];
    if (!cv || typeof cv !== "object") return ["CV object is invalid or null"];
    if (!cv.title || typeof cv.title !== "string") errors.push("Missing or invalid title");
    if (!cv.data || typeof cv.data !== "object") errors.push("Missing or invalid data container");
    if (!cv.data?.personal || typeof cv.data.personal !== "object") errors.push("Missing personal object");
    if (!Array.isArray(cv.data?.experience)) errors.push("Experience must be an array");
    if (!Array.isArray(cv.data?.education)) errors.push("Education must be an array");
    if (!Array.isArray(cv.data?.skills)) errors.push("Skills must be an array");
    if (!Array.isArray(cv.data?.projects)) errors.push("Projects must be an array");
    if (!cv.settings || typeof cv.settings !== "object") errors.push("Missing settings container");
    if (!cv.settings?.templateId) errors.push("Missing templateId in settings");
    if (!cv.settings?.themeColor) errors.push("Missing themeColor in settings");
    if (!cv.settings?.fontFamily) errors.push("Missing fontFamily in settings");
    if (!cv.settings?.visibleSections) errors.push("Missing visibleSections in settings");
    if (!Array.isArray(cv.settings?.sectionOrder)) errors.push("Missing sectionOrder in settings");
    return errors;
};
