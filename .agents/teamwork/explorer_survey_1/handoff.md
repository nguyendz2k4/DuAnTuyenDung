# Handoff Report: Frontend Routing, Navigation & Auth Survey

## 1. Observation

### 1.1 Project Dependencies & Architecture (`FE/job-finder/package.json`)
Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/package.json`:
- **React**: `"^19.1.1"` (React 19)
- **React DOM**: `"^19.1.1"`
- **React Router DOM**: `"^7.9.4"` (React Router v7)
- **HTTP Client**: `axios` `"^1.12.2"`
- **Icon Library**: `react-icons` `"^5.5.0"` (provides icons from Feather `react-icons/fi`, Bootstrap `react-icons/bs`, Ionicons `react-icons/io` & `react-icons/io5`, FontAwesome `react-icons/fa`, etc.)
- **CSS Preprocessor**: `sass` `"^1.93.2"`
- **Scripts / Build tool**: `react-scripts: "5.0.1"` (Create React App webpack pipeline)
- **UI Libraries**: No external component libraries installed (no Ant Design, Material-UI, Lucide, or Tailwind). All components use custom SCSS.
- **State Management**: No Redux, Redux Toolkit, or Zustand installed. React Context API is used exclusively (`AuthContext`, `FavoriteContext`).

### 1.2 Routing Structure & Route Configuration
Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/utils/router.js`:
```javascript
// Lines 1-22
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

Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/router.js`:
- Uses React Router v7 `<Routes>` and `<Route>`.
- Route definitions:
  - Public routes wrap pages in `<PublicLayout><Component /></PublicLayout>`.
  - Protected candidate routes wrap pages in `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}><CandidateLayout><Component /></CandidateLayout></ProtectedRoute>`.
  - Standalone routes (like login/register) are rendered without layouts.
  - Fallback route: `<Route path="*" element={<PublicLayout><404 /></PublicLayout>} />`.

Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/components/common/ProtectedRoute.jsx`:
```javascript
// Lines 9-33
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

Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/login/LoginForm.jsx`:
```javascript
// Lines 19-34
// Nếu được redirect từ ProtectedRoute, lấy URL gốc để quay lại sau khi login
const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;

