import {
  DeductionDetailsForm,
  FinancialYear,
  IncomeDetailsForm,
  TaxpayerCategory,
} from '../types/tax';
import { parseNumericString } from './formatters';
import { STATUTORY_LIMITS_FY_2025_26 } from './taxSlabs';

/**
 * Determines taxpayer age at the end of the relevant Financial Year.
 * Per CBDT Circular 28/2016, a person born on 1 April completes that age on
 * 31 March of the Financial Year, so we evaluate against (FY end year)-04-01.
 */
export function calculateAgeForFinancialYear(
  dateOfBirth: string,
  financialYear: FinancialYear
): number | null {
  if (!dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = dateOfBirth.split('-');
  const birthYear = Number(yearStr);
  const birthMonth = Number(monthStr);
  const birthDay = Number(dayStr);

  if (
    !Number.isInteger(birthYear) ||
    !Number.isInteger(birthMonth) ||
    !Number.isInteger(birthDay) ||
    birthMonth < 1 ||
    birthMonth > 12 ||
    birthDay < 1 ||
    birthDay > 31
  ) {
    return null;
  }

  const fyEndYear = financialYear === '2025-26' ? 2026 : 2025;
  let age = fyEndYear - birthYear;
  // Evaluate as of April 1 of fyEndYear (accounts for CBDT 1 April birthday rule).
  if (birthMonth > 4 || (birthMonth === 4 && birthDay > 1)) {
    age -= 1;
  }

  if (age < 0 || age > 125) {
    return null;
  }
  return age;
}

export function getTaxpayerCategoryFromAge(age: number): TaxpayerCategory {
  if (age >= 80) return 'super-senior';
  if (age >= 60) return 'senior';
  return 'individual';
}

export function getTaxpayerCategoryLabel(category: TaxpayerCategory): string {
  switch (category) {
    case 'super-senior':
      return 'Super Senior Citizen (80 years and above)';
    case 'senior':
      return 'Senior Citizen (60–79 years)';
    default:
      return 'Individual (Below 60 years)';
  }
}

export function validateNonNegativeCurrency(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('-')) {
    return 'Amount cannot be negative.';
  }
  if (/[^0-9.,]/.test(trimmed)) {
    return 'Enter a valid numeric amount.';
  }
  const num = parseNumericString(trimmed);
  if (!Number.isFinite(num) || num < 0) {
    return 'Enter a valid non-negative amount.';
  }
  return null;
}

export function validatePersonalInfo(
  income: IncomeDetailsForm
): Partial<Record<keyof IncomeDetailsForm, string>> {
  const errors: Partial<Record<keyof IncomeDetailsForm, string>> = {};

  if (!income.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  }

  if (income.dateOfBirth) {
    const computedAge = calculateAgeForFinancialYear(
      income.dateOfBirth,
      income.financialYear
    );
    if (computedAge === null || computedAge < 18 || computedAge > 110) {
      errors.dateOfBirth = 'Enter a valid date of birth (age 18–110 for the selected FY).';
    }
  }

  if (income.age.trim()) {
    const ageNum = Number(income.age);
    if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 110) {
      errors.age = 'Age must be a whole number between 18 and 110.';
    }
  } else if (!income.dateOfBirth) {
    errors.age = 'Enter either Date of Birth or Age.';
  }

  return errors;
}

export function validateSalaryIncome(
  income: IncomeDetailsForm
): Partial<Record<keyof IncomeDetailsForm, string>> {
  const errors: Partial<Record<keyof IncomeDetailsForm, string>> = {};
  const fields: (keyof IncomeDetailsForm)[] = [
    'basicSalary',
    'dearnessAllowance',
    'hra',
    'specialAllowance',
    'otherSalaryComponents',
    'annualBonus',
    'otherSalaryIncome',
  ];
  for (const field of fields) {
    const err = validateNonNegativeCurrency(String(income[field]));
    if (err) errors[field] = err;
  }
  return errors;
}

