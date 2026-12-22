import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyDeductionForm } from '../services/deductionService';
import { createEmptyIncomeForm } from '../services/incomeService';
import {
  calculateHealthAndEducationCess,
  calculateNewRegimeTax,
  calculateOldRegimeTax,
  calculateTaxRebate,
  compareTaxRegimes,
} from '../services/taxCalculationService';
import {
  calculateAgeForFinancialYear,
  getTaxpayerCategoryFromAge,
} from '../utils/taxValidation';

test('1. Income below basic exemption limit results in zero tax under both regimes', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '200000' };
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(income, deductions);
  const newRes = calculateNewRegimeTax(income, deductions);

  assert.equal(oldRes.totalTaxLiability, 0);
  assert.equal(newRes.totalTaxLiability, 0);
});

test('2. Income exactly at basic exemption limit (₹2.5L Old / ₹4L New) is zero tax', () => {
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(
    { ...createEmptyIncomeForm('2025-26'), otherIncome: '250000' },
    deductions
  );
  assert.equal(oldRes.taxBeforeRebate, 0);
  assert.equal(oldRes.totalTaxLiability, 0);

  const newRes = calculateNewRegimeTax(
    { ...createEmptyIncomeForm('2025-26'), otherIncome: '400000' },
    deductions
  );
  assert.equal(newRes.taxBeforeRebate, 0);
  assert.equal(newRes.totalTaxLiability, 0);
});

test('3. Income just above basic exemption slab (₹2,51,000 Non-Resident Old / ₹4,01,000 NR New)', () => {
  const deductions = createEmptyDeductionForm();

  // Using Non-Resident so 87A rebate does not mask slab arithmetic
  const oldNR = calculateOldRegimeTax(
    {
      ...createEmptyIncomeForm('2025-26'),
      residentialStatus: 'non-resident',
      otherIncome: '251000',
    },
    deductions
  );
  // 5% of ₹1,000 = ₹50; cess 4% of ₹50 = ₹2; total = ₹52
  assert.equal(oldNR.taxBeforeRebate, 50);
  assert.equal(oldNR.rebate87A, 0);
  assert.equal(oldNR.healthAndEducationCess, 2);
  assert.equal(oldNR.totalTaxLiability, 52);

  const newNR = calculateNewRegimeTax(
    {
      ...createEmptyIncomeForm('2025-26'),
      residentialStatus: 'non-resident',
      otherIncome: '401000',
    },
    deductions
  );
  // 5% of ₹1,000 = ₹50; cess ₹2; total = ₹52
  assert.equal(newNR.taxBeforeRebate, 50);
  assert.equal(newNR.rebate87A, 0);
  assert.equal(newNR.totalTaxLiability, 52);
});

test('4. Resident income of ₹5,00,000 receives full Section 87A rebate under both regimes', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '500000' };
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(income, deductions);
  // Old: 5% of 2,50,000 = 12,500; rebate = 12,500; final = 0
  assert.equal(oldRes.taxBeforeRebate, 12_500);
  assert.equal(oldRes.rebate87A, 12_500);
  assert.equal(oldRes.totalTaxLiability, 0);

  const newRes = calculateNewRegimeTax(income, deductions);
  // New: 5% of 1,00,000 = 5,000; rebate = 5,000; final = 0
  assert.equal(newRes.taxBeforeRebate, 5_000);
  assert.equal(newRes.rebate87A, 5_000);
  assert.equal(newRes.totalTaxLiability, 0);
});

test('5. Resident non-salaried income of ₹10,00,000 matches verified slabs', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '1000000' };
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(income, deductions);
  // Old: 0 (2.5L) + 12,500 (2.5L-5L @5%) + 1,00,000 (5L-10L @20%) = 1,12,500
  // Cess 4% = 4,500; Total = 1,17,000
  assert.equal(oldRes.taxBeforeRebate, 112_500);
  assert.equal(oldRes.rebate87A, 0);
  assert.equal(oldRes.healthAndEducationCess, 4_500);
  assert.equal(oldRes.totalTaxLiability, 117_000);

  const newRes = calculateNewRegimeTax(income, deductions);
  // New: 0 (4L) + 20,000 (4L-8L @5%) + 20,000 (8L-10L @10%) = 40,000
  // Full 87A rebate since ≤ ₹12L -> ₹0
  assert.equal(newRes.taxBeforeRebate, 40_000);
  assert.equal(newRes.rebate87A, 40_000);
  assert.equal(newRes.totalTaxLiability, 0);
});

