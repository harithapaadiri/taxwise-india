import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Eraser,
  Info,
  Loader2,
  MessageSquarePlus,
  Pencil,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ChatMessageBubble } from '../components/ChatMessageBubble';
import { PageHeader } from '../components/PageHeader';
import { SuggestedQuestions } from '../components/SuggestedQuestions';
import { deriveConversationTitle } from '../services/chatHistoryService';
import {
  createAIConversationInFirestore,
  deleteAIConversationFromFirestore,
  deleteAllAIConversationsForUser,
  loadAIConversationsFromFirestore,
  renameAIConversationInFirestore,
  updateAIConversationMessages,
} from '../services/firestoreService';
import {
  AIHealthStatus,
  checkAIHealth,
  sendTaxAssistantMessage,
} from '../services/geminiService';
import { hasAnyIncomeEntered } from '../services/incomeService';
import {
  ChatConversation,
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
  StoredChatMessage,
} from '../types/tax';
import { AI_EDUCATIONAL_DISCLAIMER } from '../utils/aiPromptTemplates';
import { buildSanitisedFinancialContext } from '../utils/financialContextBuilder';

interface AiAssistantPageProps {
  uid: string;
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  onNavigate: (section: NavSection) => void;
}

const WELCOME_TEXT =
  'Hello. I am the Gemini AI Tax Assistant. I explain Indian income tax concepts, regimes, and deductions for FY 2025–26 (AY 2026–27) in simple language. Optionally enable the consent checkbox if you would like me to explain your validated calculation summary without sharing your personal contact details.';

