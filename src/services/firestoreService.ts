import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  AppSettings,
  ChatConversation,
  DeductionDetailsForm,
  FinancialYear,
  IncomeDetailsForm,
  ProfileData,
  SavedTaxReport,
  StoredChatMessage,
  TaxCalculationHistoryEntry,
  TaxComparisonResult,
  TaxDataSnapshot,
  TaxReportType,
} from '../types/tax';
import { createEmptyDeductionForm } from './deductionService';
import { db, handleFirestoreError, OperationType } from './firebase';
import { createEmptyIncomeForm, toIntegerRupees } from './incomeService';
import { compareTaxRegimes } from './taxCalculationService';

function toIsoString(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val) {
    const ts = val as Timestamp;
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toISOString();
    }
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeFyDocId(uid: string, fy: FinancialYear): string {
  return `${uid}_${fy}`;
}

function sanitiseString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

// ============================================================
// Collection 1: users
// ============================================================
export interface StoredUserRecord {
  profile: ProfileData;
  settings: AppSettings;
}

export async function loadUserProfile(
  uid: string,
  fallbackEmail: string,
  fallbackName: string,
  defaultSettings: AppSettings
): Promise<StoredUserRecord> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      const initialProfile: ProfileData = {
        fullName: sanitiseString(fallbackName || 'Taxpayer', 120),
        email: sanitiseString(fallbackEmail, 200),
        phone: '',
        residentialStatus: 'resident',
        dateOfBirth: '',
      };
      await setDoc(ref, {
        uid,
        fullName: initialProfile.fullName,
        email: initialProfile.email,
        phone: '',
        residentialStatus: initialProfile.residentialStatus,
        dateOfBirth: '',
        profileStatus: 'active',
        theme: defaultSettings.theme,
        currency: 'INR',
        financialYear: defaultSettings.financialYear,
        notifications: defaultSettings.notifications,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { profile: initialProfile, settings: defaultSettings };
    }

    const data = snap.data();
    return {
      profile: {
        fullName: typeof data.fullName === 'string' ? data.fullName : fallbackName,
        email: typeof data.email === 'string' ? data.email : fallbackEmail,
        phone: typeof data.phone === 'string' ? data.phone : '',
        residentialStatus:
          data.residentialStatus === 'rnor' || data.residentialStatus === 'non-resident'
            ? data.residentialStatus
            : 'resident',
        dateOfBirth: typeof data.dateOfBirth === 'string' ? data.dateOfBirth : '',
      },
      settings: {
        theme:
          data.theme === 'dark' || data.theme === 'system' ? data.theme : 'light',
        currency: 'INR',
        financialYear: data.financialYear === '2024-25' ? '2024-25' : '2025-26',
        notifications: {
          filingReminders: Boolean(data.notifications?.filingReminders ?? true),
          deductionUpdates: Boolean(data.notifications?.deductionUpdates ?? true),
          regimeAlerts: Boolean(data.notifications?.regimeAlerts ?? false),
          reportReady: Boolean(data.notifications?.reportReady ?? false),
        },
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: ProfileData
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      fullName: sanitiseString(profile.fullName || 'Taxpayer', 120),
      phone: sanitiseString(profile.phone || '', 30),
      residentialStatus: profile.residentialStatus,
      dateOfBirth: sanitiseString(profile.dateOfBirth || '', 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserSettings(
  uid: string,
  settings: AppSettings
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      theme: settings.theme,
      currency: 'INR',
      financialYear: settings.financialYear,
      notifications: {
        filingReminders: Boolean(settings.notifications.filingReminders),
        deductionUpdates: Boolean(settings.notifications.deductionUpdates),
        regimeAlerts: Boolean(settings.notifications.regimeAlerts),
        reportReady: Boolean(settings.notifications.reportReady),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================
// Collections 2 & 3: incomeDetails & deductions (per FY)
// ============================================================
export async function loadFinancialDataForFY(
  uid: string,
  financialYear: FinancialYear
): Promise<{ income: IncomeDetailsForm; deductions: DeductionDetailsForm }> {
  const docId = makeFyDocId(uid, financialYear);
  const income = createEmptyIncomeForm(financialYear);
  const deductions = createEmptyDeductionForm();

  try {
    const [incSnap, dedSnap] = await Promise.all([
      getDoc(doc(db, 'incomeDetails', docId)),
      getDoc(doc(db, 'deductions', docId)),
    ]);

    if (incSnap.exists()) {
      const d = incSnap.data();
      income.fullName = typeof d.fullName === 'string' ? d.fullName : '';
      income.age = typeof d.age === 'number' && d.age > 0 ? String(d.age) : '';
      income.dateOfBirth = typeof d.dateOfBirth === 'string' ? d.dateOfBirth : '';
      income.residentialStatus =
        d.residentialStatus === 'rnor' || d.residentialStatus === 'non-resident'
          ? d.residentialStatus
          : 'resident';
      income.taxpayerCategory =
        d.taxpayerCategory === 'senior' || d.taxpayerCategory === 'super-senior'
          ? d.taxpayerCategory
          : 'individual';
      income.basicSalary = numToInput(d.basicSalary);
      income.dearnessAllowance = numToInput(d.dearnessAllowance);
      income.hra = numToInput(d.houseRentAllowance);
      income.specialAllowance = numToInput(d.specialAllowance);
      income.otherSalaryComponents = numToInput(d.otherSalaryComponents);
      income.annualBonus = numToInput(d.bonus);
      income.otherSalaryIncome = numToInput(d.otherSalaryIncome);
      income.interestIncome = numToInput(d.interestIncome);
      income.savingsAccountInterest = numToInput(d.savingsAccountInterest);
      income.fixedDepositInterest = numToInput(d.fixedDepositInterest);
      income.recurringDepositInterest = numToInput(d.recurringDepositInterest);
      income.rentalIncome = numToInput(d.rentalIncome);
      income.businessIncome = numToInput(d.businessIncome);
      income.professionalIncome = numToInput(d.professionalIncome);
      income.capitalGains = numToInput(d.capitalGains);
      income.dividendIncome = numToInput(d.dividendIncome);
      income.otherIncome = numToInput(d.otherIncome);
    }

    if (dedSnap.exists()) {
      const d = dedSnap.data();
      const s80c = (d.section80C ?? {}) as Record<string, unknown>;
      const s80d = (d.section80D ?? {}) as Record<string, unknown>;
      const s80e = (d.section80E ?? {}) as Record<string, unknown>;
      const s80g = (d.section80G ?? {}) as Record<string, unknown>;
      const s80tta = (d.section80TTA ?? {}) as Record<string, unknown>;
      const s24b = (d.section24B ?? {}) as Record<string, unknown>;
      const hra = (d.hraDetails ?? {}) as Record<string, unknown>;

      deductions.epf = numToInput(s80c.epf);
      deductions.ppf = numToInput(s80c.ppf);
      deductions.lifeInsurance = numToInput(s80c.lifeInsurance);
      deductions.elss = numToInput(s80c.elss);
      deductions.tuitionFees = numToInput(s80c.tuitionFees);
      deductions.housingLoanPrincipal = numToInput(s80c.housingLoanPrincipal);
      deductions.other80C = numToInput(s80c.other80C);

      deductions.selfFamilyHealthInsurance = numToInput(s80d.selfFamilyHealthInsurance);
      deductions.parentsHealthInsurance = numToInput(s80d.parentsHealthInsurance);
      deductions.preventiveHealthCheckup = numToInput(s80d.preventiveHealthCheckup);
      deductions.selfIsSenior = Boolean(s80d.selfIsSenior);
      deductions.parentsAreSenior = Boolean(s80d.parentsAreSenior);

      deductions.educationLoanInterest = numToInput(s80e.educationLoanInterest);
      deductions.educationLoanWithinEligiblePeriod = Boolean(
        s80e.educationLoanWithinEligiblePeriod ?? true
      );

      deductions.donationAmount = numToInput(s80g.donationAmount);
      deductions.donationCategory =
        typeof s80g.donationCategory === 'string'
          ? (s80g.donationCategory as DeductionDetailsForm['donationCategory'])
          : '100-no-limit';

      deductions.savingsInterest80TTA = numToInput(s80tta.savingsInterest80TTA);

      deductions.homeLoanInterest = numToInput(s24b.homeLoanInterest);
      deductions.propertyType =
        s24b.propertyType === 'let-out' ? 'let-out' : 'self-occupied';
      deductions.propertyAddressNote =
        typeof s24b.propertyAddressNote === 'string' ? s24b.propertyAddressNote : '';

      deductions.hraReceivedAnnual = numToInput(hra.hraReceivedAnnual);
      deductions.hraBasicSalaryAnnual = numToInput(hra.hraBasicSalaryAnnual);
      deductions.hraEligibleDAAnnual = numToInput(hra.hraEligibleDAAnnual);
      deductions.actualRentPaid = numToInput(hra.actualRentPaid);
      deductions.cityType = hra.cityType === 'metro' ? 'metro' : 'non-metro';
      deductions.rentMonths =
        typeof hra.rentMonths === 'number' && hra.rentMonths > 0
          ? String(hra.rentMonths)
          : '12';
    }

    return { income, deductions };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `incomeDetails/${docId}`);
  }
}

function numToInput(val: unknown): string {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return String(val);
  }
  return '';
}

export async function saveFinancialDataForFY(
  uid: string,
  income: IncomeDetailsForm,
  deductions: DeductionDetailsForm
): Promise<void> {
  const fy = income.financialYear;
  const docId = makeFyDocId(uid, fy);
  const incRef = doc(db, 'incomeDetails', docId);
  const dedRef = doc(db, 'deductions', docId);

  const basicSalary = toIntegerRupees(income.basicSalary);
  const dearnessAllowance = toIntegerRupees(income.dearnessAllowance);
  const houseRentAllowance = toIntegerRupees(income.hra);
  const specialAllowance = toIntegerRupees(income.specialAllowance);
  const otherSalaryComponents = toIntegerRupees(income.otherSalaryComponents);
  const bonus = toIntegerRupees(income.annualBonus);
  const otherSalaryIncome = toIntegerRupees(income.otherSalaryIncome);
  const salaryIncome =
    basicSalary +
    dearnessAllowance +
    houseRentAllowance +
    specialAllowance +
    otherSalaryComponents +
    bonus +
    otherSalaryIncome;

  const incomePayload = {
    fullName: sanitiseString(income.fullName, 120),
    age: Math.min(130, Math.max(0, Number(income.age) || 0)),
    dateOfBirth: sanitiseString(income.dateOfBirth, 20),
    residentialStatus: income.residentialStatus,
    taxpayerCategory: income.taxpayerCategory,
    salaryIncome,
    basicSalary,
    dearnessAllowance,
    houseRentAllowance,
    specialAllowance,
    otherSalaryComponents,
    bonus,
    otherSalaryIncome,
    interestIncome: toIntegerRupees(income.interestIncome),
    savingsAccountInterest: toIntegerRupees(income.savingsAccountInterest),
    fixedDepositInterest: toIntegerRupees(income.fixedDepositInterest),
    recurringDepositInterest: toIntegerRupees(income.recurringDepositInterest),
    rentalIncome: toIntegerRupees(income.rentalIncome),
    businessIncome: toIntegerRupees(income.businessIncome),
    professionalIncome: toIntegerRupees(income.professionalIncome),
    capitalGains: toIntegerRupees(income.capitalGains),
    dividendIncome: toIntegerRupees(income.dividendIncome),
    otherIncome: toIntegerRupees(income.otherIncome),
    updatedAt: serverTimestamp(),
  };

  const deductionPayload = {
    section80C: {
      epf: toIntegerRupees(deductions.epf),
      ppf: toIntegerRupees(deductions.ppf),
      lifeInsurance: toIntegerRupees(deductions.lifeInsurance),
      elss: toIntegerRupees(deductions.elss),
      tuitionFees: toIntegerRupees(deductions.tuitionFees),
      housingLoanPrincipal: toIntegerRupees(deductions.housingLoanPrincipal),
      other80C: toIntegerRupees(deductions.other80C),
    },
    section80D: {
      selfFamilyHealthInsurance: toIntegerRupees(deductions.selfFamilyHealthInsurance),
      parentsHealthInsurance: toIntegerRupees(deductions.parentsHealthInsurance),
      preventiveHealthCheckup: toIntegerRupees(deductions.preventiveHealthCheckup),
      selfIsSenior: Boolean(deductions.selfIsSenior),
      parentsAreSenior: Boolean(deductions.parentsAreSenior),
    },
    section80E: {
      educationLoanInterest: toIntegerRupees(deductions.educationLoanInterest),
      educationLoanWithinEligiblePeriod: Boolean(
        deductions.educationLoanWithinEligiblePeriod
      ),
    },
    section80G: {
      donationAmount: toIntegerRupees(deductions.donationAmount),
      donationCategory: deductions.donationCategory,
    },
    section80TTA: {
      savingsInterest80TTA: toIntegerRupees(deductions.savingsInterest80TTA),
    },
    section24B: {
      homeLoanInterest: toIntegerRupees(deductions.homeLoanInterest),
      propertyType: deductions.propertyType,
      propertyAddressNote: sanitiseString(deductions.propertyAddressNote, 120),
    },
    hraDetails: {
      hraReceivedAnnual: toIntegerRupees(deductions.hraReceivedAnnual),
      hraBasicSalaryAnnual: toIntegerRupees(deductions.hraBasicSalaryAnnual),
      hraEligibleDAAnnual: toIntegerRupees(deductions.hraEligibleDAAnnual),
      actualRentPaid: toIntegerRupees(deductions.actualRentPaid),
      cityType: deductions.cityType,
      rentMonths: Math.min(12, Math.max(0, Number(deductions.rentMonths) || 0)),
    },
    otherEligibleDeductions: 0,
    updatedAt: serverTimestamp(),
  };

  try {
    const [incSnap, dedSnap] = await Promise.all([getDoc(incRef), getDoc(dedRef)]);

    if (incSnap.exists()) {
      await updateDoc(incRef, incomePayload);
    } else {
      await setDoc(incRef, {
        userId: uid,
        financialYear: fy,
        ...incomePayload,
        createdAt: serverTimestamp(),
      });
    }

    if (dedSnap.exists()) {
      await updateDoc(dedRef, deductionPayload);
    } else {
      await setDoc(dedRef, {
        userId: uid,
        financialYear: fy,
        ...deductionPayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `incomeDetails/${docId}`);
  }
}

export async function deleteFinancialDataForFY(
  uid: string,
  financialYear: FinancialYear
): Promise<void> {
  const docId = makeFyDocId(uid, financialYear);
  try {
    await Promise.all([
      deleteDoc(doc(db, 'incomeDetails', docId)),
      deleteDoc(doc(db, 'deductions', docId)),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `incomeDetails/${docId}`);
  }
}

// ============================================================
// Collection 4: taxCalculations (immutable history)
// ============================================================
export async function loadTaxCalculationsFromFirestore(
  uid: string
): Promise<TaxCalculationHistoryEntry[]> {
  const path = 'taxCalculations';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);

    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        const inputIncome = (d.inputIncome ?? createEmptyIncomeForm(d.financialYear)) as IncomeDetailsForm;
        const inputDeductions = (d.inputDeductions ?? createEmptyDeductionForm()) as DeductionDetailsForm;
        const recomputed: TaxComparisonResult = compareTaxRegimes(
          inputIncome,
          inputDeductions
        );
        const calculatedAt = toIsoString(d.calculationDate);

        return {
          id: docSnap.id,
          calculatedAt,
          financialYear: d.financialYear === '2024-25' ? '2024-25' : '2025-26',
          assessmentYear:
            typeof d.assessmentYear === 'string' ? d.assessmentYear : recomputed.assessmentYear,
          taxpayerName:
            typeof d.taxpayerName === 'string' ? d.taxpayerName : 'Taxpayer',
          grossTotalIncome: Number(d.grossTotalIncome) || 0,
          oldRegimeTax: Number(d.oldRegimeTax) || 0,
          newRegimeTax: Number(d.newRegimeTax) || 0,
          lowerTaxRegime:
            d.recommendedRegime === 'old' ||
            d.recommendedRegime === 'new' ||
            d.recommendedRegime === 'equal' ||
            d.recommendedRegime === 'incomparable'
              ? d.recommendedRegime
              : recomputed.lowerTaxRegime,
          potentialSavings: Number(d.potentialSavings) || 0,
          snapshot: { income: inputIncome, deductions: inputDeductions },
          result: { ...recomputed, calculatedAt },
        } as TaxCalculationHistoryEntry;
      })
      .sort((a, b) => b.calculatedAt.localeCompare(a.calculatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTaxCalculationToFirestore(
  uid: string,
  snapshot: TaxDataSnapshot,
  result: TaxComparisonResult
): Promise<string> {
  const calculationId = makeDocId('calc');
  const path = `taxCalculations/${calculationId}`;
  try {
    await setDoc(doc(db, 'taxCalculations', calculationId), {
      userId: uid,
      calculationId,
      financialYear: result.financialYear,
      assessmentYear: sanitiseString(result.assessmentYear, 20),
      taxpayerName: sanitiseString(result.taxpayerName || 'Taxpayer', 120),
      grossTotalIncome: result.incomeSummary.grossTotalBeforeExemptions,
      oldRegimeTax: result.oldRegime.totalTaxLiability,
      newRegimeTax: result.newRegime.totalTaxLiability,
      recommendedRegime: result.lowerTaxRegime,
      taxableIncomeOldRegime: result.oldRegime.taxableIncome,
      taxableIncomeNewRegime: result.newRegime.taxableIncome,
      potentialSavings: result.potentialSavings,
      inputIncome: { ...snapshot.income },
      inputDeductions: { ...snapshot.deductions },
      calculationDate: serverTimestamp(),
    });
    return calculationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTaxCalculationFromFirestore(
  calculationId: string
): Promise<void> {
  const path = `taxCalculations/${calculationId}`;
  try {
    await deleteDoc(doc(db, 'taxCalculations', calculationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================
// Collection 5: taxReports
// ============================================================
export async function loadTaxReportsFromFirestore(
  uid: string
): Promise<SavedTaxReport[]> {
  const path = 'taxReports';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId || uid),
          reportId: String(d.reportId || docSnap.id),
          reportTitle: String(d.reportTitle || 'Tax Report'),
          financialYear: d.financialYear === '2024-25' ? '2024-25' : '2025-26',
          reportType: (d.reportType as TaxReportType) || 'optimisation',
          reportContent: String(d.reportContent || ''),
          grossTotalIncome:
            typeof d.grossTotalIncome === 'number' ? d.grossTotalIncome : undefined,
          oldRegimeTax: typeof d.oldRegimeTax === 'number' ? d.oldRegimeTax : undefined,
          newRegimeTax: typeof d.newRegimeTax === 'number' ? d.newRegimeTax : undefined,
          recommendedRegime: d.recommendedRegime,
          isSimulation: Boolean(d.isSimulation),
          createdAt: toIsoString(d.createdAt),
        } as SavedTaxReport;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTaxReportToFirestore(
  uid: string,
  params: {
    reportTitle: string;
    financialYear: FinancialYear;
    reportType: TaxReportType;
    reportContent: string;
    grossTotalIncome?: number;
    oldRegimeTax?: number;
    newRegimeTax?: number;
    recommendedRegime?: 'old' | 'new' | 'equal' | 'incomparable';
    isSimulation?: boolean;
  }
): Promise<SavedTaxReport> {
  const reportId = makeDocId('rep');
  const path = `taxReports/${reportId}`;
  try {
    const payload = {
      userId: uid,
      reportId,
      reportTitle: sanitiseString(params.reportTitle || 'Tax Report', 160),
      financialYear: params.financialYear,
      reportType: params.reportType,
      reportContent: params.reportContent.slice(0, 50_000),
      ...(typeof params.grossTotalIncome === 'number'
        ? { grossTotalIncome: params.grossTotalIncome }
        : {}),
      ...(typeof params.oldRegimeTax === 'number'
        ? { oldRegimeTax: params.oldRegimeTax }
        : {}),
      ...(typeof params.newRegimeTax === 'number'
        ? { newRegimeTax: params.newRegimeTax }
        : {}),
      ...(params.recommendedRegime
        ? { recommendedRegime: params.recommendedRegime }
        : {}),
      isSimulation: Boolean(params.isSimulation),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'taxReports', reportId), payload);
    return {
      id: reportId,
      userId: uid,
      reportId,
      reportTitle: payload.reportTitle,
      financialYear: payload.financialYear,
      reportType: payload.reportType,
      reportContent: payload.reportContent,
      grossTotalIncome: params.grossTotalIncome,
      oldRegimeTax: params.oldRegimeTax,
      newRegimeTax: params.newRegimeTax,
      recommendedRegime: params.recommendedRegime,
      isSimulation: payload.isSimulation,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTaxReportFromFirestore(reportId: string): Promise<void> {
  const path = `taxReports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'taxReports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================
// Collection 6: aiConversations
// ============================================================
function sanitiseMessagesForFirestore(
  messages: StoredChatMessage[]
): StoredChatMessage[] {
  return messages.slice(-80).map((m) => ({
    id: sanitiseString(m.id, 80),
    role: m.role === 'user' ? 'user' : 'assistant',
    text: m.text.slice(0, 12_000),
    timestamp: m.timestamp,
    usedFinancialContext: Boolean(m.usedFinancialContext),
    isError: Boolean(m.isError),
  }));
}

export async function loadAIConversationsFromFirestore(
  uid: string
): Promise<ChatConversation[]> {
  const path = 'aiConversations';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.conversationTitle || 'New Tax Chat'),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
          messages: Array.isArray(d.messages)
            ? (d.messages as StoredChatMessage[])
            : [],
        } as ChatConversation;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAIConversationInFirestore(
  uid: string,
  title = 'New Tax Chat'
): Promise<ChatConversation> {
  const conversationId = makeDocId('chat');
  const path = `aiConversations/${conversationId}`;
  const cleanTitle = sanitiseString(title, 100) || 'New Tax Chat';
  try {
    await setDoc(doc(db, 'aiConversations', conversationId), {
      userId: uid,
      conversationId,
      conversationTitle: cleanTitle,
      messages: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      id: conversationId,
      title: cleanTitle,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAIConversationMessages(
  conversationId: string,
  messages: StoredChatMessage[],
  conversationTitle?: string
): Promise<void> {
  const path = `aiConversations/${conversationId}`;
  try {
    const updates: Record<string, unknown> = {
      messages: sanitiseMessagesForFirestore(messages),
      updatedAt: serverTimestamp(),
    };
    if (conversationTitle) {
      updates.conversationTitle = sanitiseString(conversationTitle, 100);
    }
    await updateDoc(doc(db, 'aiConversations', conversationId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function renameAIConversationInFirestore(
  conversationId: string,
  title: string
): Promise<void> {
  const path = `aiConversations/${conversationId}`;
  try {
    await updateDoc(doc(db, 'aiConversations', conversationId), {
      conversationTitle: sanitiseString(title, 100) || 'New Tax Chat',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAIConversationFromFirestore(
  conversationId: string
): Promise<void> {
  const path = `aiConversations/${conversationId}`;
  try {
    await deleteDoc(doc(db, 'aiConversations', conversationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllAIConversationsForUser(uid: string): Promise<void> {
  const path = 'aiConversations';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Deletes all user-owned Firestore records across all 6 collections.
 */
export async function deleteAllUserData(uid: string): Promise<void> {
  const collections = [
    'incomeDetails',
    'deductions',
    'taxCalculations',
    'taxReports',
    'aiConversations',
  ];

  try {
    for (const colName of collections) {
      const q = query(collection(db, colName), where('userId', '==', uid), limit(100));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
