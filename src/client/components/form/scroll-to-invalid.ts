/** A control marked invalid, or a row that stands for one (`data-invalid`). */
const INVALID = '[aria-invalid="true"], [data-invalid="true"]';

const CONTROL = '[aria-invalid="true"]';

/** Long enough for the failed validation to reach the inputs' `aria-invalid`. */
const SETTLE_MS = 80;

/**
 * After a submit that didn't pass: bring the first field with an error into
 * view, so a tall form on a small screen never looks like nothing happened.
 * Keyboards also get focus there; touch screens only scroll (focusing would
 * raise the keyboard over the message).
 */
export const scrollToFirstInvalid = (
  root: Document | Element = document
): void => {
  setTimeout(() => {
    const field = root.querySelector<HTMLElement>(INVALID);

    if (field === null) {
      return;
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    field.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "center",
    });

    if (!window.matchMedia("(pointer: coarse)").matches) {
      const control = field.matches(CONTROL)
        ? field
        : field.querySelector<HTMLElement>(CONTROL);

      control?.focus({ preventScroll: true });
    }
  }, SETTLE_MS);
};
