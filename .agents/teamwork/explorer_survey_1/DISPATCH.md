# Survey Explorer 1 Dispatch: Frontend Routing, Navigation & Auth

## 2026-10-05T16:05:45Z
Investigate `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder` focusing on:
1. Routing structure: `src/router.js`, `src/utils/router.js`, how routes are defined, protected vs public route handling, how authentication/redirect to `/login` is implemented.
2. Header component: `src/pages/users/theme/header` (or equivalent), how navigation items are structured, how dropdowns are currently styled and implemented, and exact integration points for "Hồ sơ & CV" dropdown with child links:
   - "Mẫu CV xin việc" -> `/cv/templates`
   - "Tạo CV online" -> `/cv/builder`
   - "Quản lý CV đã lưu" -> `/cv/builder?tab=library`
3. Project dependencies: `package.json`, React version, router version, UI icons/libraries (FontAwesome, Lucide, Ant Design, etc.), SCSS setup.
4. Existing user auth state: where user login state and role/jobseeker information is stored (Redux, Context, localStorage).

Working directory: `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/explorer_survey_1`
Output: Write full findings to `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/explorer_survey_1/handoff.md`.
Read `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/ORIGINAL_REQUEST.md` before starting.
