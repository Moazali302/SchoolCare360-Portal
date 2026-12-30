export const EXAM_ROOM_NAME_MAX_LENGTH = 50;
export const EXAM_ROOM_MAX_ROWS = 40;
export const EXAM_ROOM_MAX_COLUMNS = 20;
export const MAX_INVIGILATORS_PER_ROOM = 3;

export interface ExamRoomPayload {
  name: string;
  /** Seats from the board to the back. */
  rows: number;
  /** Seats from wall to wall. */
  columns: number;
}

export interface ExamRoom extends ExamRoomPayload {
  id: number;
  capacity: number;
}

/** All papers of an exam that start together. */
export interface ExamSlotKey {
  date: string;
  startTime: string;
}

export interface SeatingRoom {
  roomId: number;
  name: string;
  capacity: number;
  students: number;
  teachers: { id: number; name: string }[];
}

export interface SeatingSlot extends ExamSlotKey {
  papers: { paperId: number; className: string; subject: string }[];
  students: number;
  /** Without a seat: a new student, or the paper was moved. */
  unseated: number;
  /** Pairs of one class next to or behind each other. */
  neighbours: number;
  rooms: SeatingRoom[];
}

export interface SeatingPlan {
  examId: number;
  examName: string;
  slots: SeatingSlot[];
}

export interface RoomSeat {
  seatNo: number;
  studentName: string;
  rollNo: string;
  className: string;
  subject: string;
}

export interface RoomChart extends ExamSlotKey {
  examName: string;
  room: ExamRoom;
  teachers: string[];
  seats: RoomSeat[];
}

export interface DutyTeacher {
  id: number;
  name: string;
  /** Teaches a subject of this paper. */
  isPaperTeacher: boolean;
}

export interface MyExamDuty extends ExamSlotKey {
  id: number;
  examName: string;
  roomName: string;
}