export function AiAssistantPage({
  uid,
  income,
  deductions,
  onNavigate,
}: AiAssistantPageProps) {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string>('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [health, setHealth] = useState<AIHealthStatus | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const hasIncomeData = useMemo(() => hasAnyIncomeEntered(income), [income]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0] ?? null,
    [conversations, activeId]
  );

  useEffect(() => {
    let mounted = true;
    setLoadingHistory(true);
    setSyncError(null);

    loadAIConversationsFromFirestore(uid)
      .then(async (existing) => {
        if (!mounted) return;
        if (existing.length > 0) {
          setConversations(existing);
          setActiveId(existing[0].id);
        } else {
          const fresh = await createAIConversationInFirestore(uid, 'New Tax Chat');
          if (!mounted) return;
          setConversations([fresh]);
          setActiveId(fresh.id);
        }
      })
      .catch(() => {
        if (mounted) {
          setSyncError(
            'Unable to load your saved conversations right now. Please try refreshing.'
          );
        }
      })
      .finally(() => {
        if (mounted) setLoadingHistory(false);
      });

    return () => {
      mounted = false;
    };
  }, [uid]);

  useEffect(() => {
    let mounted = true;
    checkAIHealth()
      .then((status) => {
        if (mounted) setHealth(status);
      })
      .catch(() => {
        if (mounted) setHealth(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasIncomeData && consentGiven) {
      setConsentGiven(false);
    }
  }, [hasIncomeData, consentGiven]);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const handleNewChat = async () => {
    setSyncError(null);
    try {
      const next = await createAIConversationInFirestore(uid, 'New Tax Chat');
      setConversations((prev) => [next, ...prev]);
      setActiveId(next.id);
      setInput('');
      setConfirmDeleteId(null);
      setRenamingId(null);
    } catch {
      setSyncError('Unable to create a new conversation right now.');
    }
  };

  const handleClearCurrent = async () => {
    if (!activeConversation) return;
    setSyncError(null);
    try {
      await updateAIConversationMessages(activeConversation.id, []);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? { ...c, messages: [], updatedAt: new Date().toISOString() }
            : c
        )
      );
    } catch {
      setSyncError('Unable to clear this conversation right now.');
    }
  };

  const handleStartRename = (conv: ChatConversation) => {
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
    setConfirmDeleteId(null);
  };

  const handleSaveRename = async (convId: string) => {
    const trimmed = renameDraft.trim().slice(0, 100);
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    setSyncError(null);
    try {
      await renameAIConversationInFirestore(convId, trimmed);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, title: trimmed, updatedAt: new Date().toISOString() }
            : c
        )
      );
      setRenamingId(null);
      setRenameDraft('');
    } catch {
      setSyncError('Unable to rename conversation right now.');
    }
  };

  const handleDeleteChat = async (convId: string) => {
    setSyncError(null);
    try {
      await deleteAIConversationFromFirestore(convId);
      let remaining = conversations.filter((c) => c.id !== convId);
      if (remaining.length === 0) {
        const fresh = await createAIConversationInFirestore(uid, 'New Tax Chat');
        remaining = [fresh];
      }
      setConversations(remaining);
      if (activeId === convId) {
        setActiveId(remaining[0].id);
      }
      setConfirmDeleteId(null);
    } catch {
      setSyncError('Unable to delete conversation right now.');
    }
  };

  const handleClearAllChats = async () => {
    setSyncError(null);
    try {
      await deleteAllAIConversationsForUser(uid);
      const fresh = await createAIConversationInFirestore(uid, 'New Tax Chat');
      setConversations([fresh]);
      setActiveId(fresh.id);
      setConfirmClearAll(false);
      setConfirmDeleteId(null);
    } catch {
      setSyncError('Unable to clear conversation history right now.');
    }
  };

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || sending || !activeConversation) return;

    const currentConvId = activeConversation.id;
    const nowIso = new Date().toISOString();
    const userMessage: StoredChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: nowIso,
    };

    const priorTurns = activeConversation.messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const isDefaultTitle =
      activeConversation.title === 'New Tax Chat' &&
      activeConversation.messages.length === 0;
    const nextTitle = isDefaultTitle
      ? deriveConversationTitle(trimmed)
      : activeConversation.title;

    const messagesAfterUser = [...activeConversation.messages, userMessage].slice(-80);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentConvId
          ? {
              ...c,
              title: nextTitle,
              messages: messagesAfterUser,
              updatedAt: nowIso,
            }
          : c
      )
    );
    setInput('');
    setSending(true);
    setSyncError(null);
    scrollToBottom();

    try {
      await updateAIConversationMessages(
        currentConvId,
        messagesAfterUser,
        isDefaultTitle ? nextTitle : undefined
      );

      const shouldShareContext = consentGiven && hasIncomeData;
      const financialContext = shouldShareContext
        ? buildSanitisedFinancialContext(income, deductions)
        : null;

      const response = await sendTaxAssistantMessage({
        message: trimmed,
        history: priorTurns,
        consentToShareContext: shouldShareContext,
        financialContext,
      });

      const assistantMessage: StoredChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: response.reply,
        timestamp: new Date().toISOString(),
        usedFinancialContext: response.usedFinancialContext,
      };

      const finalMessages = [...messagesAfterUser, assistantMessage].slice(-80);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === currentConvId
            ? { ...c, messages: finalMessages, updatedAt: assistantMessage.timestamp }
            : c
        )
      );
      await updateAIConversationMessages(currentConvId, finalMessages);
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to reach the Gemini AI Tax Assistant right now. Please try again.';
      const errorMessage: StoredChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: errorText,
        timestamp: new Date().toISOString(),
        isError: true,
      };
      const withError = [...messagesAfterUser, errorMessage].slice(-80);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === currentConvId
            ? { ...c, messages: withError, updatedAt: errorMessage.timestamp }
            : c
        )
      );
      void updateAIConversationMessages(currentConvId, withError).catch(() => {});
    } finally {
      setSending(false);
      scrollToBottom();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(input);
  };

  const unconfigured = health !== null && !health.configured;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="FY 2025–26 · Cloud-Synced Educational Q&A"
        title="Gemini AI Tax Assistant"
        subtitle="Ask questions about Indian income tax rules, regimes, deductions, and your validated FY 2025–26 calculation results."
        action={
          <button
            type="button"
            onClick={() => void handleNewChat()}
            disabled={loadingHistory}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:opacity-60 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
        }
      />

      {unconfigured && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/70 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>
            The AI assistant service is not configured yet in this environment. Ask your
            workspace administrator to add the server-side AI credentials in Settings &gt;
            Secrets to enable live replies. Your tax calculator and optimisation tools
            continue to work normally.
          </p>
        </div>
      )}

      {syncError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>{syncError}</p>
        </div>
      )}

      {/* Privacy & Consent Control */}
      <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consentGiven}
            disabled={!hasIncomeData}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F2342] focus:ring-[#0F2342] disabled:opacity-50"
          />
          <span className="text-sm text-slate-700 dark:text-slate-200 leading-snug">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Share my validated FY 2025–26 financial summary
            </span>{' '}
            <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Optional opt-in. Sends only calculated totals and deduction caps — excludes
              your name, email, phone, and date of birth.
            </span>
          </span>
        </label>

        {!hasIncomeData ? (
          <button
            type="button"
            onClick={() => onNavigate(NavSection.IncomeDetails)}
            className="text-xs font-semibold text-[#0F2342] dark:text-slate-200 underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Enter income details
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
            <ShieldCheck
              className={`h-4 w-4 ${
                consentGiven
                  ? 'text-[#15803D] dark:text-emerald-400'
                  : 'text-slate-400'
              }`}
            />
            {consentGiven ? 'Summary sharing enabled' : 'General Q&A mode'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Conversation History List */}
          <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Saved Conversations ({conversations.length})
              </h2>
              {confirmClearAll ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Clear all?</span>
                  <button
                    type="button"
                    onClick={() => void handleClearAllChats()}
                    className="font-semibold text-red-700 dark:text-red-400 hover:underline"
                  >
                    Yes, clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-xs font-medium text-slate-500 hover:text-red-700 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                >
                  Clear all chats
                </button>
              )}
            </div>

            {loadingHistory ? (
              <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading your saved chats...</span>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversation?.id;
                  const isRenaming = renamingId === conv.id;
                  const isConfirmingDelete = confirmDeleteId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors border ${
                        isActive
                          ? 'border-[#0F2342]/30 bg-[#F2F5FA] dark:border-slate-600 dark:bg-slate-800/80'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {isRenaming ? (
                        <div className="flex-1 flex items-center gap-1.5 min-w-0">
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void handleSaveRename(conv.id);
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            aria-label="Rename conversation"
                            autoFocus
                            className="flex-1 min-w-0 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveRename(conv.id)}
                            aria-label="Save conversation name"
                            className="p-1 text-[#15803D] dark:text-emerald-400"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            aria-label="Cancel rename"
                            className="p-1 text-slate-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveId(conv.id)}
                            className="flex-1 text-left min-w-0 flex items-center justify-between gap-2"
                          >
                            <span
                              className={`truncate font-medium ${
                                isActive
                                  ? 'text-slate-900 dark:text-slate-50'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {conv.title}
                            </span>
                            <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                              {conv.messages.length} msg
                            </span>
                          </button>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleDeleteChat(conv.id)}
                                className="text-[11px] font-semibold text-red-700 dark:text-red-400"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] text-slate-500"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartRename(conv)}
                                aria-label={`Rename ${conv.title}`}
                                title="Rename chat"
                                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(conv.id)}
                                aria-label={`Delete ${conv.title}`}
                                title="Delete chat"
                                className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Main Chat Panel */}
          <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col min-h-[480px] max-h-[680px]">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-lg bg-[#0F2342] text-white dark:bg-[#1E3A66] flex items-center justify-center shrink-0">
                  <Bot className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeConversation?.title || 'Gemini AI Tax Assistant'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {unconfigured
                      ? 'API key configuration required'
                      : 'Powered by Google Gemini · Synced privately to your account'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleClearCurrent()}
                disabled={!activeConversation || activeConversation.messages.length === 0 || sending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors shrink-0"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear Conversation</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
              <div className="flex justify-start gap-3">
                <div className="h-8 w-8 rounded-full bg-[#EFF8F2] dark:bg-emerald-950/60 flex items-center justify-center shrink-0 mt-0.5 text-[#15803D] dark:text-emerald-400">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="max-w-[85%] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {WELCOME_TEXT}
                  </p>
                </div>
              </div>

              {activeConversation?.messages.map((message) => (
                <ChatMessageBubble key={message.id} message={message} />
              ))}

              {sending && (
                <div className="flex justify-start gap-3" aria-live="polite">
                  <div className="h-8 w-8 rounded-full bg-[#EFF8F2] dark:bg-emerald-950/60 flex items-center justify-center shrink-0 mt-0.5 text-[#15803D] dark:text-emerald-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Thinking through your tax question...
                    </p>
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1500}
                disabled={sending || loadingHistory}
                placeholder="Ask about FY 2025–26 slabs, deductions, regimes, or your summary..."
                aria-label="Message Gemini AI Tax Assistant"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending || loadingHistory}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:bg-slate-300 disabled:text-slate-500 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] dark:disabled:bg-slate-800 dark:disabled:text-slate-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Send</span>
              </button>
            </form>
          </section>

          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-[#F2F5FA] dark:border-slate-700 dark:bg-slate-800/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
            <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#0F2342] dark:text-slate-300" />
            <p>{AI_EDUCATIONAL_DISCLAIMER}</p>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <SuggestedQuestions
            onSelectQuestion={(q) => void submitQuestion(q)}
            disabled={sending || loadingHistory}
            hasIncomeData={hasIncomeData}
            consentGiven={consentGiven}
          />
        </aside>
      </div>
    </div>
  );
}
