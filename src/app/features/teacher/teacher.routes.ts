import { Routes } from '@angular/router';
import { planLockedRoute, planRoutes } from '@core/routing/plan.routes';
import { TeacherDashboardComponent } from './pages/dashboard/teacher-dashboard.component';
import { TeacherClassesComponent } from './pages/classes/teacher-classes.component';
import { TeacherExamsComponent } from './pages/exams/teacher-exams.component';
import { TeacherStudentsComponent } from './pages/students/teacher-students.component';
import { PaperMarksComponent } from '../exams/paper-marks/paper-marks';
import { StudentPerformanceComponent } from '../students/student-performance/student-performance';

export const teacherRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: TeacherDashboardComponent },
  { path: 'students', component: TeacherStudentsComponent },
  { path: 'students/:studentId', component: StudentPerformanceComponent },
  { path: 'classes', component: TeacherClassesComponent },
  {
    path: 'attendance',
    loadComponent: () =>
      import('./pages/attendance/teacher-attendance.component').then(
        (m) => m.TeacherAttendanceComponent,
      ),
  },
  planRoutes('leaves', [
    {
      path: 'leaves',
      loadComponent: () =>
        import('./pages/leaves/teacher-leaves.component').then((m) => m.TeacherLeavesComponent),
    },
  ]),
  { path: 'exams', component: TeacherExamsComponent },
  {
    path: 'salary',
    loadComponent: () => import('./pages/salary/my-salary').then((m) => m.MySalaryComponent),
  },
  {
    path: 'salary/:id',
    loadComponent: () => import('./pages/salary/my-slip').then((m) => m.MySlipComponent),
  },
  // Its exam rooms are part of the same plan.
  planRoutes('substitutions', [
    {
      path: 'duties',
      loadComponent: () => import('./pages/duties/teacher-duties').then((m) => m.TeacherDutiesComponent),
    },
  ]),
  { path: 'exams/:paperId', component: PaperMarksComponent },
  {
    path: 'announcements',
    loadComponent: () =>
      import('../announcements/recipient-announcements').then(
        (m) => m.RecipientAnnouncementsComponent,
      ),
    data: { viewer: 'teacher' },
  },
  planRoutes('complaints', [
    {
      path: 'complaints',
      loadComponent: () =>
        import('../complaints/my-complaints').then((m) => m.MyComplaintsComponent),
    },
    {
      path: 'complaints/:complaintId',
      loadComponent: () =>
        import('../complaints/complaint-detail').then((m) => m.ComplaintDetailComponent),
    },
  ]),
  {
    path: 'settings',
    loadComponent: () =>
      import('./pages/settings/teacher-settings').then((m) => m.TeacherSettingsComponent),
  },
  planLockedRoute,
  // Unknown addresses land on the dashboard instead of the app-wide login redirect.
  { path: '**', redirectTo: 'dashboard' },
];
