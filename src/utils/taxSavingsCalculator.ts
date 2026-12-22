import { DeductionDetailsForm, IncomeDetailsForm } from '../types/tax';
import { compareTaxRegimes } from '../services/taxCalculationService';

/**
 * Recalculates complete tax liability before and after a hypothetical deduction adjustment.
 * Never estimates tax savings with a flat assumed slab rate.
 */
export function calculateMarginalTaxImpact(
  baseIncome: IncomeDetailsForm,
  baseDeductions: DeductionDetailsForm,
  adjustments: Partial<DeductionDetailsForm>
): {
  oldTaxDelta: number; // positive means tax saved under Old Regime
  newTaxDelta: number; // positive means tax saved under New Regime
  bestRegimeTaxDelta: number;
  baseOldTax: number;
  adjustedOldTax: number;
  baseNewTax: number;
  adjustedNewTax: number;
} {
  const baseResult = compareTaxRegimes(baseIncome, baseDeductions);
  const adjustedResult = compareTaxRegimes(baseIncome, {
    ...baseDeductions,
    ...adjustments,
  });

  const baseOldTax = baseResult.oldRegime.totalTaxLiability;
  const adjustedOldTax = adjustedResult.oldRegime.totalTaxLiability;
  const baseNewTax = baseResult.newRegime.totalTaxLiability;
  const adjustedNewTax = adjustedResult.newRegime.totalTaxLiability;

  const baseBest = Math.min(baseOldTax, baseNewTax);
  const adjustedBest = Math.min(adjustedOldTax, adjustedNewTax);

  return {
    oldTaxDelta: Math.max(0, baseOldTax - adjustedOldTax),
    newTaxDelta: Math.max(0, baseNewTax - adjustedNewTax),
    bestRegimeTaxDelta: Math.max(0, baseBest - adjustedBest),
    baseOldTax,
    adjustedOldTax,
    baseNewTax,
    adjustedNewTax,
  };
}
