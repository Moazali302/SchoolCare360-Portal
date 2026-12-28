import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ColDef } from 'ag-grid-community';
import { StatCardComponent } from '@app/shared/components/stat-card/stat-card';
import { StatCardData } from '@app/shared/components/stat-card/stat-card-model';
import { ButtonComponent } from '@shared/components/button/button.component';
import { DataGridComponent } from '@app/shared/components/ag-Grid/data-grid.component';
import { StatusBadgeCellRendererComponent, StatusBadgeParams } from '@shared/components/data-grid/status-badge-cell-renderer.component';
import { RowActionsCellRendererComponent, RowActionsParams } from '@app/shared/components/data-grid/rowaction';
import { School, SchoolStatus } from '../../../core/models/school.model';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog';
import { SuperAdminService, SchoolListItem } from '../../../core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { PlanBadgeCellRendererComponent } from '@app/shared/components/data-grid/plan-badge-cell-renderer.component';
import { AvatarNameCellRendererComponent } from '@app/shared/components/data-grid/avatar-name-cell-renderer.component';
import { schoolRouteSlug } from '@app/core/utils/school-route.util';
@Component({
  selector: 'app-school-listing',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    StatCardComponent,
    ButtonComponent,
    DataGridComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: './school-listing.html',
  styleUrl: './school-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolsListingComponent implements OnInit {
  @ViewChild('dataGrid') private dataGrid?: DataGridComponent<School>;

  statCards: StatCardData[] = [
    { icon: '/svg/school.svg', label: 'Total Schools', value: 0, variant: 'purple' },
    { icon: '/svg/school.svg', label: 'Active Schools', value: 0, variant: 'success' },
    { icon: '/svg/complaint.svg', label: 'Pending Requests', value: 0, variant: 'warning' },
  ];

  schools: School[] = [];
  isLoading = false;
  /** The school whose deletion has to be confirmed. */
  schoolToDelete: School | null = null;
  isDeleting = false;

columnDefs: ColDef<School>[] = [
  {
    field: 'school_name',
    headerName: 'School Name',
    flex: 2,
    minWidth: 240,
    cellRenderer: AvatarNameCellRendererComponent,
  },
  { field: 'school_id', headerName: 'School ID', flex: 1.5, minWidth: 160 },
  { field: 'city', headerName: 'City', flex: 1, minWidth: 110 },
  {
    field: 'plan',
    headerName: 'Plan',
    flex: 1,
    minWidth: 120,
    cellRenderer: PlanBadgeCellRendererComponent,
  },
  {
    field: 'status',
    headerName: 'Status',
    flex: 1,
    minWidth: 120,
    sortable: false,
    cellRenderer: StatusBadgeCellRendererComponent,
    cellRendererParams: {
      colorMap: {
        pending: { bg: '#fff7ed', text: '#c2410c', dot: '#f97316' },
        approved: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e' },
        rejected: { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444' },
        inactive: { bg: '#f3f4f6', text: '#4b5563', dot: '#9ca3af' },
        closed: { bg: '#e0e7ff', text: '#4338ca', dot: '#6366f1' },
      },
    } as Partial<StatusBadgeParams>,
  },
  { field: 'owner_name', headerName: 'Owner', flex: 1, minWidth: 150 },
  
    {
      colId: 'actions',
      headerName: '',
      width: 60,
      sortable: false,
      resizable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        viewLabel: 'View Details',
        onView: (row: School) => this.openSchoolDetails(row),
        onEdit: (row: School) => {
          const slug = schoolRouteSlug(row, this.schools);
          void this.router.navigate(['/super-admin/schools', slug, 'edit'], {
            state: { schoolId: row.id, schoolSlug: slug },
          });
        },
        onDelete: (row: School) => {
          this.schoolToDelete = row;
          this.cdr.markForCheck();
        },
      } as Partial<RowActionsParams<School>>,
    },
  ];

  searchTerm = '';
  statusFilter: SchoolStatus | 'all' = 'all';
  readonly statusOptions: SchoolStatus[] = [
    'pending',
    'approved',
    'rejected',
    'inactive',
    'closed',
  ];

  constructor(
    private readonly superAdminService: SuperAdminService,
    private readonly toaster: ToastService,
    private readonly cdr: ChangeDetectorRef,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadSchools();
  }

  loadSchools(): void {
    this.isLoading = true;

    this.superAdminService.getAllSchools().subscribe({
      next: (res) => {
        this.isLoading = false;
        this.schools = res.data.map((s: SchoolListItem) => this.toSchoolRow(s));
        this.refreshStatCards();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.toaster.error(err);
        this.cdr.markForCheck();
      },
    });
  }

  get filteredSchools(): School[] {
    if (this.statusFilter === 'all') return this.schools;
    return this.schools.filter((school) => school.status === this.statusFilter);
  }

  cancelDelete(): void {
    this.schoolToDelete = null;
  }

  deleteSchool(school: School): void {
    if (this.isDeleting) return;
    this.isDeleting = true;
    this.superAdminService
      .deleteSchool(school.id)
      .pipe(
        finalize(() => {
          this.isDeleting = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.schoolToDelete = null;
          this.schools = this.schools.filter(({ id }) => id !== school.id);
          this.refreshStatCards();
          this.toaster.success(`${school.school_name} was deleted.`);
        },
        // The error interceptor shows the message; the dialog stays open for another try.
        error: () => undefined,
      });
  }

  openAddSchool(): void {
    void this.router.navigate(['/super-admin/schools/add']);
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
  }

  onStatusFilterChange(value: SchoolStatus | 'all'): void {
    this.statusFilter = value;
  }

  openSchoolDetails(row: School): void {
    const slug = schoolRouteSlug(row, this.schools);
    void this.router.navigate(['/super-admin/schools', slug], {
      state: { schoolId: row.id, schoolSlug: slug },
    });
  }

  onExport(): void {
    try {
      this.dataGrid?.exportCsv('schools.csv');
      this.toaster.success(`${this.filteredSchools.length} school record${this.filteredSchools.length === 1 ? '' : 's'} exported.`);
    } catch {
      this.toaster.error('Unable to export schools. Please try again.');
    }
  }

 private toSchoolRow(item: SchoolListItem): School {
  return {
    id: item.id,
    school_id: item.school_id,
    school_name: item.school_name,
    city: item.city ?? '',
    plan: item.plan ?? null,
    owner_name: item.owner_name ?? '',
    email: item.owner_email ?? '',
    phone: item.owner_phone ?? '',
    status: item.status,
    created_at: item.created_at,
  };
}

 private refreshStatCards(): void {
  const total = this.schools.length;
  const active = this.schools.filter((s) => s.status === 'approved').length;
  const pending = this.schools.filter((s) => s.status === 'pending').length;

  this.statCards = this.statCards.map((card) => {
    if (card.label === 'Total Schools') return { ...card, value: total };
    if (card.label === 'Active Schools') return { ...card, value: active };
    if (card.label === 'Pending Requests') return { ...card, value: pending };
    return card;
  });
}

}