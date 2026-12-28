import { StudentBillDetail } from '@app/core/models/student-portal.model';
import { chargeLines, dueDateNote, dueLines, feeBanner } from './fees.util';

const bill = (values: Partial<StudentBillDetail> = {}): StudentBillDetail => ({
  id: 'fee-1',
  month: '2026-10',
  voucherNo: 'TH-2610-0812',
  total: 9900,
  paid: 0,
  status: 'Overdue',
  dueDate: '2026-10-10',
  isPastDue: true,
  monthlyFee: 8500,
  carried: [{ month: '2026-09', total: 8500, paid: 8000 }],
  charges: [{ id: 1, kind: 'fine', title: 'Late payment', reason: null, amount: 900 }],
  payments: [],
  ...values,
});

describe('student fee utils', () => {
  it('lists lines that add up to the total', () => {
    const lines = [...dueLines(bill()), ...chargeLines(bill())];
    expect(lines.map(({ title, amount }) => [title, amount])).toEqual([
      ['October fee', 8500],
      ['September balance', 500],
      ['Late payment', 900],
    ]);
    expect(lines.reduce((sum, { amount }) => sum + amount, 0)).toBe(bill().total);
    expect(lines[1].note).toBe('You paid 8,000 of 8,500');
  });

  it('says where the bill stands', () => {
    expect(feeBanner(bill()).title).toBe('Your October fee is not paid');
    const part = feeBanner(bill({ status: 'Partial', paid: 5000 }));
    expect(part.title).toBe('You made a part payment of PKR 5,000');
    expect(part.text).toContain('PKR 4,900 is still left');
    expect(feeBanner(bill({ status: 'Moved', paid: 5000 })).text).toContain('PKR 4,900');

    const payments = [{ id: 'p', amount: 9900, receivedAt: '2026-10-14T08:00:00.000Z' }];
    const paid = feeBanner(bill({ status: 'Paid', paid: 9900, payments }));
    expect(paid.tone).toBe('success');
    expect(paid.text).toContain('PKR 9,900');
    expect(paid.text).toContain('October 14');
  });

  it('has a closing text for a bill that was paid without a payment', () => {
    expect(feeBanner(bill({ status: 'Paid', total: 0 })).text).toBe('Nothing is left to pay.');
  });

  it('counts from today to the due date', () => {
    expect(
      ['2026-10-10', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-20'].map((date) =>
        dueDateNote(date, '2026-10-14'),
      ),
    ).toEqual(['4 days ago', 'Yesterday', 'Today', 'Tomorrow', 'In 6 days']);
  });
});
