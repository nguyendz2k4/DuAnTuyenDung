# Original User Request

## 2026-10-05T16:01:56Z

Implement a comprehensive CV creation ecosystem ("Hồ sơ & CV") with a rich template gallery (/cv/templates) and an interactive WYSIWYG A4 CV editor studio (/cv/builder) connected to a Gemini AI service (python_service), adhering to modern clean white aesthetics with soft elevation shadows and backdrop blur.

Working directory: d:/HK 1(2025-2026)/TuyenDung/FE/job-finder
Integrity mode: development

Requirements and acceptance criteria as documented in prompt_draft.md:

### R1. Navigation & Routing
- In `Header` (`FE/job-finder/src/pages/users/theme/header`), make "Hồ sơ & CV" an interactive hover dropdown containing child items:
  - "Mẫu CV xin việc" -> `/cv/templates`
  - "Tạo CV online" -> `/cv/builder`
  - "Quản lý CV đã lưu" -> `/cv/builder?tab=library`
- In `router.js` and `utils/router.js`, register `/cv/templates` (public) and `/cv/builder` (protected for candidates/jobseekers, redirecting unauthenticated users to `/login`).

### R2. Template Gallery Page (`/cv/templates`)
- Category filter pills: Tất cả, Đơn giản, Chuyên nghiệp, Hiện đại, Ấn tượng, Harvard, ATS.
- Language filter dropdown: Tiếng Việt, Tiếng Anh, Tiếng Nhật.
- Template cards grid with realistic preview thumbnails, dynamic color swatch selector (changing theme color live on card), template names (Tiêu chuẩn, Tiêu chuẩn ít kinh nghiệm, Thanh lịch, Hiện đại, Harvard, ATS), and action buttons ("Dùng mẫu này" navigating to `/cv/builder?template=:id`, "Xem trước" modal).

### R3. Interactive CV Studio Workspace (`/cv/builder`)
- Dominant visual theme: Crisp pure white `#ffffff`, subtle multi-layer elevation shadows, frosted glass backdrop-blur toolbars (`backdrop-filter: blur(14px)`), light delicate borders.
- Top Control Bar: editable CV title ("CV chưa đặt tên"), Undo/Redo history stack, "Xem trước" preview toggle, "Lưu CV" emerald green button, "Tải PDF" button, zoom controls (50% - 150%).
- Left Sidebar with 6 slide-out tabs:
  1. "Thiết kế & Font": CV language, font selection (Lexend, Roboto, Inter, Arial, Montserrat), font size slider, line height slider (1.0 - 2.0), theme color palette dots.
  2. "Thêm mục": Toggle/add sections (Mục tiêu, Học vấn, Kinh nghiệm, Kỹ năng, Hoạt động, Chứng chỉ, Dự án, Giải thưởng, Sở thích, Người tham chiếu).
  3. "Bố cục": Change layout structure (1-column ATS, 2-column left/right, 2-column balanced), reorder sections with up/down arrows.
  4. "Đổi mẫu CV": Seamlessly switch templates while preserving 100% of entered user data.
  5. "Gợi ý viết CV": AI Co-pilot connecting to `python_service` for CV scoring (0-100), improved summary suggestion, and missing skill recommendations.
  6. "Thư viện CV": View saved CV drafts, duplicate, delete.
- Canvas A4 Paper:
  - Accurate A4 proportions (210mm x 297mm), realistic paper depth shadow.
  - WYSIWYG inline editable text with placeholders.
  - Candidate avatar image upload & position adjust.
  - Hover actions on items: "+" to add row, trash to delete row, reorder controls.
  - Floating Inline Formatting Toolbar on text selection/focus: Font size, Font family, Text color, Bold, Italic, Underline, and "AI Viết lại" sparkle button.

### R4. AI Microservice Integration (`python_service`)
- Connect with Flask backend at `http://127.0.0.1:5000/api/process-cv` and add support for CORS and `/api/ai/improve-text`.
- Provide smooth frontend fallback / demo AI responses if the Python service is offline.

### R5. Client-Side High-Fidelity PDF Export
- 1:1 Pixel-perfect A4 PDF export using browser print styles / vector rendering preserving exact fonts, margins, colors, and layout.

## Acceptance Criteria

### Functional & Visual Quality
- [ ] Hovering over "Hồ sơ & CV" opens smooth dropdown menu with child links.
- [ ] `/cv/templates` displays all 7 categories and interactive color swatches.
- [ ] Clicking "Dùng mẫu này" opens `/cv/builder` pre-populated with realistic rich starter data.
- [ ] A4 Canvas allows typing directly into any field with immediate visual feedback.
- [ ] Floating toolbar appears on text selection with formatting options and AI rewrite.
- [ ] Left drawer tabs (Thiết kế & Font, Thêm mục, Bố cục, Đổi mẫu CV, AI Gợi ý, Thư viện) function smoothly.
- [ ] Switching templates keeps all entered data intact.
- [ ] Export PDF produces a clean, high-resolution document matching on-screen design.
- [ ] Design strictly follows crisp white palette with soft shadows and frosted glass backdrop blur.
