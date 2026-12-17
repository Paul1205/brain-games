/**
 * `ref={focusOnMount}` focuses an element as soon as it appears. Used instead of `autoFocus`:
 * Preact only sets the `autofocus` attribute, and browsers honour that once per page, so from the
 * second question on, Enter would no longer press "Next".
 */
export function focusOnMount(el: HTMLElement | null): void {
  el?.focus()
}