const handleLogin = async (e) => {
    ...
    try {
        const data = await authService.login(userName, password);

        // Lưu vào AuthContext (tự động sync localStorage)
        login(data.token, data.user);
        const role = String(data.user?.role || data.user?.account_type || "").toLowerCase();
        navigate(role === "employer" ? ROUTES.EMPLOYER.HOME : redirectTo);
...
```

### 1.3 User Authentication State Management
Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/context/AuthContext.jsx`:
- Stored persistent keys in `localStorage`:
  - `"token"`: JWT string.
  - `"user"`: JSON-serialized user object containing `{ id, full_name, email, role, avatar, ... }`.
- In-memory state:
  - `user`: initialized with `JSON.parse(localStorage.getItem("user"))`.
  - `token`: initialized with `localStorage.getItem("token")`.
  - `isAuthenticated`: `Boolean(token && user)`.
- Roles & Normalization:
  - Inside `login(newToken, userData)` (lines 57-66):
    ```javascript
    const normalizedUser = {
      ...userData,
      id: userData?.id || userData?.userId || userData?.user_id,
      full_name: userData?.full_name || userData?.fullName || userData?.name,
      role: userData?.role || userData?.accountType || userData?.account_type,
    };
    ```
  - Standard candidate/jobseeker roles in the app: `"JobSeeker"` or `"jobseeker"` or `"candidate"`.
- Token synchronization with Axios (`src/services/api.js` lines 15-25):
  - Request interceptor adds `Authorization: Bearer ${token}` from `localStorage.getItem('token')`.
  - Response interceptor (lines 28-53) captures HTTP 401, clears `localStorage`, and redirects to `/login`.

### 1.4 Header Component & Navigation Dropdown
Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/theme/header/index.js`:
- Navigation structure (lines 48-69):
```jsx
{/* NAVIGATION MENU */}
<nav className="header-nav">
    <div className="nav-item">
        <div className="nav-title">
            Việc làm <BsChevronDown className="icon-down" /> <BsChevronUp className="icon-up" />
        </div>
        <div className="dropdown-menu">
            <Link to={ROUTES.USER.HOME} className="dropdown-item">Việc làm mới nhất</Link>
            <Link to={ROUTES.CANDIDATE.FAVORITE_JOBS} className="dropdown-item">Việc làm đã lưu</Link>
            <Link to={ROUTES.CANDIDATE.APPLIED_JOBS} className="dropdown-item">
                Việc làm đã ứng tuyển
            </Link>
        </div>
    </div>

    <div className="nav-item">
        <div className="nav-title">Hồ sơ & CV</div>
    </div>
    <div className="nav-item">
        <div className="nav-title">Công cụ</div>
    </div>
</nav>
```
- Line 63-65 shows "Hồ sơ & CV" currently defined as static text without chevrons or dropdown child items.

Inspection of `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/theme/header/style.scss`:
- Dropdown styling (lines 40-135):
  - `.nav-item`: `position: relative; font-size: 14px; cursor: pointer; height: 100%;`
  - `.nav-title`: has `.icon-down` (default visible) and `.icon-up` (default hidden `opacity: 0`).
  - `.dropdown-menu`: `position: absolute; top: 100%; left: -10px; width: 210px; background: $bg-card; box-shadow: $shadow-lg; border: 1px solid $border-light; border-radius: $radius-md; padding: 8px; z-index: 100; opacity: 0; visibility: hidden; transform: translateY(12px); transition: $transition-smooth;`
  - Pseudo-element `&::before` (`top: -15px; height: 15px; width: 100%`) acts as an invisible bridge preventing cursor exit hover dropouts.
  - Hover trigger: `.nav-item:hover .dropdown-menu` sets `opacity: 1; visibility: visible; transform: translateY(0);`.
  - Icon toggle: `.nav-item:hover .icon-down` fades out (`opacity: 0`), while `.nav-item:hover .icon-up` fades in (`opacity: 1; color: $primary`).
  - Dropdown items: `.dropdown-item` with hover state `background-color: $primary-light; color: $primary;`.

### 1.5 Styling Design Tokens (`src/style/page/_theme.scss`)
- Theme colors and tokens:
  - `$primary: #6366f1` (Indigo)
  - `$primary-light: #eef2ff`
  - `$success: #10b981` (Emerald Green)
  - `$bg-main: #f8fafc` (Slate 50)
  - `$bg-card: #ffffff` (Pure White)
  - `$text-main: #0f172a` (Slate 900)
  - `$text-muted: #64748b` (Slate 500)
  - `$border-color: #e2e8f0`, `$border-light: #f1f5f9`
  - `$shadow-sm`, `$shadow-md`, `$shadow-lg`
  - `$transition-smooth: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);`
  - Global font: `'Plus Jakarta Sans'` loaded in `public/index.html`.

---

## 2. Logic Chain

1. **Routing Registration**:
   - `src/utils/router.js` holds the centralized route mappings. Adding:
     ```javascript
     CV: {
       TEMPLATES: "/cv/templates",
       BUILDER: "/cv/builder",
     }
     ```
     provides a single source of truth referenced by both the header navigation links and route definitions.
   - For `/cv/templates` (public gallery):
     Wrapping in `<PublicLayout><CVTemplatesPage /></PublicLayout>` gives users consistent access to site navigation (Header) and Footer.
   - For `/cv/builder` (interactive studio workspace):
     Wrapping in `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>` will enforce authentication.
   - Layout choice for `/cv/builder`:
     `CandidateLayout` adds `<RightSidebar />` (floating support/feedback buttons) and `<Footer />` (large 4-column footer). An interactive full-screen A4 studio workspace with its own fixed Top Control Bar, Left Sidebar tabs, and A4 canvas requires maximum canvas area. Therefore, `/cv/builder` should be rendered either standalone (like `LoginForm`) or in a dedicated minimalist workspace wrapper without the floating `RightSidebar` and without the heavy `Footer`.

2. **Authentication Flow & Redirect Preservation**:
   - When an unauthenticated user navigates to `/cv/builder`, `ProtectedRoute.jsx` intercepts the request:
     `!isAuthenticated` triggers `<Navigate to={ROUTES.USER.LOGIN} state={{ redirectTo: location.pathname }} replace />`.
   - In `LoginForm.jsx`, line 20 extracts `const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;`.
   - On successful authentication, line 33 navigates to `redirectTo`.
   - Result: Unauthenticated users hitting `/cv/builder` are redirected to `/login`, and upon entering valid credentials, are automatically bounced straight back to `/cv/builder` without custom redirect code needing to be added.

3. **Header Dropdown Integration**:
   - The CSS in `src/pages/users/theme/header/style.scss` already targets `.nav-item`, `.nav-title`, `.icon-down`, `.icon-up`, and `.dropdown-menu`.
   - Because the CSS is class-based and not element-specific, structuring "Hồ sơ & CV" identically to "Việc làm":
     ```jsx
     <div className="nav-item">
         <div className="nav-title">
             Hồ sơ & CV <BsChevronDown className="icon-down" /> <BsChevronUp className="icon-up" />
         </div>
         <div className="dropdown-menu">
             <Link to={ROUTES.CV.TEMPLATES} className="dropdown-item">Mẫu CV xin việc</Link>
             <Link to={ROUTES.CV.BUILDER} className="dropdown-item">Tạo CV online</Link>
             <Link to={`${ROUTES.CV.BUILDER}?tab=library`} className="dropdown-item">Quản lý CV đã lưu</Link>
         </div>
     </div>
     ```
     instantly produces the exact hover dropdown animation, chevron rotation/fade, glass styling, and padding without any additional SCSS lines.

4. **Font Requirements for CV Builder**:
   - `public/index.html` currently only imports `'Plus Jakarta Sans'`.
   - Requirement R3 specifies font options: `Lexend`, `Roboto`, `Inter`, `Arial`, `Montserrat`.
   - Since `Arial` is web-safe, `Lexend`, `Roboto`, `Inter`, and `Montserrat` can be loaded dynamically via Google Fonts `<link>` in `index.html` or `@import` in CSS.

---

## 3. Caveats

1. **No External UI Library**: The project does not have Ant Design, Lucide, or Material UI installed. All new UI components (modals, tabs, sliders, color swatches) must be built using custom SCSS with standard HTML5 elements or React hooks, paired with icons from `react-icons` (`react-icons/fi`, `react-icons/bs`, `react-icons/fa`, `react-icons/ai`, `react-icons/md`).
2. **React 19 Compatibility**: React is `^19.1.1`. Libraries that rely on deprecated React 18 internals (or react-dom findDOMNode) should not be introduced. Standard React 19 hooks and CSS are recommended.
3. **Candidate Role Checking**: `ProtectedRoute` checks `["jobseeker", "candidate"]`. In `AuthContext`, user objects have normalized `role: "JobSeeker"` or `"jobseeker"`. When testing with mock accounts, ensure the account type matches this role.
4. **Layout Isolation**: If `/cv/builder` were accidentally wrapped in `CandidateLayout`, `RightSidebar.jsx` (which contains fixed floating action icons on the right) would overlap with the A4 canvas workspace or right-side controls.

---

## 4. Conclusion

- **Routing**: Ready for immediate integration. Register routes in `src/utils/router.js` (`ROUTES.CV.TEMPLATES = "/cv/templates"`, `ROUTES.CV.BUILDER = "/cv/builder"`). Register public `<CVTemplatesPage />` with `PublicLayout` and protected `<CVBuilderPage />` with `ProtectedRoute allowedRoles={["jobseeker", "candidate"]}` in `src/router.js`.
- **Header**: Integration is straightforward. Update lines 63-65 of `src/pages/users/theme/header/index.js` to render the dropdown markup. No new CSS is needed as the existing `.nav-item:hover .dropdown-menu` stylesheet in `style.scss` will handle styling automatically.
- **Auth**: Fully compatible. `ProtectedRoute` + `useAuth()` + `LoginForm` handle unauthenticated redirection and post-login return cleanly without modifications.
- **Dependencies & Icons**: Use `react-icons` (`fi`, `bs`, `fa`, `md`) for all CV icons; use native SCSS adhering to `_theme.scss` tokens (`#6366f1` Indigo primary, `#10b981` Emerald green for Save CV button, `#ffffff` card backgrounds, soft multi-layer box shadows).

---

## 5. Verification Method

To independently verify these findings:

1. **Inspect Routing Files**:
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/router.js`
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/utils/router.js`
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/components/common/ProtectedRoute.jsx`
2. **Inspect Header & SCSS**:
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/theme/header/index.js` lines 49-70
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/theme/header/style.scss` lines 40-136
3. **Inspect Auth & Redirect**:
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/context/AuthContext.jsx` lines 20-65
   - `view_file` on `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder/src/pages/users/login/LoginForm.jsx` lines 19-35
4. **Invalidation Conditions**:
   - If `src/pages/users/theme/header/style.scss` had scoped dropdown styles by specific element IDs rather than `.nav-item .dropdown-menu`, additional CSS would have been required (refuted: verified `.nav-item` is generic).
   - If `LoginForm.jsx` did not check `location.state?.redirectTo`, an unauthenticated user redirected to login would always be sent to home after logging in (refuted: verified lines 20 and 33 support `redirectTo`).
