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
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import {
  ADMISSION_NOTE_MAX_LENGTH,
  ADMISSION_SOURCE_LABELS,
  ADMISSION_STATUS_LABELS,
  AdmissionDue,
  AdmissionStatus,
  InquiryDetail,
  isClosedAdmission,
} from '@app/core/models/admission.model';
import { AdmissionsService } from '@app/core/services/admissions.service';
import { ToastService } from '@app/core/services/toast.service';
import { BadgeComponent, BadgeTone } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import { PaginationComponent } from '@app/shared/components/pagination/pagination';
import { createAction } from '@app/shared/utlis/action.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { debounced } from '@app/shared/utlis/debounced.util';
import { loadable } from '@app/shared/utlis/loadable.util';

const PAGE_SIZE = 15;
const STATUS_TONES: Record<AdmissionStatus, BadgeTone> = {
  new: 'warning',
  contacted: 'info',
  visited: 'info',
  admitted: 'success',
  lost: 'neutral',
};

/** Who asked about an admission, and who has to be called next. */
@Component({
  selector: 'app-admission-listing',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
    PaginationComponent,
  ],
  templateUrl: './admission-listing.html',
  styleUrl: './admission-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdmissionListingComponent {
  private readonly admissionsService = inject(AdmissionsService);
  private readonly toaster = inject(ToastService);

  readonly statusLabels = ADMISSION_STATUS_LABELS;
  readonly statuses = Object.entries(ADMISSION_STATUS_LABELS);
  /** An inquiry becomes admitted by adding the student. */
  readonly followUpStatuses = this.statuses.filter(([status]) => status !== 'admitted');
  readonly sourceLabels = ADMISSION_SOURCE_LABELS;
  readonly statusTones = STATUS_TONES;
  readonly noteMaxLength = ADMISSION_NOTE_MAX_LENGTH;
  readonly today = toDateKey(new Date());

  readonly searchText = signal('');
  readonly status = signal<AdmissionStatus | ''>('');
  readonly due = signal<AdmissionDue | ''>('');
  private readonly filters = computed(() => ({
    search: this.search(),
    status: this.status(),
    due: this.due(),
  }));
  private readonly search = debounced(this.searchText);
  readonly page = linkedSignal({ source: this.filters, computation: () => 1 });
  readonly inquiries = loadable(
    () => this.admissionsService.getAll({ ...this.filters(), page: this.page(), limit: PAGE_SIZE }),
    'Unable to load the inquiries.',
  );
  readonly summary = loadable(
    () => this.admissionsService.getSummary(),
    'Unable to load the numbers.',
  );

  /** A notification opens its inquiry with `?inquiry=`. */
  readonly selectedId = signal<number | null>(
    Number(inject(ActivatedRoute).snapshot.queryParamMap.get('inquiry')) || null,
  );
  readonly selected = loadable<InquiryDetail | null>(() => {
    const id = this.selectedId();
    return id === null ? of(null) : this.admissionsService.get(id);
  }, 'Unable to load this inquiry.');
  readonly isClosed = computed(() => isClosedAdmission(this.selected.data()?.status ?? 'lost'));

  readonly note = signal('');
  readonly nextStatus = signal<AdmissionStatus>('contacted');
  readonly nextFollowUp = signal('');
  readonly saving = createAction();
  readonly isConfirmingDelete = signal(false);
  readonly deleting = createAction();

  constructor() {
    // Each inquiry starts with an empty follow-up.
    effect(() => {
      const inquiry = this.selected.data();
      untracked(() => {
        this.note.set('');
        this.nextFollowUp.set('');
        this.nextStatus.set(!inquiry || inquiry.status === 'new' ? 'contacted' : inquiry.status);
      });
    });
  }

  showDue(due: AdmissionDue): void {
    this.status.set('');
    this.due.update((current) => (current === due ? '' : due));
  }

  addFollowUp(inquiry: InquiryDetail): void {
    const note = this.note().trim();
    if (!note) return;
    const isOver = isClosedAdmission(this.nextStatus());
    this.saving.run(
      this.admissionsService.addFollowUp(inquiry.id, {
        note,
        status: this.nextStatus(),
        ...(this.nextFollowUp() && !isOver ? { nextFollowUp: this.nextFollowUp() } : {}),
      }),
      (saved) => {
        this.selected.set(saved);
        this.reload();
        this.toaster.success('Follow-up saved.');
      },
    );
  }

  remove(inquiry: InquiryDetail): void {
    this.deleting.run(this.admissionsService.remove(inquiry.id), () => {
      this.isConfirmingDelete.set(false);
      this.selectedId.set(null);
      this.reload();
      this.toaster.success('Inquiry deleted.');
    });
  }

  private reload(): void {
    this.inquiries.load();
    this.summary.load();
  }
}
