# Handoff Report: UI Architecture, Templates, Studio Canvas & PDF Export Survey

**Agent**: Survey Explorer 2  
**Date**: 2026-10-05T16:13:00Z  
**Target Repository**: `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder`  
**Working Directory**: `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/explorer_survey_2`  
**Status**: Complete  

---

## 1. Observation

### 1.1 Installed Packages & Runtime Environment (`FE/job-finder/package.json`)
Direct observation of `package.json` (lines 5-18):
```json
"dependencies": {
  "@testing-library/dom": "^10.4.1",
  "@testing-library/jest-dom": "^6.8.0",
  "@testing-library/react": "^16.3.0",
  "@testing-library/user-event": "^13.5.0",
  "axios": "^1.12.2",
  "react": "^19.1.1",
  "react-dom": "^19.1.1",
  "react-icons": "^5.5.0",
  "react-router-dom": "^7.9.4",
  "react-scripts": "5.0.1",
  "sass": "^1.93.2",
  "web-vitals": "^2.1.4"
}
```
- **React**: Version 19 (`^19.1.1`), `react-dom` `^19.1.1`.
- **Router**: `react-router-dom` `^7.9.4`.
- **Icons**: `react-icons` `^5.5.0` (Feather `fi`, FontAwesome `fa`/`fa6`, Bootstrap `bs`, Heroicons `hi2`, Material `md`).
- **Styling**: `sass` `^1.93.2`. **Zero UI frameworks** (No Tailwind, Ant Design, Bootstrap, or MUI).
- **PDF Export**: Neither `jspdf`, `html2canvas`, nor `@react-pdf/renderer` is installed.

### 1.2 Design System Tokens & Styling Conventions
1. **SCSS Entry & Tokens** (`src/style/style.scss`, `src/style/page/_theme.scss`, `src/style/page/_all.scss`):
   - `_theme.scss` defines:
     * Brand colors: `$primary: #6366f1;` (Indigo), `$primary-hover: #4f46e5;`, `$primary-light: #eef2ff;`, `$secondary: #7c3aed;` (Violet), `$accent: #f97316;` (Amber Coral), `$accent-light: #fff7ed;`, `$success: #10b981;` (Emerald Green - line 10), `$success-light: #ecfdf5;`.
     * Neutral colors: `$bg-main: #f8fafc;` (Slate 50), `$bg-card: #ffffff;` (Pure White), `$bg-dark: #0f172a;` (Slate 900), `$text-main: #0f172a;`, `$text-muted: #64748b;`, `$text-light: #94a3b8;`, `$border-color: #e2e8f0;`, `$border-light: #f1f5f9;`.
     * Design tokens: `$radius-sm: 8px;`, `$radius-md: 12px;`, `$radius-lg: 16px;`, `$radius-full: 9999px;`, `$shadow-sm`, `$shadow-md`, `$shadow-lg`, `$transition-smooth: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);`.
   - `_all.scss` defines:
     * Global font: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;`.
     * `box-sizing: border-box;`, `.container { max-width: 1200px; }`.
   - `_responsive.scss` defines:
     * `@mixin respond-to($device)` with breakpoints `$DESKTOP` (>=1200px), `$MEDIUM_DEVICE` (992-1199px), `$TABLET_DEVICE` (768-991px), `$WIDE_MOBILE` (576-767px), `$SMALL_DEVICE` (<575px).

2. **Font Embed Status** (`public/index.html`, lines 18-20):
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
   ```
   *Only `Plus Jakarta Sans` is loaded.* The 5 requested fonts for the CV editor (`Lexend`, `Roboto`, `Inter`, `Arial`, `Montserrat`) are currently missing from Google Fonts preloading (except Arial, which is a system font).

3. **Card & Frosted Glass Conventions**:
   - `JobCard.scss` (lines 3-10): Cards use pure white `$bg-card`, `$border-color`, `$radius-md`, `$shadow-sm`, with hover elevation `transform: translateY(-4px); box-shadow: $shadow-lg; border-color: rgba($primary, 0.4);`.
   - `header/style.scss` (lines 5-7): Frosted glass pattern is already active:
     `background: rgba($bg-card, 0.85); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);`.

