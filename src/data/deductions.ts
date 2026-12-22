import { DeductionCategory } from '../types/tax';

export const DEDUCTION_CATEGORIES: DeductionCategory[] = [
  {
    id: 'sec-80c',
    section: 'Section 80C',
    title: 'Specified Investments & Savings',
    shortExplanation:
      'Covers eligible long-term savings, retirement contributions, and certain tuition or repayment expenses under the Income-tax Act.',
    eligibleItems: [
      'Public Provident Fund (PPF)',
      'Employees’ Provident Fund (EPF)',
      'Equity Linked Savings Scheme (ELSS)',
      'Life insurance premiums',
      'National Savings Certificate (NSC)',
      'Children’s school tuition fees',
    ],
    regimeIndicator: 'Available primarily under Old Tax Regime',
    regimeGroup: 'old-focused',
    overviewNote:
      'Section 80C covers eligible investments and expenses up to ₹1,50,000 under the Old Tax Regime. Statutory ceiling checks and remaining headroom are calculated automatically in Income Details and Tax Optimisation.',
    documentationNote:
      'Keep annual contribution statements, premium receipts, and tuition fee acknowledgements ready for verification.',
  },
  {
    id: 'sec-80d',
    section: 'Section 80D',
    title: 'Health Insurance & Preventive Check-ups',
    shortExplanation:
      'Pertains to premiums paid toward medical insurance policies for self, spouse, dependent children, and parents.',
    eligibleItems: [
      'Health insurance premiums for self and family',
      'Health insurance premiums for parents',
      'Preventive health check-up expenses',
      'Qualifying medical expenditure for uninsured senior parents',
    ],
    regimeIndicator: 'Available under Old Tax Regime (not standard in New Regime)',
    regimeGroup: 'old-focused',
    overviewNote:
      'Eligibility and caps vary by taxpayer and parent age category (₹25,000 / ₹50,000 limits). Enter your policy premiums in Income Details for automatic FY 2025–26 cap calculation.',
    documentationNote:
      'Retain insurer premium certificates specifying policy holder details and mode of payment.',
  },
  {
    id: 'sec-80g',
    section: 'Section 80G',
    title: 'Donations to Eligible Funds & Charities',
    shortExplanation:
      'Covers voluntary contributions made to approved charitable institutions and notified government relief funds.',
    eligibleItems: [
      'Notified relief funds',
      'Registered charitable trusts holding valid approval',
      'Recognized social and educational institutions',
    ],
    regimeIndicator: 'Available under Old Tax Regime (eligibility varies by fund)',
    regimeGroup: 'old-focused',
    overviewNote:
      'Qualification depends on the receiving institution’s registration status and payment mode requirements (50% or 100% tiers). Eligible amounts are applied under the Old Tax Regime in the Tax Calculator.',
    documentationNote:
      'Collect official donation receipts including PAN of the donee trust and Form 10BE certificates where issued.',
  },
  {
    id: 'sec-80e',
    section: 'Section 80E',
    title: 'Interest on Higher Education Loan',
    shortExplanation:
      'Applies to interest paid on loans taken from approved financial institutions for higher education of self, spouse, or children.',
    eligibleItems: [
      'Interest component of higher education loan repayments',
      'Loans from scheduled banks or approved financial institutions',
      'Full-time recognized graduate or postgraduate courses',
    ],
    regimeIndicator: 'Available under Old Tax Regime',
    regimeGroup: 'old-focused',
    overviewNote:
      'Applies strictly to the interest portion of qualifying education loan repayments under the Old Tax Regime, with no statutory upper rupee cap. Tracked directly in the Income Details deductions step.',
    documentationNote:
      'Obtain annual interest certificates from the lending bank or approved financial institution.',
  },
  {
    id: 'sec-80tta',
    section: 'Section 80TTA',
    title: 'Savings Bank Account Interest',
    shortExplanation:
      'Addresses interest earned on savings deposit accounts maintained with banks, co-operative societies, or post offices.',
    eligibleItems: [
      'Savings account interest with commercial banks',
      'Savings account interest with post offices',
      'Savings account interest with eligible co-operative banks',
    ],
    regimeIndicator: 'Available under Old Tax Regime (eligibility based on taxpayer category)',
    regimeGroup: 'old-focused',
    overviewNote:
      'Savings account interest is segregated from fixed/recurring deposit interest automatically. Under the Old Tax Regime, Section 80TTA allows up to ₹10,000 for non-senior taxpayers (senior citizens have separate provisions under Section 80TTB).',
    documentationNote:
      'Review annual bank interest certificates and Form 26AS / AIS summaries before reporting.',
  },
  {
    id: 'sec-24b',
    section: 'Section 24(b)',
    title: 'Interest on Home Loan',
    shortExplanation:
      'Relates to interest payable on capital borrowed for acquisition, construction, repair, or renewal of house property.',
    eligibleItems: [
      'Housing loan interest on self-occupied property',
      'Housing loan interest on let-out property',
      'Loans for home repair or renovation',
    ],
    regimeIndicator: 'Conditional across regimes (property type dependent)',
    regimeGroup: 'conditional',
    overviewNote:
      'Self-occupied property home loan interest is capped at ₹2,00,000 under the Old Tax Regime, while let-out property rules differ across regimes. Enter interest details in Income Details to evaluate impact across both regimes.',
    documentationNote:
      'Keep provisional and final home loan interest certificates issued by your lender for the financial year.',
  },
  {
    id: 'hra-exemption',
    section: 'HRA Exemption',
    title: 'House Rent Allowance Exemption',
    shortExplanation:
      'An exemption provision for salaried taxpayers who receive House Rent Allowance from their employer and pay rent for accommodation.',
    eligibleItems: [
      'Monthly residential rent receipts',
      'Rental agreement details',
      'City classification context (metro / non-metro)',
      'Employer-provided HRA salary component',
    ],
    regimeIndicator: 'Available under Old Tax Regime (generally not claimed in New Regime)',
    regimeGroup: 'old-focused',
    overviewNote:
      'HRA exemption is calculated automatically using the least-of-three statutory formula based on basic salary, DA, HRA received, rent paid, and metro/non-metro city status inside Income Details and Tax Calculator.',
    documentationNote:
      'Maintain signed rent receipts, lease agreements, and landlord PAN records where applicable.',
  },
];
