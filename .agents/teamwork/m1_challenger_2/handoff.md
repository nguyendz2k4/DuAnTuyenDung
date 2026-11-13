# Handoff Report: Milestone 1 Challenger 2 — Security & Role Boundaries

## Verdict: APPROVE

---

## 1. Observation

### 1.1 Source Code Verification
- **`FE/job-finder/src/components/common/ProtectedRoute.jsx`**:
  - Line 13-21:
    ```javascript
    if (!isAuthenticated) {
        return (
            <Navigate
                to={ROUTES.USER.LOGIN}
                state={{ redirectTo: `${location.pathname}${location.search}` }}
                replace
            />
        );
    }
    ```
    Observed: When unauthenticated, cleanly redirects to `/login` with `state.redirectTo` preserving both `location.pathname` and `location.search`.
  - Line 23-30:
    ```javascript
    if (allowedRoles?.length) {
        const role = String(user?.role || user?.account_type || "").toLowerCase();
        const hasAccess = allowedRoles.some((allowedRole) => allowedRole.toLowerCase() === role);

        if (!hasAccess) {
            return <Navigate to={ROUTES.USER.HOME} replace />;
        }
    }
    ```
    Observed: Role normalization converts `user?.role` or `user?.account_type` to lowercase string via `.toLowerCase()`. Unauthorized roles (including employers) are redirected to `ROUTES.USER.HOME` (`/`).
- **`FE/job-finder/src/router.js`**:
  - Line 62-69:
    ```javascript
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
    Observed: `/cv/builder` is registered with `allowedRoles={["jobseeker", "candidate"]}` without any enclosing public or candidate layout chrome.
- **`FE/job-finder/src/pages/users/theme/header/index.js`**:
  - Line 78-93:
    ```javascript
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
    Observed: Exact 3 required items with matching labels and valid paths. No dead links or placeholder `#` anchors.

### 1.2 Test Harness Authoring & Execution
Created empirical test suite in `FE/job-finder/src/__tests__/cv/challenger2_security_boundaries.test.js` containing 32 adversarial test cases.

Command executed:
```powershell
npm test -- --watchAll=false src/__tests__/cv/challenger2_security_boundaries.test.js
```
Verbatim result:
```
PASS src/__tests__/cv/challenger2_security_boundaries.test.js
  Milestone 1 Challenger 2 - Security & Role Boundary Challenge Suite
    1. Unauthenticated Redirection & Tamper Resistance
      √ Blocks access to /cv/builder under scenario: Clean state with zero localStorage items (150 ms)
      √ Blocks access to /cv/builder under scenario: Token is empty string and user is null (37 ms)
      √ Blocks access to /cv/builder under scenario: Token exists but user is null/missing (27 ms)
      √ Blocks access to /cv/builder under scenario: User object exists in localStorage but token is null/missing (23 ms)
      √ Blocks access to /cv/builder under scenario: Corrupted non-JSON string in localStorage user item (24 ms)
      √ Redirects to /login and preserves full query search string including special chars (6 ms)
      √ Unauthenticated redirect does not leak child component state or render tree (5 ms)
    2. Employer & Unauthorized Role Rejection
      √ Strictly rejects access to /cv/builder for: Employer (lowercase) (5 ms)
      √ Strictly rejects access to /cv/builder for: Employer (uppercase) (5 ms)
      √ Strictly rejects access to /cv/builder for: Employer (capitalized) (4 ms)
      √ Strictly rejects access to /cv/builder for: Employer via account_type (4 ms)
      √ Strictly rejects access to /cv/builder for: Admin role (4 ms)
      √ Strictly rejects access to /cv/builder for: Recruiter role (4 ms)
      √ Strictly rejects access to /cv/builder for: Guest role (6 ms)
      √ Strictly rejects access to /cv/builder for: Empty string role (4 ms)
      √ Strictly rejects access to /cv/builder for: Unknown arbitrary role (4 ms)
      √ Strictly rejects access to /cv/builder for: Prefix attack ('jobseeker_fake') (4 ms)
      √ Strictly rejects access to /cv/builder for: Prefix attack ('candidate_unauthorized') (6 ms)
      √ Employer accessing /cv/builder via full RouterCustom is bounced to Home (214 ms)
    3. Candidate / Jobseeker Strict Authorization
      √ Grants authorized access to /cv/builder for: role: 'jobseeker' (32 ms)
      √ Grants authorized access to /cv/builder for: role: 'candidate' (14 ms)
      √ Grants authorized access to /cv/builder for: role: 'JobSeeker' (Title Case) (14 ms)
      √ Grants authorized access to /cv/builder for: role: 'JOBSEEKER' (All Caps) (13 ms)
      √ Grants authorized access to /cv/builder for: role: 'Candidate' (Title Case) (11 ms)
      √ Grants authorized access to /cv/builder for: role: 'CANDIDATE' (All Caps) (11 ms)
      √ Grants authorized access to /cv/builder for: account_type: 'jobseeker' (8 ms)
      √ Grants authorized access to /cv/builder for: account_type: 'candidate' (8 ms)
      √ Grants authorized access to /cv/builder for: account_type: 'JobSeeker' (7 ms)
      √ Authorizes candidate dynamically logged in via AuthContext.login() and navigates to /cv/builder (14 ms)
    4. Header Dropdown Child Links & Dead Link Verification
      √ Header dropdown contains all 3 required links with exact titles and valid URLs (63 ms)
      √ Verifies zero dead links: All 3 dropdown targets resolve to valid endpoints in RouterCustom (81 ms)
      √ Header dropdown structure has exactly 3 items and maintains integrity across user roles (81 ms)

Test Suites: 1 passed, 1 total
Tests:       32 passed, 32 total
Snapshots:   0 total
Time:        5.848 s
```

