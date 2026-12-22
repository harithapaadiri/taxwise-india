import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AISummaryCard } from '../components/AISummaryCard';
import { PageHeader } from '../components/PageHeader';
import { fetchAIRecommendations } from '../services/geminiService';
import { hasAnyIncomeEntered } from '../services/incomeService';
import { analyseTaxOptimisation } from '../services/taxOptimisationService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
} from '../types/tax';
import { buildSanitisedFinancialContext } from '../utils/financialContextBuilder';
import { formatINR } from '../utils/formatters';

interface AIRecommendationsPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onNavigate: (section: NavSection) => void;
}

export function AIRecommendationsPage({
  income,
  deductions,
  onNavigate,
}: AIRecommendationsPageProps) {
  const [consentGiven, setConsentGiven] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<{
    text: string;
    model: string;
    generatedAt: string;
  } | null>(null);

  const hasIncome = useMemo(() => hasAnyIncomeEntered(income), [income]);

  const analysis = useMemo(
    () => (hasIncome ? analyseTaxOptimisation(income, deductions) : null),
    [hasIncome, income, deductions]
  );

  const handleGenerate = async () => {
    if (!hasIncome || !consentGiven || loading) return;
    setLoading(true);
    setError(null);
    try {
      const financialContext = buildSanitisedFinancialContext(income, deductions);
      const res = await fetchAIRecommendations({
        consentToShareContext: true,
        financialContext,
      });
      setAiResponse({
        text: res.text,
        model: res.model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate AI recommendations right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!hasIncome || !analysis) {
    return (
      <div className="space-y-6">
        <PageHeader
          meta="FY 2025–26 · AI Educational Insights"
          title="AI-Powered Tax Recommendations"
          subtitle="Educational recommendations grounded in your deterministic tax optimisation results."
        />
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <Sparkles className="h-10 w-10 mx-auto text-[#0F2342] dark:text-slate-300" />
          <div className="max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Enter your income details first
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Add your FY 2025–26 salary, other income, and deduction details so the
              deterministic engine can calculate grounded figures before requesting AI
              recommendations.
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

  const { comparison, opportunities, dataQualityFlags } = analysis;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="FY 2025–26 · AI Educational Insights"
        title="AI-Powered Tax Recommendations"
        subtitle="Combine your validated tax optimisation results with plain-English educational explanations from Google Gemini."
      />

      {/* Grounded Deterministic Snapshot */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Lower-Tax Regime (Engine Result)
          </p>
          <p className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            {comparison.lowerTaxRegime === 'new'
              ? 'New Tax Regime'
              : comparison.lowerTaxRegime === 'old'
                ? 'Old Tax Regime'
                : comparison.lowerTaxRegime === 'equal'
                  ? 'Equal Liability'
                  : 'Special-Rate Review'}
          </p>
          <p className="mt-1 text-xs text-[#15803D] dark:text-emerald-400 tabular-nums">
            Difference: {formatINR(comparison.difference)}
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Eligible Deduction Opportunities
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {opportunities.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Identified under Old Tax Regime rules
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Missing Information Flags
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {dataQualityFlags.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.IncomeDetails)}
            className="mt-1 text-xs font-medium text-[#0F2342] dark:text-slate-200 underline underline-offset-4"
          >
            Update income &amp; deductions
          </button>
        </div>
      </div>

      {/* Consent & Trigger Card */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
          />
          <span className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              I consent to share my validated, PII-free FY 2025–26 summary with Google
              Gemini
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Includes only calculated income totals, deduction utilisation, tax regime
              comparison figures, and missing-field flags. Your name, email, phone, and
              date of birth are excluded.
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
            <span>{loading ? 'Generating Recommendations...' : 'Generate AI Recommendations'}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-[#15803D] dark:text-emerald-400" />
            Grounded in deterministic tax calculations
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

      {/* AI Narrative Output */}
      {aiResponse && (
        <AISummaryCard
          title="Personalised AI Educational Recommendations"
          subtitle="Structured across Regime, Deductions, Tax Planning, and Missing Information"
          content={aiResponse.text}
          model={aiResponse.model}
          generatedAt={aiResponse.generatedAt}
          loading={loading}
          onRegenerate={() => void handleGenerate()}
        />
      )}

      {/* Deterministic Reference Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Detected Deduction Headroom
          </h2>
          {opportunities.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-[#15803D] dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>All tracked statutory caps are currently utilised or ineligible.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {opportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {opp.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {opp.section} · {opp.applicableRegime}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 shrink-0">
                      {opp.priority} priority
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    Remaining capacity: {formatINR(opp.remainingCapacity ?? 0)} ·
                    Illustrative Old Regime impact:{' '}
                    {formatINR(opp.estimatedOldTaxImpact)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Missing Information Check
            </h2>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.IncomeDetails)}
              className="text-xs font-semibold text-[#0F2342] dark:text-slate-200 underline underline-offset-4"
            >
              Edit entries
            </button>
          </div>
          {dataQualityFlags.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-[#15803D] dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>No missing-field or statutory cap warnings detected.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {dataQualityFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4"
                >
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {flag.title}
                  </p>
                  <p className="mt-1 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    {flag.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
