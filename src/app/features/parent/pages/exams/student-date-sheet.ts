import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { StudentExam } from '@app/core/models/student-portal.model';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { formatDayRange } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { ExamTabsComponent } from '../../components/exam-tabs/exam-tabs';
import { sameTotal } from './exams.util';

/** Papers of the running and coming exams. */
@Component({
  selector: 'app-student-date-sheet',
  imports: [DatePipe, BadgeComponent, ExamTabsComponent, LoadStateComponent],
  templateUrl: './student-date-sheet.html',
  styleUrl: './student-date-sheet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentDateSheetComponent {
  private readonly portal = inject(StudentPortalService);

  readonly sheet = loadable(() => this.portal.getDateSheet(), 'Unable to load your date sheet.');
  readonly subtitle = computed(() => {
    const exam = this.sheet.data()?.exams[0];
    return exam ? this.examTitle(exam) : 'Your papers and results';
  });

  protected readonly sameTotal = sameTotal;

  /** The column shows up with the seating plan. */
  hasSeats({ papers }: StudentExam): boolean {
    return papers.some(({ roomName }) => roomName);
  }

  examTitle({ name, startDate, endDate }: StudentExam): string {
    return `${name}, ${formatDayRange(startDate, endDate)}`;
  }
}