Combined test execution:
```powershell
npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js src/__tests__/cv/tier1_navigation_routes.test.js src/__tests__/cv/challenger2_security_boundaries.test.js
```
Verbatim result:
```
Test Suites: 3 passed, 3 total
Tests:       55 passed, 55 total
Snapshots:   0 total
Time:        15.153 s
```

Production build execution:
```powershell
npm run build
```
Verbatim result:
```
Compiled successfully.

File sizes after gzip:
  143.72 kB  build\static\js\main.61aa0a0e.js
  11.7 kB    build\static\css\main.2e0447af.css
```

---

## 2. Logic Chain

1. **Unauthenticated Access & Information Leakage Resistance**:
   - Observation 1.1 shows `ProtectedRoute` evaluates `!isAuthenticated` before anything else.
   - Observation 1.2 tests tamper conditions: clean localStorage, empty string token, token without user, user without token, and corrupted non-JSON strings. In all 5 cases, `!isAuthenticated` evaluates to true, immediately returning `<Navigate to={ROUTES.USER.LOGIN} />`.
   - The test verified that child component render functions and sensitive internal state are NEVER invoked or leaked during unauthenticated redirection.
   - Preserves complete query strings including URL-encoded characters (`?template=ats&tab=library&ref=google%20search&role=dev&tag=react%2Bnode`), allowing lossless return after login.

2. **Employer & Unauthorized Role Containment**:
   - Observation 1.1 confirms role matching uses `String(user?.role || user?.account_type || "").toLowerCase()`.
   - Observation 1.2 stress-tested 11 non-candidate role variations (`employer`, `EMPLOYER`, `Employer`, `account_type: employer`, `admin`, `recruiter`, `guest`, `""`, unknown role, prefix attacks `jobseeker_fake`, `candidate_unauthorized`).
   - Every single variation was denied access and redirected to `/`. Under no circumstances was an employer allowed into `/cv/builder`.

3. **Case-Insensitive Candidate Authorization**:
   - Observation 1.1 and 1.2 confirm that authorized candidates (`role: "jobseeker"`, `"candidate"`, `"JobSeeker"`, `"JOBSEEKER"`, `"Candidate"`, `"CANDIDATE"`, or equivalent `account_type` values) are recognized and granted immediate access to `/cv/builder` without obstruction.

4. **Dropdown Link Integrity & Zero Dead Links**:
   - Observation 1.1 confirms Header dropdown renders all 3 required links.
   - Observation 1.2 tested navigation to each of `/cv/templates`, `/cv/builder`, and `/cv/builder?tab=library`. All resolve to legitimate registered route components (`CVTemplatesPage`, `CVBuilderPage`) rather than the 404 fallback page.
   - The structure remains consistent whether the user is unauthenticated, a candidate, or an employer.

---

## 3. Caveats

- **Backend Token Expiration**: This challenge evaluated client-side React Router guards and AuthContext state mechanics. Actual server-side JWT verification is handled by the backend API on network requests, which is outside the scope of Milestone 1 navigation guards.
- **Layout Shell Content**: `/cv/templates` and `/cv/builder` currently render valid initial shell components (`data-testid="cv-templates-page"` and `data-testid="cv-builder-page"`), as designed for Milestone 1. Their rich interactive contents will be populated in Milestones 3, 4, and 5.

---

## 4. Conclusion

All security, auth, and role boundaries for Milestone 1 have been empirically verified and stress-tested with 32 dedicated adversarial test cases.

- Unauthenticated redirection to `/login` with full search query preservation: **CONFIRMED**.
- Employer and unauthorized role rejection and bounce to `/`: **CONFIRMED**.
- Candidate and jobseeker access across all casing and property variants: **CONFIRMED**.
- Header dropdown child links strictly match specifications with zero dead links: **CONFIRMED**.
- 55/55 tests passed across all Milestone 1 suites.
- Production build passes cleanly with zero errors.

**Verdict: APPROVE**

---

## 5. Verification Method

1. **Execute Challenger 2 Adversarial Suite**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm test -- --watchAll=false src/__tests__/cv/challenger2_security_boundaries.test.js
   ```
   *Expected*: 1 passed suite, 32 passed tests.

2. **Execute Full Milestone 1 Test Suite**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm test -- --watchAll=false src/__tests__/cv/routes_registration.test.js src/__tests__/cv/tier1_navigation_routes.test.js src/__tests__/cv/challenger2_security_boundaries.test.js
   ```
   *Expected*: 3 passed suites, 55 passed tests.

3. **Verify Production Build**:
   ```powershell
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm run build
   ```
   *Expected*: `Compiled successfully.`
