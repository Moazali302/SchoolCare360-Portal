import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { AddAdminSchoolComponent } from './add-admin-school';

const OPTIONS = {
  statuses: ['pending', 'approved', 'rejected', 'inactive', 'closed'],
  plans: [
    { value: 'free_trial', student_limit: null },
    { value: 'basic', student_limit: 500 },
    { value: 'premium', student_limit: 4000 },
  ],
  billing_cycles: ['monthly', 'yearly'],
};

const FIELDS = {
  school_name: 'Irha High School',
  city: 'Lahore',
  school_address: 'Johar Town',
  phone: '0300-1234567',
  start_date: '2026-12-28',
  owner_name: 'Ahmed Raza',
  owner_email: 'ahmed@irha.edu.pk',
  owner_phone: '0321-7654321',
  owner_password: 'secret123',
};

describe('AddAdminSchoolComponent', () => {
  const service = { getSchoolDropdownOptions: vi.fn(), createSchool: vi.fn() };
  const toaster = { success: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    service.getSchoolDropdownOptions.mockReturnValue(of({ data: OPTIONS }));
    service.createSchool.mockReturnValue(of({ data: {} }));
    TestBed.configureTestingModule({
      imports: [AddAdminSchoolComponent],
      providers: [
        provideRouter([]),
        { provide: SuperAdminService, useValue: service },
        { provide: ToastService, useValue: toaster },
      ],
    });
  });

  function render() {
    const fixture = TestBed.createComponent(AddAdminSchoolComponent);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = (selector: string) =>
      Array.from(element.querySelectorAll(selector), (node) =>
        node.textContent!.replace(/\s+/g, ' ').trim(),
      );
    const fill = (fields: Record<string, string> = FIELDS) => {
      for (const [id, value] of Object.entries(fields)) {
        const input = element.querySelector<HTMLInputElement>('#' + id)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
      }
      fixture.detectChanges();
    };
    const choose = (label: string) => {
      Array.from(element.querySelectorAll<HTMLElement>('.pill, .plan'))
        .find((option) => option.textContent!.includes(label))!
        .querySelector('input')!
        .click();
      fixture.detectChanges();
    };
    const submit = () => {
      element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      fixture.detectChanges();
    };
    return { fixture, element, text, fill, choose, submit, navigate };
  }

  it('offers the options of the API and starts with the pending status', () => {
    const { element, text } = render();

    expect(text('.pill')).toEqual([
      'Pending',
      'Approved',
      'Rejected',
      'Inactive',
      'Closed',
      'Monthly',
      'Yearly',
    ]);
    expect(text('.plan')).toEqual([
      'Free Trial Unlimited students',
      'Basic Up to 500 students',
      'Premium Up to 4,000 students',
    ]);
    expect(element.querySelectorAll('input[type="radio"]:checked').length).toBe(1);
    expect(text('.summary__progress strong')).toEqual(['2 of 12 done']);
  });

  it('creates the school with the same request as before and opens the schools list', () => {
    const { fill, choose, submit, navigate } = render();
    fill();
    choose('Approved');
    choose('Basic');
    choose('Yearly');

    submit();

    expect(service.createSchool).toHaveBeenCalledExactlyOnceWith({
      ...FIELDS,
      status: 'approved',
      plan: 'basic',
      billing_cycle: 'yearly',
      student_limit: 500,
    });
    expect(toaster.success).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/super-admin/schools');
  });

  it('keeps the summary up to date', () => {
    const { element, text, fill, choose } = render();
    fill();
    choose('Free Trial');
    choose('Monthly');

    expect(text('.summary dd')).toEqual([
      'Irha High School',
      'irha-high-school',
      'Lahore',
      'Free Trial',
      'Monthly',
      '12/28/2026',
      'Ahmed Raza',
    ]);
    expect(text('.summary__progress strong')).toEqual(['12 of 12 done']);
    expect(element.querySelector<HTMLInputElement>('#student_limit')!.value).toBe('Unlimited');
  });

  it('shows what is missing and does not send an incomplete form', () => {
    const { text, submit } = render();

    submit();

    expect(service.createSchool).not.toHaveBeenCalled();
    expect(text('.error')).toContain('City is required.');
    expect(text('.error')).toContain('Select a plan.');
  });

  it('shows a taken email at the field until it is changed', () => {
    service.createSchool.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const { text, fill, choose, submit, navigate } = render();
    fill();
    choose('Basic');
    choose('Yearly');

    submit();
    expect(text('.error')).toEqual(['This email is already registered to another school account.']);
    expect(navigate).not.toHaveBeenCalled();

    fill({ owner_email: 'other@irha.edu.pk' });
    expect(text('.error')).toEqual([]);
  });

  it('can load the options again after an error', () => {
    service.getSchoolDropdownOptions.mockReturnValueOnce(throwError(() => new Error('offline')));
    const { fixture, element, text } = render();
    expect(text('.pill').filter(Boolean)).toEqual([]);

    element.querySelector<HTMLButtonElement>('.alert button')!.click();
    fixture.detectChanges();

    expect(text('.plan').length).toBe(3);
    expect(element.querySelector('.alert')).toBeNull();
  });

  it('generates a password that is accepted', () => {
    const { fixture } = render();
    const component = fixture.componentInstance;

    component.generatePassword();

    expect(component.form.controls.owner_password.valid).toBe(true);
    expect(component.passwordStrength()).toBeGreaterThanOrEqual(3);
  });
});
