import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { TeacherDashboard } from '@app/core/models/teacher-dashboard.model';
import { TeacherAttendanceService } from '@app/core/services/teacher-attendance.service';
import { TeacherDashboardService } from '@app/core/services/teacher-dashboard.service';
import { TeacherDashboardComponent } from './teacher-dashboard.component';

const DATA: TeacherDashboard = {
  date: '2026-12-28',
  periods: [],
  classes: [
    { id: 'c8', name: '8-A', students: 32, attendancePercent: 70 },
    { id: 'c9', name: '9-B', students: 30, attendancePercent: null },
  ],
  results: { total: 0, items: [] },
  leaves: { approvedDays: 3, pendingRequests: 1 },
  announcements: [
    {
      id: 'a',
      title: 'Staff meeting',
      message: 'At 2 PM',
      priority: 'URGENT',
      audienceLabel: 'Teachers',
      createdByName: 'Admin',
      publishedAt: '2026-12-28T10:00:00.000Z',
    },
  ],
};

describe('TeacherDashboardComponent', () => {
  const getDashboard = vi.fn();

  const setup = () => {
    TestBed.configureTestingModule({
      imports: [TeacherDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: TeacherAttendanceService, useValue: { getMine: () => NEVER } },
        { provide: TeacherDashboardService, useValue: { getDashboard } },
      ],
    });
    const fixture = TestBed.createComponent(TeacherDashboardComponent);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };

  it('shows the figures of the API and says what is empty', () => {
    getDashboard.mockReturnValue(of({ data: DATA }));
    const text = setup().element.textContent;

    for (const expected of [
      'Staff meeting',
      '70%',
      'No register yet',
      'No periods scheduled for today.',
      'You are all caught up.',
      '1 request waiting',
    ]) {
      expect(text).toContain(expected);
    }
  });

  it('offers a retry when it cannot load', () => {
    getDashboard.mockReturnValueOnce(throwError(() => new Error('Offline')));
    const { fixture, element } = setup();
    expect(element.querySelector('.stats')).toBeNull();

    getDashboard.mockReturnValue(of({ data: DATA }));
    element.querySelector<HTMLButtonElement>('.dashboard__state button')?.click();
    fixture.detectChanges();

    expect(element.querySelectorAll('.stat-card')).toHaveLength(4);
  });
});
