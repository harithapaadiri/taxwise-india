import { ChatConversation, StoredChatMessage } from '../types/tax';

const STORAGE_KEY = 'tsa_ai_chats_v1';
const MAX_CONVERSATIONS = 25;
const MAX_MESSAGES_PER_CHAT = 80;

function getStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitiseStoredMessage(raw: unknown): StoredChatMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    (obj.role !== 'user' && obj.role !== 'assistant') ||
    typeof obj.text !== 'string' ||
    typeof obj.timestamp !== 'string'
  ) {
    return null;
  }

  return {
    id: obj.id,
    role: obj.role,
    text: obj.text,
    timestamp: obj.timestamp,
    usedFinancialContext: Boolean(obj.usedFinancialContext),
    isError: Boolean(obj.isError),
  };
}

export function loadConversations(): ChatConversation[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: ChatConversation[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (
        typeof obj.id !== 'string' ||
        typeof obj.title !== 'string' ||
        typeof obj.createdAt !== 'string' ||
        typeof obj.updatedAt !== 'string' ||
        !Array.isArray(obj.messages)
      ) {
        continue;
      }
      const messages = obj.messages
        .map(sanitiseStoredMessage)
        .filter((msg): msg is StoredChatMessage => msg !== null)
        .slice(-MAX_MESSAGES_PER_CHAT);

      valid.push({
        id: obj.id,
        title: obj.title.slice(0, 80),
        createdAt: obj.createdAt,
        updatedAt: obj.updatedAt,
        messages,
      });
    }

    return valid.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

function persistConversations(conversations: ChatConversation[]): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    const trimmed = conversations
      .slice(0, MAX_CONVERSATIONS)
      .map((conv) => ({
        id: conv.id,
        title: conv.title.slice(0, 80),
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        messages: conv.messages.slice(-MAX_MESSAGES_PER_CHAT).map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          timestamp: m.timestamp,
          usedFinancialContext: Boolean(m.usedFinancialContext),
          isError: Boolean(m.isError),
        })),
      }));
    storage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

export function createConversation(title = 'New Tax Chat'): ChatConversation {
  const now = new Date().toISOString();
  const next: ChatConversation = {
    id: generateId('chat'),
    title: title.trim().slice(0, 80) || 'New Tax Chat',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
  const existing = loadConversations();
  persistConversations([next, ...existing]);
  return next;
}

export function deriveConversationTitle(firstQuestion: string): string {
  const cleaned = firstQuestion.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'New Tax Chat';
  return cleaned.length > 46 ? `${cleaned.slice(0, 46).trim()}…` : cleaned;
}

export function appendMessagesToConversation(
  conversationId: string,
  newMessages: StoredChatMessage[],
  autoTitleFrom?: string
): ChatConversation[] {
  const existing = loadConversations();
  const now = new Date().toISOString();
  let updated = existing.map((conv) => {
    if (conv.id !== conversationId) return conv;
    const isDefaultTitle = conv.title === 'New Tax Chat' && conv.messages.length === 0;
    return {
      ...conv,
      title:
        isDefaultTitle && autoTitleFrom
          ? deriveConversationTitle(autoTitleFrom)
          : conv.title,
      updatedAt: now,
      messages: [...conv.messages, ...newMessages].slice(-MAX_MESSAGES_PER_CHAT),
    };
  });

  if (!updated.some((c) => c.id === conversationId)) {
    updated = [
      {
        id: conversationId,
        title: autoTitleFrom ? deriveConversationTitle(autoTitleFrom) : 'New Tax Chat',
        createdAt: now,
        updatedAt: now,
        messages: newMessages.slice(-MAX_MESSAGES_PER_CHAT),
      },
      ...updated,
    ];
  }

  updated.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  persistConversations(updated);
  return updated;
}

export function renameConversation(
  conversationId: string,
  newTitle: string
): ChatConversation[] {
  const trimmed = newTitle.trim().slice(0, 80);
  if (!trimmed) return loadConversations();

  const updated = loadConversations().map((conv) =>
    conv.id === conversationId
      ? { ...conv, title: trimmed, updatedAt: new Date().toISOString() }
      : conv
  );
  persistConversations(updated);
  return updated;
}

export function clearConversationMessages(conversationId: string): ChatConversation[] {
  const updated = loadConversations().map((conv) =>
    conv.id === conversationId
      ? { ...conv, messages: [], updatedAt: new Date().toISOString() }
      : conv
  );
  persistConversations(updated);
  return updated;
}

export function deleteConversation(conversationId: string): ChatConversation[] {
  const updated = loadConversations().filter((conv) => conv.id !== conversationId);
  persistConversations(updated);
  return updated;
}

export function clearAllConversations(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
