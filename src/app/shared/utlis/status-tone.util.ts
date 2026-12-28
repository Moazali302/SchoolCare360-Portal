import { ComplaintStatus } from '@app/core/models/Complaint.model';
import { LeaveStatus } from '@app/core/models/leave-request.model';
import { BadgeTone } from '@app/shared/components/badge/badge';

export const LEAVE_STATUS_TONES: Record<LeaveStatus, BadgeTone> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

export const COMPLAINT_STATUS_TONES: Record<ComplaintStatus, BadgeTone> = {
  OPEN: 'info',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
  CLOSED: 'neutral',
};
