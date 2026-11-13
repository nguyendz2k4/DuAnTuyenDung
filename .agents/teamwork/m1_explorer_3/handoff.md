# Handoff Report: Auth Guard & Layout Isolation Strategy for `/cv/builder`

## 1. Observation

### 1.1 ProtectedRoute Component (`FE/job-finder/src/components/common/ProtectedRoute.jsx`)
Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/components/common/ProtectedRoute.jsx`:
- **Lines 9-33**:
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
- **Line 13-20**: When `!isAuthenticated`, redirects immediately to `ROUTES.USER.LOGIN` (`"/login"`) with `state: { redirectTo: location.pathname }` and `replace: true`.
- **Note on Line 17**: `location.pathname` contains only the URL path (e.g., `"/cv/builder"`). Query parameters in `location.search` (such as `?template=harvard` or `?tab=library`) are omitted from `redirectTo`.
- **Lines 23-30**: Role verification normalizes `user?.role || user?.account_type || ""` to lowercase and checks if any element in `allowedRoles` matches case-insensitively. If unauthorized, navigates to `ROUTES.USER.HOME` (`"/"`) with `replace: true`.

### 1.2 LoginForm Redirection Logic (`FE/job-finder/src/pages/users/login/LoginForm.jsx`)
Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/login/LoginForm.jsx`:
- **Lines 16-20**:
```javascript
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    // Nếu được redirect từ ProtectedRoute, lấy URL gốc để quay lại sau khi login
    const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;
```
- **Lines 31-34**:
```javascript
    // Lưu vào AuthContext (tự động sync localStorage)
    login(data.token, data.user);
    const role = String(data.user?.role || data.user?.account_type || "").toLowerCase();
    navigate(role === "employer" ? ROUTES.EMPLOYER.HOME : redirectTo);
```
- **Behavior**:
  - If a candidate logs in, `role !== "employer"`, so `navigate(redirectTo)` navigates directly back to the original target stored in `location.state.redirectTo`.
  - If an employer logs in, they are redirected to `ROUTES.EMPLOYER.HOME` (`"/employer"`), preventing employer accounts from entering candidate-only screens.

### 1.3 User Authentication & Role Assignment (`FE/job-finder/src/context/AuthContext.jsx`)
Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/context/AuthContext.jsx`:
- **Lines 57-66**:
```javascript
  const login = useCallback((newToken, userData) => {
    const normalizedUser = {
      ...userData,
      id: userData?.id || userData?.userId || userData?.user_id,
      full_name: userData?.full_name || userData?.fullName || userData?.name,
      role: userData?.role || userData?.accountType || userData?.account_type,
    };
    setToken(newToken);
    setUser(normalizedUser);
  }, []);
```
- Normalized `role` captures `userData.role`, `userData.accountType`, or `userData.account_type`.
- In `authService.js` (line 29) and `Registerform.jsx` (line 57), candidate default is `accountType: "JobSeeker"`.
- Lowercased `role` in `ProtectedRoute` evaluates to `"jobseeker"`.

### 1.4 Route Registry (`FE/job-finder/src/router.js` & `FE/job-finder/src/utils/router.js`)
Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/router.js`:
- Candidate protected routes (lines 50-71, 79-86):
```jsx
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
```
- Standalone un-wrapped routes (lines 74-76):
```jsx
{/* Auth pages - Không cần layout */}
<Route path={ROUTES.USER.LOGIN} element={<LoginForm />} />
<Route path={ROUTES.USER.REGISTER} element={<RegisterForm />} />
<Route path={ROUTES.USER.GOOGLE_CALLBACK} element={<GoogleCallback />} />
```

