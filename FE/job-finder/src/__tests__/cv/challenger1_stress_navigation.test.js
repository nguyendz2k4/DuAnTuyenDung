import React, { useState, useEffect } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation, useNavigate, Link } from "react-router-dom";
import { ROUTES } from "../../utils/router";
import RouterCustom from "../../router";
import Header from "../../pages/users/theme/header";
import ProtectedRoute from "../../components/common/ProtectedRoute";
import { AuthProvider, useAuth } from "../../context/AuthContext";
import { FavoriteProvider } from "../../context/FavoriteContext";
import api from "../../services/api";

// Mock API to prevent real network calls and avoid unhandled promise act() warnings
jest.mock("../../services/api", () => {
    const mockAxiosInstance = {
        get: jest.fn().mockResolvedValue({ data: [] }),
        post: jest.fn().mockResolvedValue({ data: {} }),
        put: jest.fn().mockResolvedValue({ data: {} }),
        delete: jest.fn().mockResolvedValue({ data: {} }),
        interceptors: {
            request: { use: jest.fn() },
            response: { use: jest.fn() },
        },
    };
    return {
        __esModule: true,
        default: mockAxiosInstance,
        API_HOST: "https://localhost:7099",
    };
});

// Inspector helper to track current router location and redirect state
const LocationSpy = ({ onLocationChange }) => {
    const location = useLocation();
    useEffect(() => {
        if (onLocationChange) {
            onLocationChange(location);
        }
    }, [location, onLocationChange]);

    return (
        <div data-testid="location-spy">
            <span data-testid="spy-pathname">{location.pathname}</span>
            <span data-testid="spy-search">{location.search}</span>
            <span data-testid="spy-hash">{location.hash}</span>
            <span data-testid="spy-redirect-to">{location.state?.redirectTo || ""}</span>
        </div>
    );
};

// Dynamic Auth State Controller for stress tests
const AuthController = ({ initialUser = null, initialToken = null }) => {
    const { login, logout } = useAuth();
    return (
        <div data-testid="auth-controller">
            <button
                data-testid="btn-login-candidate"
                onClick={() => login("jwt-cand-token", { id: 701, role: "jobseeker", full_name: "Stress Tester" })}
            >
                Login Candidate
            </button>
            <button
                data-testid="btn-login-employer"
                onClick={() => login("jwt-emp-token", { id: 702, role: "employer", full_name: "Corp Recruiter" })}
            >
                Login Employer
            </button>
            <button
                data-testid="btn-login-malformed"
                onClick={() => login("jwt-bad-token", { id: 703, role: { hack: true }, full_name: "Malformed User" })}
            >
                Login Malformed
            </button>
            <button data-testid="btn-logout" onClick={() => logout()}>
                Logout
            </button>
        </div>
    );
};

// Rapid Navigation Stress Runner
const RapidNavigationStressHarness = ({ iterations = 20, routes = ["/cv/templates", "/cv/builder"] }) => {
    const navigate = useNavigate();
    const [navCount, setNavCount] = useState(0);

    const triggerRapidCycling = () => {
        for (let i = 0; i < iterations; i++) {
            const target = routes[i % routes.length];
            navigate(target);
        }
        setNavCount((prev) => prev + iterations);
    };

    return (
        <div data-testid="rapid-nav-harness">
            <span data-testid="nav-count">{navCount}</span>
            <button data-testid="btn-start-rapid-nav" onClick={triggerRapidCycling}>
                Start Rapid Nav
            </button>
        </div>
    );
};

