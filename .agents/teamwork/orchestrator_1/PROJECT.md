# Project: CV Creation Ecosystem ("Hồ sơ & CV")

## Architecture
- **Frontend Subsystem**: `FE/job-finder` (React 19, React Router v7, Sass, Context API, `react-icons`).
  - Navigation & Dropdown: `src/pages/users/theme/header/`
  - Routes: `src/router.js`, `src/utils/router.js`
  - Auth Guard: `src/components/common/ProtectedRoute.jsx`
  - Gallery: `src/pages/users/cvTemplates/`
  - Studio Workspace: `src/pages/users/cvBuilder/`
  - AI Client SDK: `src/services/cvAiService.js`
- **Backend AI Subsystem**: `python_service` (Python 3.12, Flask, CORS, `google-generativeai`, `python-dotenv`).
  - App Entry: `python_service/app_cv.py`
  - Dependencies: `python_service/requirements.txt`
  - Environment: `python_service/.env` (and `.env.example`)
  - Endpoints:
    - `GET /health`
    - `POST /api/process-cv`
    - `POST /api/ai/improve-text`

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Header "Hồ sơ & CV" Dropdown | Interactive hover dropdown with 3 child links (Mẫu CV xin việc, Tạo CV online, Quản lý CV đã lưu) | M1 | ORIGINAL_REQUEST § R1 |
| 2 | Route Registration | Register `/cv/templates` (public) and `/cv/builder` (protected for jobseekers) in router.js and utils/router.js | M1 | ORIGINAL_REQUEST § R1 |
| 3 | Auth Guard & Redirection | Unauthenticated access to `/cv/builder` redirects to `/login` with redirectTo state preservation | M1 | ORIGINAL_REQUEST § R1 |
| 4 | AI Backend Dependencies & Config | Setup `requirements.txt`, `.env.example`, and load_dotenv() in python_service | M2 | ORIGINAL_REQUEST § R4 |
| 5 | AI Flask CORS Configuration | Enable CORS on python_service with OPTIONS preflight and headers hook | M2 | ORIGINAL_REQUEST § R4 |
| 6 | AI Text Improvement Endpoint | Implement `POST /api/ai/improve-text` with ATS optimization & action verb prompts | M2 | ORIGINAL_REQUEST § R4 |
| 7 | Frontend AI SDK & Fallback Engine | `src/services/cvAiService.js` with timeout handling and smart offline Vietnamese heuristics | M2 | ORIGINAL_REQUEST § R4 |
| 8 | Template Gallery Page Shell | `/cv/templates` page with hero banner, responsive grid, clean white aesthetic | M3 | ORIGINAL_REQUEST § R2 |
| 9 | Category Filter Pills | 7 category pills (Tất cả, Đơn giản, Chuyên nghiệp, Hiện đại, Ấn tượng, Harvard, ATS) | M3 | ORIGINAL_REQUEST § R2 |
| 10 | Language Filter Dropdown | Filter templates by language (Tiếng Việt, Tiếng Anh, Tiếng Nhật) | M3 | ORIGINAL_REQUEST § R2 |
| 11 | Template Cards & Live Color Swatches | 6 templates with cards, badges, descriptions, dynamic color swatch changer | M3 | ORIGINAL_REQUEST § R2 |
| 12 | Template Preview Modal | Fullscreen/modal preview of selected template with zoom and "Dùng mẫu này" button | M3 | ORIGINAL_REQUEST § R2 |
| 13 | Gallery Navigation to Builder | "Dùng mẫu này" navigates to `/cv/builder?template=:id` with template applied | M3 | ORIGINAL_REQUEST § R2 |
| 14 | CV Studio Workspace Shell | `/cv/builder` with crisp white palette, soft elevation shadows, frosted glass blur | M4 | ORIGINAL_REQUEST § R3 |
| 15 | Top Control Bar | Editable CV title, Undo/Redo stack, "Xem trước" toggle, Emerald green "Lưu CV", "Tải PDF", Zoom (50%-150%) | M4 | ORIGINAL_REQUEST § R3 |
| 16 | A4 Canvas & WYSIWYG Editing | 210mm x 297mm canvas with realistic depth shadow, inline editable text, placeholders | M4 | ORIGINAL_REQUEST § R3 |
| 17 | Candidate Avatar Upload | Image upload, circular/square crop, repositioning and removal on canvas | M4 | ORIGINAL_REQUEST § R3 |
| 18 | Canvas Item Hover Controls | Hover action buttons on list items: "+" add row, trash delete row, move up/down | M4 | ORIGINAL_REQUEST § R3 |
| 19 | Floating Formatting Toolbar | Toolbar appearing on text selection with Bold, Italic, Underline, Font size, Color, and AI sparkle button | M4 | ORIGINAL_REQUEST § R3 |
| 20 | Sidebar Drawer: Design & Font | CV language, font selection (Lexend, Roboto, Inter, Arial, Montserrat), font size, line height (1.0-2.0), color palette | M5 | ORIGINAL_REQUEST § R3 |
| 21 | Sidebar Drawer: Add Section | Toggle/add 10 sections (Mục tiêu, Học vấn, Kinh nghiệm, Kỹ năng, Hoạt động, Chứng chỉ, Dự án, Giải thưởng, Sở thích, Tham chiếu) | M5 | ORIGINAL_REQUEST § R3 |
| 22 | Sidebar Drawer: Layout Structure | Switch layout (1-col ATS, 2-col left, 2-col right, 2-col balanced) + section reorder | M5 | ORIGINAL_REQUEST § R3 |
| 23 | Sidebar Drawer: Switch Template | Seamlessly switch between 6 templates while preserving 100% entered user data | M5 | ORIGINAL_REQUEST § R3 |
| 24 | Sidebar Drawer: AI Co-pilot | CV scoring (0-100), improved summary suggestion, missing skill recommendations | M5 | ORIGINAL_REQUEST § R3 |
| 25 | Sidebar Drawer: CV Library | View saved CV drafts, duplicate, rename, delete, load from localStorage | M5 | ORIGINAL_REQUEST § R3 |
| 26 | Vector Print Engine | `@media print` and `@page A4` CSS rules hiding UI chrome, preserving exact vector typography & colors | M6 | ORIGINAL_REQUEST § R5 |
| 27 | Client-side 1:1 A4 PDF Export | One-click button triggering print engine with guidance tooltip and pixel-perfect output | M6 | ORIGINAL_REQUEST § R5 |
| 28 | Full E2E Test Suite (Tiers 1-4) | Comprehensive opaque-box test suite verifying all 27 features | M7 | Dual Track Protocol |
| 29 | Adversarial Coverage Hardening (Tier 5) | White-box stress testing, edge cases, concurrent operations, layout extreme resilience | M7 | Dual Track Protocol |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Navigation & Routing | Features 1, 2, 3 | none | PLANNED |
| M2 | AI Microservice Backend & Frontend Client | Features 4, 5, 6, 7 | none | PLANNED |
| M3 | Template Gallery Page | Features 8, 9, 10, 11, 12, 13 | M1 | PLANNED |
| M4 | CV Studio Core Workspace & Canvas | Features 14, 15, 16, 17, 18, 19 | M1, M2 | PLANNED |
| M5 | Studio Drawers, Deep Features & AI | Features 20, 21, 22, 23, 24, 25 | M4, M2 | PLANNED |
| M6 | Client-Side High-Fidelity A4 PDF Export | Features 26, 27 | M4, M5 | PLANNED |
| M7 | Full E2E Test Pass & Adversarial Hardening | Features 28, 29 | M1-M6, TEST_READY | PLANNED |

