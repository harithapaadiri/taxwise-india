interface TableRow {
  label: string;
  oldValue: string;
  newValue: string;
  emphasis?: boolean;
}

interface TaxComparisonTableProps {
  rows: TableRow[];
  title?: string;
}

export function TaxComparisonTable({
  rows,
  title = 'Detailed Side-by-Side Comparison',
}: TaxComparisonTableProps) {
  return (
    <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          {title}
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <th className="px-6 py-3">Tax Component</th>
              <th className="px-6 py-3 text-right">Old Regime</th>
              <th className="px-6 py-3 text-right">New Regime</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row) => (
              <tr
                key={row.label}
                className={
                  row.emphasis
                    ? 'bg-slate-50/70 dark:bg-slate-800/30 font-semibold'
                    : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/20'
                }
              >
                <td className="px-6 py-3.5 text-sm text-slate-800 dark:text-slate-200">
                  {row.label}
                </td>
                <td className="px-6 py-3.5 text-right font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {row.oldValue}
                </td>
                <td className="px-6 py-3.5 text-right font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {row.newValue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
