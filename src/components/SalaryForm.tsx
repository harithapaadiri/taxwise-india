import { Info } from 'lucide-react';
import { calculateTotalSalary } from '../services/incomeService';
import { IncomeDetailsForm } from '../types/tax';
import { formatINR } from '../utils/formatters';
import { TaxCurrencyInput } from './TaxCurrencyInput';

interface SalaryFormProps {
  income: IncomeDetailsForm;
  errors: Partial<Record<keyof IncomeDetailsForm, string>>;
  onChange: <K extends keyof IncomeDetailsForm>(
    key: K,
    value: IncomeDetailsForm[K]
  ) => void;
}

export function SalaryForm({ income, errors, onChange }: SalaryFormProps) {
  const totalSalary = calculateTotalSalary(income);

  return (
    <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
      <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          Step 2: Salary Income
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Enter annual salary components before standard deduction and exemptions. Leave unused fields empty or enter 0.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <TaxCurrencyInput
          id="basic-salary"
          label="Annual Basic Salary"
          value={income.basicSalary}
          error={errors.basicSalary}
          onChange={(val) => onChange('basicSalary', val)}
        />
        <TaxCurrencyInput
          id="dearness-allowance"
          label="Dearness Allowance (DA)"
          value={income.dearnessAllowance}
          error={errors.dearnessAllowance}
          onChange={(val) => onChange('dearnessAllowance', val)}
        />
        <TaxCurrencyInput
          id="hra"
          label="House Rent Allowance (HRA)"
          value={income.hra}
          error={errors.hra}
          hint="Full HRA is included in gross salary; exemption is computed in Step 4."
          onChange={(val) => onChange('hra', val)}
        />
        <TaxCurrencyInput
          id="special-allowance"
          label="Special Allowance"
          value={income.specialAllowance}
          error={errors.specialAllowance}
          onChange={(val) => onChange('specialAllowance', val)}
        />
        <TaxCurrencyInput
          id="other-salary-components"
          label="Other Taxable Salary Components"
          value={income.otherSalaryComponents}
          error={errors.otherSalaryComponents}
          onChange={(val) => onChange('otherSalaryComponents', val)}
        />
        <TaxCurrencyInput
          id="annual-bonus"
          label="Annual Bonus"
          value={income.annualBonus}
          error={errors.annualBonus}
          onChange={(val) => onChange('annualBonus', val)}
        />
        <TaxCurrencyInput
          id="other-salary-income"
          label="Other Salary Income"
          value={income.otherSalaryIncome}
          error={errors.otherSalaryIncome}
          onChange={(val) => onChange('otherSalaryIncome', val)}
        />
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-lg bg-[#F2F5FA] dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#0F2342] dark:text-slate-300" />
        <p>
          HRA is not automatically exempt. Under the Old Tax Regime, exemption is calculated under Section 10(13A) based on actual rent paid, Basic + eligible DA, and metro/non-metro status in Step 4.
        </p>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Total Gross Salary Income
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sum of entered salary components before standard deduction and HRA exemption.
          </p>
        </div>
        <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
          {formatINR(totalSalary)}
        </p>
      </div>
    </section>
  );
}
