import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { SchoolsListingComponent } from './school-listing';

const SCHOOLS = [
  { id: 1, school_id: 'irha-high-school', school_name: 'Irha High School', status: 'approved' },
  { id: 2, school_id: 'city-grammar', school_name: 'City Grammar', status: 'pending' },
];

describe('SchoolsListingComponent', () => {
  const service = { getAllSchools: vi.fn(), deleteSchool: vi.fn() };
  const toaster = { success: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    service.getAllSchools.mockReturnValue(of({ data: SCHOOLS }));
    service.deleteSchool.mockReturnValue(of({ data: { id: 1 } }));
    TestBed.configureTestingModule({
      imports: [SchoolsListingComponent],
      providers: [
        provideRouter([]),
        { provide: SuperAdminService, useValue: service },
        { provide: ToastService, useValue: toaster },
      ],
    });
  });

  function renderWithDialog() {
    const fixture = TestBed.createComponent(SchoolsListingComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    // What "Delete" in the action menu of the first row does.
    const actions = component.columnDefs.find(({ colId }) => colId === 'actions')!;
    actions.cellRendererParams.onDelete(component.schools[0]);
    fixture.detectChanges();
    const dialog = () => (fixture.nativeElement as HTMLElement).querySelector('.confirm-dialog');
    const click = (label: string) => {
      Array.from(dialog()!.querySelectorAll('button'))
        .find((button) => button.textContent!.trim() === label)!
        .click();
      fixture.detectChanges();
    };
    return { component, dialog, click };
  }

  it('asks first and deletes nothing when cancelled', () => {
    const { component, dialog, click } = renderWithDialog();
    expect(dialog()!.textContent).toContain('Irha High School');

    click('Cancel');

    expect(dialog()).toBeNull();
    expect(service.deleteSchool).not.toHaveBeenCalled();
    expect(component.schools.length).toBe(2);
  });

  it('deletes the school after the confirmation and updates the list and the totals', () => {
    const { component, dialog, click } = renderWithDialog();

    click('Yes, delete');

    expect(service.deleteSchool).toHaveBeenCalledExactlyOnceWith(1);
    expect(dialog()).toBeNull();
    expect(component.schools.map(({ id }) => id)).toEqual([2]);
    expect(component.statCards.map(({ value }) => value)).toEqual([1, 0, 1]);
    expect(toaster.success).toHaveBeenCalledWith('Irha High School was deleted.');
  });

  it('keeps the school and the dialog when the deletion fails', () => {
    service.deleteSchool.mockReturnValue(throwError(() => new Error('offline')));
    const { component, dialog, click } = renderWithDialog();

    click('Yes, delete');

    expect(dialog()).not.toBeNull();
    expect(component.isDeleting).toBe(false);
    expect(component.schools.length).toBe(2);
  });
});
