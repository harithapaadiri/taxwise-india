import {
  TaxCalculationHistoryEntry,
  TaxComparisonResult,
  TaxDataSnapshot,
} from '../types/tax';

const HISTORY_STORAGE_KEY = 'tsa_tax_history_v1';
const DRAFT_STORAGE_KEY = 'tsa_tax_draft_v1';

export function loadTaxHistory(): TaxCalculationHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTaxHistoryEntry(
  snapshot: TaxDataSnapshot,
  result: TaxComparisonResult
): TaxCalculationHistoryEntry {
  const entry: TaxCalculationHistoryEntry = {
    id: `CALC-${Date.now().toString(36).toUpperCase()}`,
    calculatedAt: result.calculatedAt,
    financialYear: result.financialYear,
    assessmentYear: result.assessmentYear,
    taxpayerName: result.taxpayerName,
    grossTotalIncome: result.incomeSummary.grossTotalBeforeExemptions,
    oldRegimeTax: result.oldRegime.totalTaxLiability,
    newRegimeTax: result.newRegime.totalTaxLiability,
    lowerTaxRegime: result.lowerTaxRegime,
    potentialSavings: result.potentialSavings,
    snapshot,
    result,
  };

  const existing = loadTaxHistory();
  const updated = [entry, ...existing].slice(0, 25);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Storage quota fallback — keep in-memory state working
    }
  }
  return entry;
}

export function deleteTaxHistoryEntry(id: string): TaxCalculationHistoryEntry[] {
  const updated = loadTaxHistory().filter((item) => item.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }
  return updated;
}

export function loadDraftSnapshot(): TaxDataSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TaxDataSnapshot;
  } catch {
    return null;
  }
}

export function saveDraftSnapshot(snapshot: TaxDataSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage errors
  }
}

export function clearDraftSnapshot(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
