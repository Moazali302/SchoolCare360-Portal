import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { formatDate } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ColDef } from 'ag-grid-community';
import { Subscription, finalize } from 'rxjs';
import { StudentAttendanceService } from '@app/core/services/student-attendance.service';
import { SubmittedRegister } from '@app/core/models/student-attendance.model';
import {
  AgGridTableComponent,
  COMPACT_ROW_HEIGHT,
} from '@app/shared/components/ag-grid-table/ag-grid-table';
import {
  RowActionsCellRendererComponent,
  RowActionsParams,
} from '@app/shared/components/data-grid/rowaction';
import { classLabel } from '@app/features/admin/schedules/schedule.utils';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

const PAGE_SIZE = 10;

const formatCell = (value: string | null, format: string): string =>
  value ? formatDate(value, format, 'en-US') : '—';

/** Read-only grid of the registers this teacher has submitted, newest first. */
@Component({
  selector: 'app-submitted-registers',
  standalone: true,
  imports: [AgGridTableComponent],
  templateUrl: './submitted-registers.component.html',
  styleUrl: './submitted-registers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubmittedRegistersComponent {
  private readonly attendanceService = inject(StudentAttendanceService);
  private readonly destroyRef = inject(DestroyRef);

  readonly viewRegister = output<SubmittedRegister>();

  readonly rowHeight = COMPACT_ROW_HEIGHT;
  readonly registers = signal<SubmittedRegister[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  /** Rows are paged and ordered by the API, so column sorting is off. */
  readonly columnDefs: ColDef<SubmittedRegister>[] = [
    {
      sortable: false,
      headerName: 'Date',
      field: 'date',
      valueFormatter: ({ value }) => formatCell(value, 'EEE, d MMM y'),
      minWidth: 150,
    },
    {
      sortable: false,
      headerName: 'Class',
      valueGetter: ({ data }) => (data ? classLabel(data.className, data.section) : ''),
      cellStyle: { fontWeight: '600', color: '#172b57' },
      minWidth: 100,
    },
    {
      sortable: false,
      headerName: 'Period',
      valueGetter: ({ data }) => (data ? `${data.startTime} – ${data.endTime}` : ''),
      minWidth: 130,
    },
    { headerName: 'Subject', field: 'subject', sortable: false, minWidth: 130 },
    { headerName: 'Present', field: 'present', sortable: false, minWidth: 90 },
    { headerName: 'Absent', field: 'absent', sortable: false, minWidth: 90 },
    { headerName: 'Leave', field: 'leave', sortable: false, minWidth: 90 },
    {
      sortable: false,
      headerName: 'Submitted',
      field: 'submittedAt',
      valueFormatter: ({ value }) => formatCell(value, 'd MMM y, h:mm a'),
      minWidth: 170,
    },
    {
      sortable: false,
      headerName: 'Actions',
      width: 96,
      flex: 0,
      resizable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        viewLabel: 'View detail',
        onView: (row: SubmittedRegister) => this.viewRegister.emit(row),
      } as Partial<RowActionsParams<SubmittedRegister>>,
    },
  ];

  private request?: Subscription;

  constructor() {
    this.loadPage(1);
  }

  loadPage(page: number): void {
    this.request?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.request = this.attendanceService
      .getSubmittedRegisters(page, PAGE_SIZE)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.registers.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(data.totalPages);
        },
        error: (error: unknown) =>
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load submitted registers.')),
      });
  }
}
