import React from "react";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { ROUTES } from "../../utils/router";
import RouterCustom from "../../router";
import Header from "../../pages/users/theme/header";
import ProtectedRoute from "../../components/common/ProtectedRoute";
import { AuthProvider, useAuth } from "../../context/AuthContext";
import { FavoriteProvider } from "../../context/FavoriteContext";

// Test inspector component to inspect current location and redirect state
const LocationInspector = () => {
    const location = useLocation();
    return (
        <div data-testid="location-inspector">
            <span data-testid="inspector-pathname">{location.pathname}</span>
            <span data-testid="inspector-search">{location.search}</span>
            <span data-testid="inspector-redirect-to">{location.state?.redirectTo || ""}</span>
        </div>
    );
};

// Component that logs in and navigates to target path
const DynamicLoginAndNavigate = ({ token, user, targetPath }) => {
    const { login } = useAuth();
    const [loggedIn, setLoggedIn] = React.useState(false);

    React.useEffect(() => {
        login(token, user);
        setLoggedIn(true);
    }, [login, token, user]);

    if (!loggedIn) return <div>Logging in...</div>;
    return (
        <MemoryRouter initialEntries={[targetPath]}>
            <FavoriteProvider>
                <RouterCustom />
            </FavoriteProvider>
        </MemoryRouter>
    );
};

