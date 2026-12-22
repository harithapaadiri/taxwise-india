import { DeductionDetailsForm, IncomeDetailsForm } from '../types/tax';
import { formatINR } from '../utils/formatters';
import { hasAnyIncomeEntered } from './incomeService';
import { analyseTaxOptimisation } from './taxOptimisationService';

export interface TaxRecommendation {
  id: string;
  section: string;
  headline: string;
  explanation: string;
  eligibilityConditions: string;
  potentialImpact: string;
  documentation: string;
}

export function generateTaxRecommendations(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): TaxRecommendation[] {
  if (!hasAnyIncomeEntered(income)) {
    return [];
  }

  const analysis = analyseTaxOptimisation(income, deductions);
  const comp = analysis.comparison;
  const recommendations: TaxRecommendation[] = [];

  // Primary regime recommendation
  if (comp.lowerTaxRegime === 'new') {
    recommendations.push({
      id: 'rec-regime-new',
      section: 'Regime Selection (u/s 115BAC)',
      headline:
        'Based on your current financial details, the New Tax Regime has a lower calculated tax liability.',
      explanation: `New Tax Regime estimates ${formatINR(
        comp.newRegime.totalTaxLiability
      )} compared to ${formatINR(
        comp.oldRegime.totalTaxLiability
      )} under the Old Tax Regime — a difference of ${formatINR(
        comp.difference
      )}.`,
      eligibilityConditions:
        'Applies to FY 2025–26 individual taxpayers with normal-rate income.',
      potentialImpact: `Lower calculated tax by ${formatINR(comp.difference)}.`,
      documentation: 'No Chapter VI-A investment proofs required under New Tax Regime.',
    });
  } else if (comp.lowerTaxRegime === 'old') {
    recommendations.push({
      id: 'rec-regime-old',
      section: 'Regime Selection (Old Regime)',
      headline:
        'Based on your current financial details, the Old Tax Regime has a lower calculated tax liability.',
      explanation: `Your eligible exemptions and deductions make Old Tax Regime (${formatINR(
        comp.oldRegime.totalTaxLiability
      )}) lower than New Tax Regime (${formatINR(
        comp.newRegime.totalTaxLiability
      )}) by ${formatINR(comp.difference)}.`,
      eligibilityConditions:
        'Requires valid documentation supporting all claimed exemptions and deductions.',
      potentialImpact: `Lower calculated tax by ${formatINR(comp.difference)}.`,
      documentation: 'Retain Form 16, rent receipts, insurance, and investment proofs.',
    });
  } else if (comp.lowerTaxRegime === 'equal') {
    recommendations.push({
      id: 'rec-regime-equal',
      section: 'Regime Selection',
      headline: 'Both tax regimes have the same calculated tax liability.',
      explanation: `Both Old and New Tax Regimes estimate ${formatINR(
        comp.oldRegime.totalTaxLiability
      )}. The New Tax Regime typically involves simpler compliance with fewer proofs to track.`,
      eligibilityConditions: 'Applies based on current declared values.',
      potentialImpact: 'No tax difference under current figures.',
      documentation: 'Standard income statements (Form 16 / AIS / Form 26AS).',
    });
  }

  // Deduction-specific recommendations from verified opportunities
  for (const opp of analysis.opportunities) {
    if (opp.id === 'opp-80c' && opp.remainingCapacity) {
      recommendations.push({
        id: 'rec-80c',
        section: 'Section 80C',
        headline:
          'You have unused eligible Section 80C deduction capacity. Review your existing qualifying investments before considering any additional investment.',
        explanation: `Current eligible 80C total is ${formatINR(
          opp.currentEligible
        )} out of ₹1,50,000, leaving ${formatINR(
          opp.remainingCapacity
        )} unused under the Old Tax Regime.`,
        eligibilityConditions: opp.conditions,
        potentialImpact:
          opp.estimatedOldTaxImpact > 0
            ? `Up to ${formatINR(
                opp.estimatedOldTaxImpact
              )} lower tax under the Old Tax Regime (not guaranteed; depends on regime chosen).`
            : 'No current tax reduction based on your present slab/rebate position.',
        documentation: opp.documentation,
      });
    }

    if (opp.id === 'opp-80d' && opp.remainingCapacity) {
      recommendations.push({
        id: 'rec-80d',
        section: 'Section 80D',
        headline:
          'Your eligible health insurance expenses may qualify for Section 80D deduction under the Old Tax Regime. Verify your premium details and eligibility.',
        explanation: `Current eligible 80D deduction is ${formatINR(
          opp.currentEligible
        )} against a combined cap of ${formatINR(
          opp.statutoryLimit ?? 0
        )}.`,
        eligibilityConditions: opp.conditions,
        potentialImpact:
          opp.estimatedOldTaxImpact > 0
            ? `Up to ${formatINR(
                opp.estimatedOldTaxImpact
              )} lower tax under the Old Tax Regime if you already incur or plan suitable coverage.`
            : 'No current tax impact under your present rebate/slab position.',
        documentation: opp.documentation,
      });
    }

    if (opp.id === 'opp-80tta' && opp.remainingCapacity) {
      recommendations.push({
        id: 'rec-80tta',
        section: 'Section 80TTA',
        headline:
          'You have declared savings bank interest that has not yet been fully claimed under Section 80TTA.',
        explanation: `Only ${formatINR(
          opp.currentEligible
        )} is claimed out of eligible savings interest up to ₹10,000.`,
        eligibilityConditions: opp.conditions,
        potentialImpact:
          opp.estimatedOldTaxImpact > 0
            ? `Potential ${formatINR(
                opp.estimatedOldTaxImpact
              )} reduction under the Old Tax Regime without any extra spending.`
            : 'No tax change under current rebate/slab position.',
        documentation: opp.documentation,
      });
    }
  }

  return recommendations;
}
