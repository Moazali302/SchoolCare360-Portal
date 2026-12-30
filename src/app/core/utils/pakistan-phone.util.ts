import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const pakistanMobileValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value = control.value;
  if (!value) return null;
  if (typeof value !== 'string' || !/^[\d\s()+-]+$/.test(value)) {
    return { pakistanPhone: true };
  }

  const normalized = value.replace(/[\s()-]/g, '');
  return /^(?:\+92|0)3\d{9}$/.test(normalized) ? null : { pakistanPhone: true };
};

export function normalizePakistanMobilePhone(value: string): string {
  const normalized = value.replace(/\D/g, '');
  const localNumber = normalized.startsWith('92')
    ? `0${normalized.slice(2)}`
    : normalized;
  return `${localNumber.slice(0, 4)}-${localNumber.slice(4)}`;
}

/** "0300-1234567" → "+923001234567", as teachers' numbers are stored. */
export function toInternationalPhone(value: string): string {
  return `+92${value.replace(/\D/g, '').replace(/^(?:92|0)/, '')}`;
}

/** "0300-1234567" or "+923001234567" */
export const isPakistanMobile = (value: string): boolean =>
  /^(?:\+92|0)3\d{9}$/.test(value.replace(/[\s()-]/g, ''));
