import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, Subscription, Subject, catchError, of, switchMap, takeUntil } from 'rxjs';
import { AdmissionsService } from '@app/core/services/admissions.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import {
  StudentClassOption,
  StudentDetail,
  StudentGender,
  StudentStatusOption,
  UpdateStudentPayload,
} from '@app/core/models/student.model';
import { ToastService } from '@app/core/services/toast.service';
import { PasswordFieldComponent } from '@app/shared/components/password-field/password-field';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

/** Adds a student, or edits one when the route has a `studentId`. */
@Component({
  selector: 'app-add-student',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PasswordFieldComponent],
  templateUrl: './add-student.html',
  styleUrl: './add-student.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddStudentComponent implements OnInit, OnDestroy {
  classes: StudentClassOption[] = [];
  statuses: StudentStatusOption[] = [];
  isLoadingClasses = false;
  isLoadingStatuses = false;
  classLoadError = '';
  statusLoadError = '';
  classSearchText = '';
  dobCalendarValue = '';
  isSubmitting = false;
  submitted = false;
  requestError = '';
  /** Null while adding a new student. */
  readonly studentId: string | null;
  private readonly isFromDetail: boolean;
  /** The admission inquiry this student comes from. */
  private readonly inquiryId: number | null;
  isLoadingStudent = false;
  studentLoadError = '';
  hasLogin = true;
  private wantedClassId: string | null = null;
  backendFieldErrors: Record<string, string> = {};

  private readonly fb = new FormBuilder();
  private readonly destroy$ = new Subject<void>();
  private classRequest?: Subscription;
  private statusRequest?: Subscription;
  private saveRequest?: Subscription;
  private studentRequest?: Subscription;
  @ViewChild('dobPicker') private dobPicker?: ElementRef<HTMLInputElement>;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    gender: this.fb.nonNullable.control<StudentGender | ''>('', [Validators.required]),
    dob: ['', [Validators.required, dateOnlyValidator, notFutureDateValidator]],
    cnic: ['', [Validators.pattern(/^(?:\d{13}|\d{5}-\d{7}-\d)$/)]],
    class_id: ['', [Validators.required]],
    roll_no: ['', [Validators.required, Validators.maxLength(50)]],
    admission_date: ['', [Validators.required, dateOnlyValidator]],
    status: this.fb.nonNullable.control('', [Validators.required]),
    monthly_fee: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    discount: this.fb.control<number | null>(0, [Validators.min(0)]),
    address: [''],
    parent_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    parent_phone: ['', [Validators.required, pakistanPhoneValidator]],
    parent_email: ['', [Validators.email, Validators.maxLength(255)]],
  }, { validators: [admissionAfterDobValidator, discountWithinMonthlyFeeValidator] });

  constructor(
    private readonly studentsService: AdminStudentsService,
    private readonly admissionsService: AdmissionsService,
    private readonly toaster: ToastService,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef,
    route: ActivatedRoute,
  ) {
    this.studentId = route.snapshot.paramMap.get('studentId');
    this.isFromDetail = route.snapshot.queryParamMap.get('from') === 'detail';
    this.inquiryId = this.studentId ? null : Number(route.snapshot.queryParamMap.get('inquiry')) || null;
  }

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.backendFieldErrors = {};
      this.requestError = '';
      this.cdr.markForCheck();
    });
    this.loadClasses();
    this.loadStatuses();
    if (this.studentId) this.loadStudent(this.studentId);
    if (this.inquiryId) this.loadInquiry(this.inquiryId);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.classRequest?.unsubscribe();
    this.statusRequest?.unsubscribe();
    this.saveRequest?.unsubscribe();
    this.studentRequest?.unsubscribe();
  }

  get netMonthlyFee(): number | null {
    const monthlyFee = this.form.controls.monthly_fee.value;
    const discount = this.form.controls.discount.value ?? 0;
    return monthlyFee !== null && monthlyFee >= discount ? monthlyFee - discount : null;
  }

  get maxDobDate(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!this.backendFieldErrors[name]
      || (!!control && control.invalid && (control.touched || this.submitted))
      || (name === 'admission_date'
        && this.form.hasError('admissionBeforeDob')
        && (control?.touched || this.submitted || this.form.get('dob')?.touched === true))
      || (name === 'discount'
        && this.form.hasError('discountExceedsMonthlyFee')
        && (control?.touched || this.submitted));
  }

  fieldError(name: string): string {
    if (this.backendFieldErrors[name]) return this.backendFieldErrors[name];

    if (name === 'class_id' && this.classSearchText.trim()) {
      return 'Choose a class from the suggestions so the class ID can be assigned.';
    }

    const control = this.form.get(name);
    if (!control || !this.isInvalid(name)) return '';
    if (control.hasError('required')) return 'This field is required.';
    if (control.hasError('email')) return 'Enter a valid email address.';
    if (control.hasError('minlength')) {
      return name === 'password' ? 'Password must be at least 8 characters.' : 'Enter at least 2 characters.';
    }
    if (control.hasError('maxlength')) return 'This value is too long.';
    if (control.hasError('pattern')) return 'Enter CNIC in XXXXX-XXXXXXX-X or 13-digit format.';
    if (control.hasError('dateOnly')) return 'Enter a valid date.';
    if (control.hasError('futureDate')) return 'Date of birth cannot be in the future.';
    if (control.hasError('pakistanPhone')) {
      return 'Use a Pakistan mobile number, e.g. 03XX-XXXXXXX or +923XXXXXXXXX.';
    }
    if (control.hasError('min')) return 'Enter an amount of zero or more.';
    if (name === 'discount' && this.form.hasError('discountExceedsMonthlyFee')) {
      return 'Discount cannot exceed the monthly fee.';
    }
    if (name === 'admission_date' && this.form.hasError('admissionBeforeDob')) {
      return 'Admission date cannot be before the date of birth.';
    }
    return 'Check this value and try again.';
  }

  classOptionLabel(classOption: StudentClassOption): string {
    return classOption.section ? `${classOption.name} / ${classOption.section}` : classOption.name;
  }

  onClassSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.classSearchText = value;
    const match = this.classes.find(
      (option) => this.classOptionLabel(option).toLocaleLowerCase() === value.trim().toLocaleLowerCase(),
    );
    this.form.controls.class_id.setValue(match?.id ?? '');
    this.form.controls.class_id.markAsTouched();
  }

  onDobInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.dobCalendarValue = normalizeDate(value) ?? '';
  }

  normalizeDobInput(): void {
    const value = this.form.controls.dob.value;
    const normalized = normalizeDate(value);
    if (normalized) {
      this.form.controls.dob.setValue(normalized);
      this.dobCalendarValue = normalized;
    }
  }

  openDobPicker(): void {
    const picker = this.dobPicker?.nativeElement;
    if (!picker) return;
    if (typeof picker.showPicker === 'function') picker.showPicker();
    else picker.click();
  }

  onDobCalendarChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!value) return;
    this.form.controls.dob.setValue(value);
    this.form.controls.dob.markAsTouched();
    this.dobCalendarValue = value;
  }

  loadClasses(): void {
    this.classRequest?.unsubscribe();
    this.isLoadingClasses = true;
    this.classLoadError = '';
    this.classRequest = this.studentsService.getClassOptions().subscribe({
      next: (classes) => {
        this.classes = classes;
        this.selectWantedClass();
        this.isLoadingClasses = false;
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        this.isLoadingClasses = false;
        this.classLoadError = `Unable to load classes: ${getHttpErrorMessage(error)}`;
        this.toaster.error(this.classLoadError);
        this.cdr.markForCheck();
      },
    });
  }

  loadStatuses(): void {
    this.statusRequest?.unsubscribe();
    this.isLoadingStatuses = true;
    this.statusLoadError = '';
    this.statusRequest = this.studentsService.getStudentStatusOptions().subscribe({
      next: (statuses) => {
        this.statuses = statuses;
        this.isLoadingStatuses = false;
        if (!statuses.length) this.statusLoadError = 'No student statuses are available.';
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        this.isLoadingStatuses = false;
        this.statusLoadError = `Unable to load student statuses: ${getHttpErrorMessage(error)}`;
        this.toaster.error(this.statusLoadError);
        this.cdr.markForCheck();
      },
    });
  }

  loadStudent(id: string): void {
    this.isLoadingStudent = true;
    this.studentLoadError = '';
    this.studentRequest = this.studentsService.getStudent(id).subscribe({
      next: ({ data }) => {
        this.isLoadingStudent = false;
        this.fillForm(data);
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        this.isLoadingStudent = false;
        this.studentLoadError = getHttpErrorMessage(error, 'Unable to load this student.');
        this.cdr.markForCheck();
      },
    });
  }

  /** The class field shows a name, so it is filled once the classes are there. */
  private loadInquiry(id: number): void {
    this.studentRequest = this.admissionsService.get(id).subscribe({
      next: (inquiry) => {
        this.form.patchValue({
          name: inquiry.studentName,
          parent_name: inquiry.guardianName,
          parent_phone: inquiry.phone,
        });
        this.wantedClassId = inquiry.classId;
        this.selectWantedClass();
        this.cdr.markForCheck();
      },
      // The error interceptor shows the reason; the form can still be filled in.
      error: () => undefined,
    });
  }

  /** The student is saved by now, so a failure here must not look like one of the form. */
  private closeInquiry(studentId: string): Observable<unknown> {
    return this.inquiryId
      ? this.admissionsService.linkStudent(this.inquiryId, studentId).pipe(catchError(() => of(null)))
      : of(null);
  }

  private selectWantedClass(): void {
    const wanted = this.classes.find(({ id }) => id === this.wantedClassId);
    if (!wanted || this.form.controls.class_id.value) return;
    this.classSearchText = this.classOptionLabel(wanted);
    this.form.controls.class_id.setValue(wanted.id);
  }

  cancel(): void {
    this.leave();
  }

  onSubmit(): void {
    if (this.isSubmitting) return;
    this.submitted = true;
    this.requestError = '';
    this.backendFieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.monthly_fee === null) {
      this.form.controls.monthly_fee.markAsTouched();
      return;
    }

    const payload: Omit<UpdateStudentPayload, 'email'> = {
      name: raw.name.trim(),
      gender: raw.gender as StudentGender,
      dob: normalizeDate(raw.dob) ?? raw.dob,
      class_id: raw.class_id,
      roll_no: raw.roll_no.trim(),
      admission_date: raw.admission_date,
      status: raw.status,
      monthly_fee: raw.monthly_fee,
      discount: raw.discount ?? 0,
      parent_name: raw.parent_name.trim(),
      parent_phone: normalizePakistanPhone(raw.parent_phone),
      ...(raw.cnic.trim() ? { cnic: raw.cnic.replace(/\D/g, '') } : {}),
      ...(raw.address.trim() ? { address: raw.address.trim() } : {}),
      ...(raw.parent_email.trim() ? { parent_email: raw.parent_email.trim() } : {}),
    };

    this.isSubmitting = true;
    this.form.disable({ emitEvent: false });
    const email = raw.email.trim();
    const request$: Observable<unknown> = this.studentId
      ? this.studentsService.updateStudent(this.studentId, { ...payload, ...(email ? { email } : {}) })
      : this.studentsService
          .createStudent({ ...payload, email, password: raw.password })
          .pipe(switchMap(({ data }) => this.closeInquiry(String(data.id))));
    this.saveRequest = request$.subscribe({
      next: () => {
        this.form.controls.password.setValue('', { emitEvent: false });
        this.isSubmitting = false;
        this.toaster.success(
          this.studentId
            ? `${payload.name} updated successfully.`
            : 'Student account created. Login details are being emailed.',
        );
        this.leave();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.form.enable({ emitEvent: false });
        this.backendFieldErrors = extractFieldErrors(error);
        this.requestError = sanitizeErrorMessage(getHttpErrorMessage(error), raw.password);
        this.cdr.markForCheck();
      },
    });
  }

  /** The password is not edited here, and only students with a login have an email. */
  private fillForm(student: StudentDetail): void {
    const { password, email } = this.form.controls;
    password.clearValidators();
    password.updateValueAndValidity();
    if (!student.email) {
      email.clearValidators();
      email.updateValueAndValidity();
    }
    this.hasLogin = !!student.email;
    this.classSearchText = student.class ? this.classOptionLabel(student.class) : '';
    this.dobCalendarValue = student.dob;
    this.form.patchValue({
      email: student.email,
      name: student.name,
      gender: student.gender,
      dob: student.dob,
      cnic: student.cnic ?? '',
      class_id: student.class?.id ?? '',
      roll_no: student.roll_no,
      admission_date: student.admission_date,
      status: student.status,
      monthly_fee: student.monthly_fee,
      discount: student.discount,
      address: student.address ?? '',
      parent_name: student.parent_name,
      parent_phone: student.parent_phone ?? '',
      parent_email: student.parent_email ?? '',
    });
  }

  /** Back to where the form was opened. */
  private leave(): void {
    if (this.studentId && this.isFromDetail) {
      void this.router.navigate(['/admin/students', this.studentId]);
      return;
    }
    if (this.inquiryId) {
      void this.router.navigate(['/admin/admissions']);
      return;
    }
    void this.router.navigate([this.studentId ? '/admin/students/records' : '/admin/students']);
  }
}

const dateOnlyValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (!value) return null;
  return typeof value === 'string' && normalizeDate(value) ? null : { dateOnly: true };
};

const notFutureDateValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  const normalized = typeof value === 'string' ? normalizeDate(value) : null;
  if (!normalized) return null;
  const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return normalized > todayValue ? { futureDate: true } : null;
};

const pakistanPhoneValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (!value) return null;
  const normalized = String(value).replace(/[\s()-]/g, '');
  return /^(?:(?:\+|00)92|0)3\d{9}$/.test(normalized) ? null : { pakistanPhone: true };
};

const admissionAfterDobValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const dob = control.get('dob')?.value;
  const admissionDate = control.get('admission_date')?.value;
  const normalizedDob = typeof dob === 'string' ? normalizeDate(dob) : null;
  const normalizedAdmission = typeof admissionDate === 'string' ? normalizeDate(admissionDate) : null;
  return normalizedDob && normalizedAdmission && normalizedAdmission < normalizedDob
    ? { admissionBeforeDob: true }
    : null;
};

const discountWithinMonthlyFeeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const monthlyFee = control.get('monthly_fee')?.value;
  const discount = control.get('discount')?.value;
  return typeof monthlyFee === 'number' && typeof discount === 'number' && discount > monthlyFee
    ? { discountExceedsMonthlyFee: true }
    : null;
};

