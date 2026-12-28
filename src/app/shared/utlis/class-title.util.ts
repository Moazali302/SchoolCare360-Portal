/** "8-A" → "Class 8-A"; some schools already have the word in the name. */
export const classTitle = (name: string): string =>
  /^class\b/i.test(name) ? name : `Class ${name}`;
