import { FinancialYear, ResidentialStatus } from '../types/tax';

/**
 * Formats a numeric value in Indian Rupee grouping (e.g. ₹12,50,000).
 * Strictly formatting only; performs no tax calculation.
 */
export function formatINR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '₹0';
  }
  const numeric = typeof value === 'string' ? parseNumericString(value) : value;
  if (!Number.isFinite(numeric)) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

/**
 * Parses a raw user input string containing digits, commas, or currency symbol.
 */
export function parseNumericString(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Formats a raw numeric string with Indian comma grouping for display inside inputs.
 */
export function formatIndianInputDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  const integerPart = parts[0] ? Number(parts[0]) : 0;
  if (!Number.isFinite(integerPart)) return '';
  const formattedInt = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(integerPart);
  if (parts.length > 1) {
    return `${formattedInt}.${parts[1].slice(0, 2)}`;
  }
  return formattedInt;
}

export function getAssessmentYearLabel(fy: FinancialYear): string {
  return fy === '2025-26' ? '2026–27' : '2025–26';
}

export function getFinancialYearLabel(fy: FinancialYear): string {
  return fy === '2025-26' ? '2025–26' : '2024–25';
}

export function getResidentialStatusLabel(status: ResidentialStatus): string {
  switch (status) {
    case 'resident':
      return 'Resident (ROR)';
    case 'rnor':
      return 'Resident but Not Ordinarily Resident (RNOR)';
    case 'non-resident':
      return 'Non-Resident (NRI)';
  }
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
