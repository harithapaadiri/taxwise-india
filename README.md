# Tax Saving Assistant – AI-Powered Tax Planning and Optimisation System

An Indian income tax planning and educational optimisation web application targeting **FY 2025–26 (AY 2026–27)**. Built across 5 phases with a deterministic tax calculation engine, Old vs New Regime comparison, interactive optimisation simulator, server-side Google Gemini AI assistant, Firebase Authentication, Cloud Firestore persistence, and Google Cloud Run deployment configuration.

## Problem Statement
Indian taxpayers often struggle to compare the Old and New Tax Regimes, track eligible deductions (HRA, 80C, 80D, 80E, 80G, 80TTA, 24(b)), and understand why taxable income differs from gross income without exposing sensitive personal information.

## Objectives
- Provide a deterministic, auditable FY 2025–26 Indian income tax calculation engine.
- Compare Old and New Tax Regimes transparently with slab breakdowns, Section 87A rebates, marginal relief, surcharge, and 4% Health & Education Cess.
- Identify legally eligible tax-saving headroom and simulate hypothetical deductions non-destructively.
- Offer educational explanations through Google Gemini via a protected server-side backend with explicit opt-in consent.
- Persist each taxpayer's data securely under their verified Firebase Authentication UID.

## Technology Stack
- **Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS v4, Lucide React, Recharts
- **Backend**: Node.js 22, Express 4, `@google/genai`, `firebase-admin` (ID token verification)
- **Authentication & Database**: Firebase Authentication (Google Sign-In + Email/Password), Cloud Firestore with strict security rules
- **AI**: Google Gemini API (`gemini-helium` via `ai.interactions.create`, server-side only)
- **Deployment**: Docker + Google Cloud Run

## Application Features
1. **Authentication & Security**: Google Sign-In, Email/Password registration & login, Remember Me, password recovery, email verification gate, protected routes, Privacy Policy page, and full account data deletion.
2. **Income & Deductions Management**: 6-step taxpayer form organised by financial year, automatic age category determination (CBDT 1 April rule), and HRA exemption evaluation.
3. **Deterministic Tax Engine & History**: FY 2025–26 calculations saved as immutable records in Cloud Firestore with FY filter, sorting, and side-by-side comparison.
4. **Regime Comparison & Optimisation**: Interactive charts, eligibility matrix, deduction headroom analysis, and non-destructive optimisation simulator.
5. **Gemini AI Tax Assistant**: Cloud-synced multi-conversation chat history, categorised auto-submitting prompts, AI Recommendations, Understand My Tax Calculation, and 8-section AI Tax Summary — all gated by explicit opt-in consent and PII stripping.
6. **Tax Reports**: Printable/PDF optimisation and AI summary reports saved to Firestore.

## Project Structure
```
├── server.ts                       # Express entry point (API + Vite dev / dist prod)
├── server/
│   ├── middleware/authMiddleware.ts # Firebase ID token verification
│   ├── routes/aiRoutes.ts          # Protected /api/ai/* routes with rate limits
│   └── services/geminiService.ts   # Server-side @google/genai integration
├── src/
│   ├── components/                 # Reusable UI, charts, forms, ErrorBoundary
│   ├── context/AuthContext.tsx     # Firebase onAuthStateChanged readiness gate
│   ├── pages/                      # Dashboard, Income, Calculator, AI, Reports, Auth, Privacy
│   ├── services/                   # Deterministic tax engines, Firebase, Firestore, Gemini client
│   ├── tests/                      # Automated Node test suites
│   └── utils/                      # Tax slabs, validation, context sanitisation
├── firebase-blueprint.json         # Firestore schema blueprint
├── firestore.rules                 # Hardened Cloud Firestore security rules
├── Dockerfile                      # Multi-stage Cloud Run container image
└── .env.example                    # Environment variable template
```

## Environment Variables
Copy `.env.example` to `.env` for local runs (never commit `.env` or service account files):
- `GEMINI_API_KEY`: Server-side Gemini API key (Secret Manager / Settings > Secrets).
- `GEMINI_MODEL`: Optional model alias (defaults to `gemini-helium`).
- `FIREBASE_PROJECT_ID`: Optional override for server-side ID token verification (defaults to `firebase-applet-config.json`).
- `APP_URL`: Deployed Cloud Run service URL.
- `ALLOWED_ORIGINS`: Optional comma-separated list of trusted production CORS origins.

## Local Development
```bash
npm install
npm run dev
```
The server starts on `http://localhost:3000`.

## Running Tests & Verification
```bash
npx tsx --test src/tests/taxCalculation.test.ts src/tests/taxOptimisation.test.ts src/tests/aiPhase4.test.ts src/tests/phase5.test.ts
npx eslint firestore.rules
npm run lint
npm run build
```

## Firebase Setup Notes
- Google Sign-In and Cloud Firestore are provisioned via the linked Firebase project in `firebase-applet-config.json`.
- To enable Email/Password registration and login, open the Firebase Console → **Authentication → Sign-in method → Email/Password** and enable it.
- Always run `npx eslint firestore.rules` and redeploy rules after editing `firestore.rules`.

## Deployment (Google Cloud Run)
```bash
docker build -t tax-saving-assistant .
# Configure GEMINI_API_KEY via Google Cloud Secret Manager and set APP_URL in Cloud Run env vars.
```

## Educational Disclaimer
Calculated figures follow FY 2025–26 Indian Income Tax provisions for educational planning. AI responses are educational explanations only and not official tax assessments. Verify important tax decisions with a qualified tax professional.
