import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { of } from 'rxjs';
import { LEAVE_TYPE_LABELS } from '@app/core/models/leave-request.model';
import {
  ABSENCE_REASON_LABELS,
  AbsentTeacher,
  FreeTeacher,
  SubstitutionDay,
  UncoveredPeriod,
} from '@app/core/models/substitution.model';
import { SubstitutionsService } from '@app/core/services/substitutions.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { loadable } from '@app/shared/utlis/loadable.util';

/** Who takes the classes of the teachers who are not there. */
@Component({
  selector: 'app-substitutions',
  imports: [DatePipe, BadgeComponent, LoadStateComponent],
  templateUrl: './substitutions.html',
  styleUrl: './substitutions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubstitutionsComponent {
  private readonly substitutionsService = inject(SubstitutionsService);
  private readonly toaster = inject(ToastService);

  readonly reasonLabels = ABSENCE_REASON_LABELS;
  readonly leaveLabels = LEAVE_TYPE_LABELS;
  readonly today = toDateKey(new Date());
  readonly date = signal(this.today);
  readonly day = loadable(
    () => this.substitutionsService.getDay(this.date()),
    'Unable to load the absent teachers.',
  );
  /** Classes on a past day were taken by someone; that record stays. */
  readonly isPast = computed(() => this.date() < this.today);

  /** The period whose teacher is being chosen. */
  readonly editing = linkedSignal<string, UncoveredPeriod | null>({
    source: this.date,
    computation: () => null,
  });
  readonly freeTeachers = loadable<FreeTeacher[]>(() => {
    const period = this.editing();
    return period
      ? this.substitutionsService.getFreeTeachers(this.keyOf(period))
      : of<FreeTeacher[]>([]);
  }, 'Unable to load the free teachers.');
  readonly saving = createAction();

  changeDate(offset: number): void {
    const date = new Date(`${this.date()}T00:00`);
    date.setDate(date.getDate() + offset);
    this.date.set(toDateKey(date));
  }

  pickDate(value: string): void {
    if (value) this.date.set(value);
  }

  isEditing(period: UncoveredPeriod): boolean {
    const editing = this.editing();
    return editing?.classId === period.classId && editing.startTime === period.startTime;
  }

  assign(period: UncoveredPeriod, teacherId: number): void {
    this.saving.run(this.substitutionsService.assign(this.keyOf(period), teacherId), (day) =>
      this.show(day),
    );
  }

  remove(substitutionId: number): void {
    this.saving.run(this.substitutionsService.remove(substitutionId), (day) => this.show(day));
  }

  /** For one teacher, or for all on leave. */
  autoAssign(teacher?: AbsentTeacher): void {
    this.saving.run(
      this.substitutionsService.autoAssign(this.date(), teacher?.teacherId),
      (day) => {
        this.show(day);
        if (day.assigned) {
          this.toaster.success(
            `${day.assigned} ${day.assigned === 1 ? 'class has' : 'classes have'} a teacher now.`,
          );
        } else {
          this.toaster.info('No other teacher is free for the open classes.');
        }
      },
    );
  }

  hasOpenPeriods({ periods }: AbsentTeacher): boolean {
    return periods.some(
      ({ substitute, isRegisterSubmitted }) => !substitute && !isRegisterSubmitted,
    );
  }

  private show(day: SubstitutionDay): void {
    this.day.set(day);
    this.editing.set(null);
  }

  private keyOf({ classId, startTime }: UncoveredPeriod) {
    return { date: this.date(), classId, startTime };
  }
}
