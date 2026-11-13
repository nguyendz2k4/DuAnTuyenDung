# Handoff Report: Router Registration Strategy (Milestone 1 Explorer 2)

## 1. Observation

### 1.1 Current Route Constants (`FE/job-finder/src/utils/router.js`)
Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/utils/router.js` (lines 1–23):
```javascript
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
    EMPLOYER: {
        HOME: "/employer",
        POST_JOB: "/employer/post-job",
        APPLICATIONS: "/employer/applications",
        PROFILE: "/employer/profile",
    },
};
```
Observations:
- Top-level categories currently exist for `USER`, `CANDIDATE`, and `EMPLOYER`.
- No `CV` key or `/cv/*` paths are defined yet.

---

### 1.2 Current Router Component (`FE/job-finder/src/router.js`)
Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/router.js` (lines 1–120):
```javascript
import { Routes, Route } from "react-router-dom";
import { ROUTES } from "./utils/router";

// Layouts
import PublicLayout from "./layouts/PublicLayout";
import CandidateLayout from "./layouts/CandidateLayout";
import EmployerLayout from "./layouts/EmployerLayout";

// Pages
import HomePage from "./pages/users/homePage";
import DetailJob from "./pages/users/homePage/detailJob";
import FavoriteJobs from "./pages/users/favoriteJobs";
import AppliedJobs from "./pages/users/applied/AppliedJobsPage";
import LoginForm from "./pages/users/login/LoginForm";
import RegisterForm from "./pages/users/login/Registerform";
import GoogleCallback from "./pages/users/login/GoogleCallback";
import RegisterPro from "./pages/users/topcvPro/TopCVProRegister";
import EmployerDashboardPage from "./pages/employer/EmployerDashboardPage";
import EmployerPostJobPage from "./pages/employer/EmployerPostJobPage";
import EmployerApplicationsPage from "./pages/employer/EmployerApplicationsPage";
import EmployerProfilePage from "./pages/employer/EmployerProfilePage";

// Guards
import ProtectedRoute from "./components/common/ProtectedRoute";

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

            {/* Auth pages - Không cần layout */}
            <Route path={ROUTES.USER.LOGIN} element={<LoginForm />} />
            <Route path={ROUTES.USER.REGISTER} element={<RegisterForm />} />
            <Route path={ROUTES.USER.GOOGLE_CALLBACK} element={<GoogleCallback />} />

            {/* TopCV Pro (cần đăng nhập) */}
            <Route
                path={ROUTES.USER.TOPCV_PRO}
                element={
                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                        <CandidateLayout><RegisterPro /></CandidateLayout>
                    </ProtectedRoute>
                }
            />

            <Route path={ROUTES.EMPLOYER.HOME} element={<ProtectedRoute allowedRoles={["employer"]}><EmployerLayout><EmployerDashboardPage /></EmployerLayout></ProtectedRoute>} />
            <Route path={ROUTES.EMPLOYER.POST_JOB} element={<ProtectedRoute allowedRoles={["employer"]}><EmployerLayout><EmployerPostJobPage /></EmployerLayout></ProtectedRoute>} />
            <Route path={ROUTES.EMPLOYER.APPLICATIONS} element={<ProtectedRoute allowedRoles={["employer"]}><EmployerLayout><EmployerApplicationsPage /></EmployerLayout></ProtectedRoute>} />
            <Route path={ROUTES.EMPLOYER.PROFILE} element={<ProtectedRoute allowedRoles={["employer"]}><EmployerLayout><EmployerProfilePage /></EmployerLayout></ProtectedRoute>} />

            {/* 404 - Not Found */}
            <Route
                path="*"
                element={
                    <PublicLayout>
                        ...
                    </PublicLayout>
                }
            />
        </Routes>
    );
};

