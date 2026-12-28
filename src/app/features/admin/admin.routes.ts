import { Routes } from '@angular/router';
import {AdminDashboardComponent} from './admin-dashboard/admin-dashboard';
import { TeacherListingComponent} from './teacher-listing/teacher-listing';
import { TeacherCreatePageComponent } from './add-teacher/teacher-create-page';
import { StudentListingComponent } from './student-listing/student-listing';
import { StudentCreatePageComponent } from './add-student/student-create-page';
import { StudentRecordsComponent } from './student-records/student-records';
import { AdminFeesComponent } from './fees/admin-fees';
import { AdminAnalyticsComponent } from './analytics/admin-analytics';
import { AdminAnnouncementsComponent } from './announcements/admin-announcements';
import { AdminComplaintsComponent } from './complaints/admin-complaints';
import { RaiseComplaintComponent } from './complaints/raise-complaint';
import { ScheduleListingComponent } from './schedules/schedule-listing/schedule-listing';
import { ScheduleFormComponent } from './schedules/schedule-form/schedule-form';
import { ScheduleViewComponent } from './schedules/schedule-view/schedule-view';
import { ExamListingComponent } from './exams/exam-listing/exam-listing';
import { ExamFormComponent } from './exams/exam-form/exam-form';
import { PaperMarksComponent } from '../exams/paper-marks/paper-marks';
import { StudentPerformanceComponent } from '../students/student-performance/student-performance';

export const adminRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: AdminDashboardComponent },
  { path: 'teachers/add', component: TeacherCreatePageComponent },
  {
    path: 'teachers/:teacherId',
    loadComponent: () => import('./teacher-detail/teacher-detail').then((m) => m.TeacherDetailComponent),
  },
  {path : 'teachers', component: TeacherListingComponent},
  { path: 'students/add', component: StudentCreatePageComponent },
  { path: 'students/records', component: StudentRecordsComponent },
  { path: 'students/:studentId/edit', component: StudentCreatePageComponent },
  { path: 'students/:studentId', component: StudentPerformanceComponent, data: { viewer: 'admin' } },
  { path: 'students', component: StudentListingComponent },
  {
    path: 'fees/charge',
    loadComponent: () => import('./fees/fee-charge/fee-charge').then((m) => m.FeeChargeComponent),
  },
  {
    path: 'fees/vouchers',
    loadComponent: () =>
      import('./fees/fee-vouchers/fee-vouchers').then((m) => m.FeeVouchersComponent),
  },
  {
    path: 'fees/:feeId',
    loadComponent: () =>
      import('./fees/fee-account/fee-account').then((m) => m.FeeAccountComponent),
  },
  { path: 'fees', component: AdminFeesComponent },
  { path: 'analytics', component: AdminAnalyticsComponent },
  {
    path: 'attendance',
    loadComponent: () =>
      import('./attendance/admin-attendance').then((m) => m.AdminAttendanceComponent),
  },
  { path: 'exams/create', component: ExamFormComponent },
  { path: 'exams/papers/:paperId', component: PaperMarksComponent, data: { isReview: true } },
  { path: 'exams/:id/edit', component: ExamFormComponent },
  { path: 'exams', component: ExamListingComponent },
  { path: 'schedule/create', component: ScheduleFormComponent },
  { path: 'schedule/:id/edit', component: ScheduleFormComponent },
  { path: 'schedule/:id', component: ScheduleViewComponent },
  { path: 'schedule', component: ScheduleListingComponent },
  { path: 'announcements', component: AdminAnnouncementsComponent },
  { path: 'complaints/raise', component: RaiseComplaintComponent },
  { path: 'complaints', component: AdminComplaintsComponent },
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings').then((m) => m.AdminSettingsComponent),
  },
];
