import { FeePaymentMethod } from './fee.model';
import { StudentBill } from './student-portal.model';

export interface FamilyListItem {
  id: number;
  guardianName: string;
  phone: string;
  /** Names of the children. */
  children: string[];
  balance: number;
}

/** Students with the same parent phone who are in no family yet. */
export interface FamilySuggestion {
  phone: string;
  guardianName: string;
  students: { id: string; name: string; className: string | null }[];
}

export interface FamilyChild {
  id: string;
  name: string;
  rollNo: string;
  className: string | null;
  isActive: boolean;
  hasLogin: boolean;
  balance: number;
  /** Unpaid bills, the oldest first. */
  bills: (Pick<StudentBill, 'id' | 'month' | 'voucherNo' | 'total' | 'paid' | 'status'> & {
    dueDate: string;
    balance: number;
  })[];
}

export interface Family {
  id: number;
  guardianName: string;
  phone: string;
  address: string | null;
  balance: number;
  children: FamilyChild[];
}

export interface SaveFamilyPayload {
  guardianName: string;
  phone: string;
  address: string;
  studentIds: string[];
}

export interface FamilyPaymentPayload {
  amount: number;
  method: FeePaymentMethod;
  received_on: string;
}

export interface FamilyPaymentResult {
  payments: { feeId: string; studentId: string; amount: number }[];
  family: Family;
}
