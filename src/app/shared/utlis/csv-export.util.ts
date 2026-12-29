export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number;
}

function escapeCell(value: string | number): string {
  // Spreadsheets run text that starts like a formula; the quote keeps it text.
  const isFormula = typeof value === 'string' && /^([=@\t\r]|[+-](?!\d))/.test(value);
  const text = isFormula ? `'${value}` : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Without this mark Excel misreads UTF-8, so "Mon – Sat" or an Urdu name turns into symbols. */
const UTF8_BOM = '\uFEFF';

/** Downloads `rows` as a CSV file in the browser. Pure client-side — no API call. */
export function downloadCsv<T>(fileName: string, columns: CsvColumn<T>[], rows: T[]): void {
  const lines = [
    columns.map((col) => escapeCell(col.header)).join(','),
    ...rows.map((row) => columns.map((col) => escapeCell(col.value(row))).join(',')),
  ];

  const blob = new Blob([UTF8_BOM, lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
