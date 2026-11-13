# BRIEFING — 2026-10-05T16:15:00Z

## Mission
Investigate FE/job-finder routing, header navigation & dropdowns, dependencies, and user auth state for CV builder integration.

## 🔒 My Identity
- Archetype: explorer
- Roles: Frontend Routing, Navigation & Auth Survey
- Working directory: d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/explorer_survey_1
- Original parent: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Milestone: Survey Phase

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Focus on d:/HK 1(2025-2026)/TuyenDung/FE/job-finder (routing, header navigation, dependencies, auth state)
- Adhere strictly to 5-component handoff report

## Current Parent
- Conversation ID: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Updated: 2026-10-05T16:15:00Z

## Investigation State
- **Explored paths**:
  - `package.json`
  - `src/index.js`
  - `src/router.js`
  - `src/utils/router.js`
  - `src/components/common/ProtectedRoute.jsx`
  - `src/context/AuthContext.jsx`
  - `src/pages/users/login/LoginForm.jsx`
  - `src/layouts/PublicLayout.jsx`, `CandidateLayout.jsx`, `layouts.scss`
  - `src/pages/users/theme/header/index.js`, `style.scss`, `JoblistDropdown.jsx`
  - `src/style/page/_theme.scss`, `_all.scss`, `style.scss`
  - `src/services/api.js`, `authService.js`
  - `public/index.html`
- **Key findings**:
  - React 19.1.1, React Router 7.9.4, Sass 1.93.2, React Icons 5.5.0, CRA react-scripts 5.0.1. No external UI library (AntD/MUI), no Redux (Context API used).
  - Auth is managed in `AuthContext` with `localStorage` persistence (`token`, `user`).
  - Route guard `ProtectedRoute.jsx` redirects unauthenticated users to `/login` preserving `location.pathname` in `state.redirectTo`. `LoginForm.jsx` already has logic to redirect back to `location.state.redirectTo`.
  - Header component (`src/pages/users/theme/header/index.js`) has static placeholder for "Hồ sơ & CV". Its SCSS already supports `.nav-item .dropdown-menu` with hover effect and icons (`BsChevronDown`, `BsChevronUp`).
  - `/cv/templates` should use `PublicLayout`, while `/cv/builder` should be protected and rendered either standalone or in a specialized workspace layout to avoid the candidate sidebar and footer.
- **Unexplored areas**: None for survey scope.

## Key Decisions Made
- Fully analyzed all 4 focus areas: routing, header dropdown, dependencies, and auth state.
- Ready to write handoff report.

## Artifact Index
- DISPATCH.md — Task assignment
- progress.md — Liveness heartbeat and step tracking
- handoff.md — Final investigation report
