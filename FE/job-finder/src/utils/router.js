import { getTabAuthToken, getTabAuthUserRaw } from "../context/tabSession";

export const ROUTES = {
    USER: {
        HOME: "/",
        LOGIN: "/login",
        REGISTER: "/register",
        GOOGLE_CALLBACK: "/google-callback",
        JOB_DETAIL: "/job/:id",
        FAVORITE_JOBS: "/favorite-jobs",
        APPLIED_JOBS: "/applied-jobs",
        TOPCV_PRO: "/topcv-pro/register",
    },
    CANDIDATE: {
        APPLIED_JOBS: "/candidate/applied-jobs",
        FAVORITE_JOBS: "/candidate/favorite-jobs",
    },
    CV: {
        TEMPLATES: "/cv/templates",
        BUILDER: "/cv/builder",
    },
    TOOLS: {
        SKILL_ASSESSMENT: "/tools/skill-assessment",
        CAREER_ORIENTATION: "/tools/career-orientation",
    },
    HANDBOOK: {
        HOME: "/cam-nang",
        MARKET_TRENDS: "/cam-nang/thi-truong-va-xu-huong-tuyen-dung",
        CATEGORY: "/cam-nang/:categorySlug",
        DETAIL: "/cam-nang/bai-viet/:slug",
    },
    EMPLOYER: {
        HOME: "/employer",
        POST_JOB: "/employer/post-job",
        APPLICATIONS: "/employer/applications",
        PROFILE: "/employer/profile",
    },
    EMPLOYER_PORTAL: {
        SOLUTIONS: "/nha-tuyen-dung",
        PRICING: "/nha-tuyen-dung/bao-gia",
        CONTACT: "/nha-tuyen-dung/lien-he",
        SUPPORT: "/nha-tuyen-dung/ho-tro",
        LOGIN: "/nha-tuyen-dung/dang-nhap",
        REGISTER: "/nha-tuyen-dung/dang-ky",
    },
};

export const ADMIN_DASHBOARD_URL =
    process.env.REACT_APP_ADMIN_DASHBOARD_URL || "http://localhost:5173";

export const getEmployerDashboardUrl = (path = "/") => {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const token = getTabAuthToken();
    const rawUser = getTabAuthUserRaw();
    if (token && rawUser) {
        return `${ADMIN_DASHBOARD_URL}${cleanPath}#sso_token=${encodeURIComponent(token)}&sso_user=${encodeURIComponent(rawUser)}`;
    }
    return `${ADMIN_DASHBOARD_URL}/signin`;
};
