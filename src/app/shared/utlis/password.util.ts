/** Leaves out characters that are easily mixed up, such as "0" and "O". */
const CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 25;

export function generatePassword(length = 14): string {
  const randomValues = globalThis.crypto.getRandomValues(new Uint32Array(length));
  return Array.from(randomValues, (value) => CHARACTERS[value % CHARACTERS.length]).join('');
}

/** 0 (empty) to 4 (strong). */
export function passwordStrength(password: string): number {
  if (!password) return 0;
  if (password.length < PASSWORD_MIN_LENGTH) return 1;
  const hasLettersAndNumbers = /[a-z]/i.test(password) && /\d/.test(password);
  const isLongOrMixed = password.length >= 12 || /[^a-z\d]/i.test(password);
  return 2 + Number(hasLettersAndNumbers) + Number(isLongOrMixed);
}
