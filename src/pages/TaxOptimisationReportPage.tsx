import { Download, Printer } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { TaxComparisonTable } from '../components/TaxComparisonTable';
import {
  downloadSummaryFile,
  OptimisationReportData,
} from '../services/taxReportService';
import { formatINR } from '../utils/formatters';

interface TaxOptimisationReportPageProps {
  report: OptimisationReportData;
}

export function TaxOptimisationReportPage({
  report,
}: TaxOptimisationReportPageProps) {
  const comp = report.optimisationAnalysis.comparison;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          meta={`Generated ${report.generatedAt}`}
          title={report.title}
          subtitle="Comprehensive summary distinguishing calculated FY 2025–26 figures from any hypothetical simulation scenarios."
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <Printer className="h-4 w-4" />
                <span>Print Report</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSummaryFile(report)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Export Summary</span>
              </button>
            </div>
          }
        />
      </div>

      {/* Print Title */}
      <div className="hidden print:block pb-4 border-b border-slate-300">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {report.title}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Generated on {report.generatedAt}
        </p>
      </div>

      {/* 1. Taxpayer Information */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 pb-3 border-b border-slate-100 dark:border-slate-800">
          1. Taxpayer Information
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Name</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {report.taxpayerName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Financial / Assessment Year</dt>
            <dd className="font-medium tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              FY {report.financialYearLabel} (AY {report.assessmentYearLabel})
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Residential Status</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {report.residentialStatusLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Category</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {report.taxpayerCategoryLabel}
            </dd>
          </div>
        </dl>
      </section>

      {/* 2. Annual Income & 3. Deductions Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 pb-3 border-b border-slate-100 dark:border-slate-800">
            2. Annual Income Summary
          </h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm mt-1">
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Gross Salary</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatINR(comp.incomeSummary.grossSalary)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Other Normal Income</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatINR(comp.incomeSummary.normalOtherIncome)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between font-semibold">
              <dt className="text-slate-900 dark:text-slate-100">Gross Total Income (Normal-Rate)</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatINR(comp.incomeSummary.grossTotalBeforeExemptions)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-amber-700 dark:text-amber-400">Capital Gains (Special-Rate, Excluded)</dt>
              <dd className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                {formatINR(comp.incomeSummary.specialRateIncome)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 pb-3 border-b border-slate-100 dark:border-slate-800">
            3. Existing Deduction Summary (Old Regime)
          </h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm mt-1">
            {[
              ['Standard Deduction', comp.oldRegime.standardDeduction],
              ['HRA Exemption (u/s 10(13A))', comp.oldRegime.hraExemption],
              ['Section 80C (Capped)', comp.oldRegime.deductions.section80C],
              ['Section 80D', comp.oldRegime.deductions.section80D],
              ['Section 80E', comp.oldRegime.deductions.section80E],
              ['Section 80G', comp.oldRegime.deductions.section80G],
              ['Section 80TTA', comp.oldRegime.deductions.section80TTA],
              ['Section 24(b)', comp.oldRegime.deductions.section24bTotal],
            ].map(([label, amount]) => (
              <div key={String(label)} className="py-2 flex justify-between">
                <dt className="text-slate-600 dark:text-slate-400">{label}</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatINR(Number(amount))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* 4, 5, 6. Regime Comparison Matrix */}
      <TaxComparisonTable
        title="4–6. Old vs New Tax Regime Calculation & Comparison"
        rows={report.comparisonAnalysis.tableRows}
      />

      {/* 7. Recommended Tax Regime */}
      <section className="rounded-xl bg-[#EFF8F2] dark:bg-emerald-950/25 border border-emerald-300 dark:border-emerald-800 p-6 space-y-2">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          7. Recommended Tax Regime
        </h2>
        <p className="text-sm font-semibold text-[#15803D] dark:text-emerald-400">
          {report.comparisonAnalysis.recommendationHeadline}
        </p>
        <ul className="text-xs text-slate-700 dark:text-slate-300 list-disc pl-5 space-y-1 pt-1">
          {report.comparisonAnalysis.explanationPoints.map((pt) => (
            <li key={pt}>{pt}</li>
          ))}
        </ul>
      </section>

      {/* 8. Tax-Saving Opportunities */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          8. Tax-Saving Opportunities (Unused Capacity)
        </h2>
        {report.optimisationAnalysis.opportunities.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No unused capped deduction opportunities identified.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {report.optimisationAnalysis.opportunities.map((opp) => (
              <div
                key={opp.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {opp.section} — {opp.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {opp.priority} priority · Remaining capacity:{' '}
                    {opp.remainingCapacity !== null
                      ? formatINR(opp.remainingCapacity)
                      : 'Variable'}
                  </p>
                </div>
                <p className="font-mono text-xs font-semibold text-[#15803D] dark:text-emerald-400 tabular-nums whitespace-nowrap">
                  Est. Old-Regime Impact: {formatINR(opp.estimatedOldTaxImpact)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 9. Optimisation Simulation Results */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-2">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          9. Optimisation Simulation Results (Hypothetical)
        </h2>
        {report.simulationOutcome ? (
          <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
            <p>
              Hypothetical additional deductions entered:{' '}
              <strong className="font-mono tabular-nums">
                {formatINR(report.simulationOutcome.additionalAmountEntered)}
              </strong>
            </p>
            <p>
              Simulated best-regime tax saved:{' '}
              <strong className="font-mono tabular-nums text-[#15803D] dark:text-emerald-400">
                {formatINR(report.simulationOutcome.bestRegimeTaxSaved)}
              </strong>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              Note: Simulation values are hypothetical and do not alter your saved financial records.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No hypothetical simulation has been run for this session. Visit the Optimisation Simulator to test additional deductions.
          </p>
        )}
      </section>

      {/* 10. Important Notes & Limitations */}
      <section className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-6 text-xs text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
          10. Important Notes and Limitations
        </h2>
        <p>• Tax computations follow FY 2025–26 (AY 2026–27) Indian Income Tax Act provisions.</p>
        <p>• Special-rate income such as Capital Gains is segregated and excluded from normal slab calculations and Section 87A rebate.</p>
        <p>• Unused deduction capacity is not guaranteed tax savings; actual savings depend on regime choice, income level, and supporting documentation.</p>
        <p>• This report is generated locally in your browser for planning purposes and does not replace professional tax advice or statutory filing.</p>
      </section>
    </div>
  );
}
