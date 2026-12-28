import { FeeRecord } from '@app/core/models/fee.model';

/** A bill for the specs of this folder. */
export const feeRecord = (values: Partial<FeeRecord> = {}): FeeRecord => ({
  id: 'fee-17',
  studentName: 'Hamza Sheikh',
  studentId: 'student-17',
  classId: 'class-9b',
  className: '9-B',
  rollNo: '12',
  voucherNo: 'TH-2611-0017',
  month: '2026-11',
  baseFee: 7000,
  discount: 500,
  amountDue: 7200,
  amountPaid: 0,
  dueDate: '2026-11-30',
  voucherSent: true,
  carriedTo: null,
  status: 'Overdue',
  ...values,
});
