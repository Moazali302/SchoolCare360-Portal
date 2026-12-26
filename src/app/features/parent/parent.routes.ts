import { Routes } from '@angular/router';
import { ParentDashboardComponent } from './pages/dashboard/parent-dashboard.component';
import { RecipientAnnouncementsComponent } from '../announcements/recipient-announcements';

export const parentRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: ParentDashboardComponent, data: { viewer: 'student' } },
  {
    path: 'announcements',
    component: RecipientAnnouncementsComponent,
    data: { announcementTargets: ['students', 'parents'] },
  },
  {
    path: 'complaints',
    loadComponent: () =>
      import('../complaints/my-complaints').then((m) => m.MyComplaintsComponent),
  },
  // Sidebar pages not built yet land on the dashboard instead of the app-wide login redirect.
  { path: '**', redirectTo: 'dashboard' },
];