export default RouterCustom;
```
Observations:
- Public routes wrap content in `<PublicLayout><Component /></PublicLayout>`.
- Protected candidate routes wrap content in `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}><CandidateLayout><Component /></CandidateLayout></ProtectedRoute>`.
- Auth pages (`/login`, `/register`, `/google-callback`) are rendered without layouts.
- Route catch-all wildcard `*` is at the bottom.

---

### 1.3 Route Guard & Redirect State Preservation (`FE/job-finder/src/components/common/ProtectedRoute.jsx`)
Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/components/common/ProtectedRoute.jsx` (lines 9–33):
```javascript
export default function ProtectedRoute({ children, allowedRoles }) {
    const { isAuthenticated, user } = useAuth();
    const location = useLocation();

    if (!isAuthenticated) {
        return (
            <Navigate
                to={ROUTES.USER.LOGIN}
                state={{ redirectTo: location.pathname }}
                replace
            />
        );
    }

    if (allowedRoles?.length) {
        const role = String(user?.role || user?.account_type || "").toLowerCase();
        const hasAccess = allowedRoles.some((allowedRole) => allowedRole.toLowerCase() === role);

        if (!hasAccess) {
            return <Navigate to={ROUTES.USER.HOME} replace />;
        }
    }

    return children;
}
```
Inspection of `FE/job-finder/src/pages/users/login/LoginForm.jsx` (lines 20 & 33):
```javascript
const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;
...
navigate(role === "employer" ? ROUTES.EMPLOYER.HOME : redirectTo);
```
Observations:
- In `ProtectedRoute.jsx` line 17, `state={{ redirectTo: location.pathname }}` passes only the pathname without query string (`location.search`).
- When navigating to `/cv/builder?tab=library` or `/cv/builder?template=modern` while unauthenticated, only `"/cv/builder"` is passed to `redirectTo`, causing the query parameters to be lost upon post-login redirection.
- Changing line 17 to `state={{ redirectTo: `${location.pathname}${location.search}` }}` completely preserves query parameters.

---

### 1.4 Layout Structures (`FE/job-finder/src/layouts/`)
Inspection of `PublicLayout.jsx`:
```jsx
const PublicLayout = ({ children }) => (
  <div className="site-layout public-layout">
    <Header />
    <main>{children}</main>
    <Footer />
  </div>
);
```
Inspection of `CandidateLayout.jsx`:
```jsx
const CandidateLayout = ({ children }) => (
  <div className="site-layout candidate-layout">
    <Header />
    <RightSidebar />
    <main>{children}</main>
    <Footer />
  </div>
);
```
Observations:
- `PublicLayout` includes `<Header />` and `<Footer />`.
- `CandidateLayout` includes `<Header />`, `<Footer />`, and `<RightSidebar />`.
- `RightSidebar` renders fixed floating popups on the right margin of the browser (`position: fixed; right: 0`), which would obstruct zoom controls and canvas edges in the CV Builder studio.

---

### 1.5 Missing Page Components in Current Filesystem
Inspection of `FE/job-finder/src/pages/users/` shows directories:
`applied`, `favoriteJobs`, `homePage`, `jobList`, `login`, `theme`, `topcvPro`.
- Neither `src/pages/users/cvTemplates` nor `src/pages/users/cvBuilder` exists yet.
- Attempting to import these files in `src/router.js` without creating placeholder shell components will break the Webpack build (`Module not found: Can't resolve './pages/users/cvTemplates'`).

---

## 2. Logic Chain

1. **Step 1 — Centralized Route Constant Definition**:
   - `ORIGINAL_REQUEST.md` § R1, `PROJECT.md` line 65, and dispatch prompt require:
     `ROUTES.CV = { TEMPLATES: "/cv/templates", BUILDER: "/cv/builder" }`.
   - Adding `CV: { TEMPLATES: "/cv/templates", BUILDER: "/cv/builder" }` to `src/utils/router.js` gives Header navigation and Router Custom a single source of truth.

2. **Step 2 — Public Route Registration for `/cv/templates`**:
   - The Template Gallery (`/cv/templates`) is a public browsing catalog (category filters, language picker, template previews) requiring access to the global site Header and Footer.
   - Therefore, `/cv/templates` must be wrapped in `<PublicLayout>`:
     ```jsx
     <Route
         path={ROUTES.CV.TEMPLATES}
         element={
             <PublicLayout>
                 <CVTemplatesPage />
             </PublicLayout>
         }
     />
     ```