test('6. Resident non-salaried income of ₹12,00,000 pays ₹0 under New Tax Regime (u/s 87A)', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '1200000' };
  const deductions = createEmptyDeductionForm();

  const newRes = calculateNewRegimeTax(income, deductions);
  // 0 (0-4L) + 20,000 (4-8L) + 40,000 (8-12L) = 60,000; rebate = 60,000 -> 0
  assert.equal(newRes.taxBeforeRebate, 60_000);
  assert.equal(newRes.rebate87A, 60_000);
  assert.equal(newRes.totalTaxLiability, 0);
});

test('7. Salaried income of ₹12,75,000 under New Tax Regime pays ₹0 after ₹75,000 standard deduction', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), basicSalary: '1275000' };
  const deductions = createEmptyDeductionForm();

  const newRes = calculateNewRegimeTax(income, deductions);
  assert.equal(newRes.standardDeduction, 75_000);
  assert.equal(newRes.taxableIncome, 1_200_000);
  assert.equal(newRes.taxBeforeRebate, 60_000);
  assert.equal(newRes.rebate87A, 60_000);
  assert.equal(newRes.totalTaxLiability, 0);
});

test('8. Resident Senior Citizen (60–79) under Old Tax Regime gets ₹3L basic exemption', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    taxpayerCategory: 'senior' as const,
    otherIncome: '1000000',
  };
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(income, deductions);
  // 0 (0-3L) + 10,000 (3-5L @5%) + 1,00,000 (5-10L @20%) = 1,10,000; cess 4,400; total 1,14,400
  assert.equal(oldRes.taxBeforeRebate, 110_000);
  assert.equal(oldRes.healthAndEducationCess, 4_400);
  assert.equal(oldRes.totalTaxLiability, 114_400);
});

test('9. Resident Super Senior Citizen (80+) under Old Tax Regime gets ₹5L basic exemption', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    taxpayerCategory: 'super-senior' as const,
    otherIncome: '1000000',
  };
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(income, deductions);
  // 0 (0-5L) + 1,00,000 (5-10L @20%) = 1,00,000; cess 4,000; total 1,04,000
  assert.equal(oldRes.taxBeforeRebate, 100_000);
  assert.equal(oldRes.healthAndEducationCess, 4_000);
  assert.equal(oldRes.totalTaxLiability, 104_000);
});

test('10. Old Tax Regime applies ₹1.5L cap on 80C, 80D, 80E, 80TTA, and HRA exemption', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1000000',
    hra: '300000',
    specialAllowance: '200000',
    savingsAccountInterest: '15000',
  };
  const deductions = {
    ...createEmptyDeductionForm(),
    ppf: '100000',
    elss: '100000', // Total 80C = 2L -> capped at 1.5L
    selfFamilyHealthInsurance: '20000',
    preventiveHealthCheckup: '6000', // capped at 5k within 25k self cap -> total self = 25,000
    educationLoanInterest: '40000',
    educationLoanWithinEligiblePeriod: true,
    savingsInterest80TTA: '15000', // capped at 10,000
    hraReceivedAnnual: '300000',
    hraBasicSalaryAnnual: '1000000',
    actualRentPaid: '360000',
    cityType: 'metro' as const,
    rentMonths: '12',
  };

  const oldRes = calculateOldRegimeTax(income, deductions);
  // HRA limbs: 300k actual | 360k - 100k = 260k | 500k (50% metro) -> exemption = 260,000
  assert.equal(oldRes.hraExemption, 260_000);
  assert.equal(oldRes.standardDeduction, 50_000);
  assert.equal(oldRes.deductions.section80C, 150_000);
  assert.equal(oldRes.deductions.section80D, 25_000);
  assert.equal(oldRes.deductions.section80E, 40_000);
  assert.equal(oldRes.deductions.section80TTA, 10_000);
  assert.equal(oldRes.deductions.chapterVIATotal, 225_000);
});

test('11. New Tax Regime ignores 80C, 80D, 80E, 80G, 80TTA, HRA, and self-occupied 24(b)', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1500000',
    hra: '300000',
  };
  const deductions = {
    ...createEmptyDeductionForm(),
    ppf: '150000',
    selfFamilyHealthInsurance: '25000',
    educationLoanInterest: '50000',
    homeLoanInterest: '200000',
    propertyType: 'self-occupied' as const,
    actualRentPaid: '360000',
    cityType: 'metro' as const,
  };

  const newRes = calculateNewRegimeTax(income, deductions);
  assert.equal(newRes.hraExemption, 0);
  assert.equal(newRes.standardDeduction, 75_000);
  assert.equal(newRes.deductions.chapterVIATotal, 0);
  assert.equal(newRes.deductions.section24bTotal, 0);
  // Gross salary = 18L, taxable = 18L - 75k = 17,25,000
  assert.equal(newRes.taxableIncome, 1_725_000);
});

