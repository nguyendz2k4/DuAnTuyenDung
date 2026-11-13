# Milestone 1 Review & Adversarial Critic Handoff Report

## Review Summary

**Verdict**: APPROVE

**Integrity Audit**: PASS (Zero integrity violations found. No hardcoded test responses, dummy facades, or shortcuts detected.)

---

## 1. Observation

### 1.1 Source Code Inspections
1. **`FE/job-finder/src/utils/router.js`** (lines 16–19):
   ```javascript
   CV: {
       TEMPLATES: "/cv/templates",
       BUILDER: "/cv/builder",
   },
   ```
   Exact constants match `ORIGINAL_REQUEST.md § R1` and `PROJECT.md § Feature 2`.

2. **`FE/job-finder/src/router.js`** (lines 51–69):
   ```jsx
   {/* Kho mẫu CV (Công khai) */}
   <Route
       path={ROUTES.CV.TEMPLATES}
       element={
           <PublicLayout>
               <CVTemplatesPage />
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
   ```
   - `/cv/templates` is public within `<PublicLayout>`.
   - `/cv/builder` is standalone: NOT wrapped in `<CandidateLayout>` or `<PublicLayout>`.

3. **`FE/job-finder/src/layouts/CandidateLayout.jsx`** (lines 7–14):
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
   Confirms that omitting `<CandidateLayout>` on `/cv/builder` completely excludes `<RightSidebar />` (fixed widget at z-index 3000) and `<Footer />`.

4. **`FE/job-finder/src/components/common/ProtectedRoute.jsx`** (lines 9–33):
   ```javascript
   export default function ProtectedRoute({ children, allowedRoles }) {
       const { isAuthenticated, user } = useAuth();
       const location = useLocation();

       if (!isAuthenticated) {
           return (
               <Navigate
                   to={ROUTES.USER.LOGIN}
                   state={{ redirectTo: `${location.pathname}${location.search}` }}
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
   - Unauthenticated redirection passes `state={{ redirectTo: `${location.pathname}${location.search}` }}`.
   - Case-insensitive comparison against `allowedRoles`.
   - Supports both `user.role` and `user.account_type`.

5. **`FE/job-finder/src/pages/users/theme/header/index.js`** (lines 78–93):
   ```jsx
   <div className="nav-item">
       <div className="nav-title">
           Hồ sơ & CV <BsChevronDown className="icon-down" /> <BsChevronUp className="icon-up" />
       </div>
       <div className="dropdown-menu">
           <Link to={ROUTES.CV?.TEMPLATES || "/cv/templates"} className="dropdown-item">
               Mẫu CV xin việc
           </Link>
           <Link to={ROUTES.CV?.BUILDER || "/cv/builder"} className="dropdown-item">
               Tạo CV online
           </Link>
           <Link to={`${ROUTES.CV?.BUILDER || "/cv/builder"}?tab=library`} className="dropdown-item">
               Quản lý CV đã lưu
           </Link>
       </div>
   </div>
   ```
   Renders exact 3 child links with interactive hover dropdown.

6. **`FE/job-finder/src/pages/users/login/LoginForm.jsx`** (lines 20, 32–33):
   ```javascript
   const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;
   ...
   const role = String(data.user?.role || data.user?.account_type || "").toLowerCase();
   navigate(role === "employer" ? ROUTES.EMPLOYER.HOME : redirectTo);
   ```
   Demonstrates full roundtrip consumption: post-login candidate navigation returns the user directly to the preserved `redirectTo` URL including queries.

### 1.2 Independent Test & Build Execution

1. **Test Command Output**:
   Command: `npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js src/__tests__/cv/tier1_navigation_routes.test.js`
   Execution:
   ```
   PASS src/__tests__/cv/routes_registration.test.js
     Milestone 1 - Route Registration & Navigation Verification
       1. Route Constants in utils/router.js
         √ ROUTES object exports CV constant with TEMPLATES and BUILDER endpoints (5 ms)
       2. Header 'Hồ sơ & CV' Dropdown Navigation
         √ renders 'Hồ sơ & CV' nav item with 3 interactive child links (120 ms)
       3. Public Route /cv/templates in RouterCustom
         √ allows public access to /cv/templates and renders within PublicLayout (84 ms)
       4. Protected Route /cv/builder Auth Guard & Query State Preservation
         √ redirects unauthenticated user to /login and preserves location.search in redirectTo state (12 ms)
         √ redirects unauthenticated user accessing /cv/builder directly via RouterCustom to login page (74 ms)
         √ allows authenticated candidate (jobseeker) to access /cv/builder standalone without RightSidebar/Footer (51 ms)
         √ allows authenticated candidate with role 'candidate' to access /cv/builder (8 ms)
         √ denies employer access to /cv/builder and redirects away from builder (122 ms)

   PASS src/__tests__/cv/tier1_navigation_routes.test.js
     Tier 1: Feature 1 - Header 'Hồ sơ & CV' Dropdown
       √ T1.1.1: Contract defines exact 3 child links under 'Hồ sơ & CV' (3 ms)
       √ T1.1.2: Header component can be resolved and renders navigation structure (109 ms)
       √ T1.1.3: Live Header renders 'Hồ sơ & CV' label in navigation menu (103 ms)
       √ T1.1.4: Header dropdown child links point to required destinations (29 ms)
       √ T1.1.5: Dropdown interactions do not disrupt other header actions (37 ms)
     Tier 1: Feature 2 - Route Registration
       √ T1.2.1: utils/router.js exports ROUTES object (1 ms)
       √ T1.2.2: Route paths match authoritative specification (1 ms)
       √ T1.2.3: router.js component defines route structure (419 ms)
       √ T1.2.4: Deep link query params are supported on builder route (4 ms)
       √ T1.2.5: Unknown route returns 404 handler (185 ms)
     Tier 1: Feature 3 - Auth Guard & Redirection
       √ T1.3.1: ProtectedRoute component exists in components/common (1 ms)
       √ T1.3.2: ProtectedRoute allows authorized roles (jobseeker, candidate) (1 ms)
       √ T1.3.3: Unauthenticated redirect target is /login
       √ T1.3.4: Redirection state contract preserves target pathname (1 ms)
       √ T1.3.5: Public route /cv/templates is accessible without authentication

   Test Suites: 2 passed, 2 total
   Tests:       23 passed, 23 total
   ```

2. **Production Build Command Output**:
   Command: `npm run build`
   Result:
   ```
   Compiled successfully.
   File sizes after gzip:
     143.72 kB  build\static\js\main.61aa0a0e.js
     11.7 kB    build\static\css\main.2e0447af.css
   ```

---

## 2. Logic Chain

1. **Verification of Role Authorization & Boundary Defenses**:
   - Observation 1.1 § 4 demonstrates that `ProtectedRoute` tests `user?.role || user?.account_type` against `["jobseeker", "candidate"]`.
   - Normalization with `.toLowerCase()` guarantees case-insensitive resilience across all variations (`JobSeeker`, `JOBSEEKER`, `Candidate`, `CANDIDATE`).
   - Unauthorized profiles (`employer`, `admin`, unauthenticated, or arbitrary strings) evaluate `hasAccess` to `false` and trigger an immediate `<Navigate to={ROUTES.USER.HOME} replace />` before any builder child components mount or render.
   - Therefore, candidate security boundaries are strictly enforced.

2. **Verification of Redirection Roundtrip & Query Preservation**:
   - Observation 1.1 § 4 records `state={{ redirectTo: `${location.pathname}${location.search}` }}`.
   - When an unauthenticated user accesses `/cv/builder?template=harvard` or `/cv/builder?tab=library`, `location.search` is concatenated to the pathname.
   - Observation 1.1 § 6 shows that upon successful authentication, `LoginForm.jsx` reads `location.state?.redirectTo` and executes `navigate(redirectTo)`, restoring the intended destination and its query parameters.
   - Therefore, query parameters survive redirection seamlessly.

3. **Verification of Layout Isolation**:
   - Observation 1.1 § 2 shows `/cv/builder` rendered directly inside `<ProtectedRoute>` without any layout wrapper.
   - Observation 1.1 § 3 confirms that `<CandidateLayout>` wraps children with `<RightSidebar />` (fixed widget at z-index 3000) and `<Footer />`.
   - By bypassing `<CandidateLayout>` and `<PublicLayout>`, `/cv/builder` operates with 100% viewport isolation, free of sidebar overlaps and vertical footer bloat, reserving the full canvas for the upcoming A4 WYSIWYG studio workspace.

4. **Verification of System Integrity**:
   - Observation 1.2 records 23 passed tests and a clean production build.
   - No mock facades or hardcoded values exist in the source codebase.
   - All tests run against genuine DOM trees and genuine routing components.

---

## 3. Caveats

1. **Hash Fragment Preservation**:
   - `ProtectedRoute.jsx` preserves `location.pathname` and `location.search`, but omits `location.hash` (e.g. `/cv/builder#section-1`). Since Milestone 1 and Milestone 3/4 specify query parameters (`?template=...`, `?tab=library`) as the deep-linking standard, this does not violate requirements.
