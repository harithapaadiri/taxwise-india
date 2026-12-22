import { formatIndianInputDisplay } from '../utils/formatters';

interface TaxCurrencyInputProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  required?: boolean;
  onChange: (value: string) => void;
}

export function TaxCurrencyInput({
  id,
  label,
  value,
  error,
  hint,
  placeholder = '0',
  required = false,
  onChange,
}: TaxCurrencyInputProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
      >
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </label>
      <div className="relative">
        <span
          className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium text-slate-500 dark:text-slate-400"
          aria-hidden="true"
        >
          ₹
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => {
            const sanitized = e.target.value.replace(/[^0-9.,-]/g, '');
            onChange(sanitized);
          }}
          onBlur={() => {
            if (value && !value.trim().startsWith('-')) {
              const formatted = formatIndianInputDisplay(value);
              if (formatted) onChange(formatted);
            }
          }}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`w-full rounded-lg border bg-white dark:bg-slate-900 pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
            error
              ? 'border-red-500 focus:ring-red-200 dark:focus:ring-red-900'
              : 'border-slate-300 dark:border-slate-700 focus:border-[#0F2342] focus:ring-[#0F2342]/15 dark:focus:border-slate-400'
          }`}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
