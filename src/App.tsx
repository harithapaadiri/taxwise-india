/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from './components/AppShell';
import { useAuth } from './context/AuthContext';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AIRecommendationsPage } from './pages/AIRecommendationsPage';
import { AITaxSummaryPage } from './pages/AITaxSummaryPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DeductionsPage } from './pages/DeductionsPage';
import { IncomeDetailsPage } from './pages/IncomeDetailsPage';
import { OptimisationSimulatorPage } from './pages/OptimisationSimulatorPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegimeComparisonPage } from './pages/RegimeComparisonPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TaxCalculatorPage } from './pages/TaxCalculatorPage';
import { TaxExplanationPage } from './pages/TaxExplanationPage';
import { TaxHistoryPage } from './pages/TaxHistoryPage';
import { TaxOptimisationPage } from './pages/TaxOptimisationPage';
import { TaxResultsPage } from './pages/TaxResultsPage';
import { logoutUser, resendVerificationEmail } from './services/authService';
import { clearAllConversations } from './services/chatHistoryService';
import { createEmptyDeductionForm } from './services/deductionService';
import {
  deleteAllUserData,
  deleteFinancialDataForFY,
  deleteTaxCalculationFromFirestore,
  deleteTaxReportFromFirestore,
  loadFinancialDataForFY,
  loadTaxCalculationsFromFirestore,
  loadTaxReportsFromFirestore,
  loadUserProfile,
  saveFinancialDataForFY,
  saveTaxCalculationToFirestore,
  saveTaxReportToFirestore,
  saveUserProfile,
  saveUserSettings,
} from './services/firestoreService';
import {
  createEmptyIncomeForm,
  hasAnyIncomeEntered,
} from './services/incomeService';
import { compareTaxRegimes } from './services/taxCalculationService';
import { clearDraftSnapshot } from './services/taxHistoryService';
import { SimulationOutcome } from './services/taxOptimisationService';
import {
  AppSettings,
  DeductionDetailsForm,
  FinancialYear,
  IncomeDetailsForm,
  NavSection,
  ProfileData,
  SavedTaxReport,
  TaxCalculationHistoryEntry,
  TaxComparisonResult,
  TaxDataSnapshot,
} from './types/tax';

const INITIAL_SETTINGS: AppSettings = {
  theme: 'light',
  currency: 'INR',
  financialYear: '2025-26',
  notifications: {
    filingReminders: true,
    deductionUpdates: true,
    regimeAlerts: false,
    reportReady: false,
  },
};

const EMPTY_PROFILE: ProfileData = {
  fullName: '',
  email: '',
  phone: '',
  residentialStatus: 'resident',
  dateOfBirth: '',
};

