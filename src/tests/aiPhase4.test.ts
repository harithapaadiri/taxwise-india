import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { createEmptyDeductionForm } from '../services/deductionService.ts';
import { createEmptyIncomeForm } from '../services/incomeService.ts';
import {
  appendMessagesToConversation,
  clearAllConversations,
  clearConversationMessages,
  createConversation,
  deleteConversation,
  loadConversations,
  renameConversation,
} from '../services/chatHistoryService.ts';
import {
  SUGGESTED_QUESTION_GROUPS,
  TAX_EXPLANATION_PRESET_QUESTIONS,
} from '../utils/aiPromptTemplates.ts';
import {
  parseStructuredText,
  validateAIResponseText,
} from '../utils/aiResponseValidator.ts';
import { buildSanitisedFinancialContext } from '../utils/financialContextBuilder.ts';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

function walkFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe('Phase 4: Financial context sanitisation', () => {
  it('includes validated FY 2025-26 totals and strictly excludes PII', () => {
    const income = createEmptyIncomeForm('2025-26');
    income.fullName = 'Private Taxpayer Name';
    income.dateOfBirth = '1991-04-12';
    income.basicSalary = '900000';
    income.specialAllowance = '300000';
    income.savingsAccountInterest = '18000';

    const deductions = createEmptyDeductionForm();
    deductions.epf = '100000';
    deductions.ppf = '50000';
    deductions.propertyAddressNote = '123 Secret Street Mumbai';

    const ctx = buildSanitisedFinancialContext(income, deductions);
    const serialised = JSON.stringify(ctx);

    assert.equal(ctx.financialYear, '2025-26');
    assert.equal(ctx.grossSalary, 1200000);
    assert.equal(ctx.oldRegimeDeductions.section80C, 150000);
    assert.ok(ctx.oldRegimeTotalTax >= 0);
    assert.ok(ctx.newRegimeTotalTax >= 0);

    // Ensure no personal identifiers or forbidden keys leak into context
    assert.ok(!serialised.includes('Private Taxpayer Name'));
    assert.ok(!serialised.includes('1991-04-12'));
    assert.ok(!serialised.includes('123 Secret Street'));
    for (const forbidden of [
      'fullName',
      'email',
      'phone',
      'dateOfBirth',
      'address',
      'bank',
      'password',
      'apiKey',
      'token',
      'propertyAddressNote',
    ]) {
      assert.ok(
        !(forbidden in ctx),
        `Forbidden key "${forbidden}" must not exist in sanitised context`
      );
    }
  });
});

describe('Phase 4: AI response validator & safe parser', () => {
  it('accepts valid text and strips unexpected control characters', () => {
    const result = validateAIResponseText('Hello\u0000\u0007 World');
    assert.equal(result.isValid, true);
    assert.equal(result.text, 'Hello World');
  });

  it('rejects empty and non-string outputs', () => {
    assert.equal(validateAIResponseText('').isValid, false);
    assert.equal(validateAIResponseText('   ').isValid, false);
    assert.equal(validateAIResponseText(null).isValid, false);
    assert.equal(validateAIResponseText({ reply: 'hi' }).isValid, false);
  });

  it('parses headings, bullets, and paragraphs into structured blocks', () => {
    const blocks = parseStructuredText(
      '1. Income Summary\n- Salary: ₹12,00,000\nThis is **educational** info.'
    );
    assert.equal(blocks[0].kind, 'heading');
    assert.equal(blocks[0].text, '1. Income Summary');
    assert.equal(blocks[1].kind, 'bullet');
    assert.equal(blocks[1].text, 'Salary: ₹12,00,000');
    assert.equal(blocks[2].kind, 'paragraph');
    assert.equal(blocks[2].text, 'This is educational info.');
  });
});

describe('Phase 4: Chat conversation history service', () => {
  it('creates, appends, auto-titles, renames, clears, and deletes conversations without storing financialContext', () => {
    const store = installMockLocalStorage();
    clearAllConversations();

    const chat = createConversation('New Tax Chat');
    assert.equal(loadConversations().length, 1);

    appendMessagesToConversation(
      chat.id,
      [
        {
          id: 'u1',
          role: 'user',
          text: 'Compare Old and New Tax Regimes.',
          timestamp: new Date().toISOString(),
        },
        {
          id: 'a1',
          role: 'assistant',
          text: 'Old allows deductions; New has lower slabs.',
          timestamp: new Date().toISOString(),
          usedFinancialContext: true,
        },
      ],
      'Compare Old and New Tax Regimes.'
    );

    const afterAppend = loadConversations();
    assert.equal(afterAppend[0].title, 'Compare Old and New Tax Regimes.');
    assert.equal(afterAppend[0].messages.length, 2);

    // Ensure no raw financialContext payload is stored
    const rawSaved = Array.from(store.values()).join(' ');
    assert.ok(!rawSaved.includes('financialContext'));

    renameConversation(chat.id, 'Regime Comparison Chat');
    assert.equal(loadConversations()[0].title, 'Regime Comparison Chat');

    clearConversationMessages(chat.id);
    assert.equal(loadConversations()[0].messages.length, 0);

    deleteConversation(chat.id);
    assert.equal(loadConversations().length, 0);
  });
});

describe('Phase 4: Prompt templates', () => {
  it('provides all 4 categorised suggested question groups and explanation presets', () => {
    const categories = SUGGESTED_QUESTION_GROUPS.map((g) => g.category);
    assert.deepEqual(categories, [
      'Basic Tax Knowledge',
      'Tax Regimes',
      'Tax Deductions',
      'My Tax Calculation',
    ]);
    assert.ok(SUGGESTED_QUESTION_GROUPS.every((g) => g.questions.length >= 3));
    assert.ok(TAX_EXPLANATION_PRESET_QUESTIONS.length >= 6);
  });
});

describe('Phase 4: Client-side security boundaries', () => {
  it('confirms no frontend source file imports @google/genai, references GEMINI_API_KEY, or uses raw HTML injection', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = walkFiles(srcRoot).filter(
      (file) => !file.includes(`${path.sep}tests${path.sep}`)
    );

    assert.ok(files.length > 0);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(
        !content.includes('@google/genai'),
        `Frontend file must not import @google/genai: ${file}`
      );
      assert.ok(
        !content.includes('GEMINI_API_KEY'),
        `Frontend file must not reference GEMINI_API_KEY: ${file}`
      );
      assert.ok(
        !content.includes('dangerouslySetInnerHTML'),
        `Frontend file must not use dangerouslySetInnerHTML: ${file}`
      );
      assert.ok(
        !content.includes('.innerHTML'),
        `Frontend file must not write to innerHTML: ${file}`
      );
    }
  });
});
