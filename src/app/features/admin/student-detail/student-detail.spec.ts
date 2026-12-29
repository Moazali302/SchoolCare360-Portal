import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { StudentDetail } from '@app/core/models/student.model';
import { StudentPerformanceDetail } from '@app/core/models/student-performance.model';
import { AdminFeesService } from '@app/core/services/admin-fees.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { StudentPerformanceService } from '@app/core/services/student-performance.service';
import { StudentDetailComponent } from './student-detail';

const STUDENT: StudentDetail = {
  id: 's1',
  student_id: 'STU-1',
  name: 'Ahmad Raza',
  email: 'ahmad@example.test',
  gender: 'male',
  dob: '2012-05-04',
  cnic: null,
  class: { id: 'c1', name: '5', section: 'A' },
  roll_no: '7',
  admission_date: '2024-04-01',
  status: 'Active',
  address: 'Lahore',
  parent_name: 'Tariq Mehmood',
  parent_phone: '+923001234567',
  parent_email: null,
  monthly_fee: 5500,
  discount: 500,
};

const PERFORMANCE: StudentPerformanceDetail = {
  id: 's1',
  rollNo: '7',
  name: 'Ahmad Raza',
  fatherName: 'Tariq Mehmood',
  classId: 'c1',
  className: '5',
  section: 'A',
  present: 80,
  absent: 6,
  leave: 2,
  attendancePercent: 93,
  marksPercent: 60,
  status: 'on_track',
  results: [
    { paperId: 1, examName: 'Mid Term', subject: 'Maths', examDate: '2026-10-12', marks: 88, totalMarks: 100, passMarks: 40, isAbsent: false, remark: 'Very good' },
    { paperId: 2, examName: 'Mid Term', subject: 'Physics', examDate: '2026-10-14', marks: 31, totalMarks: 100, passMarks: 40, isAbsent: false, remark: null },
    { paperId: 3, examName: 'Mid Term', subject: 'English', examDate: '2026-10-16', marks: null, totalMarks: 100, passMarks: 40, isAbsent: true, remark: null },
  ],
  remarks: [
    { id: 1, teacherId: 2, teacherName: 'Ayesha Khan', remark: 'Good progress.', updatedAt: '2026-12-01T08:00:00Z', isMine: false },
  ],
};

const BILL = { id: 'f2', studentId: 's1', month: '2026-12', amountDue: 5000, amountPaid: 2000, status: 'Partial' };
const ACCOUNT = {
  fee: BILL,
  previous: [{ id: 'f1', month: '2026-11', voucherNo: 'V1', total: 5000, paid: 5000, status: 'Paid' }],
};

