import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import {
  BOARD_FIELD_LABELS,
  BOARD_GROUP_LABELS,
  BOARD_PHOTO_MAX_BYTES,
  BOARD_PHOTO_TYPES,
  BOARD_TEXT_MAX_LENGTH,
  BoardClass,
  BoardField,
  BoardStudent,
  SaveBoardDetailsPayload,
} from '@app/core/models/board-registration.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { BoardRegistrationService } from '@app/core/services/board-registration.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { createAction } from '@app/shared/utlis/action.util';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { loadable } from '@app/shared/utlis/loadable.util';
import { FeeOption, loadClassOptions } from '../fees/fees.util';

const FIELDS = Object.entries(BOARD_FIELD_LABELS) as [BoardField, string][];
/** Long numbers and phones stay text in Excel instead of 3.52E+12. */
const TEXT_FIELDS: BoardField[] = ['bForm', 'fatherCnic', 'phone'];

const detailsOf = (student: BoardStudent): SaveBoardDetailsPayload => ({
  bForm: student.bForm ?? '',
  fatherCnic: student.fatherCnic ?? '',
  motherName: student.motherName ?? '',
  religion: student.religion ?? '',
  group: student.group ?? '',
  identificationMark: student.identificationMark ?? '',
  registrationNo: student.registrationNo ?? '',
});

function exportValue(student: BoardStudent, field: BoardField): string {
  if (field === 'group') return student.group ? BOARD_GROUP_LABELS[student.group] : '';
  if (field === 'hasPhoto') return student.hasPhoto ? 'Yes' : 'No';
  const value = student[field] ?? '';
  return TEXT_FIELDS.includes(field) && /^\+?\d+$/.test(value) ? toDashed(value) : value;
}

/** "3520212345671" → "35202-1234567-1", "+923001234567" → "0300-1234567" */
function toDashed(value: string): string {
  const cnic = /^(\d{5})(\d{7})(\d)$/.exec(value);
  if (cnic) return `${cnic[1]}-${cnic[2]}-${cnic[3]}`;
  return value.replace(/^\+92(\d{3})(\d{7})$/, '0$1-$2');
}

/** Collects what the education board asks for and exports it as one file per class. */
@Component({
  selector: 'app-board-registration',
  imports: [FormsModule, BadgeComponent, LoadStateComponent],
  templateUrl: './board-registration.html',
  styleUrl: './board-registration.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardRegistrationComponent {
  private readonly boardService = inject(BoardRegistrationService);
  private readonly toaster = inject(ToastService);

  readonly fieldLabels = BOARD_FIELD_LABELS;
  readonly groups = Object.entries(BOARD_GROUP_LABELS);
  readonly textMaxLength = BOARD_TEXT_MAX_LENGTH;
  readonly photoTypes = BOARD_PHOTO_TYPES.join(',');
  readonly classes = toSignal(
    loadClassOptions(inject(AdminStudentsService)).pipe(catchError(() => of<FeeOption[]>([]))),
    { initialValue: [] },
  );

  readonly classId = signal('');
  readonly boardClass = loadable<BoardClass | null>(() => {
    const classId = this.classId();
    return classId ? this.boardService.getClass(classId) : of(null);
  }, 'Unable to load this class.');
  readonly students = computed(() => this.boardClass.data()?.students ?? []);
  readonly ready = computed(() => this.students().filter(({ missing }) => !missing.length).length);

  readonly selectedId = linkedSignal<string, string | null>({
    source: this.classId,
    computation: () => null,
  });
  readonly selected = computed(
    () => this.students().find(({ id }) => id === this.selectedId()) ?? null,
  );
  /** What is typed for the chosen student. */
  readonly details = signal<SaveBoardDetailsPayload | null>(null);
  readonly photoUrl = signal<string | null>(null);
  readonly saving = createAction();
  readonly savingPhoto = createAction();

  constructor() {
    effect(() => {
      this.selectedId();
      const student = untracked(this.selected);
      this.details.set(student && detailsOf(student));
    });
    effect((onCleanup) => {
      const id = this.selectedId();
      // Untracked: sending a request reads the signal of the loading screen, and
      // following that one would ask for the photo again and again.
      untracked(() => {
        this.photoUrl.set(null);
        if (!id || !this.selected()?.hasPhoto) return;
        const subscription = this.boardService.getPhoto(id).subscribe({
          next: (photo) => this.photoUrl.set(URL.createObjectURL(photo)),
          error: () => undefined,
        });
        onCleanup(() => subscription.unsubscribe());
      });
    });
    // A picture that is no longer shown is released.
    effect((onCleanup) => {
      const url = this.photoUrl();
      if (url) onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  change(field: keyof SaveBoardDetailsPayload, value: string): void {
    this.details.update((details) => details && { ...details, [field]: value });
  }

  save(): void {
    const student = this.selected();
    const details = this.details();
    if (!student || !details) return;
    this.saving.run(this.boardService.save(student.id, details), (saved) => {
      this.replace(saved);
      this.toaster.success(`${saved.name} saved.`);
      this.openNext(saved.id);
    });
  }

  uploadPhoto(input: HTMLInputElement): void {
    const student = this.selected();
    const [file] = input.files ?? [];
    input.value = '';
    if (!student || !file) return;
    if (!BOARD_PHOTO_TYPES.includes(file.type) || file.size > BOARD_PHOTO_MAX_BYTES) {
      this.toaster.error('Choose a PNG or JPG photo of at most 500 KB.');
      return;
    }
    this.savingPhoto.run(this.boardService.uploadPhoto(student.id, file), (saved) => {
      this.replace(saved);
      if (this.selectedId() === saved.id) this.photoUrl.set(URL.createObjectURL(file));
    });
  }

  removePhoto(): void {
    const student = this.selected();
    if (!student) return;
    this.savingPhoto.run(this.boardService.removePhoto(student.id), (saved) => {
      this.replace(saved);
      this.photoUrl.set(null);
    });
  }

  exportFile(): void {
    const data = this.boardClass.data();
    if (!data) return;
    downloadCsv<BoardStudent>(
      `board-registration-${data.className}.csv`,
      FIELDS.map(([field, header]) => ({
        header,
        value: (student) => exportValue(student, field),
      })),
      data.students,
    );
  }

  private replace(saved: BoardStudent): void {
    const data = this.boardClass.data();
    if (!data) return;
    this.boardClass.set({
      ...data,
      students: data.students.map((student) => (student.id === saved.id ? saved : student)),
    });
  }

  /** Goes on with the next student who is not complete. */
  private openNext(id: string): void {
    const students = this.students();
    const index = students.findIndex((student) => student.id === id);
    if (students[index]?.missing.length) return;
    const next = [...students.slice(index + 1), ...students.slice(0, index)].find(
      ({ missing }) => missing.length,
    );
    if (next) this.selectedId.set(next.id);
  }
}