4. **Modal Dialog Pattern**:
   - `ApplyModal.jsx` (lines 85-93) and `FeedbackPopup.jsx` (lines 44-51):
     Fixed overlay `position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); display: flex; align-items: center; justify-content: center; z-index: 9999;` with centered card container, sticky header with close button `×` or `<FiX />`, scrollable body, and action footer.

### 1.3 Existing CV & Profile Features
1. `src/pages/users/theme/header/index.js` (lines 63-65):
   ```jsx
   <div className="nav-item">
       <div className="nav-title">Hồ sơ & CV</div>
   </div>
   ```
   "Hồ sơ & CV" is currently plain text without any dropdown menu or links.
2. `src/router.js` and `src/utils/router.js`:
   - Neither `/cv/templates` nor `/cv/builder` exists in `ROUTES` or `RouterCustom`.
3. Candidate application flow:
   - `ApplyModal.jsx` (lines 8, 45-53): Candidate application only allows uploading a binary file (`cv_file`), sent via `FormData` to `/api/applications/apply`.
   - `EmployerApplicationsPage.jsx` (lines 37-45): Employer downloads candidate CV file via `/api/applications/${id}/cv`.
4. Backend `BE/DoAnTotNghiep/DoAnTotNghiep/Controllers/users/CvController.cs`:
   - Contains a preliminary stub method `[HttpPost("generate")]` attempting to call `http://127.0.0.1:5000/process`.
5. **Finding**: There are **zero** existing CV templates, profile editors, or CV builder components in `FE/job-finder`. This subsystem is entirely new.

### 1.4 AI Service Interface (`d:/HK 1(2025-2026)/TuyenDung/python_service/app_cv.py`)
- Flask service on port 5000 (`http://127.0.0.1:5000`).
- Route `POST /api/process-cv` (lines 302-376) accepts JSON payload:
  `{ fullName, email, phone, targetRole, summary, skills, experience, education, certifications }`
  and returns:
  `{ status: "success", analysis: { cv_score, improved_summary, content_suggestions, missing_skills, strengths, overall_feedback } }`.
- Route `POST /api/generate-pdf` (lines 382-439) builds ReportLab PDF bytes and returns base64.
- Route `GET /health` (lines 447-454).
- **Finding**: `flask-cors` is NOT configured in `app_cv.py`, and endpoint `POST /api/ai/improve-text` does not exist yet. Direct client-side calls from React (`http://localhost:3000`) will fail with CORS unless CORS headers are attached or a proxy/fallback is provided.

---

## 2. Logic Chain

### 2.1 Navigation & Routing Architecture
1. **Observation 1.3.1**: The Header component has `<div className="nav-item"><div className="nav-title">Hồ sơ & CV</div></div>` sitting directly beside `<div className="nav-item">` for "Việc làm" which has `.dropdown-menu`.
2. **Observation 1.2.3**: `header/style.scss` already has `.nav-item:hover .dropdown-menu` CSS rules with animations and hover triggers.
3. **Logic Inference**: We can mirror the "Việc làm" structure for "Hồ sơ & CV" by adding `<div className="dropdown-menu">` with three `<Link>` items:
   - "Mẫu CV xin việc" -> `/cv/templates`
   - "Tạo CV online" -> `/cv/builder`
   - "Quản lý CV đã lưu" -> `/cv/builder?tab=library`
4. **Observation 1.1 & 1.2**: In `router.js`, `ROUTES.USER` and `ROUTES.CANDIDATE` can register:
   - `/cv/templates` -> wrapped in `PublicLayout` (publicly accessible).
   - `/cv/builder` -> wrapped in `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>` (candidates only; unauthenticated redirects to `/login` with `state: { redirectTo: location.pathname }`). Note: `/cv/builder` should use a dedicated `CvStudioLayout` or full-screen studio view without the bulky Public Footer to maximize canvas workspace.

