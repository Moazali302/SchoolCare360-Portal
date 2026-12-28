import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiService } from './api.service';
import { FeePaymentResult } from '../models/fee.model';
import { AdminFeesService, InvalidFeeResponseError } from './admin-fees.service';

describe('AdminFeesService', () => {
  it('sends payment data without tenant identifiers and maps the returned fee status', () => {
    const updatedFee = {
      id: 'fee-5',
      net_payable: '6900.00',
      paid_amount: '1000.00',
      due_date: '2026-11-10',
      voucher_sent: false,
      status: 'Partial',
      student: { id: 'student-5', student_id: 'STU-5', name: 'Student Name', class: null },
    };
    const api = {
      post: vi.fn(() => of({
        data: {
          payment: {
            id: 'payment-5',
            amount: '1000.00',
            method: 'cash',
            received_at: '2026-11-24T10:30:00.000Z',
          },
          fee: updatedFee,
        },
      })),
    };
    TestBed.configureTestingModule({
      providers: [
        AdminFeesService,
        { provide: ApiService, useValue: api },
      ],
    });

    let result: FeePaymentResult | undefined;
    TestBed.inject(AdminFeesService).submitPayment('fee-5', 1000, 'cash').subscribe((response) => {
      result = response.data;
    });

    expect(api.post).toHaveBeenCalledWith(API.FEES.PAYMENTS('fee-5'), {
      amount: 1000,
      method: 'cash',
    });
    expect(JSON.stringify(api.post.mock.calls[0])).not.toContain('school_id');
    expect(result?.fee.status).toBe('Partial');
    expect(result?.payment.paidAt).toBe('2026-11-24T10:30:00.000Z');
  });

  it('rejects a successful payment response missing updated fee or payment data', () => {
    const api = { post: vi.fn(() => of({ data: { message: 'Payment recorded' } })) };
    TestBed.configureTestingModule({
      providers: [
        AdminFeesService,
        { provide: ApiService, useValue: api },
      ],
    });

    let error: unknown;
    TestBed.inject(AdminFeesService).submitPayment('fee-5', 1000, 'cash').subscribe({
      error: (requestError: unknown) => { error = requestError; },
    });

    expect(error).toBeInstanceOf(InvalidFeeResponseError);
  });
});

describe('AdminFeesService reads', () => {
  const api = { get: vi.fn() };
  const service = () => {
    TestBed.configureTestingModule({
      providers: [AdminFeesService, { provide: ApiService, useValue: api }],
    });
    return TestBed.inject(AdminFeesService);
  };

  it('maps the summary and refuses one without its counts', () => {
    const data = {
      month: '2026-12',
      billed: 9000,
      collected: 4000,
      pending: 5000,
      vouchers_sent: 2,
      due_date: '2026-12-10',
      status_counts: { Paid: 1, Partial: 1, Overdue: 0, Pending: 0, Moved: 0 },
    };
    api.get.mockReturnValueOnce(of({ data }));
    const fees = service();
    let billed = 0;
    let paid = 0;
    fees.getSummary('2026-12').subscribe(({ data: summary }) => {
      billed = summary.billed;
      paid = summary.statusCounts.Paid;
    });
    expect([billed, paid]).toEqual([9000, 1]);

    api.get.mockReturnValueOnce(of({ data: { ...data, status_counts: undefined } }));
    let error: unknown;
    fees.getSummary('2026-12').subscribe({ error: (reason: unknown) => (error = reason) });
    expect(error).toBeInstanceOf(InvalidFeeResponseError);
  });

  it('maps the bill of a fee account', () => {
    api.get.mockReturnValueOnce(
      of({
        data: {
          fee: {
            id: 'fee-5',
            month: '2026-12',
            voucher_no: 'TH-2612-0005',
            amount: 5000,
            discount: 500,
            net_payable: 4500,
            paid_amount: 0,
            due_date: null,
            voucher_sent: false,
            carried_to: { id: 'fee-9', month: '2027-01' },
            status: 'Moved',
            student: { id: 's5', name: 'Sana', roll_no: '7', class: { id: 'c8', name: '8', section: 'A' } },
          },
          charges: [],
          carried: [],
          payments: [],
          previous: [],
        },
      }),
    );
    service()
      .getAccount('fee-5')
      .subscribe(({ fee }) =>
        expect(fee).toMatchObject({
          className: '8-A',
          classId: 'c8',
          rollNo: '7',
          baseFee: 5000,
          discount: 500,
          amountDue: 4500,
          carriedTo: { id: 'fee-9', month: '2027-01' },
        }),
      );
    expect.assertions(1);
  });
});
