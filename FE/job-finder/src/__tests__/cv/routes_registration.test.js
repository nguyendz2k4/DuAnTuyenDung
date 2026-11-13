import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { ROUTES } from "../../utils/router";
import RouterCustom from "../../router";
import Header from "../../pages/users/theme/header";
import ProtectedRoute from "../../components/common/ProtectedRoute";
import { AuthProvider } from "../../context/AuthContext";
import { FavoriteProvider } from "../../context/FavoriteContext";

// Component to inspect location state after redirection
const RedirectLocationInspector = () => {
    const location = useLocation();
    return (
        <div>
            <div data-testid="current-path">{location.pathname}</div>
            <div data-testid="current-search">{location.search}</div>
            <div data-testid="redirect-to-state">{location.state?.redirectTo || ""}</div>
        </div>
    );
};

describe("Milestone 1 - Route Registration & Navigation Verification", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        localStorage.clear();
    });

    describe("1. Route Constants in utils/router.js", () => {
        test("ROUTES object exports CV constant with TEMPLATES and BUILDER endpoints", () => {
            expect(ROUTES.CV).toBeDefined();
            expect(ROUTES.CV.TEMPLATES).toBe("/cv/templates");
            expect(ROUTES.CV.BUILDER).toBe("/cv/builder");
        });
    });

    describe("2. Header 'Hồ sơ & CV' Dropdown Navigation", () => {
        test("renders 'Hồ sơ & CV' nav item with 3 interactive child links", () => {
            render(
                <MemoryRouter>
                    <AuthProvider>
                        <Header />
                    </AuthProvider>
                </MemoryRouter>
            );

            // Nav Title exists
            const navTitle = screen.getByText((content, element) => {
                return element.tagName.toLowerCase() === "div" && content.includes("Hồ sơ & CV");
            });
            expect(navTitle).toBeInTheDocument();

            // Link 1: Mẫu CV xin việc -> /cv/templates
            const templatesLink = screen.getByText("Mẫu CV xin việc").closest("a");
            expect(templatesLink).toBeInTheDocument();
            expect(templatesLink).toHaveAttribute("href", ROUTES.CV.TEMPLATES);

            // Link 2: Tạo CV online -> /cv/builder
            const builderLink = screen.getByText("Tạo CV online").closest("a");
            expect(builderLink).toBeInTheDocument();
            expect(builderLink).toHaveAttribute("href", ROUTES.CV.BUILDER);

            // Link 3: Quản lý CV đã lưu -> /cv/builder?tab=library
            const libraryLink = screen.getByText("Quản lý CV đã lưu").closest("a");
            expect(libraryLink).toBeInTheDocument();
            expect(libraryLink).toHaveAttribute("href", `${ROUTES.CV.BUILDER}?tab=library`);
        });
    });

    describe("3. Public Route /cv/templates in RouterCustom", () => {
        test("allows public access to /cv/templates and renders within PublicLayout", () => {
            render(
                <MemoryRouter initialEntries={["/cv/templates"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Templates page content is rendered
            expect(screen.getByTestId("cv-templates-page")).toBeInTheDocument();
            expect(screen.getByText(/Kho Mẫu CV Xin Việc/i)).toBeInTheDocument();

            // Wrapped inside PublicLayout (header and footer are rendered)
            expect(screen.getByText(/Hồ sơ & CV/i)).toBeInTheDocument();
            expect(screen.getByText(/Kết nối tài năng - Nâng tầm sự nghiệp khởi nghiệp/i)).toBeInTheDocument();
        });
    });

    describe("4. Protected Route /cv/builder Auth Guard & Query State Preservation", () => {
        test("redirects unauthenticated user to /login and preserves location.search in redirectTo state", () => {
            render(
                <MemoryRouter initialEntries={["/cv/builder?template=harvard&tab=library"]}>
                    <AuthProvider>
                        <Routes>
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="protected-builder">Builder Content</div>
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/login" element={<RedirectLocationInspector />} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Protected content should NOT be rendered
            expect(screen.queryByTestId("protected-builder")).not.toBeInTheDocument();

            // Redirected to /login with full pathname + search preserved
            expect(screen.getByTestId("current-path")).toHaveTextContent("/login");
            expect(screen.getByTestId("redirect-to-state")).toHaveTextContent("/cv/builder?template=harvard&tab=library");
        });

        test("redirects unauthenticated user accessing /cv/builder directly via RouterCustom to login page", () => {
            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Builder page should not be visible
            expect(screen.queryByTestId("cv-builder-page")).not.toBeInTheDocument();

            // LoginForm should be displayed
            expect(screen.getByRole("heading", { name: /Đăng nhập/i })).toBeInTheDocument();
        });

        test("allows authenticated candidate (jobseeker) to access /cv/builder standalone without RightSidebar/Footer", () => {
            localStorage.setItem("token", "fake-token");
            localStorage.setItem("user", JSON.stringify({ id: 101, full_name: "Nguyen Van A", role: "jobseeker" }));

            const { container } = render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // CV Builder page is rendered
            expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
            expect(screen.getByText(/Trình Tạo CV Online/i)).toBeInTheDocument();

            // Standalone layout isolation verification:
            // RightSidebar and Footer must NOT be rendered in builder page
            expect(container.querySelector(".right-sidebar")).toBeNull();
            expect(container.querySelector(".footer")).toBeNull();
            expect(screen.queryByText(/Kết nối tài năng - Nâng tầm sự nghiệp khởi nghiệp/i)).not.toBeInTheDocument();
        });

        test("allows authenticated candidate with role 'candidate' to access /cv/builder", () => {
            localStorage.setItem("token", "fake-token");
            localStorage.setItem("user", JSON.stringify({ id: 102, full_name: "Tran Thi B", role: "candidate" }));

            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
        });

        test("denies employer access to /cv/builder and redirects away from builder", () => {
            localStorage.setItem("token", "fake-token");
            localStorage.setItem("user", JSON.stringify({ id: 201, full_name: "Employer C", role: "employer" }));

            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Builder must NOT be rendered for employers
            expect(screen.queryByTestId("cv-builder-page")).not.toBeInTheDocument();
        });
    });
});
