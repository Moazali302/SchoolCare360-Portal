import { TeacherDashboard } from '@app/core/models/teacher-dashboard.model';
import { buildStats, buildTasks, toPeriodViews } from './teacher-dashboard.utils';

const period = (startTime: string, endTime: string, isRegisterSubmitted = false) => ({
  classId: 'c8',
  className: '8-A',
  subject: 'Maths',
  startTime,
  endTime,
  students: 32,
  isRegisterSubmitted,
});
const result = (paperId: number, dueDate: string, isReturned = false) => ({
  paperId,
  examName: 'Mid Term',
  className: '9-B',
  subject: 'Maths',
  dueDate,
  isReturned,
});
const dashboard = (changes: Partial<TeacherDashboard> = {}): TeacherDashboard => ({
  date: '2026-12-28',
  periods: [],
  classes: [],
  results: { total: 0, items: [] },
  leaves: { approvedDays: 0, pendingRequests: 0 },
  announcements: [],
  ...changes,
});
const AT_NINE = new Date(2026, 11, 28, 9, 0);

describe('teacher dashboard utils', () => {
  it('follows the clock through the day', () => {
    const views = toPeriodViews(
      [period('08:00', '09:00'), period('08:50', '09:30'), period('10:00', '10:40')],
      AT_NINE,
    );
    expect(views.map(({ statusLabel }) => statusLabel)).toEqual([
      'Done',
      'Now · 30 min left',
      'Upcoming',
    ]);
  });

  it('asks only for registers that have started and are not submitted', () => {
    const periods = toPeriodViews(
      [period('08:00', '08:40', true), period('08:40', '09:20'), period('10:00', '10:40')],
      AT_NINE,
    );
    const tasks = buildTasks(dashboard(), periods);

    expect(tasks.map(({ meta }) => meta)).toEqual(['Maths · 08:40 AM']);
    expect(tasks[0].queryParams).toEqual({ classId: 'c8' });
  });

  it('words results by how close the due date is', () => {
    const items = [
      result(1, '2026-12-27'),
      result(2, '2026-12-28', true),
      result(3, '2026-12-29'),
      result(4, '2027-01-04'),
    ];
    const tasks = buildTasks(dashboard({ results: { total: 4, items } }), []);

    expect(tasks.map(({ badge, badgeTone }) => `${badge}/${badgeTone}`)).toEqual([
      'Overdue/danger',
      'Due today/danger',
      'Tomorrow/warning',
      '7 days/info',
    ]);
    expect(tasks[1].title).toBe('Fix Mid Term results · 9-B');
    expect(tasks[0].route).toBe('/teacher/exams/1');
  });

  it('adds up the classes and counts every result', () => {
    const classes = ['8-A', '9-B', '10-A', '10-B'].map((name) => ({
      id: name,
      name,
      students: 10,
      attendancePercent: null,
    }));
    const [mine, students, results] = buildStats(
      dashboard({ classes, results: { total: 8, items: [result(1, '2026-12-20')] } }),
    );

    expect(mine.caption).toBe('8-A · 9-B · 10-A +1 more');
    expect(students.value).toBe(40);
    expect(results).toMatchObject({
      value: 8,
      caption: 'Overdue since 20 Dec',
      captionTone: 'danger',
    });
  });

  it('says so when there is nothing', () => {
    expect(buildStats(dashboard()).map(({ caption }) => caption)).toEqual([
      'No class on your timetable',
      'Across all your classes',
      'Nothing pending',
      'This year',
    ]);
  });
});
