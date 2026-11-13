# BRIEFING — 2026-10-05T16:26:00Z

## Mission
Analyze the exact drop-in implementation strategy for registering CV routes: ROUTES.CV = { TEMPLATES: "/cv/templates", BUILDER: "/cv/builder" }, public route /cv/templates with PublicLayout, protected route /cv/builder with ProtectedRoute, component imports/placeholders, and provide exact code changes.

## 🔒 My Identity
- Archetype: explorer
- Roles: investigator, analyzer, synthesizer
- Working directory: d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_2
- Original parent: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Milestone: Milestone 1

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Only write within d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_2
- Never modify source code directly
- Handoff report in 5-component format

## Current Parent
- Conversation ID: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Updated: not yet

## Investigation State
- **Explored paths**:
  - `FE/job-finder/src/utils/router.js` (Route definition dictionary)
  - `FE/job-finder/src/router.js` (Routes custom mapping and layout wrappers)
  - `FE/job-finder/src/components/common/ProtectedRoute.jsx` (Auth guard and role checker)
  - `FE/job-finder/src/layouts/PublicLayout.jsx` & `CandidateLayout.jsx`
  - `FE/job-finder/src/pages/users/login/LoginForm.jsx` (Redirect preservation)
  - `FE/job-finder/CV_BUILDER_PLAN.md` & `PROJECT.md` & `ORIGINAL_REQUEST.md`
- **Key findings**:
  - `ROUTES.CV` needs to be defined in `src/utils/router.js` with `TEMPLATES: "/cv/templates"` and `BUILDER: "/cv/builder"`.
  - In `src/router.js`, `/cv/templates` is public with `<PublicLayout><CVTemplatesPage /></PublicLayout>`.
  - `/cv/builder` must be protected with `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}><CVBuilderPage /></ProtectedRoute>`.
  - `/cv/builder` should be rendered standalone inside `ProtectedRoute` (no `CandidateLayout` or `PublicLayout`) because `CandidateLayout` includes fixed `RightSidebar` popups that obscure canvas/controls, and `PublicLayout` introduces outer scrolling and headers/footers conflicting with full-screen studio and print-to-PDF.
  - In `ProtectedRoute.jsx` line 17, `state={{ redirectTo: location.pathname }}` should be upgraded to `state={{ redirectTo: `${location.pathname}${location.search}` }}` to preserve `?template=:id` and `?tab=library` across login.
  - To prevent Webpack compilation failures during M1, initial placeholder pages `src/pages/users/cvTemplates/index.jsx` and `src/pages/users/cvBuilder/index.jsx` must be created.
- **Unexplored areas**: None.

## Key Decisions Made
- Confirmed exact drop-in diffs for `utils/router.js`, `router.js`, and `ProtectedRoute.jsx`.
- Designed placeholder components for `cvTemplates` and `cvBuilder`.
- Formulated automated Jest verification test suite.

## Artifact Index
- DISPATCH.md — Task assignment and instructions
- BRIEFING.md — Persistent working memory
- progress.md — Heartbeat progress tracker
- handoff.md — Complete 5-component handoff report
