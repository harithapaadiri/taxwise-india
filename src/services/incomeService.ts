import { FinancialYear, IncomeDetailsForm } from '../types/tax';
import { parseNumericString } from '../utils/formatters';

export interface CategorisedIncome {
  grossSalary: number;
  normalOtherIncome: number;
  rentalIncome: number;
  savingsAccountInterest: number;
  specialRateIncome: number;
  dividendIncome: number;
  grossTotalBeforeExemptions: number;
  hasSpecialRateIncome: boolean;
}

export function toIntegerRupees(raw: string | number): number {
  const numeric = typeof raw === 'string' ? parseNumericString(raw) : raw;
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return Math.round(numeric);
}

export function createEmptyIncomeForm(
  financialYear: FinancialYear = '2025-26'
): IncomeDetailsForm {
  return {
    fullName: '',
    age: '',
    dateOfBirth: '',
    residentialStatus: 'resident',
    taxpayerCategory: 'individual',
    financialYear,
    basicSalary: '',
    dearnessAllowance: '',
    hra: '',
    specialAllowance: '',
    otherSalaryComponents: '',
    annualBonus: '',
    otherSalaryIncome: '',
    interestIncome: '',
    savingsAccountInterest: '',
    fixedDepositInterest: '',
    recurringDepositInterest: '',
    rentalIncome: '',
    businessIncome: '',
    professionalIncome: '',
    capitalGains: '',
    dividendIncome: '',
    otherIncome: '',
  };
}

export function calculateTotalSalary(income: IncomeDetailsForm): number {
  return (
    toIntegerRupees(income.basicSalary) +
    toIntegerRupees(income.dearnessAllowance) +
    toIntegerRupees(income.hra) +
    toIntegerRupees(income.specialAllowance) +
    toIntegerRupees(income.otherSalaryComponents) +
    toIntegerRupees(income.annualBonus) +
    toIntegerRupees(income.otherSalaryIncome)
  );
}

export function categoriseIncome(income: IncomeDetailsForm): CategorisedIncome {
  const grossSalary = calculateTotalSalary(income);

  const interestIncome = toIntegerRupees(income.interestIncome);
  const savingsAccountInterest = toIntegerRupees(income.savingsAccountInterest);
  const fixedDepositInterest = toIntegerRupees(income.fixedDepositInterest);
  const recurringDepositInterest = toIntegerRupees(income.recurringDepositInterest);
  const rentalIncome = toIntegerRupees(income.rentalIncome);
  const businessIncome = toIntegerRupees(income.businessIncome);
  const professionalIncome = toIntegerRupees(income.professionalIncome);
  const capitalGains = toIntegerRupees(income.capitalGains);
  const dividendIncome = toIntegerRupees(income.dividendIncome);
  const otherIncome = toIntegerRupees(income.otherIncome);

  const normalOtherIncome =
    interestIncome +
    savingsAccountInterest +
    fixedDepositInterest +
    recurringDepositInterest +
    rentalIncome +
    businessIncome +
    professionalIncome +
    dividendIncome +
    otherIncome;

  const specialRateIncome = capitalGains;

  return {
    grossSalary,
    normalOtherIncome,
    rentalIncome,
    savingsAccountInterest,
    specialRateIncome,
    dividendIncome,
    grossTotalBeforeExemptions: grossSalary + normalOtherIncome,
    hasSpecialRateIncome: specialRateIncome > 0,
  };
}

export function hasAnyIncomeEntered(income: IncomeDetailsForm): boolean {
  const c = categoriseIncome(income);
  return c.grossSalary > 0 || c.normalOtherIncome > 0 || c.specialRateIncome > 0;
}
