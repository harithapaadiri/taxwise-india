import {
  AlertTriangle,
  ArrowRight,
  GitCompareArrows,
  SlidersHorizontal,
  TrendingDown,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { RegimeComparisonCard } from '../components/RegimeComparisonCard';
import { TaxCharts } from '../components/TaxCharts';
import { TaxComparisonTable } from '../components/TaxComparisonTable';
import { buildRegimeComparisonAnalysis } from '../services/regimeComparisonService';
import { analyseTaxOptimisation } from '../services/taxOptimisationService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
} from '../types/tax';
import { formatINR } from '../utils/formatters';

interface RegimeComparisonPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onNavigate: (section: NavSection) => void;
}

export function RegimeComparisonPage({
  income,
  deductions,
  onNavigate,
}: RegimeComparisonPageProps) {
  const analysis = buildRegimeComparisonAnalysis(income, deductions);

  if (!analysis.isValid || !analysis.comparison) {
    return (
      <div className="space-y-6">
        <PageHeader
          meta="FY 2025–26 · Automatic Regime Comparison"
          title="Tax Regime Comparison"
          subtitle="Compare your actual income tax liability under the Old and New Tax Regimes."
          action={
            <button
              type="button"
              onClick={() => onNavigate(NavSection.IncomeDetails)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              <GitCompareArrows className="h-4 w-4" />
              <span>Enter Income Details</span>
            </button>
          }
        />

        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Income information required
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            {analysis.incompleteReason}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate(NavSection.IncomeDetails)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <span>Complete 6-Step Income Form</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  const comp = analysis.comparison;
  const optAnalysis = analyseTaxOptimisation(income, deductions);
  const oldLower = comp.lowerTaxRegime === 'old';
  const newLower = comp.lowerTaxRegime === 'new';

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`FY 2025–26 · AY ${comp.assessmentYear} · Live Regime Analysis`}
        title="Tax Regime Comparison"
        subtitle={analysis.recommendationHeadline}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate(NavSection.TaxOptimisation)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <TrendingDown className="h-4 w-4" />
              <span>View Optimisation</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.OptimisationSimulator)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Run Simulator</span>
            </button>
          </div>
        }
      />

      {comp.warnings.length > 0 && (
        <div className="space-y-2">
          {comp.warnings.map((warning) => (
            <div
              key={warning}
              className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-300"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <p>{warning}</p>
            </div>
          ))}
        </div>
      )}

      {/* Three Comparison Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <RegimeComparisonCard
          title="Old Tax Regime"
          subtitle="Deduction-oriented regime"
          taxLiability={comp.oldRegime.totalTaxLiability}
          taxableIncome={comp.oldRegime.taxableIncome}
          eligibleDeductions={comp.oldRegime.deductions.totalDeductions}
          recommended={oldLower}
        />
        <RegimeComparisonCard
          title="New Tax Regime"
          subtitle="Section 115BAC slabs"
          taxLiability={comp.newRegime.totalTaxLiability}
          taxableIncome={comp.newRegime.taxableIncome}
          eligibleDeductions={comp.newRegime.deductions.totalDeductions}
          recommended={newLower}
        />
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Estimated Tax Difference
            </p>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">
              {comp.lowerTaxRegime === 'old'
                ? 'Old Regime Lower'
                : comp.lowerTaxRegime === 'new'
                ? 'New Regime Lower'
                : comp.lowerTaxRegime === 'equal'
                ? 'Equal Liability'
                : 'Review Required'}
            </h3>
          </div>
          <p className="font-display text-2xl sm:text-[30px] font-bold tracking-tight tabular-nums text-[#15803D] dark:text-emerald-400">
            {formatINR(comp.difference)}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
            {comp.lowerTaxRegime === 'incomparable'
              ? 'Special-rate capital gains are excluded from normal slab calculations.'
              : comp.lowerTaxRegime === 'equal'
              ? 'Both tax regimes have the same calculated tax liability.'
              : 'Difference between Old and New calculated total tax liabilities.'}
          </p>
        </div>
      </section>

      {/* Why This Tax Regime Is Recommended */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
          Why This Tax Regime Is Recommended
        </h2>
        <p className="text-sm font-medium text-[#15803D] dark:text-emerald-400">
          {analysis.recommendationHeadline}
        </p>
        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
          {analysis.explanationPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-500 dark:text-slate-400">
          {analysis.eligibilityNotes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      </section>

      {/* Detailed Side-by-Side Table */}
      <TaxComparisonTable rows={analysis.tableRows} />

      {/* Interactive Recharts Visualisations */}
      <TaxCharts
        comparison={comp}
        deductionDistribution={optAnalysis.deductionDistribution}
        potentialTaxSavingsOld={optAnalysis.potentialOldTaxSavingsTotal}
      />
    </div>
  );
}