### 2.2 Client-Side High-Fidelity A4 PDF Export Strategy
1. **Observation 1.1**: Neither `jspdf` nor `html2canvas` is installed, and React 19 is in use (`^19.1.1`).
2. **Technical Assessment**:
   - `html2canvas` + `jspdf`: Rasterizes DOM into canvas bitmap. Results in non-selectable text, blurry fonts on high-DPI displays or zoom, web-font rendering glitches, large PDF sizes, and known peer-dependency friction with React 19.
   - ReportLab backend (`/api/generate-pdf`): Generates a simple server-side PDF but completely ignores screen templates, custom CSS colors, fonts, and inline styles.
   - **Vector Print CSS (`window.print()` with `@media print`)**:
     * 100% Vector sharp: Output text is fully selectable, vector glyphs are sharp at any DPI.
     * Preserves exact CSS styling: Flexbox, grid, gradients, colors, custom fonts, borders, paddings.
     * Dimensions: Exactly `210mm x 297mm` matching international A4 standards.
     * Zero external dependencies: Zero bundle cost, zero risk of React 19 incompatibility.
3. **Logic Inference**: The optimal strategy is a **Native Vector Print Engine**:
   - Apply `@page { size: A4 portrait; margin: 0; }`.
   - On `@media print`: hide all UI chrome (header, sidebar drawer, floating formatting toolbar, control buttons, zoom controls) using `display: none !important;`.
   - Render `#cv-a4-canvas` with `-webkit-print-color-adjust: exact; print-color-adjust: exact;` at `width: 210mm; min-height: 297mm; margin: 0; box-shadow: none;`.
   - In addition, provide a one-click "Tải PDF" button that triggers `window.print()` and presents an intuitive tooltip guide ("Chọn 'Lưu dưới dạng PDF'").

### 2.3 State Management & 100% Data Preservation on Template Switch
1. **Requirement R3 & R2**: When switching templates, 100% of candidate data must remain intact.
2. **Logic Architecture**: Decouple **CV Content Data** from **Visual Presentation Settings**:
   ```
   CV State = {
     data: { personal, summary, experience, education, skills, projects, certifications, activities, awards, interests, references },
     settings: { templateId, themeColor, fontFamily, fontSize, lineHeight, cvLanguage, layout, visibleSections, sectionOrder }
   }
   ```
3. When the user switches templates in the "Đổi mẫu CV" drawer or from gallery:
   - Only `settings.templateId` changes.
   - All entries in `data` are preserved with zero mutation.
   - Each template component receives the uniform `data` and `settings` props and renders its specialized layout.
4. **Undo / Redo Architecture**:
   - Managed via a lightweight History Stack hook (`useCvHistory`):
     * `past`: array of previous state snapshots.
     * `present`: current state.
     * `future`: array of undone state snapshots.
     * Actions: `commit(newState)`, `undo()`, `redo()`, `canUndo`, `canRedo`.
5. **Persistence**:
   - Active draft auto-saved to `localStorage.getItem("topjob_active_cv_draft")` with debounce (500ms).
   - "Lưu CV" emerald green button saves to `localStorage.getItem("topjob_cv_library")` (array of saved CV items with `id`, `title`, `updatedAt`, `templateId`, `data`, `settings`).

### 2.4 Typography & Multi-font Loading
1. **Observation 1.2.2**: `public/index.html` only loads `Plus Jakarta Sans`.
2. **Requirement R3**: Font selection must support `Lexend`, `Roboto`, `Inter`, `Arial`, `Montserrat`.
3. **Logic Inference**:
   - Embed Google Fonts in `public/index.html` or `@import` in `src/style/page/_all.scss`:
     ```html
     <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Lexend:wght@300;400;500;600;700&family=Montserrat:wght@300;400;500;600;700&family=Roboto:wght@300;400;500;700&display=swap" rel="stylesheet">
     ```
   - Provide a Font Map utility:
     * `Lexend` -> `'Lexend', sans-serif`
     * `Roboto` -> `'Roboto', sans-serif`
     * `Inter` -> `'Inter', sans-serif`
     * `Arial` -> `Arial, Helvetica, sans-serif`
     * `Montserrat` -> `'Montserrat', sans-serif`

