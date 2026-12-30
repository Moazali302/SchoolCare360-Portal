import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../constants/api.constants';
import {
  BoardClass,
  BoardStudent,
  SaveBoardDetailsPayload,
} from '../models/board-registration.model';
import { ApiService } from './api.service';

const PATHS = API.BOARD_REGISTRATION;

/** What the education board asks for about each student. Admin only. */
@Injectable({ providedIn: 'root' })
export class BoardRegistrationService {
  private readonly api = inject(ApiService);

  getClass(classId: string): Observable<BoardClass> {
    return this.api.get<BoardClass>(PATHS.CLASS(classId)).pipe(map(({ data }) => data));
  }

  save(studentId: string, payload: SaveBoardDetailsPayload): Observable<BoardStudent> {
    return this.api.put<BoardStudent>(PATHS.SAVE(studentId), payload).pipe(map(({ data }) => data));
  }

  getPhoto(studentId: string): Observable<Blob> {
    return this.api.getBlob(PATHS.PHOTO(studentId));
  }

  uploadPhoto(studentId: string, file: File): Observable<BoardStudent> {
    const body = new FormData();
    body.append('photo', file);
    return this.api
      .put<BoardStudent>(PATHS.UPLOAD_PHOTO(studentId), body)
      .pipe(map(({ data }) => data));
  }

  removePhoto(studentId: string): Observable<BoardStudent> {
    return this.api
      .delete<BoardStudent>(PATHS.REMOVE_PHOTO(studentId))
      .pipe(map(({ data }) => data));
  }
}
