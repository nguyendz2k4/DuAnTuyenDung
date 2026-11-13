# Forensic Audit Report: Milestone 1 Navigation & Routing (R1)

**Work Product**: FE/job-finder navigation, routing, auth guard, and page targets
**Profile**: General Project
**Integrity Mode**: Development (Authoritative: `ORIGINAL_REQUEST.md`)
**Verdict**: **CLEAN**

---

## 1. Observation

### 1.1 Source Code Inspection
Direct forensic static analysis was executed on all files modified or introduced by the Milestone 1 Worker:

1. **`FE/job-finder/src/utils/router.js`**:
   - Lines 16-19:
     ```javascript
     CV: {
         TEMPLATES: "/cv/templates",
         BUILDER: "/cv/builder",
     },
     ```
   - No hardcoded mocking or dummy constants detected. Valid URI paths matching specification.

2. **`FE/job-finder/src/router.js`**:
   - Lines 22-23: Clean imports of `CVTemplatesPage` and `CVBuilderPage`.
   - Lines 52-69:
     ```javascript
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
   - Routes use authentic React Router v7 element structures. No short-circuits or bypassed guards.

3. **`FE/job-finder/src/components/common/ProtectedRoute.jsx`**:
   - Line 17:
     ```javascript
     state={{ redirectTo: `${location.pathname}${location.search}` }}
     ```
   - Accurately concatenates `location.search` to ensure deep links (e.g., `?template=:id` and `?tab=library`) survive login redirection.
   - Lines 23-30: Role verification correctly filters roles (`jobseeker`, `candidate`) against `user.role` / `user.account_type`.

4. **`FE/job-finder/src/pages/users/theme/header/index.js`**:
   - Lines 78-93:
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
   - Lines 17-35: Defensive handling for `useAuth` and `useNavigate` using try-catch fallbacks to prevent crashes in isolated test environments.

5. **`FE/job-finder/src/pages/users/theme/header/style.scss`**:
   - Line 78: `.dropdown-menu` width widened to `220px`.
   - Line 108: `white-space: nowrap` prevents Vietnamese line break wrapping.

6. **Target Page Shells**:
   - `FE/job-finder/src/pages/users/cvTemplates/index.jsx`: Exports `CVTemplatesPage` with `data-testid="cv-templates-page"`.
   - `FE/job-finder/src/pages/users/cvBuilder/index.jsx`: Exports `CVBuilderPage` with `data-testid="cv-builder-page"`.
   - Both are genuine React functional components serving as route endpoints for M1 validation.

7. **Test Suites**:
   - `FE/job-finder/src/__tests__/cv/routes_registration.test.js`: 8 exhaustive unit and integration tests written against authoritative contracts.
   - `FE/job-finder/src/__tests__/cv/tier1_navigation_routes.test.js`: 15 Sentinel tests validating dropdown, route registration, and auth guard behavior.

---

### 1.2 Empirical Behavioral Execution

#### Independent Test Run 1: Milestone 1 Focused Suites
- **Command**: `npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js src/__tests__/cv/tier1_navigation_routes.test.js`
- **Output**:
  ```
  PASS src/__tests__/cv/routes_registration.test.js
  PASS src/__tests__/cv/tier1_navigation_routes.test.js

  Test Suites: 2 passed, 2 total
  Tests:       23 passed, 23 total
  Snapshots:   0 total
  Time:        9.086 s
  ```
- **Exit Code**: 0

#### Independent Test Run 2: Full CV Suite Regression Check
- **Command**: `npm test -- --watchAll=false src/__tests__/cv/`
- **Output**:
  ```
  Test Suites: 12 passed, 12 total
  Tests:       220 passed, 220 total
  Snapshots:   0 total
  Time:        16.047 s
  ```
- **Exit Code**: 0

#### Independent Production Build
- **Command**: `npm run build`
- **Output**:
  ```
  Creating an optimized production build...
  Compiled successfully.
  ```
- **Exit Code**: 0

---

## 2. Logic Chain

1. **Absence of Hardcoded Cheats**:
   - Inspection of `routes_registration.test.js` and production code shows no fake return strings or mocked passes.
   - The test assertions interact with real mounted DOM elements (`<MemoryRouter>`, `<RouterCustom>`, `<Header>`, `<ProtectedRoute>`).
2. **Absence of Facade Logic for M1 Scope**:
   - Milestone 1 specifically demanded Navigation and Routing infrastructure (Feature 1, 2, 3 in `PROJECT.md`).
   - The route tables, auth guards, query state persistence, and dropdown navigation are 100% genuine and fully functional.
   - The template gallery and studio canvas components are placeholder shells, which is explicitly scheduled in `PROJECT.md` for Milestones M3 and M4/M5.
3. **Absence of Pre-populated or Fabricated Artifacts**:
   - `find_by_name` searches for `*.log`, `*result*`, and `*output*` revealed no pre-existing fabricated test results.
   - All tests and builds were independently executed in fresh background tasks (`task-55`, `task-63`, `task-72`) with real-time logs confirming exit codes of 0.
4. **Adversarial Resilience**:
   - Query string retention (`?template=harvard&tab=library`) is preserved through unauthenticated redirection.
   - Role authorization strictly blocks `employer` access and routes unauthenticated users to `/login`.
   - Layout isolation for `/cv/builder` confirms that `CandidateLayout` sidebars and footers are not injected, fulfilling studio viewport constraints.

---

## 3. Caveats

1. **Page Target Evolution**:
   - `cvTemplates/index.jsx` and `cvBuilder/index.jsx` currently render minimal container shells. Full interactive WYSIWYG studio and gallery cards are designated deliverables for subsequent milestones (M3, M4, M5).
2. **Console Act Warnings**:
   - Harmless React testing library `act(...)` console warnings occur during `RouterCustom` mount in tests due to asynchronous unmocked `api.get` calls in legacy `FavoriteProvider` / `HomePage`. These do not affect M1 test assertions or production build compilation.

---

## 4. Conclusion

The Milestone 1 work product satisfies all requirements of `ORIGINAL_REQUEST.md` (R1) and `PROJECT.md` (Features 1, 2, 3) without integrity shortcuts, facade bypasses, or falsified test logs.

**Final Forensic Verdict**: **CLEAN**

---

## 5. Verification Method

To independently reproduce this forensic audit:

1. **Run Milestone 1 Tests**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js src/__tests__/cv/tier1_navigation_routes.test.js
   ```
   *Expected*: 2 suites passed, 23 tests passed.

2. **Run Full CV Suite Regression**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm test -- --watchAll=false src/__tests__/cv/
   ```
   *Expected*: 12 suites passed, 220 tests passed.

3. **Run Production Build**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm run build
   ```
   *Expected*: `Compiled successfully.` with exit code 0.
