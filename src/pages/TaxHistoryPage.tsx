import { useMemo, useState } from 'react';
import { Eye, GitCompareArrows, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { FinancialYear, TaxCalculationHistoryEntry } from '../types/tax';
import { formatINR, getFinancialYearLabel } from '../utils/formatters';

interface TaxHistoryPageProps {
  history: TaxCalculationHistoryEntry[];
  onOpenEntry: (entry: TaxCalculationHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onStartNew: () => void;
}

function getLowerTaxLabel(entry: TaxCalculationHistoryEntry): string {
  switch (entry.lowerTaxRegime) {
    case 'old':
      return 'Old Tax Regime';
    case 'new':
      return 'New Tax Regime';
    case 'equal':
      return 'Equal liability';
    case 'incomparable':
      return 'Review required';
  }
}

export function TaxHistoryPage({
  history,
  onOpenEntry,
  onDeleteEntry,
  onStartNew,
}: TaxHistoryPageProps) {
  const [fyFilter, setFyFilter] = useState<'all' | FinancialYear>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest-income'>('newest');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const base =
      fyFilter === 'all'
        ? [...history]
        : history.filter((item) => item.financialYear === fyFilter);

    base.sort((a, b) => {
      if (sortOrder === 'oldest') return a.calculatedAt.localeCompare(b.calculatedAt);
      if (sortOrder === 'highest-income') return b.grossTotalIncome - a.grossTotalIncome;
      return b.calculatedAt.localeCompare(a.calculatedAt);
    });
    return base;
  }, [history, fyFilter, sortOrder]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedEntries = compareIds
    .map((id) => history.find((item) => item.id === id))
    .filter((item): item is TaxCalculationHistoryEntry => Boolean(item));

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Cloud Firestore History · Immutable Records"
        title="Tax Calculation History"
        subtitle="Review, filter, compare, or remove previous income tax calculations saved to your account."
        action={
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Start New Calculation</span>
          </button>
        }
      />

      {history.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <span>Financial Year</span>
              <select
                value={fyFilter}
                onChange={(e) => setFyFilter(e.target.value as 'all' | FinancialYear)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="all">All Years</option>
                <option value="2025-26">FY 2025–26</option>
                <option value="2024-25">FY 2024–25</option>
              </select>
            </label>

            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <span>Sort By</span>
              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value as 'newest' | 'oldest' | 'highest-income'
                  )
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest-income">Highest Gross Income</option>
              </select>
            </label>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select up to 2 records to compare side by side.
          </p>
        </div>
      )}

      {comparedEntries.length === 2 && (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[#0F2342] dark:text-slate-300" />
              <span>Side-by-Side Calculation Comparison</span>
            </h2>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Clear comparison
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {comparedEntries.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2 text-xs"
              >
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {item.id} · {new Date(item.calculatedAt).toLocaleDateString('en-IN')}
                </p>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Gross Income</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatINR(item.grossTotalIncome)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Old Regime Tax</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatINR(item.oldRegimeTax)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">New Regime Tax</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatINR(item.newRegimeTax)}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-600 dark:text-slate-400">Lower-Tax Option</span>
                  <span className="font-semibold text-[#15803D] dark:text-emerald-400">
                    {getLowerTaxLabel(item)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No saved tax calculations found.
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Complete the Income &amp; Deductions form or run the Tax Calculator to save snapshots here.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Start Tax Calculation</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="px-4 py-3">Compare</th>
                  <th className="px-4 py-3">Calculation ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">FY</th>
                  <th className="px-4 py-3 text-right">Gross Income</th>
                  <th className="px-4 py-3 text-right">Old Regime</th>
                  <th className="px-4 py-3 text-right">New Regime</th>
                  <th className="px-4 py-3">Lower-Tax Option</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(entry.id)}
                        onChange={() => toggleCompare(entry.id)}
                        aria-label={`Select ${entry.id} for comparison`}
                        className="h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
                      />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {entry.id}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(entry.calculatedAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {getFinancialYearLabel(entry.financialYear)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatINR(entry.grossTotalIncome)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatINR(entry.oldRegimeTax)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatINR(entry.newRegimeTax)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#15803D] dark:text-emerald-400 whitespace-nowrap">
                      {getLowerTaxLabel(entry)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenEntry(entry)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Delete calculation ${entry.id}`}
                          className="inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
