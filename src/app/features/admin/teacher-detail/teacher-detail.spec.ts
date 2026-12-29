import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { TeacherDetail } from '@app/core/models/teacher.model';
import { AdminTeachersService } from '@app/core/services/admin-teachers.service';
import { ToastService } from '@app/core/services/toast.service';
import { TeacherDetailComponent } from './teacher-detail';

const TEACHER: TeacherDetail = {
  id: 9,
  school_id: 'S1',
  school_name: 'Demo School',
  teacher_name: 'MuazAli',
  qualification: 'MBBS',
  phone: '+923001234567',
  email: 'muaz@example.test',
  subject: 'Biology',
  specialty: 'Biology',
  rank: 'senior_teacher',
  status: 'active',
  account_status: 'active',
  gender: 'male',
  joining_date: '2026-12-10',
  experience_years: 8,
  monthly_salary: 79999.9,
  created_at: '2026-10-25T10:00:00.000Z',
  updated_at: '2026-10-25T10:00:00.000Z',
  assigned_classes: [
    {
      class_id: 'c1',
      class_name: '10',
      section: 'A',
      subject: 'Biology',
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      start_time: '08:00',
    },
  ],
  attendance: { today: 'not_marked', month: null },
};

describe('TeacherDetailComponent', () => {
  let fixture: ComponentFixture<TeacherDetailComponent>;
  const service = { getTeacherDetail: vi.fn(), updateTeacher: vi.fn() };

  beforeEach(() => {
    service.getTeacherDetail.mockReset().mockReturnValue(of({ data: TEACHER }));
    service.updateTeacher
      .mockReset()
      .mockReturnValue(of({ data: { account_status: 'inactive', is_active: false } }));
    TestBed.configureTestingModule({
      imports: [TeacherDetailComponent],
      providers: [
        provideRouter([]),
        { provide: AdminTeachersService, useValue: service },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ teacherId: '9' }) } },
        },
      ],
    });
  });

  const render = () => {
    fixture = TestBed.createComponent(TeacherDetailComponent);
    fixture.detectChanges();
  };
  const text = (selector = 'main') =>
    fixture.nativeElement.querySelector(selector)?.innerHTML.replace(/<[^>]*>|\s+/g, ' ').replace(/ +/g, ' ').trim();
  const click = (label: string) => {
    const buttons: HTMLButtonElement[] = [...fixture.nativeElement.querySelectorAll('button')];
    buttons.find((button) => button.textContent!.trim() === label)!.click();
    fixture.detectChanges();
  };

  it('shows everything of the teacher from one request', () => {
    render();
    expect(service.getTeacherDetail).toHaveBeenCalledExactlyOnceWith(9);
    expect(text('.hero')).toContain('MA MuazAli Senior Teacher Active muaz@example.test · +923001234567');
    expect(text()).toContain('CNIC Not provided');
    expect(text()).toContain('Joining date 10 Dec 2026');
    expect(text()).toContain('Monthly salary PKR 79,999.9');
    expect(text('.classes')).toBe('10-A · Biology Mon – Sat 08:00 AM');
    expect(text()).toContain('Today Not marked yet');
    expect(text('.attendance__month')).toBe('Present — Late — Leaves —');
    expect(fixture.nativeElement.querySelector('.card__title-row a').getAttribute('href')).toBe(
      '/admin/schedule?teacherId=9',
    );
  });

  it('deactivates after confirmation without loading the page again', () => {
    render();
    click('Deactivate account');
    expect(service.updateTeacher).not.toHaveBeenCalled();
    click('Yes, deactivate');
    expect(service.updateTeacher).toHaveBeenCalledExactlyOnceWith(9, { is_active: false });
    expect(text('app-confirm-dialog')).toBeUndefined();
    expect(text('.hero')).toContain('Inactive');
    expect(text('.classes')).toContain('10-A');
    expect(service.getTeacherDetail).toHaveBeenCalledTimes(1);
  });

  it('resets the password only with a valid one', () => {
    render();
    click('Reset password');
    click('Change password');
    expect(service.updateTeacher).not.toHaveBeenCalled();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#new-password');
    expect(input.type).toBe('password');
    input.value = 'New-pass-2026';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click('Change password');
    expect(service.updateTeacher).toHaveBeenCalledExactlyOnceWith(9, { password: 'New-pass-2026' });
  });

  it('keeps the dialog open when saving fails', () => {
    service.updateTeacher.mockReturnValue(throwError(() => new Error('offline')));
    render();
    click('Deactivate');
    click('Yes, deactivate');
    expect(text('app-confirm-dialog')).toContain('Yes, deactivate');
  });

  it('loads the teacher again after an edit', () => {
    render();
    click('Edit Teacher');
    expect(text('app-add-teacher')).toContain('Edit Teacher');
    fixture.componentInstance.onSaved();
    fixture.detectChanges();
    expect(service.getTeacherDetail).toHaveBeenCalledTimes(2);
    expect(text('app-add-teacher')).toBeUndefined();
  });

  it('offers another try when loading fails', () => {
    service.getTeacherDetail.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Teacher not found' } })),
    );
    render();
    expect(text('[role=alert]')).toContain('Teacher not found');
    click('Try again');
    expect(text('h1')).toBe('MuazAli');
  });
});
