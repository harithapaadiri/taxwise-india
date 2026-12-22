import {
  DeductionDetailsForm,
  IncomeDetailsForm,
} from '../types/tax';
import { STATUTORY_LIMITS_FY_2025_26 } from '../utils/taxSlabs';
import { toIntegerRupees } from './incomeService';

export function createEmptyDeductionForm(): DeductionDetailsForm {
  return {
    epf: '',
    ppf: '',
    lifeInsurance: '',
    elss: '',
    tuitionFees: '',
    housingLoanPrincipal: '',
    other80C: '',
    selfFamilyHealthInsurance: '',
    parentsHealthInsurance: '',
    preventiveHealthCheckup: '',
    selfIsSenior: false,
    parentsAreSenior: false,
    educationLoanInterest: '',
    educationLoanWithinEligiblePeriod: true,
    donationAmount: '',
    donationCategory: '100-no-limit',
    savingsInterest80TTA: '',
    homeLoanInterest: '',
    propertyType: 'self-occupied',
    propertyAddressNote: '',
    hraReceivedAnnual: '',
    hraBasicSalaryAnnual: '',
    hraEligibleDAAnnual: '',
    actualRentPaid: '',
    cityType: 'metro',
    rentMonths: '12',
  };
}

/**
 * Calculates HRA Exemption under Section 10(13A) (Old Tax Regime only).
 * Evaluates all three statutory limbs over the rented period.
 */
export function calculateHRAExemption(
  deductions: DeductionDetailsForm,
  income: IncomeDetailsForm
): { exemption: number; note?: string } {
  const salaryHra = toIntegerRupees(income.hra);
  const hraAnnualInput = toIntegerRupees(deductions.hraReceivedAnnual);
  const hraAnnual =
    hraAnnualInput > 0 ? (salaryHra > 0 ? Math.min(hraAnnualInput, salaryHra) : hraAnnualInput) : salaryHra;

  const actualRentPaid = toIntegerRupees(deductions.actualRentPaid);
  const rentMonthsRaw = deductions.rentMonths.trim();
  const rentMonths = rentMonthsRaw === '' ? 12 : Math.max(0, Math.min(12, Math.round(Number(rentMonthsRaw) || 0)));

  if (hraAnnual <= 0 || actualRentPaid <= 0 || rentMonths <= 0) {
    return { exemption: 0 };
  }

  const basicAnnual =
    toIntegerRupees(deductions.hraBasicSalaryAnnual) ||
    toIntegerRupees(income.basicSalary);
  const daAnnual =
    toIntegerRupees(deductions.hraEligibleDAAnnual) ||
    toIntegerRupees(income.dearnessAllowance);

  const periodFactor = rentMonths / 12;
  const hraForPeriod = Math.round(hraAnnual * periodFactor);
  const salaryForPeriod = Math.round((basicAnnual + daAnnual) * periodFactor);

  if (salaryForPeriod <= 0) {
    return {
      exemption: 0,
      note: 'HRA exemption could not be computed without Basic Salary / Eligible DA.',
    };
  }

  const rentMinusTenPercent = Math.max(0, actualRentPaid - Math.round(salaryForPeriod * 0.1));
  const cityPercent = deductions.cityType === 'metro' ? 0.5 : 0.4;
  const salaryCityCap = Math.round(salaryForPeriod * cityPercent);

  const exemption = Math.max(0, Math.min(hraForPeriod, rentMinusTenPercent, salaryCityCap));

  return {
    exemption,
    note:
      exemption > 0
        ? `HRA exemption computed under Section 10(13A) for ${rentMonths} month(s) (${deductions.cityType === 'metro' ? '50% metro' : '40% non-metro'}).`
        : 'Actual rent paid does not exceed 10% of salary for the rented period; HRA exemption is ₹0.',
  };
}

export function calculateSection80C(deductions: DeductionDetailsForm): {
  raw: number;
  eligible: number;
  capped: boolean;
} {
  const raw =
    toIntegerRupees(deductions.epf) +
    toIntegerRupees(deductions.ppf) +
    toIntegerRupees(deductions.lifeInsurance) +
    toIntegerRupees(deductions.elss) +
    toIntegerRupees(deductions.tuitionFees) +
    toIntegerRupees(deductions.housingLoanPrincipal) +
    toIntegerRupees(deductions.other80C);

  const eligible = Math.min(raw, STATUTORY_LIMITS_FY_2025_26.section80CMax);
  return {
    raw,
    eligible,
    capped: raw > STATUTORY_LIMITS_FY_2025_26.section80CMax,
  };
}

export function calculateSection80D(
  deductions: DeductionDetailsForm,
  taxpayerIsSenior: boolean
): {
  selfEligible: number;
  parentsEligible: number;
  preventiveEligible: number;
  total: number;
} {
  const selfCap =
    deductions.selfIsSenior || taxpayerIsSenior
      ? STATUTORY_LIMITS_FY_2025_26.section80DSeniorMax
      : STATUTORY_LIMITS_FY_2025_26.section80DNonSeniorMax;

  const parentsCap = deductions.parentsAreSenior
    ? STATUTORY_LIMITS_FY_2025_26.section80DSeniorMax
    : STATUTORY_LIMITS_FY_2025_26.section80DNonSeniorMax;

  const selfPremium = toIntegerRupees(deductions.selfFamilyHealthInsurance);
  const parentsPremium = toIntegerRupees(deductions.parentsHealthInsurance);
  const preventiveRaw = toIntegerRupees(deductions.preventiveHealthCheckup);

  const selfPremiumEligible = Math.min(selfPremium, selfCap);
  const parentsPremiumEligible = Math.min(parentsPremium, parentsCap);

  // Preventive check-up shares the ₹5,000 combined sub-limit inside the self/parents caps.
  const preventiveCap = Math.min(
    preventiveRaw,
    STATUTORY_LIMITS_FY_2025_26.section80DPreventiveSubLimit
  );
  const selfHeadroom = Math.max(0, selfCap - selfPremiumEligible);
  const parentsHeadroom = Math.max(0, parentsCap - parentsPremiumEligible);

  const preventiveForSelf = Math.min(preventiveCap, selfHeadroom);
  const preventiveForParents = Math.min(
    preventiveCap - preventiveForSelf,
    parentsHeadroom
  );

  const preventiveEligible = preventiveForSelf + preventiveForParents;
  const selfEligible = selfPremiumEligible + preventiveForSelf;
  const parentsEligible = parentsPremiumEligible + preventiveForParents;

  return {
    selfEligible,
    parentsEligible,
    preventiveEligible,
    total: selfEligible + parentsEligible,
  };
}

