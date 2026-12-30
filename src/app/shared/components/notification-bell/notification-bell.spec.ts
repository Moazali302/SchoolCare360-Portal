import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AppNotification } from '@app/core/models/notification.model';
import { NotificationsService } from '@app/core/services/notifications.service';
import { NotificationBellComponent } from './notification-bell';
import { notificationLink } from './notification-link.util';

const notification = (id: number, isRead = false): AppNotification => ({
  id,
  type: 'complaint_answered',
  title: `Reply ${id}`,
  message: 'Fixed tomorrow',
  referenceId: 'c1',
  isRead,
  createdAt: new Date().toISOString(),
});

describe('NotificationBellComponent', () => {
  let fixture: ComponentFixture<NotificationBellComponent>;
  const service = {
    getMine: vi.fn(),
    getUnreadCount: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  };
  const router = { navigateByUrl: vi.fn() };

  const all = (selector: string): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll(selector));
  const click = (selector: string) => {
    all(selector)[0].click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    service.getUnreadCount.mockReturnValue(of(2));
    service.getMine.mockReturnValue(
      of({ items: [notification(9), notification(8, true)], hasMore: true, unread: 2 }),
    );
    service.markRead.mockReturnValue(of({}));
    service.markAllRead.mockReturnValue(of({}));
    TestBed.configureTestingModule({
      imports: [NotificationBellComponent],
      providers: [
        { provide: NotificationsService, useValue: service },
        { provide: Router, useValue: router },
      ],
    });
    fixture = TestBed.createComponent(NotificationBellComponent);
    fixture.componentRef.setInput('role', 'student');
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
    fixture.detectChanges();
  });
  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  it('shows the unread count, looks again every minute and survives a failure', () => {
    expect(all('.bell__count')[0].textContent).toBe('2');
    service.getUnreadCount.mockReturnValue(throwError(() => new Error('offline')));
    vi.advanceTimersByTime(60_000);
    service.getUnreadCount.mockReturnValue(of(120));
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(all('.bell__count')[0].textContent).toBe('99+');
  });

  it('opens the page of a notification and marks it as read', () => {
    click('.bell');
    click('.item');
    expect(service.markRead).toHaveBeenCalledWith(9);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/parent/complaints/c1', expect.anything());
    expect(all('.panel')).toEqual([]);
    expect(all('.bell__count')[0].textContent).toBe('1');
  });

  it('adds the older ones below', () => {
    click('.bell');
    service.getMine.mockReturnValue(of({ items: [notification(7)], hasMore: false, unread: 2 }));
    click('.panel__more');
    expect(service.getMine).toHaveBeenLastCalledWith(8);
    expect(all('.item')).toHaveLength(3);
    expect(all('.panel__more')).toEqual([]);
  });

  it('marks all as read', () => {
    click('.bell');
    click('.panel__link');
    expect(all('.is-unread')).toEqual([]);
    expect(all('.bell__count')).toEqual([]);
  });

  it('offers to try again when the list cannot be loaded', () => {
    service.getMine.mockReturnValue(throwError(() => new Error('offline')));
    click('.bell');
    expect(all('[role=alert]')).toHaveLength(1);
  });
});

describe('notificationLink', () => {
  it('depends on the role and the record', () => {
    const leave = { type: 'student_leave_requested', referenceId: '4' } as const;
    expect(notificationLink(leave, 'admin')).toBe('/admin/attendance?tab=student-leaves');
    expect(notificationLink(leave, 'Teacher')).toBe('/teacher/leaves?view=students');
    expect(notificationLink({ type: 'exam_paper', referenceId: '7' }, 'teacher')).toBe('/teacher/exams/7');
    expect(notificationLink({ type: 'exam_paper', referenceId: null }, 'teacher')).toBe('/teacher/exams');
    expect(notificationLink({ type: 'admission_inquiry', referenceId: '3' }, 'admin')).toBe('/admin/admissions?inquiry=3');
    expect(notificationLink(leave, 'student')).toBeNull();
  });
});