---

## 3. Architectural Building Blocks

### 3.1 Template Gallery Page (`/cv/templates`)
**File Directory**: `FE/job-finder/src/pages/users/cvTemplates/`
- `CvTemplatesPage.jsx`: Main gallery page
- `CvTemplatesPage.scss`: Clean white aesthetic, soft shadows, responsive grid
- `components/TemplateCard.jsx`: Card with live color swatch switcher, realistic A4 thumbnail, preview & use buttons
- `components/TemplatePreviewModal.jsx`: Full-scale preview modal with zoom and action buttons
- `components/CategoryPills.jsx`: 7 filter categories (Tất cả, Đơn giản, Chuyên nghiệp, Hiện đại, Ấn tượng, Harvard, ATS)
- `components/LanguageFilter.jsx`: Language filter dropdown (Tiếng Việt, Tiếng Anh, Tiếng Nhật)
- `data/templateRegistry.js`: Metadata, descriptions, badges, color palettes, and default layouts for all 6 templates.

#### The 6 Templates & Category Mapping:
| Template ID | Name (Tên mẫu) | Categories | Layout Style | Ideal For |
|---|---|---|---|---|
| `standard` | Tiêu chuẩn | Tất cả, Đơn giản, Chuyên nghiệp | Header with contact pills, 2-column body, accent divider lines | Tất cả ngành nghề |
| `entry-level` | Tiêu chuẩn ít kinh nghiệm | Tất cả, Đơn giản, Hiện đại | Prominent education, highlighted skills & projects, concise summary | Sinh viên, Fresher, Intern |
| `elegant` | Thanh lịch | Tất cả, Chuyên nghiệp, Ấn tượng | Left tinted sidebar with photo & skills, right main experience timeline | Chuyên viên, Quản lý |
| `modern` | Hiện đại | Tất cả, Hiện đại, Ấn tượng | Top gradient banner, modern badges, bold typography (Montserrat/Lexend) | IT, Marketing, Designer |
| `harvard` | Harvard | Tất cả, Chuyên nghiệp, Harvard | Pure 1-column, serif/classic typography, centered header, zero photo, academic rules | Du học, Tài chính, Consulting |
| `ats` | ATS Chuẩn | Tất cả, Đơn giản, ATS | Ultra-clean single column, high contrast, zero parsing obstacles, standard headers | Ứng tuyển tập đoàn nước ngoài |

### 3.2 Interactive CV Studio Workspace (`/cv/builder`)
**File Directory**: `FE/job-finder/src/pages/users/cvBuilder/`
- `CvBuilderPage.jsx`: Top-level studio orchestrator
- `CvBuilderPage.scss`: Workspace styling, frosted glass toolbars, A4 canvas layout
- `components/TopControlBar/TopControlBar.jsx`:
  * Editable CV title (`"CV chưa đặt tên"`)
  * Undo / Redo buttons with disabled/active state
  * "Xem trước" toggle switch
  * "Lưu CV" Emerald Green (`#10b981`) button with save status indicator
  * "Tải PDF" vector export button
  * Zoom controls (50% to 150% with `-`, `+`, `Fit` button)
- `components/SidebarDrawers/`:
  * `SidebarTabs.jsx`: Vertical icon rail with 6 tabs
  * `DesignDrawer.jsx`: Language select, Font family (5 fonts), Font size, Line height slider (1.0 - 2.0), Theme color palette dots
  * `SectionsDrawer.jsx`: 10 section toggle switches + "Thêm mục"
  * `LayoutDrawer.jsx`: Layout switcher (1 column, 2 column left, 2 column right, balanced) + Section order drag/reorder
  * `SwitchTemplateDrawer.jsx`: Instant template switcher preserving 100% data
  * `AiCopilotDrawer.jsx`: AI Score gauge (0-100), AI suggestions, one-click "Áp dụng vào CV", missing skills recommendation, local fallback
  * `LibraryDrawer.jsx`: List of saved CVs, open, duplicate, rename, delete
