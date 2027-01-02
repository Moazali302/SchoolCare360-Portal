import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { StaffDay, StaffDayRow } from '@app/core/models/staff-attendance.model';
import { StaffAttendanceService } from '@app/core/services/staff-attendance.service';
import { ToastService } from '@app/core/services/toast.service';
import { StaffDayComponent } from './staff-day';

const DATE = '2027-01-04';
const person = (change: Partial<StaffDayRow> = {}): StaffDayRow => ({
  staffId: 7,
  name: 'Guard',
  designation: 'Security Guard',
  status: 'present',
  leaveType: null,
  leaveUsed: { casual: 1, sick: 0, other: 0 },
  ...change,
});

function render(row: StaffDayRow, change: Partial<StaffDay> = {}) {
  const day: StaffDay = {
    date: DATE,
    isSchoolDay: true,
    isApproved: false,
    paidLeave: { casual: 2, sick: 5, other: 0 },
    staff: [row],
    ...change,
  };
  const service = { getDay: vi.fn(() => of(day)), mark: vi.fn(() => of(day)) };
  TestBed.configureTestingModule({
    imports: [StaffDayComponent],
    providers: [
      provideRouter([]),
      { provide: StaffAttendanceService, useValue: service },
      { provide: ToastService, useValue: { success: vi.fn() } },
    ],
  });
  const fixture = TestBed.createComponent(StaffDayComponent);
  fixture.componentRef.setInput('date', DATE);
  fixture.detectChanges();
  fixture.detectChanges();
  const buttons = () => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.marks button'),
  ];
  return { component: fixture.componentInstance, service, buttons };
}

describe('StaffDayComponent', () => {
  it('saves a day at once, but not the one that is set already', () => {
    const { service, buttons } = render(person());
    buttons()[0].click();
    expect(service.mark).not.toHaveBeenCalled();
    buttons()[1].click();
    expect(service.mark).toHaveBeenCalledWith({
      staffId: 7,
      fromDate: DATE,
      toDate: DATE,
      status: 'absent',
    });
  });

  it('asks for the kind and days of a leave', () => {
    const { component, service } = render(person());
    component.mark(person(), 'leave');
    expect(service.mark).not.toHaveBeenCalled();
    expect(component.paidLeft()).toBe(1);
    component.toDate.set('2027-01-03');
    component.saveLeave(person());
    expect(service.mark).not.toHaveBeenCalled();
    component.toDate.set('2027-01-06');
    component.saveLeave(person());
    expect(service.mark).toHaveBeenCalledWith({
      staffId: 7,
      fromDate: DATE,
      toDate: '2027-01-06',
      status: 'leave',
      leaveType: 'casual',
    });
  });

  it('cannot be changed once the payroll is approved', () => {
    const { buttons } = render(person(), { isApproved: true });
    expect(buttons().every(({ disabled }) => disabled)).toBe(true);
  });

  it('has nothing to mark on a day off', () => {
    const { buttons } = render(person(), { isSchoolDay: false });
    expect(buttons()).toHaveLength(0);
  });
});
