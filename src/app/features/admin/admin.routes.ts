import { Routes } from '@angular/router';
import { planLockedRoute, planRoutes } from '@core/routing/plan.routes';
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
  {
    path: 'students/:studentId',
    loadComponent: () => import('./student-detail/student-detail').then((m) => m.StudentDetailComponent),
  },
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
  {
    path: 'staff/add',
    loadComponent: () => import('./accounts/staff-form/staff-form').then((m) => m.StaffFormComponent),
  },
  {
    path: 'staff/:id/edit',
    loadComponent: () => import('./accounts/staff-form/staff-form').then((m) => m.StaffFormComponent),
  },
  {
    path: 'staff/:id',
    loadComponent: () => import('./accounts/staff-account/staff-account').then((m) => m.StaffAccountComponent),
  },
  {
    path: 'staff',
    loadComponent: () => import('./accounts/staff-listing/staff-listing').then((m) => m.StaffListingComponent),
  },
  {
    path: 'payroll/slips/:id',
    loadComponent: () => import('./accounts/slip-page/slip-page').then((m) => m.SlipPageComponent),
  },
  {
    path: 'payroll',
    loadComponent: () => import('./accounts/payroll/payroll').then((m) => m.PayrollComponent),
  },
  {
    path: 'expenses',
    loadComponent: () => import('./accounts/expenses/expenses').then((m) => m.ExpensesComponent),
  },
  {
    path: 'ledger',
    loadComponent: () => import('./accounts/ledger/ledger').then((m) => m.LedgerComponent),
  },
  {
    path: 'account-settings',
    loadComponent: () => import('./accounts/account-settings/account-settings').then((m) => m.AccountSettingsComponent),
  },
  planRoutes('analytics', [
    { path: 'analytics', component: AdminAnalyticsComponent },
  ]),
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
  planRoutes('admissions', [
    {
      path: 'admissions/add',
      loadComponent: () => import('./admissions/admission-form/admission-form').then((m) => m.AdmissionFormComponent),
    },
    {
      path: 'admissions/:id/edit',
      loadComponent: () => import('./admissions/admission-form/admission-form').then((m) => m.AdmissionFormComponent),
    },
    {
      path: 'admissions',
      loadComponent: () => import('./admissions/admission-listing/admission-listing').then((m) => m.AdmissionListingComponent),
    },
  ]),
  planRoutes('families', [
    {
      path: 'families/add',
      loadComponent: () => import('./families/family-form/family-form').then((m) => m.FamilyFormComponent),
    },
    {
      path: 'families/:id/edit',
      loadComponent: () => import('./families/family-form/family-form').then((m) => m.FamilyFormComponent),
    },
    {
      path: 'families/:id',
      loadComponent: () => import('./families/family-detail/family-detail').then((m) => m.FamilyDetailComponent),
    },
    {
      path: 'families',
      loadComponent: () => import('./families/family-listing/family-listing').then((m) => m.FamilyListingComponent),
    },
  ]),
  planRoutes('substitutions', [
    {
      path: 'substitutions',
      loadComponent: () => import('./substitutions/substitutions').then((m) => m.SubstitutionsComponent),
    },
  ]),
  planRoutes('exam_seating', [
    {
      path: 'exam-seating/plan',
      loadComponent: () => import('./exam-seating/seating-plan/seating-plan').then((m) => m.SeatingPlanComponent),
    },
    {
      path: 'exam-seating/chart',
      loadComponent: () => import('./exam-seating/room-chart/room-chart').then((m) => m.RoomChartComponent),
    },
    {
      path: 'exam-seating/rooms',
      loadComponent: () => import('./exam-seating/exam-rooms/exam-rooms').then((m) => m.ExamRoomsComponent),
    },
  ]),
  planRoutes('documents', [
    {
      path: 'documents/leaving',
      loadComponent: () => import('./documents/certificate-listing/certificate-listing').then((m) => m.CertificateListingComponent),
      data: { type: 'leaving' },
    },
    {
      path: 'documents/character',
      loadComponent: () => import('./documents/certificate-listing/certificate-listing').then((m) => m.CertificateListingComponent),
      data: { type: 'character' },
    },
    {
      path: 'documents/certificates/:id',
      loadComponent: () => import('./documents/certificate-print/certificate-print').then((m) => m.CertificatePrintComponent),
    },
    {
      path: 'documents/admit-cards',
      loadComponent: () => import('./documents/admit-cards/admit-cards').then((m) => m.AdmitCardsComponent),
    },
    {
      path: 'documents/result-cards',
      loadComponent: () => import('./documents/result-cards/result-cards').then((m) => m.ResultCardsComponent),
    },
  ]),
  planRoutes('board_registration', [
    {
      path: 'board-registration',
      loadComponent: () => import('./board-registration/board-registration').then((m) => m.BoardRegistrationComponent),
    },
  ]),
  { path: 'announcements', component: AdminAnnouncementsComponent },
  { path: 'complaints/raise', component: RaiseComplaintComponent },
  { path: 'complaints', component: AdminComplaintsComponent },
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings').then((m) => m.AdminSettingsComponent),
  },
  planLockedRoute,
];
