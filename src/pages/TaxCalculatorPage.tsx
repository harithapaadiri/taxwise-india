import { FormEvent, useState } from 'react';
import { ArrowRight, Calculator, Loader2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { TaxBreakdown } from '../components/TaxBreakdown';
import { TaxCurrencyInput } from '../components/TaxCurrencyInput';
import { createEmptyDeductionForm } from '../services/deductionService';
import { createEmptyIncomeForm } from '../services/incomeService';
import { compareTaxRegimes } from '../services/taxCalculationService';
import {
  FinancialYear,
  ResidentialStatus,
  TaxComparisonResult,
  TaxDataSnapshot,
  TaxpayerCategory,
  TaxRegimeOption,
} from '../types/tax';
import { formatINR } from '../utils/formatters';
import { validateNonNegativeCurrency } from '../utils/taxValidation';

interface TaxCalculatorPageProps {
  defaultFinancialYear: FinancialYear;
  onSaveCalculation: (
    snapshot: TaxDataSnapshot,
    result: TaxComparisonResult
  ) => void;
  onOpenDetailedEntry: () => void;
}

export function TaxCalculatorPage({
  defaultFinancialYear,
  onSaveCalculation,
  onOpenDetailedEntry,
}: TaxCalculatorPageProps) {
  const [financialYear, setFinancialYear] = useState<FinancialYear>(defaultFinancialYear);
  const [annualSalary, setAnnualSalary] = useState('');
  const [otherIncome, setOtherIncome] = useState('');
  const [eligibleDeductions80C, setEligibleDeductions80C] = useState('');
  const [residentialStatus, setResidentialStatus] =
    useState<ResidentialStatus>('resident');
  const [taxpayerCategory, setTaxpayerCategory] =
    useState<TaxpayerCategory>('individual');
  const [regime, setRegime] = useState<TaxRegimeOption>('new');
  const [error, setError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [comparison, setComparison] = useState<TaxComparisonResult | null>(null);

  const handleCalculate = (e: FormEvent) => {
    e.preventDefault();
    const errSalary = validateNonNegativeCurrency(annualSalary);
    const errOther = validateNonNegativeCurrency(otherIncome);
    const errDed = validateNonNegativeCurrency(eligibleDeductions80C);
    if (errSalary || errOther || errDed) {
      setError(errSalary || errOther || errDed);
      return;
    }

    setError(null);
    setIsCalculating(true);

    window.setTimeout(() => {
      const incomeSnapshot = {
        ...createEmptyIncomeForm(financialYear),
        fullName: 'Quick Calculator Estimate',
        residentialStatus,
        taxpayerCategory,
        basicSalary: annualSalary,
        otherIncome,
      };
      const deductionSnapshot = {
        ...createEmptyDeductionForm(),
        other80C: eligibleDeductions80C,
      };

      const result = compareTaxRegimes(incomeSnapshot, deductionSnapshot);
      setComparison(result);
      onSaveCalculation(
        { income: incomeSnapshot, deductions: deductionSnapshot },
        result
      );
      setIsCalculating(false);
    }, 180);
  };

  const activeResult =
    comparison === null
      ? null
      : regime === 'old'
      ? comparison.oldRegime
      : comparison.newRegime;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="FY 2025–26 · Live Deterministic Tax Engine"
        title="Tax Calculator"
        subtitle="Estimate your income tax immediately using official FY 2025–26 slabs, standard deduction, Section 87A rebate, marginal relief, and 4% cess."
        action={
          <button
            type="button"
            onClick={onOpenDetailedEntry}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
          >
            <span>Use Detailed 6-Step Form</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCalculate}
          className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
        >
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              Quick Calculator Inputs
            </h2>
          </div>

          <div>
            <label
              htmlFor="calc-fy"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Financial Year
            </label>
            <select
              id="calc-fy"
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value as FinancialYear)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            >
              <option value="2025-26">2025–26 (AY 2026–27)</option>
              <option value="2024-25">2024–25 (AY 2025–26)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="calc-status"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Residential Status
              </label>
              <select
                id="calc-status"
                value={residentialStatus}
                onChange={(e) =>
                  setResidentialStatus(e.target.value as ResidentialStatus)
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342]"
              >
                <option value="resident">Resident</option>
                <option value="non-resident">Non-Resident</option>
                <option value="rnor">RNOR</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-category"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Age Category
              </label>
              <select
                id="calc-category"
                value={taxpayerCategory}
                onChange={(e) =>
                  setTaxpayerCategory(e.target.value as TaxpayerCategory)
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342]"
              >
                <option value="individual">Below 60</option>
                <option value="senior">Senior (60–79)</option>
                <option value="super-senior">Super Senior (80+)</option>
              </select>
            </div>
          </div>

          <TaxCurrencyInput
            id="calc-annual-salary"
            label="Annual Salary Income"
            value={annualSalary}
            hint="Standard deduction (₹50k Old / ₹75k New) applies automatically."
            onChange={setAnnualSalary}
          />

          <TaxCurrencyInput
            id="calc-other-income"
            label="Other Normal-Rate Income"
            value={otherIncome}
            onChange={setOtherIncome}
          />

          <TaxCurrencyInput
            id="calc-deductions"
            label="Eligible Section 80C Deductions (Old Regime)"
            value={eligibleDeductions80C}
            hint="Capped at ₹1,50,000; ignored under New Tax Regime."
            onChange={setEligibleDeductions80C}
          />

          <fieldset>
            <legend className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-2">
              Primary Regime View
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'old', label: 'Old Tax Regime' },
                  { id: 'new', label: 'New Tax Regime' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setRegime(option.id)}
                  aria-pressed={regime === option.id}
                  className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    regime === option.id
                      ? 'border-[#0F2342] bg-[#0F2342] text-white dark:border-[#3B69AD] dark:bg-[#1E3A66]'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isCalculating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:opacity-60 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-6 py-3 text-sm font-semibold text-white transition-colors"
          >
            {isCalculating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Calculator className="h-4 w-4" />
            )}
            <span>{isCalculating ? 'Calculating…' : 'Calculate Tax'}</span>
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-5">
          {!activeResult || !comparison ? (
            <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
              <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  Tax Breakdown Summary
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Enter income and click Calculate Tax
                </span>
              </div>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-1">
                {[
                  'Gross Total Income',
                  'Total Deductions',
                  'Taxable Income',
                  'Income Tax Before Rebate',
                  'Section 87A Rebate / Marginal Relief',
                  'Health & Education Cess (4%)',
                  'Total Tax Liability',
                ].map((label) => (
                  <div
                    key={label}
                    className="py-3.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <dt className="text-slate-600 dark:text-slate-400">{label}</dt>
                    <dd className="font-mono text-sm tabular-nums text-slate-400 dark:text-slate-500">
                      —
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : (
            <>
              <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Side-by-side comparison saved to history
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {comparison.comparisonMessage}
                  </p>
                </div>
                <div className="flex items-center gap-6 text-right">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Old</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatINR(comparison.oldRegime.totalTaxLiability)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">New</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#15803D] dark:text-emerald-400">
                      {formatINR(comparison.newRegime.totalTaxLiability)}
                    </p>
                  </div>
                </div>
              </div>

              <TaxBreakdown
                result={activeResult}
                isLowerTax={comparison.lowerTaxRegime === activeResult.regime}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