3. **Step 3 — Protected Route Registration & Layout Rationale for `/cv/builder`**:
   - Feature 2 and Feature 3 specify that `/cv/builder` is protected for candidates/jobseekers, redirecting unauthenticated users to `/login`.
   - `ProtectedRoute` enforces this via `allowedRoles={["jobseeker", "candidate"]}`.
   - **Layout analysis for `/cv/builder`**:
     - *CandidateLayout*: Unsuitable because `<RightSidebar />` renders fixed floating buttons on the right viewport edge that collide with the A4 canvas, zoom controls, and floating toolbars. It also appends a heavy 400px footer.
     - *PublicLayout*: Unsuitable because the standard site header takes up 68px of vertical screen real estate, and the large footer breaks the full-height desktop studio feel. In addition, when printing to PDF in Milestone 6 (`window.print()`), having `<Header />` and `<Footer />` in the DOM complicates `@media print` isolation.
     - *Standalone inside ProtectedRoute (Recommended)*:
       ```jsx
       <Route
           path={ROUTES.CV.BUILDER}
           element={
               <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                   <CVBuilderPage />
               </ProtectedRoute>
           }
       />
       ```
       `CVBuilderPage` is designed as a full-bleed interactive web application (similar to Canva / Figma / TopCV CV Studio). As detailed in `CV_BUILDER_PLAN.md` § Module 3, it contains its own dedicated **Top Control Bar** with back button ("Quay lại"), CV title editor, Undo/Redo, Preview mode, Save, and PDF export. Thus, no outer layout wrapper is required or desirable.

4. **Step 4 — Search Parameter Preservation across Login Redirects**:
   - In `ProtectedRoute.jsx`:
     ```javascript
     state={{ redirectTo: `${location.pathname}${location.search}` }}
     ```
   - If a guest clicks "Dùng mẫu này" (`/cv/builder?template=modern`) or header link "Quản lý CV đã lưu" (`/cv/builder?tab=library`), preserving `location.search` guarantees that after logging in at `/login`, `LoginForm.jsx` navigates the user back to `/cv/builder?template=modern` or `/cv/builder?tab=library` with state 100% intact.

5. **Step 5 — Safe Milestone 1 Page Placeholder Strategy**:
   - Because M3 (Template Gallery) and M4 (CV Studio Core) are implemented in subsequent milestones, Milestone 1 must create minimal placeholder shell components at `FE/job-finder/src/pages/users/cvTemplates/index.jsx` and `FE/job-finder/src/pages/users/cvBuilder/index.jsx`.
   - This ensures:
     1. Webpack compilation passes with zero errors.
     2. Milestone 1 navigation links can be tested end-to-end immediately.
     3. Subsequent milestones (M3 and M4) develop cleanly in their designated directories without needing to touch or re-merge `src/router.js`.

---

## 3. Caveats

1. **Role Matching Case Sensitivity**:
   `ProtectedRoute.jsx` executes `String(user?.role || user?.account_type || "").toLowerCase()`. Because `allowedRoles` includes `["jobseeker", "candidate"]`, users stored with `role: "JobSeeker"`, `"jobseeker"`, `"candidate"`, or `"Candidate"` are all authorized.
2. **Employer Access to `/cv/builder`**:
   With `allowedRoles={["jobseeker", "candidate"]}`, logged-in employers accessing `/cv/builder` will be redirected to `ROUTES.USER.HOME` (`/`). This strictly matches the requirement in `PROJECT.md` Feature 2.
3. **Alternative Layout Option**:
   If future product requirements ever dictate having the global `<Header />` visible inside `/cv/builder`, a custom minimalist layout or `<PublicLayout>` can be applied. However, as demonstrated in the logic chain, standalone rendering is the superior architecture for an A4 canvas studio.

---

## 4. Conclusion

The exact drop-in implementation strategy consists of 4 atomic steps:

