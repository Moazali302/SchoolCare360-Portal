import { StudentPeriod } from '@app/core/models/student-portal.model';
import { buildTimetable, countSubjects } from './timetable.util';

const period = (subject: string, startTime: string, endTime: string): StudentPeriod => ({
  subject,
  teacherName: 'Ayesha Khan',
  startTime,
  endTime,
});

const DAYS = [
  {
    date: '2026-10-15',
    periods: [
      period('Physics', '08:00', '08:40'),
      period('Maths', '09:20', '10:00'),
      period('Urdu', '10:00', '10:40'),
    ],
  },
  { date: '2026-10-16', periods: [period('Maths', '08:00', '08:40')] },
  { date: '2026-10-17', periods: [] },
];

describe('timetable', () => {
  const rows = buildTimetable(DAYS);

  it('has a row per class time and a break where no class runs', () => {
    expect(rows.map(({ startTime, cells }) => [startTime, !!cells])).toEqual([
      ['08:00', true],
      ['08:40', false],
      ['09:20', true],
      ['10:00', true],
    ]);
  });

  it('says once why the rest of a day is free', () => {
    const notes = rows.map(({ cells }) => cells?.map(({ note }) => note));
    expect(notes).toEqual([
      ['', '', 'No classes'],
      undefined,
      ['', 'School ends 08:40', ''],
      ['', '', ''],
    ]);
  });

  it('has no break while a class of another day still runs', () => {
    const days = [
      {
        date: '2026-10-15',
        periods: [period('A', '08:00', '08:40'), period('B', '09:00', '09:40')],
      },
      { date: '2026-10-16', periods: [period('C', '08:20', '09:00')] },
    ];
    expect(buildTimetable(days).every(({ cells }) => cells)).toBe(true);
  });

  it('counts the classes of a subject, most first', () => {
    expect(countSubjects(DAYS)).toEqual([
      { subject: 'Maths', classes: 2 },
      { subject: 'Physics', classes: 1 },
      { subject: 'Urdu', classes: 1 },
    ]);
  });
});
