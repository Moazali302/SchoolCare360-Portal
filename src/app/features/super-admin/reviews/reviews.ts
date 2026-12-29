import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ColDef, ICellRendererParams } from 'ag-grid-community';
import { CustomCellEvent } from '@app/core/models/custom-cell-event.model';
import { WebsiteReview, WebsiteReviewStatus } from '@app/core/models/website-review.model';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { GridIconsComponent } from '@app/shared/components/ag-Grid/grid-icons/grid-icons';
import { AgGridTableComponent } from '@app/shared/components/ag-grid-table/ag-grid-table';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { LeadDetailComponent } from '@app/shared/components/lead-detail/lead-detail';
import { LEAD_STATUS_COLORS } from '@app/shared/components/lead-detail/lead-status';
import { StatCardComponent } from '@app/shared/components/stat-card/stat-card';
import { StatCardData } from '@app/shared/components/stat-card/stat-card-model';
import { StatusBadgeCellRendererComponent } from '@shared/components/data-grid/status-badge-cell-renderer.component';

const RESULT: Record<WebsiteReviewStatus, string> = {
  new: 'is waiting for approval',
  approved: 'is now on the website',
  rejected: 'is not shown on the website',
};

/** Failed requests are reported by the global ErrorInterceptor. */
@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [StatCardComponent, AgGridTableComponent, LeadDetailComponent, ConfirmDialogComponent],
  templateUrl: './reviews.html',
  styleUrl: '../contact-messages/contact-messages.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsComponent implements OnInit {
  private readonly superAdminService = inject(SuperAdminService);
  private readonly toaster = inject(ToastService);

  readonly statuses: readonly WebsiteReviewStatus[] = ['new', 'approved', 'rejected'];
  readonly reviews = signal<WebsiteReview[]>([]);
  readonly selected = signal<WebsiteReview | null>(null);
  readonly reviewToDelete = signal<WebsiteReview | null>(null);
  readonly isDeleting = signal(false);

  readonly statCards = computed<StatCardData[]>(() => [
    this.statCard('Waiting for Approval', 'new', 'info'),
    this.statCard('On the Website', 'approved', 'success'),
    this.statCard('Rejected', 'rejected', 'default'),
  ]);

  readonly columnDefs: ColDef<WebsiteReview>[] = [
    { field: 'full_name', headerName: 'Name', flex: 1, minWidth: 150 },
    { field: 'school_name', headerName: 'School and Role', flex: 1, minWidth: 180 },
    {
      field: 'rating',
      headerName: 'Rating',
      flex: 1,
      minWidth: 100,
      valueFormatter: ({ value }) => `${value} / 5`,
    },
    { field: 'message', headerName: 'Review', flex: 2, minWidth: 240 },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 150,
      cellRenderer: StatusBadgeCellRendererComponent,
      cellRendererParams: { colorMap: LEAD_STATUS_COLORS },
    },
    {
      field: 'created_at',
      headerName: 'Received',
      flex: 1,
      minWidth: 170,
      valueFormatter: ({ value }) => formatDate(value, 'MMM d, y, h:mm a', 'en-US'),
    },
    {
      colId: 'actions',
      headerName: '',
      width: 60,
      sortable: false,
      resizable: false,
      pinned: 'right',
      cellRenderer: GridIconsComponent,
      cellRendererParams: ({ data }: ICellRendererParams<WebsiteReview>) => ({
        onView: ({ rowData }: CustomCellEvent<WebsiteReview>) => this.selected.set(rowData),
        onApprove:
          data?.status === 'approved'
            ? undefined
            : ({ rowData }: CustomCellEvent<WebsiteReview>) =>
                this.updateStatus(rowData, 'approved'),
        onDelete: ({ rowData }: CustomCellEvent<WebsiteReview>) => this.reviewToDelete.set(rowData),
      }),
    },
  ];

  ngOnInit(): void {
    this.superAdminService.getWebsiteReviews().subscribe({
      next: ({ data }) => this.reviews.set(data),
      error: () => undefined,
    });
  }

  updateStatus(review: WebsiteReview, status: WebsiteReviewStatus): void {
    this.superAdminService.updateWebsiteReviewStatus(review.id, status).subscribe({
      next: ({ data }) => {
        this.reviews.update((reviews) =>
          reviews.map((item) => (item.id === data.id ? data : item)),
        );
        this.selected.set(null);
        this.toaster.success(`The review from ${data.full_name} ${RESULT[data.status]}`);
      },
      error: () => undefined,
    });
  }

  deleteReview(review: WebsiteReview): void {
    this.isDeleting.set(true);
    this.superAdminService.deleteWebsiteReview(review.id).subscribe({
      next: () => {
        this.reviews.update((reviews) => reviews.filter((item) => item.id !== review.id));
        this.reviewToDelete.set(null);
        this.isDeleting.set(false);
        this.toaster.success(`The review from ${review.full_name} was deleted`);
      },
      error: () => this.isDeleting.set(false),
    });
  }

  private statCard(
    label: string,
    status: WebsiteReviewStatus,
    variant: StatCardData['variant'],
  ): StatCardData {
    const value = this.reviews().filter((review) => review.status === status).length;
    return { icon: '/svg/star.svg', label, value, variant };
  }
}
