# E2E Test Writer Dispatch: Dual Track Opaque-Box Test Suite

## Mission
You are the E2E Test Suite Creator for the CV Creation Ecosystem ("Hồ sơ & CV").
Read:
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/ORIGINAL_REQUEST.md`
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/PROJECT.md`

Your responsibilities:
1. Design and implement the E2E test infrastructure and tests in `FE/job-finder/src/__tests__/cv/` or `FE/job-finder/src/__tests__/e2e/`.
2. Follow the 4-tier opaque-box test methodology:
   - Tier 1: Feature Coverage (>=5 test cases per feature for all features in Feature Inventory)
   - Tier 2: Boundary & Corner Cases (>=5 test cases per feature where boundaries exist)
   - Tier 3: Cross-Feature Combinations (pairwise interactions)
   - Tier 4: Real-World Application Scenarios (>=5 realistic end-to-end user journeys)
3. Ensure tests run with standard test command: `npm test -- --watchAll=false` in `FE/job-finder`.
4. Create `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/TEST_INFRA.md` documenting test architecture, feature inventory mapping, and runner command.
5. Once the test suite files are created and validated, publish `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/TEST_READY.md`.
6. Write your handoff report to `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/test_writer_e2e/handoff.md`.

## 2026-10-05T16:20:19Z
You are the E2E Test Writer for the CV Creation Ecosystem ("Hồ sơ & CV").
Your working directory is: d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/test_writer_e2e
Read your dispatch task at d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/test_writer_e2e/DISPATCH.md
Read the authoritative project requirements at d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/ORIGINAL_REQUEST.md
Read the project architecture and feature inventory at d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/PROJECT.md

Task:
1. Design and implement the comprehensive E2E test suite in FE/job-finder covering all 29 features from PROJECT.md § Feature Inventory.
2. Follow the 4-tier opaque-box methodology:
   - Tier 1: Feature Coverage (>=5 per feature)
   - Tier 2: Boundary & Corner Cases (>=5 per feature)
   - Tier 3: Cross-Feature Combinations (pairwise interactions)
   - Tier 4: Real-World Application Scenarios (>=5 realistic application scenarios)
3. Ensure the test runner and tests run cleanly with `npm test -- --watchAll=false`.
4. Create d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/TEST_INFRA.md documenting the test philosophy, architecture, and feature mapping.
5. Publish d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/TEST_READY.md when the test suite is ready.
6. Write your handoff report to d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/test_writer_e2e/handoff.md and send a completion message to parent.
