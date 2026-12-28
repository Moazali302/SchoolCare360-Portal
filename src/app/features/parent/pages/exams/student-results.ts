import { DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ResultSubject } from '@app/core/models/student-portal.model';
import { StudentPortalService } from '@app/core/services/student-portal.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { loadable } from '@app/shared/utlis/loadable.util';
import { printPage } from '@app/shared/utlis/print.util';
import { ExamTabsComponent } from '../../components/exam-tabs/exam-tabs';
import { StatTileComponent } from '../../components/stat-tile/stat-tile';
import { gradeTone, ordinal, sameTotal } from './exams.util';

/** Marks of one exam, printable as a result card. */
@Component({
  selector: 'app-student-results',
  imports: [DatePipe, BadgeComponent, ExamTabsComponent, LoadStateComponent, StatTileComponent],
  templateUrl: './student-results.html',
  styleUrl: './student-results.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentResultsComponent {
  private readonly portal = inject(StudentPortalService);

  /** Undefined shows the latest exam. */
  readonly examId = signal<number | undefined>(undefined);
  readonly results = loadable(
    () => this.portal.getResults(this.examId()),
    'Unable to load your results.',
  );
  readonly subtitle = computed(() => {
    const result = this.results.data()?.result;
    return result
      ? `${result.examName} results, published ${formatDate(result.publishedAt, 'MMMM d', 'en-US')}`
      : 'Your papers and results';
  });
  readonly total = computed(() => sameTotal(this.results.data()?.result?.subjects ?? []));

  protected readonly gradeTone = gradeTone;
  protected readonly ordinal = ordinal;

  percentOf({ marks, totalMarks }: ResultSubject): number {
    return totalMarks ? ((marks ?? 0) / totalMarks) * 100 : 0;
  }

  print(): void {
    const data = this.results.data();
    if (data?.result) printPage(`${data.studentName} - ${data.result.examName} result card`);
  }
}
