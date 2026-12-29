/** What the detail pages of a teacher and a student are built from. */
export type Tone = 'green' | 'yellow' | 'red' | 'blue';

export interface DetailField {
  label: string;
  value: string | null | undefined;
  isWide?: boolean;
  /** Shows the value as a badge. */
  tone?: Tone;
  hint?: string;
}

export interface DetailSection {
  title: string;
  subtitle: string;
  icon: string;
  fields: DetailField[];
}