### 1.5 Layout Obstruction Inspection (`CandidateLayout` vs `PublicLayout`)
Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/layouts/CandidateLayout.jsx`:
- **Lines 7-14**:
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
- Inspection of `RightSidebar` (`src/pages/users/theme/RightSidebar/style.scss`, lines 1-10):
```scss
.right-sidebar {
    position: fixed;
    right: 20px;
    top: 30%;
    z-index: 3000;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
}
```
  - **Obstruction**: Fixed widget hovering directly over the right side of the screen at `z-index: 3000`. In CV Builder studio, zooming the A4 paper to 100%-150% places canvas text and toolbar controls directly beneath these floating action icons.
- Inspection of `Footer` (`src/pages/users/theme/footer/Footer.scss`):
  - **Obstruction**: Heavy 400px+ height multi-column footer with apps, company links, and copyright. If wrapped in `CandidateLayout` or `PublicLayout`, scrolling the studio canvas or scrolling down reveals this massive footer underneath the editor workspace.

---

## 2. Logic Chain

### 2.1 Verification of `allowedRoles={["jobseeker", "candidate"]}`
1. `AuthContext.jsx` normalizes user role as `user.role` from either backend `role`, `accountType`, or `account_type`. Candidate registrations set `accountType: "JobSeeker"`.
2. In `ProtectedRoute.jsx`:
   `const role = String(user?.role || user?.account_type || "").toLowerCase();`
   For a candidate user, `role` is `"jobseeker"`.
3. In `ProtectedRoute.jsx`:
   `const hasAccess = allowedRoles.some((allowedRole) => allowedRole.toLowerCase() === role);`
   With `allowedRoles={["jobseeker", "candidate"]}`, `allowedRole.toLowerCase() === "jobseeker"` evaluates to `true`.
4. If an employer accesses `/cv/builder`:
   `role` evaluates to `"employer"`.
   `hasAccess` evaluates to `false`.
   `ProtectedRoute` safely redirects to `ROUTES.USER.HOME` (`"/"`).
5. **Conclusion on Role Guard**: `allowedRoles={["jobseeker", "candidate"]}` is completely verified and aligns 100% with existing candidate protected routes (`ROUTES.CANDIDATE.APPLIED_JOBS`, `ROUTES.CANDIDATE.FAVORITE_JOBS`, `ROUTES.USER.TOPCV_PRO`).

### 2.2 Verification of Redirection & State Roundtrip (`location.state.redirectTo`)
1. An unauthenticated user visits `/cv/builder`.
2. In `ProtectedRoute.jsx`:
   `!isAuthenticated` triggers `<Navigate to={ROUTES.USER.LOGIN} state={{ redirectTo: location.pathname }} replace />`.
3. In `LoginForm.jsx`:
   `const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;`
   Reads `redirectTo = "/cv/builder"`.
4. User logs in.
5. In `LoginForm.jsx`:
   `navigate(role === "employer" ? ROUTES.EMPLOYER.HOME : redirectTo);`
   Directs the candidate user back to `"/cv/builder"`.
6. **Query String Preservation Finding**:
   - `location.pathname` preserves only the path (`"/cv/builder"`).
   - If the user clicked "Dùng mẫu này" on `/cv/templates` (`/cv/builder?template=harvard`) or "Quản lý CV đã lưu" (`/cv/builder?tab=library`), `location.search` would be dropped by `location.pathname`.
   - **Recommended Optimization**: Updating `ProtectedRoute.jsx` line 17:
     ```javascript
     state={{ redirectTo: location.pathname + location.search }}
     ```
     This enables 100% query preservation for template selection and active tab persistence through the login roundtrip without altering any existing flow.

### 2.3 Layout Isolation Strategy for `/cv/builder`
1. **CandidateLayout Evaluation**:
   - Contains `<RightSidebar />` with `position: fixed; right: 20px; top: 30%; z-index: 3000;`.
   - Contains `<Footer />` (height 400px+).
   - **Verdict**: Unsuitable. Obstructs A4 canvas and pollutes studio viewport.
2. **PublicLayout Evaluation**:
   - Contains `<Header />` (70px height) and `<Footer />` (400px+ height).
   - **Verdict**: Suitable for `/cv/templates` (public catalog page), but unsuitable for `/cv/builder`.
3. **Standalone Studio Layout Strategy**:
   - In `src/router.js`, render `/cv/builder` without layout wrapping:
     ```jsx
     {/* CV Builder Studio (Chỉ dành cho ứng viên/người tìm việc) */}
     <Route
         path={ROUTES.CV.BUILDER}
         element={
             <ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>
                 <CVBuilderPage />
             </ProtectedRoute>
         }
     />
     ```
   - Inside `<CVBuilderPage />`:
     - Provide a dedicated, compact Top Control Bar (height ~56px) with back navigation to `/cv/templates`, CV title, undo/redo, zoom, preview toggle, download PDF, and emerald green "Lưu CV" button (`#10b981`).
     - Provide full-viewport layout (`height: 100vh; overflow: hidden; display: flex; flex-direction: column;`).
     - Provide isolated `@media print` rules where only the A4 paper element prints, with zero header/footer/sidebar artifacts.

