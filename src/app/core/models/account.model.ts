import { FeePaymentMethod } from './fee.model';
import { Page } from './page.model';

/** Staff and expenses are paid the same ways as fees. */
export type PaymentMethod = FeePaymentMethod;

export interface PayLine {
  label: string;
  amount: number;
}

// ---------- Staff ----------

export interface StaffMember {
  id: number;
  /** Null for staff without a login. */
  teacherId: number | null;
  name: string;
  designation: string;
  phone: string | null;
  email: string | null;
  cnic: string | null;
  joiningDate: string | null;
  leftOn: string | null;
  /** In effect this month; 0 when none is set. */
  monthlySalary: number;
  /** A changed salary that has not started yet. */
  nextSalary: { amount: number; month: string } | null;
  allowances: PayLine[];
  bankName: string | null;
  accountTitle: string | null;
  accountNumber: string | null;
  advanceBalance: number;
}

/** All allowances of a month together. */
export const allowancesOf = ({ allowances }: Pick<StaffMember, 'allowances'>): number =>
  allowances.reduce((sum, { amount }) => sum + amount, 0);

/** Empty fields are left out. The name to the joining date of a teacher are ignored. */
export interface SaveStaffPayload {
  name: string;
  designation: string;
  phone?: string;
  email?: string;
  cnic?: string;
  joiningDate?: string;
  leftOn?: string;
  monthlySalary: number;
  /** First month of a changed salary. */
  salaryFromMonth?: string;
  allowances: PayLine[];
  bankName?: string;
  accountTitle?: string;
  accountNumber?: string;
}

export interface SalaryPayment {
  id: number;
  amount: number;
  method: PaymentMethod;
  methodName: string;
  paidOn: string;
  reference: string | null;
  bankName: string | null;
  accountTitle: string | null;
  /** Only the last four characters. */
  accountNumber: string | null;
}

export interface Advance {
  id: number;
  amount: number;
  monthlyInstalment: number;
  givenOn: string;
  method: PaymentMethod;
  note: string | null;
  left: number;
  isCancelled: boolean;
}

export interface StaffAccount {
  staff: StaffMember;
  /** Newest first. */
  salaries: {
    payslipId: number;
    month: string;
    gross: number;
    deductions: number;
    net: number;
    payment: SalaryPayment | null;
  }[];
  advances: Advance[];
}

export interface CreateAdvancePayload {
  amount: number;
  monthlyInstalment: number;
  givenOn: string;
  method: PaymentMethod;
  note?: string;
}

// ---------- Payroll ----------

export type PayrollStatus = 'draft' | 'approved';

export interface PayrollListItem {
  month: string;
  status: PayrollStatus;
  people: number;
  net: number;
  paid: number;
  paidPeople: number;
}

export interface PayAdjustment extends PayLine {
  kind: 'bonus' | 'deduction';
}

export interface PayslipRow {
  id: number;
  staffId: number;
  isTeacher: boolean;
  name: string;
  designation: string;
  email: string | null;
  hasBankAccount: boolean;
  monthlySalary: number;
  monthDays: number;
  employedDays: number;
  absentDays: number;
  lateCount: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  /** Check-ins outside the campus the admin has not decided on. */
  undecidedDays: number;
  deductedDays: number;
  /** Null while the days come from the attendance. */
  deductedDaysSet: number | null;
  advanceDeduction: number;
  /** Null while it is the instalment. */
  advanceDeductionSet: number | null;
  adjustments: PayAdjustment[];
  gross: number;
  totalDeductions: number;
  net: number;
  note: string | null;
  payment: SalaryPayment | null;
  emailedAt: string | null;
}

export interface Payroll {
  month: string;
  status: PayrollStatus;
  approvedAt: string | null;
  isMonthOver: boolean;
  totals: { gross: number; deductions: number; net: number; paid: number };
  /** Left out, because no salary is set. */
  withoutSalary: { id: number; name: string }[];
  payslips: PayslipRow[];
}

export interface UpdatePayslipPayload {
  deductedDays: number | null;
  advanceDeduction: number | null;
  adjustments: PayAdjustment[];
  note?: string;
}

