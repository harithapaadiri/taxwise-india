import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
} from 'lucide-react';
import { DeductionForm } from '../components/DeductionForm';
import { IncomeForm } from '../components/IncomeForm';
import { OtherIncomeForm } from '../components/OtherIncomeForm';
import { PageHeader } from '../components/PageHeader';
import { SalaryForm } from '../components/SalaryForm';
import {
  calculateHRAExemption,
  calculateSection80C,
  calculateSection80D,
  createEmptyDeductionForm,
} from '../services/deductionService';
import {
  categoriseIncome,
  createEmptyIncomeForm,
} from '../services/incomeService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
} from '../types/tax';
import {
  formatINR,
  getAssessmentYearLabel,
  getFinancialYearLabel,
  getResidentialStatusLabel,
} from '../utils/formatters';
import {
  getTaxpayerCategoryLabel,
  validateDeductions,
  validateOtherIncome,
  validatePersonalInfo,
  validateSalaryIncome,
} from '../utils/taxValidation';

interface IncomeDetailsPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onSaveDraft: (income: IncomeDetailsForm, deductions: DeductionDetailsForm) => void;
  onCalculateTax: (income: IncomeDetailsForm, deductions: DeductionDetailsForm) => void;
  onReset: () => void;
}

const STEPS = [
  { number: 1, title: 'Personal Information' },
  { number: 2, title: 'Salary Income' },
  { number: 3, title: 'Other Income' },
  { number: 4, title: 'Deductions' },
  { number: 5, title: 'Review Details' },
  { number: 6, title: 'Calculate Tax' },
];

