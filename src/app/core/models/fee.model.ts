import { Page } from './page.model';

/** `Moved`: the open balance is on a later voucher. */
export type FeeStatus = 'Paid' | 'Partial' | 'Overdue' | 'Pending' | 'Moved';
export type FeePaymentMethod = 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa';
export type FeeChargeKind = 'extra' | 'fine';
export type FeeChargeScope = 'student' | 'class' | 'school';

export const FEE_STATUS_LABELS: Record<FeeStatus, string> = {
  Pending: 'Unpaid',
  Overdue: 'Overdue',
  Partial: 'Part paid',
  Paid: 'Paid',
  Moved: 'On next voucher',
};

export const FEE_PAYMENT_METHOD_LABELS: Record<FeePaymentMethod, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  jazzcash: 'JazzCash',
  easypaisa: 'EasyPaisa',
};

export const FEE_CHARGE_KIND_LABELS: Record<FeeChargeKind, string> = {
  extra: 'Extra charge',
  fine: 'Fine',
};

/** Same limits as the API. */
export const FEE_CHARGE_TITLE_MAX_LENGTH = 60;
export const FEE_CHARGE_REASON_MAX_LENGTH = 200;
export const FEE_AMOUNT_MAX = 9_999_999.99;

export interface FeeSummary {
  /** "YYYY-MM" */
  month: string;
  billed: number;
  collected: number;
  /** Still open, without balances that moved to a later voucher. */
  pending: number;
  vouchersSent: number;
  dueDate: string | null;
  statusCounts: Record<FeeStatus, number>;
}

export interface FeeRecord {
  id: string;
  studentName: string;
  studentId?: string;
  classId?: string;
  className: string;
  rollNo?: string;
  voucherNo?: string;
  /** "YYYY-MM" */
  month?: string;
  /** Before the discount. */
  baseFee: number;
  discount: number;
  /** The whole bill: fee, charges and balances of earlier months. */
  amountDue: number;
  amountPaid: number;
  dueDate: string | null;
  voucherSent: boolean | null;
  /** The later bill the open balance moved to. */
  carriedTo: { id: string; month: string } | null;
  status: FeeStatus;
}

export type FeePage = Page<FeeRecord>;

export interface FeeFilters {
  status: FeeStatus | '';
  search: string;
}

export interface FeeListQuery extends FeeFilters {
  month: string;
  page: number;
  limit: number;
}

export interface FeeMonthTotals {
  /** "YYYY-MM" */
  month: string;
  collected: number;
  /** Everything not paid yet, overdue fees included. */
  pending: number;
  overdue: number;
  overdueCount: number;
}

export interface ClassFeeTotals {
  id: string | null;
  name: string | null;
  collected: number;
  pending: number;
}

export interface FeeAnalytics {
  month: string;
  /** Six months, oldest first; the last one is the chosen month. */
  trend: FeeMonthTotals[];
  classes: ClassFeeTotals[];
  /** The largest open balances of the month. */
  unpaid: FeeRecord[];
}

export interface FeePayment {
  id: string;
  amount: number;
  method: string;
  paidAt: string | null;
  reference?: string;
}

export interface FeePaymentResult {
  fee: FeeRecord;
  payment: FeePayment;
}

/** One month's bill without its lines. */
export interface FeeBill {
  id: string;
  month: string;
  voucherNo: string;
  total: number;
  paid: number;
  status: FeeStatus;
}

export interface FeeChargeLine {
  id: number;
  kind: FeeChargeKind;
  title: string;
  reason: string | null;
  amount: number;
  isRemoved: boolean;
  addedBy: string | null;
  addedAt: string;
}

export interface FeeAccount {
  fee: FeeRecord;
  charges: FeeChargeLine[];
  /** Earlier months whose open balance is on this bill. */
  carried: FeeBill[];
  /** Newest first. */
  payments: { id: string; amount: number; method: FeePaymentMethod; receivedAt: string }[];
  /** Newest first. */
  previous: FeeBill[];
}

export interface CreateFeeChargePayload {
  kind: FeeChargeKind;
  scope: FeeChargeScope;
  student_id?: string;
  class_id?: string;
  title: string;
  reason: string;
  /** Per student. */
  amount: number;
  month: string;
}

export interface VoucherAmounts {
  fee: number;
  /** Still open from earlier months. */
  dues: number;
  /** Charges that are already on the bill. */
  charges: number;
}

export interface VoucherPreviewRow extends VoucherAmounts {
  studentId: string;
  studentName: string;
  className: string | null;
}

export interface VoucherPreview extends Page<VoucherPreviewRow> {
  /** Over every page. */
  totals: VoucherAmounts;
  /** How many of these vouchers have been generated before. */
  generated: number;
}

export interface VoucherPreviewQuery {
  month: string;
  class_id: string;
  page: number;
  limit: number;
}

export interface GenerateVouchersPayload {
  month: string;
  issue_date: string;
  due_date: string;
  class_id?: string;
  include_dues: boolean;
  /** A new charge for every student. */
  extra?: { title: string; amount: number };
}

/** What is still to be paid on a bill. */
export const feeBalance = ({ amountDue, amountPaid }: FeeRecord): number =>
  Math.max(Math.round((amountDue - amountPaid) * 100) / 100, 0);
