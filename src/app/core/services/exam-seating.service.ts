import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toHttpParams } from '@app/shared/utlis/paging.util';
import { API } from '../constants/api.constants';
import {
  DutyTeacher,
  ExamRoom,
  ExamRoomPayload,
  ExamSlotKey,
  MyExamDuty,
  RoomChart,
  SeatingPlan,
} from '../models/exam-seating.model';
import { ApiService } from './api.service';

const PATHS = API.EXAM_SEATING;

/** Rooms, seats and teacher duties of the exams. */
@Injectable({ providedIn: 'root' })
export class ExamSeatingService {
  private readonly api = inject(ApiService);

  getRooms(): Observable<ExamRoom[]> {
    return this.api.get<ExamRoom[]>(PATHS.ROOMS).pipe(map(({ data }) => data));
  }

  createRoom(payload: ExamRoomPayload): Observable<ExamRoom> {
    return this.api.post<ExamRoom>(PATHS.CREATE_ROOM, payload).pipe(map(({ data }) => data));
  }

  updateRoom(id: number, payload: ExamRoomPayload): Observable<ExamRoom> {
    return this.api.put<ExamRoom>(PATHS.UPDATE_ROOM(id), payload).pipe(map(({ data }) => data));
  }

  deleteRoom(id: number): Observable<unknown> {
    return this.api.delete<unknown>(PATHS.DELETE_ROOM(id)).pipe(map(({ data }) => data));
  }

  getPlan(examId: number): Observable<SeatingPlan> {
    return this.api.get<SeatingPlan>(PATHS.PLAN(examId)).pipe(map(({ data }) => data));
  }

  /** Replaces the plan from today on. */
  generatePlan(
    examId: number,
    payload: { roomIds: number[]; teachersPerRoom: number },
  ): Observable<SeatingPlan> {
    return this.api
      .post<SeatingPlan>(PATHS.GENERATE(examId), payload)
      .pipe(map(({ data }) => data));
  }

  deletePlan(examId: number): Observable<SeatingPlan> {
    return this.api.delete<SeatingPlan>(PATHS.DELETE_PLAN(examId)).pipe(map(({ data }) => data));
  }

  getChart(examId: number, query: ExamSlotKey & { roomId: number }): Observable<RoomChart> {
    return this.api
      .get<RoomChart>(PATHS.CHART(examId), toHttpParams(query))
      .pipe(map(({ data }) => data));
  }

  /** Teachers who are free at that time. */
  getDutyTeachers(examId: number, { date, startTime }: ExamSlotKey): Observable<DutyTeacher[]> {
    return this.api
      .get<DutyTeacher[]>(PATHS.DUTY_TEACHERS(examId), toHttpParams({ date, startTime }))
      .pipe(map(({ data }) => data));
  }

  setDuty(
    examId: number,
    payload: ExamSlotKey & { roomId: number; teacherIds: number[] },
  ): Observable<SeatingPlan> {
    return this.api.put<SeatingPlan>(PATHS.SET_DUTY(examId), payload).pipe(map(({ data }) => data));
  }

  /** Teacher only. */
  getMyDuties(): Observable<MyExamDuty[]> {
    return this.api.get<MyExamDuty[]>(PATHS.MY_DUTIES).pipe(map(({ data }) => data));
  }
}
