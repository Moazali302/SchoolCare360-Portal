import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  CreateFeeChargePayload,
  FEE_STATUS_LABELS,
  FeeAccount,
  FeeAnalytics,
  FeeFilters,
  FeeListQuery,
  FeePage,
  FeePayment,
  FeePaymentMethod,
  FeePaymentResult,
  FeeRecord,
  FeeStatus,
  FeeSummary,
  GenerateVouchersPayload,
  VoucherPreview,
  VoucherPreviewQuery,
} from '../models/fee.model';
import { loadAllPages, toHttpParams } from '../../shared/utlis/paging.util';
import { ApiService } from './api.service';

export class InvalidFeeResponseError extends Error {}

@Injectable({ providedIn: 'root' })
export class AdminFeesService {
  constructor(private readonly api: ApiService) {}

  getSummary(month: string): Observable<ApiResponse<FeeSummary>> {
    const params = new HttpParams().set('month', month);
    return this.api.get<unknown>(API.FEES.SUMMARY, params).pipe(
      map((response): ApiResponse<FeeSummary> => ({
        ...response,
        data: feeSummaryFrom(response.data),
      })),
    );
  }

  getFees(query: FeeListQuery): Observable<ApiResponse<FeePage>> {
    const params = new HttpParams()
      .set('month', query.month)
      .set('status', query.status)
      .set('search', query.search)
      .set('page', Math.max(1, query.page))
      .set('limit', Math.min(100, Math.max(1, query.limit)));

    return this.api.get<unknown>(API.FEES.LIST, params).pipe(
      map((response): ApiResponse<FeePage> => ({
        ...response,
        data: feePageFrom(response.data),
      })),
    );
  }

  /** Every matching fee of the month, for the reports. */
  getAllFees(
    month: string,
    filters: FeeFilters = { status: '', search: '' },
  ): Observable<FeeRecord[]> {
    return loadAllPages((page) => this.getFees({ month, ...filters, ...page }));
  }

  getAccount(id: string): Observable<FeeAccount> {
    return this.api
      .get<Omit<FeeAccount, 'fee'> & { fee: Record<string, unknown> }>(API.FEES.ACCOUNT(id))
      .pipe(map(({ data }) => ({ ...data, fee: feeRecordFrom(data.fee) })));
  }

  getAnalytics(month: string): Observable<ApiResponse<FeeAnalytics>> {
    const params = new HttpParams().set('month', month);
    return this.api
      .get<Omit<FeeAnalytics, 'unpaid'> & { unpaid: Record<string, unknown>[] }>(
        API.FEES.ANALYTICS,
        params,
      )
      .pipe(
        map((response) => ({
          ...response,
          data: { ...response.data, unpaid: response.data.unpaid.map(feeRecordFrom) },
        })),
      );
  }

  submitPayment(
    id: string,
    amount: number,
    method: FeePaymentMethod,
    /** "YYYY-MM-DD"; today without it. */
    receivedOn?: string,
  ): Observable<ApiResponse<FeePaymentResult>> {
    const payload = { amount, method, ...(receivedOn ? { received_on: receivedOn } : {}) };
    return this.api.post<unknown>(API.FEES.PAYMENTS(id), payload).pipe(
      map((response): ApiResponse<FeePaymentResult> => ({
        ...response,
        data: paymentResultFrom(response.data),
      })),
    );
  }

  cancelPayment(paymentId: string): Observable<ApiResponse<null>> {
    return this.api.delete<null>(API.FEES.CANCEL_PAYMENT(paymentId));
  }

  createCharge(
    payload: CreateFeeChargePayload,
  ): Observable<ApiResponse<{ id: number; students: number }>> {
    return this.api.post(API.FEES.CREATE_CHARGE, payload);
  }

  /** Takes a charge off every bill it was added to. */
  deleteCharge(chargeId: number): Observable<ApiResponse<null>> {
    return this.api.delete<null>(API.FEES.DELETE_CHARGE(chargeId));
  }

