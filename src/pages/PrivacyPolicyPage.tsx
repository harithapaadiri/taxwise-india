import { ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';

export function PrivacyPolicyPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        meta="Legal & Data Transparency"
        title="Privacy Policy"
        subtitle="How Tax Saving Assistant collects, stores, protects, and deletes your account and financial planning records."
      />

      <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <div className="flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
          <ShieldCheck className="h-5 w-5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm">
            Tax Saving Assistant is an educational Indian income tax planning tool for FY
            2025–26 (AY 2026–27). It is not an official government filing portal or
            registered tax advisory service.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            1. Information We Collect
          </h2>
          <p>
            When you create an account or sign in with Google, we store your display
            name, email address, Firebase Authentication user ID (UID), and optional
            profile preferences (phone, date of birth, residential status, theme, and
            notification toggles). We never store plain-text passwords in Firestore.
          </p>
          <p>
            When you save tax planning entries, we store the income figures, deduction
            details, deterministic tax calculation outputs, saved tax report snapshots,
            and AI assistant conversation threads that you choose to create.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            2. Why We Collect This Information
          </h2>
          <p>
            Your data is used solely to calculate your FY 2025–26 Old and New Tax Regime
            estimates, maintain your personal calculation history, generate tax reports,
            preserve your AI assistant conversation threads across sessions, and apply
            your saved preferences.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            3. How Financial Information Is Stored and Protected
          </h2>
          <p>
            Account authentication is managed by Firebase Authentication. Structured
            records are stored in Cloud Firestore across six user-scoped collections:{' '}
            <code className="font-mono text-xs">users</code>,{' '}
            <code className="font-mono text-xs">incomeDetails</code>,{' '}
            <code className="font-mono text-xs">deductions</code>,{' '}
            <code className="font-mono text-xs">taxCalculations</code>,{' '}
            <code className="font-mono text-xs">taxReports</code>, and{' '}
            <code className="font-mono text-xs">aiConversations</code>.
          </p>
          <p>
            Firestore Security Rules enforce strict owner-only access matched to your
            verified Firebase Authentication UID, preventing unauthenticated or
            cross-user reads and writes. All historical tax calculations and reports are
            immutable after creation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            4. How Google Gemini AI Is Used
          </h2>
          <p>
            AI features route through our protected backend server after verifying your
            Firebase ID token. API credentials stay strictly on the server and are never
            exposed to the browser.
          </p>
          <p>
            Personal identifiers (name, email, phone, date of birth, property address
            notes) are stripped before any AI request. Calculated financial summaries
            are shared with Gemini only when you explicitly check the opt-in consent
            checkbox. Raw financial context payloads are never saved inside your chat
            conversation history.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            5. How You Can Delete Your Data
          </h2>
          <p>
            You can delete individual tax calculations, saved tax reports, AI
            conversations, or your saved FY 2025–26 income and deduction entries at any
            time directly inside the application. You can also delete all stored
            financial records and your profile from the Profile page, and sign out to
            clear all sensitive cached session state from the browser.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            6. Security Safeguards
          </h2>
          <p>
            Backend AI endpoints enforce Firebase ID token verification, request body
            size limits, per-IP rate limiting, input validation, and prompt-injection
            safeguards. AI outputs are rendered strictly as plain text rather than raw
            HTML.
          </p>
        </section>
      </div>
    </div>
  );
}
