import {
  DeductionBreakdown,
  DeductionDetailsForm,
  IncomeDetailsForm,
  IncomeSummaryResult,
  RegimeCalculationResult,
  ResidentialStatus,
  SlabLineItem,
  TaxComparisonResult,
  TaxpayerCategory,
} from '../types/tax';
import { getAssessmentYearLabel } from '../utils/formatters';
import {
  getNewRegimeSlabs,
  getOldRegimeSlabs,
  getSurchargeTiers,
  STATUTORY_LIMITS_FY_2025_26,
  TaxSlabDefinition,
} from '../utils/taxSlabs';
import {
  calculateHRAExemption,
  calculateSection24b,
  calculateSection80C,
  calculateSection80D,
  calculateSection80E,
  calculateSection80G,
  calculateSection80TTA,
} from './deductionService';
import { categoriseIncome } from './incomeService';

function computeSlabTax(
  taxableIncome: number,
  slabs: TaxSlabDefinition[]
): { total: number; breakdown: SlabLineItem[] } {
  const safeIncome = Math.max(0, Math.round(taxableIncome));
  let total = 0;
  const breakdown: SlabLineItem[] = [];

  for (const slab of slabs) {
    if (safeIncome <= slab.min) {
      breakdown.push({
        label: slab.label,
        rangeMin: slab.min,
        rangeMax: slab.max,
        ratePercent: Math.round(slab.rate * 100),
        taxableAmount: 0,
        taxAmount: 0,
      });
      continue;
    }

    const upper = slab.max === null ? safeIncome : Math.min(safeIncome, slab.max);
    const slice = Math.max(0, upper - slab.min);
    const taxAmount = Math.round(slice * slab.rate);
    total += taxAmount;

    breakdown.push({
      label: slab.label,
      rangeMin: slab.min,
      rangeMax: slab.max,
      ratePercent: Math.round(slab.rate * 100),
      taxableAmount: slice,
      taxAmount,
    });
  }

  return { total, breakdown };
}

function getSurchargeRateForIncome(
  taxableIncome: number,
  regime: 'old' | 'new'
): number {
  const tiers = getSurchargeTiers(regime);
  let activeRate = 0;
  for (const tier of tiers) {
    if (taxableIncome > tier.threshold) {
      activeRate = tier.rate;
    }
  }
  return activeRate;
}

function calculateSurchargeWithMarginalRelief(
  taxableIncome: number,
  taxAfterRebate: number,
  regime: 'old' | 'new',
  slabs: TaxSlabDefinition[]
): {
  surchargeRatePercent: number;
  surchargeBeforeRelief: number;
  surchargeMarginalRelief: number;
  surcharge: number;
} {
  const rate = getSurchargeRateForIncome(taxableIncome, regime);
  if (rate <= 0 || taxAfterRebate <= 0) {
    return {
      surchargeRatePercent: 0,
      surchargeBeforeRelief: 0,
      surchargeMarginalRelief: 0,
      surcharge: 0,
    };
  }

  const rawSurcharge = Math.round(taxAfterRebate * rate);
  const tiers = getSurchargeTiers(regime);
  // Find the highest crossed threshold
  let crossedThreshold = 0;
  let prevRate = 0;
  for (const tier of tiers) {
    if (taxableIncome > tier.threshold) {
      crossedThreshold = tier.threshold;
      prevRate = tier.rate === rate ? prevRate : tier.rate;
    }
  }

  // Re-evaluate previous tier rate strictly below crossedThreshold
  const lowerRate = getSurchargeRateForIncome(crossedThreshold, regime);
  const taxAtThreshold = computeSlabTax(crossedThreshold, slabs).total;
  const totalAtThreshold = taxAtThreshold + Math.round(taxAtThreshold * lowerRate);
  const incomeAboveThreshold = taxableIncome - crossedThreshold;
  const maxTotalPayable = totalAtThreshold + incomeAboveThreshold;
  const currentTotalBeforeRelief = taxAfterRebate + rawSurcharge;

  if (currentTotalBeforeRelief > maxTotalPayable) {
    const marginalRelief = currentTotalBeforeRelief - maxTotalPayable;
    const effectiveSurcharge = Math.max(0, rawSurcharge - marginalRelief);
    return {
      surchargeRatePercent: Math.round(rate * 100),
      surchargeBeforeRelief: rawSurcharge,
      surchargeMarginalRelief: marginalRelief,
      surcharge: effectiveSurcharge,
    };
  }

  return {
    surchargeRatePercent: Math.round(rate * 100),
    surchargeBeforeRelief: rawSurcharge,
    surchargeMarginalRelief: 0,
    surcharge: rawSurcharge,
  };
}

