# BRIEFING — 2026-10-05T16:16:30Z

## Mission
Investigate python_service architecture, existing routes, CORS, /api/ai/improve-text requirements, python dependencies/env, and frontend fallback strategy for CV creation ecosystem.

## 🔒 My Identity
- Archetype: explorer
- Roles: survey, investigation, synthesis
- Working directory: d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/explorer_survey_3
- Original parent: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Milestone: M1_SURVEY

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Scope limited to python_service architecture & AI Microservice integration analysis
- Produce 5-component handoff.md report for team implementers

## Current Parent
- Conversation ID: 76c54e52-33e2-435c-b2b9-8a92b0d345f5
- Updated: 2026-10-05T16:16:30Z

## Investigation State
- **Explored paths**:
  - `python_service/app_cv.py` (inspected full 470 lines)
  - `python_service/venv` (verified Python 3.12.0, pip package inventory)
  - Windows environment variables (verified `GEMINI_API_KEY` status)
  - `BE/DoAnTotNghiep/DoAnTotNghiep/Controllers/users/CvController.cs`
  - `FE/job-finder/src/services/api.js`, `package.json`, `CV_BUILDER_PLAN.md`
- **Key findings**:
  - `python_service` has no `requirements.txt` and no `.env`.
  - Missing packages in venv: `flask-cors`, `google-generativeai`, `python-dotenv`, `reportlab`. Executing `app_cv.py` currently fails with `ModuleNotFoundError: No module named 'google'`.
  - CORS is completely unconfigured in `app_cv.py`, causing direct browser requests from `localhost:3000` to be blocked.
  - `/api/process-cv` exists and produces full CV analysis matching R4, but its `extract_json()` regex has a boundary issue when Gemini returns leading markdown text.
  - `/api/ai/improve-text` is missing and must be added with professional/concise/ATS prompts and structured response.
  - Frontend needs a dedicated `cvAiService.js` with heuristic offline fallback (`mockCvAnalysis` and `mockImproveText`) to support offline demo and prevent UI lockups if python_service or Gemini key is absent.
- **Unexplored areas**: None. Complete survey achieved.

## Key Decisions Made
- Recommended direct Frontend-to-Flask communication on `http://127.0.0.1:5000` with CORS enabled (bypassing ASP.NET Core for CV AI tasks).
- Designed complete schemas and prompt for `POST /api/ai/improve-text`.
- Formulated two-tiered fallback strategy: in-service mock when key is missing, plus client-side heuristic mock in `cvAiService.js` when service is offline.
- Formulated exact `requirements.txt` and verification test commands.

## Artifact Index
- DISPATCH.md — Task description and incoming messages
- BRIEFING.md — Situational awareness and working memory
- progress.md — Liveness heartbeat and progress tracker
- handoff.md — Comprehensive 5-component investigation report
