import {
  DeductionDetailsForm,
  IncomeDetailsForm,
} from '../types/tax';
import { formatINR, getFinancialYearLabel, getResidentialStatusLabel } from '../utils/formatters';
import { getTaxpayerCategoryLabel } from '../utils/taxValidation';
import { buildRegimeComparisonAnalysis } from './regimeComparisonService';
import { generateTaxRecommendations } from './recommendationService';
import {
  analyseTaxOptimisation,
  SimulationOutcome,
} from './taxOptimisationService';

export interface OptimisationReportData {
  title: string;
  generatedAt: string;
  taxpayerName: string;
  financialYearLabel: string;
  assessmentYearLabel: string;
  residentialStatusLabel: string;
  taxpayerCategoryLabel: string;
  comparisonAnalysis: ReturnType<typeof buildRegimeComparisonAnalysis>;
  optimisationAnalysis: ReturnType<typeof analyseTaxOptimisation>;
  recommendations: ReturnType<typeof generateTaxRecommendations>;
  simulationOutcome?: SimulationOutcome;
}

export function buildOptimisationReport(
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm,
  simulationOutcome?: SimulationOutcome
): OptimisationReportData {
  const comparisonAnalysis = buildRegimeComparisonAnalysis(income, deductions);
  const optimisationAnalysis = analyseTaxOptimisation(income, deductions);
  const recommendations = generateTaxRecommendations(income, deductions);

  return {
    title: 'Personalised Tax Optimisation Report – FY 2025–26',
    generatedAt: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
    taxpayerName: income.fullName.trim() || 'Taxpayer',
    financialYearLabel: getFinancialYearLabel(income.financialYear),
    assessmentYearLabel:
      optimisationAnalysis.comparison.assessmentYear,
    residentialStatusLabel: getResidentialStatusLabel(income.residentialStatus),
    taxpayerCategoryLabel: getTaxpayerCategoryLabel(income.taxpayerCategory),
    comparisonAnalysis,
    optimisationAnalysis,
    recommendations,
    simulationOutcome,
  };
}

export function formatReportAsText(report: OptimisationReportData): string {
  const comp = report.optimisationAnalysis.comparison;
  const lines: string[] = [
    report.title,
    `Generated: ${report.generatedAt}`,
    '',
    '1. TAXPAYER INFORMATION',
    `Name: ${report.taxpayerName}`,
    `Financial Year: ${report.financialYearLabel} (AY ${report.assessmentYearLabel})`,
    `Residential Status: ${report.residentialStatusLabel}`,
    `Category: ${report.taxpayerCategoryLabel}`,
    '',
    '2. ANNUAL INCOME SUMMARY (NORMAL-RATE)',
    `Gross Salary: ${formatINR(comp.incomeSummary.grossSalary)}`,
    `Other Normal Income: ${formatINR(comp.incomeSummary.normalOtherIncome)}`,
    `Gross Total Income (Before Exemptions): ${formatINR(comp.incomeSummary.grossTotalBeforeExemptions)}`,
    `Special-Rate Capital Gains (Excluded): ${formatINR(comp.incomeSummary.specialRateIncome)}`,
    '',
    '3. REGIME COMPARISON',
    `Old Tax Regime — Taxable Income: ${formatINR(comp.oldRegime.taxableIncome)} | Total Tax: ${formatINR(comp.oldRegime.totalTaxLiability)}`,
    `New Tax Regime — Taxable Income: ${formatINR(comp.newRegime.taxableIncome)} | Total Tax: ${formatINR(comp.newRegime.totalTaxLiability)}`,
    `Difference: ${formatINR(comp.difference)}`,
    `Recommendation: ${report.comparisonAnalysis.recommendationHeadline}`,
    '',
    '4. TAX-SAVING OPPORTUNITIES',
    ...(report.optimisationAnalysis.opportunities.length > 0
      ? report.optimisationAnalysis.opportunities.map(
          (opp) =>
            `- [${opp.priority}] ${opp.section}: Eligible ${formatINR(
              opp.currentEligible
            )}, Remaining ${
              opp.remainingCapacity !== null ? formatINR(opp.remainingCapacity) : 'N/A'
            }, Potential Old-Regime Tax Impact: ${formatINR(opp.estimatedOldTaxImpact)}`
        )
      : ['- No unused capped deduction opportunities identified.']),
    '',
    '5. IMPORTANT NOTES',
    'Calculated figures follow FY 2025–26 Indian Income Tax provisions.',
    'Special-rate capital gains are excluded from normal slab calculations.',
    'Hypothetical simulation figures (if any) do not alter saved financial records.',
  ];

  return lines.join('\n');
}

export function downloadSummaryFile(report: OptimisationReportData): void {
  const content = formatReportAsText(report);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tax-optimisation-report-fy-${report.financialYearLabel}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