/**
 * Calculates Gross Total Income (normal-rate heads) for the selected regime.
 */
export function calculateGrossTotalIncome(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm,
  regime: 'old' | 'new'
): {
  grossSalary: number;
  otherNormalIncome: number;
  specialRateIncome: number;
  hraExemption: number;
  standardDeduction: number;
  housePropertyLossSetOff: number;
  grossTotalIncome: number;
  notes: string[];
} {
  const cat = categoriseIncome(income);
  const notes: string[] = [];

  const hraResult =
    regime === 'old'
      ? calculateHRAExemption(deductions, income)
      : { exemption: 0 };

  if (hraResult.note) notes.push(hraResult.note);

  const salaryAfterHra = Math.max(0, cat.grossSalary - hraResult.exemption);
  const stdCap =
    regime === 'old'
      ? STATUTORY_LIMITS_FY_2025_26.oldRegimeStandardDeduction
      : STATUTORY_LIMITS_FY_2025_26.newRegimeStandardDeduction;
  const standardDeduction = Math.min(stdCap, salaryAfterHra);

  const sec24b = calculateSection24b(deductions, cat.rentalIncome, regime);
  if (sec24b.note) notes.push(sec24b.note);

  const taxableSalary = Math.max(0, salaryAfterHra - standardDeduction);
  const adjustedOtherIncome = Math.max(
    0,
    cat.normalOtherIncome - sec24b.letOutOffset
  );
  const housePropertyLossSetOff =
    sec24b.selfOccupied + sec24b.letOutLossSetOff;

  const grossTotalIncome = Math.max(
    0,
    taxableSalary + adjustedOtherIncome - housePropertyLossSetOff
  );

  return {
    grossSalary: cat.grossSalary,
    otherNormalIncome: cat.normalOtherIncome,
    specialRateIncome: cat.specialRateIncome,
    hraExemption: hraResult.exemption,
    standardDeduction,
    housePropertyLossSetOff,
    grossTotalIncome,
    notes,
  };
}

/**
 * Computes eligible Chapter VI-A deductions and exemptions under the Old Tax Regime.
 */
export function calculateOldRegimeDeductions(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm,
  grossTotalIncome: number
): DeductionBreakdown {
  const cat = categoriseIncome(income);
  const notes: string[] = [];

  const hra = calculateHRAExemption(deductions, income);
  if (hra.note) notes.push(hra.note);

  const salaryAfterHra = Math.max(0, cat.grossSalary - hra.exemption);
  const standardDeduction = Math.min(
    STATUTORY_LIMITS_FY_2025_26.oldRegimeStandardDeduction,
    salaryAfterHra
  );

  const sec24b = calculateSection24b(deductions, cat.rentalIncome, 'old');
  if (sec24b.note) notes.push(sec24b.note);

  const sec80C = calculateSection80C(deductions);
  if (sec80C.capped) {
    notes.push('Section 80C capped at statutory limit of ₹1,50,000.');
  }

  const taxpayerIsSenior =
    income.residentialStatus === 'resident' &&
    income.taxpayerCategory !== 'individual';
  const sec80D = calculateSection80D(deductions, taxpayerIsSenior);

  const sec80E = calculateSection80E(deductions);
  if (sec80E.note) notes.push(sec80E.note);

  const sec80TTA = calculateSection80TTA(deductions, income);
  if (sec80TTA.note) notes.push(sec80TTA.note);

  const deductionsBefore80G =
    sec80C.eligible + sec80D.total + sec80E.eligible + sec80TTA.eligible;
  const adjustedGTIFor80G = Math.max(0, grossTotalIncome - deductionsBefore80G);
  const sec80G = calculateSection80G(deductions, adjustedGTIFor80G);
  if (sec80G.note) notes.push(sec80G.note);

  const rawChapterVIA = deductionsBefore80G + sec80G.eligible;
  const chapterVIATotal = Math.min(rawChapterVIA, grossTotalIncome);

  return {
    hraExemption: hra.exemption,
    standardDeduction,
    section24bSelfOccupied: sec24b.selfOccupied,
    section24bLetOutOffset: sec24b.letOutOffset,
    section24bLetOutLossSetOff: sec24b.letOutLossSetOff,
    section24bTotal: sec24b.total,
    section80C: sec80C.eligible,
    section80CRaw: sec80C.raw,
    section80D: sec80D.total,
    section80DSelf: sec80D.selfEligible,
    section80DParents: sec80D.parentsEligible,
    section80DPreventive: sec80D.preventiveEligible,
    section80E: sec80E.eligible,
    section80G: sec80G.eligible,
    section80TTA: sec80TTA.eligible,
    chapterVIATotal,
    totalDeductions:
      hra.exemption + standardDeduction + sec24b.total + chapterVIATotal,
    notes,
  };
}