export function IncomeDetailsPage({
  income: initialIncome,
  deductions: initialDeductions,
  onSaveDraft,
  onCalculateTax,
  onReset,
}: IncomeDetailsPageProps) {
  const [step, setStep] = useState<number>(1);
  const [income, setIncome] = useState<IncomeDetailsForm>(initialIncome);
  const [deductions, setDeductions] = useState<DeductionDetailsForm>(initialDeductions);
  const [incomeErrors, setIncomeErrors] = useState<
    Partial<Record<keyof IncomeDetailsForm, string>>
  >({});
  const [deductionErrors, setDeductionErrors] = useState<
    Partial<Record<keyof DeductionDetailsForm, string>>
  >({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const updateIncome = <K extends keyof IncomeDetailsForm>(
    key: K,
    value: IncomeDetailsForm[K]
  ) => {
    setIncome((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
    if (incomeErrors[key]) {
      setIncomeErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const updateDeduction = <K extends keyof DeductionDetailsForm>(
    key: K,
    value: DeductionDetailsForm[K]
  ) => {
    setDeductions((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
    if (deductionErrors[key]) {
      setDeductionErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateCurrentStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      const errs = validatePersonalInfo(income);
      setIncomeErrors(errs);
      return Object.keys(errs).length === 0;
    }
    if (targetStep === 2) {
      const errs = validateSalaryIncome(income);
      setIncomeErrors(errs);
      return Object.keys(errs).length === 0;
    }
    if (targetStep === 3) {
      const errs = validateOtherIncome(income);
      setIncomeErrors(errs);
      return Object.keys(errs).length === 0;
    }
    if (targetStep === 4) {
      const errs = validateDeductions(deductions, income);
      setDeductionErrors(errs);
      return Object.keys(errs).length === 0;
    }
    return true;
  };

  const validateAll = (): boolean => {
    const pErr = validatePersonalInfo(income);
    const sErr = validateSalaryIncome(income);
    const oErr = validateOtherIncome(income);
    const dErr = validateDeductions(deductions, income);
    const mergedIncome = { ...pErr, ...sErr, ...oErr };
    setIncomeErrors(mergedIncome);
    setDeductionErrors(dErr);

    if (Object.keys(pErr).length > 0) {
      setStep(1);
      return false;
    }
    if (Object.keys(sErr).length > 0) {
      setStep(2);
      return false;
    }
    if (Object.keys(oErr).length > 0) {
      setStep(3);
      return false;
    }
    if (Object.keys(dErr).length > 0) {
      setStep(4);
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep(step)) return;
    onSaveDraft(income, deductions);
    setStep((prev) => Math.min(6, prev + 1));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSaveDraftClick = () => {
    onSaveDraft(income, deductions);
    setFeedback('Progress saved locally in your browser.');
  };

  const handleRunCalculation = () => {
    if (!validateAll()) return;
    setIsCalculating(true);
    window.setTimeout(() => {
      onCalculateTax(income, deductions);
      setIsCalculating(false);
    }, 220);
  };

  const handleResetAll = () => {
    onReset();
    setIncome(createEmptyIncomeForm(income.financialYear));
    setDeductions(createEmptyDeductionForm());
    setIncomeErrors({});
    setDeductionErrors({});
    setFeedback('All form entries have been cleared.');
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const progressPercent = Math.round((step / STEPS.length) * 100);
  const incomeCat = categoriseIncome(income);
  const sec80C = calculateSection80C(deductions);
  const taxpayerIsSenior =
    income.residentialStatus === 'resident' &&
    income.taxpayerCategory !== 'individual';
  const sec80D = calculateSection80D(deductions, taxpayerIsSenior);
  const hra = calculateHRAExemption(deductions, income);

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`FY ${getFinancialYearLabel(income.financialYear)} · AY ${getAssessmentYearLabel(income.financialYear)}`}
        title="Income & Deductions Entry"
        subtitle="Complete the six guided steps below to calculate your FY 2025–26 income tax under both the Old and New Tax Regimes."
      />

      {/* Stepper & Progress Bar */}
      <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
          <span>
            Step {step} of {STEPS.length}:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {STEPS[step - 1].title}
            </strong>
          </span>
          <span className="tabular-nums">{progressPercent}% complete</span>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#15803D] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {STEPS.map((item) => {
            const active = item.number === step;
            const completed = item.number < step;
            return (
              <button
                key={item.number}
                type="button"
                onClick={() => {
                  if (item.number <= step || validateCurrentStep(step)) {
                    setStep(item.number);
                  }
                }}
                className={`rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors border ${
                  active
                    ? 'bg-[#0F2342] text-white border-[#0F2342] dark:bg-[#1E3A66] dark:border-[#3B69AD]'
                    : completed
                    ? 'bg-[#EFF8F2] text-[#146338] border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800'
                }`}
              >
                <span className="block tabular-nums opacity-75">
                  Step {item.number}
                </span>
                <span className="block truncate">{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-[#EFF8F2] dark:border-emerald-900 dark:bg-emerald-950/40 px-4 py-3 text-sm text-[#146338] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Step Content */}
      {step === 1 && (
        <IncomeForm
          income={income}
          errors={incomeErrors}
          onChange={updateIncome}
        />
      )}

      {step === 2 && (
        <SalaryForm
          income={income}
          errors={incomeErrors}
          onChange={updateIncome}
        />
      )}

      {step === 3 && (
        <OtherIncomeForm
          income={income}
          errors={incomeErrors}
          onChange={updateIncome}
        />
      )}

      {step === 4 && (
        <DeductionForm
          income={income}
          deductions={deductions}
          errors={deductionErrors}
          onChange={updateDeduction}
        />
      )}

      {step === 5 && (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              Step 5: Review Details
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Confirm your declared information before running the FY 2025–26 calculation engine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                Taxpayer Profile
              </h3>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Name</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {income.fullName || 'Not provided'}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Age / Category</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 text-right tabular-nums">
                    {income.age || '—'} · {getTaxpayerCategoryLabel(income.taxpayerCategory)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Residential Status</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {getResidentialStatusLabel(income.residentialStatus)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Financial Year</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {getFinancialYearLabel(income.financialYear)} (AY{' '}
                    {getAssessmentYearLabel(income.financialYear)})
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                Income & Old-Regime Deductions Preview
              </h3>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Gross Salary</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(incomeCat.grossSalary)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Other Normal Income</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(incomeCat.normalOtherIncome)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Capital Gains (Special-Rate)</dt>
                  <dd className="font-mono font-medium tabular-nums text-amber-700 dark:text-amber-400">
                    {formatINR(incomeCat.specialRateIncome)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">HRA Exemption (Old Regime)</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#15803D] dark:text-emerald-400">
                    {formatINR(hra.exemption)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Section 80C (Capped)</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#15803D] dark:text-emerald-400">
                    {formatINR(sec80C.eligible)}
                  </dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Section 80D (Eligible)</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#15803D] dark:text-emerald-400">
                    {formatINR(sec80D.total)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      )}

      {step === 6 && (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-xl bg-[#0F2342] text-white dark:bg-[#1E3A66] flex items-center justify-center">
            <Calculator className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Ready to Calculate Your Tax
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            This will run the deterministic FY 2025–26 calculation engine for both the Old Tax Regime and New Tax Regime, apply statutory caps, Section 87A rebate, surcharge marginal relief, and 4% Health & Education Cess, and save the snapshot to your calculation history.
          </p>
          <div className="pt-2">
            <button
              type="button"
              disabled={isCalculating}
              onClick={handleRunCalculation}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 px-7 py-3 text-sm font-semibold text-white transition-colors"
            >
              {isCalculating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="h-4 w-4" />
              )}
              <span>{isCalculating ? 'Calculating…' : 'Calculate & Compare Both Regimes'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Navigation Footer */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraftClick}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Save className="h-4 w-4" />
            <span>Save Draft</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                setStep((prev) => Math.max(1, prev - 1));
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>
          )}
          {step < 6 && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <span>Next Step</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
