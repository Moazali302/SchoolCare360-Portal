import { COMPLAINT_STATUS_LABELS, ComplaintThread } from '@app/core/models/Complaint.model';

export interface ProgressStep {
  title: string;
  /** When it happened; null for a step that is running or still to come. */
  date: string | null;
  note: string;
  isDone: boolean;
}

/** What has happened with a complaint so far, and what comes next. */
export function complaintProgress(complaint: ComplaintThread): ProgressStep[] {
  const { status, createdAt, closedAt, isWithdrawn, messages } = complaint;
  const steps: ProgressStep[] = [
    { title: 'Complaint sent', date: createdAt, note: '', isDone: true },
  ];

  const reply = messages.find(({ isFromSender }) => !isFromSender);
  if (reply) {
    steps.push({ title: 'School replied', date: reply.createdAt, note: '', isDone: true });
  }
  if (status === 'IN_PROGRESS') {
    steps.push({
      title: 'In progress',
      date: null,
      note: 'The school is working on it',
      isDone: true,
    });
  }

  const isFinished = status === 'RESOLVED' || status === 'CLOSED';
  steps.push(
    isFinished
      ? {
          title: isWithdrawn ? 'Withdrawn by you' : COMPLAINT_STATUS_LABELS[status],
          date: closedAt,
          note: '',
          isDone: true,
        }
      : { title: 'Resolved', date: null, note: 'Waiting for the school', isDone: false },
  );
  return steps;
}