## Interface Contracts
### Header ↔ Router
- `Link` to `ROUTES.CV.TEMPLATES` (`/cv/templates`)
- `Link` to `ROUTES.CV.BUILDER` (`/cv/builder`)
- `Link` to `${ROUTES.CV.BUILDER}?tab=library`

### Gallery ↔ Studio
- Template Card "Dùng mẫu này" navigates to `/cv/builder?template=${templateId}`
- If user clicks "Tạo CV online" without template param, default to `"standard"` template.
- Studio reads `searchParams.get("template")` on mount to initialize `settings.templateId`.

### Frontend Studio ↔ AI Microservice
- Base URL: `http://127.0.0.1:5000` (configurable via `REACT_APP_AI_SERVICE_URL`)
- Request to `POST /api/process-cv`:
  `{ fullName, email, phone, targetRole, summary, skills, experience, education, certifications }`
- Response:
  `{ status: "success", analysis: { cv_score, improved_summary, content_suggestions, missing_skills, strengths, overall_feedback } }`
- Request to `POST /api/ai/improve-text`:
  `{ text, context, tone, targetRole }`
- Response:
  `{ status: "success", data: { original_text, improved_text, suggestions, keywords_added, explanation } }`
- Offline Fallback: If network fails or timeout (8s), `cvAiService.js` returns deterministic local Vietnamese heuristics marked with `isOfflineFallback: true`.

### CV Data Model (100% Data Preservation)
```javascript
{
  title: "CV chưa đặt tên",
  updatedAt: "2026-10-05T16:00:00Z",
  data: {
    personal: { fullName, email, phone, address, website, github, linkedin, avatar, title },
    summary: "...",
    experience: [{ id, company, role, startDate, endDate, current, description, achievements }],
    education: [{ id, school, degree, field, startDate, endDate, grade, description }],
    skills: [{ id, name, level, category }],
    projects: [{ id, name, role, link, startDate, endDate, description, technologies }],
    certifications: [{ id, name, issuer, date, link }],
    activities: [{ id, organization, role, startDate, endDate, description }],
    awards: [{ id, title, issuer, date, description }],
    interests: [{ id, name }],
    references: [{ id, name, company, role, email, phone }]
  },
  settings: {
    templateId: "standard", // "standard" | "entry-level" | "elegant" | "modern" | "harvard" | "ats"
    themeColor: "#6366f1",
    fontFamily: "Inter", // "Lexend" | "Roboto" | "Inter" | "Arial" | "Montserrat"
    fontSize: 14, // 12 - 16
    lineHeight: 1.5, // 1.0 - 2.0
    cvLanguage: "vi", // "vi" | "en" | "ja"
    layout: "2-column-left", // "1-column" | "2-column-left" | "2-column-right" | "2-column-balanced"
    visibleSections: {
      summary: true,
      experience: true,
      education: true,
      skills: true,
      projects: true,
      certifications: true,
      activities: false,
      awards: false,
      interests: false,
      references: false
    },
    sectionOrder: ["summary", "experience", "education", "skills", "projects", "certifications", "activities", "awards", "interests", "references"]
  }
}
```

## Code Layout
- `FE/job-finder/src/utils/router.js`: Route definitions
- `FE/job-finder/src/router.js`: Route registration with layouts and ProtectedRoute
- `FE/job-finder/src/pages/users/theme/header/index.js`: Header dropdown markup
- `FE/job-finder/src/services/cvAiService.js`: AI microservice SDK with offline fallback
- `FE/job-finder/src/pages/users/cvTemplates/`: Template Gallery components and styles
- `FE/job-finder/src/pages/users/cvBuilder/`: Interactive CV Studio Workspace, components, drawers, templates, hooks, and styles
- `python_service/app_cv.py`: Flask service with CORS and `/api/ai/improve-text`
- `python_service/requirements.txt`: Python dependencies
- `python_service/.env.example`: Environment variables template
