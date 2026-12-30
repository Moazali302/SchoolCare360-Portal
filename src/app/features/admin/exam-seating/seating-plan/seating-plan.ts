import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { map, of } from 'rxjs';
import {
  DutyTeacher,
  ExamSlotKey,
  MAX_INVIGILATORS_PER_ROOM,
  SeatingPlan,
  SeatingRoom,
  SeatingSlot,
} from '@app/core/models/exam-seating.model';
import { ExamSeatingService } from '@app/core/services/exam-seating.service';
import { ExamsService } from '@app/core/services/exams.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { loadable } from '@app/shared/utlis/loadable.util';

interface RoomKey extends ExamSlotKey {
  roomId: number;
}

/** Seats and teacher duties of one exam, made by the system and open to changes. */
@Component({
  selector: 'app-seating-plan',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
  ],
  templateUrl: './seating-plan.html',
  styleUrl: './seating-plan.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeatingPlanComponent {
  private readonly seatingService = inject(ExamSeatingService);
  private readonly examsService = inject(ExamsService);
  private readonly toaster = inject(ToastService);

  readonly maxTeachers = MAX_INVIGILATORS_PER_ROOM;
  readonly teacherCounts = Array.from(
    { length: MAX_INVIGILATORS_PER_ROOM + 1 },
    (_, count) => count,
  );

  readonly exams = loadable(
    () => this.examsService.getExams().pipe(map(({ data }) => data)),
    'Unable to load the exams.',
  );
  readonly rooms = loadable(() => this.seatingService.getRooms(), 'Unable to load the rooms.');
  /** The newest exam until another one is chosen. */
  readonly examId = linkedSignal<number | null>(() => {
    const exams = this.exams.data() ?? [];
    const newest = [...exams].sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
    return newest?.id ?? null;
  });
  readonly plan = loadable<SeatingPlan | null>(() => {
    const examId = this.examId();
    return examId === null ? of(null) : this.seatingService.getPlan(examId);
  }, 'Unable to load the seating plan.');
  readonly isPlanned = computed(
    () => this.plan.data()?.slots.some(({ rooms }) => rooms.length) ?? false,
  );
  readonly unseated = computed(
    () => this.plan.data()?.slots.reduce((sum, slot) => sum + slot.unseated, 0) ?? 0,
  );
  /** Most students who write at the same time. */
  readonly seatsNeeded = computed(() =>
    Math.max(0, ...(this.plan.data()?.slots.map(({ students }) => students) ?? [])),
  );

  /** Every room until some are taken out. */
  readonly roomIds = linkedSignal(() => new Set(this.rooms.data()?.map(({ id }) => id)));
  readonly teachersPerRoom = signal(1);
  readonly seats = computed(() =>
    (this.rooms.data() ?? [])
      .filter(({ id }) => this.roomIds().has(id))
      .reduce((sum, { capacity }) => sum + capacity, 0),
  );
  readonly isConfirming = signal<'generate' | 'delete' | null>(null);
  readonly generating = createAction();

  /** The room whose duty is being changed. */
  readonly editing = linkedSignal<number | null, RoomKey | null>({
    source: this.examId,
    computation: () => null,
  });
  readonly dutyIds = signal<ReadonlySet<number>>(new Set());
  readonly dutyTeachers = loadable<DutyTeacher[]>(() => {
    const examId = this.examId();
    const key = this.editing();
    return examId !== null && key
      ? this.seatingService.getDutyTeachers(examId, key)
      : of<DutyTeacher[]>([]);
  }, 'Unable to load the free teachers.');
  readonly savingDuty = createAction();

  toggleRoom(id: number): void {
    this.roomIds.update((ids) => toggle(ids, id));
  }

  /** A plan that exists is replaced only after a question. */
  askGenerate(): void {
    if (this.isPlanned()) this.isConfirming.set('generate');
    else this.generate();
  }

  generate(): void {
    const examId = this.examId();
    if (examId === null) return;
    this.generating.run(
      this.seatingService.generatePlan(examId, {
        roomIds: [...this.roomIds()],
        teachersPerRoom: this.teachersPerRoom(),
      }),
      (plan) => {
        this.show(plan);
        this.toaster.success('Seating plan is ready.');
      },
    );
  }

  removePlan(): void {
    const examId = this.examId();
    if (examId === null) return;
    this.generating.run(this.seatingService.deletePlan(examId), (plan) => this.show(plan));
  }

  isEditing(slot: SeatingSlot, room: SeatingRoom): boolean {
    const key = this.editing();
    return (
      key?.roomId === room.roomId && key.date === slot.date && key.startTime === slot.startTime
    );
  }

  editDuty({ date, startTime }: SeatingSlot, { roomId, teachers }: SeatingRoom): void {
    this.dutyIds.set(new Set(teachers.map(({ id }) => id)));
    this.editing.set({ date, startTime, roomId });
  }

  /** Teachers already in this room, and those free at that time. */
  dutyChoices(room: SeatingRoom): { id: number; name: string; note: string }[] {
    const here = new Set(room.teachers.map(({ id }) => id));
    return [
      ...room.teachers.map(({ id, name }) => ({ id, name, note: '' })),
      ...(this.dutyTeachers.data() ?? [])
        .filter(({ id }) => !here.has(id))
        .map(({ id, name, isPaperTeacher }) => ({
          id,
          name,
          note: isPaperTeacher ? 'teaches this paper' : '',
        })),
    ];
  }

  toggleDuty(id: number): void {
    this.dutyIds.update((ids) => toggle(ids, id));
  }

  saveDuty(): void {
    const examId = this.examId();
    const key = this.editing();
    if (examId === null || !key) return;
    this.savingDuty.run(
      this.seatingService.setDuty(examId, { ...key, teacherIds: [...this.dutyIds()] }),
      (plan) => this.show(plan),
    );
  }

  private show(plan: SeatingPlan): void {
    this.plan.set(plan);
    this.editing.set(null);
    this.isConfirming.set(null);
  }
}

function toggle(ids: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
}
