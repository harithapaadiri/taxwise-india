import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  TaxComparisonResult,
} from '../types/tax';
import { formatINR } from '../utils/formatters';
import { compareTaxRegimes } from './taxCalculationService';
import { hasAnyIncomeEntered } from './incomeService';

export interface RegimeComparisonAnalysis {
  isValid: boolean;
  incompleteReason?: string;
  comparison: TaxComparisonResult | null;
  recommendationHeadline: string;
  explanationPoints: string[];
  eligibilityNotes: string[];
  tableRows: {
    label: string;
    oldValue: string;
    newValue: string;
    emphasis?: boolean;
  }[];
}

export function buildRegimeComparisonAnalysis(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): RegimeComparisonAnalysis {
  if (!hasAnyIncomeEntered(income)) {
    return {
      isValid: false,
      incompleteReason:
        'Please enter your income details in Step 2 or Step 3 before comparing regimes.',
      comparison: null,
      recommendationHeadline: 'Insufficient income data to recommend a regime.',
      explanationPoints: [],
      eligibilityNotes: [],
      tableRows: [],
    };
  }

  const comparison = compareTaxRegimes(income, deductions);
  const oldR = comparison.oldRegime;
  const newR = comparison.newRegime;

  let recommendationHeadline =
    'Both tax regimes have the same calculated tax liability.';
  if (comparison.lowerTaxRegime === 'incomparable') {
    recommendationHeadline =
      'Special-rate income detected — direct regime ranking is withheld.';
  } else if (comparison.lowerTaxRegime === 'new') {
    recommendationHeadline = `The New Tax Regime has a lower calculated tax liability by ${formatINR(
      comparison.difference
    )} based on the information provided.`;
  } else if (comparison.lowerTaxRegime === 'old') {
    recommendationHeadline = `The Old Tax Regime has a lower calculated tax liability by ${formatINR(
      comparison.difference
    )} based on the information provided.`;
  }

  const explanationPoints: string[] = [];

  if (comparison.lowerTaxRegime === 'incomparable') {
    explanationPoints.push(
      `Capital gains of ${formatINR(
        comparison.incomeSummary.specialRateIncome
      )} are taxed at separate special rates not computed in this phase.`
    );
  } else {
    explanationPoints.push(
      `Old Tax Regime calculates ${formatINR(
        oldR.totalTaxLiability
      )} on taxable income of ${formatINR(
        oldR.taxableIncome
      )}, whereas New Tax Regime calculates ${formatINR(
        newR.totalTaxLiability
      )} on taxable income of ${formatINR(newR.taxableIncome)}.`
    );
  }

  if (oldR.standardDeduction > 0 || newR.standardDeduction > 0) {
    explanationPoints.push(
      `Standard deduction lowers salaried income by ${formatINR(
        oldR.standardDeduction
      )} under the Old Regime and ${formatINR(
        newR.standardDeduction
      )} under the New Regime.`
    );
  }

  const oldExtraDeductions =
    oldR.hraExemption + oldR.deductions.chapterVIATotal + oldR.housePropertyLossSetOff;
  if (oldExtraDeductions > 0) {
    explanationPoints.push(
      `Your Old Regime exemptions and deductions (HRA, Chapter VI-A, and self-occupied/loss Section 24(b)) reduce taxable income by ${formatINR(
        oldExtraDeductions
      )}. These are not allowed under the New Regime.`
    );
  } else {
    explanationPoints.push(
      'You currently have ₹0 in Old Regime-only exemptions or Chapter VI-A deductions, so the broader New Regime slabs and higher standard deduction tend to reduce taxable liability.'
    );
  }

  if (newR.rebate87A > 0 || newR.rebateMarginalRelief > 0) {
    explanationPoints.push(
      `Section 87A rebate / marginal relief reduces your New Regime tax before cess by ${formatINR(
        newR.rebate87A + newR.rebateMarginalRelief
      )}.`
    );
  }
  if (oldR.rebate87A > 0) {
    explanationPoints.push(
      `Section 87A rebate reduces your Old Regime tax before cess by ${formatINR(
        oldR.rebate87A
      )}.`
    );
  }

  const eligibilityNotes: string[] = [
    'Calculated figures follow FY 2025–26 (AY 2026–27) statutory slabs and rules.',
    'HRA exemption and Chapter VI-A deductions (80C, 80D, 80E, 80G, 80TTA) apply only under the Old Tax Regime.',
  ];
  if (income.residentialStatus !== 'resident') {
    eligibilityNotes.push(
      'Non-Residents and RNOR taxpayers are not eligible for Section 87A rebate or senior/super-senior higher Old Regime basic exemption limits.'
    );
  }

  const tableRows = [
    {
      label: 'Gross Income (Normal-Rate)',
      oldValue: formatINR(comparison.incomeSummary.grossTotalBeforeExemptions),
      newValue: formatINR(comparison.incomeSummary.grossTotalBeforeExemptions),
    },
    {
      label: 'Standard Deduction',
      oldValue: formatINR(oldR.standardDeduction),
      newValue: formatINR(newR.standardDeduction),
    },
    {
      label: 'HRA Exemption (u/s 10(13A))',
      oldValue: formatINR(oldR.hraExemption),
      newValue: '₹0 (Not eligible)',
    },
    {
      label: 'Other Eligible Deductions',
      oldValue: formatINR(
        oldR.deductions.chapterVIATotal + oldR.deductions.section24bTotal
      ),
      newValue: formatINR(newR.deductions.section24bTotal),
    },
    {
      label: 'Total Deductions & Exemptions',
      oldValue: formatINR(oldR.deductions.totalDeductions),
      newValue: formatINR(newR.deductions.totalDeductions),
      emphasis: true,
    },
    {
      label: 'Taxable Income',
      oldValue: formatINR(oldR.taxableIncome),
      newValue: formatINR(newR.taxableIncome),
      emphasis: true,
    },
    {
      label: 'Income Tax (Before Rebate)',
      oldValue: formatINR(oldR.taxBeforeRebate),
      newValue: formatINR(newR.taxBeforeRebate),
    },
    {
      label: 'Section 87A Rebate / Relief',
      oldValue: formatINR(oldR.rebate87A + oldR.rebateMarginalRelief),
      newValue: formatINR(newR.rebate87A + newR.rebateMarginalRelief),
    },
    {
      label: 'Surcharge',
      oldValue: formatINR(oldR.surcharge),
      newValue: formatINR(newR.surcharge),
    },
    {
      label: 'Health & Education Cess (4%)',
      oldValue: formatINR(oldR.healthAndEducationCess),
      newValue: formatINR(newR.healthAndEducationCess),
    },
    {
      label: 'Total Tax Liability',
      oldValue: formatINR(oldR.totalTaxLiability),
      newValue: formatINR(newR.totalTaxLiability),
      emphasis: true,
    },
  ];

  return {
    isValid: true,
    comparison,
    recommendationHeadline,
    explanationPoints,
    eligibilityNotes,
    tableRows,
  };
}
