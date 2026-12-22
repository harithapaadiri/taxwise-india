import { CheckCircle2 } from 'lucide-react';
import { formatINR } from '../utils/formatters';

interface RegimeComparisonCardProps {
  title: string;
  taxLiability: number;
  taxableIncome: number;
  eligibleDeductions: number;
  recommended?: boolean;
  subtitle?: string;
}

export function RegimeComparisonCard({
  title,
  taxLiability,
  taxableIncome,
  eligibleDeductions,
  recommended = false,
  subtitle,
}: RegimeComparisonCardProps) {
  return (
    <div
      className={`rounded-xl border p-6 flex flex-col justify-between gap-5 ${
        recommended
          ? 'bg-[#EFF8F2] border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-800'
          : 'bg-white border-slate-200 dark:bg-[#0F172A] dark:border-slate-800'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {subtitle ?? 'FY 2025–26 calculation'}
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">
            {title}
          </h3>
        </div>
        {recommended && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] dark:text-emerald-400 whitespace-nowrap">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Lower tax</span>
          </span>
        )}
      </div>

      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Total Tax Liability
        </p>
        <p
          className={`font-display text-2xl sm:text-[30px] font-bold tracking-tight tabular-nums mt-0.5 ${
            recommended
              ? 'text-[#15803D] dark:text-emerald-400'
              : 'text-slate-900 dark:text-slate-50'
          }`}
        >
          {formatINR(taxLiability)}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200/70 dark:border-slate-700/70 text-xs">
        <div>
          <dt className="text-slate-500 dark:text-slate-400">Taxable Income</dt>
          <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            {formatINR(taxableIncome)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500 dark:text-slate-400">Eligible Deductions</dt>
          <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            {formatINR(eligibleDeductions)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
