import { Component } from '@angular/core';
import { StudentPerformanceComponent } from '@app/features/students/student-performance/student-performance';

@Component({
  selector: 'app-parent-dashboard',
  standalone: true,
  imports: [StudentPerformanceComponent],
  template: `<app-student-performance />`,
})
export class ParentDashboardComponent {}
