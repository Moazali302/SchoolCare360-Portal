export interface TeacherProfile {
  name: string;
  subject: string | null;
  /** On the teacher's current timetable: "8-A". */
  classes: string[];
  phone: string | null;
  /** Also the login. */
  email: string;
}

export interface UpdatedTeacherProfile extends TeacherProfile {
  /** The new email while it waits for its code; null when the email is unchanged. */
  pendingEmail: string | null;
}

export interface TeacherContactPayload {
  /** "+923001234567" */
  phone: string;
  email: string;
}
