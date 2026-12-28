import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ComplaintThread } from '@app/core/models/Complaint.model';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { complaintProgress } from './complaint-progress.util';
import { StudentComplaintDetailComponent } from './student-complaint-detail';

const complaint = (values: Partial<ComplaintThread> = {}): ComplaintThread => ({
  id: 'c-1',
  complaintNo: '104',
  subject: 'Classroom fan',
  description: 'The fan has stopped.',
  priority: 'MEDIUM',
  status: 'OPEN',
  remarks: null,
  createdAt: '2026-10-12T07:10:00.000Z',
  updatedAt: '2026-10-12T07:10:00.000Z',
  closedAt: null,
  isWithdrawn: false,
  messages: [],
  ...values,
});
const REPLY = {
  id: 1,
  message: 'An electrician is coming.',
  isFromSender: false,
  authorName: null,
  createdAt: '2026-10-13T04:30:00.000Z',
};

describe('complaintProgress', () => {
  const titles = (values: Partial<ComplaintThread>) =>
    complaintProgress(complaint(values)).map(({ title, isDone }) =>
      isDone ? title : `(${title})`,
    );

  it('shows what happened and what is next', () => {
    expect(titles({})).toEqual(['Complaint sent', '(Resolved)']);
    expect(titles({ status: 'IN_PROGRESS', messages: [REPLY] })).toEqual([
      'Complaint sent',
      'School replied',
      'In progress',
      '(Resolved)',
    ]);
    expect(titles({ status: 'RESOLVED' })).toEqual(['Complaint sent', 'Resolved']);
    expect(titles({ status: 'CLOSED', isWithdrawn: true })).toEqual([
      'Complaint sent',
      'Withdrawn by you',
    ]);
  });
});

describe('StudentComplaintDetailComponent', () => {
  const service = { getMyComplaint: vi.fn(), reply: vi.fn(), withdraw: vi.fn() };
  let fixture: ComponentFixture<StudentComplaintDetailComponent>;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  const open = async (values: Partial<ComplaintThread> = {}) => {
    service.getMyComplaint.mockReturnValue(of(complaint(values)));
    fixture = TestBed.createComponent(StudentComplaintDetailComponent);
    await fixture.whenStable();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ComplaintsService, useValue: service },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ complaintId: 'c-1' })) },
        },
      ],
    });
  });

  it('starts the conversation with the complaint itself', async () => {
    await open({ messages: [REPLY] });
    expect(fixture.componentInstance.messages().map(({ author }) => author)).toEqual([
      'You',
      'School office',
    ]);
    expect(text()).toContain('The fan has stopped.');
  });

  it('sends a reply, but not an empty one', async () => {
    await open();
    const page = fixture.componentInstance;
    page.reply.setValue('  ');
    page.sendReply();
    expect(service.reply).not.toHaveBeenCalled();

    const own = { ...REPLY, isFromSender: true, message: 'Thank you' };
    service.reply.mockReturnValue(of(complaint({ messages: [own] })));
    page.reply.setValue(' Thank you ');
    page.sendReply();
    await fixture.whenStable();
    expect(service.reply).toHaveBeenCalledWith('c-1', 'Thank you');
    expect(page.reply.value).toBe('');
    expect(text()).toContain('Thank you');
  });

  it('shows the current state after a refused change and keeps the text', async () => {
    await open();
    service.reply.mockReturnValue(throwError(() => new Error()));
    service.getMyComplaint.mockReturnValue(of(complaint({ status: 'CLOSED' })));
    fixture.componentInstance.reply.setValue('Hello');
    fixture.componentInstance.sendReply();
    await fixture.whenStable();
    expect(fixture.componentInstance.reply.value).toBe('Hello');
    expect(text()).not.toContain('Send reply');
  });

  it('can only be withdrawn while the school works on it', async () => {
    await open({ status: 'RESOLVED' });
    expect(text()).not.toContain('Withdraw complaint');
    expect(text()).toContain('A reply opens the complaint again');

    await open({ status: 'IN_PROGRESS' });
    expect(text()).toContain('Withdraw complaint');
    service.withdraw.mockReturnValue(of(complaint({ status: 'CLOSED', isWithdrawn: true })));
    fixture.componentInstance.withdraw();
    await fixture.whenStable();
    expect(text()).toContain('Withdrawn by you');
  });
});
