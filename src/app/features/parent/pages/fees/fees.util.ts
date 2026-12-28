import { formatDate } from '@angular/common';
import { FeeChargeKind } from '@app/core/models/fee.model';
import { StudentBillDetail, billBalance } from '@app/core/models/student-portal.model';
import { daysBetween } from '@app/shared/utlis/date.util';
import { formatAmount, formatPkr } from '@app/shared/utlis/money.util';
import { monthName } from '@app/shared/utlis/month.util';

export interface BillLine {
  title: string;
  note: string;
  amount: number;
  kind?: FeeChargeKind;
}

export interface FeeBanner {
  tone: 'success' | 'warning' | 'danger';
  title: string;
  text: string;
}

/** The monthly fee and what earlier months left open. */
export const dueLines = ({ month, monthlyFee, carried }: StudentBillDetail): BillLine[] => [
  { title: `${monthName(month)} fee`, note: '', amount: monthlyFee },
  ...carried.map((bill) => ({
    title: `${monthName(bill.month)} balance`,
    note: `You paid ${formatAmount(bill.paid)} of ${formatAmount(bill.total)}`,
    amount: billBalance(bill),
  })),
];

/** What the school added on top. */
export const chargeLines = ({ charges }: StudentBillDetail): BillLine[] =>
  charges.map(({ title, reason, amount, kind }) => ({ title, note: reason ?? '', amount, kind }));

/** Says in words where the bill stands. */
export function feeBanner(bill: StudentBillDetail): FeeBanner {
  const month = monthName(bill.month);
  const left = formatPkr(billBalance(bill));

  switch (bill.status) {
    case 'Paid':
      return {
        tone: 'success',
        title: `Your ${month} fee is paid`,
        text: bill.payments.length
          ? `The school received ${formatPkr(bill.paid)}, the last of it on ${day(bill.payments[0].receivedAt)}.`
          : 'Nothing is left to pay.',
      };
    case 'Partial':
      return {
        tone: 'warning',
        title: `You made a part payment of ${formatPkr(bill.paid)}`,
        text: `${left} is still left. What you do not pay is added to your next voucher.`,
      };
    case 'Moved':
      return {
        tone: 'warning',
        title: `Your ${month} balance is on the next voucher`,
        text: `${left} is added to it. Pay it there.`,
      };
    default:
      return {
        tone: 'danger',
        title: `Your ${month} fee is not paid`,
        text: 'Pay with your voucher. The school then changes your status here.',
      };
  }
}

/** "4 days ago", "Yesterday", "Today", "Tomorrow" or "In 4 days" */
export function dueDateNote(dueDate: string, today: string): string {
  const days = daysBetween(today, dueDate);
  if (!days) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

const day = (date: string): string => formatDate(date, 'MMMM d', 'en-US');
