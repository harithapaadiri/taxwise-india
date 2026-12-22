import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  askTaxAssistant,
  type ChatTurnInput,
  checkGeminiHealth,
  explainTaxCalculation,
  GeminiServiceError,
  generateAIRecommendations,
  generateAITaxSummary,
} from '../services/geminiService.ts';
import { requireVerifiedAuth } from '../middleware/authMiddleware.ts';

const router = Router();

// Simple sliding-window in-memory rate limiter (20 requests / 60 seconds per IP)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const ipBuckets = new Map<string, number[]>();

function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';
  const now = Date.now();
  const existing = (ipBuckets.get(ip) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS
  );

  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many AI requests. Please wait a minute and try again.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  existing.push(now);
  ipBuckets.set(ip, existing);
  next();
}

// Allowlist sanitizer for financial context passed from client
const ALLOWED_CONTEXT_KEYS = new Set([
  'financialYear',
  'assessmentYear',
  'residentialStatus',
  'taxpayerCategory',
  'grossSalary',
  'normalOtherIncome',
  'specialRateIncome',
  'grossTotalBeforeExemptions',
  'hraExemption',
  'standardDeductionOld',
  'standardDeductionNew',
  'oldRegimeTaxableIncome',
  'oldRegimeDeductions',
  'oldRegimeTaxBeforeRebate',
  'oldRegimeRebate87A',
  'oldRegimeSurcharge',
  'oldRegimeCess',
  'oldRegimeTotalTax',
  'newRegimeTaxableIncome',
  'newRegimeDeductions',
  'newRegimeTaxBeforeRebate',
  'newRegimeRebate87A',
  'newRegimeMarginalRelief',
  'newRegimeSurcharge',
  'newRegimeCess',
  'newRegimeTotalTax',
  'lowerTaxRegime',
  'difference',
  'opportunities',
  'missingInfoFlags',
]);

function sanitiseFinancialContext(
  raw: unknown
): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};

  for (const key of Object.keys(src)) {
    if (!ALLOWED_CONTEXT_KEYS.has(key)) continue;
    const value = src[key];
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      cleaned[key] =
        typeof value === 'string' ? value.slice(0, 200) : value;
    } else if (Array.isArray(value)) {
      cleaned[key] = value.slice(0, 12);
    } else if (typeof value === 'object') {
      cleaned[key] = value;
    }
  }

  return Object.keys(cleaned).length > 0 ? cleaned : null;
}

function sanitiseQuestion(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1500) return null;
  return trimmed;
}

function sanitiseHistory(raw: unknown): ChatTurnInput[] {
  if (!Array.isArray(raw)) return [];
  const result: ChatTurnInput[] = [];
  for (const item of raw.slice(-10)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as { role?: unknown; text?: unknown };
    if (
      (obj.role === 'user' || obj.role === 'assistant') &&
      typeof obj.text === 'string' &&
      obj.text.trim()
    ) {
      result.push({ role: obj.role, text: obj.text.trim().slice(0, 1500) });
    }
  }
  return result;
}

function handleError(res: Response, err: unknown): void {
  if (err instanceof GeminiServiceError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }
  res.status(500).json({
    error: 'An unexpected error occurred while contacting the AI service.',
    code: 'INTERNAL_ERROR',
  });
}

router.get('/health', (_req: Request, res: Response) => {
  res.json(checkGeminiHealth());
});

router.post('/chat', requireVerifiedAuth, rateLimiter, async (req: Request, res: Response) => {
  try {
    const question = sanitiseQuestion(req.body?.message);
    if (!question) {
      res.status(400).json({
        error: 'Please enter a valid question (up to 1,500 characters).',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const consentGiven = req.body?.consentToShareContext === true;
    const financialContext = consentGiven
      ? sanitiseFinancialContext(req.body?.financialContext)
      : null;
    const history = sanitiseHistory(req.body?.history);

    const data = await askTaxAssistant({ question, history, financialContext });
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/recommendations', requireVerifiedAuth, rateLimiter, async (req: Request, res: Response) => {
  try {
    if (req.body?.consentToShareContext !== true) {
      res.status(400).json({
        error: 'Explicit consent is required before sharing your financial summary with Gemini.',
        code: 'CONSENT_REQUIRED',
      });
      return;
    }

    const financialContext = sanitiseFinancialContext(req.body?.financialContext);
    if (!financialContext) {
      res.status(400).json({
        error: 'Validated financial summary is required to generate recommendations.',
        code: 'MISSING_CONTEXT',
      });
      return;
    }

    const data = await generateAIRecommendations({ financialContext });
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/explain-tax', requireVerifiedAuth, rateLimiter, async (req: Request, res: Response) => {
  try {
    if (req.body?.consentToShareContext !== true) {
      res.status(400).json({
        error: 'Explicit consent is required before sending your calculation summary for explanation.',
        code: 'CONSENT_REQUIRED',
      });
      return;
    }

    const question = sanitiseQuestion(req.body?.question);
    const financialContext = sanitiseFinancialContext(req.body?.financialContext);

    if (!question || !financialContext) {
      res.status(400).json({
        error: 'Please provide both a valid question and a calculation summary.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const data = await explainTaxCalculation({ financialContext, question });
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/tax-summary', requireVerifiedAuth, rateLimiter, async (req: Request, res: Response) => {
  try {
    if (req.body?.consentToShareContext !== true) {
      res.status(400).json({
        error: 'Explicit consent is required before generating an AI tax report summary.',
        code: 'CONSENT_REQUIRED',
      });
      return;
    }

    const financialContext = sanitiseFinancialContext(req.body?.financialContext);
    if (!financialContext) {
      res.status(400).json({
        error: 'Validated financial summary is required to generate the tax summary.',
        code: 'MISSING_CONTEXT',
      });
      return;
    }

    const data = await generateAITaxSummary({ financialContext });
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
});

export default router;