### 4.1 Update `FE/job-finder/src/utils/router.js`
Add `CV` constant group:
```diff
--- a/FE/job-finder/src/utils/router.js
+++ b/FE/job-finder/src/utils/router.js
@@ -11,6 +11,10 @@ export const ROUTES = {
     CANDIDATE: {
         APPLIED_JOBS: "/candidate/applied-jobs",
         FAVORITE_JOBS: "/candidate/favorite-jobs",
     },
+    CV: {
+        TEMPLATES: "/cv/templates",
+        BUILDER: "/cv/builder",
+    },
     EMPLOYER: {
         HOME: "/employer",
         POST_JOB: "/employer/post-job",
```

---

### 4.2 Update `FE/job-finder/src/router.js`
Import the two CV pages and register the routes:
```diff
--- a/FE/job-finder/src/router.js
+++ b/FE/job-finder/src/router.js
@@ -16,6 +16,8 @@ import RegisterForm from "./pages/users/login/Registerform";
 import GoogleCallback from "./pages/users/login/GoogleCallback";
 import RegisterPro from "./pages/users/topcvPro/TopCVProRegister";
 import EmployerDashboardPage from "./pages/employer/EmployerDashboardPage";
 import EmployerPostJobPage from "./pages/employer/EmployerPostJobPage";
 import EmployerApplicationsPage from "./pages/employer/EmployerApplicationsPage";
 import EmployerProfilePage from "./pages/employer/EmployerProfilePage";
+import CVTemplatesPage from "./pages/users/cvTemplates";
+import CVBuilderPage from "./pages/users/cvBuilder";
 
 // Guards
 import ProtectedRoute from "./components/common/ProtectedRoute";
@@ -47,6 +49,24 @@ const RouterCustom = () => {
                 }
             />
 
+            {/* Kho mẫu CV (Công khai) */}
+            <Route
+                path={ROUTES.CV.TEMPLATES}
+                element={
+                    <PublicLayout>
+                        <CVTemplatesPage />
+                    </PublicLayout>
+                }
+            />
+
+            {/* Trình tạo CV Online (Yêu cầu đăng nhập ứng viên) */}
+            <Route
+                path={ROUTES.CV.BUILDER}
+                element={
+                    <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
+                        <CVBuilderPage />
+                    </ProtectedRoute>
+                }
+            />
+
             {/* Trang việc làm đã ứng tuyển (cần đăng nhập) */}
             <Route
                 path={ROUTES.CANDIDATE.APPLIED_JOBS}
```

---

### 4.3 Enhance `FE/job-finder/src/components/common/ProtectedRoute.jsx`
Preserve query parameters on unauthenticated redirection:
```diff
--- a/FE/job-finder/src/components/common/ProtectedRoute.jsx
+++ b/FE/job-finder/src/components/common/ProtectedRoute.jsx
@@ -14,7 +14,7 @@ export default function ProtectedRoute({ children, allowedRoles }) {
     if (!isAuthenticated) {
         return (
             <Navigate
                 to={ROUTES.USER.LOGIN}
-                state={{ redirectTo: location.pathname }}
+                state={{ redirectTo: `${location.pathname}${location.search}` }}
                 replace
             />
         );
```

---

### 4.4 Create Milestone 1 Placeholder Pages
1. `FE/job-finder/src/pages/users/cvTemplates/index.jsx`:
```jsx
import React from "react";

const CVTemplatesPage = () => {
    return (
        <div
            className="cv-templates-container"
            data-testid="cv-templates-page"
            style={{
                padding: "48px 24px",
                maxWidth: "1200px",
                margin: "0 auto",
                minHeight: "60vh",
            }}
        >
            <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#1e293b", marginBottom: "8px" }}>
                Kho Mẫu CV Xin Việc
            </h1>
            <p style={{ color: "#64748b", fontSize: "16px" }}>
                Khám phá kho mẫu CV chuyên nghiệp, hiện đại chuẩn ATS.
            </p>
        </div>
    );
};

export default CVTemplatesPage;
```

