import { flushSync } from "react-dom";

/** Cross-fade the page content on browsers that support it; a plain update everywhere else. */
export function withPageTransition(update) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { update(); return; }
  const transition = document.startViewTransition(() => flushSync(update));
  transition.ready?.catch(() => { /* skipped by a newer one */ });
  transition.finished?.catch(() => {});
}
