import { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  meta?: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, meta, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-slate-200 dark:border-slate-800">
      <div className="min-w-0">
        {meta && (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            {meta}
          </p>
        )}
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0 flex items-center gap-3">{action}</div>}
    </div>
  );
}
