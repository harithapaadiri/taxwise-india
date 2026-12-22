import { AlertTriangle, ArrowRight, FileBarChart2, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { TaxOpportunityCard } from '../components/TaxOpportunityCard';
import { TaxOptimisationCard } from '../components/TaxOptimisationCard';
import { hasAnyIncomeEntered } from '../services/incomeService';
import { generateTaxRecommendations } from '../services/recommendationService';
import { analyseTaxOptimisation } from '../services/taxOptimisationService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
} from '../types/tax';
import { formatINR } from '../utils/formatters';

interface TaxOptimisationPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onNavigate: (section: NavSection) => void;
}

export function TaxOptimisationPage({
  income,
  deductions,
  onNavigate,
}: TaxOptimisationPageProps) {
  if (!hasAnyIncomeEntered(income)) {
    return (
      <div className="space-y-6">
        <PageHeader
          meta="FY 2025–26 · Intelligent Tax Optimisation"
          title="Tax Optimisation"
          subtitle="Identify eligible deductions, unused statutory limits, and personalised recommendations from your declared financial data."
        />
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            No financial data available yet
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Enter your income and deduction information first so recommendations and opportunities are grounded in real numbers.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.IncomeDetails)}
            className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <span>Enter Income Details</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    );
  }

  const analysis = analyseTaxOptimisation(income, deductions);
  const recommendations = generateTaxRecommendations(income, deductions);

  return (
    <div className="space-y-8">
      <PageHeader
        meta="FY 2025–26 · Deduction Analysis & Opportunities"
        title="Tax Optimisation"
        subtitle="Prioritised analysis of eligible deduction limits, data checks, and statutory tax-saving opportunities based on your actual profile."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate(NavSection.OptimisationSimulator)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Simulator</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.Reports)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              <FileBarChart2 className="h-4 w-4" />
              <span>View Report</span>
            </button>
          </div>
        }
      />

      {/* Data Quality / Input Checks */}
      {analysis.dataQualityFlags.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Information & Consistency Checks
          </h2>
          <div className="space-y-2">
            {analysis.dataQualityFlags.map((flag) => (
              <div
                key={flag.id}
                className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-300"
              >
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">{flag.title}</p>
                  <p className="mt-0.5 opacity-90">{flag.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Personalised Recommendations */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            Personalised Tax Recommendations
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Grounded strictly in your current income, age category, residential status, and statutory eligibility.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {recommendations.map((rec) => (
            <TaxOptimisationCard key={rec.id} recommendation={rec} />
          ))}
        </div>
      </section>

      {/* Prioritised Tax-Saving Opportunities */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            Prioritised Deduction Opportunities
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Unused statutory capacities under the Old Tax Regime. Estimated tax impacts are recalculated via the full tax engine and are not guaranteed savings.
          </p>
        </div>

        {analysis.opportunities.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              All capped eligible deduction limits appear utilised for your profile.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {analysis.opportunities.map((opp) => (
              <TaxOpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
        )}
      </section>

      {/* Complete Eligibility Table */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Deduction & Exemption Eligibility Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="px-6 py-3">Section</th>
                <th className="px-4 py-3 text-right">Eligible</th>
                <th className="px-4 py-3 text-right">Limit</th>
                <th className="px-4 py-3 text-right">Remaining</th>
                <th className="px-4 py-3">Old Regime</th>
                <th className="px-6 py-3">New Regime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {analysis.eligibilityItems.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {item.section}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(item.currentEligible)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {item.statutoryLimit !== null
                      ? formatINR(item.statutoryLimit)
                      : 'No fixed cap'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                    {item.remainingCapacity !== null
                      ? formatINR(item.remainingCapacity)
                      : 'Variable'}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#15803D] dark:text-emerald-400">
                    {item.eligibleUnderOld ? 'Eligible' : 'Not eligible'}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                    {item.eligibleUnderNew ? 'Conditional' : 'Not eligible'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
