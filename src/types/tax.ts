export enum NavSection {
  Dashboard = 'dashboard',
  IncomeDetails = 'income-details',
  TaxCalculator = 'tax-calculator',
  RegimeComparison = 'regime-comparison',
  TaxOptimisation = 'tax-optimisation',
  OptimisationSimulator = 'optimisation-simulator',
  Deductions = 'deductions',
  AiAssistant = 'ai-assistant',
  AIRecommendations = 'ai-recommendations',
  TaxExplanation = 'tax-explanation',
  AITaxSummary = 'ai-tax-summary',
  Reports = 'reports',
  TaxHistory = 'tax-history',
  Profile = 'profile',
  Settings = 'settings',
  PrivacyPolicy = 'privacy-policy',
}

export type ThemePreference = 'light' | 'dark' | 'system';

export type FinancialYear = '2025-26' | '2024-25';

export type ResidentialStatus = 'resident' | 'rnor' | 'non-resident';

export type TaxpayerCategory = 'individual' | 'senior' | 'super-senior';

export type TaxRegimeOption = 'old' | 'new' | '';

export type CityType = 'metro' | 'non-metro';

export type PropertyType = 'self-occupied' | 'let-out';

export type DonationCategory =
  | '100-no-limit'
  | '50-no-limit'
  | '100-with-limit'
  | '50-with-limit'
  | 'ineligible';

export interface IncomeDetailsForm {
  // Step 1: Personal Information
  fullName: string;
  age: string;
  dateOfBirth: string;
  residentialStatus: ResidentialStatus;
  taxpayerCategory: TaxpayerCategory;
  financialYear: FinancialYear;

  // Step 2: Salary Income
  basicSalary: string;
  dearnessAllowance: string;
  hra: string;
  specialAllowance: string;
  otherSalaryComponents: string;
  annualBonus: string;
  otherSalaryIncome: string;

  // Step 3: Other Income Sources
  interestIncome: string;
  savingsAccountInterest: string;
  fixedDepositInterest: string;
  recurringDepositInterest: string;
  rentalIncome: string;
  businessIncome: string;
  professionalIncome: string;
  capitalGains: string;
  dividendIncome: string;
  otherIncome: string;
}

export interface DeductionDetailsForm {
  // Section 80C
  epf: string;
  ppf: string;
  lifeInsurance: string;
  elss: string;
  tuitionFees: string;
  housingLoanPrincipal: string;
  other80C: string;

  // Section 80D
  selfFamilyHealthInsurance: string;
  parentsHealthInsurance: string;
  preventiveHealthCheckup: string;
  selfIsSenior: boolean;
  parentsAreSenior: boolean;

  // Section 80E
  educationLoanInterest: string;
  educationLoanWithinEligiblePeriod: boolean;

  // Section 80G
  donationAmount: string;
  donationCategory: DonationCategory;

  // Section 80TTA
  savingsInterest80TTA: string;

  // Section 24(b)
  homeLoanInterest: string;
  propertyType: PropertyType;
  propertyAddressNote: string;

  // HRA Exemption
  hraReceivedAnnual: string;
  hraBasicSalaryAnnual: string;
  hraEligibleDAAnnual: string;
  actualRentPaid: string;
  cityType: CityType;
  rentMonths: string;
}

export interface TaxDataSnapshot {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
}

export interface DeductionBreakdown {
  hraExemption: number;
  standardDeduction: number;
  section24bSelfOccupied: number;
  section24bLetOutOffset: number;
  section24bLetOutLossSetOff: number;
  section24bTotal: number;
  section80C: number;
  section80CRaw: number;
  section80D: number;
  section80DSelf: number;
  section80DParents: number;
  section80DPreventive: number;
  section80E: number;
  section80G: number;
  section80TTA: number;
  chapterVIATotal: number;
  totalDeductions: number;
  notes: string[];
}

export interface SlabLineItem {
  label: string;
  rangeMin: number;
  rangeMax: number | null;
  ratePercent: number;
  taxableAmount: number;
  taxAmount: number;
}

export interface RegimeCalculationResult {
  regime: 'old' | 'new';
  regimeLabel: string;
  grossSalary: number;
  otherNormalIncome: number;
  specialRateIncome: number;
  hraExemption: number;
  standardDeduction: number;
  housePropertyLossSetOff: number;
  grossTotalIncome: number;
  deductions: DeductionBreakdown;
  taxableIncome: number;
  slabBreakdown: SlabLineItem[];
  taxBeforeRebate: number;
  rebate87A: number;
  rebateMarginalRelief: number;
  taxAfterRebate: number;
  surchargeRatePercent: number;
  surchargeBeforeRelief: number;
  surchargeMarginalRelief: number;
  surcharge: number;
  healthAndEducationCess: number;
  totalTaxLiability: number;
  warnings: string[];
  hasUnsupportedCases: boolean;
}

