# BRIEFING — 2026-10-05T16:26:40Z

## Mission
Analyze auth guard (ProtectedRoute), login redirect roundtrip, and layout isolation strategy for /cv/builder.

## 🔒 My Identity
- Archetype: explorer
- Roles: investigation, synthesis
- Working directory: d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_3
- Original parent: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Milestone: Milestone 1 - Architectural & Component Design

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Focus on auth guard and layout isolation for `/cv/builder`
- Adhere to Teamwork protocol and 5-component handoff format

## Current Parent
- Conversation ID: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Updated: 2026-10-05T16:26:40Z

## Investigation State
- **Explored paths**:
  - `FE/job-finder/src/components/common/ProtectedRoute.jsx`
  - `FE/job-finder/src/pages/users/login/LoginForm.jsx`
  - `FE/job-finder/src/context/AuthContext.jsx`
  - `FE/job-finder/src/router.js`
  - `FE/job-finder/src/utils/router.js`
  - `FE/job-finder/src/layouts/CandidateLayout.jsx`
  - `FE/job-finder/src/layouts/PublicLayout.jsx`
  - `FE/job-finder/src/pages/users/theme/RightSidebar/style.scss`
  - `FE/job-finder/src/pages/users/theme/footer/Footer.scss`
- **Key findings**:
  - `allowedRoles={["jobseeker", "candidate"]}` is verified and matches standard candidate role normalization (`user.role = "JobSeeker"`).
  - Redirection to `/login` via `location.state.redirectTo` is supported by `LoginForm.jsx` lines 20 & 33.
  - Recommended improvement: In `ProtectedRoute.jsx`, change `location.pathname` to `location.pathname + location.search` so `?template=:id` and `?tab=library` survive login redirection.
  - Layout wrapping: `CandidateLayout` contains `RightSidebar` (fixed z-index 3000) and `Footer` (400px+ height) which directly obstruct the A4 workspace. `PublicLayout` also has the heavy Footer.
  - Decision: Render `/cv/builder` STANDALONE inside `ProtectedRoute` without `CandidateLayout` or `PublicLayout`. `/cv/templates` uses `PublicLayout`.
- **Unexplored areas**: None for this milestone task.

## Key Decisions Made
- Confirmed `allowedRoles={["jobseeker", "candidate"]}` for `/cv/builder`.
- Confirmed standalone rendering for `/cv/builder` with dedicated Top Control Bar.
- Recommended query string preservation in `ProtectedRoute.jsx`.

## Artifact Index
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_3/DISPATCH.md` — Task assignment and instructions
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_3/BRIEFING.md` — Working memory and status
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_3/progress.md` — Liveness heartbeat and step tracking
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_3/handoff.md` — 5-component handoff report
