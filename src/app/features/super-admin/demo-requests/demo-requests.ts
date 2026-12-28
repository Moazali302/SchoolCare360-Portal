import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import { ColDef } from 'ag-grid-community';
import { StatCardComponent } from '@app/shared/components/stat-card/stat-card';
import { StatCardData } from '@app/shared/components/stat-card/stat-card-model';
import { AgGridTableComponent } from '@app/shared/components/ag-grid-table/ag-grid-table';
import { LeadDetailComponent } from '@app/shared/components/lead-detail/lead-detail';
import { LEAD_STATUS_COLORS } from '@app/shared/components/lead-detail/lead-status';
import { GridIconsComponent } from '@app/shared/components/ag-Grid/grid-icons/grid-icons';
import { StatusBadgeCellRendererComponent } from '@shared/components/data-grid/status-badge-cell-renderer.component';
import { ICustomCellRenderer } from '@app/core/models/custom-cell-renderer.model';
import { CustomCellEvent } from '@app/core/models/custom-cell-event.model';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { DemoRequest, DemoRequestStatus } from '@app/core/models/demo-request.model';


@Component({
  selector: 'app-demo-requests',
  standalone: true,
  imports: [CommonModule, StatCardComponent, AgGridTableComponent, LeadDetailComponent],
  templateUrl: './demo-requests.html',
  styleUrl: './demo-requests.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoRequestsComponent implements OnInit {
  statCards: StatCardData[] = [
    { icon: '/svg/user-plus.svg', label: 'New Requests', value: 0, variant: 'info' },
    { icon: '/svg/user-plus.svg', label: 'Contacted', value: 0, variant: 'warning' },
    { icon: '/svg/user-plus.svg', label: 'Converted', value: 0, variant: 'success' },
  ];

  readonly statuses: readonly DemoRequestStatus[] = ['new', 'contacted', 'converted', 'rejected'];
  requests: DemoRequest[] = [];
  selected: DemoRequest | null = null;
  isLoading = false;

  columnDefs: ColDef<DemoRequest>[] = [
    { field: 'full_name', headerName: 'Name', flex: 1, minWidth: 160 },
    { field: 'email', headerName: 'Email', flex: 1, minWidth: 180 },
    { field: 'school_name', headerName: 'Institute Name', flex: 1, minWidth: 180 },
    { field: 'phone', headerName: 'Phone', flex: 1, minWidth: 140 },
    {
      field: 'message',
      headerName: 'Message',
      flex: 2,
      minWidth: 220,
      valueFormatter: ({ value }) => value || '—',
    },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 130,
      sortable: false,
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
      // Note: GridIconsComponent's action props keep the reference's exact
      // names (this is a faithful port) — `rejectTimeOff` is reused here to
      // mean "reject this demo request", not literal time-off. Kept as-is
      // rather than renamed, per "same to same" reuse of the component.
      cellRendererParams: (params: { data: DemoRequest }): Partial<ICustomCellRenderer<DemoRequest>> => ({
        onView: (e: CustomCellEvent<DemoRequest>) => this.onView(e.rowData),
        ...(params.data.status !== 'converted' && {
          onApprove: (e: CustomCellEvent<DemoRequest>) => this.onMarkConverted(e.rowData),
        }),
        ...(params.data.status === 'new' && {
          onEdit: (e: CustomCellEvent<DemoRequest>) => this.onMarkContacted(e.rowData),
        }),
        ...(params.data.status !== 'rejected' &&
          params.data.status !== 'converted' && {
            rejectTimeOff: (e: CustomCellEvent<DemoRequest>) => this.onReject(e.rowData),
          }),
      }),
    },
  ];

  constructor(
    private readonly superAdminService: SuperAdminService,
    private readonly toaster: ToastService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading = true;
    this.superAdminService.getDemoRequests().subscribe({
      next: (requests) => {
        this.isLoading = false;
        this.requests = requests;
        this.refreshStatCards();
        this.cdr.markForCheck();
      },
      // The global ErrorInterceptor shows the message.
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  onView(row: DemoRequest): void {
    this.selected = row;
    this.cdr.markForCheck();
  }

  onMarkContacted(row: DemoRequest): void {
    this.updateStatus(row, 'contacted');
  }

  onMarkConverted(row: DemoRequest): void {
    this.updateStatus(row, 'converted');
  }

  onReject(row: DemoRequest): void {
    this.updateStatus(row, 'rejected');
  }

  updateStatus(row: DemoRequest, status: DemoRequest['status']): void {
    this.superAdminService.updateDemoRequestStatus(row.id,status).subscribe({
      next: () => {
        this.selected = null;
        this.toaster.success(`${row.school_name} marked as ${status}`);
        this.loadRequests();
      },
      error: () => undefined,
    });
  }

  /** New objects, because the cards only re-render when their input changes. */
  private refreshStatCards(): void {
    const statuses: DemoRequestStatus[] = ['new', 'contacted', 'converted'];
    this.statCards = this.statCards.map((card, index) => ({
      ...card,
      value: this.requests.filter((request) => request.status === statuses[index]).length,
    }));
  }
}
