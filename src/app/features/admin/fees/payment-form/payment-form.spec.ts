import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { feeRecord } from '../fees.testing';
import { PaymentFormComponent } from './payment-form';

describe('PaymentFormComponent', () => {
  let fixture: ComponentFixture<PaymentFormComponent>;
  let form: PaymentFormComponent;
  const feesService = { submitPayment: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    feesService.submitPayment.mockReturnValue(of({ data: { fee: feeRecord(), payment: {} } }));
    TestBed.configureTestingModule({
      providers: [{ provide: AdminFeesService, useValue: feesService }],
    });
    fixture = TestBed.createComponent(PaymentFormComponent);
    form = fixture.componentInstance;
    fixture.componentRef.setInput('fee', feeRecord({ amountPaid: 200 }));
    fixture.detectChanges();
  });

  it('pays the whole balance by default', () => {
    const saved = vi.fn();
    form.saved.subscribe(saved);

    form.save();

    expect(feesService.submitPayment).toHaveBeenCalledWith('fee-17', 7000, 'cash', form.today);
    expect(saved).toHaveBeenCalledTimes(1);
  });

  it('says what a part payment leaves', () => {
    form.way.set('part');
    expect(form.canSave()).toBe(false);

    form.amount.set(3000.5);

    expect(form.canSave()).toBe(true);
    expect(form.remaining()).toBe(3999.5);
  });

  it.each([null, 0, -5, 10.123, 7000.01])('does not save a part payment of %s', (amount) => {
    form.way.set('part');
    form.amount.set(amount);

    form.save();

    expect(feesService.submitPayment).not.toHaveBeenCalled();
  });

  it.each(['', '2999-01-01'])('does not save with the date "%s"', (date) => {
    form.receivedOn.set(date);

    form.save();

    expect(feesService.submitPayment).not.toHaveBeenCalled();
  });

  it('can be saved again after a failure', () => {
    feesService.submitPayment.mockReturnValue(throwError(() => new Error('offline')));

    form.save();

    expect(form.canSave()).toBe(true);
  });
});
