import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RegimeCalculationResult } from '../types/tax';
import { formatINR } from '../utils/formatters';

interface TaxBreakdownProps {
  result: RegimeCalculationResult;
  isLowerTax?: boolean;
}

export function TaxBreakdown({ result, isLowerTax = false }: TaxBreakdownProps) {
  const [showSlabs, setShowSlabs] = useState(false);

  const summaryRows = [
    { label: 'Taxable Income', value: result.taxableIncome },
    { label: 'Tax Before Rebate', value: result.taxBeforeRebate },
    { label: 'Section 87A Rebate', value: result.rebate87A, negative: true },
    ...(result.rebateMarginalRelief > 0
      ? [
          {
            label: 'Section 87A Marginal Relief',
            value: result.rebateMarginalRelief,
            negative: true,
          },
        ]
      : []),
    { label: 'Tax After Rebate', value: result.taxAfterRebate },
    {
      label:
        result.surchargeRatePercent > 0
          ? `Surcharge (${result.surchargeRatePercent}%${
              result.surchargeMarginalRelief > 0 ? ', after marginal relief' : ''
            })`
          : 'Surcharge',
      value: result.surcharge,
    },
    {
      label: 'Health & Education Cess (4%)',
      value: result.healthAndEducationCess,
    },
  ];

  return (
    <section
      className={`rounded-xl border bg-white dark:bg-[#0F172A] overflow-hidden ${
        isLowerTax
          ? 'border-emerald-300 dark:border-emerald-800'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            {result.regimeLabel}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isLowerTax ? 'Lower calculated tax option' : 'FY 2025–26 computation'}
          </p>
        </div>
        <span className="font-mono text-base font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
          {formatINR(result.totalTaxLiability)}
        </span>
      </div>

      <dl className="divide-y divide-slate-100 dark:divide-slate-800/80 px-6">
        {summaryRows.map((row) => (
          <div
            key={row.label}
            className="py-3 flex items-center justify-between gap-4 text-sm"
          >
            <dt className="text-slate-600 dark:text-slate-400">{row.label}</dt>
            <dd
              className={`font-mono tabular-nums ${
                row.negative && row.value > 0
                  ? 'text-[#15803D] dark:text-emerald-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {row.negative && row.value > 0 ? '− ' : ''}
              {formatINR(row.value)}
            </dd>
          </div>
        ))}

        <div className="py-4 flex items-center justify-between gap-4">
          <dt className="font-display text-[15px] font-bold text-slate-900 dark:text-slate-50">
            Total Tax Liability
          </dt>
          <dd
            className={`font-mono text-base font-bold tabular-nums ${
              isLowerTax
                ? 'text-[#15803D] dark:text-emerald-400'
                : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {formatINR(result.totalTaxLiability)}
          </dd>
        </div>
      </dl>

      {/* Expandable Slab Breakdown */}
      <div className="border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowSlabs((prev) => !prev)}
          className="w-full px-6 py-3 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <span>{showSlabs ? 'Hide Slab-by-Slab Breakdown' : 'View Slab-by-Slab Breakdown'}</span>
          {showSlabs ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {showSlabs && (
          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
                  <th className="px-6 py-2.5 font-semibold">Income Slab</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Rate</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Taxed Amount</th>
                  <th className="px-6 py-2.5 font-semibold text-right">Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.slabBreakdown.map((slab) => (
                  <tr key={slab.label}>
                    <td className="px-6 py-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {slab.label}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {slab.ratePercent}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatINR(slab.taxableAmount)}
                    </td>
                    <td className="px-6 py-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatINR(slab.taxAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