export interface IncomeSummaryResult {
  grossSalary: number;
  normalOtherIncome: number;
  specialRateIncome: number;
  grossTotalBeforeExemptions: number;
  hraExemption: number;
  standardDeductionOld: number;
  standardDeductionNew: number;
  grossTotalIncomeOld: number;
  grossTotalIncomeNew: number;
  totalDeductionsOld: number;
  totalDeductionsNew: number;
  taxableIncomeOld: number;
  taxableIncomeNew: number;
  hasSpecialRateIncome: boolean;
}

export interface TaxComparisonResult {
  calculatedAt: string;
  financialYear: FinancialYear;
  assessmentYear: string;
  taxpayerName: string;
  taxpayerCategory: TaxpayerCategory;
  residentialStatus: ResidentialStatus;
  incomeSummary: IncomeSummaryResult;
  oldRegime: RegimeCalculationResult;
  newRegime: RegimeCalculationResult;
  difference: number; // abs(old - new)
  lowerTaxRegime: 'old' | 'new' | 'equal' | 'incomparable';
  potentialSavings: number;
  comparisonMessage: string;
  warnings: string[];
}

export interface TaxCalculationHistoryEntry {
  id: string;
  calculatedAt: string;
  financialYear: FinancialYear;
  assessmentYear: string;
  taxpayerName: string;
  grossTotalIncome: number;
  oldRegimeTax: number;
  newRegimeTax: number;
  lowerTaxRegime: 'old' | 'new' | 'equal' | 'incomparable';
  potentialSavings: number;
  snapshot: TaxDataSnapshot;
  result: TaxComparisonResult;
}

export interface DeductionCategory {
  id: string;
  section: string;
  title: string;
  shortExplanation: string;
  eligibleItems: string[];
  regimeIndicator: string;
  regimeGroup: 'old-focused' | 'conditional';
  overviewNote: string;
  documentationNote: string;
}

export interface ProfileData {
  fullName: string;
  email: string;
  phone: string;
  residentialStatus: ResidentialStatus;
  dateOfBirth: string;
}

export interface AppSettings {
  theme: ThemePreference;
  currency: 'INR';
  financialYear: FinancialYear;
  notifications: {
    filingReminders: boolean;
    deductionUpdates: boolean;
    regimeAlerts: boolean;
    reportReady: boolean;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system-notice';
  text: string;
  timestamp: string;
}

export interface StoredChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  usedFinancialContext?: boolean;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: StoredChatMessage[];
}

export interface SanitisedFinancialContext {
  financialYear: FinancialYear;
  assessmentYear: string;
  residentialStatus: ResidentialStatus;
  taxpayerCategory: TaxpayerCategory;
  grossSalary: number;
  normalOtherIncome: number;
  specialRateIncome: number;
  grossTotalBeforeExemptions: number;
  hraExemption: number;
  standardDeductionOld: number;
  standardDeductionNew: number;
  oldRegimeTaxableIncome: number;
  oldRegimeDeductions: {
    section80C: number;
    section80D: number;
    section80E: number;
    section80G: number;
    section80TTA: number;
    section24bTotal: number;
    chapterVIATotal: number;
    totalDeductions: number;
  };
  oldRegimeTaxBeforeRebate: number;
  oldRegimeRebate87A: number;
  oldRegimeSurcharge: number;
  oldRegimeCess: number;
  oldRegimeTotalTax: number;
  newRegimeTaxableIncome: number;
  newRegimeDeductions: {
    section24bTotal: number;
    totalDeductions: number;
  };
  newRegimeTaxBeforeRebate: number;
  newRegimeRebate87A: number;
  newRegimeMarginalRelief: number;
  newRegimeSurcharge: number;
  newRegimeCess: number;
  newRegimeTotalTax: number;
  lowerTaxRegime: 'old' | 'new' | 'equal' | 'incomparable';
  difference: number;
  opportunities: {
    section: string;
    title: string;
    priority: string;
    remainingCapacity: number | null;
    estimatedOldTaxImpact: number;
  }[];
  missingInfoFlags: string[];
}

export type TaxReportType = 'optimisation' | 'ai-summary' | 'comparison';

export interface SavedTaxReport {
  id: string;
  userId: string;
  reportId: string;
  reportTitle: string;
  financialYear: FinancialYear;
  reportType: TaxReportType;
  reportContent: string;
  grossTotalIncome?: number;
  oldRegimeTax?: number;
  newRegimeTax?: number;
  recommendedRegime?: 'old' | 'new' | 'equal' | 'incomparable';
  isSimulation?: boolean;
  createdAt: string;
}
