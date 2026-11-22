import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ROUTES, getEmployerDashboardUrl } from "./utils/router";
import { useAuth } from "./context/AuthContext";

// Layouts
import PublicLayout from "./layouts/PublicLayout";
import CandidateLayout from "./layouts/CandidateLayout";

// Pages
import HomePage from "./pages/users/homePage";
import DetailJob from "./pages/users/homePage/detailJob";
import FavoriteJobs from "./pages/users/favoriteJobs";
import AppliedJobs from "./pages/users/applied/AppliedJobsPage";
import LoginForm from "./pages/users/login/LoginForm";
import RegisterForm from "./pages/users/login/Registerform";
import GoogleCallback from "./pages/users/login/GoogleCallback";
import RegisterPro from "./pages/users/topcvPro/TopCVProRegister";
import EmployerPortalPage from "./pages/employerPortal/EmployerPortalPage";
import CVTemplatesPage from "./pages/users/cvTemplates";
import CVBuilderPage from "./pages/users/cvBuilder";
import SkillAssessmentPage from "./pages/users/skillAssessment/SkillAssessmentPage";
import CareerOrientationPage from "./pages/users/careerOrientation/CareerOrientationPage";
import CareerHandbookPage from "./pages/users/careerHandbook/CareerHandbookPage";
import CareerArticleDetailPage from "./pages/users/careerHandbook/CareerArticleDetailPage";

// Guards
import ProtectedRoute from "./components/common/ProtectedRoute";

const EmployerDashboardRedirect = () => {
    const { user, isAuthenticated } = useAuth();
    const isEmployer =
        isAuthenticated &&
        String(user?.role || user?.account_type || "").toLowerCase() === "employer";

    useEffect(() => {
        if (isEmployer) {
            window.location.replace(getEmployerDashboardUrl("/"));
        }
    }, [isEmployer]);

    if (!isEmployer) {
        return <Navigate to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS} replace />;
    }

    return (
        <div style={{ padding: "80px 20px", textAlign: "center" }}>
            Đang chuyển hướng vào Bảng điều khiển Nhà tuyển dụng...
        </div>
    );
};

const RouterCustom = () => {
    return (
        <Routes>
            {/* Trang chủ */}
            <Route
                path={ROUTES.USER.HOME}
                element={
                    <PublicLayout>
                        <HomePage />
                    </PublicLayout>
                }
            />

            {/* Trang chi tiết công việc */}
            <Route
                path={ROUTES.USER.JOB_DETAIL}
                element={
                    <PublicLayout>
                        <DetailJob />
                    </PublicLayout>
                }
            />

            {/* Kho mẫu CV (Công khai) */}
            <Route
                path={ROUTES.CV.TEMPLATES}
                element={
                    <PublicLayout>
                        <CVTemplatesPage />
                    </PublicLayout>
                }
            />

            {/* Cẩm nang nghề nghiệp & Thị trường xu hướng tuyển dụng (Công khai) */}
            <Route
                path={ROUTES.HANDBOOK.HOME}
                element={
                    <PublicLayout>
                        <CareerHandbookPage />
                    </PublicLayout>
                }
            />
            <Route
                path={ROUTES.HANDBOOK.DETAIL}
                element={
                    <PublicLayout>
                        <CareerArticleDetailPage />
                    </PublicLayout>
                }
            />
            <Route
                path={ROUTES.HANDBOOK.CATEGORY}
                element={
                    <PublicLayout>
                        <CareerHandbookPage />
                    </PublicLayout>
                }
            />

            {/* Trình tạo CV Online (Yêu cầu đăng nhập ứng viên, standalone layout) */}
            <Route
                path={ROUTES.CV.BUILDER}
                element={
                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                        <CVBuilderPage />
                    </ProtectedRoute>
                }
            />

            {/* Trang việc làm đã ứng tuyển (cần đăng nhập) */}
            <Route
                path={ROUTES.CANDIDATE.APPLIED_JOBS}
                element={
                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                        <CandidateLayout>
                            <AppliedJobs />
                        </CandidateLayout>
                    </ProtectedRoute>
                }
            />

            {/* Trang việc làm yêu thích (cần đăng nhập) */}
            <Route
                path={ROUTES.CANDIDATE.FAVORITE_JOBS}
                element={
                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                        <CandidateLayout>
                            <FavoriteJobs />
                        </CandidateLayout>
                    </ProtectedRoute>
                }
            />

            <Route path={ROUTES.TOOLS.SKILL_ASSESSMENT} element={<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}><CandidateLayout showSidebar={false}><SkillAssessmentPage /></CandidateLayout></ProtectedRoute>} />
            <Route path={ROUTES.TOOLS.CAREER_ORIENTATION} element={<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}><CandidateLayout showSidebar={false}><CareerOrientationPage /></CandidateLayout></ProtectedRoute>} />

            {/* Auth pages - Không cần layout */}
            <Route path={ROUTES.USER.LOGIN} element={<LoginForm />} />
            <Route path={ROUTES.USER.REGISTER} element={<RegisterForm />} />
            <Route path={ROUTES.USER.GOOGLE_CALLBACK} element={<GoogleCallback />} />

            {/* Cổng Nhà Tuyển Dụng (Employer Portal - Standalone Microsite) */}
            <Route path={ROUTES.EMPLOYER_PORTAL.SOLUTIONS} element={<EmployerPortalPage />} />
            <Route path={ROUTES.EMPLOYER_PORTAL.PRICING} element={<EmployerPortalPage />} />
            <Route path={ROUTES.EMPLOYER_PORTAL.CONTACT} element={<EmployerPortalPage />} />
            <Route path={ROUTES.EMPLOYER_PORTAL.SUPPORT} element={<EmployerPortalPage />} />
            <Route path={ROUTES.EMPLOYER_PORTAL.LOGIN} element={<EmployerPortalPage />} />
            <Route path={ROUTES.EMPLOYER_PORTAL.REGISTER} element={<EmployerPortalPage />} />

            {/* TopCV Pro (cần đăng nhập) */}
            <Route
                path={ROUTES.USER.TOPCV_PRO}
                element={
                    <ProtectedRoute allowedRoles={["jobseeker", "candidate", "employer"]}>
                        <CandidateLayout><RegisterPro /></CandidateLayout>
                    </ProtectedRoute>
                }
            />

            {/* Chuyển hướng /employer/* sang giao diện Admin-Dashboard của Nhà tuyển dụng */}
            <Route path="/employer/*" element={<EmployerDashboardRedirect />} />

            {/* 404 - Not Found */}
            <Route
                path="*"
                element={
                    <PublicLayout>
                        <div style={{
                            textAlign: "center",
                            padding: "80px 20px",
                            minHeight: "50vh",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                        }}>
                            <h1 style={{ fontSize: "72px", color: "#00b14f", margin: 0 }}>404</h1>
                            <p style={{ fontSize: "18px", color: "#666", marginTop: "12px" }}>
                                Trang bạn tìm kiếm không tồn tại
                            </p>
                        </div>
                    </PublicLayout>
                }
            />
        </Routes>
    );
};

export default RouterCustom;
