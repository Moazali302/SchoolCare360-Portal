import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { StudentLeavesService } from '@app/core/services/student-leaves.service';
import { LeaveFormComponent } from './leave-form';

describe('LeaveFormComponent', () => {
  const leaves = { create: vi.fn() };
  const sent = vi.fn();
  let fixture: ComponentFixture<LeaveFormComponent>;
  let component: LeaveFormComponent;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [{ provide: StudentLeavesService, useValue: leaves }],
    });
    fixture = TestBed.createComponent(LeaveFormComponent);
    component = fixture.componentInstance;
    component.sent.subscribe(sent);
    fixture.detectChanges();
  });

  it('asks for the dates and a reason', () => {
    component.submit();
    fixture.detectChanges();
    expect(leaves.create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelectorAll('.error').length).toBe(2);
  });

  it('does not take a last day before the first one', () => {
    component.form.setValue({ fromDate: '2026-10-20', toDate: '2026-10-19', reason: 'Fever' });
    component.submit();
    expect(leaves.create).not.toHaveBeenCalled();
    component.onFromDateChange();
    expect(component.form.value.toDate).toBe('2026-10-20');
  });

  it('sends the request once and thanks the student', () => {
    leaves.create.mockReturnValue(of({}));
    component.form.setValue({ fromDate: '2026-10-20', toDate: '2026-10-20', reason: ' Fever ' });
    component.submit();
    fixture.detectChanges();
    expect(leaves.create).toHaveBeenCalledWith({
      fromDate: '2026-10-20',
      toDate: '2026-10-20',
      reason: 'Fever',
    });
    expect(sent).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.textContent).toContain('Leave request sent');
  });

  it('keeps what was written when it could not be sent', () => {
    leaves.create.mockReturnValue(throwError(() => new Error()));
    component.form.setValue({ fromDate: '2026-10-20', toDate: '2026-10-20', reason: 'Fever' });
    component.submit();
    expect(component.form.value.reason).toBe('Fever');
    expect(component.isSaving()).toBe(false);
    expect(sent).not.toHaveBeenCalled();
  });
});
