import { ChangeDetectionStrategy, Component, computed, inject, input, model } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { StudentStatus } from '@app/core/models/student.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { FeeOption, loadClassOptions } from '../fees/fees.util';

/** Chooses a student by class: `<app-student-picker [(classId)]="…" [(studentId)]="…" />` */
@Component({
  selector: 'app-student-picker',
  imports: [FormsModule],
  template: `
    <label class="field">
      Class
      <select [ngModel]="classId()" (ngModelChange)="changeClass($event)">
        <option value="">Choose a class</option>
        @for (option of classes(); track option.id) {
          <option [value]="option.id">{{ option.label }}</option>
        }
      </select>
    </label>
    <label class="field">
      Student
      <select
        [disabled]="!students()?.length"
        [ngModel]="studentId()"
        (ngModelChange)="studentId.set($event)"
      >
        <option value="">{{ placeholder() }}</option>
        @for (option of students(); track option.id) {
          <option [value]="option.id">{{ option.label }}</option>
        }
      </select>
    </label>
  `,
  styleUrl: './student-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentPickerComponent {
  private readonly studentsService = inject(AdminStudentsService);

  readonly classId = model.required<string>();
  /** Empty while no student is chosen. */
  readonly studentId = model.required<string>();
  /** Empty includes the students who have left. */
  readonly status = input<StudentStatus | ''>('active');
  /** Shown when no student is chosen. */
  readonly emptyLabel = input('Choose a student');

  readonly classes = toSignal(
    loadClassOptions(this.studentsService).pipe(catchError(() => of<FeeOption[]>([]))),
    { initialValue: [] },
  );
  /** Undefined while loading. */
  readonly students = toSignal(
    toObservable(computed(() => ({ classId: this.classId(), status: this.status() }))).pipe(
      switchMap(({ classId, status }) =>
        classId ? this.loadStudents(classId, status) : of<FeeOption[]>([]),
      ),
    ),
  );
  readonly placeholder = computed(() => {
    if (!this.classId()) return 'Choose a class first';
    const students = this.students();
    if (!students) return 'Loading…';
    return students.length ? this.emptyLabel() : 'No students in this class';
  });

  changeClass(classId: string): void {
    this.studentId.set('');
    this.classId.set(classId);
  }

  private loadStudents(class_id: string, status: StudentStatus | '') {
    return this.studentsService
      .getAllMatchingStudents({ search: '', status, class_id, sortBy: 'name', sortOrder: 'ASC' })
      .pipe(
        map((students) =>
          students.map(({ id, name, student_name, roll_no }) => ({
            id: String(id),
            label: `${name ?? student_name ?? 'Student'}${roll_no ? ` (roll ${roll_no})` : ''}`,
          })),
        ),
        startWith(undefined),
        catchError(() => of<FeeOption[]>([])),
      );
  }
}
