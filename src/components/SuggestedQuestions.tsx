import { SUGGESTED_QUESTION_GROUPS } from '../utils/aiPromptTemplates';

interface SuggestedQuestionsProps {
  onSelectQuestion: (question: string) => void;
  disabled?: boolean;
  hasIncomeData: boolean;
  consentGiven: boolean;
}

export function SuggestedQuestions({
  onSelectQuestion,
  disabled = false,
  hasIncomeData,
  consentGiven,
}: SuggestedQuestionsProps) {
  return (
    <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-5">
      <div>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          Suggested Questions
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Select any question to ask the Gemini AI Tax Assistant right away.
        </p>
      </div>

      <div className="space-y-4">
        {SUGGESTED_QUESTION_GROUPS.map((group) => {
          const contextUnavailable =
            group.requiresContext && (!hasIncomeData || !consentGiven);

          return (
            <div key={group.id} className="space-y-2">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <h3 className="font-display text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                  {group.category}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {group.description}
                </p>
              </div>

              {contextUnavailable && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-lg px-2.5 py-1.5">
                  {!hasIncomeData
                    ? 'Enter income details first to ask about your calculation.'
                    : 'Enable the consent toggle above to include your validated FY 2025–26 summary.'}
                </p>
              )}

              <div className="space-y-1.5">
                {group.questions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={disabled || contextUnavailable}
                    onClick={() => onSelectQuestion(question)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 hover:bg-[#F2F5FA] hover:border-[#0F2342]/30 disabled:opacity-55 disabled:cursor-not-allowed dark:bg-slate-800/40 dark:hover:bg-slate-800 px-3 py-2 text-[13px] font-medium text-slate-800 dark:text-slate-200 leading-snug transition-colors"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
