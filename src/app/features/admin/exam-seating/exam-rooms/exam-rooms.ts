import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  EXAM_ROOM_MAX_COLUMNS,
  EXAM_ROOM_MAX_ROWS,
  EXAM_ROOM_NAME_MAX_LENGTH,
  ExamRoom,
} from '@app/core/models/exam-seating.model';
import { ExamSeatingService } from '@app/core/services/exam-seating.service';
import { ToastService } from '@app/core/services/toast.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { loadable } from '@app/shared/utlis/loadable.util';

const isWithin = (value: number | null, max: number): value is number =>
  value !== null && Number.isInteger(value) && value >= 1 && value <= max;

/** The rooms exams are held in, with their seats. */
@Component({
  selector: 'app-exam-rooms',
  imports: [FormsModule, ConfirmDialogComponent, LoadStateComponent],
  templateUrl: './exam-rooms.html',
  styleUrl: './exam-rooms.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamRoomsComponent {
  private readonly seatingService = inject(ExamSeatingService);
  private readonly toaster = inject(ToastService);

  readonly nameMaxLength = EXAM_ROOM_NAME_MAX_LENGTH;
  readonly maxRows = EXAM_ROOM_MAX_ROWS;
  readonly maxColumns = EXAM_ROOM_MAX_COLUMNS;
  readonly rooms = loadable(() => this.seatingService.getRooms(), 'Unable to load the rooms.');
  readonly seats = computed(() =>
    (this.rooms.data() ?? []).reduce((sum, { capacity }) => sum + capacity, 0),
  );

  /** Null while adding a room. */
  readonly editing = signal<ExamRoom | null>(null);
  readonly name = signal('');
  readonly rows = signal<number | null>(null);
  readonly columns = signal<number | null>(null);
  readonly saving = createAction();
  readonly deleting = signal<ExamRoom | null>(null);
  readonly removing = createAction();

  readonly problem = computed(() => {
    if (!this.name().trim()) return 'Enter the name of the room.';
    if (!isWithin(this.rows(), this.maxRows)) return `Rows: a number from 1 to ${this.maxRows}.`;
    if (!isWithin(this.columns(), this.maxColumns)) {
      return `Seats in a row: a number from 1 to ${this.maxColumns}.`;
    }
    return '';
  });

  edit(room: ExamRoom | null): void {
    this.editing.set(room);
    this.name.set(room?.name ?? '');
    this.rows.set(room?.rows ?? null);
    this.columns.set(room?.columns ?? null);
  }

  save(): void {
    const room = this.editing();
    const rows = this.rows();
    const columns = this.columns();
    if (this.problem() || rows === null || columns === null) return;
    const payload = { name: this.name().trim(), rows, columns };
    this.saving.run(
      room
        ? this.seatingService.updateRoom(room.id, payload)
        : this.seatingService.createRoom(payload),
      () => {
        this.toaster.success('Room saved.');
        this.edit(null);
        this.rooms.load();
      },
    );
  }

  remove(room: ExamRoom): void {
    this.removing.run(this.seatingService.deleteRoom(room.id), () => {
      this.deleting.set(null);
      if (this.editing()?.id === room.id) this.edit(null);
      this.rooms.load();
    });
  }
}