- `components/Canvas/`:
  * `A4Canvas.jsx`: A4 container (210mm x 297mm) with zoom scaling and realistic depth shadow
  * `InlineToolbar.jsx`: Floating formatting toolbar on text selection (Bold, Italic, Underline, Font size, Color, "AI Viết lại" sparkle button)
  * `InlineEditable.jsx`: Controlled inline text element with placeholder support
  * `AvatarUpload.jsx`: Candidate avatar upload with shape toggle (circle/square) and remove
  * `ItemHoverControls.jsx`: Hover row actions: "+" to insert item, Trash to delete, Up/Down to move
- `components/Templates/`:
  * `StandardTemplate.jsx`
  * `EntryLevelTemplate.jsx`
  * `ElegantTemplate.jsx`
  * `ModernTemplate.jsx`
  * `HarvardTemplate.jsx`
  * `AtsTemplate.jsx`
- `hooks/`:
  * `useCvState.js`: Master state manager with starter data initialization
  * `useCvHistory.js`: Undo / Redo stack management
  * `useCvStorage.js`: Auto-save and library persistence in `localStorage`
- `services/aiCvService.js`:
  * Connects to `http://127.0.0.1:5000/api/process-cv` and `/api/ai/improve-text`
  * Seamless fallback engine: If Python service is offline, produces intelligent contextual Vietnamese suggestions and scores locally.

---

## 4. Caveats

1. **Python Flask CORS**: `python_service/app_cv.py` does not currently include `flask_cors`. When the frontend is connected, either `CORS(app)` must be added to `app_cv.py` or the frontend must use an HTTP proxy / fallback service.
2. **ReportLab vs. Print CSS**: The ReportLab PDF generator in `python_service/app_cv.py` produces a basic server-side PDF that does not match the frontend's visual templates (no custom layout, no web fonts, no gradients). Client-side Print CSS provides the authentic 1:1 pixel-perfect A4 export.
3. **No Caveats on Architecture**: The React 19 and SCSS setup fully accommodates all required components without external library conflicts.

---

## 5. Conclusion

1. **UI & Theme**: `FE/job-finder` has a well-structured SCSS token architecture in `src/style/page/_theme.scss`. The CV ecosystem will natively use `$bg-card (#ffffff)`, `$primary (#6366f1)`, `$success (#10b981)`, `$border-color (#e2e8f0)`, and soft multi-layer box shadows.
2. **Icons**: `react-icons` `^5.5.0` provides all required icons (Feather, FontAwesome, Bootstrap). No extra icon package is necessary.
3. **Typography**: Google Fonts for `Lexend`, `Roboto`, `Inter`, and `Montserrat` must be added to `index.html` or `_all.scss` to support the font switcher.
4. **PDF Export**: The highest-fidelity, zero-dependency strategy is a dedicated CSS Print Engine (`@media print` + `@page { size: A4 portrait; margin: 0; }` + `window.print()`).
5. **Data Preservation**: Full data safety across template switching is achieved by cleanly separating content JSON data from visual presentation settings.
6. **Routing & Guards**: `/cv/templates` is public under `PublicLayout`. `/cv/builder` is protected for jobseekers/candidates via `ProtectedRoute`, rendering in a focused studio view.

---

## 6. Verification Method

1. **Verify Test Runner Integrity**:
   Run:
   ```pwsh
   cd "d:/HK 1(2025-2026)/TuyenDung/FE/job-finder"
   npm test -- --watchAll=false --passWithNoTests
   ```
   *Expected outcome*: Exits with code 0.

2. **Verify Theme Variables**:
   Inspect `FE/job-finder/src/style/page/_theme.scss` to confirm presence of `$success`, `$primary`, `$bg-card`, and `$shadow-md`.

3. **Verify Header Navigation**:
   Inspect `FE/job-finder/src/pages/users/theme/header/index.js` (lines 63-65) to verify "Hồ sơ & CV" element.

4. **Verify Route Definitions**:
   Inspect `FE/job-finder/src/utils/router.js` and `FE/job-finder/src/router.js`.