export interface PaySalariesPayload {
  payslipIds: number[];
  method: PaymentMethod;
  paidOn: string;
  reference?: string;
}

export interface SalarySlip {
  id: number;
  number: string;
  month: string;
  school: {
    name: string;
    address: string;
    phone: string | null;
    email: string | null;
    hasLogo: boolean;
  };
  staff: {
    name: string;
    designation: string;
    cnic: string | null;
    joiningDate: string | null;
  };
  monthlySalary: number;
  monthDays: number;
  employedDays: number;
  absentDays: number;
  lateCount: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  deductedDays: number;
  earnings: PayLine[];
  deductions: PayLine[];
  gross: number;
  totalDeductions: number;
  net: number;
  netInWords: string;
  payment: SalaryPayment | null;
}

// ---------- Expenses ----------

export interface Expense {
  id: number;
  category: string;
  title: string;
  paidTo: string | null;
  amount: number;
  spentOn: string;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  hasBill: boolean;
  isCancelled: boolean;
}

export type ExpensePage = Page<Expense> & { totalAmount: number };

export interface CreateExpensePayload {
  category: string;
  title: string;
  paidTo?: string;
  amount: number;
  spentOn: string;
  method: PaymentMethod;
  reference?: string;
  note?: string;
  /** The monthly expense this one is for. */
  recurringId?: number;
}

export interface RecurringExpense {
  id: number;
  category: string;
  title: string;
  paidTo: string | null;
  amount: number;
  dayOfMonth: number;
  dueOn: string;
  isRecorded: boolean;
}

export type SaveRecurringExpensePayload = Pick<
  CreateExpensePayload,
  'category' | 'title' | 'paidTo' | 'amount'
> & { dayOfMonth: number };

/** Same limit and types as the API. */
export const BILL_MAX_BYTES = 5 * 1024 * 1024;
export const BILL_TYPES = 'image/png,image/jpeg,application/pdf';

// ---------- Ledger ----------

export type LedgerKind = 'fee' | 'salary' | 'advance' | 'expense';

export const LEDGER_KIND_LABELS: Record<LedgerKind, string> = {
  fee: 'Fee received',
  salary: 'Salary',
  advance: 'Salary advance',
  expense: 'Expense',
};

export interface LedgerEntry {
  date: string;
  kind: LedgerKind;
  referenceId: string;
  category: string;
  title: string;
  detail: string | null;
  method: PaymentMethod;
  moneyIn: number;
  moneyOut: number;
  /** Counts all entries, not only the ones shown. */
  balance: number;
}

export type Ledger = Page<LedgerEntry> & {
  from: string;
  to: string;
  openingBalance: number;
  closingBalance: number;
  totalIn: number;
  totalOut: number;
  closedThrough: string | null;
};

export interface LedgerFilters {
  from: string;
  to: string;
  kind: LedgerKind | '';
  method: PaymentMethod | '';
  search: string;
}

export interface MonthFinance {
  month: string;
  income: number;
  salaries: number;
  advances: number;
  expenses: number;
}

export interface FinanceSummary {
  month: string;
  /** Everything that is left today. */
  balance: number;
  /** The month with the five before it, oldest first. */
  trend: MonthFinance[];
  staffCost: { teachers: number; others: number };
  categories: { name: string; amount: number }[];
  /** Approved but not paid yet, of all months. */
  unpaidSalaries: { people: number; amount: number };
}

// ---------- Settings ----------

export interface PayrollRules {
  salaryDays: number;
  /** 0 never cuts for late arrivals. */
  latesPerDay: number;
  casualDays: number;
  sickDays: number;
  otherDays: number;
  /** 0 is Sunday. */
  weeklyOff: number[];
  usesCheckIns: boolean;
}

export interface OpeningBalance {
  amount: number;
  date: string | null;
}

export interface AccountSettings {
  rules: PayrollRules;
  openingBalance: OpeningBalance;
  closedThrough: string | null;
}

export interface Holiday {
  id: number;
  title: string;
  fromDate: string;
  toDate: string;
}
