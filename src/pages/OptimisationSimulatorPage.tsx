import { useMemo, useState } from 'react';
import { ArrowRight, Info, RotateCcw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { TaxCharts } from '../components/TaxCharts';
import { TaxCurrencyInput } from '../components/TaxCurrencyInput';
import { hasAnyIncomeEntered } from '../services/incomeService';
import {
  analyseTaxOptimisation,
  runOptimisationSimulation,
  SimulationOutcome,
} from '../services/taxOptimisationService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
} from '../types/tax';
import { formatINR } from '../utils/formatters';
import {
  createEmptySimulation,
  SimulationAdjustments,
  validateSimulationAdjustments,
} from '../utils/optimisationValidator';

interface OptimisationSimulatorPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onNavigate: (section: NavSection) => void;
  onSaveSimulationOutcome: (outcome: SimulationOutcome | undefined) => void;
}

export function OptimisationSimulatorPage({
  income,
  deductions,
  onNavigate,
  onSaveSimulationOutcome,
}: OptimisationSimulatorPageProps) {
  const [simulation, setSimulation] = useState<SimulationAdjustments>(
    createEmptySimulation()
  );

  const errors = useMemo(
    () => validateSimulationAdjustments(simulation),
    [simulation]
  );

  const hasErrors = Object.keys(errors).length > 0;

  const outcome = useMemo(() => {
    if (!hasAnyIncomeEntered(income) || hasErrors) return null;
    const res = runOptimisationSimulation(income, deductions, simulation);
    return res;
  }, [income, deductions, simulation, hasErrors]);

  const optBase = useMemo(() => {
    if (!hasAnyIncomeEntered(income)) return null;
    return analyseTaxOptimisation(income, deductions);
  }, [income, deductions]);

  const updateField = (key: keyof SimulationAdjustments, value: string) => {
    setSimulation((prev) => {
      const next = { ...prev, [key]: value };
      const errs = validateSimulationAdjustments(next);
      if (Object.keys(errs).length === 0 && hasAnyIncomeEntered(income)) {
        const res = runOptimisationSimulation(income, deductions, next);
        onSaveSimulationOutcome(res.additionalAmountEntered > 0 ? res : undefined);
      }
      return next;
    });
  };

  const handleReset = () => {
    setSimulation(createEmptySimulation());
    onSaveSimulationOutcome(undefined);
  };

  if (!hasAnyIncomeEntered(income)) {
    return (
      <div className="space-y-6">
        <PageHeader
          meta="FY 2025–26 · Hypothetical What-If Analysis"
          title="Optimisation Simulator"
          subtitle="Test additional deductions safely without overwriting your saved financial records."
        />
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Enter your baseline income first
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Add your salary or other income in Step 2/3 so the simulator can model changes against your real tax liability.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.IncomeDetails)}
            className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <span>Enter Income Details</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="FY 2025–26 · Hypothetical Simulation (Does Not Alter Saved Data)"
        title="Optimisation Simulator"
        subtitle="Adjust hypothetical additional deductions to see both the extra amount spent/invested and the recalculated tax difference."
        action={
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset Simulation</span>
          </button>
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-[#F2F5FA] dark:border-slate-700 dark:bg-slate-800/50 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#0F2342] dark:text-slate-300" />
        <p>
          Simulation values are strictly hypothetical and never overwrite your saved Income & Deductions entries.
          {outcome ? ` ${outcome.netCashOutflowVsTaxSavedNote}` : ''}
        </p>
      </div>

      {/* Inputs */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-4">
          Additional Hypothetical Deductions (Old Tax Regime Rules Applied)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <TaxCurrencyInput
            id="sim-80c"
            label="Additional Eligible 80C Investment"
            value={simulation.additional80C}
            error={errors.additional80C}
            onChange={(val) => updateField('additional80C', val)}
          />
          <TaxCurrencyInput
            id="sim-80d"
            label="Additional Eligible 80D Premium"
            value={simulation.additional80D}
            error={errors.additional80D}
            onChange={(val) => updateField('additional80D', val)}
          />
          <TaxCurrencyInput
            id="sim-80e"
            label="Additional Education Loan Interest (80E)"
            value={simulation.additional80E}
            error={errors.additional80E}
            onChange={(val) => updateField('additional80E', val)}
          />
          <TaxCurrencyInput
            id="sim-80g"
            label="Additional Eligible Donations (80G)"
            value={simulation.additional80G}
            error={errors.additional80G}
            onChange={(val) => updateField('additional80G', val)}
          />
          <TaxCurrencyInput
            id="sim-24b"
            label="Additional Home Loan Interest (24b)"
            value={simulation.additional24b}
            error={errors.additional24b}
            onChange={(val) => updateField('additional24b', val)}
          />
          <TaxCurrencyInput
            id="sim-80tta"
            label="Additional Savings Interest (80TTA)"
            value={simulation.additional80TTA}
            error={errors.additional80TTA}
            onChange={(val) => updateField('additional80TTA', val)}
          />
        </div>
      </section>

      {/* Current vs Optimised Cards */}
      {outcome && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Baseline (Saved Records)
              </p>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                Current Financial Situation
              </h3>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800 mt-4 text-sm">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-slate-400">Gross Income</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.currentResult.incomeSummary.grossTotalBeforeExemptions)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-slate-400">Old Regime Deductions</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.currentResult.oldRegime.deductions.totalDeductions)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-slate-400">Current Old Regime Tax</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.currentResult.oldRegime.totalTaxLiability)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-slate-400">Current New Regime Tax</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.currentResult.newRegime.totalTaxLiability)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-600 dark:text-slate-400">Lower-Tax Regime</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100 capitalize">
                    {outcome.currentResult.lowerTaxRegime === 'equal'
                      ? 'Equal'
                      : outcome.currentResult.lowerTaxRegime === 'incomparable'
                      ? 'Review required'
                      : `${outcome.currentResult.lowerTaxRegime} Regime`}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl bg-[#EFF8F2] dark:bg-emerald-950/25 border border-emerald-300 dark:border-emerald-800 p-6">
              <p className="text-xs font-medium text-[#15803D] dark:text-emerald-400">
                Hypothetical Simulation
              </p>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                Optimised Financial Situation
              </h3>
              <dl className="divide-y divide-emerald-200/70 dark:divide-emerald-900/60 mt-4 text-sm">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-700 dark:text-slate-300">Additional Outlay Entered</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.additionalAmountEntered)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-700 dark:text-slate-300">Adjusted Old Deductions</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.optimisedResult.oldRegime.deductions.totalDeductions)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-700 dark:text-slate-300">Updated Old Regime Tax</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.optimisedResult.oldRegime.totalTaxLiability)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-700 dark:text-slate-300">Updated New Regime Tax</dt>
                  <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(outcome.optimisedResult.newRegime.totalTaxLiability)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-slate-700 dark:text-slate-300">Tax Saved (Best Regime)</dt>
                  <dd className="font-mono font-bold tabular-nums text-[#15803D] dark:text-emerald-400">
                    {formatINR(outcome.bestRegimeTaxSaved)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {optBase && (
            <TaxCharts
              comparison={outcome.currentResult}
              deductionDistribution={optBase.deductionDistribution}
              simulatedComparison={outcome.optimisedResult}
            />
          )}
        </>
      )}
    </div>
  );
}
