import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../constants/api.constants';
import {
  TeacherContactPayload,
  TeacherProfile,
  UpdatedTeacherProfile,
} from '../models/teacher-profile.model';
import { ApiService } from './api.service';

/** The signed-in teacher's own account; the backend takes the teacher from the login. */
@Injectable({ providedIn: 'root' })
export class TeacherProfileService {
  private readonly api = inject(ApiService);

  getProfile(): Observable<TeacherProfile> {
    return this.api.get<TeacherProfile>(API.TEACHER_PROFILE.GET).pipe(map(({ data }) => data));
  }

  /** The phone is saved at once, a new email only by `verifyEmail`. */
  updateContact(payload: TeacherContactPayload): Observable<UpdatedTeacherProfile> {
    return this.api
      .put<UpdatedTeacherProfile>(API.TEACHER_PROFILE.UPDATE_CONTACT, payload)
      .pipe(map(({ data }) => data));
  }

  verifyEmail(otp: string): Observable<TeacherProfile> {
    return this.api
      .post<TeacherProfile>(API.TEACHER_PROFILE.VERIFY_EMAIL, { otp })
      .pipe(map(({ data }) => data));
  }
}
