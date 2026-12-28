/** Opens the print dialog, where the page can be saved as a PDF named `fileName`. */
export function printPage(fileName: string): void {
  const title = document.title;
  document.title = fileName;
  window.addEventListener('afterprint', () => (document.title = title), { once: true });
  window.print();
}
