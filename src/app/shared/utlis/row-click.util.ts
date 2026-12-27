/** Buttons and links inside a row keep their own click. */
export function isInteractiveClick(event: Event | null | undefined): boolean {
  const target = event?.target;
  return target instanceof Element && !!target.closest('button, a, input, select, [role="button"]');
}
