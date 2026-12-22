import { ResidentialStatus, TaxpayerCategory } from '../types/tax';

export interface TaxSlabDefinition {
  min: number; // inclusive upper bound starts after prev max
  max: number | null; // null means infinity
  rate: number; // decimal e.g. 0.05 for 5%
  label: string;
}

export interface SurchargeTier {
  threshold: number;
  rate: number;
}

export const STATUTORY_LIMITS_FY_2025_26 = {
  financialYear: '2025-26' as const,
  assessmentYear: '2026–27',
  oldRegimeStandardDeduction: 50_000,
  newRegimeStandardDeduction: 75_000,
  section80CMax: 150_000,
  section80DNonSeniorMax: 25_000,
  section80DSeniorMax: 50_000,
  section80DPreventiveSubLimit: 5_000,
  section80TTAMax: 10_000,
  section24bSelfOccupiedMax: 200_000,
  housePropertyLossSetOffMax: 200_000,
  rebate87AOldThreshold: 500_000,
  rebate87AOldMax: 12_500,
  rebate87ANewThreshold: 1_200_000,
  rebate87ANewMax: 60_000,
  healthAndEducationCessRate: 0.04,
};

export const OLD_REGIME_SLABS_INDIVIDUAL: TaxSlabDefinition[] = [
  { min: 0, max: 250_000, rate: 0, label: 'Up to ₹2,50,000' },
  { min: 250_000, max: 500_000, rate: 0.05, label: '₹2,50,001 – ₹5,00,000' },
  { min: 500_000, max: 1_000_000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
  { min: 1_000_000, max: null, rate: 0.3, label: 'Above ₹10,00,000' },
];

export const OLD_REGIME_SLABS_SENIOR: TaxSlabDefinition[] = [
  { min: 0, max: 300_000, rate: 0, label: 'Up to ₹3,00,000' },
  { min: 300_000, max: 500_000, rate: 0.05, label: '₹3,00,001 – ₹5,00,000' },
  { min: 500_000, max: 1_000_000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
  { min: 1_000_000, max: null, rate: 0.3, label: 'Above ₹10,00,000' },
];

export const OLD_REGIME_SLABS_SUPER_SENIOR: TaxSlabDefinition[] = [
  { min: 0, max: 500_000, rate: 0, label: 'Up to ₹5,00,000' },
  { min: 500_000, max: 1_000_000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
  { min: 1_000_000, max: null, rate: 0.3, label: 'Above ₹10,00,000' },
];

export const NEW_REGIME_SLABS_FY_2025_26: TaxSlabDefinition[] = [
  { min: 0, max: 400_000, rate: 0, label: 'Up to ₹4,00,000' },
  { min: 400_000, max: 800_000, rate: 0.05, label: '₹4,00,001 – ₹8,00,000' },
  { min: 800_000, max: 1_200_000, rate: 0.1, label: '₹8,00,001 – ₹12,00,000' },
  { min: 1_200_000, max: 1_600_000, rate: 0.15, label: '₹12,00,001 – ₹16,00,000' },
  { min: 1_600_000, max: 2_000_000, rate: 0.2, label: '₹16,00,001 – ₹20,00,000' },
  { min: 2_000_000, max: 2_400_000, rate: 0.25, label: '₹20,00,001 – ₹24,00,000' },
  { min: 2_400_000, max: null, rate: 0.3, label: 'Above ₹24,00,000' },
];

export const OLD_REGIME_SURCHARGE_TIERS: SurchargeTier[] = [
  { threshold: 5_000_000, rate: 0.1 },
  { threshold: 10_000_000, rate: 0.15 },
  { threshold: 20_000_000, rate: 0.25 },
  { threshold: 50_000_000, rate: 0.37 },
];

export const NEW_REGIME_SURCHARGE_TIERS: SurchargeTier[] = [
  { threshold: 5_000_000, rate: 0.1 },
  { threshold: 10_000_000, rate: 0.15 },
  { threshold: 20_000_000, rate: 0.25 },
];

export function getOldRegimeSlabs(
  category: TaxpayerCategory,
  residentialStatus: ResidentialStatus
): TaxSlabDefinition[] {
  // Under the Income-tax Act, senior/super-senior exemption thresholds apply only to Resident individuals.
  if (residentialStatus !== 'resident') {
    return OLD_REGIME_SLABS_INDIVIDUAL;
  }
  if (category === 'super-senior') {
    return OLD_REGIME_SLABS_SUPER_SENIOR;
  }
  if (category === 'senior') {
    return OLD_REGIME_SLABS_SENIOR;
  }
  return OLD_REGIME_SLABS_INDIVIDUAL;
}

export function getNewRegimeSlabs(): TaxSlabDefinition[] {
  return NEW_REGIME_SLABS_FY_2025_26;
}

export function getSurchargeTiers(regime: 'old' | 'new'): SurchargeTier[] {
  return regime === 'old' ? OLD_REGIME_SURCHARGE_TIERS : NEW_REGIME_SURCHARGE_TIERS;
}
