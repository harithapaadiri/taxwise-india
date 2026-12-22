import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  TaxComparisonResult,
} from '../types/tax';
import {
  DeductionEligibilityItem,
  evaluateDeductionEligibility,
} from '../utils/deductionEligibility';
import { SimulationAdjustments } from '../utils/optimisationValidator';
import { calculateMarginalTaxImpact } from '../utils/taxSavingsCalculator';
import { STATUTORY_LIMITS_FY_2025_26 } from '../utils/taxSlabs';
import {
  calculateSection80C,
  calculateSection80D,
} from './deductionService';
import { categoriseIncome, toIntegerRupees } from './incomeService';
import { compareTaxRegimes } from './taxCalculationService';

export type OpportunityPriority = 'High' | 'Medium' | 'Low';

export interface TaxSavingOpportunity {
  id: string;
  section: string;
  title: string;
  priority: OpportunityPriority;
  currentEligible: number;
  statutoryLimit: number | null;
  remainingCapacity: number | null;
  applicableRegime: string;
  estimatedOldTaxImpact: number;
  conditions: string;
  documentation: string;
  note: string;
}

export interface DataQualityFlag {
  id: string;
  title: string;
  detail: string;
}

export interface TaxOptimisationAnalysis {
  comparison: TaxComparisonResult;
  eligibilityItems: DeductionEligibilityItem[];
  opportunities: TaxSavingOpportunity[];
  dataQualityFlags: DataQualityFlag[];
  deductionDistribution: { name: string; value: number }[];
  potentialOldTaxSavingsTotal: number;
}

export interface SimulationOutcome {
  currentResult: TaxComparisonResult;
  optimisedResult: TaxComparisonResult;
  adjustedDeductions: DeductionDetailsForm;
  additionalAmountEntered: number;
  oldTaxSaved: number;
  newTaxSaved: number;
  bestRegimeTaxSaved: number;
  regimeChanged: boolean;
  netCashOutflowVsTaxSavedNote: string;
}

