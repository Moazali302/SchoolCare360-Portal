import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdminTeachersService } from '@app/core/services/admin-teachers.service';
import { ToastService } from '@app/core/services/toast.service';
import { TeacherListItem, TeacherPage } from '@app/core/models/teacher.model';
import { AgGridTableComponent } from '@app/shared/components/ag-grid-table/ag-grid-table';
import { TeacherListingComponent } from './teacher-listing';

const TEACHER: TeacherListItem = {
  id: 25,
  school_id: 'school-a',
  school_name: 'Punjab High School',
  teacher_name: 'Ayesha Khan',
  qualification: 'M.Sc Mathematics',
  subject: 'Mathematics',
  specialty: 'Mathematics',
  email: 'ayesha@example.com',
  phone: '0312-5550101',
  status: 'on_leave',
  account_status: 'inactive',
  rank: 'senior_teacher',
  created_at: '2026-10-25T10:00:00.000Z',
  updated_at: '2026-10-25T10:00:00.000Z',
};

const PAGE: TeacherPage = {
  summary: { totalTeachers: 38, activeTeachers: 36, inactiveTeachers: 2 },
  items: [TEACHER],
  total: 15,
  page: 1,
  limit: 5,
  totalPages: 3,
};

describe('TeacherListingComponent', () => {
  let fixture: ComponentFixture<TeacherListingComponent>;
  let component: TeacherListingComponent;
  let teachersService: {
    getAllTeachers: ReturnType<typeof vi.fn>;
    getAllMatchingTeachers: ReturnType<typeof vi.fn>;
    updateTeacher: ReturnType<typeof vi.fn>;
  };
  let toastService: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    teachersService = {
      getAllTeachers: vi.fn(() => of({ data: PAGE })),
      getAllMatchingTeachers: vi.fn(() => of([TEACHER])),
      updateTeacher: vi.fn(() => of({ data: TEACHER })),
    };
    toastService = { error: vi.fn(), success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [TeacherListingComponent],
      providers: [
        { provide: AdminTeachersService, useValue: teachersService },
        { provide: ToastService, useValue: toastService },
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TeacherListingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('uses the API summary and renders account status rather than employment status', () => {
    expect(component.statCards.map((card) => card.value)).toEqual([38, 36, 2]);
    expect(component.teachers[0].teacher_name).toBe('Ayesha Khan');
    expect(component.teachers[0].subject).toBe('Mathematics');
    expect(component.schoolName).toBe('Punjab High School');
    expect(component.accountStatusLabel(TEACHER.account_status)).toBe('Inactive');
  });

  it('uses the shared AG Grid with API columns, account-status badge and existing row actions', () => {
    expect(fixture.nativeElement.querySelector('app-ag-grid-table')).not.toBeNull();
    expect(component.columnDefs.map((column) => column.field).filter(Boolean)).toEqual([
      'teacher_name',
      'qualification',
      'subject',
      'phone',
      'account_status',
    ]);
    const statusColumn = component.columnDefs.find((column) => column.field === 'account_status');
    expect(statusColumn?.cellRenderer).toBeTruthy();
    expect(component.accountStatusLabel('inactive')).toBe('Inactive');
    expect(component.columnDefs.some((column) => column.colId === 'actions')).toBe(true);
  });

  it('resets to page one and sends the selected account status to the API', () => {
    component.page = 3;
    component.onStatusFilterChange('inactive');

    expect(teachersService.getAllTeachers).toHaveBeenLastCalledWith({
      page: 1,
      limit: 5,
      search: undefined,
      subject: undefined,
      status: 'inactive',
    });
  });

  it('uses server pagination metadata for the displayed result range', () => {
    expect(component.firstResult).toBe(1);
    expect(component.lastResult).toBe(5);
    expect(component.visiblePages).toEqual([1, 2, 3]);
  });

  const run = (teacher: TeacherListItem, label: string) => {
    component.rowActions(teacher).find((action) => action.label === label)!.run();
    fixture.detectChanges();
  };
  const dialog = () => fixture.nativeElement.querySelector('[role=alertdialog]');

  it('deactivates only after confirmation and reloads the list', () => {
    const active: TeacherListItem = { ...TEACHER, account_status: 'active' };
    run(active, 'Deactivate');
    expect(dialog().textContent).toContain('Ayesha Khan');
    expect(teachersService.updateTeacher).not.toHaveBeenCalled();

    dialog().querySelector('.confirm-dialog__confirm').click();
    fixture.detectChanges();
    expect(teachersService.updateTeacher).toHaveBeenCalledWith(25, { is_active: false });
    expect(teachersService.getAllTeachers).toHaveBeenCalledTimes(2);
    expect(dialog()).toBeNull();
  });

  it('activates an inactive teacher and reports a failure', () => {
    teachersService.updateTeacher.mockReturnValue(throwError(() => new Error('offline')));
    run(TEACHER, 'Activate');
    expect(teachersService.updateTeacher).toHaveBeenCalledWith(25, { is_active: true });
    expect(toastService.error).toHaveBeenCalled();
    expect(component.isChangingStatus).toBe(false);
  });

  it('opens the edit form at the subject for "Assign subjects"', () => {
    run(TEACHER, 'Assign subjects');
    expect(fixture.nativeElement.querySelector('app-add-teacher h1').textContent).toContain('Edit Teacher');
    expect(document.activeElement?.id).toBe('teacher-specialty');
  });

  it('opens the page of the teacher for "View profile"', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    run(TEACHER, 'View profile');
    expect(navigate).toHaveBeenCalledWith(['/admin/teachers', 25]);
  });

  it('opens the page of the teacher from a click on the row, not on its menu', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const grid = fixture.debugElement.query(By.directive(AgGridTableComponent))
      .componentInstance as AgGridTableComponent;
    const click = (html: string) => {
      const target = document.createElement('div');
      target.innerHTML = html;
      grid.onRowClicked({ data: TEACHER, event: { target: target.firstElementChild } } as never);
    };
    click('<button type="button"></button>');
    expect(navigate).not.toHaveBeenCalled();
    click('<span></span>');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/admin/teachers', 25]);
  });

  it('goes back when the last page became empty', () => {
    teachersService.getAllTeachers.mockReturnValueOnce(of({ data: { ...PAGE, items: [], page: 4 } }));
    component.page = 4;
    component.loadTeachers();
    expect(component.page).toBe(1);
    expect(teachersService.getAllTeachers.mock.calls.at(-1)![0]).toMatchObject({ page: 3 });
  });
});
