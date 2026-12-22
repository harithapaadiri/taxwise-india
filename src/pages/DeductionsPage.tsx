import { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { DEDUCTION_CATEGORIES } from '../data/deductions';
import { DeductionCategory } from '../types/tax';

type FilterGroup = 'all' | 'old-focused' | 'conditional';

export function DeductionsPage() {
  const [filter, setFilter] = useState<FilterGroup>('all');
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<DeductionCategory | null>(null);

  const filteredCategories = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return DEDUCTION_CATEGORIES.filter((item) => {
      const matchesGroup = filter === 'all' || item.regimeGroup === filter;
      if (!matchesGroup) return false;
      if (!trimmed) return true;
      return (
        item.section.toLowerCase().includes(trimmed) ||
        item.title.toLowerCase().includes(trimmed) ||
        item.shortExplanation.toLowerCase().includes(trimmed) ||
        item.eligibleItems.some((el) => el.toLowerCase().includes(trimmed))
      );
    });
  }, [filter, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Informational Overview · Regime-Aware Reference"
        title="Deductions & Investments"
        subtitle="Explore common Indian income tax deduction and exemption sections. Availability depends on your selected tax regime and eligibility."
      />

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 self-start"
          role="group"
          aria-label="Filter deduction categories"
        >
          {(
            [
              { id: 'all', label: 'All Sections' },
              { id: 'old-focused', label: 'Old Regime Focused' },
              { id: 'conditional', label: 'Conditional' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sections or expenses..."
            aria-label="Search deductions and investments"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
          />
        </div>
      </div>

      {/* Category Cards */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No matching deduction sections found.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-3 text-xs font-semibold text-[#0F2342] dark:text-emerald-400 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCategories.map((item) => (
            <article
              key={item.id}
              className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  {item.regimeIndicator}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                  {item.section}
                </h2>
                <p className="text-[13px] font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {item.title}
                </p>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.shortExplanation}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Eligible investments or expenses
                  </p>
                  <ul className="space-y-1.5 text-[13px] text-slate-700 dark:text-slate-300">
                    {item.eligibleItems.slice(0, 3).map((eligible) => (
                      <li key={eligible} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#15803D] dark:bg-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{eligible}</span>
                      </li>
                    ))}
                    {item.eligibleItems.length > 3 && (
                      <li className="text-xs text-slate-500 dark:text-slate-400 pl-3.5">
                        +{item.eligibleItems.length - 3} more examples
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setActiveCategory(item)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2342] hover:text-[#15803D] dark:text-slate-100 dark:hover:text-emerald-400 transition-colors"
                >
                  <span>Learn More</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {activeCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deduction-modal-title"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setActiveCategory(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {activeCategory.regimeIndicator}
                </p>
                <h3
                  id="deduction-modal-title"
                  className="font-display text-xl font-bold text-slate-900 dark:text-slate-50"
                >
                  {activeCategory.section}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  {activeCategory.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                aria-label="Close details"
                className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-5 space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Overview
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeCategory.overviewNote}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Eligible Investments / Expenses
                </h4>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {activeCategory.eligibleItems.map((eligible) => (
                    <li key={eligible} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 rounded-full bg-[#15803D] dark:bg-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{eligible}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Records to Keep
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {activeCategory.documentationNote}
                </p>
              </div>

              <div className="rounded-lg bg-[#F2F5FA] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                Educational reference for FY 2025–26. Enter your actual figures in Income Details to apply statutory caps automatically and view tailored headroom in Tax Optimisation.
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-5 py-2 text-sm font-semibold text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