export function analyseTaxOptimisation(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): TaxOptimisationAnalysis {
  const comparison = compareTaxRegimes(income, deductions);
  const eligibilityItems = evaluateDeductionEligibility(
    income,
    deductions,
    comparison.oldRegime.grossTotalIncome
  );
  const cat = categoriseIncome(income);
  const opportunities: TaxSavingOpportunity[] = [];
  const dataQualityFlags: DataQualityFlag[] = [];

  // 1. Section 80C opportunity
  const item80C = eligibilityItems.find((i) => i.id === '80c');
  if (item80C && item80C.remainingCapacity && item80C.remainingCapacity > 0) {
    const impact = calculateMarginalTaxImpact(income, deductions, {
      other80C: String(toIntegerRupees(deductions.other80C) + item80C.remainingCapacity),
    });
    opportunities.push({
      id: 'opp-80c',
      section: item80C.section,
      title: 'Unused Section 80C Capacity',
      priority: impact.oldTaxDelta >= 15_000 ? 'High' : 'Medium',
      currentEligible: item80C.currentEligible,
      statutoryLimit: item80C.statutoryLimit,
      remainingCapacity: item80C.remainingCapacity,
      applicableRegime: 'Old Tax Regime only',
      estimatedOldTaxImpact: impact.oldTaxDelta,
      conditions: item80C.conditions,
      documentation: item80C.documentation,
      note: 'Review existing qualifying investments (EPF, PPF, ELSS, tuition, home loan principal) before committing new funds.',
    });
  }

  // 2. Section 80D opportunity
  const item80D = eligibilityItems.find((i) => i.id === '80d');
  if (item80D && item80D.remainingCapacity && item80D.remainingCapacity > 0) {
    const impact = calculateMarginalTaxImpact(income, deductions, {
      selfFamilyHealthInsurance: String(
        toIntegerRupees(deductions.selfFamilyHealthInsurance) +
          item80D.remainingCapacity
      ),
    });
    opportunities.push({
      id: 'opp-80d',
      section: item80D.section,
      title: 'Health Insurance Deduction Headroom',
      priority: impact.oldTaxDelta > 0 ? 'Medium' : 'Low',
      currentEligible: item80D.currentEligible,
      statutoryLimit: item80D.statutoryLimit,
      remainingCapacity: item80D.remainingCapacity,
      applicableRegime: 'Old Tax Regime only',
      estimatedOldTaxImpact: impact.oldTaxDelta,
      conditions: item80D.conditions,
      documentation: item80D.documentation,
      note: 'Do not buy health insurance solely for tax savings; verify existing family coverage and suitability first.',
    });
  }

  // 3. Section 80TTA opportunity (only when savings interest is declared and unclaimed)
  const item80TTA = eligibilityItems.find((i) => i.id === '80tta');
  if (
    item80TTA &&
    item80TTA.eligibleUnderOld &&
    item80TTA.remainingCapacity &&
    item80TTA.remainingCapacity > 0
  ) {
    const impact = calculateMarginalTaxImpact(income, deductions, {
      savingsInterest80TTA: String(
        Math.min(
          STATUTORY_LIMITS_FY_2025_26.section80TTAMax,
          cat.savingsAccountInterest
        )
      ),
    });
    opportunities.push({
      id: 'opp-80tta',
      section: item80TTA.section,
      title: 'Unclaimed Savings Interest Deduction',
      priority: impact.oldTaxDelta > 0 ? 'High' : 'Low',
      currentEligible: item80TTA.currentEligible,
      statutoryLimit: item80TTA.statutoryLimit,
      remainingCapacity: item80TTA.remainingCapacity,
      applicableRegime: 'Old Tax Regime only',
      estimatedOldTaxImpact: impact.oldTaxDelta,
      conditions: item80TTA.conditions,
      documentation: item80TTA.documentation,
      note: 'You already declared savings account interest in Step 3 without claiming full eligible 80TTA relief.',
    });
  }

  // 4. HRA Missing Rent Info Check
  const salaryHra = toIntegerRupees(income.hra);
  const actualRent = toIntegerRupees(deductions.actualRentPaid);
  if (salaryHra > 0 && actualRent === 0) {
    dataQualityFlags.push({
      id: 'flag-hra-rent',
      title: 'HRA received without rent details',
      detail:
        'You entered House Rent Allowance in Salary Income. If you live in rented accommodation, enter your actual rent paid and city type in Step 4 to evaluate Section 10(13A) exemption under the Old Regime.',
    });
  }

  // 5. Missing personal info checks
  if (!income.dateOfBirth) {
    dataQualityFlags.push({
      id: 'flag-dob',
      title: 'Date of Birth not provided',
      detail:
        'Providing Date of Birth helps accurately confirm your FY 2025–26 taxpayer age category (including the 1 April rule).',
    });
  }

  // 6. Excess / cap flags
  const sec80C = calculateSection80C(deductions);
  if (sec80C.capped) {
    dataQualityFlags.push({
      id: 'flag-80c-cap',
      title: 'Section 80C entries exceed ₹1,50,000 limit',
      detail:
        'Your entered 80C investments exceed the statutory cap. Only ₹1,50,000 is counted under the Old Tax Regime.',
    });
  }

  const sec80D = calculateSection80D(
    deductions,
    income.residentialStatus === 'resident' && income.taxpayerCategory !== 'individual'
  );
  if (toIntegerRupees(deductions.preventiveHealthCheckup) > 5_000) {
    dataQualityFlags.push({
      id: 'flag-80d-prev',
      title: 'Preventive check-up exceeds ₹5,000 sub-limit',
      detail: `Only ₹${sec80D.preventiveEligible.toLocaleString('en-IN')} is included within the overall Section 80D cap.`,
    });
  }

  if (cat.specialRateIncome > 0) {
    dataQualityFlags.push({
      id: 'flag-special-rate',
      title: 'Capital Gains segregated from normal slabs',
      detail:
        'Special-rate capital gains are excluded from normal slab calculation and Section 87A rebate in this phase.',
    });
  }

  // Sort opportunities by priority then estimated impact descending
  const priorityWeight: Record<OpportunityPriority, number> = {
    High: 3,
    Medium: 2,
    Low: 1,
  };
  opportunities.sort((a, b) => {
    const pw = priorityWeight[b.priority] - priorityWeight[a.priority];
    if (pw !== 0) return pw;
    return b.estimatedOldTaxImpact - a.estimatedOldTaxImpact;
  });

  // Distribution for Pie Chart (Old Regime actual utilised deductions/exemptions)
  const oldDed = comparison.oldRegime.deductions;
  const deductionDistribution = [
    { name: 'Standard Deduction', value: oldDed.standardDeduction },
    { name: 'HRA Exemption', value: oldDed.hraExemption },
    { name: 'Section 80C', value: oldDed.section80C },
    { name: 'Section 80D', value: oldDed.section80D },
    { name: 'Section 80E', value: oldDed.section80E },
    { name: 'Section 80G', value: oldDed.section80G },
    { name: 'Section 80TTA', value: oldDed.section80TTA },
    { name: 'Section 24(b)', value: oldDed.section24bTotal },
  ].filter((d) => d.value > 0);

  // Recalculate combined potential Old Regime savings if all unused opportunities with positive impact were used (illustrative ceiling only)
  const potentialOldTaxSavingsTotal = opportunities.reduce(
    (sum, opp) => sum + opp.estimatedOldTaxImpact,
    0
  );

  return {
    comparison,
    eligibilityItems,
    opportunities,
    dataQualityFlags,
    deductionDistribution,
    potentialOldTaxSavingsTotal,
  };
}

