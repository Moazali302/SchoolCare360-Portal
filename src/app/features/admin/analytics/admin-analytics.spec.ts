import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { FeeAnalytics } from '@app/core/models/fee.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { LedgerService } from '@app/core/services/ledger.service';
import { ToastService } from '@app/core/services/toast.service';
import { feeRecord } from '../fees/fees.testing';
import { AdminAnalyticsComponent } from './admin-analytics';

const empty = { collected: 0, pending: 0, overdue: 0, overdueCount: 0 };
const ANALYTICS: FeeAnalytics = {
  month: '2026-12',
  trend: [
    ...['2026-07', '2026-08', '2026-09', '2026-10'].map((month) => ({ month, ...empty })),
    { month: '2026-11', collected: 900, pending: 100, overdue: 0, overdueCount: 0 },
    { month: '2026-12', collected: 600, pending: 400, overdue: 300, overdueCount: 3 },
  ],
  classes: [
    { id: 'a', name: '6-A', collected: 100, pending: 300 },
    { id: 'b', name: '7-A', collected: 500, pending: 100 },
  ],
  unpaid: [],
};

describe('AdminAnalyticsComponent', () => {
  let fixture: ComponentFixture<AdminAnalyticsComponent>;
  let service: { getAnalytics: ReturnType<typeof vi.fn>; getAllFees: ReturnType<typeof vi.fn>; submitPayment: ReturnType<typeof vi.fn> };
  const text = () => fixture.nativeElement.textContent as string;
  const create = () => {
    fixture = TestBed.createComponent(AdminAnalyticsComponent);
    fixture.detectChanges();
  };

  beforeEach(() => {
    service = { getAnalytics: vi.fn(() => of({ data: ANALYTICS })), getAllFees: vi.fn(), submitPayment: vi.fn(() => of({})) };
    TestBed.configureTestingModule({
      imports: [AdminAnalyticsComponent],
      providers: [
        provideRouter([]),
        { provide: AdminFeesService, useValue: service },
        { provide: LedgerService, useValue: { getSummary: () => EMPTY } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
  });

  it('shows the figures of the chosen month and ranks the classes', () => {
    create();
    expect(fixture.componentInstance.collectionRate()).toBe(60);
    expect(fixture.componentInstance.donut().map(({ percent }) => percent)).toEqual([60, 10, 30]);
    expect(fixture.componentInstance.classes().map(({ name, percent }) => [name, percent])).toEqual([
      ['7-A', 83], ['6-A', 25],
    ]);
    expect(text()).toContain('No pending fees for this month.');
  });

  it('shows the details of a month on hover', () => {
    create();
    fixture.nativeElement.querySelectorAll('.analytics__hit')[4].dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    const tooltip = fixture.nativeElement.querySelector('.analytics__tooltip').textContent;
    expect(tooltip).toContain('November 2026');
    expect(tooltip).toContain('Rs 1,000');
    expect(tooltip).toContain('90%');
  });

  it('collects a fee only after confirmation', () => {
    const fee = {
      id: 'f1', studentName: 'Hamza', className: '9-B', amountDue: 7200, amountPaid: 1000,
      dueDate: '2026-12-01', voucherSent: true, status: 'Partial' as const,
    };
    service.getAnalytics.mockReturnValue(of({ data: { ...ANALYTICS, unpaid: [fee] } }));
    create();
    const click = (selector: string) => {
      fixture.nativeElement.querySelector(selector).click();
      fixture.detectChanges();
    };
    const dialog = () => fixture.nativeElement.querySelector('[role=alertdialog]');

    click('.analytics__collect');
    expect(dialog().textContent).toContain('Rs 6,200');
    click('.analytics__cancel');
    expect(dialog()).toBeNull();
    expect(service.submitPayment).not.toHaveBeenCalled();

    click('.analytics__collect');
    click('.analytics__dialog .analytics__download');
    expect(service.submitPayment).toHaveBeenCalledExactlyOnceWith('f1', 6200, 'cash');
    expect(dialog()).toBeNull();
  });

  it('closes and reloads the balance when a payment fails', () => {
    service.submitPayment.mockReturnValue(throwError(() => new Error('invalid response')));
    create();
    const component = fixture.componentInstance;
    component.feeToCollect.set(feeRecord({ id: 'f1' }));
    component.confirmCollect();
    expect(component.feeToCollect()).toBeNull();
    expect(service.getAnalytics).toHaveBeenCalledTimes(2);
  });

  it('never invents figures when loading fails', () => {
    service.getAnalytics.mockReturnValue(throwError(() => new Error('offline')));
    create();
    expect(fixture.nativeElement.querySelector('[role=alert]')).not.toBeNull();
    expect(fixture.componentInstance.classes()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.analytics__download').disabled).toBe(true);
  });
});
