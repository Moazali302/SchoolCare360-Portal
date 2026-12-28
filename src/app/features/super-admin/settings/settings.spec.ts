import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { SuperAdminPhotoService } from '@app/core/services/super-admin-photo.service';
import { SuperAdminSettingsService } from '@app/core/services/super-admin-settings.service';
import { ToastService } from '@app/core/services/toast.service';
import { SuperAdminSettingsComponent } from './settings';

const PROFILE = {
  name: 'Super Admin',
  email: 'old@hub.pk',
  phone: null,
  role: 'superadmin',
  hasPhoto: false,
};

describe('SuperAdminSettingsComponent', () => {
  let fixture: ComponentFixture<SuperAdminSettingsComponent>;
  const service = {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    verifyEmail: vi.fn(),
    uploadPhoto: vi.fn(),
    removePhoto: vi.fn(),
  };
  const auth = { updateStoredUser: vi.fn(), changePassword: vi.fn() };
  const photo = { url: () => null, set: vi.fn() };
  const toaster = { success: vi.fn(), error: vi.fn() };

  const element = <T extends HTMLElement>(selector: string) =>
    fixture.nativeElement.querySelector(selector) as T;
  const type = (selector: string, value: string) => {
    const input = element<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const click = (label: string) => {
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    buttons.find((button) => button.textContent?.trim() === label)!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    service.getProfile.mockReturnValue(of({ data: PROFILE }));
    TestBed.configureTestingModule({
      imports: [SuperAdminSettingsComponent],
      providers: [
        { provide: SuperAdminSettingsService, useValue: service },
        { provide: AuthService, useValue: auth },
        { provide: SuperAdminPhotoService, useValue: photo },
        { provide: ToastService, useValue: toaster },
      ],
    });
    fixture = TestBed.createComponent(SuperAdminSettingsComponent);
    fixture.detectChanges();
  });

  it('saves the profile and passes the new name on to the header', () => {
    service.updateProfile.mockReturnValue(
      of({ data: { ...PROFILE, name: 'Ahmed Raza', phone: '0300-1234567', pendingEmail: null } }),
    );
    type('#account-name', ' Ahmed Raza ');
    type('#account-phone', '+923001234567');
    click('Save changes');

    expect(service.updateProfile).toHaveBeenCalledWith({
      name: 'Ahmed Raza',
      email: 'old@hub.pk',
      phone: '0300-1234567',
    });
    expect(auth.updateStoredUser).toHaveBeenLastCalledWith({
      name: 'Ahmed Raza',
      email: 'old@hub.pk',
    });
    expect(element('.account h2').textContent).toBe('Ahmed Raza');
    expect(element('app-confirm-dialog')).toBeNull();
  });

  it('changes the email only after the code', () => {
    service.updateProfile.mockReturnValue(of({ data: { ...PROFILE, pendingEmail: 'new@hub.pk' } }));
    service.verifyEmail.mockReturnValue(of({ data: { ...PROFILE, email: 'new@hub.pk' } }));
    type('#account-email', 'new@hub.pk');
    click('Save changes');
    expect(element('.account__email').textContent).toBe('old@hub.pk');

    type('#email-code', '12');
    click('Confirm');
    expect(service.verifyEmail).not.toHaveBeenCalled();

    type('#email-code', '123456');
    click('Confirm');
    expect(service.verifyEmail).toHaveBeenCalledWith('123456');
    expect(element('.account__email').textContent).toBe('new@hub.pk');
    expect(element('app-confirm-dialog')).toBeNull();
  });

  it('keeps the dialog open after a wrong code', () => {
    service.updateProfile.mockReturnValue(of({ data: { ...PROFILE, pendingEmail: 'new@hub.pk' } }));
    service.verifyEmail.mockReturnValue(throwError(() => new Error('wrong')));
    type('#account-email', 'new@hub.pk');
    click('Save changes');
    type('#email-code', '000000');
    click('Confirm');

    expect(element('app-confirm-dialog')).not.toBeNull();
    expect(element('.account__email').textContent).toBe('old@hub.pk');
  });

  it('sends nothing while a field is wrong, and Cancel brings the saved values back', () => {
    type('#account-name', '  ');
    type('#account-phone', '123');
    click('Save changes');
    expect(service.updateProfile).not.toHaveBeenCalled();

    click('Cancel');
    expect(element<HTMLInputElement>('#account-name').value).toBe('Super Admin');
    expect(element<HTMLInputElement>('#account-phone').value).toBe('');
  });

  it('ticks the password rules and changes the password', () => {
    auth.changePassword.mockReturnValue(of({ success: true }));
    const met = () => fixture.nativeElement.querySelectorAll('.rules .is-met').length;
    expect(met()).toBe(0);

    type('#current-password', 'Old-pass-1');
    type('#new-password', 'newpass12');
    fixture.detectChanges();
    expect(met()).toBe(1);

    type('#new-password', 'Newpass12');
    type('#confirm-password', 'Newpass12');
    fixture.detectChanges();
    expect(met()).toBe(3);

    click('Update password');
    expect(auth.changePassword).toHaveBeenCalledWith({
      currentPassword: 'Old-pass-1',
      newPassword: 'Newpass12',
    });
  });
});
