import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogOut,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { UserAvatar } from '../components/UserAvatar';
import { ProfileData, ResidentialStatus } from '../types/tax';
import { getResidentialStatusLabel } from '../utils/formatters';

interface ProfilePageProps {
  profile: ProfileData;
  uid: string;
  emailVerified: boolean;
  onSaveProfile: (profile: ProfileData) => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteAccountData: () => Promise<void>;
}

export function ProfilePage({
  profile,
  uid,
  emailVerified,
  onSaveProfile,
  onLogout,
  onDeleteAccountData,
}: ProfilePageProps) {
  const [form, setForm] = useState<ProfileData>(profile);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const trimmedName = form.fullName.trim();
    if (trimmedName.length < 1 || trimmedName.length > 120) {
      setError('Full Name must be between 1 and 120 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({ ...form, fullName: trimmedName });
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save profile right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDeleteAccountData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete account data right now.'
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Authenticated Account · Cloud Sync"
        title="Profile"
        subtitle="View and manage your Firebase-authenticated taxpayer profile and stored account data."
        action={
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        }
      />

      {saved && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-[#EFF8F2] dark:border-emerald-900 dark:bg-emerald-950/40 px-4 py-3 text-sm text-[#146338] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Profile changes saved securely to Firestore.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
          <UserAvatar name={form.fullName} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 truncate">
              {form.fullName}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {form.email}
              <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              {getResidentialStatusLabel(form.residentialStatus)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <ShieldCheck
                className={`h-3.5 w-3.5 ${
                  emailVerified
                    ? 'text-[#15803D] dark:text-emerald-400'
                    : 'text-amber-600'
                }`}
              />
              <span>
                {emailVerified ? 'Email verified' : 'Email verification pending'} · UID:{' '}
                <span className="font-mono">{uid.slice(0, 12)}…</span>
              </span>
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={120}
                value={form.fullName}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, fullName: e.target.value }));
                  setSaved(false);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Registered Email Address (Read-Only)
              </label>
              <input
                id="profile-email"
                type="email"
                value={form.email}
                readOnly
                disabled
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Phone Number (Optional)
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={30}
                value={form.phone}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, phone: e.target.value }));
                  setSaved(false);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
              />
            </div>

            <div>
              <label
                htmlFor="profile-status"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Residential Status
              </label>
              <select
                id="profile-status"
                value={form.residentialStatus}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    residentialStatus: e.target.value as ResidentialStatus,
                  }));
                  setSaved(false);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
              >
                <option value="resident">Resident (ROR)</option>
                <option value="rnor">Resident but Not Ordinarily Resident (RNOR)</option>
                <option value="non-resident">Non-Resident (NRI)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-dob"
                className="block text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Date of Birth (Optional)
              </label>
              <input
                id="profile-dob"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, dateOfBirth: e.target.value }));
                  setSaved(false);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F2342] focus:ring-2 focus:ring-[#0F2342]/15"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:opacity-60 dark:bg-[#1E3A66] dark:hover:bg-[#274B82] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Data Deletion Section */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-red-200 dark:border-red-900/60 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-red-800 dark:text-red-300">
            Delete Stored Account Data
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
            Permanently removes your saved income details, deductions, tax calculations,
            reports, AI conversations, and profile document from Firestore, then signs
            you out.
          </p>
        </div>

        {confirmDelete ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDeleteAll()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Confirm Delete</span>
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-800 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete My Data</span>
          </button>
        )}
      </section>
    </div>
  );
}
