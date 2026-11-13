# Milestone 1 Worker Dispatch: Navigation & Routing Implementation

## Mission
Implement Milestone 1 (Navigation & Routing - R1) for the CV Creation Ecosystem:
1. Feature 1: Header "Hồ sơ & CV" hover dropdown with child links:
   - "Mẫu CV xin việc" -> `/cv/templates`
   - "Tạo CV online" -> `/cv/builder`
   - "Quản lý CV đã lưu" -> `/cv/builder?tab=library`
   in `FE/job-finder/src/pages/users/theme/header/index.js` and `style.scss`.
2. Feature 2: Route Registration in `FE/job-finder/src/utils/router.js` (`ROUTES.CV.TEMPLATES` and `ROUTES.CV.BUILDER`) and `FE/job-finder/src/router.js`:
   - `/cv/templates` wrapped in `<PublicLayout>`
   - `/cv/builder` wrapped in `<ProtectedRoute allowedRoles={["jobseeker", "candidate"]}>` standalone without `CandidateLayout` / `RightSidebar` / `Footer`.
   - Create initial shell components `FE/job-finder/src/pages/users/cvTemplates/index.jsx` and `FE/job-finder/src/pages/users/cvBuilder/index.jsx` so the build and tests compile cleanly.
3. Feature 3: Enhance `FE/job-finder/src/components/common/ProtectedRoute.jsx` line 17 to `state={{ redirectTo: `${location.pathname}${location.search}` }}` so query parameters (like `?template=:id` and `?tab=library`) survive login redirection.
4. Create and run tests: `FE/job-finder/src/__tests__/cv/routes_registration.test.js`.
5. Run verification commands: `npm test -- --watchAll=false` in `FE/job-finder` to ensure builds pass and tests are 100% green.

## Mandatory Reading
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/ORIGINAL_REQUEST.md`
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/PROJECT.md`
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_1/handoff.md`
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_2/handoff.md`
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_explorer_3/handoff.md`

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Write Ownership
You exclusively own:
- `FE/job-finder/src/utils/router.js`
- `FE/job-finder/src/router.js`
- `FE/job-finder/src/components/common/ProtectedRoute.jsx`
- `FE/job-finder/src/pages/users/theme/header/index.js`
- `FE/job-finder/src/pages/users/theme/header/style.scss`
- `FE/job-finder/src/pages/users/cvTemplates/index.jsx`
- `FE/job-finder/src/pages/users/cvBuilder/index.jsx`
- `FE/job-finder/src/__tests__/cv/routes_registration.test.js`

Write report to `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_worker/handoff.md`.


## 2026-10-05T16:27:50Z
Scope & Task:
1. Update FE/job-finder/src/pages/users/theme/header/index.js and style.scss to render the "Hồ sơ & CV" hover dropdown with child links:
   - "Mẫu CV xin việc" -> ROUTES.CV?.TEMPLATES || "/cv/templates"
   - "Tạo CV online" -> ROUTES.CV?.BUILDER || "/cv/builder"
   - "Quản lý CV đã lưu" -> `${ROUTES.CV?.BUILDER || "/cv/builder"}?tab=library`
2. Update FE/job-finder/src/utils/router.js to register ROUTES.CV = { TEMPLATES: "/cv/templates", BUILDER: "/cv/builder" }.
3. Create placeholder components FE/job-finder/src/pages/users/cvTemplates/index.jsx and FE/job-finder/src/pages/users/cvBuilder/index.jsx.
4. Update FE/job-finder/src/router.js to register:
   - /cv/templates wrapped in PublicLayout
   - /cv/builder wrapped in ProtectedRoute (allowedRoles: ["jobseeker", "candidate"]) standalone without CandidateLayout/RightSidebar/Footer.
5. Enhance FE/job-finder/src/components/common/ProtectedRoute.jsx line 17 to preserve location.search in redirectTo.
6. Write test suite FE/job-finder/src/__tests__/cv/routes_registration.test.js.
7. Run npm test -- --watchAll=false in FE/job-finder to verify build and test success.
8. Document all changes and test outputs in d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/m1_worker/handoff.md and message parent when complete.
