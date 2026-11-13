# Orchestration Plan - CV Ecosystem (Hồ sơ & CV)

## 1. Survey Phase
- Explorer 1 (Frontend): Inspect `FE/job-finder`, routing (`router.js`, `utils/router.js`), auth state/guard, `Header` component structure, SCSS/CSS conventions, and dependencies.
- Explorer 2 (Template Gallery & Studio): Inspect UI components, icons, state management, modal patterns, canvas editing conventions, PDF libraries (html2canvas, jspdf, print CSS), and fonts in `FE/job-finder`.
- Explorer 3 (Backend python_service & AI Microservice): Inspect `python_service`, Flask structure, existing endpoints (`/api/process-cv`), dependencies/virtualenv, Gemini configuration, and propose `/api/ai/improve-text` schema and CORS setup.

## 2. Decomposition & Dual Track Setup
- Consolidate survey reports into `PROJECT.md § Feature Inventory` and `§ Architecture`.
- Launch Dual Track:
  - Track A: E2E Testing Orchestrator (Opaque-box tests Tiers 1-4).
  - Track B: Implementation Track (Milestones M1 to M6 + Final M7 integration and hardening).

## 3. Milestones Overview
- M1: Navigation & Routing (R1) - Header dropdown & public/protected routes.
- M2: AI Microservice Backend & Frontend Client (R4) - Flask CORS & improve-text with offline fallback.
- M3: Template Gallery Page (R2) - /cv/templates, categories, language, swatches, preview modal, navigate with template.
- M4: Interactive CV Studio Workspace Core (R3) - /cv/builder, A4 canvas, WYSIWYG, Top bar, Floating toolbar with formatting and AI sparkle.
- M5: CV Studio Drawers & Features (R3) - 6 Left Sidebar tabs (Design, Add Section, Layout, Switch Template, AI Co-pilot suggestion, Library).
- M6: High-Fidelity Client-Side A4 PDF Export (R5) - 1:1 pixel-perfect A4 vector/print rendering.
- M7: Final E2E Test Suite Pass (Tiers 1-4) & Adversarial Coverage Hardening (Tier 5).

## 4. Verification & Gate Policy
- Strict iteration loop per milestone: Explorer(3) -> Worker(1) -> Reviewer(2) -> Challenger(2) -> Auditor(1) -> Gate.
- Forensic Auditor has non-negotiable hard veto. Zero tolerance for dummy/hardcoded mocks.
