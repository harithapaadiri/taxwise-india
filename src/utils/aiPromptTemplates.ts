export interface SuggestedQuestionGroup {
  id: string;
  category: string;
  description: string;
  requiresContext?: boolean;
  questions: string[];
}

export const SUGGESTED_QUESTION_GROUPS: SuggestedQuestionGroup[] = [
  {
    id: 'basic-tax-knowledge',
    category: 'Basic Tax Knowledge',
    description: 'Core Indian income tax concepts explained simply.',
    questions: [
      'Explain income tax in simple words.',
      'What is financial year?',
      'What is assessment year?',
    ],
  },
  {
    id: 'tax-regimes',
    category: 'Tax Regimes',
    description: 'How the Old and New Tax Regimes differ.',
    questions: [
      'Compare Old and New Tax Regimes.',
      'Explain the standard deduction.',
      'Which deductions are allowed in each regime?',
    ],
  },
  {
    id: 'tax-deductions',
    category: 'Tax Deductions',
    description: 'Rules and conditions for common deductions.',
    questions: [
      'Explain Section 80C.',
      'Explain Section 80D.',
      'Explain HRA exemption.',
      'Explain Section 24(b).',
    ],
  },
  {
    id: 'my-tax-calculation',
    category: 'My Tax Calculation',
    description: 'Uses your validated FY 2025–26 summary when consent is enabled.',
    requiresContext: true,
    questions: [
      'Explain my tax results.',
      'Why is my taxable income this amount?',
      'Explain my potential tax-saving opportunities.',
    ],
  },
];

export const TAX_EXPLANATION_PRESET_QUESTIONS: string[] = [
  'Why is my taxable income different from my gross income?',
  'Why is the New Tax Regime showing lower tax?',
  'How does standard deduction work?',
  'Why is my Section 80C deduction not applied?',
  'How does the Section 87A rebate work?',
  'Why is cess added to my tax?',
  'How do deductions affect taxable income?',
];

export const AI_EDUCATIONAL_DISCLAIMER =
  'AI responses are educational explanations only. Official tax figures come strictly from the deterministic FY 2025–26 calculation engine. Verify important tax decisions with a qualified tax professional.';
