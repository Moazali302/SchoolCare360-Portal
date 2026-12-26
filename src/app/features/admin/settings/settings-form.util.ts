import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Like Validators.required, but spaces alone do not count. */
export function notBlank({ value }: AbstractControl): ValidationErrors | null {
  return String(value ?? '').trim() ? null : { required: true };
}

/** First error of a field the user has touched, ready to show; '' when fine. */
export function fieldError(control: AbstractControl): string {
  const { errors } = control;
  if (!errors || !control.touched) return '';
  if (errors['required']) return 'This field is required.';
  if (errors['email']) return 'Enter a valid email address.';
  if (errors['pakistanPhone']) return 'Enter a Pakistani mobile number, e.g. 0300-1234567.';
  if (errors['maxlength']) return `Use at most ${errors['maxlength'].requiredLength} characters.`;
  if (errors['minlength']) return `Use at least ${errors['minlength'].requiredLength} characters.`;
  if (errors['min'] || errors['max']) return 'This value is out of range.';
  return 'This value is not valid.';
}