describe('StudentDetailComponent', () => {
  let fixture: ComponentFixture<StudentDetailComponent>;
  const students = { getStudent: vi.fn() };
  const performance = { getStudent: vi.fn() };
  const fees = { getFees: vi.fn(), getAccount: vi.fn() };
  const failure = (message: string) => throwError(() => ({ error: { message } }));

  beforeEach(() => {
    students.getStudent.mockReset().mockReturnValue(of({ data: STUDENT }));
    performance.getStudent.mockReset().mockReturnValue(of({ data: PERFORMANCE }));
    fees.getFees.mockReset().mockReturnValue(of({ data: { items: [BILL] } }));
    fees.getAccount.mockReset().mockReturnValue(of(ACCOUNT));
    TestBed.configureTestingModule({
      imports: [StudentDetailComponent],
      providers: [
        provideRouter([]),
        { provide: AdminStudentsService, useValue: students },
        { provide: StudentPerformanceService, useValue: performance },
        { provide: AdminFeesService, useValue: fees },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ studentId: 's1' }) } },
        },
      ],
    });
  });

  const render = () => {
    fixture = TestBed.createComponent(StudentDetailComponent);
    fixture.detectChanges();
  };
  const text = (selector = 'main') =>
    fixture.nativeElement.querySelector(selector)?.innerHTML.replace(/<[^>]*>|\s+/g, ' ').replace(/ +/g, ' ').trim();
  const card = (heading: string): string => {
    const cards: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('.card')];
    const found = cards.find((item) => item.querySelector('h2')!.textContent!.trim() === heading)!;
    return found.innerHTML.replace(/<[^>]*>|\s+/g, ' ').replace(/ +/g, ' ').trim();
  };

  it('shows everything of the student', () => {
    render();
    expect(text('.hero')).toContain('AR Ahmad Raza Active ahmad@example.test · +923001234567');
    expect(text('.hero__facts')).toBe('Class 5-A Roll number 07 Admitted 01 Apr 2024 Monthly fee PKR 5,000');
    expect(card('Personal Details')).toContain('Date of birth 04 May 2012 CNIC / B-Form Not provided Address Lahore');
    expect(card('Parent / Guardian')).toContain('Name Tariq Mehmood Phone number +923001234567');
    expect(card('Admission & Fee')).toContain('Monthly fee PKR 5,500 Monthly discount PKR 500');
    expect(card('Attendance')).toContain('Overall 93% Present 80 Absent 6 Leaves 2');
    expect(card('Performance')).toContain('Average marks 60% On track');
    expect(card('Teacher remarks')).toContain('Good progress. Ayesha Khan');
    expect(fixture.nativeElement.querySelector('.hero__edit').getAttribute('href')).toBe(
      '/admin/students/s1/edit?from=detail',
    );
  });

  it('grades every exam result', () => {
    render();
    expect(card('Exam results')).toContain('88 / 100 Pass Very good');
    expect(card('Exam results')).toContain('31 / 100 Fail');
    expect(card('Exam results')).toContain('— / 100 Absent');
  });

  it('lists the bill of this month with the earlier ones', () => {
    render();
    expect(fees.getFees).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ search: 'STU-1' }));
    expect(fees.getAccount).toHaveBeenCalledExactlyOnceWith('f2');
    expect(card('Fee bills')).toBe(
      'Fee bills View fee account December 2026 PKR 5,000 · PKR 3,000 left Part paid November 2026 PKR 5,000 Paid',
    );
  });

  it("never shows another student's bill", () => {
    fees.getFees.mockReturnValue(of({ data: { items: [{ ...BILL, studentId: 'other' }] } }));
    render();
    expect(fees.getAccount).not.toHaveBeenCalled();
    expect(card('Fee bills')).toBe('Fee bills No bill for this month.');
  });

  it('keeps the profile when the other parts fail, and loads them again', () => {
    performance.getStudent.mockReturnValueOnce(failure('offline'));
    fees.getFees.mockReturnValueOnce(failure('offline'));
    render();
    expect(text('h1')).toBe('Ahmad Raza');
    expect(card('Attendance')).toContain('Unable to load this. Try again');
    expect(card('Fee bills')).toContain('Unable to load the fees. Try again');
    fixture.componentInstance.loadPerformance();
    fixture.componentInstance.loadFees();
    fixture.detectChanges();
    expect(card('Attendance')).toContain('93%');
    expect(card('Fee bills')).toContain('December 2026');
  });

  it('copes with a student without a login, class, marks or status it knows', () => {
    students.getStudent.mockReturnValue(
      of({ data: { ...STUDENT, email: '', class: null, status: 'StruckOff', parent_phone: null } }),
    );
    performance.getStudent.mockReturnValue(
      of({ data: { ...PERFORMANCE, attendancePercent: null, marksPercent: null, status: 'not_rated', results: [], remarks: [] } }),
    );
    render();
    expect(card('Login Account')).toContain('No login account');
    expect(text('.hero__facts')).toContain('Class —');
    expect(text('.hero__badges')).toBe('Struck off');
    expect(card('Attendance')).toContain('Not marked yet');
    expect(card('Exam results')).toContain('No exam results yet.');
    expect(card('Teacher remarks')).toContain('No remarks yet.');
  });

  it('offers another try when the student cannot be loaded', () => {
    students.getStudent.mockReturnValueOnce(failure('Student not found'));
    render();
    expect(text('[role=alert]')).toContain('Student not found');
    fixture.nativeElement.querySelector('[role=alert] button').click();
    fixture.detectChanges();
    expect(text('h1')).toBe('Ahmad Raza');
  });
});