/**
 * Computes eligible deductions under the New Tax Regime (Section 115BAC).
 * Chapter VI-A deductions, HRA exemption, and self-occupied 24(b) are not allowed.
 */
export function calculateNewRegimeDeductions(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): DeductionBreakdown {
  const cat = categoriseIncome(income);
  const notes: string[] = [];

  const standardDeduction = Math.min(
    STATUTORY_LIMITS_FY_2025_26.newRegimeStandardDeduction,
    cat.grossSalary
  );

  const sec24b = calculateSection24b(deductions, cat.rentalIncome, 'new');
  if (sec24b.note) notes.push(sec24b.note);

  const hasUnavailableEntered =
    calculateSection80C(deductions).raw > 0 ||
    calculateSection80D(deductions, false).total > 0 ||
    calculateSection80E(deductions).eligible > 0 ||
    calculateSection80TTA(deductions, income).eligible > 0 ||
    calculateHRAExemption(deductions, income).exemption > 0;

  if (hasUnavailableEntered) {
    notes.push(
      'HRA exemption and Chapter VI-A deductions (80C, 80D, 80E, 80G, 80TTA) are not allowed under the New Tax Regime.'
    );
  }

  return {
    hraExemption: 0,
    standardDeduction,
    section24bSelfOccupied: 0,
    section24bLetOutOffset: sec24b.letOutOffset,
    section24bLetOutLossSetOff: 0,
    section24bTotal: sec24b.letOutOffset,
    section80C: 0,
    section80CRaw: 0,
    section80D: 0,
    section80DSelf: 0,
    section80DParents: 0,
    section80DPreventive: 0,
    section80E: 0,
    section80G: 0,
    section80TTA: 0,
    chapterVIATotal: 0,
    totalDeductions: standardDeduction + sec24b.letOutOffset,
    notes,
  };
}

/**
 * Computes Section 87A rebate and marginal relief for resident individuals (normal-rate income).
 */
export function calculateTaxRebate(
  taxableIncome: number,
  taxBeforeRebate: number,
  regime: 'old' | 'new',
  residentialStatus: ResidentialStatus
): { rebate: number; marginalRelief: number } {
  if (residentialStatus !== 'resident' || taxBeforeRebate <= 0) {
    return { rebate: 0, marginalRelief: 0 };
  }

  if (regime === 'old') {
    if (taxableIncome <= STATUTORY_LIMITS_FY_2025_26.rebate87AOldThreshold) {
      return {
        rebate: Math.min(STATUTORY_LIMITS_FY_2025_26.rebate87AOldMax, taxBeforeRebate),
        marginalRelief: 0,
      };
    }
    return { rebate: 0, marginalRelief: 0 };
  }

  // New Tax Regime FY 2025–26: Section 87A rebate up to ₹60,000 for total income ≤ ₹12,00,000
  if (taxableIncome <= STATUTORY_LIMITS_FY_2025_26.rebate87ANewThreshold) {
    return {
      rebate: Math.min(STATUTORY_LIMITS_FY_2025_26.rebate87ANewMax, taxBeforeRebate),
      marginalRelief: 0,
    };
  }

  // Marginal Relief under proviso to Section 87A for New Tax Regime
  const excessIncome =
    taxableIncome - STATUTORY_LIMITS_FY_2025_26.rebate87ANewThreshold;
  if (taxBeforeRebate > excessIncome) {
    const marginalRelief = taxBeforeRebate - excessIncome;
    return { rebate: 0, marginalRelief };
  }

  return { rebate: 0, marginalRelief: 0 };
}

/**
 * Applies Health & Education Cess at 4% on (Tax After Rebate + Surcharge).
 */
export function calculateHealthAndEducationCess(
  taxPlusSurcharge: number
): number {
  if (taxPlusSurcharge <= 0) return 0;
  return Math.round(
    taxPlusSurcharge * STATUTORY_LIMITS_FY_2025_26.healthAndEducationCessRate
  );
}