describe("Milestone 1 Challenger 2 - Security & Role Boundary Challenge Suite", () => {
    beforeEach(() => {
        localStorage.clear();
        jest.clearAllMocks();
    });

    afterEach(() => {
        localStorage.clear();
    });

    // =========================================================================
    // 1. UNAUTHENTICATED REDIRECTION & TAMPER RESISTANCE
    // =========================================================================
    describe("1. Unauthenticated Redirection & Tamper Resistance", () => {
        const unauthScenarios = [
            {
                name: "Clean state with zero localStorage items",
                setup: () => {},
            },
            {
                name: "Token is empty string and user is null",
                setup: () => {
                    localStorage.setItem("token", "");
                },
            },
            {
                name: "Token exists but user is null/missing",
                setup: () => {
                    localStorage.setItem("token", "orphan-valid-token-xyz");
                },
            },
            {
                name: "User object exists in localStorage but token is null/missing",
                setup: () => {
                    localStorage.setItem("user", JSON.stringify({ id: 999, role: "candidate" }));
                },
            },
            {
                name: "Corrupted non-JSON string in localStorage user item",
                setup: () => {
                    localStorage.setItem("token", "some-token");
                    localStorage.setItem("user", "{ corrupted_json_syntax");
                },
            },
        ];

        unauthScenarios.forEach(({ name, setup }) => {
            test(`Blocks access to /cv/builder under scenario: ${name}`, () => {
                setup();

                render(
                    <MemoryRouter initialEntries={["/cv/builder"]}>
                        <AuthProvider>
                            <FavoriteProvider>
                                <RouterCustom />
                            </FavoriteProvider>
                        </AuthProvider>
                    </MemoryRouter>
                );

                // Builder canvas must never be visible
                expect(screen.queryByTestId("cv-builder-page")).not.toBeInTheDocument();
                expect(screen.queryByText(/Trình Tạo CV Online/i)).not.toBeInTheDocument();

                // Must display login form
                expect(screen.getByRole("heading", { name: /Đăng nhập/i })).toBeInTheDocument();
            });
        });

        test("Redirects to /login and preserves full query search string including special chars", () => {
            const complexQuery = "?template=ats&tab=library&ref=google%20search&role=dev&tag=react%2Bnode";

            render(
                <MemoryRouter initialEntries={[`/cv/builder${complexQuery}`]}>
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
                            <Route path="/login" element={<LocationInspector />} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            expect(screen.queryByTestId("protected-builder")).not.toBeInTheDocument();
            expect(screen.getByTestId("inspector-pathname")).toHaveTextContent("/login");
            expect(screen.getByTestId("inspector-redirect-to")).toHaveTextContent(`/cv/builder${complexQuery}`);
        });

        test("Unauthenticated redirect does not leak child component state or render tree", () => {
            let leakedState = false;
            const SensitiveComponent = () => {
                leakedState = true;
                return <div data-testid="sensitive-leak">Sensitive Data</div>;
            };

            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <Routes>
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <SensitiveComponent />
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/login" element={<div>Login Page</div>} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            expect(leakedState).toBe(false);
            expect(screen.queryByTestId("sensitive-leak")).not.toBeInTheDocument();
        });
    });

    // =========================================================================
    // 2. EMPLOYER & UNAUTHORIZED ROLE REJECTION
    // =========================================================================
    describe("2. Employer & Unauthorized Role Rejection", () => {
        const unauthorizedRoles = [
            { label: "Employer (lowercase)", user: { id: 201, role: "employer" } },
            { label: "Employer (uppercase)", user: { id: 202, role: "EMPLOYER" } },
            { label: "Employer (capitalized)", user: { id: 203, role: "Employer" } },
            { label: "Employer via account_type", user: { id: 204, account_type: "employer" } },
            { label: "Admin role", user: { id: 301, role: "admin" } },
            { label: "Recruiter role", user: { id: 302, role: "recruiter" } },
            { label: "Guest role", user: { id: 303, role: "guest" } },
            { label: "Empty string role", user: { id: 304, role: "" } },
            { label: "Unknown arbitrary role", user: { id: 305, role: "hacker" } },
            { label: "Prefix attack ('jobseeker_fake')", user: { id: 306, role: "jobseeker_fake" } },
            { label: "Prefix attack ('candidate_unauthorized')", user: { id: 307, role: "candidate_unauthorized" } },
        ];

        unauthorizedRoles.forEach(({ label, user }) => {
            test(`Strictly rejects access to /cv/builder for: ${label}`, () => {
                localStorage.setItem("token", "authenticated-jwt-token");
                localStorage.setItem("user", JSON.stringify(user));

                render(
                    <MemoryRouter initialEntries={["/cv/builder"]}>
                        <AuthProvider>
                            <Routes>
                                <Route
                                    path="/cv/builder"
                                    element={
                                        <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                            <div data-testid="forbidden-builder">Forbidden Builder</div>
                                        </ProtectedRoute>
                                    }
                                />
                                <Route path="/" element={<LocationInspector />} />
                            </Routes>
                        </AuthProvider>
                    </MemoryRouter>
                );

                // Must NOT render builder
                expect(screen.queryByTestId("forbidden-builder")).not.toBeInTheDocument();

                // Must redirect unauthorized roles to home ("/")
                expect(screen.getByTestId("inspector-pathname")).toHaveTextContent("/");
            });
        });

        test("Employer accessing /cv/builder via full RouterCustom is bounced to Home", () => {
            localStorage.setItem("token", "valid-employer-token");
            localStorage.setItem("user", JSON.stringify({ id: 501, role: "employer", full_name: "Cong Ty XYZ" }));

            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Builder page is blocked
            expect(screen.queryByTestId("cv-builder-page")).not.toBeInTheDocument();
            // User is at HomePage with employer branding
            expect(screen.getByText(/Khu vực tuyển dụng/i)).toBeInTheDocument();
        });
    });

    // =========================================================================
    // 3. CANDIDATE / JOBSEEKER STRICT AUTHORIZATION
    // =========================================================================
    describe("3. Candidate / Jobseeker Strict Authorization", () => {
        const authorizedProfiles = [
            { label: "role: 'jobseeker'", user: { id: 1, role: "jobseeker" } },
            { label: "role: 'candidate'", user: { id: 2, role: "candidate" } },
            { label: "role: 'JobSeeker' (Title Case)", user: { id: 3, role: "JobSeeker" } },
            { label: "role: 'JOBSEEKER' (All Caps)", user: { id: 4, role: "JOBSEEKER" } },
            { label: "role: 'Candidate' (Title Case)", user: { id: 5, role: "Candidate" } },
            { label: "role: 'CANDIDATE' (All Caps)", user: { id: 6, role: "CANDIDATE" } },
            { label: "account_type: 'jobseeker'", user: { id: 7, account_type: "jobseeker" } },
            { label: "account_type: 'candidate'", user: { id: 8, account_type: "candidate" } },
            { label: "account_type: 'JobSeeker'", user: { id: 9, account_type: "JobSeeker" } },
        ];

        authorizedProfiles.forEach(({ label, user }) => {
            test(`Grants authorized access to /cv/builder for: ${label}`, () => {
                localStorage.setItem("token", "valid-user-token");
                localStorage.setItem("user", JSON.stringify({ ...user, full_name: "Nguyen Candidate" }));

                render(
                    <MemoryRouter initialEntries={["/cv/builder"]}>
                        <AuthProvider>
                            <FavoriteProvider>
                                <RouterCustom />
                            </FavoriteProvider>
                        </AuthProvider>
                    </MemoryRouter>
                );

                // Builder page must be rendered
                expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
                expect(screen.getByText(/Trình Tạo CV Online/i)).toBeInTheDocument();
            });
        });

        test("Authorizes candidate dynamically logged in via AuthContext.login() and navigates to /cv/builder", () => {
            render(
                <AuthProvider>
                    <DynamicLoginAndNavigate
                        token="jwt-dynamic-token"
                        user={{ id: 99, accountType: "jobseeker", name: "Dynamic User" }}
                        targetPath="/cv/builder"
                    />
                </AuthProvider>
            );

            expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
            expect(screen.getByText(/Trình Tạo CV Online/i)).toBeInTheDocument();
        });
    });

    // =========================================================================
    // 4. HEADER DROPDOWN CHILD LINKS & DEAD LINK VERIFICATION
    // =========================================================================
    describe("4. Header Dropdown Child Links & Dead Link Verification", () => {
        test("Header dropdown contains all 3 required links with exact titles and valid URLs", () => {
            render(
                <MemoryRouter>
                    <AuthProvider>
                        <Header />
                    </AuthProvider>
                </MemoryRouter>
            );

            // 1. Mẫu CV xin việc -> /cv/templates
            const templatesLink = screen.getByText("Mẫu CV xin việc").closest("a");
            expect(templatesLink).toBeInTheDocument();
            expect(templatesLink).toHaveAttribute("href", "/cv/templates");
            expect(templatesLink).toHaveAttribute("href", ROUTES.CV.TEMPLATES);

            // 2. Tạo CV online -> /cv/builder
            const builderLink = screen.getByText("Tạo CV online").closest("a");
            expect(builderLink).toBeInTheDocument();
            expect(builderLink).toHaveAttribute("href", "/cv/builder");
            expect(builderLink).toHaveAttribute("href", ROUTES.CV.BUILDER);

            // 3. Quản lý CV đã lưu -> /cv/builder?tab=library
            const libraryLink = screen.getByText("Quản lý CV đã lưu").closest("a");
            expect(libraryLink).toBeInTheDocument();
            expect(libraryLink).toHaveAttribute("href", "/cv/builder?tab=library");
            expect(libraryLink).toHaveAttribute("href", `${ROUTES.CV.BUILDER}?tab=library`);
        });

        test("Verifies zero dead links: All 3 dropdown targets resolve to valid endpoints in RouterCustom", () => {
            // Test 1: /cv/templates resolves to CVTemplatesPage (not 404)
            const { unmount: unmount1 } = render(
                <MemoryRouter initialEntries={["/cv/templates"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );
            expect(screen.getByTestId("cv-templates-page")).toBeInTheDocument();
            expect(screen.queryByText(/404/)).not.toBeInTheDocument();
            unmount1();

            // Test 2: /cv/builder resolves to CVBuilderPage for candidate (not 404)
            localStorage.setItem("token", "valid-token");
            localStorage.setItem("user", JSON.stringify({ id: 1, role: "candidate" }));

            const { unmount: unmount2 } = render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );
            expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
            expect(screen.queryByText(/404/)).not.toBeInTheDocument();
            unmount2();

            // Test 3: /cv/builder?tab=library resolves to CVBuilderPage for candidate (not 404)
            const { unmount: unmount3 } = render(
                <MemoryRouter initialEntries={["/cv/builder?tab=library"]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );
            expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
            expect(screen.queryByText(/404/)).not.toBeInTheDocument();
            unmount3();
        });

        test("Header dropdown structure has exactly 3 items and maintains integrity across user roles", () => {
            const roleTestCases = [
                { role: null, label: "Unauthenticated" },
                { role: "candidate", label: "Candidate" },
                { role: "employer", label: "Employer" },
            ];

            roleTestCases.forEach(({ role }) => {
                if (role) {
                    localStorage.setItem("token", "dummy-jwt");
                    localStorage.setItem("user", JSON.stringify({ id: 10, role, full_name: "Test User" }));
                } else {
                    localStorage.clear();
                }

                const { container, unmount } = render(
                    <MemoryRouter>
                        <AuthProvider>
                            <Header />
                        </AuthProvider>
                    </MemoryRouter>
                );

                const cvNavItems = Array.from(container.querySelectorAll(".nav-item")).filter(
                    (el) => el.querySelector(".nav-title")?.textContent.includes("Hồ sơ & CV")
                );
                expect(cvNavItems.length).toBe(1);

                const dropdownLinks = cvNavItems[0].querySelectorAll(".dropdown-menu .dropdown-item");
                expect(dropdownLinks.length).toBe(3);

                const hrefs = Array.from(dropdownLinks).map((a) => a.getAttribute("href"));
                expect(hrefs).toEqual([
                    "/cv/templates",
                    "/cv/builder",
                    "/cv/builder?tab=library",
                ]);

                unmount();
            });
        });
    });
});