  /** Takes a charge off one student's bill, or puts it back. */
  setChargeRemoved(lineId: number, isRemoved: boolean): Observable<ApiResponse<null>> {
    return this.api.patch<null>(API.FEES.UPDATE_STUDENT_CHARGE(lineId), { is_removed: isRemoved });
  }

  previewVouchers(query: VoucherPreviewQuery): Observable<ApiResponse<VoucherPreview>> {
    return this.api.get<VoucherPreview>(API.FEES.VOUCHER_PREVIEW, toHttpParams(query));
  }

  generateVouchers(
    payload: GenerateVouchersPayload,
  ): Observable<ApiResponse<{ month: string; generated: number }>> {
    return this.api.post(API.FEES.GENERATE_VOUCHERS, payload);
  }
}

function feeSummaryFrom(value: unknown): FeeSummary {
  if (!isRecord(value)) {
    throw new InvalidFeeResponseError('The fee summary response is invalid.');
  }

  const month = nonEmptyString(value['month']);
  const billed = finiteNumber(value['billed']);
  const collected = finiteNumber(value['collected']);
  const pending = finiteNumber(value['pending']);
  const vouchersSent = finiteNumber(value['vouchers_sent']);
  const counts = value['status_counts'];
  if (
    !month ||
    billed === undefined ||
    collected === undefined ||
    pending === undefined ||
    vouchersSent === undefined ||
    !isRecord(counts)
  ) {
    throw new InvalidFeeResponseError('The fee summary response is missing required values.');
  }
  const count = (status: FeeStatus): number => finiteNumber(counts[status]) ?? 0;

  return {
    month,
    billed,
    collected,
    pending,
    vouchersSent,
    dueDate: nonEmptyString(value['due_date']) ?? null,
    statusCounts: {
      Pending: count('Pending'),
      Overdue: count('Overdue'),
      Partial: count('Partial'),
      Paid: count('Paid'),
      Moved: count('Moved'),
    },
  };
}

function feePageFrom(value: unknown): FeePage {
  if (!isRecord(value) || !Array.isArray(value['items']) || !value['items'].every(isRecord)) {
    throw new InvalidFeeResponseError('The fees response does not contain a valid page of records.');
  }

  const total = finiteNumber(value['total']);
  const page = finiteNumber(value['page']);
  const limit = finiteNumber(value['limit']);
  const totalPages = finiteNumber(value['totalPages']);
  if (
    total === undefined ||
    page === undefined ||
    limit === undefined ||
    totalPages === undefined ||
    total < 0 ||
    page < 1 ||
    limit < 1 ||
    limit > 100 ||
    totalPages < 0 ||
    !Number.isInteger(total) ||
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    !Number.isInteger(totalPages) ||
    page > Math.max(totalPages, 1)
  ) {
    throw new InvalidFeeResponseError('The fees response is missing pagination details.');
  }

  return {
    items: value['items'].map(feeRecordFrom),
    total,
    page,
    limit,
    totalPages,
  };
}

