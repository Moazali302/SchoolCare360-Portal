/** Parts of the portal that not every plan includes. */
export type PlanFeature =
  | 'student_portal'
  | 'leaves'
  | 'complaints'
  | 'teacher_check_in'
  | 'admissions'
  | 'families'
  | 'documents'
  | 'substitutions'
  | 'exam_seating'
  | 'board_registration'
  | 'analytics';

export interface PlanFeatureState {
  key: PlanFeature;
  /** "Exam seating" */
  label: string;
  /** Cheapest plan with it: "Premium". */
  plan: string;
  isOpen: boolean;
}

export interface SchoolPlan {
  /** "Basic" */
  plan: string;
  isTrial: boolean;
  /** `grace`: ended, but still working. `read_only`: nothing can be changed. */
  status: 'active' | 'grace' | 'read_only';
  /** "YYYY-MM-DD"; null for teachers and students. */
  endDate: string | null;
  readOnlyFrom: string | null;
  /** Null when unlimited. */
  studentLimit: number | null;
  activeStudents: number | null;
  features: PlanFeatureState[];
}
