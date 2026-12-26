import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { DevicePosition } from '@app/core/models/geo.model';
import { CHECK_IN_REASON_MAX_LENGTH, MyAttendance } from '@app/core/models/teacher-attendance.model';
import { LocationService } from '@app/core/services/location.service';
import { TeacherAttendanceService } from '@app/core/services/teacher-attendance.service';
import { ToastService } from '@app/core/services/toast.service';
import { formatTime } from '@app/features/admin/schedules/schedule.utils';
import { CampusMapComponent } from '@app/shared/components/campus-map/campus-map';
import { distanceInMetres, formatDistance, toGeoPoint } from '@app/shared/utlis/geo.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { dayStatusLabel, locationLabel, locationOf } from '@app/shared/utlis/staff-attendance.util';

/** Above this the distance to the campus is only a rough guess. */
const POOR_ACCURACY_M = 100;

/** The teacher's own check-in for today and record of this month. */
@Component({
  selector: 'app-my-attendance',
  standalone: true,
  imports: [DatePipe, CampusMapComponent],
  templateUrl: './my-attendance.component.html',
  styleUrl: './my-attendance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyAttendanceComponent {
  private readonly attendanceService = inject(TeacherAttendanceService);
  private readonly locationService = inject(LocationService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly reasonMaxLength = CHECK_IN_REASON_MAX_LENGTH;
  readonly formatTime = formatTime;
  readonly formatDistance = formatDistance;
  readonly dayStatusLabel = dayStatusLabel;
  readonly locationLabel = locationLabel;
  readonly locationOf = locationOf;

  readonly attendance = signal<MyAttendance | null>(null);
  readonly loadError = signal('');
  /** Found on this device, not sent until the teacher confirms. */
  readonly position = signal<DevicePosition | null>(null);
  readonly reason = signal('');
  readonly isLocating = signal(false);
  readonly isSaving = signal(false);

  readonly campusPoint = computed(() => {
    const campus = this.attendance()?.campus;
    return campus ? toGeoPoint(campus) : null;
  });
  readonly distance = computed(() => {
    const campus = this.campusPoint();
    const position = this.position();
    return campus && position ? distanceInMetres(campus, position) : 0;
  });
  readonly isOutside = computed(() => this.distance() > (this.attendance()?.campus.radius ?? 0));
  readonly isInaccurate = computed(() => (this.position()?.accuracy ?? 0) > POOR_ACCURACY_M);
  readonly canConfirm = computed(
    () => !this.isSaving() && !this.isLocating() && (!this.isOutside() || !!this.reason().trim()),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.attendanceService
      .getMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.attendance.set(data),
        error: (error: unknown) =>
          this.loadError.set(getHttpErrorMessage(error, 'Unable to load your attendance.')),
      });
  }

  async locate(): Promise<void> {
    if (this.isLocating()) return;
    this.isLocating.set(true);
    try {
      this.position.set(await this.locationService.getCurrentPosition());
    } catch (error) {
      this.toaster.error((error as Error).message);
    } finally {
      this.isLocating.set(false);
    }
  }

  cancel(): void {
    this.position.set(null);
    this.reason.set('');
  }

  confirm(): void {
    const position = this.position();
    if (!position || !this.canConfirm()) return;
    this.isSaving.set(true);
    const reason = this.isOutside() ? this.reason().trim() : undefined;

    this.attendanceService
      .markMine({ ...position, reason })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.attendance.set(data);
          this.cancel();
          if (data.status === 'flagged') {
            this.toaster.info('Attendance sent. Your admin will review it because you are outside the campus.');
          } else {
            this.toaster.success('Your attendance is marked for today.');
          }
        },
        // The error interceptor shows the message; it may have been marked on another device.
        error: () => this.load(),
      });
  }
}
