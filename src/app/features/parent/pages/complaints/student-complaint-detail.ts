import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import {
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_TEXT_MAX_LENGTH,
  ComplaintThread,
} from '@app/core/models/Complaint.model';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { BadgeComponent } from '@app/shared/components/badge/badge';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LoadStateComponent } from '@app/shared/components/load-state/load-state';
import {
  ChatMessage,
  MessageListComponent,
} from '@app/shared/components/message-list/message-list';
import { loadable } from '@app/shared/utlis/loadable.util';
import { COMPLAINT_STATUS_TONES } from '@app/shared/utlis/status-tone.util';
import { complaintProgress } from './complaint-progress.util';

/** One complaint: the messages with the school and how far it is. */
@Component({
  selector: 'app-student-complaint-detail',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    BadgeComponent,
    ConfirmDialogComponent,
    LoadStateComponent,
    MessageListComponent,
  ],
  templateUrl: './student-complaint-detail.html',
  styleUrl: './student-complaint-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentComplaintDetailComponent {
  private readonly complaints = inject(ComplaintsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  private readonly id = computed(() => this.params().get('complaintId') ?? '');

  readonly complaint = loadable(
    () => this.complaints.getMyComplaint(this.id()),
    'Unable to load this complaint.',
  );
  /** The complaint itself opens the conversation. */
  readonly messages = computed<ChatMessage[]>(() => {
    const complaint = this.complaint.data();
    if (!complaint) return [];
    const { description, createdAt, messages } = complaint;
    return [
      { message: description, author: 'You', createdAt, isOwn: true },
      ...messages.map((item) => ({
        message: item.message,
        author: item.isFromSender ? 'You' : (item.authorName ?? 'School office'),
        createdAt: item.createdAt,
        isOwn: item.isFromSender,
      })),
    ];
  });
  readonly steps = computed(() => {
    const complaint = this.complaint.data();
    return complaint ? complaintProgress(complaint) : [];
  });
  readonly isOpen = computed(() => {
    const status = this.complaint.data()?.status;
    return status === 'OPEN' || status === 'IN_PROGRESS';
  });

  readonly reply = new FormControl('', { nonNullable: true });
  readonly isSaving = signal(false);
  readonly isWithdrawing = signal(false);

  protected readonly textMaxLength = COMPLAINT_TEXT_MAX_LENGTH;
  protected readonly statusLabels = COMPLAINT_STATUS_LABELS;
  protected readonly statusTones = COMPLAINT_STATUS_TONES;

  sendReply(): void {
    const message = this.reply.value.trim();
    if (message) this.save(this.complaints.reply(this.id(), message), () => this.reply.reset());
  }

  withdraw(): void {
    this.save(this.complaints.withdraw(this.id()));
  }

  private save(request: Observable<ComplaintThread>, onSaved?: () => void): void {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSaving.set(false);
          this.isWithdrawing.set(false);
        }),
      )
      .subscribe({
        next: (complaint) => {
          this.complaint.set(complaint);
          onSaved?.();
        },
        // The error interceptor shows the message; the school may have closed it meanwhile.
        error: () => this.complaint.load(),
      });
  }
}
