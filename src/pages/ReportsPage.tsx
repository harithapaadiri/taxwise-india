import { useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Eye,
  Loader2,
  Printer,
  Trash2,
} from 'lucide-react';
import { AISummaryCard } from '../components/AISummaryCard';
import { PageHeader } from '../components/PageHeader';
import { hasAnyIncomeEntered } from '../services/incomeService';
import { SimulationOutcome } from '../services/taxOptimisationService';
import {
  buildOptimisationReport,
  formatReportAsText,
} from '../services/taxReportService';
import {
  DeductionDetailsForm,
  IncomeDetailsForm,
  NavSection,
  SavedTaxReport,
} from '../types/tax';
import { formatINR, getFinancialYearLabel } from '../utils/formatters';
import { TaxOptimisationReportPage } from './TaxOptimisationReportPage';

interface ReportsPageProps {
  income: IncomeDetailsForm;
  deductions: DeductionDetailsForm;
  simulationOutcome?: SimulationOutcome;
  savedReports: SavedTaxReport[];
  onSaveReport: (params: {
    reportTitle: string;
    financialYear: IncomeDetailsForm['financialYear'];
    reportType: SavedTaxReport['reportType'];
    reportContent: string;
    grossTotalIncome?: number;
    oldRegimeTax?: number;
    newRegimeTax?: number;
    recommendedRegime?: 'old' | 'new' | 'equal' | 'incomparable';
    isSimulation?: boolean;
  }) => Promise<void>;
  onDeleteReport: (reportId: string) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function ReportsPage({
  income,
  deductions,
  simulationOutcome,
  savedReports,
  onSaveReport,
  onDeleteReport,
  onNavigate,
}: ReportsPageProps) {
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [viewingReport, setViewingReport] = useState<SavedTaxReport | null>(null);

  const hasIncome = hasAnyIncomeEntered(income);
  const report = hasIncome
    ? buildOptimisationReport(income, deductions, simulationOutcome)
    : null;

  const handleSaveCurrentReport = async () => {
    if (!report || saving) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      const comparison = report.optimisationAnalysis.comparison;
      await onSaveReport({
        reportTitle: `FY ${getFinancialYearLabel(comparison.financialYear)} Tax Optimisation Report${
          simulationOutcome ? ' (Simulation)' : ''
        }`,
        financialYear: comparison.financialYear,
        reportType: 'optimisation',
        reportContent: formatReportAsText(report),
        grossTotalIncome: comparison.incomeSummary.grossTotalBeforeExemptions,
        oldRegimeTax: comparison.oldRegime.totalTaxLiability,
        newRegimeTax: comparison.newRegime.totalTaxLiability,
        recommendedRegime: comparison.lowerTaxRegime,
        isSimulation: Boolean(simulationOutcome),
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  if (viewingReport) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setViewingReport(null)}
          className="text-sm font-medium text-[#0F2342] dark:text-slate-200 hover:underline print:hidden"
        >
          ← Back to Tax Reports
        </button>
        <AISummaryCard
          title={viewingReport.reportTitle}
          subtitle={`FY ${getFinancialYearLabel(viewingReport.financialYear)} · ${
            viewingReport.reportType === 'ai-summary'
              ? 'AI Educational Summary'
              : 'Tax Optimisation Report'
          }${viewingReport.isSimulation ? ' · Hypothetical Simulation' : ''}`}
          content={viewingReport.reportContent}
          generatedAt={viewingReport.createdAt}
          showPrint={true}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Saved Cloud Reports History */}
      {savedReports.length > 0 && (
        <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Saved Reports ({savedReports.length})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Stored in Cloud Firestore
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {savedReports.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.reportTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString('en-IN')} · FY{' '}
                    {getFinancialYearLabel(item.financialYear)}
                    {typeof item.grossTotalIncome === 'number'
                      ? ` · Gross ${formatINR(item.grossTotalIncome)}`
                      : ''}
                    {item.isSimulation ? ' · Simulation' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewingReport(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewingReport(item);
                      setTimeout(() => window.print(), 150);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteReport(item.id)}
                    aria-label={`Delete report ${item.reportTitle}`}
                    className="inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!report ? (
        <div className="space-y-6">
          <PageHeader
            meta="FY 2025–26 · Tax Optimisation Report"
            title="Tax Reports"
            subtitle="Generate your Personalised Tax Optimisation Report once income details have been entered."
          />
          <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              No report data available yet
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Complete the Income Details form to unlock printable PDF reports,
              downloadable text summaries, and cloud report saving.
            </p>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.IncomeDetails)}
              className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#0F2342] hover:bg-[#163159] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <span>Enter Income Details</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-3 print:hidden">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Saved to Firestore
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveCurrentReport()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
              <span>{saving ? 'Saving...' : 'Save Report to Cloud'}</span>
            </button>
          </div>
          <TaxOptimisationReportPage report={report} />
        </div>
      )}
    </div>
  );
}
