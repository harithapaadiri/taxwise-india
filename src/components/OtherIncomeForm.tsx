import { AlertTriangle } from 'lucide-react';
import { categoriseIncome, toIntegerRupees } from '../services/incomeService';
import { IncomeDetailsForm } from '../types/tax';
import { formatINR } from '../utils/formatters';
import { TaxCurrencyInput } from './TaxCurrencyInput';

interface OtherIncomeFormProps {
  income: IncomeDetailsForm;
  errors: Partial<Record<keyof IncomeDetailsForm, string>>;
  onChange: <K extends keyof IncomeDetailsForm>(
    key: K,
    value: IncomeDetailsForm[K]
  ) => void;
}

export function OtherIncomeForm({
  income,
  errors,
  onChange,
}: OtherIncomeFormProps) {
  const cat = categoriseIncome(income);
  const capitalGainsValue = toIntegerRupees(income.capitalGains);

  return (
    <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          Step 3: Other Income Sources
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Normal-rate income is taxed at applicable slab rates. Special-rate income such as Capital Gains is segregated automatically.
        </p>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
          Normal Slab-Rate Income
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TaxCurrencyInput
            id="interest-income"
            label="Interest Income (Other / General)"
            value={income.interestIncome}
            error={errors.interestIncome}
            onChange={(val) => onChange('interestIncome', val)}
          />
          <TaxCurrencyInput
            id="savings-interest"
            label="Savings Account Interest"
            value={income.savingsAccountInterest}
            error={errors.savingsAccountInterest}
            hint="Eligible for Section 80TTA check under Old Tax Regime."
            onChange={(val) => onChange('savingsAccountInterest', val)}
          />
          <TaxCurrencyInput
            id="fd-interest"
            label="Fixed Deposit Interest"
            value={income.fixedDepositInterest}
            error={errors.fixedDepositInterest}
            onChange={(val) => onChange('fixedDepositInterest', val)}
          />
          <TaxCurrencyInput
            id="rd-interest"
            label="Recurring Deposit Interest"
            value={income.recurringDepositInterest}
            error={errors.recurringDepositInterest}
            onChange={(val) => onChange('recurringDepositInterest', val)}
          />
          <TaxCurrencyInput
            id="rental-income"
            label="Rental Income (Net Annual Value)"
            value={income.rentalIncome}
            error={errors.rentalIncome}
            hint="Before Section 24(b) home loan interest deduction."
            onChange={(val) => onChange('rentalIncome', val)}
          />
          <TaxCurrencyInput
            id="business-income"
            label="Business Income"
            value={income.businessIncome}
            error={errors.businessIncome}
            onChange={(val) => onChange('businessIncome', val)}
          />
          <TaxCurrencyInput
            id="professional-income"
            label="Professional Income"
            value={income.professionalIncome}
            error={errors.professionalIncome}
            onChange={(val) => onChange('professionalIncome', val)}
          />
          <TaxCurrencyInput
            id="dividend-income"
            label="Dividend Income"
            value={income.dividendIncome}
            error={errors.dividendIncome}
            onChange={(val) => onChange('dividendIncome', val)}
          />
          <TaxCurrencyInput
            id="other-income"
            label="Other Income"
            value={income.otherIncome}
            error={errors.otherIncome}
            onChange={(val) => onChange('otherIncome', val)}
          />
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-3">
          Special-Rate Income (Segregated from Normal Slabs)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TaxCurrencyInput
            id="capital-gains"
            label="Capital Gains"
            value={income.capitalGains}
            error={errors.capitalGains}
            hint="Excluded from normal slab tax calculation."
            onChange={(val) => onChange('capitalGains', val)}
          />
        </div>

        {capitalGainsValue > 0 && (
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <p>
              Capital Gains ({formatINR(capitalGainsValue)}) may be subject to special tax rates (such as STCG/LTCG under Sections 111A, 112, or 112A). Advanced capital gains computation is not yet supported, so this amount is kept separate and excluded from slab rates and Section 87A rebate.
            </p>
          </div>
        )}
      </div>

      <div className="pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600 dark:text-slate-400">Normal-Rate Other Income</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatINR(cat.normalOtherIncome)}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600 dark:text-slate-400">Special-Rate Income (Excluded)</span>
          <span className="font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
            {formatINR(cat.specialRateIncome)}
          </span>
        </div>
      </div>
    </section>
  );
}
