import { IncomeSummaryResult } from '../types/tax';
import { formatINR } from '../utils/formatters';

interface IncomeSummaryProps {
  summary: IncomeSummaryResult;
}

export function IncomeSummary({ summary }: IncomeSummaryProps) {
  const rows = [
    {
      label: 'Gross Salary',
      oldVal: formatINR(summary.grossSalary),
      newVal: formatINR(summary.grossSalary),
    },
    {
      label: 'Other Income (Normal-Rate)',
      oldVal: formatINR(summary.normalOtherIncome),
      newVal: formatINR(summary.normalOtherIncome),
    },
    {
      label: 'Gross Total Income (Before Exemptions)',
      oldVal: formatINR(summary.grossTotalBeforeExemptions),
      newVal: formatINR(summary.grossTotalBeforeExemptions),
      strong: true,
    },
    {
      label: 'HRA Exemption (u/s 10(13A))',
      oldVal: summary.hraExemption > 0 ? `− ${formatINR(summary.hraExemption)}` : '₹0',
      newVal: '₹0 (Not allowed)',
    },
    {
      label: 'Standard Deduction',
      oldVal:
        summary.standardDeductionOld > 0
          ? `− ${formatINR(summary.standardDeductionOld)}`
          : '₹0',
      newVal:
        summary.standardDeductionNew > 0
          ? `− ${formatINR(summary.standardDeductionNew)}`
          : '₹0',
    },
    {
      label: 'Total Eligible Deductions & Exemptions',
      oldVal: formatINR(summary.totalDeductionsOld),
      newVal: formatINR(summary.totalDeductionsNew),
    },
    {
      label: 'Taxable Income',
      oldVal: formatINR(summary.taxableIncomeOld),
      newVal: formatINR(summary.taxableIncomeNew),
      strong: true,
    },
  ];

  return (
    <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          Income Summary
        </h2>
        {summary.hasSpecialRateIncome && (
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Special-rate Capital Gains excluded: {formatINR(summary.specialRateIncome)}
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <th className="px-6 py-3">Component</th>
              <th className="px-6 py-3 text-right">Old Tax Regime</th>
              <th className="px-6 py-3 text-right">New Tax Regime</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row) => (
              <tr
                key={row.label}
                className={
                  row.strong ? 'bg-slate-50/70 dark:bg-slate-800/30 font-semibold' : ''
                }
              >
                <td className="px-6 py-3 text-sm text-slate-700 dark:text-slate-300">
                  {row.label}
                </td>
                <td className="px-6 py-3 text-right font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {row.oldVal}
                </td>
                <td className="px-6 py-3 text-right font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {row.newVal}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
