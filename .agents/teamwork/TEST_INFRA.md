# Test Infrastructure & Methodology Specification

## 1. Overview & Philosophy
The **CV Creation Ecosystem ("Hồ sơ & CV")** test infrastructure implements a rigorous **Dual-Track Opaque-Box Quality Assurance Methodology**. The test suite treats user-facing interfaces and interface contracts as black/opaque boxes, verifying outputs and state transformations exclusively against the authoritative requirements in `ORIGINAL_REQUEST.md` and `PROJECT.md`.

No tests are written as facades. Every assertion verifies concrete functional behavior, strict data preservation invariants, layout resilience, security sanitization, and end-to-end user workflows.

---

## 2. Test Architecture & Runner Setup

### Test Environment
- **Framework**: Jest with React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`)
- **Host Subsystem**: `FE/job-finder` (React 19, React Router v7, Sass)
- **Polyfill & Harness**:
  - `src/setupTests.js`: Configures Jest DOM matchers, `window.matchMedia` mocks, and Node.js `TextEncoder`/`TextDecoder` polyfills for React 19 / React Router v7 compatibility.
  - `src/__mocks__/axios.js`: Clean resilient mock providing request/response Promise resolution across all test runs without being wiped by CRA `resetMocks`.
  - `src/testUtils/cvTestUtils.js`: Reusable contract fixtures, data model generators, validation oracles, and module resolvers.

### Standard Test Execution
From `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder`:
```bash
npm test -- --watchAll=false
```

---

## 3. The 4-Tier Opaque-Box Methodology

The test suite is structured into 4 foundational tiers plus an adversarial hardening tier:

| Tier | Name | Target & Philosophy | Test File | Test Count |
|------|------|---------------------|-----------|------------|
| **Tier 1** | **Feature Coverage** | Primary happy-path and contract verification (>=5 test cases per feature for Features 1-27). | `tier1_navigation_routes.test.js`<br>`tier1_ai_service.test.js`<br>`tier1_template_gallery.test.js`<br>`tier1_cv_builder_core.test.js`<br>`tier1_sidebar_drawers.test.js`<br>`tier1_vector_pdf_export.test.js`<br>`routes_registration.test.js` | 143 |
| **Tier 2** | **Boundary & Corner Cases** | Extreme text lengths, diacritics, empty states, XSS sanitization, slider bounds, quota exhaustion, corrupt storage. | `tier2_boundary_corner.test.js` | 20 |
| **Tier 3** | **Cross-Feature Combinations** | Pairwise interactions (Template switch x data invariance, section toggle x reorder, floating toolbar x undo, AI suggestion x undo). | `tier3_cross_feature.test.js` | 10 |
| **Tier 4** | **Real-World Scenarios** | 5 complete realistic end-to-end user journeys (Fresh Graduate, Senior Tech Lead, Career Switcher, ATS Applicant, Offline Emergency Edit). | `tier4_real_world_scenarios.test.js` | 5 |
| **Tier 5** | **Adversarial Hardening** | Stress testing rapid state changes, 50x undo/redo cycles, nested HTML injection, 50 drafts storage stress, screen resize resilience. | `tier5_adversarial_hardening.test.js` | 10 |
| **Total** | | **Comprehensive Test Suite** | **11 Test Suites** | **188 Tests** |

---

## 4. Feature Inventory Mapping (Features 1 - 29)

Every feature in `PROJECT.md § Feature Inventory` is mapped to explicit test coverage:

| # | Feature | Milestone | Primary Test Suite | Specific Test Cases |
|---|---------|-----------|--------------------|---------------------|
| 1 | Header "Hồ sơ & CV" Dropdown | M1 | `tier1_navigation_routes.test.js` | T1.1.1, T1.1.2, T1.1.3, T1.1.4, T1.1.5 |
| 2 | Route Registration | M1 | `tier1_navigation_routes.test.js` | T1.2.1, T1.2.2, T1.2.3, T1.2.4, T1.2.5 |
| 3 | Auth Guard & Redirection | M1 | `tier1_navigation_routes.test.js` | T1.3.1, T1.3.2, T1.3.3, T1.3.4, T1.3.5 |
| 4 | AI Backend Dependencies & Config | M2 | `tier1_ai_service.test.js` | T1.4.1, T1.4.2, T1.4.3, T1.4.4, T1.4.5 |
| 5 | AI Flask CORS Configuration | M2 | `tier1_ai_service.test.js` | T1.5.1, T1.5.2, T1.5.3, T1.5.4, T1.5.5 |
| 6 | AI Text Improvement Endpoint | M2 | `tier1_ai_service.test.js` | T1.6.1, T1.6.2, T1.6.3, T1.6.4, T1.6.5 |
| 7 | Frontend AI SDK & Fallback Engine | M2 | `tier1_ai_service.test.js` | T1.7.1, T1.7.2, T1.7.3, T1.7.4, T1.7.5 |
| 8 | Template Gallery Page Shell | M3 | `tier1_template_gallery.test.js` | T1.8.1, T1.8.2, T1.8.3, T1.8.4, T1.8.5 |
| 9 | Category Filter Pills | M3 | `tier1_template_gallery.test.js` | T1.9.1, T1.9.2, T1.9.3, T1.9.4, T1.9.5 |
| 10 | Language Filter Dropdown | M3 | `tier1_template_gallery.test.js` | T1.10.1, T1.10.2, T1.10.3, T1.10.4, T1.10.5 |
| 11 | Template Cards & Live Color Swatches | M3 | `tier1_template_gallery.test.js` | T1.11.1, T1.11.2, T1.11.3, T1.11.4, T1.11.5 |
| 12 | Template Preview Modal | M3 | `tier1_template_gallery.test.js` | T1.12.1, T1.12.2, T1.12.3, T1.12.4, T1.12.5 |
| 13 | Gallery Navigation to Builder | M3 | `tier1_template_gallery.test.js` | T1.13.1, T1.13.2, T1.13.3, T1.13.4, T1.13.5 |
| 14 | CV Studio Workspace Shell | M4 | `tier1_cv_builder_core.test.js` | T1.14.1, T1.14.2, T1.14.3, T1.14.4, T1.14.5 |
| 15 | Top Control Bar | M4 | `tier1_cv_builder_core.test.js` | T1.15.1, T1.15.2, T1.15.3, T1.15.4, T1.15.5 |
| 16 | A4 Canvas & WYSIWYG Editing | M4 | `tier1_cv_builder_core.test.js` | T1.16.1, T1.16.2, T1.16.3, T1.16.4, T1.16.5 |
| 17 | Candidate Avatar Upload | M4 | `tier1_cv_builder_core.test.js` | T1.17.1, T1.17.2, T1.17.3, T1.17.4, T1.17.5 |
| 18 | Canvas Item Hover Controls | M4 | `tier1_cv_builder_core.test.js` | T1.18.1, T1.18.2, T1.18.3, T1.18.4, T1.18.5 |
| 19 | Floating Formatting Toolbar | M4 | `tier1_cv_builder_core.test.js` | T1.19.1, T1.19.2, T1.19.3, T1.19.4, T1.19.5 |
| 20 | Sidebar Drawer: Design & Font | M5 | `tier1_sidebar_drawers.test.js` | T1.20.1, T1.20.2, T1.20.3, T1.20.4, T1.20.5 |
| 21 | Sidebar Drawer: Add Section | M5 | `tier1_sidebar_drawers.test.js` | T1.21.1, T1.21.2, T1.21.3, T1.21.4, T1.21.5 |
| 22 | Sidebar Drawer: Layout Structure | M5 | `tier1_sidebar_drawers.test.js` | T1.22.1, T1.22.2, T1.22.3, T1.22.4, T1.22.5 |
| 23 | Sidebar Drawer: Switch Template | M5 | `tier1_sidebar_drawers.test.js` | T1.23.1, T1.23.2, T1.23.3, T1.23.4, T1.23.5 |
| 24 | Sidebar Drawer: AI Co-pilot | M5 | `tier1_sidebar_drawers.test.js` | T1.24.1, T1.24.2, T1.24.3, T1.24.4, T1.24.5 |
| 25 | Sidebar Drawer: CV Library | M5 | `tier1_sidebar_drawers.test.js` | T1.25.1, T1.25.2, T1.25.3, T1.25.4, T1.25.5 |
| 26 | Vector Print Engine | M6 | `tier1_vector_pdf_export.test.js` | T1.26.1, T1.26.2, T1.26.3, T1.26.4, T1.26.5 |
| 27 | Client-side 1:1 A4 PDF Export | M6 | `tier1_vector_pdf_export.test.js` | T1.27.1, T1.27.2, T1.27.3, T1.27.4, T1.27.5 |
| 28 | Full E2E Test Suite (Tiers 1-4) | M7 | `tier5_adversarial_hardening.test.js` | T5.28.1, T5.28.2, T5.28.3, T5.28.4, T5.28.5 |
| 29 | Adversarial Coverage Hardening | M7 | `tier5_adversarial_hardening.test.js` | T5.29.1, T5.29.2, T5.29.3, T5.29.4, T5.29.5 |

---

## 5. Key Quality Invariants Enforced
1. **100% Data Preservation Invariant**: Switching between any of the 6 templates (standard, entry-level, elegant, modern, harvard, ats) or 4 layouts never modifies or drops candidate data.
2. **Deterministic Offline Fallback**: If the Python Flask service is offline or times out (8s threshold), the frontend gracefully provides high-quality Vietnamese text heuristics marked with `isOfflineFallback: true`.
3. **Security Sanitization**: Text fields subjected to adversarial XSS injection payloads (`<script>`, `<svg onload>`, `<iframe javascript:>`) are sanitized before rendering.
4. **Strict Boundary Clamping**: Zoom is clamped to `[0.5, 1.5]`, font size to `[12, 16]`, and line height to `[1.0, 2.0]`.
5. **Layout Isolation**: `/cv/builder` renders standalone without legacy `RightSidebar` or `Footer`.
