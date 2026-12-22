import { AlertCircle, Bot, ShieldCheck, User } from 'lucide-react';
import { StoredChatMessage } from '../types/tax';
import { parseStructuredText } from '../utils/aiResponseValidator';

interface ChatMessageBubbleProps {
  message: StoredChatMessage;
}

export function ChatMessageBubble({ message }: ChatMessageBubbleProps) {
  const timeLabel = formatTimestamp(message.timestamp);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end gap-3">
        <div className="max-w-[82%] rounded-xl bg-[#0F2342] text-white dark:bg-[#1E3A66] px-4 py-3">
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {message.text}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-300 text-right tabular-nums">
            {timeLabel}
          </p>
        </div>
        <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 mt-0.5 text-slate-700 dark:text-slate-200">
          <User className="h-4 w-4" />
        </div>
      </div>
    );
  }

  if (message.isError) {
    return (
      <div className="flex justify-start gap-3" role="alert">
        <div className="h-8 w-8 rounded-full bg-red-50 dark:bg-red-950/60 flex items-center justify-center shrink-0 mt-0.5 text-red-700 dark:text-red-400">
          <AlertCircle className="h-4 w-4" />
        </div>
        <div className="max-w-[82%] rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 px-4 py-3">
          <p className="text-sm text-red-800 dark:text-red-200 leading-relaxed whitespace-pre-wrap break-words">
            {message.text}
          </p>
          <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400 tabular-nums">
            {timeLabel}
          </p>
        </div>
      </div>
    );
  }

  const blocks = parseStructuredText(message.text);

  return (
    <div className="flex justify-start gap-3">
      <div className="h-8 w-8 rounded-full bg-[#EFF8F2] dark:bg-emerald-950/60 flex items-center justify-center shrink-0 mt-0.5 text-[#15803D] dark:text-emerald-400">
        <Bot className="h-4 w-4" />
      </div>
      <div className="max-w-[85%] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3 space-y-2">
        {blocks.map((block, index) => {
          if (block.kind === 'heading') {
            return (
              <h3
                key={index}
                className="font-display text-[13px] font-semibold text-slate-900 dark:text-slate-100 pt-1 first:pt-0"
              >
                {block.text}
              </h3>
            );
          }
          if (block.kind === 'bullet') {
            return (
              <div
                key={index}
                className="flex items-start gap-2 text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 rounded-full bg-[#0F2342] dark:bg-slate-400 shrink-0"
                />
                <span className="break-words">{block.text}</span>
              </div>
            );
          }
          return (
            <p
              key={index}
              className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed break-words"
            >
              {block.text}
            </p>
          );
        })}

        <div className="pt-2 mt-2 border-t border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            {message.usedFinancialContext ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5 text-[#15803D] dark:text-emerald-400" />
                <span>Educational AI response · Used sanitised FY 2025–26 summary</span>
              </>
            ) : (
              <span>Educational AI response</span>
            )}
          </span>
          <span className="tabular-nums">{timeLabel}</span>
        </div>
      </div>
    </div>
  );
}

function formatTimestamp(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