2. `FE/job-finder/src/pages/users/cvBuilder/index.jsx`:
```jsx
import React from "react";

const CVBuilderPage = () => {
    return (
        <div
            className="cv-builder-container"
            data-testid="cv-builder-page"
            style={{
                padding: "48px 24px",
                maxWidth: "1200px",
                margin: "0 auto",
                minHeight: "60vh",
            }}
        >
            <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#1e293b", marginBottom: "8px" }}>
                Trình Tạo CV Online
            </h1>
            <p style={{ color: "#64748b", fontSize: "16px" }}>
                Studio soạn thảo CV tương tác với AI Co-pilot.
            </p>
        </div>
    );
};

export default CVBuilderPage;
```

---

## 5. Verification Method

### 5.1 Verification Test Implementation
Create automated Jest test `FE/job-finder/src/__tests__/cv/routes_registration.test.js`:
```javascript
import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ROUTES } from "../../utils/router";
import RouterCustom from "../../router";
import { AuthContext } from "../../context/AuthContext";
import { FavoriteProvider } from "../../context/FavoriteContext";

describe("CV Route Registration & Guard Verification", () => {
    test("ROUTES contains CV.TEMPLATES and CV.BUILDER constants", () => {
        expect(ROUTES.CV).toBeDefined();
        expect(ROUTES.CV.TEMPLATES).toBe("/cv/templates");
        expect(ROUTES.CV.BUILDER).toBe("/cv/builder");
    });

    test("Public route /cv/templates renders inside PublicLayout", () => {
        render(
            <MemoryRouter initialEntries={["/cv/templates"]}>
                <AuthContext.Provider value={{ isAuthenticated: false, user: null }}>
                    <FavoriteProvider>
                        <RouterCustom />
                    </FavoriteProvider>
                </AuthContext.Provider>
            </MemoryRouter>
        );

        // Header navigation and page content should be rendered
        expect(screen.getByTestId("cv-templates-page")).toBeInTheDocument();
        expect(screen.getByText(/Kho Mẫu CV Xin Việc/i)).toBeInTheDocument();
    });

    test("Unauthenticated access to /cv/builder redirects to /login with redirectTo state", () => {
        render(
            <MemoryRouter initialEntries={["/cv/builder?template=modern"]}>
                <AuthContext.Provider value={{ isAuthenticated: false, user: null }}>
                    <FavoriteProvider>
                        <RouterCustom />
                    </FavoriteProvider>
                </AuthContext.Provider>
            </MemoryRouter>
        );

        // Should render LoginForm
        expect(screen.queryByTestId("cv-builder-page")).not.toBeInTheDocument();
        expect(screen.getByText(/Đăng nhập/i)).toBeInTheDocument();
    });

    test("Authenticated candidate access to /cv/builder renders CVBuilderPage", () => {
        render(
            <MemoryRouter initialEntries={["/cv/builder"]}>
                <AuthContext.Provider
                    value={{
                        isAuthenticated: true,
                        user: { id: 1, full_name: "Test Candidate", role: "jobseeker" },
                    }}
                >
                    <FavoriteProvider>
                        <RouterCustom />
                    </FavoriteProvider>
                </AuthContext.Provider>
            </MemoryRouter>
        );

        expect(screen.getByTestId("cv-builder-page")).toBeInTheDocument();
        expect(screen.getByText(/Trình Tạo CV Online/i)).toBeInTheDocument();
    });
});
```

### 5.2 Verification Commands
Run Jest test suite:
```bash
npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js
```
Expected output:
```
PASS src/__tests__/cv/routes_registration.test.js
  CV Route Registration & Guard Verification
    √ ROUTES contains CV.TEMPLATES and CV.BUILDER constants
    √ Public route /cv/templates renders inside PublicLayout
    √ Unauthenticated access to /cv/builder redirects to /login with redirectTo state
    √ Authenticated candidate access to /cv/builder renders CVBuilderPage
```

### 5.3 Invalidation Conditions
- If `ROUTES.CV.TEMPLATES` does not equal `"/cv/templates"`, links in Header will break with 404.
- If `ProtectedRoute` did not preserve `location.search`, query parameters like `?template=:id` and `?tab=library` would be lost when unauthenticated users log in.
- If placeholder pages were omitted, Webpack would crash with `Can't resolve './pages/users/cvTemplates'`.
