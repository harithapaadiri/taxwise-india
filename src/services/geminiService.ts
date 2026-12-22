import { SanitisedFinancialContext } from '../types/tax';
import { validateAIResponseText } from '../utils/aiResponseValidator';
import { getAuthIdToken } from './authService';

const CLIENT_TIMEOUT_MS = 35_000;

export interface AIHealthStatus {
  status: 'ready' | 'unconfigured';
  configured: boolean;
  model: string;
}

export interface AIChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AIChatResponse {
  reply: string;
  model: string;
  usedFinancialContext: boolean;
}

export interface AITextResponse {
  text: string;
  model: string;
}

export class AIClientError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'CLIENT_ERROR') {
    super(message);
    this.name = 'AIClientError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

async function requestAI<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (options.method !== 'GET') {
      const idToken = await getAuthIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
    }

    const response = await fetch(`/api/ai${path}`, {
      method: options.method ?? 'POST',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const errorObj = (payload ?? {}) as { error?: string; code?: string };
      throw new AIClientError(
        errorObj.error || 'Unable to complete the AI request right now.',
        response.status,
        errorObj.code || 'HTTP_ERROR'
      );
    }

    return payload as T;
  } catch (err) {
    if (err instanceof AIClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AIClientError(
        'The request took too long to complete. Please try again in a moment.',
        504,
        'TIMEOUT'
      );
    }
    throw new AIClientError(
      'Unable to reach the AI assistant server. Please check your connection and try again.',
      503,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function checkAIHealth(): Promise<AIHealthStatus> {
  return requestAI<AIHealthStatus>('/health', { method: 'GET' });
}

export async function sendTaxAssistantMessage(params: {
  message: string;
  history: AIChatTurn[];
  consentToShareContext: boolean;
  financialContext?: SanitisedFinancialContext | null;
}): Promise<AIChatResponse> {
  const data = await requestAI<AIChatResponse>('/chat', {
    method: 'POST',
    body: {
      message: params.message,
      history: params.history.slice(-10),
      consentToShareContext: params.consentToShareContext,
      financialContext: params.consentToShareContext
        ? params.financialContext ?? null
        : null,
    },
  });

  const validated = validateAIResponseText(data.reply);
  if (!validated.isValid) {
    throw new AIClientError(
      validated.error || 'The AI service returned an invalid reply.',
      502,
      'INVALID_RESPONSE'
    );
  }

  return {
    reply: validated.text,
    model: data.model,
    usedFinancialContext: Boolean(data.usedFinancialContext),
  };
}

export async function fetchAIRecommendations(params: {
  consentToShareContext: boolean;
  financialContext: SanitisedFinancialContext;
}): Promise<AITextResponse> {
  const data = await requestAI<AITextResponse>('/recommendations', {
    method: 'POST',
    body: {
      consentToShareContext: params.consentToShareContext,
      financialContext: params.financialContext,
    },
  });

  const validated = validateAIResponseText(data.text);
  if (!validated.isValid) {
    throw new AIClientError(
      validated.error || 'The AI service returned an invalid recommendation.',
      502,
      'INVALID_RESPONSE'
    );
  }

  return { text: validated.text, model: data.model };
}

export async function fetchTaxCalculationExplanation(params: {
  question: string;
  consentToShareContext: boolean;
  financialContext: SanitisedFinancialContext;
}): Promise<AITextResponse> {
  const data = await requestAI<AITextResponse>('/explain-tax', {
    method: 'POST',
    body: {
      question: params.question,
      consentToShareContext: params.consentToShareContext,
      financialContext: params.financialContext,
    },
  });

  const validated = validateAIResponseText(data.text);
  if (!validated.isValid) {
    throw new AIClientError(
      validated.error || 'The AI service returned an invalid explanation.',
      502,
      'INVALID_RESPONSE'
    );
  }

  return { text: validated.text, model: data.model };
}

export async function fetchAITaxSummary(params: {
  consentToShareContext: boolean;
  financialContext: SanitisedFinancialContext;
}): Promise<AITextResponse> {
  const data = await requestAI<AITextResponse>('/tax-summary', {
    method: 'POST',
    body: {
      consentToShareContext: params.consentToShareContext,
      financialContext: params.financialContext,
    },
  });

  const validated = validateAIResponseText(data.text);
  if (!validated.isValid) {
    throw new AIClientError(
      validated.error || 'The AI service returned an invalid tax summary.',
      502,
      'INVALID_RESPONSE'
    );
  }

  return { text: validated.text, model: data.model };
}
