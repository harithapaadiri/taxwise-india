import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyDeductionForm } from '../services/deductionService';
import { createEmptyIncomeForm } from '../services/incomeService';
import { generateTaxRecommendations } from '../services/recommendationService';
import { buildRegimeComparisonAnalysis } from '../services/regimeComparisonService';
import {
  analyseTaxOptimisation,
  runOptimisationSimulation,
} from '../services/taxOptimisationService';
import { buildOptimisationReport } from '../services/taxReportService';
import { createEmptySimulation } from '../utils/optimisationValidator';

test('1. Old Regime lower than New Regime with heavy eligible deductions', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    fullName: 'Priya',
    age: '34',
    basicSalary: '1200000',
    hra: '400000',
    specialAllowance: '400000',
  };
  const deductions = {
    ...createEmptyDeductionForm(),
    epf: '150000',
    selfFamilyHealthInsurance: '25000',
    parentsHealthInsurance: '50000',
    parentsAreSenior: true,
    homeLoanInterest: '200000',
    propertyType: 'self-occupied' as const,
    actualRentPaid: '480000',
    cityType: 'metro' as const,
    rentMonths: '12',
  };

  // Gross salary = 20L
  // Old: HRA min(4L, 4.8L-1.2L=3.6L, 6L)=3.6L, Std 50k, 24b 2L, 80C 1.5L, 80D 75k -> taxable = 20L - 8.35L = 11.65L
  // Old tax = 112.5k + 165k*30% (49.5k) = 162k * 1.04 = 1,68,480
  // New: Std 75k -> taxable = 19.25L -> tax = 20k + 40k + 60k + 325k*20% (65k) = 185k * 1.04 = 1,92,400
  const analysis = buildRegimeComparisonAnalysis(income, deductions);
  assert.equal(analysis.isValid, true);
  assert.equal(analysis.comparison?.lowerTaxRegime, 'old');
  assert.equal(analysis.comparison?.oldRegime.totalTaxLiability, 168_480);
  assert.equal(analysis.comparison?.newRegime.totalTaxLiability, 192_400);
  assert.equal(analysis.comparison?.difference, 23_920);
});

test('2. New Regime lower than Old Regime with minimal deductions', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    fullName: 'Rohan',
    age: '29',
    basicSalary: '1500000',
  };
  const deductions = createEmptyDeductionForm();
  const analysis = buildRegimeComparisonAnalysis(income, deductions);

  assert.equal(analysis.comparison?.lowerTaxRegime, 'new');
  assert.ok(analysis.recommendationHeadline.includes('New Tax Regime'));
});

test('3. Equal tax liability reported transparently when both regimes yield ₹0', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    fullName: 'Meera',
    age: '25',
    otherIncome: '400000',
  };
  const analysis = buildRegimeComparisonAnalysis(income, createEmptyDeductionForm());
  assert.equal(analysis.comparison?.lowerTaxRegime, 'equal');
  assert.equal(
    analysis.recommendationHeadline,
    'Both tax regimes have the same calculated tax liability.'
  );
});

test('4. Missing financial information blocks regime recommendation', () => {
  const analysis = buildRegimeComparisonAnalysis(
    createEmptyIncomeForm('2025-26'),
    createEmptyDeductionForm()
  );
  assert.equal(analysis.isValid, false);
  assert.equal(analysis.comparison, null);
  assert.deepEqual(
    generateTaxRecommendations(
      createEmptyIncomeForm('2025-26'),
      createEmptyDeductionForm()
    ),
    []
  );
});

test('5. Unused Section 80C capacity and 80D headroom are identified accurately', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1600000',
    savingsAccountInterest: '12000',
  };
  const deductions = {
    ...createEmptyDeductionForm(),
    ppf: '50000',
  };
  const opt = analyseTaxOptimisation(income, deductions);
  const opp80C = opt.opportunities.find((o) => o.id === 'opp-80c');
  const opp80D = opt.opportunities.find((o) => o.id === 'opp-80d');
  const opp80TTA = opt.opportunities.find((o) => o.id === 'opp-80tta');

  assert.equal(opp80C?.remainingCapacity, 100_000);
  assert.ok((opp80C?.estimatedOldTaxImpact ?? 0) > 0);
  assert.equal(opp80D?.remainingCapacity, 50_000);
  assert.equal(opp80TTA?.remainingCapacity, 10_000);
});

test('6. Tax optimisation simulation does not mutate original inputs and computes exact delta', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1800000',
  };
  const deductions = {
    ...createEmptyDeductionForm(),
    ppf: '50000',
  };
  const sim = {
    ...createEmptySimulation(),
    additional80C: '100000',
  };

  const outcome = runOptimisationSimulation(income, deductions, sim);
  // Original untouched
  assert.equal(deductions.ppf, '50000');
  assert.equal(deductions.other80C, '');
  // Under Old Regime, 1,00,000 extra 80C in 30% bracket saves ₹30,000 + 4% cess = ₹31,200
  assert.equal(outcome.additionalAmountEntered, 100_000);
  assert.equal(outcome.oldTaxSaved, 31_200);
  // Under New Regime, 80C produces ₹0 savings
  assert.equal(outcome.newTaxSaved, 0);
});

test('7. Maximum Section 80C cap flags excess entries and gives ₹0 remaining capacity', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1500000',
  };
  const deductions = {
    ...createEmptyDeductionForm(),
    ppf: '100000',
    elss: '80000',
  };
  const opt = analyseTaxOptimisation(income, deductions);
  const flag = opt.dataQualityFlags.find((f) => f.id === 'flag-80c-cap');
  assert.ok(flag);
  const opp80C = opt.opportunities.find((o) => o.id === 'opp-80c');
  assert.equal(opp80C, undefined);
});

test('8. HRA received without rent paid triggers data-quality reminder', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '900000',
    hra: '250000',
  };
  const opt = analyseTaxOptimisation(income, createEmptyDeductionForm());
  assert.ok(opt.dataQualityFlags.some((f) => f.id === 'flag-hra-rent'));
});

test('9. Special-rate capital gains remain excluded and flagged in comparison & report', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    basicSalary: '1400000',
    capitalGains: '300000',
  };
  const report = buildOptimisationReport(income, createEmptyDeductionForm());
  assert.equal(report.comparisonAnalysis.comparison?.lowerTaxRegime, 'incomparable');
  assert.equal(
    report.optimisationAnalysis.comparison.incomeSummary.specialRateIncome,
    300_000
  );
  assert.ok(
    report.optimisationAnalysis.dataQualityFlags.some(
      (f) => f.id === 'flag-special-rate'
    )
  );
});

test('10. Senior citizen (60+) is not offered Section 80TTA', () => {
  const income = {
    ...createEmptyIncomeForm('2025-26'),
    taxpayerCategory: 'senior' as const,
    otherIncome: '1200000',
    savingsAccountInterest: '15000',
  };
  const opt = analyseTaxOptimisation(income, createEmptyDeductionForm());
  const item80TTA = opt.eligibilityItems.find((i) => i.id === '80tta');
  assert.equal(item80TTA?.eligibleUnderOld, false);
  assert.equal(opt.opportunities.find((o) => o.id === 'opp-80tta'), undefined);
});