/**
 * Runs a non-destructive hypothetical tax optimisation simulation.
 * Does NOT mutate the user's saved financial data.
 */
export function runOptimisationSimulation(
  baseIncome: IncomeDetailsForm,
  baseDeductions: DeductionDetailsForm,
  simulation: SimulationAdjustments
): SimulationOutcome {
  const add80C = toIntegerRupees(simulation.additional80C);
  const add80D = toIntegerRupees(simulation.additional80D);
  const add80E = toIntegerRupees(simulation.additional80E);
  const add80G = toIntegerRupees(simulation.additional80G);
  const add24b = toIntegerRupees(simulation.additional24b);
  const add80TTA = toIntegerRupees(simulation.additional80TTA);

  const adjustedDeductions: DeductionDetailsForm = {
    ...baseDeductions,
    other80C: String(toIntegerRupees(baseDeductions.other80C) + add80C),
    selfFamilyHealthInsurance: String(
      toIntegerRupees(baseDeductions.selfFamilyHealthInsurance) + add80D
    ),
    educationLoanInterest: String(
      toIntegerRupees(baseDeductions.educationLoanInterest) + add80E
    ),
    donationAmount: String(toIntegerRupees(baseDeductions.donationAmount) + add80G),
    homeLoanInterest: String(
      toIntegerRupees(baseDeductions.homeLoanInterest) + add24b
    ),
    savingsInterest80TTA: String(
      toIntegerRupees(baseDeductions.savingsInterest80TTA) + add80TTA
    ),
  };

  const currentResult = compareTaxRegimes(baseIncome, baseDeductions);
  const optimisedResult = compareTaxRegimes(baseIncome, adjustedDeductions);

  const additionalAmountEntered =
    add80C + add80D + add80E + add80G + add24b + add80TTA;

  const oldTaxSaved = Math.max(
    0,
    currentResult.oldRegime.totalTaxLiability -
      optimisedResult.oldRegime.totalTaxLiability
  );
  const newTaxSaved = Math.max(
    0,
    currentResult.newRegime.totalTaxLiability -
      optimisedResult.newRegime.totalTaxLiability
  );

  const currentBest = Math.min(
    currentResult.oldRegime.totalTaxLiability,
    currentResult.newRegime.totalTaxLiability
  );
  const optimisedBest = Math.min(
    optimisedResult.oldRegime.totalTaxLiability,
    optimisedResult.newRegime.totalTaxLiability
  );
  const bestRegimeTaxSaved = Math.max(0, currentBest - optimisedBest);

  const regimeChanged =
    currentResult.lowerTaxRegime !== optimisedResult.lowerTaxRegime;

  let netCashOutflowVsTaxSavedNote =
    'Adjust any deduction field above to compare the simulated tax impact against the extra outlay required.';
  if (additionalAmountEntered > 0) {
    netCashOutflowVsTaxSavedNote =
      bestRegimeTaxSaved > 0
        ? `Hypothetical outlay of ₹${additionalAmountEntered.toLocaleString(
            'en-IN'
          )} lowers your best-regime tax liability by ₹${bestRegimeTaxSaved.toLocaleString(
            'en-IN'
          )}. Avoid spending solely to lower tax; ensure every investment or expense matches your financial goals.`
        : `Hypothetical outlay of ₹${additionalAmountEntered.toLocaleString(
            'en-IN'
          )} produces ₹0 additional tax reduction under your lowest-tax regime (often because New Tax Regime ignores Chapter VI-A deductions or statutory caps are already reached).`;
  }

  return {
    currentResult,
    optimisedResult,
    adjustedDeductions,
    additionalAmountEntered,
    oldTaxSaved,
    newTaxSaved,
    bestRegimeTaxSaved,
    regimeChanged,
    netCashOutflowVsTaxSavedNote,
  };
}