test('12. Section 87A rebate excludes Non-Residents', () => {
  const oldNR = calculateTaxRebate(500_000, 12_500, 'old', 'non-resident');
  const newNR = calculateTaxRebate(1_200_000, 60_000, 'new', 'non-resident');
  assert.equal(oldNR.rebate, 0);
  assert.equal(newNR.rebate, 0);
});

test('13. New Tax Regime Section 87A Marginal Relief at taxable income ₹12,10,000', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '1210000' };
  const deductions = createEmptyDeductionForm();

  const newRes = calculateNewRegimeTax(income, deductions);
  // Slab tax: 60,000 + 15% of 10,000 = 61,500
  // Excess over ₹12L = 10,000 -> marginal relief = 51,500 -> tax after relief = 10,000
  // Cess 4% = 400 -> Total = 10,400
  assert.equal(newRes.taxBeforeRebate, 61_500);
  assert.equal(newRes.rebateMarginalRelief, 51_500);
  assert.equal(newRes.taxAfterRebate, 10_000);
  assert.equal(newRes.healthAndEducationCess, 400);
  assert.equal(newRes.totalTaxLiability, 10_400);
});

test('14. Health and Education Cess is exactly 4% of tax plus surcharge', () => {
  assert.equal(calculateHealthAndEducationCess(100_000), 4_000);
  assert.equal(calculateHealthAndEducationCess(1_250_000), 50_000);
  assert.equal(calculateHealthAndEducationCess(0), 0);
});

test('15. High-income surcharge and marginal relief just above ₹50,00,000 (New Regime)', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '5010000' };
  const deductions = createEmptyDeductionForm();

  const newRes = calculateNewRegimeTax(income, deductions);
  // Tax at ₹50L: 0 + 20k + 40k + 60k + 80k + 100k + (26L * 30% = 7,80,000) = 10,80,000
  // Tax at ₹50,10,000: 10,80,000 + 3,000 = 10,83,000
  // Raw 10% surcharge: 1,08,300 -> total before relief = 11,91,300
  // Max payable with marginal relief = 10,80,000 + 10,000 = 10,90,000
  // Effective surcharge = 10,90,000 - 10,83,000 = 7,000
  // Cess 4% of 10,90,000 = 43,600 -> Total = 11,33,600
  assert.equal(newRes.taxBeforeRebate, 1_083_000);
  assert.equal(newRes.surchargeRatePercent, 10);
  assert.equal(newRes.surchargeBeforeRelief, 108_300);
  assert.equal(newRes.surcharge, 7_000);
  assert.equal(newRes.healthAndEducationCess, 43_600);
  assert.equal(newRes.totalTaxLiability, 1_133_600);
});

test('16. Capital gains are segregated as special-rate income and flagged incomparable', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1000000',
    capitalGains: '200000',
  };
  const comp = compareTaxRegimes(income, createEmptyDeductionForm());
  assert.equal(comp.incomeSummary.hasSpecialRateIncome, true);
  assert.equal(comp.incomeSummary.specialRateIncome, 200_000);
  assert.equal(comp.lowerTaxRegime, 'incomparable');
  assert.ok(comp.warnings.length > 0);
});

test('17. CBDT DOB birthday rule on 1 April accurately classifies Senior & Super Senior', () => {
  assert.equal(calculateAgeForFinancialYear('1966-04-01', '2025-26'), 60);
  assert.equal(getTaxpayerCategoryFromAge(60), 'senior');
  assert.equal(calculateAgeForFinancialYear('1966-04-02', '2025-26'), 59);
  assert.equal(getTaxpayerCategoryFromAge(59), 'individual');
  assert.equal(calculateAgeForFinancialYear('1946-04-01', '2025-26'), 80);
  assert.equal(getTaxpayerCategoryFromAge(80), 'super-senior');
});

test('18. Old Regime ₹6 Cr surcharge applies 37% while New Regime caps at 25%', () => {
  const income = { ...createEmptyIncomeForm('2025-26'), otherIncome: '60000000' };
  const deductions = createEmptyDeductionForm();

  const oldRes = calculateOldRegimeTax(income, deductions);
  const newRes = calculateNewRegimeTax(income, deductions);

  assert.equal(oldRes.surchargeRatePercent, 37);
  assert.equal(newRes.surchargeRatePercent, 25);
});
