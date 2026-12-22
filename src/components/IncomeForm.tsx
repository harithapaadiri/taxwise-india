import {
  FinancialYear,
  IncomeDetailsForm,
  ResidentialStatus,
  TaxpayerCategory,
} from '../types/tax';
import { getAssessmentYearLabel } from '../utils/formatters';
import {
  calculateAgeForFinancialYear,
  getTaxpayerCategoryFromAge,
  getTaxpayerCategoryLabel,
} from '../utils/taxValidation';

interface IncomeFormProps {
  income: IncomeDetailsForm;
  errors: Partial<Record<keyof IncomeDetailsForm, string>>;
  onChange: <K extends keyof IncomeDetailsForm>(
    key: K,
    value: IncomeDetailsForm[K]
  ) => void;
}

export function IncomeForm({ income, errors, onChange }: IncomeFormProps) {
  const handleDobChange = (dob: string) => {
    onChange('dateOfBirth', dob);
    const age = calculateAgeForFinancialYear(dob, income.financialYear);
    if (age !== null) {
      onChange('age', String(age));
      onChange('taxpayerCategory', getTaxpayerCategoryFromAge(age));
    }
  };

  const handleFinancialYearChange = (fy: FinancialYear) => {
    onChange('financialYear', fy);
    if (income.dateOfBirth) {
      const age = calculateAgeForFinancialYear(income.dateOfBirth, fy);
      if (age !== null) {
        onChange('age', String(age));
        onChange('taxpayerCategory', getTaxpayerCategoryFromAge(age));
      }
    }
  };

  const handleAgeChange = (rawAge: string) => {
    onChange('age', rawAge);
    const num = Number(rawAge);
    if (Number.isInteger(num) && num >= 18 && num <= 110) {
      onChange('taxpayerCategory', getTaxpayerCategoryFromAge(num));
    }
  };

  return (
    <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
      <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          Step 1: Personal Information
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Taxpayer category is automatically determined from your Date of Birth for the selected Financial Year.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label
            htmlFor="full-name"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Full Name <span className="text-red-600">*</span>
          </label>
          <input
            id="full-name"
            type="text"
            value={income.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            placeholder="Enter full name"
            aria-invalid={Boolean(errors.fullName)}
            className={`w-full rounded-lg border bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
              errors.fullName
                ? 'border-red-500 focus:ring-red-200 dark:focus:ring-red-900'
                : 'border-slate-300 dark:border-slate-700 focus:border-[#0F2342] focus:ring-[#0F2342]/15'
            }`}
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="dob"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Date of Birth
          </label>
          <input
            id="dob"
            type="date"
            value={income.dateOfBirth}
            onChange={(e) => handleDobChange(e.target.value)}
            aria-invalid={Boolean(errors.dateOfBirth)}
            className={`w-full rounded-lg border bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 transition-colors ${
              errors.dateOfBirth
                ? 'border-red-500 focus:ring-red-200 dark:focus:ring-red-900'
                : 'border-slate-300 dark:border-slate-700 focus:border-[#0F2342] focus:ring-[#0F2342]/15'
            }`}
          />
          {errors.dateOfBirth ? (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {errors.dateOfBirth}
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Used to auto-compute age category as of 31 March {income.financialYear === '2025-26' ? '2026' : '2025'}.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="age"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Age (Years) <span className="text-red-600">*</span>
          </label>
          <input
            id="age"
            type="number"
            min={18}
            max={110}
            value={income.age}
            onChange={(e) => handleAgeChange(e.target.value)}
            placeholder="e.g. 30"
            aria-invalid={Boolean(errors.age)}
            className={`w-full rounded-lg border bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
              errors.age
                ? 'border-red-500 focus:ring-red-200 dark:focus:ring-red-900'
                : 'border-slate-300 dark:border-slate-700 focus:border-[#0F2342] focus:ring-[#0F2342]/15'
            }`}
          />
          {errors.age && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {errors.age}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="residential-status"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Residential Status
          </label>
          <select
            id="residential-status"
            value={income.residentialStatus}
            onChange={(e) =>
              onChange('residentialStatus', e.target.value as ResidentialStatus)
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
          >
            <option value="resident">Resident</option>
            <option value="non-resident">Non-Resident</option>
            <option value="rnor">Resident but Not Ordinarily Resident</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="taxpayer-category"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Taxpayer Category
          </label>
          <select
            id="taxpayer-category"
            value={income.taxpayerCategory}
            onChange={(e) =>
              onChange('taxpayerCategory', e.target.value as TaxpayerCategory)
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
          >
            <option value="individual">Individual (Below 60 years)</option>
            <option value="senior">Senior Citizen (60–79 years)</option>
            <option value="super-senior">Super Senior Citizen (80 years and above)</option>
          </select>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Selected: {getTaxpayerCategoryLabel(income.taxpayerCategory)}
          </p>
        </div>

        <div>
          <label
            htmlFor="income-fy"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Financial Year
          </label>
          <select
            id="income-fy"
            value={income.financialYear}
            onChange={(e) =>
              handleFinancialYearChange(e.target.value as FinancialYear)
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
          >
            <option value="2025-26">2025–26</option>
            <option value="2024-25">2024–25</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="income-ay"
            className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Assessment Year
          </label>
          <input
            id="income-ay"
            type="text"
            readOnly
            value={getAssessmentYearLabel(income.financialYear)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-sm tabular-nums text-slate-700 dark:text-slate-300 cursor-not-allowed"
          />
        </div>
      </div>

      {income.residentialStatus !== 'resident' && (
        <p className="mt-5 rounded-lg bg-[#F2F5FA] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
          Note: Non-Residents and RNOR taxpayers are not eligible for Section 87A rebate or senior/super-senior higher basic exemption limits under the Old Tax Regime.
        </p>
      )}
    </section>
  );
}
