import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SubscriptionListItem } from '@app/core/models/subscription.model';
import { SubscriptionsService } from '@app/core/services/subscriptions.service';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { AssignPackageComponent } from './assign-package';

const plans = [
  { value: 'basic', student_limit: 150, monthly_amount: 2500, yearly_amount: 30000 },
  { value: 'advance', student_limit: 400, monthly_amount: 5000, yearly_amount: 60000 },
];

describe('AssignPackageComponent', () => {
  const render = (getSchoolDropdownOptions: () => unknown = () => of({ data: { plans } })) => {
    TestBed.configureTestingModule({
      imports: [AssignPackageComponent],
      providers: [
        { provide: SuperAdminService, useValue: { getSchoolDropdownOptions } },
        { provide: SubscriptionsService, useValue: {} },
        { provide: ToastService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(AssignPackageComponent);
    fixture.componentRef.setInput('subscription', {
      school_id: 1,
      school_name: 'Alpha',
      plan: 'advanced',
      billing_cycle: 'monthly',
    } as SubscriptionListItem);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element };
  };
  const shown = (element: HTMLElement) =>
    [...element.querySelectorAll('.assign-package__price strong')].map((item) =>
      item.textContent?.trim(),
    );

  it('shows the price and limit that the backend gives for the plan', () => {
    const { fixture, element } = render();
    expect(shown(element)).toEqual(['Up to 400', 'PKR 5,000']);
    const school = element.querySelector<HTMLSelectElement>('#school_id')!;
    expect(school.selectedOptions[0].textContent).toBe('Alpha');

    const cycle = element.querySelector<HTMLSelectElement>('#billing_cycle')!;
    cycle.value = 'annual';
    cycle.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(shown(element)).toEqual(['Up to 400', 'PKR 60,000']);
  });

  it('offers to load the prices again instead of showing a wrong one', () => {
    const load = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValue(of({ data: { plans } }));
    const { fixture, element } = render(load);
    expect(shown(element)).toEqual([]);

    element.querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    fixture.detectChanges();
    expect(shown(element)).toEqual(['Up to 400', 'PKR 5,000']);
  });
});
