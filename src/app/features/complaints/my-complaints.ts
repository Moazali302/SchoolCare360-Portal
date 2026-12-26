import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, formatDate } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ColDef } from 'ag-grid-community';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import {
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_STATUS_OPTIONS,
  COMPLAINT_TEXT_MAX_LENGTH,
  Complaint,
  ComplaintPage,
  ComplaintStatus,
  SCHOOL_COMPLAINT_CATEGORY_LABELS,
  SchoolComplaintCategory,
  complaintCategoryLabel,
} from '@app/core/models/Complaint.model';
import { UserProfile } from '@app/core/models/user.model';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { ToastService } from '@app/core/services/toast.service';
import {
  AgGridTableComponent,
  COMPACT_ROW_HEIGHT,
} from '@app/shared/components/ag-grid-table/ag-grid-table';
import {
  RowActionsCellRendererComponent,
  RowActionsParams,
} from '@app/shared/components/data-grid/rowaction';
import {
  StatusBadgeCellRendererComponent,
  StatusBadgeColor,
} from '@app/shared/components/data-grid/status-badge-cell-renderer.component';
import { SidenavComponent } from '@app/shared/components/sidenav.component/sidenav';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

const PAGE_SIZE = 10;

/** Keyed in lower case, as the badge renderer looks them up. */
const STATUS_COLORS: Record<string, StatusBadgeColor> = {
  open: { bg: '#e4eafe', text: '#263c9c', dot: '#263c9c' },
  in_progress: { bg: '#fef1c9', text: '#7a5600', dot: '#7a5600' },
  resolved: { bg: '#dcf4e6', text: '#17693f', dot: '#17693f' },
  closed: { bg: '#eceff4', text: '#4b5568', dot: '#4b5568' },
};

/** A teacher or student complains to the school admin here and follows the status. */
@Component({
  selector: 'app-my-complaints',
  standalone: true,
  imports: [AgGridTableComponent, DatePipe, ReactiveFormsModule, SidenavComponent],
  templateUrl: './my-complaints.html',
  styleUrl: './my-complaints.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyComplaintsComponent {
  private readonly complaintsService = inject(ComplaintsService);
  private readonly authService = inject(AuthService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rowHeight = COMPACT_ROW_HEIGHT;
  readonly textMaxLength = COMPLAINT_TEXT_MAX_LENGTH;
  readonly statusLabels = COMPLAINT_STATUS_LABELS;
  readonly categoryLabel = complaintCategoryLabel;
  readonly categories = Object.entries(SCHOOL_COMPLAINT_CATEGORY_LABELS) as [
    SchoolComplaintCategory,
    string,
  ][];
  readonly filters: { value: ComplaintStatus | undefined; label: string }[] = [
    { value: undefined, label: 'All' },
    ...COMPLAINT_STATUS_OPTIONS,
  ];

  /** Null until the first page has loaded. */
  readonly complaints = signal<ComplaintPage | null>(null);
  readonly status = signal<ComplaintStatus | undefined>(undefined);
  readonly search = signal('');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  /** What the side panel shows. */
  readonly panel = signal<'form' | 'detail' | null>(null);
  readonly selected = signal<Complaint | null>(null);
  readonly requester = signal<UserProfile | null>(null);
  readonly isSaving = signal(false);

  readonly hasFilters = computed(() => !!this.status() || !!this.search());

  readonly form = inject(FormBuilder).nonNullable.group({
    subject: ['', [Validators.required, Validators.pattern(/\S/)]],
    category: ['' as SchoolComplaintCategory | '', Validators.required],
    description: ['', [Validators.required, Validators.pattern(/\S/)]],
  });

  /** Rows are ordered by the API, so column sorting is off. */
  readonly columnDefs: ColDef<Complaint>[] = [
    {
      headerName: 'Complaint no.',
      minWidth: 150,
      flex: 0.7,
      sortable: false,
      valueGetter: ({ data }) => (data ? `#${data.complaintNo}` : ''),
      cellStyle: { fontWeight: '600', color: '#172b57' },
    },
    { headerName: 'Subject', field: 'subject', minWidth: 200, flex: 1.6, sortable: false },
    {
      headerName: 'Category',
      field: 'category',
      minWidth: 140,
      sortable: false,
      valueFormatter: ({ value }) => complaintCategoryLabel(value),
    },
    {
      headerName: 'Submitted',
      field: 'createdAt',
      minWidth: 125,
      sortable: false,
      valueFormatter: ({ value }) => (value ? formatDate(value, 'd MMM y', 'en-US') : ''),
    },
    {
      headerName: 'Status',
      field: 'status',
      minWidth: 130,
      sortable: false,
      valueFormatter: ({ value }) => COMPLAINT_STATUS_LABELS[value as ComplaintStatus] ?? value,
      cellRenderer: StatusBadgeCellRendererComponent,
      cellRendererParams: { colorMap: STATUS_COLORS, showDot: false },
    },
    {
      headerName: 'Admin remarks',
      field: 'remarks',
      minWidth: 180,
      flex: 1.4,
      sortable: false,
      valueFormatter: ({ value }) => value || '—',
    },
    {
      headerName: 'Actions',
      width: 90,
      flex: 0,
      resizable: false,
      sortable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        viewLabel: 'View detail',
        onView: (complaint) => this.openDetail(complaint),
      } as Partial<RowActionsParams<Complaint>>,
    },
  ];

  private readonly searchChanges = new Subject<string>();
  private request?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        this.search.set(search);
        this.loadPage(1);
      });
    this.loadPage(1);
  }

  onSearch(value: string): void {
    this.searchChanges.next(value);
  }

  setStatus(status: ComplaintStatus | undefined): void {
    this.status.set(status);
    this.loadPage(1);
  }

  loadPage(page: number): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.request = this.complaintsService
      .getMyComplaints({ status: this.status(), search: this.search(), page, limit: PAGE_SIZE })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.complaints.set(data),
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load your complaints.')),
      });
  }

  openForm(): void {
    this.panel.set('form');
    if (this.requester()) return;
    this.authService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      // Shown for reference only: the backend takes the sender from the login.
      .subscribe({ next: ({ data }) => this.requester.set(data), error: () => undefined });
  }

  openDetail(complaint: Complaint): void {
    this.selected.set(complaint);
    this.panel.set('detail');
  }

  /** A half-written complaint is kept until it is sent. */
  closePanel(): void {
    this.panel.set(null);
  }

  submit(): void {
    this.form.markAllAsTouched();
    const { category, ...text } = this.form.getRawValue();
    if (this.form.invalid || !category || this.isSaving()) return;
    this.isSaving.set(true);

    this.complaintsService
      .createMyComplaint({ ...text, category })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.toaster.success(`Complaint #${data.complaintNo} sent to your school admin.`);
          this.form.reset();
          this.closePanel();
          this.status.set(undefined);
          this.loadPage(1);
        },
        // The error interceptor already shows the message.
        error: () => undefined,
      });
  }

  isInvalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }
}