export default function App() {
  const { user, authReady, emailVerified, refreshAuthState } = useAuth();

  const [activeSection, setActiveSection] = useState<NavSection>(NavSection.Dashboard);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);
  const [incomeData, setIncomeData] = useState<IncomeDetailsForm>(() =>
    createEmptyIncomeForm('2025-26')
  );
  const [deductionData, setDeductionData] = useState<DeductionDetailsForm>(() =>
    createEmptyDeductionForm()
  );
  const [history, setHistory] = useState<TaxCalculationHistoryEntry[]>([]);
  const [savedReports, setSavedReports] = useState<SavedTaxReport[]>([]);
  const [latestResult, setLatestResult] = useState<TaxComparisonResult | null>(null);
  const [activeResultsView, setActiveResultsView] =
    useState<TaxComparisonResult | null>(null);
  const [simulationOutcome, setSimulationOutcome] = useState<
    SimulationOutcome | undefined
  >(undefined);

  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldUseDark =
        settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldUseDark);
    };

    applyTheme();

    if (settings.theme === 'system' && typeof window !== 'undefined') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [settings.theme]);

  const clearLocalUserState = () => {
    setProfile(EMPTY_PROFILE);
    setSettings(INITIAL_SETTINGS);
    setIncomeData(createEmptyIncomeForm('2025-26'));
    setDeductionData(createEmptyDeductionForm());
    setHistory([]);
    setSavedReports([]);
    setLatestResult(null);
    setActiveResultsView(null);
    setSimulationOutcome(undefined);
    setSyncError(null);
    setActiveSection(NavSection.Dashboard);
    clearDraftSnapshot();
    clearAllConversations();
    try {
      localStorage.removeItem('tsa_tax_history_v1');
    } catch {
      // Ignore storage errors
    }
  };

  // Load authenticated user's Firestore data once verified
  useEffect(() => {
    if (!authReady || !user || !emailVerified) return;

    let cancelled = false;
    setDataLoading(true);
    setSyncError(null);

    const hydrate = async () => {
      try {
        const userRecord = await loadUserProfile(
          user.uid,
          user.email || '',
          user.displayName || 'Taxpayer',
          INITIAL_SETTINGS
        );
        if (cancelled) return;

        setProfile(userRecord.profile);
        setSettings(userRecord.settings);

        const [fyData, calcs, reports] = await Promise.all([
          loadFinancialDataForFY(user.uid, userRecord.settings.financialYear),
          loadTaxCalculationsFromFirestore(user.uid),
          loadTaxReportsFromFirestore(user.uid),
        ]);
        if (cancelled) return;

        setIncomeData(fyData.income);
        setDeductionData(fyData.deductions);
        setHistory(calcs);
        setLatestResult(calcs.length > 0 ? calcs[0].result : null);
        setSavedReports(reports);
      } catch (err) {
        if (!cancelled) {
          setSyncError(
            err instanceof Error && err.message.includes('Quota exceeded')
              ? 'Daily Firestore quota exceeded. Please try again tomorrow (midnight Pacific).'
              : 'Unable to load your saved cloud data right now. Please refresh or check your connection.'
          );
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, emailVerified]);

  const handleLogout = async () => {
    clearLocalUserState();
    await logoutUser();
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveResultsView(null);
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleSaveDraft = (
    nextIncome: IncomeDetailsForm,
    nextDeductions: DeductionDetailsForm
  ) => {
    setIncomeData(nextIncome);
    setDeductionData(nextDeductions);
    setSimulationOutcome(undefined);
    if (!user || !emailVerified) return;

    void saveFinancialDataForFY(user.uid, nextIncome, nextDeductions).catch(() => {
      setSyncError('Unable to sync your financial draft to Firestore right now.');
    });
  };

  const handleResetAll = () => {
    const fy = settings.financialYear;
    setIncomeData(createEmptyIncomeForm(fy));
    setDeductionData(createEmptyDeductionForm());
    setSimulationOutcome(undefined);
    if (user && emailVerified) {
      void deleteFinancialDataForFY(user.uid, fy).catch(() => {
        setSyncError('Unable to delete saved financial data from Firestore right now.');
      });
    }
  };

  const handleSaveCalculation = (
    snapshot: TaxDataSnapshot,
    result: TaxComparisonResult
  ) => {
    setIncomeData(snapshot.income);
    setDeductionData(snapshot.deductions);
    setLatestResult(result);
    setSimulationOutcome(undefined);

    if (!user || !emailVerified) return;
    void Promise.all([
      saveFinancialDataForFY(user.uid, snapshot.income, snapshot.deductions),
      saveTaxCalculationToFirestore(user.uid, snapshot, result),
    ])
      .then(async () => {
        const refreshed = await loadTaxCalculationsFromFirestore(user.uid);
        setHistory(refreshed);
        setLatestResult(refreshed.length > 0 ? refreshed[0].result : result);
      })
      .catch(() => {
        setSyncError('Unable to save this tax calculation to Firestore right now.');
      });
  };

  const handleDetailedCalculate = (
    nextIncome: IncomeDetailsForm,
    nextDeductions: DeductionDetailsForm
  ) => {
    const result = compareTaxRegimes(nextIncome, nextDeductions);
    handleSaveCalculation(
      { income: nextIncome, deductions: nextDeductions },
      result
    );
    setActiveResultsView(result);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenHistoryEntry = (entry: TaxCalculationHistoryEntry) => {
    setActiveResultsView(entry.result);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleDeleteHistoryEntry = (id: string) => {
    if (!user || !emailVerified) return;
    void deleteTaxCalculationFromFirestore(id)
      .then(() => {
        setHistory((prev) => {
          const updated = prev.filter((item) => item.id !== id);
          setLatestResult(updated.length > 0 ? updated[0].result : null);
          return updated;
        });
      })
      .catch(() => {
        setSyncError('Unable to delete this calculation record right now.');
      });
  };

  const handleSaveProfile = async (nextProfile: ProfileData) => {
    if (!user) return;
    await saveUserProfile(user.uid, nextProfile);
    setProfile(nextProfile);
  };

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    const fyChanged = nextSettings.financialYear !== settings.financialYear;
    setSettings(nextSettings);

    if (!user || !emailVerified) return;
    void saveUserSettings(user.uid, nextSettings).catch(() => {
      setSyncError('Unable to save preferences right now.');
    });

    if (fyChanged) {
      const targetFy: FinancialYear = nextSettings.financialYear;
      void loadFinancialDataForFY(user.uid, targetFy)
        .then((fyData) => {
          setIncomeData(fyData.income);
          setDeductionData(fyData.deductions);
          setSimulationOutcome(undefined);
        })
        .catch(() => {
          setSyncError(`Unable to load saved records for FY ${targetFy}.`);
        });
    }
  };

  const handleSaveReport = async (params: {
    reportTitle: string;
    financialYear: FinancialYear;
    reportType: SavedTaxReport['reportType'];
    reportContent: string;
    grossTotalIncome?: number;
    oldRegimeTax?: number;
    newRegimeTax?: number;
    recommendedRegime?: 'old' | 'new' | 'equal' | 'incomparable';
    isSimulation?: boolean;
  }) => {
    if (!user) return;
    const saved = await saveTaxReportToFirestore(user.uid, params);
    setSavedReports((prev) => [saved, ...prev]);
  };

  const handleDeleteReport = async (reportId: string) => {
    await deleteTaxReportFromFirestore(reportId);
    setSavedReports((prev) => prev.filter((item) => item.id !== reportId));
  };

  const handleDeleteAccountData = async () => {
    if (!user) return;
    await deleteAllUserData(user.uid);
    await handleLogout();
  };

  // ---- Auth Readiness Gate ----
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-[#0B1220]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-[#0F2342] dark:text-slate-200" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Checking authentication session...
          </p>
        </div>
      </div>
    );
  }

  // ---- Protected Route Gate: Sign-in Required ----
  if (!user) {
    return <AuthPage />;
  }

  // ---- Email Verification Gate ----
  if (!emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-[#0B1220] p-6">
        <div className="max-w-md w-full rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 space-y-5 text-center">
          <div className="h-12 w-12 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            <MailCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Verify your email address
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              To protect your private tax records, please verify{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {user.email}
              </span>{' '}
              using the link sent to your inbox, then click refresh below.
            </p>
          </div>

          {verifyMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200 text-left">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{verifyMessage}</span>
            </div>
          )}

          {verifyError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40 px-3 py-2 text-xs text-red-800 dark:text-red-200 text-left">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{verifyError}</span>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={verifyBusy}
              onClick={() => {
                setVerifyBusy(true);
                setVerifyError(null);
                setVerifyMessage(null);
                void refreshAuthState()
                  .catch(() =>
                    setVerifyError('Unable to refresh account status right now.')
                  )
                  .finally(() => setVerifyBusy(false));
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RefreshCw className={`h-4 w-4 ${verifyBusy ? 'animate-spin' : ''}`} />
              <span>I&apos;ve Verified — Refresh</span>
            </button>

            <button
              type="button"
              disabled={verifyBusy}
              onClick={() => {
                setVerifyBusy(true);
                setVerifyError(null);
                setVerifyMessage(null);
                void resendVerificationEmail(user)
                  .then(() =>
                    setVerifyMessage('A new verification email has been sent.')
                  )
                  .catch(() =>
                    setVerifyError(
                      'Please wait a minute before requesting another verification email.'
                    )
                  )
                  .finally(() => setVerifyBusy(false));
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full inline-flex items-center justify-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 pt-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out and use a different account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const incomeSaved = hasAnyIncomeEntered(incomeData);

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      userName={profile.fullName || user.displayName || 'Taxpayer'}
      userEmail={profile.email || user.email || ''}
      financialYear={settings.financialYear}
    >
      {syncError && (
        <div
          role="alert"
          className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <span>{syncError}</span>
          <button
            type="button"
            onClick={() => setSyncError(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {dataLoading ? (
        <div className="py-20 flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-[#0F2342] dark:text-slate-200" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Loading your saved tax records...
          </p>
        </div>
      ) : activeResultsView ? (
        <TaxResultsPage
          result={activeResultsView}
          onNavigate={handleSelectSection}
          onBack={() => setActiveResultsView(null)}
        />
      ) : (
        <>
          {activeSection === NavSection.Dashboard && (
            <DashboardPage
              financialYear={settings.financialYear}
              incomeSaved={incomeSaved}
              latestResult={latestResult}
              history={history}
              onNavigate={handleSelectSection}
              onOpenHistoryEntry={handleOpenHistoryEntry}
            />
          )}

          {activeSection === NavSection.IncomeDetails && (
            <IncomeDetailsPage
              income={incomeData}
              deductions={deductionData}
              onSaveDraft={handleSaveDraft}
              onCalculateTax={handleDetailedCalculate}
              onReset={handleResetAll}
            />
          )}

          {activeSection === NavSection.TaxCalculator && (
            <TaxCalculatorPage
              defaultFinancialYear={settings.financialYear}
              onSaveCalculation={handleSaveCalculation}
              onOpenDetailedEntry={() =>
                handleSelectSection(NavSection.IncomeDetails)
              }
            />
          )}

          {activeSection === NavSection.RegimeComparison && (
            <RegimeComparisonPage
              income={incomeData}
              deductions={deductionData}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === NavSection.TaxOptimisation && (
            <TaxOptimisationPage
              income={incomeData}
              deductions={deductionData}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === NavSection.OptimisationSimulator && (
            <OptimisationSimulatorPage
              income={incomeData}
              deductions={deductionData}
              onNavigate={handleSelectSection}
              onSaveSimulationOutcome={setSimulationOutcome}
            />
          )}

          {activeSection === NavSection.Deductions && <DeductionsPage />}

          {activeSection === NavSection.AiAssistant && (
            <AiAssistantPage
              uid={user.uid}
              income={incomeData}
              deductions={deductionData}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === NavSection.AIRecommendations && (
            <AIRecommendationsPage
              income={incomeData}
              deductions={deductionData}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === NavSection.TaxExplanation && (
            <TaxExplanationPage
              latestResult={latestResult}
              history={history}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === NavSection.AITaxSummary && (
            <AITaxSummaryPage
              income={incomeData}
              deductions={deductionData}
              onNavigate={handleSelectSection}
              onSaveReport={handleSaveReport}
            />
          )}

          {activeSection === NavSection.Reports && (
            <ReportsPage
              income={incomeData}
              deductions={deductionData}
              simulationOutcome={simulationOutcome}
              savedReports={savedReports}
              onSaveReport={handleSaveReport}
              onDeleteReport={handleDeleteReport}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === NavSection.TaxHistory && (
            <TaxHistoryPage
              history={history}
              onOpenEntry={handleOpenHistoryEntry}
              onDeleteEntry={handleDeleteHistoryEntry}
              onStartNew={() => handleSelectSection(NavSection.IncomeDetails)}
            />
          )}

          {activeSection === NavSection.Profile && (
            <ProfilePage
              profile={profile}
              uid={user.uid}
              emailVerified={emailVerified}
              onSaveProfile={handleSaveProfile}
              onLogout={handleLogout}
              onDeleteAccountData={handleDeleteAccountData}
            />
          )}

          {activeSection === NavSection.Settings && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeSection === NavSection.PrivacyPolicy && <PrivacyPolicyPage />}
        </>
      )}
    </AppShell>
  );
}
