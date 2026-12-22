const MAX_AI_RESPONSE_LENGTH = 20_000;
const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export interface ValidatedAIResponse {
  isValid: boolean;
  text: string;
  error?: string;
}

/**
 * Validates and cleans plain-text AI responses before rendering.
 * Never allows raw HTML interpretation — output is meant strictly for React text nodes.
 */
export function validateAIResponseText(raw: unknown): ValidatedAIResponse {
  if (typeof raw !== 'string') {
    return {
      isValid: false,
      text: '',
      error: 'Received an unexpected response format from the AI service.',
    };
  }

  const cleaned = raw.replace(CONTROL_CHAR_REGEX, '').trim();
  if (!cleaned) {
    return {
      isValid: false,
      text: '',
      error: 'The AI service returned an empty response. Please try again.',
    };
  }

  if (cleaned.length > MAX_AI_RESPONSE_LENGTH) {
    return {
      isValid: true,
      text: `${cleaned.slice(0, MAX_AI_RESPONSE_LENGTH)}\n\n[Response truncated for readability.]`,
    };
  }

  return { isValid: true, text: cleaned };
}

export type StructuredLineKind = 'heading' | 'bullet' | 'paragraph';

export interface StructuredLine {
  kind: StructuredLineKind;
  text: string;
}

/**
 * Splits plain-text AI output into safe structured blocks (headings, bullets, paragraphs)
 * so components can render clean typography strictly as React JSX text nodes.
 */
export function parseStructuredText(text: string): StructuredLine[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: StructuredLine[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Strip simple markdown bold markers for cleaner plain-text rendering
    const cleanBold = (value: string) => value.replace(/\*\*(.*?)\*\*/g, '$1').trim();

    if (/^#{1,4}\s+/.test(line)) {
      blocks.push({
        kind: 'heading',
        text: cleanBold(line.replace(/^#{1,4}\s+/, '')),
      });
      continue;
    }

    if (/^\d+\.\s+[A-Z]/.test(line) && line.length <= 90 && !line.endsWith('.')) {
      blocks.push({
        kind: 'heading',
        text: cleanBold(line),
      });
      continue;
    }

    if (/^\*\*[^*]+\*\*:?$/.test(line) && line.length <= 90) {
      blocks.push({
        kind: 'heading',
        text: cleanBold(line).replace(/:$/, ''),
      });
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      blocks.push({
        kind: 'bullet',
        text: cleanBold(line.replace(/^[-*•]\s+/, '')),
      });
      continue;
    }

    blocks.push({
      kind: 'paragraph',
      text: cleanBold(line),
    });
  }

  return blocks;
}