/**
 * Computes total tax liability including surcharge, marginal relief, and cess.
 */
export function calculateTotalTaxLiability(
  taxAfterRebate: number,
  surcharge: number,
  cess: number
): number {
  return Math.max(0, Math.round(taxAfterRebate) + Math.round(surcharge) + Math.round(cess));
}

export function calculateOldRegimeTax(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): RegimeCalculationResult {
  const gti = calculateGrossTotalIncome(income, deductions, 'old');
  const deductionBreakdown = calculateOldRegimeDeductions(
    income,
    deductions,
    gti.grossTotalIncome
  );
  const taxableIncome = Math.max(
    0,
    gti.grossTotalIncome - deductionBreakdown.chapterVIATotal
  );
  const slabs = getOldRegimeSlabs(income.taxpayerCategory, income.residentialStatus);
  const { total: taxBeforeRebate, breakdown: slabBreakdown } = computeSlabTax(
    taxableIncome,
    slabs
  );

  const warnings: string[] = [];
  if (gti.specialRateIncome > 0) {
    warnings.push(
      'Capital gains / special-rate income is excluded from slab tax and Section 87A rebate. Final liability shown covers normal-rate income only.'
    );
  }
  if (income.residentialStatus !== 'resident' && income.taxpayerCategory !== 'individual') {
    warnings.push(
      'For Non-Resident / RNOR individuals, basic exemption remains ₹2,50,000 under the Old Tax Regime regardless of age.'
    );
  }

  const rebateResult = calculateTaxRebate(
    taxableIncome,
    taxBeforeRebate,
    'old',
    income.residentialStatus
  );

  const taxAfterRebate = Math.max(
    0,
    taxBeforeRebate - rebateResult.rebate - rebateResult.marginalRelief
  );

  const surchargeResult = calculateSurchargeWithMarginalRelief(
    taxableIncome,
    taxAfterRebate,
    'old',
    slabs
  );

  const cess = calculateHealthAndEducationCess(
    taxAfterRebate + surchargeResult.surcharge
  );

  const totalTaxLiability = calculateTotalTaxLiability(
    taxAfterRebate,
    surchargeResult.surcharge,
    cess
  );

  return {
    regime: 'old',
    regimeLabel: 'Old Tax Regime',
    grossSalary: gti.grossSalary,
    otherNormalIncome: gti.otherNormalIncome,
    specialRateIncome: gti.specialRateIncome,
    hraExemption: gti.hraExemption,
    standardDeduction: gti.standardDeduction,
    housePropertyLossSetOff: gti.housePropertyLossSetOff,
    grossTotalIncome: gti.grossTotalIncome,
    deductions: deductionBreakdown,
    taxableIncome,
    slabBreakdown,
    taxBeforeRebate,
    rebate87A: rebateResult.rebate,
    rebateMarginalRelief: rebateResult.marginalRelief,
    taxAfterRebate,
    surchargeRatePercent: surchargeResult.surchargeRatePercent,
    surchargeBeforeRelief: surchargeResult.surchargeBeforeRelief,
    surchargeMarginalRelief: surchargeResult.surchargeMarginalRelief,
    surcharge: surchargeResult.surcharge,
    healthAndEducationCess: cess,
    totalTaxLiability,
    warnings,
    hasUnsupportedCases: gti.specialRateIncome > 0,
  };
}

