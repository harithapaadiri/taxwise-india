import { Info } from 'lucide-react';
import {
  calculateHRAExemption,
  calculateSection80C,
  calculateSection80D,
} from '../services/deductionService';
import {
  CityType,
  DeductionDetailsForm,
  DonationCategory,
  IncomeDetailsForm,
  PropertyType,
} from '../types/tax';
import { formatINR } from '../utils/formatters';
import { getDeductionLimitNotices } from '../utils/taxValidation';
import { TaxCurrencyInput } from './TaxCurrencyInput';

interface DeductionFormProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  errors: Partial<Record<keyof DeductionDetailsForm, string>>;
  onChange: <K extends keyof DeductionDetailsForm>(
    key: K,
    value: DeductionDetailsForm[K]
  ) => void;
}

export function DeductionForm({
  income,
  deductions,
  errors,
  onChange,
}: DeductionFormProps) {
  const sec80C = calculateSection80C(deductions);
  const taxpayerIsSenior =
    income.residentialStatus === 'resident' &&
    income.taxpayerCategory !== 'individual';
  const sec80D = calculateSection80D(deductions, taxpayerIsSenior);
  const hraPreview = calculateHRAExemption(deductions, income);
  const limitNotices = getDeductionLimitNotices(deductions);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-lg bg-[#F2F5FA] dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#0F2342] dark:text-slate-300" />
        <p>
          Deductions entered below are evaluated strictly under each regime’s statutory rules. HRA exemption and Chapter VI-A deductions (80C, 80D, 80E, 80G, 80TTA) apply to the Old Tax Regime only and are not deducted under the New Tax Regime.
        </p>
      </div>

      {limitNotices.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-3 space-y-1">
          {limitNotices.map((notice) => (
            <p key={notice} className="text-xs text-amber-900 dark:text-amber-300">
              {notice}
            </p>
          ))}
        </div>
      )}

      {/* Section 80C */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              Section 80C — Specified Investments
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Old Tax Regime only · Combined statutory limit of ₹1,50,000.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-[#15803D] dark:text-emerald-400 tabular-nums">
            Eligible: {formatINR(sec80C.eligible)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TaxCurrencyInput
            id="ded-epf"
            label="Employee Provident Fund (EPF)"
            value={deductions.epf}
            error={errors.epf}
            onChange={(val) => onChange('epf', val)}
          />
          <TaxCurrencyInput
            id="ded-ppf"
            label="Public Provident Fund (PPF)"
            value={deductions.ppf}
            error={errors.ppf}
            onChange={(val) => onChange('ppf', val)}
          />
          <TaxCurrencyInput
            id="ded-lic"
            label="Life Insurance Premium"
            value={deductions.lifeInsurance}
            error={errors.lifeInsurance}
            onChange={(val) => onChange('lifeInsurance', val)}
          />
          <TaxCurrencyInput
            id="ded-elss"
            label="Eligible ELSS Investments"
            value={deductions.elss}
            error={errors.elss}
            onChange={(val) => onChange('elss', val)}
          />
          <TaxCurrencyInput
            id="ded-tuition"
            label="Eligible Tuition Fees"
            value={deductions.tuitionFees}
            error={errors.tuitionFees}
            onChange={(val) => onChange('tuitionFees', val)}
          />
          <TaxCurrencyInput
            id="ded-principal"
            label="Housing Loan Principal Repayment"
            value={deductions.housingLoanPrincipal}
            error={errors.housingLoanPrincipal}
            onChange={(val) => onChange('housingLoanPrincipal', val)}
          />
          <TaxCurrencyInput
            id="ded-other-80c"
            label="Other Eligible 80C Investments"
            value={deductions.other80C}
            error={errors.other80C}
            onChange={(val) => onChange('other80C', val)}
          />
        </div>
      </section>

      {/* Section 80D */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              Section 80D — Health Insurance & Check-up
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Old Tax Regime only · ₹25,000 non-senior / ₹50,000 senior citizen caps; preventive check-up sub-limit ₹5,000.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-[#15803D] dark:text-emerald-400 tabular-nums">
            Eligible: {formatINR(sec80D.total)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TaxCurrencyInput
            id="ded-80d-self"
            label="Self & Family Health Insurance Premium"
            value={deductions.selfFamilyHealthInsurance}
            error={errors.selfFamilyHealthInsurance}
            onChange={(val) => onChange('selfFamilyHealthInsurance', val)}
          />
          <TaxCurrencyInput
            id="ded-80d-parents"
            label="Parents’ Health Insurance Premium"
            value={deductions.parentsHealthInsurance}
            error={errors.parentsHealthInsurance}
            onChange={(val) => onChange('parentsHealthInsurance', val)}
          />
          <TaxCurrencyInput
            id="ded-80d-preventive"
            label="Preventive Health Check-up"
            value={deductions.preventiveHealthCheckup}
            error={errors.preventiveHealthCheckup}
            hint="Max ₹5,000 within the combined Section 80D caps."
            onChange={(val) => onChange('preventiveHealthCheckup', val)}
          />
          <div className="flex flex-col justify-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={deductions.selfIsSenior || taxpayerIsSenior}
                disabled={taxpayerIsSenior}
                onChange={(e) => onChange('selfIsSenior', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
              />
              <span>Self / spouse insured is 60 years or older</span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={deductions.parentsAreSenior}
                onChange={(e) => onChange('parentsAreSenior', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342]"
              />
              <span>Parents insured are 60 years or older</span>
            </label>
          </div>
        </div>
      </section>

      {/* Sections 80E, 80G, 80TTA */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Sections 80E, 80G & 80TTA
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Applicable under the Old Tax Regime subject to statutory conditions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3">
            <TaxCurrencyInput
              id="ded-80e"
              label="Section 80E — Education Loan Interest"
              value={deductions.educationLoanInterest}
              error={errors.educationLoanInterest}
              hint="No fixed monetary cap within eligible 8-year repayment period."
              onChange={(val) => onChange('educationLoanInterest', val)}
            />
            <label className="inline-flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={deductions.educationLoanWithinEligiblePeriod}
                onChange={(e) =>
                  onChange('educationLoanWithinEligiblePeriod', e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-[#0F2342]"
              />
              <span>Within eligible 8-assessment-year deduction period</span>
            </label>
          </div>

          <TaxCurrencyInput
            id="ded-80tta"
            label="Section 80TTA — Savings Account Interest"
            value={deductions.savingsInterest80TTA}
            error={errors.savingsInterest80TTA}
            hint={
              taxpayerIsSenior
                ? 'Senior citizens (60+) claim Section 80TTB rather than 80TTA.'
                : 'Maximum eligible deduction of ₹10,000.'
            }
            onChange={(val) => onChange('savingsInterest80TTA', val)}
          />

          <TaxCurrencyInput
            id="ded-80g-amount"
            label="Section 80G — Eligible Donations"
            value={deductions.donationAmount}
            error={errors.donationAmount}
            onChange={(val) => onChange('donationAmount', val)}
          />

          <div>
            <label
              htmlFor="ded-80g-cat"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Section 80G Deduction Category
            </label>
            <select
              id="ded-80g-cat"
              value={deductions.donationCategory}
              onChange={(e) =>
                onChange('donationCategory', e.target.value as DonationCategory)
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            >
              <option value="100-no-limit">100% deduction without qualifying limit</option>
              <option value="50-no-limit">50% deduction without qualifying limit</option>
              <option value="100-with-limit">100% deduction subject to 10% Adjusted GTI</option>
              <option value="50-with-limit">50% deduction subject to 10% Adjusted GTI</option>
              <option value="ineligible">Ineligible / Cash over ₹2,000 (₹0)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Section 24(b) Home Loan Interest */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Section 24(b) — Home Loan Interest
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Self-occupied cap of ₹2,00,000 under Old Regime (not allowed under New Regime). Let-out interest offsets rent first.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="ded-property-type"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Property Type
            </label>
            <select
              id="ded-property-type"
              value={deductions.propertyType}
              onChange={(e) =>
                onChange('propertyType', e.target.value as PropertyType)
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            >
              <option value="self-occupied">Self-Occupied Property</option>
              <option value="let-out">Let-Out Property</option>
            </select>
          </div>

          <TaxCurrencyInput
            id="ded-24b-interest"
            label="Eligible Home Loan Interest Amount"
            value={deductions.homeLoanInterest}
            error={errors.homeLoanInterest}
            onChange={(val) => onChange('homeLoanInterest', val)}
          />

          <div className="md:col-span-2">
            <label
              htmlFor="ded-property-note"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Relevant Property Information (Optional)
            </label>
            <input
              id="ded-property-note"
              type="text"
              value={deductions.propertyAddressNote}
              onChange={(e) => onChange('propertyAddressNote', e.target.value)}
              placeholder="e.g. Completion year or lender reference note"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            />
          </div>
        </div>
      </section>

      {/* HRA Exemption */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              HRA Exemption — Section 10(13A)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Old Tax Regime only · Calculated as the minimum of statutory limbs over the rented period.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-[#15803D] dark:text-emerald-400 tabular-nums">
            Computed: {formatINR(hraPreview.exemption)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TaxCurrencyInput
            id="hra-received"
            label="Annual HRA Received"
            value={deductions.hraReceivedAnnual}
            error={errors.hraReceivedAnnual}
            hint="Defaults to HRA from Step 2 if left blank."
            onChange={(val) => onChange('hraReceivedAnnual', val)}
          />
          <TaxCurrencyInput
            id="hra-basic"
            label="Annual Basic Salary (for HRA)"
            value={deductions.hraBasicSalaryAnnual}
            error={errors.hraBasicSalaryAnnual}
            hint="Defaults to Basic Salary from Step 2 if left blank."
            onChange={(val) => onChange('hraBasicSalaryAnnual', val)}
          />
          <TaxCurrencyInput
            id="hra-da"
            label="Eligible Dearness Allowance (DA)"
            value={deductions.hraEligibleDAAnnual}
            error={errors.hraEligibleDAAnnual}
            hint="DA forming part of retirement benefits."
            onChange={(val) => onChange('hraEligibleDAAnnual', val)}
          />
          <TaxCurrencyInput
            id="hra-rent"
            label="Actual Rent Paid (for Rented Period)"
            value={deductions.actualRentPaid}
            error={errors.actualRentPaid}
            onChange={(val) => onChange('actualRentPaid', val)}
          />
          <div>
            <label
              htmlFor="hra-city"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              City Classification
            </label>
            <select
              id="hra-city"
              value={deductions.cityType}
              onChange={(e) => onChange('cityType', e.target.value as CityType)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            >
              <option value="metro">Metro City (Mumbai, Delhi, Kolkata, Chennai — 50%)</option>
              <option value="non-metro">Non-Metro City (40%)</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="hra-months"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Period of Rent Payment (Months)
            </label>
            <input
              id="hra-months"
              type="number"
              min={0}
              max={12}
              value={deductions.rentMonths}
              onChange={(e) => onChange('rentMonths', e.target.value)}
              aria-invalid={Boolean(errors.rentMonths)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            />
            {errors.rentMonths && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.rentMonths}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