function feeRecordFrom(row: Record<string, unknown>): FeeRecord {
  const student = isRecord(row['student']) ? row['student'] : {};
  const studentClass = isRecord(student['class']) ? student['class'] : {};
  const classInfo = isRecord(row['class']) ? row['class'] : studentClass;
  const id = nonEmptyString(row['id']) ?? nonEmptyString(row['fee_id']);
  const studentName =
    nonEmptyString(row['student_name']) ??
    nonEmptyString(student['name']) ??
    nonEmptyString(student['student_name']) ??
    nonEmptyString(student['full_name']);
  const amountDue = firstNumber(
    row['amount_due'],
    row['net_payable'],
    row['amount'],
    row['fee_amount'],
    row['total_amount'],
  );
  const amountPaid = firstNumber(
    row['amount_paid'],
    row['paid_amount'],
    row['total_paid'],
    row['paid'],
  );
  const status = feeStatusFrom(row['status']);
  const dueDate = row['due_date'];
  const voucherSent = row['voucher_sent'];
  const carriedTo = isRecord(row['carried_to']) ? row['carried_to'] : {};
  const carriedToId = nonEmptyString(carriedTo['id']);
  const carriedToMonth = nonEmptyString(carriedTo['month']);

  if (
    !id ||
    !studentName ||
    amountDue === undefined ||
    amountPaid === undefined ||
    !status ||
    (dueDate !== null && typeof dueDate !== 'string') ||
    typeof voucherSent !== 'boolean'
  ) {
    throw new InvalidFeeResponseError(
      'A fee record is missing its ID, student, amounts, due date, voucher state, or API-calculated status.',
    );
  }

  return {
    id,
    studentName,
    studentId:
      nonEmptyString(row['student_id']) ??
      nonEmptyString(student['student_id']) ??
      nonEmptyString(student['id']),
    className:
      nonEmptyString(row['class_name']) ??
      nonEmptyString(student['class_name']) ??
      nonEmptyString(classInfo['class_name']) ??
      ([classInfo['name'], classInfo['section']].map(nonEmptyString).filter(Boolean).join('-') ||
        undefined) ??
      '—',
    classId: nonEmptyString(classInfo['id']),
    rollNo: nonEmptyString(student['roll_no']),
    voucherNo: nonEmptyString(row['voucher_no']),
    month: nonEmptyString(row['month']),
    baseFee: finiteNumber(row['amount']) ?? amountDue,
    discount: finiteNumber(row['discount']) ?? 0,
    amountDue,
    amountPaid,
    dueDate,
    voucherSent,
    carriedTo:
      carriedToId && carriedToMonth ? { id: carriedToId, month: carriedToMonth } : null,
    status,
  };
}

function paymentResultFrom(value: unknown): FeePaymentResult {
  if (!isRecord(value)) {
    throw new InvalidFeeResponseError('The payment response is invalid.');
  }

  const paymentData = firstRecord(value, ['payment', 'created_payment', 'createdPayment']);
  const feeData = firstRecord(value, ['fee', 'updated_fee', 'updatedFee']);
  if (!paymentData || !feeData) {
    throw new InvalidFeeResponseError('The payment response is missing the payment or updated fee.');
  }

  return {
    payment: paymentFrom(paymentData),
    fee: feeRecordFrom(feeData),
  };
}

function paymentFrom(row: Record<string, unknown>): FeePayment {
  const id = nonEmptyString(row['id']) ?? nonEmptyString(row['payment_id']);
  const amount = firstNumber(row['amount'], row['paid_amount']);
  const method = nonEmptyString(row['method']) ?? nonEmptyString(row['payment_method']);
  if (!id || amount === undefined || !method) {
    throw new InvalidFeeResponseError('A payment record is missing its ID, amount, or method.');
  }

  return {
    id,
    amount,
    method,
    paidAt:
      nonEmptyString(row['received_at']) ??
      nonEmptyString(row['paid_at']) ??
      nonEmptyString(row['payment_date']) ??
      nonEmptyString(row['paymentDate']) ??
      nonEmptyString(row['created_at']) ??
      nonEmptyString(row['date']) ??
      null,
    reference: nonEmptyString(row['reference']) ?? nonEmptyString(row['transaction_id']),
  };
}

function feeStatusFrom(value: unknown): FeeStatus | undefined {
  return typeof value === 'string' && Object.hasOwn(FEE_STATUS_LABELS, value)
    ? (value as FeeStatus)
    : undefined;
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    const parsed = finiteNumber(value);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
}

function finiteNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  if (typeof value === 'string' && !value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function firstRecord(
  source: Record<string, unknown>,
  keys: string[],
): Record<string, unknown> | undefined {
  for (const key of keys) {
    const value = source[key];
    if (isRecord(value)) return value;
  }
  return undefined;
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).trim() || undefined
    : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
