import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ColDef } from 'ag-grid-community';
import { ContactMessage, ContactMessageStatus } from '@app/core/models/contact-message.model';
import { CustomCellEvent } from '@app/core/models/custom-cell-event.model';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { GridIconsComponent } from '@app/shared/components/ag-Grid/grid-icons/grid-icons';
import { AgGridTableComponent } from '@app/shared/components/ag-grid-table/ag-grid-table';
import { LeadDetailComponent } from '@app/shared/components/lead-detail/lead-detail';
import { StatCardComponent } from '@app/shared/components/stat-card/stat-card';
import { StatCardData } from '@app/shared/components/stat-card/stat-card-model';
import {
  StatusBadgeCellRendererComponent,
  StatusBadgeColor,
} from '@shared/components/data-grid/status-badge-cell-renderer.component';

const STATUS_COLORS: Record<string, StatusBadgeColor> = {
  new: { bg: '#e0e7fb', text: '#17306f', dot: '#17306f' },
  replied: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e' },
};

/** Failed requests are reported by the global ErrorInterceptor. */
@Component({
  selector: 'app-contact-messages',
  standalone: true,
  imports: [StatCardComponent, AgGridTableComponent, LeadDetailComponent],
  templateUrl: './contact-messages.html',
  styleUrl: './contact-messages.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactMessagesComponent implements OnInit {
  private readonly superAdminService = inject(SuperAdminService);
  private readonly toaster = inject(ToastService);

  readonly statuses: readonly ContactMessageStatus[] = ['new', 'replied', 'closed'];
  readonly messages = signal<ContactMessage[]>([]);
  readonly selected = signal<ContactMessage | null>(null);

  readonly statCards = computed<StatCardData[]>(() => [
    this.statCard('New Messages', 'new', 'info'),
    this.statCard('Replied', 'replied', 'success'),
    this.statCard('Closed', 'closed', 'default'),
  ]);

  readonly columnDefs: ColDef<ContactMessage>[] = [
    { field: 'full_name', headerName: 'Name', flex: 1, minWidth: 150 },
    { field: 'email', headerName: 'Email', flex: 1, minWidth: 180 },
    {
      field: 'school_name',
      headerName: 'Institute Name',
      flex: 1,
      minWidth: 160,
      valueFormatter: ({ value }) => value || '—',
    },
    { field: 'phone', headerName: 'Phone', flex: 1, minWidth: 140 },
    { field: 'message', headerName: 'Message', flex: 2, minWidth: 220 },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 120,
      cellRenderer: StatusBadgeCellRendererComponent,
      cellRendererParams: { colorMap: STATUS_COLORS },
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
      cellRendererParams: {
        onView: (event: CustomCellEvent<ContactMessage>) => this.selected.set(event.rowData),
      },
    },
  ];

  ngOnInit(): void {
    this.superAdminService.getContactMessages().subscribe({
      next: ({ data }) => this.messages.set(data),
      error: () => undefined,
    });
  }

  updateStatus(message: ContactMessage, status: ContactMessageStatus): void {
    this.superAdminService.updateContactMessageStatus(message.id, status).subscribe({
      next: ({ data }) => {
        this.messages.update((messages) =>
          messages.map((item) => (item.id === data.id ? data : item)),
        );
        this.selected.set(null);
        this.toaster.success(`Message from ${data.full_name} marked as ${status}`);
      },
      error: () => undefined,
    });
  }

  private statCard(
    label: string,
    status: ContactMessageStatus,
    variant: StatCardData['variant'],
  ): StatCardData {
    const value = this.messages().filter((message) => message.status === status).length;
    return { icon: '/svg/mail.svg', label, value, variant };
  }
}
