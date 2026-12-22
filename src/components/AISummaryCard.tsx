import { useState } from 'react';
import { Check, Copy, Info, Printer, RefreshCw } from 'lucide-react';
import { AI_EDUCATIONAL_DISCLAIMER } from '../utils/aiPromptTemplates';
import { parseStructuredText } from '../utils/aiResponseValidator';

interface AISummaryCardProps {
  title: string;
  subtitle?: string;
  content: string;
  model?: string;
  generatedAt?: string;
  loading?: boolean;
  onRegenerate?: () => void;
  showPrint?: boolean;
}

export function AISummaryCard({
  title,
  subtitle,
  content,
  model,
  generatedAt,
  loading = false,
  onRegenerate,
  showPrint = true,
}: AISummaryCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const blocks = parseStructuredText(content);

  return (
    <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden print:border-0">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:px-0">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {title}
          </h2>
          {(subtitle || model || generatedAt) && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {[
                subtitle,
                model ? `Model: ${model}` : null,
                generatedAt
                  ? `Generated ${new Date(generatedAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#15803D] dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          {showPrint && (
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2342] hover:bg-[#163159] dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-3 py-2 text-xs font-semibold text-white transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-6 py-5 space-y-3 print:px-0">
        {blocks.map((block, index) => {
          if (block.kind === 'heading') {
            return (
              <h3
                key={index}
                className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 pt-3 first:pt-0 border-t border-slate-100 dark:border-slate-800 first:border-t-0"
              >
                {block.text}
              </h3>
            );
          }
          if (block.kind === 'bullet') {
            return (
              <div
                key={index}
                className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 rounded-full bg-[#0F2342] dark:bg-slate-400 shrink-0"
                />
                <span>{block.text}</span>
              </div>
            );
          }
          return (
            <p
              key={index}
              className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
            >
              {block.text}
            </p>
          );
        })}
      </div>

      <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#0F2342] dark:text-slate-300" />
        <p>{AI_EDUCATIONAL_DISCLAIMER}</p>
      </div>
    </section>
  );
}
