import { CheckCircle2 } from 'lucide-react';
import { formatINR } from '../utils/formatters';

interface TaxResultCardProps {
  title: string;
  amount: number;
  subtitle: string;
  highlighted?: boolean;
  highlightLabel?: string;
  isSavingsCard?: boolean;
}

export function TaxResultCard({
  title,
  amount,
  subtitle,
  highlighted = false,
  highlightLabel,
  isSavingsCard = false,
}: TaxResultCardProps) {
  return (
    <div
      className={`rounded-xl border p-6 flex flex-col justify-between gap-4 transition-colors ${
        highlighted
          ? 'bg-[#EFF8F2] border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-800'
          : 'bg-white border-slate-200 dark:bg-[#0F172A] dark:border-slate-800'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">
          {title}
        </p>
        {highlighted && highlightLabel && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] dark:text-emerald-400 whitespace-nowrap">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{highlightLabel}</span>
          </span>
        )}
      </div>

      <div>
        <p
          className={`font-display text-2xl sm:text-[28px] font-bold tracking-tight tabular-nums ${
            isSavingsCard || highlighted
              ? 'text-[#15803D] dark:text-emerald-400'
              : 'text-slate-900 dark:text-slate-50'
          }`}
        >
          {formatINR(amount)}
        </p>
        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
