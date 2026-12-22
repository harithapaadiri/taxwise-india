import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AISummaryCard } from '../components/AISummaryCard';
import { PageHeader } from '../components/PageHeader';
import { fetchAITaxSummary } from '../services/geminiService';
import { hasAnyIncomeEntered } from '../services/incomeService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
} from '../types/tax';
import { buildSanitisedFinancialContext } from '../utils/financialContextBuilder';

interface AITaxSummaryPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onNavigate: (section: NavSection) => void;
  onSaveReport?: (params: {
    reportTitle: string;
    financialYear: IncomeDetailsForm['financialYear'];
    reportType: 'ai-summary';
    reportContent: string;
  }) => Promise<void>;
}

const EXPECTED_SECTIONS = [
  '1. Income Summary',
  '2. Deduction Summary',
  '3. Old Regime Explanation',
  '4. New Regime Explanation',
  '5. Tax Comparison',
  '6. Identified Tax-Saving Opportunities',
  '7. Important Tax Conditions',
  '8. Suggestions for Reviewing Missing Information',
];

export function AITaxSummaryPage({
  income,
  deductions,
  onNavigate,
  onSaveReport,
}: AITaxSummaryPageProps) {
  const [consentGiven, setConsentGiven] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    text: string;
    model: string;
    generatedAt: string;
  } | null>(null);

  const hasIncome = useMemo(() => hasAnyIncomeEntered(income), [income]);

  const handleGenerate = async () => {
    if (!hasIncome || !consentGiven || loading) return;
    setLoading(true);
    setError(null);
    try {
      const financialContext = buildSanitisedFinancialContext(income, deductions);
      const res = await fetchAITaxSummary({
        consentToShareContext: true,
        financialContext,
      });
      setSummary({
        text: res.text,
        model: res.model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate your AI tax summary right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!hasIncome) {
    return (
      <div className="space-y-6">
        <PageHeader
          meta="FY 2025–26 · Narrative Report"
          title="Generate AI Tax Summary"
          subtitle="Generate a structured 8-section educational summary based on your validated FY 2025–26 calculation."
        />
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <FileText className="h-10 w-10 mx-auto text-[#0F2342] dark:text-slate-300" />
          <div className="max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Income details required
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Enter your FY 2025–26 income and deduction figures first so the AI summary
              can explain verified numbers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.IncomeDetails)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <span>Go to Income Details</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="FY 2025–26 · Narrative Report"
        title="Generate AI Tax Summary"
        subtitle="Create a copyable, printable 8-section educational tax report narrative powered by Google Gemini using your validated summary."
      />

      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-5 print:hidden">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Included Report Sections
          </h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {EXPECTED_SECTIONS.map((heading) => (
              <div
                key={heading}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {heading}
              </div>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
          />
          <span className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              I consent to share my validated, PII-free FY 2025–26 financial summary
              with Google Gemini
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Personal identifiers (name, email, phone, date of birth) are excluded from
              every request.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!consentGiven || loading}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:bg-slate-300 disabled:text-slate-500 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] dark:disabled:bg-slate-800 dark:disabled:text-slate-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{loading ? 'Generating Summary...' : 'Generate AI Tax Summary'}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-[#15803D] dark:text-emerald-400" />
            Educational report only — not an official assessment
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}
      </section>

      {loading && (
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-10 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#0F2342] dark:text-slate-300" />
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">
            Drafting your 8-section educational tax summary...
          </p>
        </div>
      )}

      {!loading && summary && (
        <div className="space-y-3">
          {onSaveReport && (
            <div className="flex items-center justify-end gap-3 print:hidden">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Saved to Tax Reports
                </span>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setSaving(true);
                  setSavedNotice(false);
                  void onSaveReport({
                    reportTitle: `FY ${income.financialYear} AI Tax Summary`,
                    financialYear: income.financialYear,
                    reportType: 'ai-summary',
                    reportContent: summary.text,
                  })
                    .then(() => setSavedNotice(true))
                    .catch((err) =>
                      setError(
                        err instanceof Error
                          ? err.message
                          : 'Unable to save summary right now.'
                      )
                    )
                    .finally(() => setSaving(false));
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BookmarkPlus className="h-3.5 w-3.5" />
                )}
                <span>{saving ? 'Saving...' : 'Save Summary to Cloud'}</span>
              </button>
            </div>
          )}

          <AISummaryCard
            title="FY 2025–26 AI Tax Summary Report"
            subtitle="Educational summary grounded in deterministic calculation totals"
            content={summary.text}
            model={summary.model}
            generatedAt={summary.generatedAt}
            loading={loading}
            onRegenerate={() => void handleGenerate()}
            showPrint={true}
          />
        </div>
      )}
    </div>
  );
}
