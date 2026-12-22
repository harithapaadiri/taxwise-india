import { TaxRecommendation } from '../services/recommendationService';

interface TaxOptimisationCardProps {
  recommendation: TaxRecommendation;
}

export function TaxOptimisationCard({
  recommendation,
}: TaxOptimisationCardProps) {
  return (
    <article className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
      <p className="text-xs font-medium text-[#15803D] dark:text-emerald-400">
        {recommendation.section}
      </p>
      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 leading-snug">
        {recommendation.headline}
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
        {recommendation.explanation}
      </p>

      <dl className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-300">
            Eligibility Conditions
          </dt>
          <dd className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {recommendation.eligibilityConditions}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-300">
            Potential Impact
          </dt>
          <dd className="text-[#15803D] dark:text-emerald-400 mt-0.5 leading-relaxed">
            {recommendation.potentialImpact}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-300">
            Required Documentation
          </dt>
          <dd className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {recommendation.documentation}
          </dd>
        </div>
      </dl>
    </article>
  );
}