export function validateOtherIncome(
  income: IncomeDetailsForm
): Partial<Record<keyof IncomeDetailsForm, string>> {
  const errors: Partial<Record<keyof IncomeDetailsForm, string>> = {};
  const fields: (keyof IncomeDetailsForm)[] = [
    'interestIncome',
    'savingsAccountInterest',
    'fixedDepositInterest',
    'recurringDepositInterest',
    'rentalIncome',
    'businessIncome',
    'professionalIncome',
    'capitalGains',
    'dividendIncome',
    'otherIncome',
  ];
  for (const field of fields) {
    const err = validateNonNegativeCurrency(String(income[field]));
    if (err) errors[field] = err;
  }
  return errors;
}

export function validateDeductions(
  deductions: DeductionDetailsForm,
  income: IncomeDetailsForm
): Partial<Record<keyof DeductionDetailsForm, string>> {
  const errors: Partial<Record<keyof DeductionDetailsForm, string>> = {};
  const fields: (keyof DeductionDetailsForm)[] = [
    'epf',
    'ppf',
    'lifeInsurance',
    'elss',
    'tuitionFees',
    'housingLoanPrincipal',
    'other80C',
    'selfFamilyHealthInsurance',
    'parentsHealthInsurance',
    'preventiveHealthCheckup',
    'educationLoanInterest',
    'donationAmount',
    'savingsInterest80TTA',
    'homeLoanInterest',
    'hraReceivedAnnual',
    'hraBasicSalaryAnnual',
    'hraEligibleDAAnnual',
    'actualRentPaid',
  ];

  for (const field of fields) {
    const err = validateNonNegativeCurrency(String(deductions[field]));
    if (err) errors[field] = err;
  }

  if (deductions.rentMonths.trim()) {
    const months = Number(deductions.rentMonths);
    if (!Number.isInteger(months) || months < 0 || months > 12) {
      errors.rentMonths = 'Rent period must be between 0 and 12 months.';
    }
  }

  const enteredHraInDeduction = parseNumericString(deductions.hraReceivedAnnual);
  const salaryHra = parseNumericString(income.hra);
  if (salaryHra > 0 && enteredHraInDeduction > salaryHra) {
    errors.hraReceivedAnnual =
      'HRA claimed cannot exceed the HRA received in Salary Income.';
  }

  const entered80TTA = parseNumericString(deductions.savingsInterest80TTA);
  const salarySavings = parseNumericString(income.savingsAccountInterest);
  if (salarySavings > 0 && entered80TTA > salarySavings) {
    errors.savingsInterest80TTA =
      'Section 80TTA claim cannot exceed declared Savings Account Interest.';
  }

  return errors;
}

export function getDeductionLimitNotices(
  deductions: DeductionDetailsForm
): string[] {
  const notices: string[] = [];

  const total80C =
    parseNumericString(deductions.epf) +
    parseNumericString(deductions.ppf) +
    parseNumericString(deductions.lifeInsurance) +
    parseNumericString(deductions.elss) +
    parseNumericString(deductions.tuitionFees) +
    parseNumericString(deductions.housingLoanPrincipal) +
    parseNumericString(deductions.other80C);

  if (total80C > STATUTORY_LIMITS_FY_2025_26.section80CMax) {
    notices.push(
      'Section 80C entries exceed ₹1,50,000. Only ₹1,50,000 will be allowed under the Old Tax Regime.'
    );
  }

  const preventive = parseNumericString(deductions.preventiveHealthCheckup);
  if (preventive > STATUTORY_LIMITS_FY_2025_26.section80DPreventiveSubLimit) {
    notices.push(
      'Preventive health check-up is capped at ₹5,000 within the overall Section 80D limit.'
    );
  }

  const tta = parseNumericString(deductions.savingsInterest80TTA);
  if (tta > STATUTORY_LIMITS_FY_2025_26.section80TTAMax) {
    notices.push(
      'Section 80TTA deduction is capped at ₹10,000 for eligible resident individuals below 60.'
    );
  }

  const homeLoanInterest = parseNumericString(deductions.homeLoanInterest);
  if (
    deductions.propertyType === 'self-occupied' &&
    homeLoanInterest > STATUTORY_LIMITS_FY_2025_26.section24bSelfOccupiedMax
  ) {
    notices.push(
      'Section 24(b) self-occupied home loan interest is capped at ₹2,00,000 under the Old Tax Regime.'
    );
  }

  return notices;
}
