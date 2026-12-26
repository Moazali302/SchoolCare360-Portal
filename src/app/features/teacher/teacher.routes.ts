import { Routes } from '@angular/router';
import { TeacherDashboardComponent } from './pages/dashboard/teacher-dashboard.component';
import { TeacherClassesComponent } from './pages/classes/teacher-classes.component';
import { TeacherExamsComponent } from './pages/exams/teacher-exams.component';
import { TeacherStudentsComponent } from './pages/students/teacher-students.component';
import { PaperMarksComponent } from '../exams/paper-marks/paper-marks';
import { StudentPerformanceComponent } from '../students/student-performance/student-performance';
import { RecipientAnnouncementsComponent } from '../announcements/recipient-announcements';

export const teacherRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: TeacherDashboardComponent },
  { path: 'students', component: TeacherStudentsComponent },
  { path: 'students/:studentId', component: StudentPerformanceComponent, data: { viewer: 'teacher' } },
  { path: 'classes', component: TeacherClassesComponent },
  {
    path: 'attendance',
    loadComponent: () =>
      import('./pages/attendance/teacher-attendance.component').then(
        (m) => m.TeacherAttendanceComponent,
      ),
  },
  {
    path: 'leaves',
    loadComponent: () =>
      import('./pages/leaves/teacher-leaves.component').then((m) => m.TeacherLeavesComponent),
  },
  { path: 'exams', component: TeacherExamsComponent },
  { path: 'exams/:paperId', component: PaperMarksComponent },
  {
    path: 'announcements',
    component: RecipientAnnouncementsComponent,
    data: { announcementTargets: ['teachers'] },
  },
  {
    path: 'complaints',
    loadComponent: () =>
      import('../complaints/my-complaints').then((m) => m.MyComplaintsComponent),
  },
  // Sidebar pages not built yet land on the dashboard instead of the app-wide login redirect.
  { path: '**', redirectTo: 'dashboard' },
];
