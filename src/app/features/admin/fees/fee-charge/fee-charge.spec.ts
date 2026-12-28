import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { FeeChargeComponent } from './fee-charge';

describe('FeeChargeComponent', () => {
  let fixture: ComponentFixture<FeeChargeComponent>;
  let component: FeeChargeComponent;
  const feesService = { previewVouchers: vi.fn(), createCharge: vi.fn(), deleteCharge: vi.fn() };
  const studentsService = { getClassOptions: vi.fn(), getAllMatchingStudents: vi.fn() };

  const fill = () => {
    component.title.set(' Sports day ');
    component.amount.set(250);
    component.reason.set(' Kit and food ');
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    feesService.previewVouchers.mockReturnValue(of({ data: { total: 40 } }));
    feesService.createCharge.mockReturnValue(of({ data: { id: 8, students: 1 } }));
    feesService.deleteCharge.mockReturnValue(of({ data: null }));
    studentsService.getClassOptions.mockReturnValue(
      of([
        { id: 'c10', name: '10', section: 'A' },
        { id: 'c6', name: 'Class 6', section: 'A' },
      ]),
    );
    studentsService.getAllMatchingStudents.mockReturnValue(
      of([{ id: 's1', name: 'Ali Raza', roll_no: '4' }]),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AdminFeesService, useValue: feesService },
        { provide: AdminStudentsService, useValue: studentsService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap({ class: 'c6', student: 's1' }) },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(FeeChargeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('charges the student it was opened for, on the next voucher', () => {
    expect(component.problem()).toBe('Enter the name on the bill.');
    fill();
    expect(component.problem()).toBe('');

    component.add();

    expect(feesService.createCharge).toHaveBeenCalledWith({
      kind: 'extra',
      scope: 'student',
      student_id: 's1',
      title: 'Sports day',
      reason: 'Kit and food',
      amount: 250,
      month: component.months[1],
    });
  });

  it('is added once, can be undone, and a change starts a new charge', () => {
    fill();
    component.add();
    component.add();
    expect(feesService.createCharge).toHaveBeenCalledTimes(1);

    component.undo();
    expect(feesService.deleteCharge).toHaveBeenCalledWith(8);
    expect(component.added()).toBeNull();

    component.add();
    component.title.set('Trip');
    expect(component.added()).toBeNull();
  });

  it('counts the students of a class before it is added', () => {
    component.scope.set('class');
    fill();

    expect(feesService.previewVouchers).toHaveBeenLastCalledWith(
      expect.objectContaining({ class_id: 'c6', month: component.months[1] }),
    );
    expect(component.studentCount()).toBe(40);
    expect(component.sum()).toBe(10000);
  });

  it('cannot be added when nobody would be billed', () => {
    feesService.previewVouchers.mockReturnValue(of({ data: { total: 0 } }));
    component.scope.set('school');
    fill();

    component.add();

    expect(component.problem()).toContain('no open bill');
    expect(feesService.createCharge).not.toHaveBeenCalled();
  });

  it('asks for the student again after the class changes', () => {
    component.changeClass('c10');
    fixture.detectChanges();

    expect(component.problem()).toBe('Choose a student.');
    expect(component.classes().map(({ label }) => label)).toEqual(['Class 6-A', 'Class 10-A']);
  });
});