function normalizeDate(value: string): string | null {
  const trimmed = value.trim();
  let year: number;
  let month: number;
  let day: number;
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  const localMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (localMatch) {
    day = Number(localMatch[1]);
    month = Number(localMatch[2]);
    year = Number(localMatch[3]);
  } else {
    return null;
  }

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function normalizePakistanPhone(value: string): string {
  const normalized = value.replace(/[\s()-]/g, '');
  if (normalized.startsWith('03')) return `+92${normalized.slice(1)}`;
  if (normalized.startsWith('0092')) return `+${normalized.slice(2)}`;
  return normalized;
}

function extractFieldErrors(error: unknown): Record<string, string> {
  const body = isRecord(error) ? error['error'] : null;
  if (!isRecord(body)) return {};
  const errors = isRecord(body['errors']) ? body['errors'] : isRecord(body['message']) ? body['message'] : null;
  if (!errors) return {};

  const result: Record<string, string> = {};
  for (const [field, value] of Object.entries(errors)) {
    if (typeof value === 'string') result[field] = value;
    else if (Array.isArray(value) && typeof value[0] === 'string') result[field] = value[0];
  }
  return result;
}

function sanitizeErrorMessage(message: string, password: string): string {
  return password ? message.split(password).join('[redacted]') : message;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
