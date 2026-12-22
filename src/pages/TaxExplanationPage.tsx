import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  HelpCircle,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AISummaryCard } from '../components/AISummaryCard';
import { PageHeader } from '../components/PageHeader';
import { fetchTaxCalculationExplanation } from '../services/geminiService';
import {
  NavSection,
  TaxCalculationHistoryEntry,
  TaxComparisonResult,
} from '../types/tax';
import { TAX_EXPLANATION_PRESET_QUESTIONS } from '../utils/aiPromptTemplates';
import { buildContextFromComparisonResult } from '../utils/financialContextBuilder';
import { formatINR, getFinancialYearLabel } from '../utils/formatters';

interface TaxExplanationPageProps {
  latestResult: TaxComparisonResult | null;
  history: TaxCalculationHistoryEntry[];
  onNavigate: (section: NavSection) => void;
}

export function TaxExplanationPage({
  latestResult,
  history,
  onNavigate,
}: TaxExplanationPageProps) {
  const [selectedSource, setSelectedSource] = useState<string>('latest');
  const [consentGiven, setConsentGiven] = useState(false);
  const [customQuestion, setCustomQuestion] = useState('');
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<{
    text: string;
    model: string;
    generatedAt: string;
  } | null>(null);

  const selectedResult = useMemo<TaxComparisonResult | null>(() => {
    if (selectedSource === 'latest') {
      return latestResult ?? (history.length > 0 ? history[0].result : null);
    }
    const found = history.find((entry) => entry.id === selectedSource);
    return found?.result ?? latestResult ?? null;
  }, [selectedSource, latestResult, history]);

  const askExplanation = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!selectedResult || !consentGiven || !trimmed || loading) return;

    setLoading(true);
    setError(null);
    setActiveQuestion(trimmed);

    try {
      const financialContext = buildContextFromComparisonResult(selectedResult);
      const res = await fetchTaxCalculationExplanation({
        question: trimmed,
        consentToShareContext: true,
        financialContext,
      });
      setExplanation({
        text: res.text,
        model: res.model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to explain this calculation right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askExplanation(customQuestion);
  };

  if (!selectedResult) {
    return (
      <div className="space-y-6">
        <PageHeader
          meta="FY 2025–26 · Read-Only Explanation"
          title="Understand My Tax Calculation"
          subtitle="Pick any completed calculation result and ask Google Gemini to explain how each number was derived."
        />
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <HelpCircle className="h-10 w-10 mx-auto text-[#0F2342] dark:text-slate-300" />
          <div className="max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              No saved tax calculation yet
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Run a calculation in Income Details or the Tax Calculator first so you
              can select it here for plain-English explanation.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(NavSection.IncomeDetails)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <span>Enter Income Details</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.TaxCalculator)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <span>Open Tax Calculator</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="FY 2025–26 · Read-Only Explanation"
        title="Understand My Tax Calculation"
        subtitle="Select a saved calculation and ask why your taxable income, rebate, cess, or regime result looks the way it does. AI explanations never alter your calculated totals."
      />

      {/* Source Calculation Picker & Read-Only Numbers */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Selected Calculation (Read-Only)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              FY {getFinancialYearLabel(selectedResult.financialYear)} · AY{' '}
              {selectedResult.assessmentYear}
            </p>
          </div>

          <select
            value={selectedSource}
            onChange={(e) => {
              setSelectedSource(e.target.value);
              setExplanation(null);
              setActiveQuestion(null);
              setError(null);
            }}
            aria-label="Select saved calculation"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 max-w-full sm:max-w-xs"
          >
            {latestResult && (
              <option value="latest">
                Latest Result ({formatINR(latestResult.incomeSummary.grossTotalBeforeExemptions)}{' '}
                gross)
              </option>
            )}
            {history.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {new Date(entry.calculatedAt).toLocaleDateString('en-IN')} · Gross{' '}
                {formatINR(entry.grossTotalIncome)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Gross Income
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatINR(selectedResult.incomeSummary.grossTotalBeforeExemptions)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Old Regime Tax
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatINR(selectedResult.oldRegime.totalTaxLiability)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              New Regime Tax
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatINR(selectedResult.newRegime.totalTaxLiability)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Lower-Tax Regime
            </p>
            <p className="mt-1 text-base font-semibold text-[#15803D] dark:text-emerald-400 capitalize">
              {selectedResult.lowerTaxRegime}
            </p>
          </div>
        </div>

        <label className="flex items-start gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
          />
          <span className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              I consent to send this read-only calculation summary (no personal contact
              details) to Google Gemini
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D] dark:text-emerald-400" />
              Name, email, phone, and date of birth are never included.
            </span>
          </span>
        </label>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Custom Question Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <label
              htmlFor="custom-explain-question"
              className="block font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Ask a Question About This Calculation
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="custom-explain-question"
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                maxLength={1500}
                disabled={loading || !consentGiven}
                placeholder="e.g., Why is my Old Regime tax higher than New Regime?"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!consentGiven || !customQuestion.trim() || loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:bg-slate-300 disabled:text-slate-500 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] dark:disabled:bg-slate-800 dark:disabled:text-slate-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors shrink-0"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Explain</span>
              </button>
            </div>
            {!consentGiven && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check the consent box above to enable preset and custom AI explanations.
              </p>
            )}
          </form>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {loading && (
            <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#0F2342] dark:text-slate-300" />
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Preparing a plain-English explanation of your calculation...
              </p>
            </div>
          )}

          {!loading && explanation && (
            <AISummaryCard
              title={activeQuestion || 'Calculation Explanation'}
              subtitle="Read-only explanation — original figures unchanged"
              content={explanation.text}
              model={explanation.model}
              generatedAt={explanation.generatedAt}
              loading={loading}
              onRegenerate={
                activeQuestion ? () => void askExplanation(activeQuestion) : undefined
              }
              showPrint={false}
            />
          )}
        </div>

        {/* Preset Explanation Questions */}
        <aside className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Common Questions
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a question to immediately explain this selected calculation.
          </p>
          <div className="space-y-2 pt-1">
            {TAX_EXPLANATION_PRESET_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                disabled={!consentGiven || loading}
                onClick={() => void askExplanation(question)}
                className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 hover:bg-[#F2F5FA] hover:border-[#0F2342]/30 disabled:opacity-55 disabled:cursor-not-allowed dark:bg-slate-800/40 dark:hover:bg-slate-800 px-3.5 py-2.5 text-[13px] font-medium text-slate-800 dark:text-slate-200 transition-colors"
              >
                {question}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
