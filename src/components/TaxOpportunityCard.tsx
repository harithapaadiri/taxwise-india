import { TaxSavingOpportunity } from '../services/taxOptimisationService';
import { formatINR } from '../utils/formatters';

interface TaxOpportunityCardProps {
  opportunity: TaxSavingOpportunity;
}

export function TaxOpportunityCard({ opportunity }: TaxOpportunityCardProps) {
  const priorityClass =
    opportunity.priority === 'High'
      ? 'text-[#15803D] dark:text-emerald-400'
      : opportunity.priority === 'Medium'
      ? 'text-[#0F2342] dark:text-slate-200'
      : 'text-slate-500 dark:text-slate-400';

  return (
    <article className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            {opportunity.section} · {opportunity.applicableRegime}
          </span>
          <span className={`font-semibold ${priorityClass}`}>
            {opportunity.priority} priority
          </span>
        </div>

        <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
          {opportunity.title}
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {opportunity.note}
        </p>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Current Eligible</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatINR(opportunity.currentEligible)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Statutory Limit</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {opportunity.statutoryLimit !== null
                ? formatINR(opportunity.statutoryLimit)
                : 'No fixed cap'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Remaining Capacity</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {opportunity.remainingCapacity !== null
                ? formatINR(opportunity.remainingCapacity)
                : 'Variable'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Est. Old-Regime Impact</dt>
            <dd className="font-mono font-semibold tabular-nums text-[#15803D] dark:text-emerald-400 mt-0.5">
              {formatINR(opportunity.estimatedOldTaxImpact)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-500 dark:text-slate-400">
        <p>
          <strong className="text-slate-700 dark:text-slate-300">Conditions:</strong>{' '}
          {opportunity.conditions}
        </p>
        <p>
          <strong className="text-slate-700 dark:text-slate-300">Documents:</strong>{' '}
          {opportunity.documentation}
        </p>
      </div>
    </article>
  );
}