export function calculateSection80E(deductions: DeductionDetailsForm): {
  eligible: number;
  note?: string;
} {
  const raw = toIntegerRupees(deductions.educationLoanInterest);
  if (raw <= 0) return { eligible: 0 };
  if (!deductions.educationLoanWithinEligiblePeriod) {
    return {
      eligible: 0,
      note: 'Section 80E deduction is only available within the eligible 8-year repayment period.',
    };
  }
  return { eligible: raw };
}

export function calculateSection80G(
  deductions: DeductionDetailsForm,
  adjustedGrossTotalIncome: number
): {
  eligible: number;
  note?: string;
} {
  const amount = toIntegerRupees(deductions.donationAmount);
  if (amount <= 0) return { eligible: 0 };

  const qualifyingCap = Math.max(0, Math.round(adjustedGrossTotalIncome * 0.1));

  switch (deductions.donationCategory) {
    case '100-no-limit':
      return { eligible: amount };
    case '50-no-limit':
      return { eligible: Math.round(amount * 0.5) };
    case '100-with-limit':
      return {
        eligible: Math.min(amount, qualifyingCap),
        note: 'Section 80G donation capped at 10% of Adjusted Gross Total Income.',
      };
    case '50-with-limit':
      return {
        eligible: Math.round(Math.min(amount, qualifyingCap) * 0.5),
        note: 'Section 80G donation calculated at 50% after 10% Adjusted Gross Total Income limit.',
      };
    case 'ineligible':
    default:
      return {
        eligible: 0,
        note: 'Donation marked as ineligible; ₹0 claimed under Section 80G.',
      };
  }
}

export function calculateSection80TTA(
  deductions: DeductionDetailsForm,
  income: IncomeDetailsForm
): {
  eligible: number;
  note?: string;
} {
  const declaredSavings = toIntegerRupees(income.savingsAccountInterest);
  const entered80TTA = toIntegerRupees(deductions.savingsInterest80TTA);
  const baseSavings = entered80TTA > 0 ? entered80TTA : 0;

  if (baseSavings <= 0) return { eligible: 0 };

  if (
    income.residentialStatus === 'resident' &&
    income.taxpayerCategory !== 'individual'
  ) {
    return {
      eligible: 0,
      note: 'For resident senior citizens (60+), Section 80TTB applies instead of Section 80TTA.',
    };
  }

  const bounded =
    declaredSavings > 0 ? Math.min(baseSavings, declaredSavings) : baseSavings;
  const eligible = Math.min(bounded, STATUTORY_LIMITS_FY_2025_26.section80TTAMax);

  return { eligible };
}

export function calculateSection24b(
  deductions: DeductionDetailsForm,
  rentalIncome: number,
  regime: 'old' | 'new'
): {
  selfOccupied: number;
  letOutOffset: number;
  letOutLossSetOff: number;
  total: number;
  note?: string;
} {
  const interest = toIntegerRupees(deductions.homeLoanInterest);
  if (interest <= 0) {
    return { selfOccupied: 0, letOutOffset: 0, letOutLossSetOff: 0, total: 0 };
  }

  if (deductions.propertyType === 'self-occupied') {
    if (regime === 'new') {
      return {
        selfOccupied: 0,
        letOutOffset: 0,
        letOutLossSetOff: 0,
        total: 0,
        note: 'Section 24(b) interest for self-occupied property is not allowed under the New Tax Regime.',
      };
    }
    const capped = Math.min(interest, STATUTORY_LIMITS_FY_2025_26.section24bSelfOccupiedMax);
    return {
      selfOccupied: capped,
      letOutOffset: 0,
      letOutLossSetOff: 0,
      total: capped,
    };
  }

  // Let-out property
  const offsetAgainstRent = Math.min(interest, rentalIncome);
  const remainingLoss = Math.max(0, interest - offsetAgainstRent);

  if (regime === 'new') {
    return {
      selfOccupied: 0,
      letOutOffset: offsetAgainstRent,
      letOutLossSetOff: 0,
      total: offsetAgainstRent,
      note:
        remainingLoss > 0
          ? 'Under the New Tax Regime, house property loss cannot be set off against other heads of income.'
          : undefined,
    };
  }

  const lossSetOff = Math.min(
    remainingLoss,
    STATUTORY_LIMITS_FY_2025_26.housePropertyLossSetOffMax
  );
  return {
    selfOccupied: 0,
    letOutOffset: offsetAgainstRent,
    letOutLossSetOff: lossSetOff,
    total: offsetAgainstRent + lossSetOff,
    note:
      remainingLoss > STATUTORY_LIMITS_FY_2025_26.housePropertyLossSetOffMax
        ? 'House property loss set-off against other income heads is capped at ₹2,00,000 per year.'
        : undefined,
  };
}