2. **Placeholder Shells**:
   - `CVTemplatesPage` and `CVBuilderPage` are initial component shells satisfying Milestone 1 routing and layout integration. Full interactive UI implementations are scheduled for Milestones 3, 4, and 5.

---

## 4. Conclusion

Milestone 1 (Navigation & Routing - R1) meets all functional requirements, security boundaries, and layout isolation specifications with high quality and robust error resistance:
- Header dropdown presents the exact 3 required child links without dead links.
- Routes are registered correctly and conform to interface contracts.
- Query parameters are preserved during authentication redirects.
- `/cv/builder` is completely isolated from site chrome and floating sidebars.
- Production build compiles cleanly and all 23 unit/integration tests pass.

**Verdict: APPROVE**

---

## 5. Verification Method

To independently reproduce this verification:

1. **Run Milestone 1 Test Suite**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js src/__tests__/cv/tier1_navigation_routes.test.js
   ```
   *Expected outcome*: 2 suites passed, 23 tests passed, 0 failed.

2. **Run Production Build**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm run build
   ```
   *Expected outcome*: `Compiled successfully.`

3. **Inspect Key Source Implementations**:
   - `FE/job-finder/src/components/common/ProtectedRoute.jsx` (lines 17–28)
   - `FE/job-finder/src/router.js` (lines 51–69)
   - `FE/job-finder/src/utils/router.js` (lines 16–19)
   - `FE/job-finder/src/pages/users/theme/header/index.js` (lines 78–93)