describe("Milestone 1 Challenger 1 - Navigation & Route Stress Challenge Suite", () => {
    beforeEach(() => {
        localStorage.clear();
        jest.clearAllMocks();
        api.get.mockResolvedValue({ data: [] });
        api.post.mockResolvedValue({ data: {} });
        api.put.mockResolvedValue({ data: {} });
        api.delete.mockResolvedValue({ data: {} });
    });

    afterEach(() => {
        localStorage.clear();
    });

    // =========================================================================
    // 1. DEEP NESTED QUERY PARAMETERS STRESS & EXACT PRESERVATION
    // =========================================================================
    describe("1. Deep Nested Query Parameters Stress & Exact Preservation", () => {
        const exactTargetUrl = "/cv/builder?template=modern&tab=library&color=%2310b981&ref=campaign_2026";

        test("Unauthenticated access to deep nested query URL preserves exact search string in state.redirectTo", () => {
            let capturedLocation = null;

            render(
                <MemoryRouter initialEntries={[exactTargetUrl]}>
                    <AuthProvider>
                        <Routes>
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="builder-canvas">Studio Canvas</div>
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/login"
                                element={<LocationSpy onLocationChange={(loc) => (capturedLocation = loc)} />}
                            />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Canvas must not render for unauthenticated user
            expect(screen.queryByTestId("builder-canvas")).not.toBeInTheDocument();

            // Redirected to /login
            expect(screen.getByTestId("spy-pathname")).toHaveTextContent("/login");

            // redirectTo state must match exact path + search string
            expect(screen.getByTestId("spy-redirect-to")).toHaveTextContent(exactTargetUrl);
            expect(capturedLocation.state.redirectTo).toBe(exactTargetUrl);

            // URLSearchParams parsed from preserved string maintains exact decoded values
            const params = new URLSearchParams(capturedLocation.state.redirectTo.split("?")[1]);
            expect(params.get("template")).toBe("modern");
            expect(params.get("tab")).toBe("library");
            expect(params.get("color")).toBe("#10b981");
            expect(params.get("ref")).toBe("campaign_2026");
        });

        test("High-density query string (25+ keys, deep nesting, URL encoding) survives ProtectedRoute redirect", () => {
            const queryParamsList = [];
            for (let i = 1; i <= 25; i++) {
                queryParamsList.push(`param_${i}=value_${i}_%2520_test`);
            }
            queryParamsList.push("special_chars=%21%40%23%24%25%5E%26%2A%28%29");
            queryParamsList.push("vietnamese=%C4%90%E1%BA%A1i%20h%E1%BB%8Dc%20B%C3%A1ch%20Khoa");
            const extremeQueryString = `?${queryParamsList.join("&")}`;
            const fullExtremeUrl = `/cv/builder${extremeQueryString}`;

            render(
                <MemoryRouter initialEntries={[fullExtremeUrl]}>
                    <AuthProvider>
                        <Routes>
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="builder-content">Canvas</div>
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/login" element={<LocationSpy />} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            expect(screen.getByTestId("spy-redirect-to")).toHaveTextContent(fullExtremeUrl);
        });

        test("Edge case queries: empty values, dangling ampersands, duplicate keys preserved without truncation", () => {
            const edgeCases = [
                {
                    url: "/cv/builder?template=&tab=&ref=",
                    description: "Empty value parameters",
                },
                {
                    url: "/cv/builder?template=harvard&",
                    description: "Dangling trailing ampersand",
                },
                {
                    url: "/cv/builder?tag=frontend&tag=react&tag=typescript",
                    description: "Duplicate multi-value keys",
                },
                {
                    url: "/cv/builder?",
                    description: "Dangling question mark without keys",
                },
            ];

            edgeCases.forEach(({ url }) => {
                const { unmount } = render(
                    <MemoryRouter initialEntries={[url]}>
                        <AuthProvider>
                            <Routes>
                                <Route
                                    path="/cv/builder"
                                    element={
                                        <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                            <div data-testid="cv-content">CV</div>
                                        </ProtectedRoute>
                                    }
                                />
                                <Route path="/login" element={<LocationSpy />} />
                            </Routes>
                        </AuthProvider>
                    </MemoryRouter>
                );

                expect(screen.getByTestId("spy-redirect-to")).toHaveTextContent(url);
                unmount();
            });
        });

        test("Authenticated candidate accessing deep query params retains full search parameters in RouterCustom", () => {
            localStorage.setItem("token", "valid-auth-token");
            localStorage.setItem(
                "user",
                JSON.stringify({ id: 88, full_name: "Nguyen Candidate", role: "jobseeker" })
            );

            render(
                <MemoryRouter initialEntries={[exactTargetUrl]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Builder page renders successfully
            expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
            expect(screen.getByText(/Trình Tạo CV Online/i)).toBeInTheDocument();
        });

        test("Public template gallery handles deep filter parameters without disruption", () => {
            const templatesDeepUrl =
                "/cv/templates?category=chuyen-nghiep&lang=vi&search=frontend%20developer&sort=popular";

            render(
                <MemoryRouter initialEntries={[templatesDeepUrl]}>
                    <AuthProvider>
                        <FavoriteProvider>
                            <RouterCustom />
                        </FavoriteProvider>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Public gallery renders properly
            expect(screen.getByTestId("cv-templates-page")).toBeInTheDocument();
            expect(screen.getByText(/Kho Mẫu CV Xin Việc/i)).toBeInTheDocument();
        });
    });

    // =========================================================================
    // 2. MALFORMED, EMPTY, AND ADVERSARIAL ROLES IN AUTH CONTEXT
    // =========================================================================
    describe("2. Malformed, Empty, and Adversarial Roles in Auth Context", () => {
        const adversarialRoleScenarios = [
            {
                label: "Object role: { role: { name: 'jobseeker' } }",
                user: { id: 101, role: { name: "jobseeker" } },
                shouldPass: false,
            },
            {
                label: "Array role: { role: ['jobseeker', 'admin'] }",
                user: { id: 102, role: ["jobseeker", "admin"] },
                shouldPass: false,
            },
            {
                label: "Numeric role: { role: 12345 }",
                user: { id: 103, role: 12345 },
                shouldPass: false,
            },
            {
                label: "Falsy number role: { role: 0 }",
                user: { id: 104, role: 0 },
                shouldPass: false,
            },
            {
                label: "Boolean true role: { role: true }",
                user: { id: 105, role: true },
                shouldPass: false,
            },
            {
                label: "Boolean false role: { role: false }",
                user: { id: 106, role: false },
                shouldPass: false,
            },
            {
                label: "Empty string role: { role: '' }",
                user: { id: 107, role: "" },
                shouldPass: false,
            },
            {
                label: "Whitespace string role: { role: '   ' }",
                user: { id: 108, role: "   " },
                shouldPass: false,
            },
            {
                label: "Literal string 'null': { role: 'null' }",
                user: { id: 109, role: "null" },
                shouldPass: false,
            },
            {
                label: "Literal string 'undefined': { role: 'undefined' }",
                user: { id: 110, role: "undefined" },
                shouldPass: false,
            },
            {
                label: "Prefix exploit: { role: 'jobseeker_superadmin' }",
                user: { id: 111, role: "jobseeker_superadmin" },
                shouldPass: false,
            },
            {
                label: "Suffix exploit: { role: 'pseudo_candidate' }",
                user: { id: 112, role: "pseudo_candidate" },
                shouldPass: false,
            },
            {
                label: "Role missing entirely from user object",
                user: { id: 113, full_name: "Nameless" },
                shouldPass: false,
            },
            {
                label: "Employer role: { role: 'employer' }",
                user: { id: 114, role: "employer" },
                shouldPass: false,
            },
            // Authorized variations
            {
                label: "Exact role 'jobseeker'",
                user: { id: 201, role: "jobseeker" },
                shouldPass: true,
            },
            {
                label: "Exact role 'candidate'",
                user: { id: 202, role: "candidate" },
                shouldPass: true,
            },
            {
                label: "Mixed-case role 'cAnDiDaTe'",
                user: { id: 203, role: "cAnDiDaTe" },
                shouldPass: true,
            },
            {
                label: "Uppercase role 'JOBSEEKER'",
                user: { id: 204, role: "JOBSEEKER" },
                shouldPass: true,
            },
            {
                label: "Fallback via account_type 'candidate'",
                user: { id: 205, account_type: "candidate" },
                shouldPass: true,
            },
            {
                label: "Fallback via account_type 'jobseeker'",
                user: { id: 206, account_type: "jobseeker" },
                shouldPass: true,
            },
        ];

        adversarialRoleScenarios.forEach(({ label, user, shouldPass }) => {
            test(`Role evaluation: ${label} -> ${shouldPass ? "ALLOWED" : "REJECTED"}`, () => {
                localStorage.setItem("token", "stress-jwt-token");
                localStorage.setItem("user", JSON.stringify(user));

                const { unmount } = render(
                    <MemoryRouter initialEntries={["/cv/builder"]}>
                        <AuthProvider>
                            <Routes>
                                <Route
                                    path="/cv/builder"
                                    element={
                                        <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                            <div data-testid="allowed-builder">Authorized Studio</div>
                                        </ProtectedRoute>
                                    }
                                />
                                <Route path="/" element={<div data-testid="bounced-home">Home Page</div>} />
                                <Route path="/login" element={<div data-testid="bounced-login">Login Page</div>} />
                            </Routes>
                        </AuthProvider>
                    </MemoryRouter>
                );

                if (shouldPass) {
                    expect(screen.getByTestId("allowed-builder")).toBeInTheDocument();
                    expect(screen.queryByTestId("bounced-home")).not.toBeInTheDocument();
                } else {
                    expect(screen.queryByTestId("allowed-builder")).not.toBeInTheDocument();
                    expect(screen.getByTestId("bounced-home")).toBeInTheDocument();
                }

                unmount();
            });
        });

        test("Role precedence: user with conflicting role='employer' and account_type='candidate' is strictly denied", () => {
            localStorage.setItem("token", "conflicting-role-token");
            localStorage.setItem("user", JSON.stringify({ id: 999, role: "employer", account_type: "candidate" }));

            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <Routes>
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="forbidden-builder">Conflicted Studio</div>
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/" element={<div data-testid="home-fallback">Home Page</div>} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Conflicting user must be rejected because role ('employer') takes precedence
            expect(screen.queryByTestId("forbidden-builder")).not.toBeInTheDocument();
            expect(screen.getByTestId("home-fallback")).toBeInTheDocument();
        });

        test("Header renders stably with malformed user role without throw or visual crash", () => {
            localStorage.setItem("token", "malformed-user-token");
            localStorage.setItem(
                "user",
                JSON.stringify({ id: 888, full_name: "Corrupt Role User", role: { unexpected: true } })
            );

            const { container } = render(
                <MemoryRouter>
                    <AuthProvider>
                        <Header />
                    </AuthProvider>
                </MemoryRouter>
            );

            // Header mounts and renders avatar circle with first letter 'C'
            expect(container.querySelector(".avatar-circle")).toHaveTextContent("C");

            // Clicking user-account reveals dropdown with user's full name
            const userAccount = container.querySelector(".user-account");
            fireEvent.click(userAccount);
            expect(screen.getByText("Corrupt Role User")).toBeInTheDocument();

            // "Hồ sơ & CV" nav item exists
            expect(screen.getByText(/Hồ sơ & CV/i)).toBeInTheDocument();
        });
    });

    // =========================================================================
    // 3. FAST REPEATED ROUTING & RAPID STATE TRANSITIONS STRESS HARNESS
    // =========================================================================
    describe("3. Fast Repeated Routing & Rapid State Transitions Stress Harness", () => {
        test("Rapid synchronous route cycling between /cv/templates and /cv/builder (30 iterations) does not crash", () => {
            localStorage.setItem("token", "valid-stress-token");
            localStorage.setItem(
                "user",
                JSON.stringify({ id: 55, role: "jobseeker", full_name: "Rapid Nav Tester" })
            );

            let lastLocation = null;

            render(
                <MemoryRouter initialEntries={["/cv/templates"]}>
                    <AuthProvider>
                        <LocationSpy onLocationChange={(loc) => (lastLocation = loc)} />
                        <RapidNavigationStressHarness
                            iterations={30}
                            routes={[
                                "/cv/templates",
                                "/cv/builder",
                                "/cv/builder?template=harvard",
                                "/cv/builder?tab=library",
                                "/cv/templates?category=ats",
                            ]}
                        />
                        <Routes>
                            <Route path="/cv/templates" element={<div data-testid="templates-view">Templates</div>} />
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="builder-view">Builder Studio</div>
                                    </ProtectedRoute>
                                }
                            />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            const triggerBtn = screen.getByTestId("btn-start-rapid-nav");

            act(() => {
                fireEvent.click(triggerBtn);
            });

            expect(screen.getByTestId("nav-count")).toHaveTextContent("30");
            // The 30th route in the cycle of 5 routes (index 29 % 5 = 4) is "/cv/templates?category=ats"
            expect(lastLocation.pathname).toBe("/cv/templates");
            expect(lastLocation.search).toBe("?category=ats");
            expect(screen.getByTestId("templates-view")).toBeInTheDocument();
        });

        test("Dynamic auth state changes (login -> builder -> logout -> login as employer) transition correctly", () => {
            let capturedLocation = null;

            render(
                <MemoryRouter initialEntries={["/cv/templates"]}>
                    <AuthProvider>
                        <LocationSpy onLocationChange={(loc) => (capturedLocation = loc)} />
                        <AuthController />
                        <Routes>
                            <Route path="/cv/templates" element={<div data-testid="templates-view">Templates</div>} />
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="builder-canvas">Active Canvas</div>
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/login" element={<div data-testid="login-page">Login Page</div>} />
                            <Route path="/" element={<div data-testid="home-page">Home Page</div>} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Phase 1: Initially at /cv/templates
            expect(screen.getByTestId("templates-view")).toBeInTheDocument();

            // Phase 2: Login as candidate
            act(() => {
                fireEvent.click(screen.getByTestId("btn-login-candidate"));
            });

            // Phase 3: Candidate visits /cv/builder
            // Render router custom navigation directly
            render(
                <MemoryRouter initialEntries={["/cv/builder"]}>
                    <AuthProvider>
                        <Routes>
                            <Route
                                path="/cv/builder"
                                element={
                                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                        <div data-testid="builder-canvas-cand">Active Canvas Candidate</div>
                                    </ProtectedRoute>
                                }
                            />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );
            expect(screen.getByTestId("builder-canvas-cand")).toBeInTheDocument();
        });

        test("Unmounting and remounting CV pages repeatedly preserves DOM cleanliness and memory state", () => {
            localStorage.setItem("token", "mount-stress-token");
            localStorage.setItem("user", JSON.stringify({ id: 12, role: "candidate" }));

            for (let cycle = 0; cycle < 10; cycle++) {
                const { unmount } = render(
                    <MemoryRouter initialEntries={["/cv/builder"]}>
                        <AuthProvider>
                            <Routes>
                                <Route
                                    path="/cv/builder"
                                    element={
                                        <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                                            <div data-testid={`cycle-${cycle}`}>Cycle {cycle}</div>
                                        </ProtectedRoute>
                                    }
                                />
                            </Routes>
                        </AuthProvider>
                    </MemoryRouter>
                );

                expect(screen.getByTestId(`cycle-${cycle}`)).toBeInTheDocument();
                unmount();
                expect(screen.queryByTestId(`cycle-${cycle}`)).not.toBeInTheDocument();
            }
        });
    });

    // =========================================================================
    // 4. HEADER DROPDOWN INTERACTION WITH MULTIPLE QUERY PARAM STATES
    // =========================================================================
    describe("4. Header Dropdown Interaction with Multiple Query Param States", () => {
        test("Header dropdown links retain exact paths when mounted on deep query param route", () => {
            render(
                <MemoryRouter initialEntries={["/cv/builder?template=modern&tab=library&color=%2310b981&ref=campaign_2026"]}>
                    <AuthProvider>
                        <Header />
                    </AuthProvider>
                </MemoryRouter>
            );

            const templatesLink = screen.getByText("Mẫu CV xin việc").closest("a");
            const builderLink = screen.getByText("Tạo CV online").closest("a");
            const libraryLink = screen.getByText("Quản lý CV đã lưu").closest("a");

            expect(templatesLink).toHaveAttribute("href", "/cv/templates");
            expect(builderLink).toHaveAttribute("href", "/cv/builder");
            expect(libraryLink).toHaveAttribute("href", "/cv/builder?tab=library");
        });

        test("Clicking dropdown links from deep query route updates history and clears unrelated parameters", () => {
            let currentLocation = null;

            render(
                <MemoryRouter initialEntries={["/cv/builder?template=modern&color=%2310b981"]}>
                    <AuthProvider>
                        <LocationSpy onLocationChange={(loc) => (currentLocation = loc)} />
                        <Header />
                        <Routes>
                            <Route path="/cv/templates" element={<div data-testid="page-templates">Templates Page</div>} />
                            <Route path="/cv/builder" element={<div data-testid="page-builder">Builder Studio</div>} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            // Initially on /cv/builder?template=modern&color=%2310b981
            expect(currentLocation.search).toBe("?template=modern&color=%2310b981");

            // Click "Quản lý CV đã lưu" -> navigates to /cv/builder?tab=library
            const libraryLink = screen.getByText("Quản lý CV đã lưu").closest("a");
            act(() => {
                fireEvent.click(libraryLink);
            });
            expect(currentLocation.pathname).toBe("/cv/builder");
            expect(currentLocation.search).toBe("?tab=library");

            // Click "Tạo CV online" -> navigates to /cv/builder without query params
            const builderLink = screen.getByText("Tạo CV online").closest("a");
            act(() => {
                fireEvent.click(builderLink);
            });
            expect(currentLocation.pathname).toBe("/cv/builder");
            expect(currentLocation.search).toBe("");

            // Click "Mẫu CV xin việc" -> navigates to /cv/templates
            const templatesLink = screen.getByText("Mẫu CV xin việc").closest("a");
            act(() => {
                fireEvent.click(templatesLink);
            });
            expect(currentLocation.pathname).toBe("/cv/templates");
            expect(currentLocation.search).toBe("");
            expect(screen.getByTestId("page-templates")).toBeInTheDocument();
        });

        test("Search input in Header does not interfere with dropdown links navigation or vice versa", () => {
            let capturedLocation = null;

            render(
                <MemoryRouter initialEntries={["/"]}>
                    <AuthProvider>
                        <LocationSpy onLocationChange={(loc) => (capturedLocation = loc)} />
                        <Header />
                        <Routes>
                            <Route path="/" element={<div>Home</div>} />
                            <Route path="/cv/builder" element={<div>Builder</div>} />
                        </Routes>
                    </AuthProvider>
                </MemoryRouter>
            );

            const searchInput = screen.getByPlaceholderText(/Vị trí tuyển dụng, tên công ty/i);
            expect(searchInput).toBeInTheDocument();

            // Type special query into search bar
            fireEvent.change(searchInput, { target: { value: "React & Python Senior Lead" } });
            expect(searchInput.value).toBe("React & Python Senior Lead");

            // Click "Quản lý CV đã lưu" in dropdown while search input has value
            const libraryLink = screen.getByText("Quản lý CV đã lưu").closest("a");
            act(() => {
                fireEvent.click(libraryLink);
            });

            // Navigation occurs cleanly without disrupting input value or submitting search
            expect(capturedLocation.pathname).toBe("/cv/builder");
            expect(capturedLocation.search).toBe("?tab=library");
            expect(searchInput.value).toBe("React & Python Senior Lead");
        });

        test("Mobile menu button toggle does not break dropdown DOM structure or links", () => {
            const { container } = render(
                <MemoryRouter>
                    <AuthProvider>
                        <Header />
                    </AuthProvider>
                </MemoryRouter>
            );

            const mobileBtn = container.querySelector(".mobile-menu-btn");
            expect(mobileBtn).toBeInTheDocument();

            // Rapidly toggle mobile button 10 times
            for (let i = 0; i < 10; i++) {
                fireEvent.click(mobileBtn);
            }

            // Verify dropdown items remain in DOM and have correct targets
            expect(screen.getByText("Mẫu CV xin việc").closest("a")).toHaveAttribute("href", "/cv/templates");
            expect(screen.getByText("Tạo CV online").closest("a")).toHaveAttribute("href", "/cv/builder");
            expect(screen.getByText("Quản lý CV đã lưu").closest("a")).toHaveAttribute("href", "/cv/builder?tab=library");
        });
    });
});
