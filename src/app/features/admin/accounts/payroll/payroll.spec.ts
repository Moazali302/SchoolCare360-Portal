import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Payroll, PayrollListItem, PayslipRow } from '@app/core/models/account.model';
import { PayrollService } from '@app/core/services/payroll.service';
import { ToastService } from '@app/core/services/toast.service';
import { addMonths, currentMonth } from '@app/shared/utlis/month.util';
import { PayrollComponent, monthToOpen } from './payroll';

const MONTH = '2026-12';

const slip = (id: number, change: Partial<PayslipRow> = {}): PayslipRow => ({
  id,
  staffId: id,
  isTeacher: true,
  name: `Person ${id}`,
  designation: 'Teacher',
  email: 'person@school.test',
  hasBankAccount: true,
  monthlySalary: 50000,
  monthDays: 31,
  employedDays: 31,
  absentDays: 0,
  lateCount: 0,
  paidLeaveDays: 0,
  unpaidLeaveDays: 0,
  undecidedDays: 0,
  deductedDays: 0,
  deductedDaysSet: null,
  advanceDeduction: 0,
  advanceDeductionSet: null,
  adjustments: [],
  gross: 50000,
  totalDeductions: 0,
  net: 50000,
  note: null,
  payment: null,
  emailedAt: null,
  ...change,
});

const item = (month: string, change: Partial<PayrollListItem> = {}): PayrollListItem => ({
  month,
  status: 'approved',
  people: 2,
  net: 100000,
  paid: 100000,
  paidPeople: 2,
  ...change,
});

function render(status: Payroll['status'], payslips: PayslipRow[], canCalculate = true) {
  const payroll: Payroll = {
    month: MONTH,
    status,
    approvedAt: null,
    isMonthOver: true,
    totals: { gross: 100000, deductions: 0, net: 100000, paid: 0 },
    withoutSalary: [],
    payslips,
  };
  const service = {
    getAll: vi.fn(() => of([item(MONTH, { status, paidPeople: 0 })])),
    get: vi.fn(() => of(payroll)),
    recalculate: vi.fn(() => (canCalculate ? of(payroll) : throwError(() => new Error('400')))),
    reopen: vi.fn(() => of(payroll)),
    updatePayslip: vi.fn(() => of(payroll)),
    pay: vi.fn(() => of({ paid: 1 })),
  };
  TestBed.configureTestingModule({
    imports: [PayrollComponent],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { queryParamMap: of(convertToParamMap({ month: MONTH })) },
      },
      { provide: PayrollService, useValue: service },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
    ],
  });
  const fixture = TestBed.createComponent(PayrollComponent);
  fixture.detectChanges();
  fixture.detectChanges();
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  return { component: fixture.componentInstance, service, fixture, text };
}

describe('monthToOpen', () => {
  it('opens the oldest month that is not finished', () => {
    const payrolls = [
      item('2026-12', { status: 'draft' }),
      item('2026-11', { paidPeople: 1 }),
      item('2026-10'),
    ];
    expect(monthToOpen(payrolls)).toBe('2026-11');
  });

  it('opens the last full month when everything is paid', () => {
    expect(monthToOpen([item('2026-10')])).toBe(addMonths(currentMonth(), -1));
  });
});

describe('PayrollComponent', () => {
  it('chooses everybody who is not paid and adds up what they get', () => {
    const { component } = render('approved', [slip(1), slip(2, { net: 30000 })]);
    expect(component.payTotal()).toBe(80000);
    component.toggle(1);
    expect(component.toPay().map(({ id }) => id)).toEqual([2]);
    component.toggleAll();
    expect(component.toPay()).toHaveLength(2);
    component.toggleAll();
    expect(component.toPay()).toHaveLength(0);
  });

  it('does not pay by bank transfer without an account', () => {
    const { component, service } = render('approved', [slip(1, { hasBankAccount: false })]);
    expect(component.payProblem()).toContain('Person 1');
    component.pay();
    expect(service.pay).not.toHaveBeenCalled();
    component.method.set('cash');
    component.pay();
    expect(service.pay).toHaveBeenCalledWith({
      payslipIds: [1],
      method: 'cash',
      paidOn: component.today,
      reference: undefined,
    });
  });

  it('cannot be paid while it is a draft', () => {
    const { component, text } = render('draft', [slip(1)]);
    expect(component.toPay()).toEqual([]);
    expect(text()).toContain('Approve');
  });

  it('works a draft out again when it is opened', () => {
    const { service } = render('draft', [slip(1)]);
    expect(service.recalculate).toHaveBeenCalledExactlyOnceWith(MONTH);
    expect(service.get).not.toHaveBeenCalled();
  });

  it('still shows a draft that cannot be worked out again', () => {
    const { service, text } = render('draft', [slip(1)], false);
    expect(service.get).toHaveBeenCalledWith(MONTH);
    expect(text()).toContain('Person 1');
  });

  it('never works an approved payroll out again on its own', () => {
    const { component, service } = render('approved', [slip(1)]);
    expect(service.recalculate).not.toHaveBeenCalled();
    component.reopen();
    expect(service.recalculate).toHaveBeenCalledWith(MONTH);
  });

  it('keeps what was worked out when a field is left empty', () => {
    const row = slip(1, { deductedDays: 2 });
    const { component, service } = render('draft', [row]);
    component.edit(row);
    component.addLine('bonus');
    component.saveEdit(row);
    expect(service.updatePayslip).not.toHaveBeenCalled();
    component.changeLine(0, { label: ' Exam duty ', amount: 2000 });
    component.saveEdit(row);
    expect(service.updatePayslip).toHaveBeenCalledWith(1, {
      deductedDays: null,
      advanceDeduction: null,
      adjustments: [{ kind: 'bonus', label: 'Exam duty', amount: 2000 }],
      note: undefined,
    });
  });
});
