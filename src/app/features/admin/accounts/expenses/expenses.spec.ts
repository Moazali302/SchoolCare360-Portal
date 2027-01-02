import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { RecurringExpense } from '@app/core/models/account.model';
import { ExpensesService } from '@app/core/services/expenses.service';
import { ToastService } from '@app/core/services/toast.service';
import { ExpensesComponent } from './expenses';

const RENT: RecurringExpense = {
  id: 7,
  category: 'Rent',
  title: 'Building rent',
  paidTo: 'Owner',
  amount: 90000,
  dayOfMonth: 5,
  dueOn: '2026-12-05',
  isRecorded: false,
};

function render() {
  const service = {
    getAll: vi.fn(() =>
      of({ items: [], total: 0, page: 1, limit: 20, totalPages: 1, totalAmount: 0 }),
    ),
    getCategories: vi.fn(() => of(['Rent'])),
    getRecurring: vi.fn(() => of([RENT])),
    create: vi.fn(() => of({ id: 3 })),
    uploadBill: vi.fn(() => throwError(() => new Error('failed'))),
    saveRecurring: vi.fn(() => of([RENT])),
  };
  const toaster = { success: vi.fn(), error: vi.fn() };
  TestBed.configureTestingModule({
    imports: [ExpensesComponent],
    providers: [
      { provide: ExpensesService, useValue: service },
      { provide: ToastService, useValue: toaster },
    ],
  });
  const fixture = TestBed.createComponent(ExpensesComponent);
  fixture.detectChanges();
  return { component: fixture.componentInstance, service, toaster };
}

describe('ExpensesComponent', () => {
  it('records a monthly expense with what is saved for it', () => {
    const { component, service } = render();
    component.startSingle(RENT);
    component.save();
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Building rent', amount: 90000, recurringId: 7 }),
    );
    expect(component.paying()).toBeNull();
  });

  it('keeps the expense when its bill cannot be uploaded', () => {
    const { component, service, toaster } = render();
    component.startSingle(RENT);
    component.bill.set(new File(['x'], 'bill.pdf', { type: 'application/pdf' }));
    component.save();
    expect(service.uploadBill).toHaveBeenCalledWith(3, expect.any(File));
    expect(toaster.success).not.toHaveBeenCalled();
    // Cleared, so that it is not recorded twice.
    expect(component.title()).toBe('');
  });

  it('changes a monthly expense', () => {
    const { component, service } = render();
    component.startMonthly(RENT);
    component.dayOfMonth.set(40);
    component.save();
    expect(service.saveRecurring).not.toHaveBeenCalled();
    component.dayOfMonth.set(10);
    component.save();
    expect(service.saveRecurring).toHaveBeenCalledWith(7, {
      category: 'Rent',
      title: 'Building rent',
      paidTo: 'Owner',
      amount: 90000,
      dayOfMonth: 10,
    });
  });
});
