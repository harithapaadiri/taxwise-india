import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TaxComparisonResult } from '../types/tax';
import { formatINR } from '../utils/formatters';

interface TaxChartsProps {
  comparison: TaxComparisonResult;
  deductionDistribution: { name: string; value: number }[];
  potentialTaxSavingsOld?: number;
  simulatedComparison?: TaxComparisonResult;
}

const PIE_COLORS = [
  '#0F2342',
  '#15803D',
  '#1F4173',
  '#16A34A',
  '#475569',
  '#0EA5E9',
  '#64748B',
  '#059669',
];

function shortRupee(val: number): string {
  if (val >= 10_000_000) return `₹${(val / 10_000_000).toFixed(1)}Cr`;
  if (val >= 100_000) return `₹${(val / 100_000).toFixed(1)}L`;
  if (val >= 1_000) return `₹${(val / 1_000).toFixed(0)}k`;
  return `₹${val}`;
}

export function TaxCharts({
  comparison,
  deductionDistribution,
  potentialTaxSavingsOld = 0,
  simulatedComparison,
}: TaxChartsProps) {
  const taxBarData = [
    {
      name: 'Old Regime',
      'Tax Liability': comparison.oldRegime.totalTaxLiability,
      ...(simulatedComparison
        ? { 'Simulated Tax': simulatedComparison.oldRegime.totalTaxLiability }
        : {}),
    },
    {
      name: 'New Regime',
      'Tax Liability': comparison.newRegime.totalTaxLiability,
      ...(simulatedComparison
        ? { 'Simulated Tax': simulatedComparison.newRegime.totalTaxLiability }
        : {}),
    },
  ];

  const incomeVsTaxableData = [
    {
      name: 'Old Regime',
      'Gross Income': comparison.incomeSummary.grossTotalBeforeExemptions,
      'Taxable Income': comparison.oldRegime.taxableIncome,
    },
    {
      name: 'New Regime',
      'Gross Income': comparison.incomeSummary.grossTotalBeforeExemptions,
      'Taxable Income': comparison.newRegime.taxableIncome,
    },
  ];

  const savingsData = simulatedComparison
    ? [
        {
          label: 'Old Regime Saved',
          Savings: Math.max(
            0,
            comparison.oldRegime.totalTaxLiability -
              simulatedComparison.oldRegime.totalTaxLiability
          ),
        },
        {
          label: 'New Regime Saved',
          Savings: Math.max(
            0,
            comparison.newRegime.totalTaxLiability -
              simulatedComparison.newRegime.totalTaxLiability
          ),
        },
        {
          label: 'Regime Gap',
          Savings: simulatedComparison.potentialSavings,
        },
      ]
    : [
        {
          label: 'Regime Difference',
          Savings: comparison.potentialSavings,
        },
        {
          label: 'Unused 80C/80D/80TTA Impact*',
          Savings: potentialTaxSavingsOld,
        },
      ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Old vs New Regime Tax Comparison */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
            Old vs New Regime Tax Comparison
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Calculated total tax liability including surcharge and 4% cess.
          </p>
        </div>
        <div className="h-[250px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={taxBarData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} tickFormatter={shortRupee} />
              <Tooltip formatter={(val: unknown) => formatINR(typeof val === 'number' ? val : 0)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Tax Liability" fill="#0F2342" radius={[4, 4, 0, 0]} />
              {simulatedComparison && (
                <Bar dataKey="Simulated Tax" fill="#15803D" radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Income vs Taxable Income */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
            Gross Income vs Taxable Income
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Impact of eligible deductions and exemptions under each regime.
          </p>
        </div>
        <div className="h-[250px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={incomeVsTaxableData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} tickFormatter={shortRupee} />
              <Tooltip formatter={(val: unknown) => formatINR(typeof val === 'number' ? val : 0)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Gross Income" fill="#1F4173" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Taxable Income" fill="#15803D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. Deduction Distribution Pie Chart */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
            Deduction Distribution (Old Tax Regime)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Breakdown of currently utilised exemptions and eligible deductions.
          </p>
        </div>
        {deductionDistribution.length === 0 ? (
          <div className="h-[250px] flex items-center justify-center text-center px-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No deductions or exemptions claimed yet.
            </p>
          </div>
        ) : (
          <div className="h-[250px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deductionDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  innerRadius={42}
                  paddingAngle={2}
                >
                  {deductionDistribution.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val: unknown) => formatINR(typeof val === 'number' ? val : 0)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 4. Potential Tax Savings Chart */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
            Potential Tax Savings
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {simulatedComparison
              ? 'Recalculated difference from your hypothetical simulation inputs.'
              : 'Regime savings vs estimated Old Regime deduction headroom impact.'}
          </p>
        </div>
        <div className="h-[250px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={savingsData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} tickFormatter={shortRupee} />
              <Tooltip formatter={(val: unknown) => formatINR(typeof val === 'number' ? val : 0)} />
              <Bar dataKey="Savings" fill="#15803D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {!simulatedComparison && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            *Old Regime headroom impact is illustrative only and requires additional qualifying expenditure; it is not guaranteed savings.
          </p>
        )}
      </section>
    </div>
  );
}
