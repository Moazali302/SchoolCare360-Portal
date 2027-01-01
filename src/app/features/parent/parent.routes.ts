import { Routes } from '@angular/router';
import { planLockedRoute, planRoutes } from '@core/routing/plan.routes';
import { ParentDashboardComponent } from './pages/dashboard/parent-dashboard.component';

export const parentRoutes: Routes = [
  planLockedRoute,
  planRoutes('student_portal', [
    { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    { path: 'dashboard', component: ParentDashboardComponent },
    {
      path: 'schedule',
      loadComponent: () =>
        import('./pages/schedule/student-schedule').then((m) => m.StudentScheduleComponent),
    },
    {
      path: 'exams',
      loadComponent: () =>
        import('./pages/exams/student-date-sheet').then((m) => m.StudentDateSheetComponent),
    },
    {
      path: 'exams/results',
      loadComponent: () =>
        import('./pages/exams/student-results').then((m) => m.StudentResultsComponent),
    },
    {
      path: 'attendance',
      loadComponent: () =>
        import('./pages/attendance/student-attendance').then((m) => m.StudentAttendanceComponent),
    },
    {
      path: 'fees',
      loadComponent: () => import('./pages/fees/student-fees').then((m) => m.StudentFeesComponent),
    },
    {
      path: 'fees/voucher',
      loadComponent: () =>
        import('./pages/voucher/student-voucher').then((m) => m.StudentVoucherComponent),
    },
    {
      path: 'announcements',
      loadComponent: () =>
        import('../announcements/recipient-announcements').then(
          (m) => m.RecipientAnnouncementsComponent,
        ),
      data: { viewer: 'student' },
    },
    {
      path: 'complaints',
      loadComponent: () =>
        import('./pages/complaints/student-complaints').then((m) => m.StudentComplaintsComponent),
    },
    {
      path: 'complaints/:complaintId',
      loadComponent: () =>
        import('../complaints/complaint-detail').then((m) => m.ComplaintDetailComponent),
    },
    {
      path: 'settings',
      loadComponent: () =>
        import('./pages/settings/student-settings').then((m) => m.StudentSettingsComponent),
    },
    { path: '**', redirectTo: 'dashboard' },
  ]),
];
