import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { FeeVouchersComponent } from './fee-vouchers';

const PREVIEW = {
  items: [
    { studentId: 's1', studentName: 'Ali', className: '8-A', fee: 5000, dues: 1500, charges: 300 },
  ],
  total: 2,
  page: 1,
  limit: 20,
  totalPages: 1,
  totals: { fee: 9000, dues: 1500, charges: 300 },
  generated: 0,
};

describe('FeeVouchersComponent', () => {
  let fixture: ComponentFixture<FeeVouchersComponent>;
  let component: FeeVouchersComponent;
  const feesService = { previewVouchers: vi.fn(), generateVouchers: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 9) });
    vi.resetAllMocks();
    feesService.previewVouchers.mockReturnValue(of({ data: PREVIEW }));
    feesService.generateVouchers.mockReturnValue(of({ data: { month: '2027-01', generated: 2 } }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AdminFeesService, useValue: feesService },
        { provide: AdminStudentsService, useValue: { getClassOptions: () => of([]) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ month: '2027-01' }) } },
        },
      ],
    });
    fixture = TestBed.createComponent(FeeVouchersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('suggests the 1st to the 10th, and later dates for a month that is running', () => {
    expect([component.issueDate(), component.dueDate()]).toEqual(['2027-01-01', '2027-01-10']);

    component.month.set('2026-12');

    expect([component.issueDate(), component.dueDate()]).toEqual(['2026-12-28', '2027-01-04']);
  });

  it('adds up what the vouchers will ask for', () => {
    expect(component.grandTotal()).toBe(10800);

    component.includeDues.set(false);
    component.extraAmount.set(100);

    expect(component.grandTotal()).toBe(9500);
    expect(component.rows()[0].total).toBe('5,400');
  });

  it('generates once and does not keep the extra charge', () => {
    component.extraTitle.set('Sports day');
    component.extraAmount.set(100);
    component.generate();
    component.generate();
    fixture.detectChanges();

    expect(feesService.generateVouchers).toHaveBeenCalledTimes(1);
    expect(feesService.generateVouchers).toHaveBeenCalledWith({
      month: '2027-01',
      issue_date: '2027-01-01',
      due_date: '2027-01-10',
      include_dues: true,
      extra: { title: 'Sports day', amount: 100 },
    });
    expect(component.generated()).toBe(2);
    expect(component.extraAmount()).toBeNull();
    expect(feesService.previewVouchers).toHaveBeenCalledTimes(2);
  });

  it.each<[string, (component: FeeVouchersComponent) => void]>([
    ['a due date before the voucher', (form) => form.dueDate.set('2026-12-31')],
    ['an extra charge without a name', (form) => form.extraAmount.set(100)],
    ['an extra charge without an amount', (form) => form.extraTitle.set('Trip')],
  ])('refuses %s', (_name, change) => {
    change(component);

    component.generate();

    expect(component.problem()).not.toBe('');
    expect(feesService.generateVouchers).not.toHaveBeenCalled();
  });

  it('starts from the first page for another class', () => {
    component.page.set(3);

    component.classId.set('c6');

    expect(component.page()).toBe(1);
  });

  it('shows an error with a retry when the preview fails', () => {
    feesService.previewVouchers.mockReturnValue(throwError(() => new Error('offline')));
    component.reload();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Unable to load the voucher preview.',
    );
  });
});
