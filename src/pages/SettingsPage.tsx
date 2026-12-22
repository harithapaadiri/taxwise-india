import { useState } from 'react';
import { CheckCircle2, Monitor, Moon, Sun } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { AppSettings, FinancialYear, ThemePreference } from '../types/tax';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ id, label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="py-4 flex items-center justify-between gap-6">
      <div>
        <label
          htmlFor={id}
          className="text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          {label}
        </label>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2342] ${
          checked ? 'bg-[#15803D]' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage({ settings, onUpdateSettings }: SettingsPageProps) {
  const [savedNotice, setSavedNotice] = useState(false);

  const flashSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleThemeChange = (theme: ThemePreference) => {
    onUpdateSettings({ ...settings, theme });
    flashSaved();
  };

  const handleFinancialYearChange = (financialYear: FinancialYear) => {
    onUpdateSettings({ ...settings, financialYear });
    flashSaved();
  };

  const handleToggle = (key: keyof AppSettings['notifications'], value: boolean) => {
    onUpdateSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [key]: value,
      },
    });
    flashSaved();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Workspace Preferences"
        title="Settings"
        subtitle="Manage appearance, default currency, active financial year, and notification preferences."
      />

      {savedNotice && (
        <div
          role="status"
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-[#EFF8F2] dark:border-emerald-900 dark:bg-emerald-950/40 px-4 py-2 text-xs font-medium text-[#146338] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Preferences updated.</span>
        </div>
      )}

      {/* Theme Preference */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Theme Preference
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Choose how the Tax Saving Assistant workspace appears on this device.
          </p>
        </div>
        <div className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ] as const
          ).map((option) => {
            const Icon = option.icon;
            const active = settings.theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleThemeChange(option.id)}
                aria-pressed={active}
                className={`flex items-center justify-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? 'border-[#0F2342] bg-[#0F2342] text-white dark:border-[#3B69AD] dark:bg-[#1E3A66]'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Regional & Tax Year Preferences */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Currency & Financial Year
          </h2>
        </div>
        <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="settings-currency"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Currency Preference
            </label>
            <select
              id="settings-currency"
              value={settings.currency}
              onChange={() => {
                onUpdateSettings({ ...settings, currency: 'INR' });
                flashSaved();
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            >
              <option value="INR">Indian Rupee — INR (₹)</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Default currency for Indian income tax reporting.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-fy"
              className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Financial Year Preference
            </label>
            <select
              id="settings-fy"
              value={settings.financialYear}
              onChange={(e) =>
                handleFinancialYearChange(e.target.value as FinancialYear)
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
            >
              <option value="2025-26">FY 2025–26 (AY 2026–27)</option>
              <option value="2024-25">FY 2024–25 (AY 2025–26)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Notification Preferences
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Select which alerts you would like to receive once notifications are activated.
          </p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <ToggleRow
            id="notif-filing"
            label="Filing deadline reminders"
            description="Alerts ahead of annual income tax return due dates."
            checked={settings.notifications.filingReminders}
            onChange={(val) => handleToggle('filingReminders', val)}
          />
          <ToggleRow
            id="notif-deduction"
            label="Deduction checklist reminders"
            description="Seasonal reminders to review eligible investment proofs."
            checked={settings.notifications.deductionUpdates}
            onChange={(val) => handleToggle('deductionUpdates', val)}
          />
          <ToggleRow
            id="notif-regime"
            label="Tax regime updates"
            description="Notifications when regime comparison rules are updated."
            checked={settings.notifications.regimeAlerts}
            onChange={(val) => handleToggle('regimeAlerts', val)}
          />
          <ToggleRow
            id="notif-reports"
            label="Report availability"
            description="Updates when downloadable tax summaries become ready."
            checked={settings.notifications.reportReady}
            onChange={(val) => handleToggle('reportReady', val)}
          />
        </div>
      </section>
    </div>
  );
}
