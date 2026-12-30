import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { StudentListItem } from '@app/core/models/student.model';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { FamiliesService } from '@app/core/services/families.service';
import { ToastService } from '@app/core/services/toast.service';
import { isPakistanMobile, toInternationalPhone } from '@app/core/utils/pakistan-phone.util';
import { createAction } from '@app/shared/utlis/action.util';
import { debounced } from '@app/shared/utlis/debounced.util';
import { classLabel } from '../../schedules/schedule.utils';

interface Child {
  id: string;
  name: string;
  /** "8-A, roll 12" */
  note: string;
}

const toChild = (student: StudentListItem): Child => {
  const className = student.class?.name ?? student.class_name;
  const section = student.class?.section ?? student.section;
  return {
    id: String(student.id),
    name: student.name ?? student.student_name ?? 'Student',
    note: [
      className && classLabel(className, section),
      student.roll_no && `roll ${student.roll_no}`,
    ]
      .filter(Boolean)
      .join(', '),
  };
};

/** Adds a family, or edits one when the route has an `id`. */
@Component({
  selector: 'app-family-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './family-form.html',
  styleUrl: './family-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FamilyFormComponent {
  private readonly familiesService = inject(FamiliesService);
  private readonly studentsService = inject(AdminStudentsService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);

  /** Null while adding a new family. */
  readonly familyId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  readonly backLink = this.familyId ? ['/admin/families', this.familyId] : ['/admin/families'];

  readonly guardianName = signal('');
  readonly phone = signal('');
  readonly address = signal('');
  readonly children = signal<Child[]>([]);
  readonly searchText = signal('');
  private readonly search = debounced(this.searchText);
  /** The first students that match; null while nothing is typed. */
  readonly matches = toSignal(
    toObservable(this.search).pipe(
      switchMap((search) =>
        search
          ? this.studentsService
              .getStudents({
                search,
                status: 'active',
                class_id: '',
                sortBy: 'name',
                sortOrder: 'ASC',
                page: 1,
                limit: 8,
              })
              .pipe(
                map(({ data }) => data.items.map(toChild)),
                catchError(() => of(null)),
              )
          : of(null),
      ),
    ),
    { initialValue: null },
  );
  readonly choices = computed(() => {
    const chosen = new Set(this.children().map(({ id }) => id));
    return this.matches()?.filter(({ id }) => !chosen.has(id)) ?? null;
  });
  readonly loading = createAction();
  readonly saving = createAction();

  /** What still has to be filled in; empty when the family can be saved. */
  readonly problem = computed(() => {
    if (this.guardianName().trim().length < 2) return 'Enter the name of the parent.';
    if (!isPakistanMobile(this.phone())) return 'Enter a mobile number, such as 0300-1234567.';
    if (!this.children().length) return 'Add at least one child.';
    return '';
  });

  constructor() {
    if (this.familyId) {
      this.loading.run(this.familiesService.get(this.familyId), (family) => {
        this.guardianName.set(family.guardianName);
        this.phone.set(family.phone);
        this.address.set(family.address ?? '');
        this.children.set(
          family.children.map(({ id, name, className, rollNo }) => ({
            id,
            name,
            note: [className, `roll ${rollNo}`].filter(Boolean).join(', '),
          })),
        );
      });
    }
  }

  add(child: Child): void {
    this.children.update((children) => [...children, child]);
    this.searchText.set('');
  }

  remove(id: string): void {
    this.children.update((children) => children.filter((child) => child.id !== id));
  }

  save(): void {
    if (this.problem() || this.loading.isBusy()) return;
    const payload = {
      guardianName: this.guardianName().trim(),
      phone: toInternationalPhone(this.phone()),
      address: this.address().trim(),
      studentIds: this.children().map(({ id }) => id),
    };
    this.saving.run(
      this.familyId
        ? this.familiesService.update(this.familyId, payload)
        : this.familiesService.create(payload),
      ({ id }) => {
        this.toaster.success('Family saved.');
        void this.router.navigate(['/admin/families', id]);
      },
    );
  }
}