export function calculateNewRegimeTax(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): RegimeCalculationResult {
  const gti = calculateGrossTotalIncome(income, deductions, 'new');
  const deductionBreakdown = calculateNewRegimeDeductions(income, deductions);
  const taxableIncome = Math.max(0, gti.grossTotalIncome);
  const slabs = getNewRegimeSlabs();
  const { total: taxBeforeRebate, breakdown: slabBreakdown } = computeSlabTax(
    taxableIncome,
    slabs
  );

  const warnings: string[] = [];
  if (gti.specialRateIncome > 0) {
    warnings.push(
      'Capital gains / special-rate income is excluded from slab tax and Section 87A rebate. Final liability shown covers normal-rate income only.'
    );
  }

  const rebateResult = calculateTaxRebate(
    taxableIncome,
    taxBeforeRebate,
    'new',
    income.residentialStatus
  );

  const taxAfterRebate = Math.max(
    0,
    taxBeforeRebate - rebateResult.rebate - rebateResult.marginalRelief
  );

  const surchargeResult = calculateSurchargeWithMarginalRelief(
    taxableIncome,
    taxAfterRebate,
    'new',
    slabs
  );

  const cess = calculateHealthAndEducationCess(
    taxAfterRebate + surchargeResult.surcharge
  );

  const totalTaxLiability = calculateTotalTaxLiability(
    taxAfterRebate,
    surchargeResult.surcharge,
    cess
  );

  return {
    regime: 'new',
    regimeLabel: 'New Tax Regime (u/s 115BAC)',
    grossSalary: gti.grossSalary,
    otherNormalIncome: gti.otherNormalIncome,
    specialRateIncome: gti.specialRateIncome,
    hraExemption: 0,
    standardDeduction: gti.standardDeduction,
    housePropertyLossSetOff: 0,
    grossTotalIncome: gti.grossTotalIncome,
    deductions: deductionBreakdown,
    taxableIncome,
    slabBreakdown,
    taxBeforeRebate,
    rebate87A: rebateResult.rebate,
    rebateMarginalRelief: rebateResult.marginalRelief,
    taxAfterRebate,
    surchargeRatePercent: surchargeResult.surchargeRatePercent,
    surchargeBeforeRelief: surchargeResult.surchargeBeforeRelief,
    surchargeMarginalRelief: surchargeResult.surchargeMarginalRelief,
    surcharge: surchargeResult.surcharge,
    healthAndEducationCess: cess,
    totalTaxLiability,
    warnings,
    hasUnsupportedCases: gti.specialRateIncome > 0,
  };
}

export function compareTaxRegimes(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): TaxComparisonResult {
  const oldRegime = calculateOldRegimeTax(income, deductions);
  const newRegime = calculateNewRegimeTax(income, deductions);
  const cat = categoriseIncome(income);

  const incomeSummary: IncomeSummaryResult = {
    grossSalary: cat.grossSalary,
    normalOtherIncome: cat.normalOtherIncome,
    specialRateIncome: cat.specialRateIncome,
    grossTotalBeforeExemptions: cat.grossTotalBeforeExemptions,
    hraExemption: oldRegime.hraExemption,
    standardDeductionOld: oldRegime.standardDeduction,
    standardDeductionNew: newRegime.standardDeduction,
    grossTotalIncomeOld: oldRegime.grossTotalIncome,
    grossTotalIncomeNew: newRegime.grossTotalIncome,
    totalDeductionsOld: oldRegime.deductions.totalDeductions,
    totalDeductionsNew: newRegime.deductions.totalDeductions,
    taxableIncomeOld: oldRegime.taxableIncome,
    taxableIncomeNew: newRegime.taxableIncome,
    hasSpecialRateIncome: cat.hasSpecialRateIncome,
  };

  const hasUnsupported =
    oldRegime.hasUnsupportedCases || newRegime.hasUnsupportedCases;
  const difference = Math.abs(
    oldRegime.totalTaxLiability - newRegime.totalTaxLiability
  );

  let lowerTaxRegime: TaxComparisonResult['lowerTaxRegime'] = 'equal';
  let comparisonMessage =
    'Both regimes have the same calculated tax liability.';

  if (hasUnsupported) {
    lowerTaxRegime = 'incomparable';
    comparisonMessage =
      'Special-rate income (such as capital gains) is excluded from normal slab calculations; review final tax with a qualified professional.';
  } else if (oldRegime.totalTaxLiability < newRegime.totalTaxLiability) {
    lowerTaxRegime = 'old';
    comparisonMessage =
      'Old Tax Regime results in the lower calculated tax liability based on your entered income and deductions.';
  } else if (newRegime.totalTaxLiability < oldRegime.totalTaxLiability) {
    lowerTaxRegime = 'new';
    comparisonMessage =
      'New Tax Regime results in the lower calculated tax liability based on your entered income and deductions.';
  }

  const warnings = Array.from(
    new Set([...oldRegime.warnings, ...newRegime.warnings])
  );

  return {
    calculatedAt: new Date().toISOString(),
    financialYear: income.financialYear,
    assessmentYear: getAssessmentYearLabel(income.financialYear),
    taxpayerName: income.fullName.trim() || 'Taxpayer',
    taxpayerCategory: income.taxpayerCategory as TaxpayerCategory,
    residentialStatus: income.residentialStatus,
    incomeSummary,
    oldRegime,
    newRegime,
    difference,
    lowerTaxRegime,
    potentialSavings: hasUnsupported ? 0 : difference,
    comparisonMessage,
    warnings,
  };
}
