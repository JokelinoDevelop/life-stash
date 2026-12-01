/**
 * The launch screen (`#launch` in index.html) covers the app from the first
 * paint until the first page is ready, so launching shows one steady frame
 * instead of a blank screen, a generic skeleton and then the page. These
 * helpers take it away once, and let work wait until it's gone.
 */

const FADE_MS = 120;

let finished = false;
const waiting = new Set<() => void>();

/** Fade the launch screen out and run whatever waited for it. Safe to call more than once. */
export const finishLaunch = (): void => {
  if (finished) {
    return;
  }

  finished = true;
  const screen = document.querySelector<HTMLElement>("#launch");

  if (screen !== null) {
    screen.dataset.leaving = "";
    setTimeout(() => {
      screen.remove();
    }, FADE_MS);
  }

  for (const run of waiting) {
    run();
  }

  waiting.clear();
};

/** Do `run` once the launch screen has gone (now, if it already has). */
export const whenLaunched = (run: () => void): (() => void) => {
  if (finished) {
    run();

    return () => {
      // Already ran.
    };
  }

  waiting.add(run);

  return () => {
    waiting.delete(run);
  };
};