---

## 3. Caveats

1. **Query String Preservation in ProtectedRoute**:
   Currently `ProtectedRoute.jsx` line 17 explicitly passes `location.pathname`. If an implementer leaves it as `location.pathname`, `/cv/builder` authentication still works, but `/cv/builder?template=modern` will lose the `?template=modern` query param upon redirect. Applying `location.pathname + location.search` is highly recommended.
2. **Employer Redirection**:
   If an employer attempts to visit `/cv/builder`, `ProtectedRoute` currently redirects to `ROUTES.USER.HOME` (`"/"`), not `ROUTES.EMPLOYER.HOME`. This is safe and existing system behavior.
3. **No UI Library Constraint**:
   Because no component libraries (AntD, MUI, etc.) are installed, the Top Control Bar and CV Builder studio shell must be built using custom SCSS with standard HTML5 elements and `react-icons`.

---

## 4. Conclusion

1. **Route Guard**:
   Protect `/cv/builder` using `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>`.
   This matches all candidate routes in `router.js` and properly guards the feature.
2. **Redirect Roundtrip**:
   Verified functional with `LoginForm.jsx`. Recommend enhancing `ProtectedRoute.jsx` line 17 from `location.pathname` to `location.pathname + location.search` to preserve `?template=:id` and `?tab=library`.
3. **Layout Isolation**:
   - `/cv/templates` MUST use `<PublicLayout>` (Header + Footer).
   - `/cv/builder` MUST be rendered STANDALONE without `CandidateLayout` and without `PublicLayout` to prevent `RightSidebar` (fixed z-index 3000) and `Footer` (400px+) from obstructing the A4 Studio Canvas and print export.

---

## 5. Verification Method

### 5.1 Independent Code Verification
1. Inspect `FE/job-finder/src/components/common/ProtectedRoute.jsx` lines 9-33 to confirm role checking against `user?.role` and `location.pathname` redirection.
2. Inspect `FE/job-finder/src/pages/users/login/LoginForm.jsx` lines 19-35 to confirm `redirectTo` handling and employer vs candidate navigation.
3. Inspect `FE/job-finder/src/layouts/CandidateLayout.jsx` lines 7-14 and `src/pages/users/theme/RightSidebar/style.scss` lines 1-10 to confirm `RightSidebar` fixed position and z-index 3000.

### 5.2 Test Execution
Run test runner to verify existing test stability:
```powershell
cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
npm test -- --watchAll=false
```
Expected result: Test suite passes without errors.

### 5.3 Invalidation Conditions
- If `CandidateLayout` had an optional prop `hideSidebar` and `hideFooter`, it could theoretically have been reused. (Refuted: `CandidateLayout.jsx` has no props other than `children`).
- If `LoginForm.jsx` hardcoded `navigate(ROUTES.USER.HOME)` without checking `location.state.redirectTo`, redirection back to `/cv/builder` would fail. (Refuted: `LoginForm.jsx` lines 20 and 33 verify `redirectTo` support).
