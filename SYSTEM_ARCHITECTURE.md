# System Architecture Document

## 1. High-Level Overview
Tax Saving Assistant follows a three-tier architecture:
1. **React 19 SPA Frontend** (Vite + TypeScript + Tailwind CSS): Renders UI, runs deterministic FY 2025–26 tax calculations locally in pure TypeScript modules, and talks directly to Firebase Auth and Cloud Firestore using the Firebase Web SDK.
2. **Express Backend (`server.ts`)**: Hosts the built frontend in production (or Vite dev middleware locally), enforces security headers, strict origin CORS, JSON body limits (`64kb`), verifies Firebase ID tokens via `firebase-admin/auth`, rate-limits requests, and proxies educational AI prompts to Google Gemini using server-side credentials.
3. **Cloud Services**:
   - **Firebase Authentication**: Manages Google Sign-In, Email/Password accounts, email verification, and password recovery.
   - **Cloud Firestore**: Stores six user-isolated collections guarded by `firestore.rules`.
   - **Google Gemini API**: Generates educational tax explanations without replacing the deterministic calculation engine.

## 2. Authentication & Authorisation Flow
- On startup, `AuthProvider` listens to `onAuthStateChanged` and holds an auth readiness gate.
- Unauthenticated users see `AuthPage` (Login, Register, Forgot Password, Google Sign-In).
- Email/Password users with `emailVerified === false` are held at the verification screen until they confirm their email.
- All private pages load only for authenticated, verified users.
- Protected backend endpoints (`POST /api/ai/chat`, `/recommendations`, `/explain-tax`, `/tax-summary`) require an `Authorization: Bearer <Firebase ID Token>` header verified by `verifyIdToken()` on the server (requiring no IAM permissions on the project).

## 3. Firestore Data Model
- `users/{userId}` — Taxpayer profile and UI/notification preferences (owner `get`/`create`/`update`/`delete`; `list` disabled).
- `incomeDetails/{uid}_{fy}` — Annual salary and other income components scoped by financial year.
- `deductions/{uid}_{fy}` — Section 80C, 80D, 80E, 80G, 80TTA, 24(b), and HRA inputs scoped by financial year.
- `taxCalculations/{calculationId}` — Immutable calculation history records storing inputs and deterministic summary totals.
- `taxReports/{reportId}` — Immutable saved tax optimisation and AI summary reports.
- `aiConversations/{conversationId}` — Private conversation threads capped at 80 message maps per document (no raw financial context blobs stored).

## 4. Deterministic Tax Calculation & Optimisation Engines
- `src/services/taxCalculationService.ts` computes both Old and New Tax Regimes for FY 2025–26 (AY 2026–27) including statutory slabs, standard deductions, HRA exemption rules, Section 87A rebates, marginal relief, surcharges, and 4% Health & Education Cess.
- `src/services/taxOptimisationService.ts` identifies unused deduction headroom, missing-information reminders, and supports non-destructive hypothetical simulations.
- Gemini AI is strictly read-only and educational; it receives only sanitised numerical totals when the user explicitly opts in via consent checkboxes.

## 5. Deployment Architecture (Google Cloud Run)
- Multi-stage `Dockerfile` builds the Vite frontend into `dist/` and runs `node server.ts` on port `3000` using Node 22 native TypeScript stripping.
- No secrets or service-account keys are embedded in the image; `GEMINI_API_KEY` is injected at runtime via Google Cloud Secret Manager / environment variables.
