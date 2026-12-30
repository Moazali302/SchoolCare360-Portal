import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { CardsQuery } from '@app/core/models/document.model';
import { ExamsService } from '@app/core/services/exams.service';
import { loadable } from '@app/shared/utlis/loadable.util';
import { StudentPickerComponent } from '../../student-picker/student-picker';

export interface CardChoice extends CardsQuery {
  examId: number;
}

/** Exam, class and, if wanted, one student for the admit and result cards. */
@Component({
  selector: 'app-card-filters',
  imports: [FormsModule, StudentPickerComponent],
  template: `
    <form class="card no-print" novalidate (ngSubmit)="submit()">
      <div class="fields">
        <label class="field">
          Exam
          <select name="examId" [ngModel]="examId()" (ngModelChange)="examId.set(+$event || null)">
            <option value="">
              {{ exams.data()?.length === 0 ? 'No exam yet' : 'Choose an exam' }}
            </option>
            @for (exam of exams.data(); track exam.id) {
              <option [value]="exam.id">{{ exam.name }}</option>
            }
          </select>
        </label>
        <app-student-picker
          emptyLabel="All students"
          [(classId)]="classId"
          [(studentId)]="studentId"
        />
        <button type="submit" class="btn btn--primary" [disabled]="!choice()">Show cards</button>
      </div>
      @if (exams.error()) {
        <p class="hint" role="alert">{{ exams.error() }}</p>
      }
    </form>
  `,
  styleUrl: './card-filters.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardFiltersComponent {
  private readonly examsService = inject(ExamsService);

  readonly chosen = output<CardChoice>();

  readonly exams = loadable(
    () =>
      this.examsService
        .getExams()
        .pipe(map(({ data }) => data.filter(({ status }) => status === 'published'))),
    'Unable to load the exams.',
  );
  /** The newest exam until another one is chosen. */
  readonly examId = linkedSignal<number | null>(() => {
    const exams = [...(this.exams.data() ?? [])];
    return exams.sort((a, b) => b.startDate.localeCompare(a.startDate))[0]?.id ?? null;
  });
  readonly classId = signal('');
  readonly studentId = signal('');
  readonly choice = computed((): CardChoice | null => {
    const examId = this.examId();
    return examId === null || !this.classId()
      ? null
      : {
          examId,
          classId: this.classId(),
          ...(this.studentId() ? { studentId: this.studentId() } : {}),
        };
  });

  submit(): void {
    const choice = this.choice();
    if (choice) this.chosen.emit(choice);
  }
}
