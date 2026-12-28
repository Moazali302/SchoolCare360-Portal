import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { TeacherProfile } from '@app/core/models/teacher-profile.model';
import { TeacherProfileService } from '@app/core/services/teacher-profile.service';
import { ToastService } from '@app/core/services/toast.service';
import { TeacherSettingsComponent } from './teacher-settings';

const PROFILE: TeacherProfile = {
  name: 'Ayesha Khan',
  subject: 'Mathematics',
  classes: ['8-A', 'Class 5-B'],
  phone: '+923001234567',
  email: 'old@school.pk',
};

describe('TeacherSettingsComponent', () => {
  let fixture: ComponentFixture<TeacherSettingsComponent>;
  const service = { getProfile: vi.fn(), updateContact: vi.fn(), verifyEmail: vi.fn() };
  const auth = { updateStoredUser: vi.fn(), changePassword: vi.fn() };
  const toaster = { success: vi.fn(), error: vi.fn() };

  const element = <T extends HTMLElement>(selector: string) =>
    fixture.nativeElement.querySelector(selector) as T;
  const phone = () => element<HTMLInputElement>('input[type="tel"]');
  const email = () => element<HTMLInputElement>('input[type="email"]');
  const type = (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const click = (label: string) => {
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    buttons.find((button) => button.textContent?.trim() === label)!.click();
    fixture.detectChanges();
  };
  const render = () => {
    TestBed.configureTestingModule({
      imports: [TeacherSettingsComponent],
      providers: [
        { provide: TeacherProfileService, useValue: service },
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toaster },
      ],
    });
    fixture = TestBed.createComponent(TeacherSettingsComponent);
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    service.getProfile.mockReturnValue(of(PROFILE));
  });

  it('shows who the teacher is and how the school reaches them', () => {
    render();
    expect(element('.person__initials').textContent).toBe('AK');
    expect(element('.person p').textContent).toBe('Mathematics, Class 8-A, Class 5-B');
    expect(phone().value).toBe('0300-1234567');
    expect(email().value).toBe('old@school.pk');
  });

  it('saves the phone the way the backend stores it', () => {
    render();
    service.updateContact.mockReturnValue(
      of({ ...PROFILE, phone: '+923017654321', pendingEmail: null }),
    );
    type(phone(), '0301 765 4321');
    click('Save changes');

    expect(service.updateContact).toHaveBeenCalledWith({
      phone: '+923017654321',
      email: 'old@school.pk',
    });
    expect(phone().value).toBe('0301-7654321');
    expect(element('app-email-code-dialog')).toBeNull();
  });

  it('sends nothing while a field is wrong', () => {
    render();
    type(phone(), '123');
    type(email(), 'nobody');
    click('Save changes');

    expect(service.updateContact).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelectorAll('.card .error').length).toBe(2);
  });

  it('changes the email only after the right code', () => {
    render();
    service.updateContact.mockReturnValue(of({ ...PROFILE, pendingEmail: 'new@school.pk' }));
    service.verifyEmail.mockReturnValue(throwError(() => new Error('wrong')));
    type(email(), 'new@school.pk');
    click('Save changes');
    expect(email().value).toBe('old@school.pk');

    const code = () => element<HTMLInputElement>('#email-code');
    type(code(), '12');
    click('Confirm');
    expect(service.verifyEmail).not.toHaveBeenCalled();

    type(code(), '000000');
    click('Confirm');
    expect(service.verifyEmail).toHaveBeenCalledWith('000000');
    expect(code()).not.toBeNull();
    expect(auth.updateStoredUser).not.toHaveBeenCalled();

    service.verifyEmail.mockReturnValue(of({ ...PROFILE, email: 'new@school.pk' }));
    type(code(), '123456');
    click('Confirm');
    expect(code()).toBeNull();
    expect(email().value).toBe('new@school.pk');
    expect(auth.updateStoredUser).toHaveBeenCalledWith({ email: 'new@school.pk' });
  });

  it('offers to try again, with the password form still usable', () => {
    service.getProfile.mockReturnValueOnce(throwError(() => new Error('offline')));
    render();
    expect(element('app-portal-password')).not.toBeNull();

    click('Try again');
    fixture.detectChanges();
    expect(element('.person strong').textContent).toBe('Ayesha Khan');
  });
});
