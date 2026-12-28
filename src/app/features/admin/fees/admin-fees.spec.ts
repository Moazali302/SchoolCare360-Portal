import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminFeesComponent } from './admin-fees';
import { feeRecord } from './fees.testing';

const FEE = feeRecord();
const page = (items = [FEE]) => ({
  data: { items, total: items.length, page: 1, limit: 20, totalPages: 1 },
});
const SUMMARY = {
  month: '2026-11',
  billed: 20000,
  collected: 5000,
  pending: 15000,
  vouchersSent: 3,
  dueDate: '2026-11-30',
  statusCounts: { Pending: 1, Overdue: 1, Partial: 0, Paid: 1, Moved: 0 },
};

describe('AdminFeesComponent', () => {
  let fixture: ComponentFixture<AdminFeesComponent>;
  let component: AdminFeesComponent;
  const feesService = {
    getSummary: vi.fn(),
    getFees: vi.fn(),
    getAllFees: vi.fn(),
    submitPayment: vi.fn(),
    cancelPayment: vi.fn(),
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const button = (label: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((element) =>
      element.textContent?.trim().startsWith(label),
    );

  beforeEach(() => {
    vi.resetAllMocks();
    feesService.getSummary.mockReturnValue(of({ data: SUMMARY }));
    feesService.getFees.mockReturnValue(of(page()));
    feesService.cancelPayment.mockReturnValue(of({ data: null }));
    feesService.submitPayment.mockReturnValue(
      of({
        data: {
          fee: { ...FEE, amountPaid: 7200, status: 'Paid' },
          payment: { id: 'payment-5', amount: 7200, method: 'cash', paidAt: null },
        },
      }),
    );

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AdminFeesService, useValue: feesService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ month: '2026-11' }) } },
        },
      ],
    });
    fixture = TestBed.createComponent(AdminFeesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('opens on the month of the dashboard link', () => {
    expect(feesService.getSummary).toHaveBeenCalledWith('2026-11');
    expect(text()).toContain('November 2026');
    expect(text()).toContain('PKR 5,000');
    expect(text()).toContain('25% of the total billed');
    expect(text()).toContain('1 of 3');
  });

  it('records the whole balance in cash and can take it back', () => {
    button('Mark paid')?.click();
    fixture.detectChanges();

    expect(feesService.submitPayment).toHaveBeenCalledWith(FEE.id, 7200, 'cash');
    expect(text()).toContain('PKR 7,200 received from Hamza Sheikh. The bill is now Paid.');
    expect(feesService.getSummary).toHaveBeenCalledTimes(2);

    button('Undo')?.click();
    fixture.detectChanges();

    expect(feesService.cancelPayment).toHaveBeenCalledWith('payment-5');
    expect(button('Undo')).toBeUndefined();
    expect(feesService.getSummary).toHaveBeenCalledTimes(3);
  });

  it('loads the bills again when a payment is refused', () => {
    feesService.submitPayment.mockReturnValue(throwError(() => new Error('refused')));

    component.markPaid(FEE);

    expect(component.isBusy()).toBe(false);
    expect(component.lastPayment()).toBeNull();
    expect(feesService.getFees).toHaveBeenCalledTimes(2);
  });

  it('links a moved balance to its voucher instead of taking a payment', () => {
    feesService.getFees.mockReturnValue(
      of(page([feeRecord({ status: 'Moved', carriedTo: { id: 'fee-18', month: '2026-12' } })])),
    );
    component.loadFees();
    fixture.detectChanges();

    expect(button('Mark paid')).toBeUndefined();
    expect(text()).toContain('Open December voucher');
  });

  it('filters by status from the first page', () => {
    component.page.set(3);

    component.changeStatus('Overdue');

    expect(feesService.getFees).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'Overdue', page: 1 }),
    );
  });

  it('goes back a page when the last row of a page leaves the filter', () => {
    feesService.getFees.mockReturnValueOnce(
      of({ data: { items: [], total: 20, page: 1, limit: 20, totalPages: 1 } }),
    );

    component.goToPage(2);

    expect(component.page()).toBe(1);
    expect(component.fees()).toHaveLength(1);
  });

  it('shows an error with a retry when the list cannot be loaded', () => {
    feesService.getFees.mockReturnValue(throwError(() => new Error('offline')));
    component.loadFees();
    fixture.detectChanges();

    expect(text()).toContain('Unable to load the fees.');
    expect(button('Try again')).toBeDefined();
  });
});
