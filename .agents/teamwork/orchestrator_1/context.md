# Context

## Environment
- OS: Windows (PowerShell)
- Project Root: `d:/HK 1(2025-2026)/TuyenDung`
- Frontend: `d:/HK 1(2025-2026)/TuyenDung/FE/job-finder` (React / Vite or CRA, SCSS, React Router)
- Python Microservice: `d:/HK 1(2025-2026)/TuyenDung/python_service` (Flask, Gemini API)
- Integrity Mode: development

## Requirements Reference
- `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/ORIGINAL_REQUEST.md`

## Architecture Highlights
- R1: Navigation & Routing (`Header` dropdown "Hồ sơ & CV", routes in `router.js` and `utils/router.js`).
- R2: Template Gallery Page (`/cv/templates` with categories, language, swatches, preview modal).
- R3: Interactive CV Studio Workspace (`/cv/builder` with A4 canvas, top controls, 6 sidebar tabs, WYSIWYG, floating toolbar + AI sparkle).
- R4: AI Microservice Integration (`python_service` Flask backend CORS, `/api/ai/improve-text`, offline fallback).
- R5: High-fidelity client-side A4 PDF export.
