import { StudentPeriod, StudentWeek } from '@app/core/models/student-portal.model';

export interface TimetableRow {
  startTime: string;
  endTime: string;
  /** One per day; null for a break, when no class of the week runs. */
  cells: TimetableCell[] | null;
}

export interface TimetableCell {
  period: StudentPeriod | null;
  /** Why the rest of the day is free, in the first free row. */
  note: string;
}

/** The week with a row for every class time and for the breaks between them. */
export function buildTimetable(days: StudentWeek['days']): TimetableRow[] {
  const slots = new Map(
    days.flatMap(({ periods }) =>
      periods.map(({ startTime, endTime }) => [`${startTime}-${endTime}`, { startTime, endTime }]),
    ),
  );
  const sorted = [...slots.keys()].sort().map((key) => slots.get(key)!);
  const notes = days.map(endOfDayNote);
  const rows: TimetableRow[] = [];
  let lastEnd = '';

  for (const slot of sorted) {
    if (lastEnd && slot.startTime > lastEnd) {
      rows.push({ startTime: lastEnd, endTime: slot.startTime, cells: null });
    }
    if (slot.endTime > lastEnd) lastEnd = slot.endTime;

    const cells = days.map(({ periods }, day) => {
      const period = periods.find(
        ({ startTime, endTime }) => startTime === slot.startTime && endTime === slot.endTime,
      );
      const hasEnded = periods.every(({ endTime }) => endTime <= slot.startTime);
      const note = hasEnded ? notes[day] : '';
      if (hasEnded) notes[day] = '';
      return { period: period ?? null, note };
    });
    rows.push({ ...slot, cells });
  }
  return rows;
}

/** How many classes each subject has in the week, most first. */
export function countSubjects(days: StudentWeek['days']): { subject: string; classes: number }[] {
  const counts = new Map<string, number>();
  for (const { subject } of days.flatMap(({ periods }) => periods)) {
    counts.set(subject, (counts.get(subject) ?? 0) + 1);
  }
  return [...counts]
    .map(([subject, classes]) => ({ subject, classes }))
    .sort((a, b) => b.classes - a.classes || a.subject.localeCompare(b.subject));
}

function endOfDayNote({ periods }: StudentWeek['days'][number]): string {
  if (!periods.length) return 'No classes';
  const end = periods.reduce((last, { endTime }) => (endTime > last ? endTime : last), '');
  return `School ends ${end}`;
}
