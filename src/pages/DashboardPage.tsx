import {
  ArrowRight,
  Calculator,
  ClipboardList,
  Clock,
  GitCompareArrows,
  History,
  MessageSquareText,
  PiggyBank,
  ReceiptIndianRupee,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import {
  FinancialYear,
  NavSection,
  TaxCalculationHistoryEntry,
  TaxComparisonResult,
} from '../types/tax';
import {
  formatINR,
  getAssessmentYearLabel,
  getFinancialYearLabel,
} from '../utils/formatters';

interface DashboardPageProps {
  financialYear: FinancialYear;
  incomeSaved: boolean;
  latestResult: TaxComparisonResult | null;
  history: TaxCalculationHistoryEntry[];
  onNavigate: (section: NavSection) => void;
  onOpenHistoryEntry: (entry: TaxCalculationHistoryEntry) => void;
}

export function DashboardPage({
  financialYear,
  incomeSaved,
  latestResult,
  history,
  onNavigate,
  onOpenHistoryEntry,
}: DashboardPageProps) {
  const activeFy = latestResult ? latestResult.financialYear : financialYear;
  const fyLabel = getFinancialYearLabel(activeFy);
  const ayLabel = getAssessmentYearLabel(activeFy);

  const annualIncomeValue = latestResult
    ? formatINR(latestResult.incomeSummary.grossTotalBeforeExemptions)
    : '₹0';

  const estimatedTaxNumber = latestResult
    ? Math.min(
        latestResult.oldRegime.totalTaxLiability,
        latestResult.newRegime.totalTaxLiability
      )
    : 0;
  const estimatedTaxValue = latestResult ? formatINR(estimatedTaxNumber) : '₹0';

  const potentialSavingsValue = latestResult
    ? formatINR(latestResult.potentialSavings)
    : '₹0';

  const planningStatusValue = latestResult
    ? 'Calculated'
    : incomeSaved
    ? 'Draft Saved'
    : 'Not Started';

  const selectedRegimeLabel = !latestResult
    ? 'Not Selected'
    : latestResult.lowerTaxRegime === 'old'
    ? 'Old Tax Regime (Lower Tax)'
    : latestResult.lowerTaxRegime === 'new'
    ? 'New Tax Regime (Lower Tax)'
    : latestResult.lowerTaxRegime === 'equal'
    ? 'Both Regimes Equal'
    : 'Review Required';

  const summaryCards = [
    {
      label: 'Annual Income',
      value: annualIncomeValue,
      description: latestResult
        ? 'Total normal-rate annual income.'
        : 'Total annual income.',
      icon: Wallet,
      accent: 'text-[#0F2342] dark:text-slate-200',
    },
    {
      label: 'Estimated Tax',
      value: estimatedTaxValue,
      description: latestResult
        ? 'Lower calculated liability.'
        : 'Estimated income tax.',
      icon: Calculator,
      accent: 'text-[#0F2342] dark:text-slate-200',
    },
    {
      label: 'Potential Tax Savings',
      value: potentialSavingsValue,
      description: latestResult
        ? 'Difference between regimes.'
        : 'Estimated savings opportunities.',
      icon: PiggyBank,
      accent: 'text-[#15803D] dark:text-emerald-400',
    },
    {
      label: 'Tax Planning Status',
      value: planningStatusValue,
      description: latestResult
        ? 'Review full tax breakdown.'
        : 'Complete your tax profile.',
      icon: ClipboardList,
      accent: 'text-[#0F2342] dark:text-slate-200',
    },
  ];

  const overviewRows = [
    { label: 'Financial Year', value: fyLabel },
    { label: 'Assessment Year', value: ayLabel },
    { label: 'Selected Tax Regime', value: selectedRegimeLabel },
    {
      label: 'Income Details',
      value: latestResult || incomeSaved ? 'Completed' : 'Pending',
    },
    {
      label: 'Deduction Details',
      value: latestResult ? 'Evaluated' : 'Pending',
    },
    {
      label: 'Tax Calculation',
      value: latestResult ? 'Completed' : 'Pending',
    },
  ];

  const quickActions = [
    {
      label: 'Enter Income Details',
      icon: ReceiptIndianRupee,
      target: NavSection.IncomeDetails,
    },
    {
      label: 'Calculate Income Tax',
      icon: Calculator,
      target: NavSection.TaxCalculator,
    },
    {
      label: 'Compare Tax Regimes',
      icon: GitCompareArrows,
      target: NavSection.RegimeComparison,
    },
    {
      label: 'Explore Deductions',
      icon: ShieldCheck,
      target: NavSection.Deductions,
    },
    {
      label: 'Ask AI Tax Assistant',
      icon: MessageSquareText,
      target: NavSection.AiAssistant,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <section className="rounded-xl bg-[#0F2342] text-white px-6 py-7 sm:px-8 sm:py-9 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-emerald-300 mb-2 tabular-nums">
            Financial Year {fyLabel} · Assessment Year {ayLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-[32px] font-bold tracking-tight leading-tight [text-wrap:balance]">
            Welcome to Tax Saving Assistant
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] text-slate-200 leading-relaxed max-w-xl">
            Manage your income, understand your taxes and discover smarter tax-saving opportunities.
          </p>
        </div>
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(NavSection.IncomeDetails)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <span>{latestResult ? 'Update Tax Plan' : 'Start Tax Planning'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Summary Cards */}
      <section
        aria-label="Summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400">
                  {card.label}
                </p>
                <Icon className={`h-5 w-5 shrink-0 ${card.accent}`} aria-hidden="true" />
              </div>
              <div>
                <p
                  className={`font-display text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums ${
                    card.label === 'Potential Tax Savings'
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-50'
                  }`}
                >
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {card.description}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Overview & Recent Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Tax Planning Overview
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              FY {fyLabel}
            </span>
          </div>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {overviewRows.map((row) => (
              <div
                key={row.label}
                className="py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <dt className="text-slate-600 dark:text-slate-400">{row.label}</dt>
                <dd
                  className={`font-medium tabular-nums text-right ${
                    row.value === 'Pending' || row.value === 'Not Selected'
                      ? 'text-slate-500 dark:text-slate-400'
                      : row.value === 'Completed' ||
                        row.value === 'Evaluated' ||
                        row.value.includes('Lower Tax')
                      ? 'text-[#15803D] dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Recent Activities
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate(NavSection.TaxHistory)}
                className="text-xs font-semibold text-[#0F2342] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
              >
                <History className="h-3.5 w-3.5" />
                <span>View all</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
              <Clock className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No recent tax planning activities.
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                Your saved income updates, comparisons, and report actions will be listed here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
              {history.slice(0, 4).map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => onOpenHistoryEntry(entry)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-md px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {entry.taxpayerName} · FY {getFinancialYearLabel(entry.financialYear)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {entry.id} · Income {formatINR(entry.grossTotalIncome)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#15803D] dark:text-emerald-400 shrink-0 tabular-nums">
                      {formatINR(
                        Math.min(entry.oldRegimeTax, entry.newRegimeTax)
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Tax Regime Comparison Preview */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Tax Regime Comparison Preview
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {latestResult
                ? latestResult.comparisonMessage
                : 'Side-by-side summary of both Indian income tax regimes.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.RegimeComparison)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] text-white dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>Compare Tax Regimes</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Deduction-oriented structure
            </p>
            <h3 className="font-display text-base font-bold tracking-wide text-slate-900 dark:text-slate-50">
              OLD TAX REGIME
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span>Eligible deductions available.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span>Multiple investment-related deductions.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  {latestResult
                    ? `Calculated tax: ${formatINR(latestResult.oldRegime.totalTaxLiability)}`
                    : 'Tax calculation pending.'}
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Simplified slab structure
            </p>
            <h3 className="font-display text-base font-bold tracking-wide text-slate-900 dark:text-slate-50">
              NEW TAX REGIME
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span>Different slab structure (u/s 115BAC).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span>Generally fewer deductions.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  {latestResult
                    ? `Calculated tax: ${formatINR(latestResult.newRegime.totalTaxLiability)}`
                    : 'Tax calculation pending.'}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => onNavigate(action.target)}
                className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 hover:bg-[#F2F5FA] hover:border-[#0F2342]/30 dark:bg-slate-800/40 dark:hover:bg-slate-800 dark:hover:border-slate-600 px-4 py-3 text-left text-[13px] font-semibold text-slate-800 dark:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342]"
              >
                <Icon className="h-4 w-4 text-[#0F2342] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="leading-snug">{action.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
