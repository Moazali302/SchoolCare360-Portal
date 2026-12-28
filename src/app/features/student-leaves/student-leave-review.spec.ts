import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { StudentLeave } from '@app/core/models/student-leave.model';
import { StudentLeavesService } from '@app/core/services/student-leaves.service';
import { ToastService } from '@app/core/services/toast.service';
import { StudentLeaveReviewComponent } from './student-leave-review';

const LEAVE: StudentLeave = {
  id: 7,
  studentName: 'Ali Raza',
  rollNo: '0812',
  className: '8-A',
  fromDate: '2026-10-20',
  toDate: '2026-10-21',
  days: 2,
  reason: 'Fever',
  status: 'pending',
  remark: null,
  createdAt: '2026-10-14T08:00:00.000Z',
  decidedAt: null,
};

describe('StudentLeaveReviewComponent', () => {
  const leaves = { getAll: vi.fn(), approve: vi.fn(), reject: vi.fn() };
  const toaster = { success: vi.fn(), error: vi.fn() };
  let fixture: ComponentFixture<StudentLeaveReviewComponent>;
  let component: StudentLeaveReviewComponent;

  beforeEach(async () => {
    vi.resetAllMocks();
    leaves.getAll.mockReturnValue(
      of({ items: [LEAVE], total: 11, page: 1, limit: 10, totalPages: 2 }),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: StudentLeavesService, useValue: leaves },
        { provide: ToastService, useValue: toaster },
      ],
    });
    fixture = TestBed.createComponent(StudentLeaveReviewComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('starts with the requests that wait for a decision', () => {
    expect(leaves.getAll).toHaveBeenCalledTimes(1);
    expect(leaves.getAll.mock.calls[0][0]).toMatchObject({ page: 1, status: 'pending' });
    expect(fixture.nativeElement.textContent).toContain('Class 8-A, roll number 0812');
  });

  it('shows every status from the first page', async () => {
    component.page.set(2);
    component.setFilter('all');
    await fixture.whenStable();
    expect(leaves.getAll.mock.lastCall?.[0]).toMatchObject({ page: 1, status: undefined });
  });

  it('needs a reply to reject', () => {
    component.decide(LEAVE, 'reject', '  ');
    expect(toaster.error).toHaveBeenCalled();
    expect(leaves.reject).not.toHaveBeenCalled();
  });

  it('approves and loads the list again', async () => {
    leaves.approve.mockReturnValue(of({ ...LEAVE, status: 'approved' }));
    component.decide(LEAVE, 'approve', ' Get well ');
    await fixture.whenStable();
    expect(leaves.approve).toHaveBeenCalledWith(7, 'Get well');
    expect(leaves.getAll).toHaveBeenCalledTimes(2);
  });

  it('goes back a page after the last request of a page', async () => {
    component.page.set(2);
    await fixture.whenStable();
    leaves.approve.mockReturnValue(of({ ...LEAVE, status: 'approved' }));
    component.decide(LEAVE, 'approve', '');
    await fixture.whenStable();
    expect(component.page()).toBe(1);
  });

  it('loads the list again when someone else was faster', async () => {
    leaves.approve.mockReturnValue(throwError(() => new Error()));
    component.decide(LEAVE, 'approve', '');
    await fixture.whenStable();
    expect(component.savingId()).toBeNull();
    expect(leaves.getAll).toHaveBeenCalledTimes(2);
  });
});
