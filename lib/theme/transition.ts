/**
 * The two "reveal" transitions of the loop, built on the View Transitions
 * API: the whole page is snapshotted, the theme is swapped underneath, and the
 * new world is revealed through a clip-path animated by components/theme/theme.css.
 *
 *   shockwave  a circle expanding from the shadow's raised hand
 *   rift       two doors opening up and down from the horizon seam
 *
 * Browsers without the API (or visitors who prefer reduced motion) get a
 * short full-screen flash with the swap hidden behind it, or an instant swap.
 */

export type TransitionKind = "shockwave" | "rift";

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};
type StartViewTransition = (cb: () => void | Promise<void>) => ViewTransitionLike;

const FLASH_SWAP_MS = 260;
const FLASH_TOTAL_MS = 1000;

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function supportsViewTransitions(): boolean {
  return typeof document !== "undefined" && typeof (document as unknown as { startViewTransition?: unknown }).startViewTransition === "function";
}

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/**
 * Run `swap` (which must update the DOM synchronously) under a cinematic
 * transition. Resolves when the transition has finished.
 */
export async function runThemeTransition(
  kind: TransitionKind,
  swap: () => void,
  origin?: { x: number; y: number }
): Promise<void> {
  const root = document.documentElement;

  if (prefersReducedMotion()) {
    swap();
    return;
  }

  if (!supportsViewTransitions()) {
    root.dataset.vtFallback = kind;
    await wait(FLASH_SWAP_MS);
    swap();
    await wait(FLASH_TOTAL_MS - FLASH_SWAP_MS);
    delete root.dataset.vtFallback;
    return;
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = origin?.x ?? w / 2;
  const y = origin?.y ?? h / 2;
  // Radius that reaches the farthest corner, so the circle always covers the page.
  const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${r}px`);
  root.dataset.vt = kind;

  const start = (document as unknown as { startViewTransition: StartViewTransition }).startViewTransition.bind(document);
  let transition: ViewTransitionLike;
  try {
    transition = start(() => {
      swap();
    });
  } catch {
    delete root.dataset.vt;
    swap();
    return;
  }

  // Live elements (the shock ring, the rift edges) start with the reveal, not
  // before it, so they stay locked to the clip-path.
  transition.ready.then(() => (root.dataset.vtRun = "1")).catch(() => {});
  try {
    await transition.finished;
  } catch {
    // skipped (hidden tab etc.) — the swap callback has still run
  } finally {
    delete root.dataset.vt;
    delete root.dataset.vtRun;
  }
}
