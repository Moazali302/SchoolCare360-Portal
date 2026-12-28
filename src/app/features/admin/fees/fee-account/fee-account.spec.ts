import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { FeeAccount } from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { feeRecord } from '../fees.testing';
import { FeeAccountComponent } from './fee-account';

const ACCOUNT: FeeAccount = {
  fee: feeRecord({ amountDue: 8300, amountPaid: 1000, status: 'Partial' }),
  charges: [
    {
      id: 4,
      kind: 'fine',
      title: 'Broken window',
      reason: 'Science lab.',
      amount: 300,
      isRemoved: false,
      addedBy: 'Admin A',
      addedAt: '2026-11-12T08:00:00.000Z',
    },
  ],
  carried: [
    {
      id: 'fee-9',
      month: '2026-10',
      voucherNo: 'TH-2610-0009',
      total: 6500,
      paid: 5000,
      status: 'Moved',
    },
  ],
  payments: [
    { id: 'payment-1', amount: 1000, method: 'cash', receivedAt: '2026-11-14T08:00:00.000Z' },
  ],
  previous: [],
};

describe('FeeAccountComponent', () => {
  let fixture: ComponentFixture<FeeAccountComponent>;
  let component: FeeAccountComponent;
  const params = new BehaviorSubject(convertToParamMap({ feeId: 'fee-17' }));
  const feesService = {
    getAccount: vi.fn(),
    setChargeRemoved: vi.fn(),
    cancelPayment: vi.fn(),
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    vi.resetAllMocks();
    params.next(convertToParamMap({ feeId: 'fee-17' }));
    feesService.getAccount.mockReturnValue(of(ACCOUNT));
    feesService.setChargeRemoved.mockReturnValue(of({ data: null }));
    feesService.cancelPayment.mockReturnValue(of({ data: null }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AdminFeesService, useValue: feesService },
        { provide: ActivatedRoute, useValue: { paramMap: params } },
      ],
    });
    fixture = TestBed.createComponent(FeeAccountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows every line of the bill', () => {
    expect(text()).toContain('Class 9-B, roll number 12, voucher TH-2611-0017');
    expect(text()).toContain('Monthly fee 7,000, discount 500');
    expect(text()).toContain('October balance');
    expect(text()).toContain('PKR 1,500');
    expect(text()).toContain('Broken window');
    expect(text()).toContain('PKR 8,300');
    expect(component.balance()).toBe(7300);
  });

  it('loads the other bill when a link changes the address', () => {
    params.next(convertToParamMap({ feeId: 'fee-9' }));

    expect(feesService.getAccount).toHaveBeenLastCalledWith('fee-9');
  });

  it('removes a charge, then loads the bill again', () => {
    component.toggleCharge(ACCOUNT.charges[0]);

    expect(feesService.setChargeRemoved).toHaveBeenCalledWith(4, true);
    expect(feesService.getAccount).toHaveBeenCalledTimes(2);
    expect(component.isBusy()).toBe(false);
  });

  it('asks before it undoes a payment', () => {
    component.paymentToCancel.set(ACCOUNT.payments[0]);
    fixture.detectChanges();
    expect(text()).toContain('Undo this payment?');
    expect(feesService.cancelPayment).not.toHaveBeenCalled();

    component.cancelPayment('payment-1');
    fixture.detectChanges();

    expect(feesService.cancelPayment).toHaveBeenCalledWith('payment-1');
    expect(text()).not.toContain('Undo this payment?');
  });

  it('sends a moved balance to its voucher', () => {
    feesService.getAccount.mockReturnValue(
      of({
        ...ACCOUNT,
        fee: { ...ACCOUNT.fee, status: 'Moved', carriedTo: { id: 'fee-30', month: '2026-12' } },
      }),
    );
    component.load();
    fixture.detectChanges();

    expect(text()).toContain('Open December voucher');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-payment-form')).toBeNull();
  });

  it('shows an error when the bill cannot be loaded', () => {
    feesService.getAccount.mockReturnValue(throwError(() => new Error('offline')));
    component.load();
    fixture.detectChanges();

    expect(text()).toContain('Unable to load this fee account.');
  });
});
