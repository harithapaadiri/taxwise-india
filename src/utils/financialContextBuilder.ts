import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  SanitisedFinancialContext,
  TaxComparisonResult,
} from '../types/tax';
import { compareTaxRegimes } from '../services/taxCalculationService';
import { analyseTaxOptimisation } from '../services/taxOptimisationService';

/**
 * Builds a minimal, PII-free financial summary for Gemini AI analysis.
 * Strictly excludes personal identifiers such as full name, email, phone,
 * date of birth, address, bank details, IDs, passwords, or tokens.
 */
export function buildSanitisedFinancialContext(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): SanitisedFinancialContext {
  const comparison = compareTaxRegimes(income, deductions);
  const optimisation = analyseTaxOptimisation(income, deductions);

  return mapResultToSanitisedContext(
    comparison,
    optimisation.opportunities.map((opp) => ({
      section: opp.section,
      title: opp.title,
      priority: opp.priority,
      remainingCapacity: opp.remainingCapacity,
      estimatedOldTaxImpact: opp.estimatedOldTaxImpact,
    })),
    optimisation.dataQualityFlags.map((flag) => flag.title)
  );
}

/**
 * Builds a minimal, PII-free financial summary directly from a stored
 * TaxComparisonResult (used by "Understand My Tax Calculation" for history entries).
 */
export function buildContextFromComparisonResult(
  result: TaxComparisonResult,
  opportunities: SanitisedFinancialContext['opportunities'] = [],
  missingInfoFlags: string[] = []
): SanitisedFinancialContext {
  return mapResultToSanitisedContext(result, opportunities, missingInfoFlags);
}

function mapResultToSanitisedContext(
  comparison: TaxComparisonResult,
  opportunities: SanitisedFinancialContext['opportunities'],
  missingInfoFlags: string[]
): SanitisedFinancialContext {
  const oldR = comparison.oldRegime;
  const newR = comparison.newRegime;

  return {
    financialYear: comparison.financialYear,
    assessmentYear: comparison.assessmentYear,
    residentialStatus: comparison.residentialStatus,
    taxpayerCategory: comparison.taxpayerCategory,
    grossSalary: comparison.incomeSummary.grossSalary,
    normalOtherIncome: comparison.incomeSummary.normalOtherIncome,
    specialRateIncome: comparison.incomeSummary.specialRateIncome,
    grossTotalBeforeExemptions: comparison.incomeSummary.grossTotalBeforeExemptions,
    hraExemption: comparison.incomeSummary.hraExemption,
    standardDeductionOld: comparison.incomeSummary.standardDeductionOld,
    standardDeductionNew: comparison.incomeSummary.standardDeductionNew,
    oldRegimeTaxableIncome: oldR.taxableIncome,
    oldRegimeDeductions: {
      section80C: oldR.deductions.section80C,
      section80D: oldR.deductions.section80D,
      section80E: oldR.deductions.section80E,
      section80G: oldR.deductions.section80G,
      section80TTA: oldR.deductions.section80TTA,
      section24bTotal: oldR.deductions.section24bTotal,
      chapterVIATotal: oldR.deductions.chapterVIATotal,
      totalDeductions: oldR.deductions.totalDeductions,
    },
    oldRegimeTaxBeforeRebate: oldR.taxBeforeRebate,
    oldRegimeRebate87A: oldR.rebate87A,
    oldRegimeSurcharge: oldR.surcharge,
    oldRegimeCess: oldR.healthAndEducationCess,
    oldRegimeTotalTax: oldR.totalTaxLiability,
    newRegimeTaxableIncome: newR.taxableIncome,
    newRegimeDeductions: {
      section24bTotal: newR.deductions.section24bTotal,
      totalDeductions: newR.deductions.totalDeductions,
    },
    newRegimeTaxBeforeRebate: newR.taxBeforeRebate,
    newRegimeRebate87A: newR.rebate87A,
    newRegimeMarginalRelief: newR.rebateMarginalRelief,
    newRegimeSurcharge: newR.surcharge,
    newRegimeCess: newR.healthAndEducationCess,
    newRegimeTotalTax: newR.totalTaxLiability,
    lowerTaxRegime: comparison.lowerTaxRegime,
    difference: comparison.difference,
    opportunities: opportunities.slice(0, 8).map((opp) => ({
      section: opp.section.slice(0, 40),
      title: opp.title.slice(0, 100),
      priority: opp.priority.slice(0, 20),
      remainingCapacity: opp.remainingCapacity,
      estimatedOldTaxImpact: opp.estimatedOldTaxImpact,
    })),
    missingInfoFlags: missingInfoFlags.slice(0, 8).map((flag) => flag.slice(0, 120)),
  };
}
