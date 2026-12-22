import { AlertTriangle, ArrowLeft, History, Pencil } from 'lucide-react';
import { IncomeSummary } from '../components/IncomeSummary';
import { PageHeader } from '../components/PageHeader';
import { TaxBreakdown } from '../components/TaxBreakdown';
import { TaxResultCard } from '../components/TaxResultCard';
import { NavSection, TaxComparisonResult } from '../types/tax';
import {
  getFinancialYearLabel,
  getResidentialStatusLabel,
} from '../utils/formatters';
import { getTaxpayerCategoryLabel } from '../utils/taxValidation';

interface TaxResultsPageProps {
  result: TaxComparisonResult;
  onNavigate: (section: NavSection) => void;
  onBack?: () => void;
}

export function TaxResultsPage({
  result,
  onNavigate,
  onBack,
}: TaxResultsPageProps) {
  const oldIsLower = result.lowerTaxRegime === 'old';
  const newIsLower = result.lowerTaxRegime === 'new';

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`FY ${getFinancialYearLabel(result.financialYear)} · AY ${result.assessmentYear} · ${getResidentialStatusLabel(result.residentialStatus)} · ${getTaxpayerCategoryLabel(result.taxpayerCategory)}`}
        title="Tax Calculation Results"
        subtitle={result.comparisonMessage}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate(NavSection.IncomeDetails)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Inputs</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.TaxHistory)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              <History className="h-4 w-4" />
              <span>View History</span>
            </button>
          </div>
        }
      />

      {result.warnings.length > 0 && (
        <div className="space-y-2">
          {result.warnings.map((warning) => (
            <div
              key={warning}
              className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-300"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <p>{warning}</p>
            </div>
          ))}
        </div>
      )}

      {/* Three Tax Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <TaxResultCard
          title="Old Regime Tax"
          amount={result.oldRegime.totalTaxLiability}
          subtitle={`Taxable income: ₹${result.oldRegime.taxableIncome.toLocaleString('en-IN')}`}
          highlighted={oldIsLower}
          highlightLabel="Lower-tax option"
        />
        <TaxResultCard
          title="New Regime Tax"
          amount={result.newRegime.totalTaxLiability}
          subtitle={`Taxable income: ₹${result.newRegime.taxableIncome.toLocaleString('en-IN')}`}
          highlighted={newIsLower}
          highlightLabel="Lower-tax option"
        />
        <TaxResultCard
          title="Difference in Tax Liability"
          amount={result.difference}
          subtitle={
            result.lowerTaxRegime === 'equal'
              ? 'Both regimes have the same calculated tax liability.'
              : result.lowerTaxRegime === 'incomparable'
              ? 'Excluded special-rate income prevents direct ranking.'
              : `${oldIsLower ? 'Old Tax Regime' : 'New Tax Regime'} saves this amount.`
          }
          isSavingsCard={result.lowerTaxRegime !== 'incomparable' && result.difference > 0}
        />
      </section>

      {/* Income Summary */}
      <IncomeSummary summary={result.incomeSummary} />

      {/* Regime Breakdowns */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <TaxBreakdown result={result.oldRegime} isLowerTax={oldIsLower} />
        <TaxBreakdown result={result.newRegime} isLowerTax={newIsLower} />
      </div>

      {/* Deduction Notes */}
      {(result.oldRegime.deductions.notes.length > 0 ||
        result.newRegime.deductions.notes.length > 0) && (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Statutory Notes Applied
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-5">
            {Array.from(
              new Set([
                ...result.oldRegime.deductions.notes,
                ...result.newRegime.deductions.notes,
              ])
            ).map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
