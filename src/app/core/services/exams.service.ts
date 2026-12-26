import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  AssignPaperPayload,
  Exam,
  ExamDetail,
  ExamPaper,
  ExamPaperPage,
  ExamPaperQuery,
  ExamSummary,
  PaperMarks,
  PaperTeacherOption,
  SaveExamPayload,
  SavePaperMarksPayload,
} from '../models/exam.model';
import { ApiService } from './api.service';

/** Used by both portals: the backend limits teachers to their own papers. */
@Injectable({ providedIn: 'root' })
export class ExamsService {
  constructor(private readonly api: ApiService) {}

  getExams(): Observable<ApiResponse<Exam[]>> {
    return this.api.get<Exam[]>(API.EXAMS.LIST);
  }

  getExam(id: number): Observable<ApiResponse<ExamDetail>> {
    return this.api.get<ExamDetail>(API.EXAMS.GET(id));
  }

  getExamSummary(id: number): Observable<ApiResponse<ExamSummary>> {
    return this.api.get<ExamSummary>(API.EXAMS.SUMMARY(id));
  }

  getExamPapers(id: number, query: ExamPaperQuery): Observable<ApiResponse<ExamPaperPage>> {
    return this.api.get<ExamPaperPage>(API.EXAMS.PAPERS(id), toHttpParams(query));
  }

  createExam(payload: SaveExamPayload): Observable<ApiResponse<ExamDetail>> {
    return this.api.post<ExamDetail>(API.EXAMS.CREATE, payload);
  }

  updateExam(id: number, payload: SaveExamPayload): Observable<ApiResponse<ExamDetail>> {
    return this.api.put<ExamDetail>(API.EXAMS.UPDATE(id), payload);
  }

  deleteExam(id: number): Observable<ApiResponse<{ id: number }>> {
    return this.api.delete<{ id: number }>(API.EXAMS.DELETE(id));
  }

  getPaperTeachers(paperId: number): Observable<ApiResponse<PaperTeacherOption[]>> {
    return this.api.get<PaperTeacherOption[]>(API.EXAMS.PAPER_TEACHERS(paperId));
  }

  assignTeacher(paperId: number, payload: AssignPaperPayload): Observable<ApiResponse<ExamPaper>> {
    return this.api.patch<ExamPaper>(API.EXAMS.ASSIGN_TEACHER(paperId), payload);
  }

  getMyPapers(query: ExamPaperQuery): Observable<ApiResponse<ExamPaperPage>> {
    return this.api.get<ExamPaperPage>(API.EXAMS.MY_PAPERS, toHttpParams(query));
  }

  getPaperMarks(paperId: number): Observable<ApiResponse<PaperMarks>> {
    return this.api.get<PaperMarks>(API.EXAMS.PAPER_MARKS(paperId));
  }

  /** Teacher only. */
  savePaperMarks(paperId: number, payload: SavePaperMarksPayload): Observable<ApiResponse<PaperMarks>> {
    return this.api.put<PaperMarks>(API.EXAMS.SAVE_MARKS(paperId), payload);
  }

  /** Admin only. */
  approveResult(paperId: number): Observable<ApiResponse<PaperMarks>> {
    return this.api.patch<PaperMarks>(API.EXAMS.APPROVE_RESULT(paperId));
  }

  /** Admin only: reopens the result for its teacher. */
  returnResult(paperId: number, note: string): Observable<ApiResponse<PaperMarks>> {
    return this.api.patch<PaperMarks>(API.EXAMS.RETURN_RESULT(paperId), { note });
  }
}

/** Drops empty filters: the API rejects blank values. */
function toHttpParams(query: ExamPaperQuery): HttpParams {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== '');
  return new HttpParams({ fromObject: Object.fromEntries(entries) });
}
