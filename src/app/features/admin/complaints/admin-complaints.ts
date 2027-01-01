import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Complaint,
  ComplaintAttachment,
  ComplaintPage,
  ComplaintRequester,
  ComplaintStatus,
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_STATUS_OPTIONS,
  COMPLAINT_TEXT_MAX_LENGTH,
  complaintCategoryLabel,
} from '@app/core/models/Complaint.model';
import { CurrentPlanService } from '@app/core/services/current-plan.service';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { ToastService } from '@app/core/services/toast.service';
import { ChatMessage, MessageListComponent } from '@app/shared/components/message-list/message-list';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { downloadBlob } from '@app/shared/utlis/file-download.util';

type ComplaintTab = 'received' | 'mine' | 'assigned';

const COMPLAINT_TABS: { id: ComplaintTab; label: string }[] = [
  { id: 'received', label: 'Received' },
  { id: 'mine', label: 'My Complaints' },
  { id: 'assigned', label: 'Assigned to Super Admin' },
];

@Component({
  selector: 'app-admin-complaints',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink, MessageListComponent],
  templateUrl: './admin-complaints.html',
  styleUrl: './admin-complaints.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminComplaintsComponent {
  private readonly complaintsService = inject(ComplaintsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSize = 10;
  private readonly hasReceived = inject(CurrentPlanService).isOpen('complaints');
  readonly tabs = COMPLAINT_TABS.filter(({ id }) => this.hasReceived || id !== 'received');
  readonly statusOptions = COMPLAINT_STATUS_OPTIONS;
  readonly complaints = signal<Complaint[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  /** A notification about the own complaints links here with `?tab=mine`. */
  readonly activeTab = signal<ComplaintTab>(
    this.hasReceived && inject(ActivatedRoute).snapshot.queryParamMap.get('tab') !== 'mine'
      ? 'received'
      : 'mine',
  );
  readonly requesterFilter = signal<ComplaintRequester | ''>('');
  readonly statusFilter = signal<ComplaintStatus | ''>('');
  readonly selectedComplaint = signal<Complaint | null>(null);
  readonly isSaving = signal(false);
  readonly remarksMaxLength = COMPLAINT_TEXT_MAX_LENGTH;
  readonly categoryLabel = complaintCategoryLabel;
  /** The complaint and its replies; only for received ones. */
  readonly messages = signal<ChatMessage[]>([]);
  /** The admin's work on a received complaint. */
  readonly form = inject(FormBuilder).nonNullable.group({
    status: ['OPEN' as ComplaintStatus],
    remarks: [''],
  });
  readonly downloadingAttachment = signal<string | null>(null);
  private readonly searchChanges = new Subject<string>();
  private search = '';
  private listRequest?: Subscription;
  private messagesRequest?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        this.search = search;
        this.loadComplaints(1);
      });
    this.loadComplaints();
  }

  loadComplaints(page = this.page()): void {
    this.listRequest?.unsubscribe();
    if (this.activeTab() === 'assigned') return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.complaintsService
      .getSchoolComplaints({
        box: this.activeTab() === 'received' ? 'received' : 'raised',
        requester: this.requesterFilter(),
        status: this.statusFilter(),
        search: this.search,
        page,
        limit: this.pageSize,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }: { data: ComplaintPage }) => {
          this.complaints.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(Math.max(1, data.totalPages));
        },
        error: (error: unknown) => this.errorMessage.set(getHttpErrorMessage(error)),
      });
  }

  onSearch(event: Event): void {
    this.searchChanges.next((event.target as HTMLInputElement).value);
  }

  selectTab(tab: ComplaintTab): void {
    this.activeTab.set(tab);
    this.requesterFilter.set('');
    this.complaints.set([]);
    this.total.set(0);
    this.loadComplaints(1);
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as ComplaintStatus | '');
    this.loadComplaints(1);
  }

  onRequesterChange(event: Event): void {
    this.requesterFilter.set((event.target as HTMLSelectElement).value as ComplaintRequester | '');
    this.loadComplaints(1);
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.page() && !this.isLoading()) {
      this.loadComplaints(page);
    }
  }

  openDetails(complaint: Complaint): void {
    this.selectedComplaint.set(complaint);
    this.form.reset({ status: complaint.status, remarks: '' });
    if (this.activeTab() === 'received') this.loadMessages(complaint);
  }

  private loadMessages({ id, description, createdAt, raisedBy }: Complaint): void {
    const sender = raisedBy?.name ?? 'Requester';
    const first = { message: description, author: sender, createdAt, isOwn: false };
    this.messages.set([first]);
    this.messagesRequest?.unsubscribe();
    this.messagesRequest = this.complaintsService
      .getMessages(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (messages) =>
          this.messages.set([
            first,
            ...messages.map((item) => ({
              message: item.message,
              author: item.isFromSender ? sender : (item.authorName ?? 'School office'),
              createdAt: item.createdAt,
              isOwn: !item.isFromSender,
            })),
          ]),
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  /** The teacher or student sees the status and the reply in their portal. */
  save(complaint: Complaint): void {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const { status, remarks } = this.form.getRawValue();
    this.complaintsService
      .updateReceivedComplaint(complaint.id, {
        status,
        // Without a new reply the last one stays.
        remarks: remarks.trim() || undefined,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.toaster.success(`Complaint #${data.complaintNo} updated.`);
          this.closeDetails();
          this.loadComplaints();
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  closeDetails(): void {
    this.messagesRequest?.unsubscribe();
    this.selectedComplaint.set(null);
  }

  statusLabel(status: Complaint['status']): string {
    return COMPLAINT_STATUS_LABELS[status] ?? status;
  }

  requesterRole(complaint: Complaint): string {
    const role = complaint.raisedBy?.role?.toLowerCase();
    if (role === 'student' || role === 'teacher') {
      return role.charAt(0).toUpperCase() + role.slice(1);
    }
    return role === 'admin' ? 'Admin' : '—';
  }

  downloadAttachment(attachment: ComplaintAttachment): void {
    const key = attachment.id ?? attachment.downloadUrl;
    if (this.downloadingAttachment()) {
      return;
    }
    this.downloadingAttachment.set(key);
    this.complaintsService
      .downloadAttachment(attachment)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.downloadingAttachment.set(null)),
      )
      .subscribe({
        next: (blob) => downloadBlob(blob, attachment.fileName),
        error: (error: unknown) => this.toaster.error(getHttpErrorMessage(error)),
      });
  }

  attachmentKey(attachment: ComplaintAttachment): string {
    return attachment.id ?? attachment.downloadUrl;
  }
}
