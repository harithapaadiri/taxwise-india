import {
  DeductionDetailsForm,
  IncomeDetailsForm,
} from '../types/tax';
import {
  calculateHRAExemption,
  calculateSection24b,
  calculateSection80C,
  calculateSection80D,
  calculateSection80E,
  calculateSection80G,
  calculateSection80TTA,
} from '../services/deductionService';
import { categoriseIncome, toIntegerRupees } from '../services/incomeService';
import { STATUTORY_LIMITS_FY_2025_26 } from './taxSlabs';

export interface DeductionEligibilityItem {
  id: string;
  section: string;
  title: string;
  currentClaimed: number;
  currentEligible: number;
  statutoryLimit: number | null; // null = no fixed cap (e.g. 80E)
  remainingCapacity: number | null;
  eligibleUnderOld: boolean;
  eligibleUnderNew: boolean;
  conditions: string;
  documentation: string;
  statusNote: string;
}

export function evaluateDeductionEligibility(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm,
  oldGrossTotalIncome: number
): DeductionEligibilityItem[] {
  const cat = categoriseIncome(income);
  const isResident = income.residentialStatus === 'resident';
  const isSenior = isResident && income.taxpayerCategory !== 'individual';
  const hasSalary = cat.grossSalary > 0;

  // 80C
  const sec80C = calculateSection80C(deductions);
  const rem80C = Math.max(0, STATUTORY_LIMITS_FY_2025_26.section80CMax - sec80C.eligible);

  // 80D
  const selfCap =
    deductions.selfIsSenior || isSenior
      ? STATUTORY_LIMITS_FY_2025_26.section80DSeniorMax
      : STATUTORY_LIMITS_FY_2025_26.section80DNonSeniorMax;
  const parentsCap = deductions.parentsAreSenior
    ? STATUTORY_LIMITS_FY_2025_26.section80DSeniorMax
    : STATUTORY_LIMITS_FY_2025_26.section80DNonSeniorMax;
  const combined80DCap = selfCap + parentsCap;
  const sec80D = calculateSection80D(deductions, isSenior);
  const rem80D = Math.max(0, combined80DCap - sec80D.total);

  // 80E
  const sec80E = calculateSection80E(deductions);
  const raw80E = toIntegerRupees(deductions.educationLoanInterest);

  // 80G
  const deductionsBefore80G = sec80C.eligible + sec80D.total + sec80E.eligible;
  const adjustedGTI = Math.max(0, oldGrossTotalIncome - deductionsBefore80G);
  const sec80G = calculateSection80G(deductions, adjustedGTI);
  const raw80G = toIntegerRupees(deductions.donationAmount);

  // 80TTA
  const sec80TTA = calculateSection80TTA(deductions, income);
  const eligible80TTAForTaxpayer = !(isResident && isSenior);
  const max80TTABasedOnIncome = eligible80TTAForTaxpayer
    ? Math.min(
        STATUTORY_LIMITS_FY_2025_26.section80TTAMax,
        cat.savingsAccountInterest > 0
          ? cat.savingsAccountInterest
          : STATUTORY_LIMITS_FY_2025_26.section80TTAMax
      )
    : 0;
  const rem80TTA = eligible80TTAForTaxpayer && cat.savingsAccountInterest > 0
    ? Math.max(0, max80TTABasedOnIncome - sec80TTA.eligible)
    : 0;

  // Section 24(b)
  const sec24bOld = calculateSection24b(deductions, cat.rentalIncome, 'old');
  const sec24bNew = calculateSection24b(deductions, cat.rentalIncome, 'new');
  const limit24b =
    deductions.propertyType === 'self-occupied'
      ? STATUTORY_LIMITS_FY_2025_26.section24bSelfOccupiedMax
      : cat.rentalIncome + STATUTORY_LIMITS_FY_2025_26.housePropertyLossSetOffMax;
  const rem24b = Math.max(0, limit24b - sec24bOld.total);

  // HRA
  const hra = calculateHRAExemption(deductions, income);
  const salaryHra = toIntegerRupees(income.hra);
  const hraEligible = hasSalary && salaryHra > 0;

  return [
    {
      id: '80c',
      section: 'Section 80C',
      title: 'Specified Investments & Savings',
      currentClaimed: sec80C.raw,
      currentEligible: sec80C.eligible,
      statutoryLimit: STATUTORY_LIMITS_FY_2025_26.section80CMax,
      remainingCapacity: rem80C,
      eligibleUnderOld: true,
      eligibleUnderNew: false,
      conditions:
        'Combined statutory limit of ₹1,50,000 across EPF, PPF, LIC, ELSS, tuition fees, and housing loan principal under Old Tax Regime.',
      documentation: 'Contribution statements, premium receipts, ELSS folios, and tuition acknowledgements.',
      statusNote:
        sec80C.capped
          ? 'Limit fully utilised (excess excluded).'
          : rem80C > 0
          ? `${rem80C === STATUTORY_LIMITS_FY_2025_26.section80CMax ? 'No qualifying entries yet' : 'Unused eligible capacity available'}.`
          : 'Limit fully utilised.',
    },
    {
      id: '80d',
      section: 'Section 80D',
      title: 'Health Insurance & Preventive Check-up',
      currentClaimed:
        toIntegerRupees(deductions.selfFamilyHealthInsurance) +
        toIntegerRupees(deductions.parentsHealthInsurance) +
        toIntegerRupees(deductions.preventiveHealthCheckup),
      currentEligible: sec80D.total,
      statutoryLimit: combined80DCap,
      remainingCapacity: rem80D,
      eligibleUnderOld: true,
      eligibleUnderNew: false,
      conditions: `Self/family cap ₹${selfCap.toLocaleString('en-IN')} + parents cap ₹${parentsCap.toLocaleString('en-IN')} (preventive check-up sub-limit ₹5,000 shared within these caps). Available under Old Tax Regime.`,
      documentation: 'Insurer premium certificates showing policyholder details and non-cash payment mode.',
      statusNote:
        rem80D > 0
          ? 'Review existing medical coverage before considering any additional policy.'
          : 'Combined statutory limit utilised.',
    },
    {
      id: '80e',
      section: 'Section 80E',
      title: 'Higher Education Loan Interest',
      currentClaimed: raw80E,
      currentEligible: sec80E.eligible,
      statutoryLimit: null,
      remainingCapacity: null,
      eligibleUnderOld: true,
      eligibleUnderNew: false,
      conditions:
        'No fixed monetary cap on eligible interest paid for higher education loans from approved institutions, for up to 8 assessment years.',
      documentation: 'Annual education loan interest certificate from the lending bank.',
      statusNote:
        sec80E.note ??
        (sec80E.eligible > 0
          ? 'Eligible interest deduction applied under Old Tax Regime.'
          : 'Applicable only if you repay an eligible higher education loan.'),
    },
    {
      id: '80g',
      section: 'Section 80G',
      title: 'Donations to Approved Funds & Charities',
      currentClaimed: raw80G,
      currentEligible: sec80G.eligible,
      statutoryLimit: null,
      remainingCapacity: null,
      eligibleUnderOld: true,
      eligibleUnderNew: false,
      conditions:
        'Deduction rate (100% or 50%) and 10% Adjusted GTI qualifying limit depend on the receiving fund’s statutory approval category.',
      documentation: 'Official receipt with donee PAN and Form 10BE certificate where applicable.',
      statusNote:
        sec80G.note ??
        (sec80G.eligible > 0
          ? 'Applied according to selected 80G approval category.'
          : 'Do not donate solely to save tax; eligibility depends on approved institutions.'),
    },
    {
      id: '80tta',
      section: 'Section 80TTA',
      title: 'Savings Bank Account Interest',
      currentClaimed: toIntegerRupees(deductions.savingsInterest80TTA),
      currentEligible: sec80TTA.eligible,
      statutoryLimit: eligible80TTAForTaxpayer
        ? STATUTORY_LIMITS_FY_2025_26.section80TTAMax
        : 0,
      remainingCapacity: rem80TTA,
      eligibleUnderOld: eligible80TTAForTaxpayer,
      eligibleUnderNew: false,
      conditions: eligible80TTAForTaxpayer
        ? 'Maximum ₹10,000 deduction against savings account interest (not fixed deposits) under Old Tax Regime.'
        : 'Not applicable to resident senior citizens (60+), who fall under Section 80TTB instead.',
      documentation: 'Annual bank/post office savings interest statement and AIS summary.',
      statusNote:
        sec80TTA.note ??
        (rem80TTA > 0
          ? 'Declared savings account interest is not fully claimed under 80TTA.'
          : cat.savingsAccountInterest === 0
          ? 'No savings account interest declared in Step 3.'
          : 'Eligible savings interest limit utilised.'),
    },
    {
      id: '24b',
      section: 'Section 24(b)',
      title: 'Home Loan Interest',
      currentClaimed: toIntegerRupees(deductions.homeLoanInterest),
      currentEligible: sec24bOld.total,
      statutoryLimit: limit24b,
      remainingCapacity:
        deductions.propertyType === 'self-occupied' && sec24bOld.total > 0
          ? rem24b
          : deductions.propertyType === 'self-occupied'
          ? STATUTORY_LIMITS_FY_2025_26.section24bSelfOccupiedMax
          : null,
      eligibleUnderOld: true,
      eligibleUnderNew: deductions.propertyType === 'let-out' && cat.rentalIncome > 0,
      conditions:
        deductions.propertyType === 'self-occupied'
          ? 'Self-occupied property interest capped at ₹2,00,000 under Old Regime only (not permitted under New Regime).'
          : `Let-out property interest offsets rental income under both regimes; house property loss set-off capped at ₹2,00,000 under Old Regime only (New Regime offset: ₹${sec24bNew.letOutOffset.toLocaleString('en-IN')}).`,
      documentation: 'Lender home loan interest certificate and property completion proof.',
      statusNote:
        sec24bOld.note ??
        (sec24bOld.total > 0
          ? 'Home loan interest evaluated based on property type.'
          : 'Applicable only if you pay interest on a qualifying home loan.'),
    },
    {
      id: 'hra',
      section: 'HRA Exemption',
      title: 'House Rent Allowance (Section 10(13A))',
      currentClaimed: toIntegerRupees(deductions.actualRentPaid),
      currentEligible: hra.exemption,
      statutoryLimit: hraEligible ? salaryHra : 0,
      remainingCapacity: hraEligible ? Math.max(0, salaryHra - hra.exemption) : 0,
      eligibleUnderOld: hraEligible,
      eligibleUnderNew: false,
      conditions:
        'Available only to salaried employees receiving HRA and paying residential rent under the Old Tax Regime.',
      documentation: 'Rent receipts, lease agreement, and landlord PAN if annual rent exceeds threshold.',
      statusNote:
        hra.note ??
        (hraEligible
          ? 'Add actual rent paid and city details in Step 4 to calculate eligible exemption.'
          : 'Requires salaried HRA component in Step 2.'),
    },
  ];
}
