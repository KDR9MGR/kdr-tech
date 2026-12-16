"use client";

import "./theme.css";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  PHASE_THEME,
  REST_PHASE,
  SITE_MODE,
  THEME_META,
  TIMING,
  type Phase,
  type ThemeId,
} from "@/lib/theme/config";
import { stageBridge } from "@/lib/theme/stage";
import {
  prefersReducedMotion,
  runThemeTransition,
  type TransitionKind,
} from "@/lib/theme/transition";
import CinematicLayer from "./CinematicLayer";
import ThemeControl from "./ThemeControl";

/**
 * Owns the Doomsday <-> Dune loop for the public site.
 *
 *  - Renders the `.site-theme` wrapper carrying `data-theme` and `data-phase`;
 *    every colour, scene and effect is driven from those two attributes.
 *  - Walks the phases on a timer (see lib/theme/config.ts), pausing while the
 *    tab is hidden and holding off while the visitor is typing in a form or has
 *    scrolled the hero out of view (the story only plays where it can be seen).
 *  - Fires the two reveal transitions (lib/theme/transition.ts).
 *  - Visitors who prefer reduced motion get no automatic loop: the site sits in
 *    Doomsday and the control button switches worlds instantly.
 *
 * The server always renders Doomsday at rest, so first paint needs no script
 * and cannot mismatch. `?theme=dune|doomsday|vice` pins a world (handy for
 * sharing a link to one look) and `?cycle=off` stops the loop.
 */

type ThemeContextValue = {
  theme: ThemeId;
  phase: Phase;
  auto: boolean;
  reduced: boolean;
  toggleAuto: () => void;
  /** Jump to the next beat now (or switch worlds, when the loop is paused). */
  skip: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: "doomsday",
  phase: "doom",
  auto: false,
  reduced: false,
  toggleAuto: () => {},
  skip: () => {},
});

export const useTheme = () => useContext(ThemeContext);

const isTheme = (v: string | null): v is ThemeId => v === "vice" || v === "doomsday" || v === "dune";

/** Something the visitor is doing that a theme change should not interrupt. */
function visitorIsBusy(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (el?.matches?.('input, textarea, select, [contenteditable="true"]')) return true;
  return !!document.querySelector('[role="dialog"], [aria-modal="true"]');
}

/** Viewport position of the figure's raised hand — the shockwave starts there. */
function handOrigin(): { x: number; y: number } | undefined {
  return stageBridge.getHand?.() ?? undefined;
}

/** When the site is locked to one look in lib/theme/config.ts there is no loop. */
const LOCKED = SITE_MODE !== "loop";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>(LOCKED ? (SITE_MODE as ThemeId) : "doomsday");
  const [phase, setPhase] = useState<Phase>(LOCKED ? REST_PHASE[SITE_MODE as ThemeId] : "doom");
  const [auto, setAuto] = useState(!LOCKED);
  const [reduced, setReduced] = useState(false);
  const [lap, setLap] = useState(0);
  const [retry, setRetry] = useState(0);

  const phaseRef = useRef<Phase>(LOCKED ? REST_PHASE[SITE_MODE as ThemeId] : "doom");
  const themeRef = useRef<ThemeId>(LOCKED ? (SITE_MODE as ThemeId) : "doomsday");
  const transitioning = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  // Reduced motion + pinned-world links, read once after hydration.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setReduced(mq.matches);
      if (mq.matches) setAuto(false);
    };
    apply();
    mq.addEventListener("change", apply);

    const q = new URLSearchParams(window.location.search);
    const pinned = q.get("theme");
    if (isTheme(pinned)) {
      setTheme(pinned);
      setPhase(REST_PHASE[pinned]);
      setAuto(false);
    } else if (q.get("cycle") === "off") {
      setAuto(false);
    }
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Mirror the theme onto <html> (scrollbar, overscroll, browser chrome).
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", THEME_META[theme].themeColor);
  }, [theme]);
  useEffect(
    () => () => {
      delete document.documentElement.dataset.theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0D0620");
    },
    []
  );

  // The rift seam lies on Dune's horizon, so keep it there while it shows,
  // even if the page is scrolled. Off screen, it falls back to the middle.
  useEffect(() => {
    if (phase !== "timelapse" && phase !== "rift") return;
    const place = () => {
      const sun = stageBridge.getSunset?.();
      const { style } = document.documentElement;
      style.setProperty("--hz-x", sun ? `${sun.x}px` : "50vw");
      style.setProperty("--hz-y", sun ? `${sun.y}px` : "50vh");
    };
    place();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [phase]);

  /**
   * Swap worlds under a cinematic reveal. `landOn` is the beat the new world
   * starts in: the loop lands on `dune` / `doom` (arrival effects play), while
   * a manual switch lands on the calm resting beat.
   */
  const strike = useCallback(async (kind: TransitionKind, to: ThemeId, landOn: Phase = REST_PHASE[to]) => {
    if (transitioning.current) return;
    transitioning.current = true;
    // Shockwave: from the raised hand. Rift: from Dune's horizon.
    const origin = kind === "shockwave" ? handOrigin() : stageBridge.getSunset?.() ?? undefined;
    const swap = () => {
      document.documentElement.dataset.theme = to;
      // Synchronous, so the browser captures the new world inside the transition.
      flushSync(() => {
        setTheme(to);
        setPhase(landOn);
        if (to === "doomsday") setLap((n) => n + 1);
      });
    };
    try {
      await runThemeTransition(kind, swap, origin);
    } finally {
      transitioning.current = false;
    }
  }, []);

  /** Move to the next beat of the loop. */
  const advance = useCallback(
    (force = false) => {
      if (transitioning.current) return;
      switch (phaseRef.current) {
        case "doom":
          if (!force && (visitorIsBusy() || !stageBridge.heroVisible)) {
            setRetry((n) => n + 1);
            return;
          }
          setRetry(0);
          setPhase("approach");
          return;
        case "approach":
          setPhase("cast");
          return;
        case "cast":
          void strike("shockwave", "dune", "dune");
          return;
        case "dune":
        case "dune-rest":
          if (!force && !stageBridge.heroVisible) {
            setRetry((n) => n + 1);
            return;
          }
          setRetry(0);
          setPhase("timelapse");
          return;
        case "timelapse":
          setPhase("rift");
          return;
        case "rift":
          void strike("rift", "doomsday", "doom");
          return;
      }
    },
    [strike]
  );
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  // The metronome: one timer per beat, frozen while the tab is hidden.
  const dwell =
    retry > 0
      ? TIMING.retry
      : phase === "doom"
        ? lap === 0
          ? TIMING.doomFirst
          : TIMING.doom
        : TIMING[phase];
  useEffect(() => {
    if (!auto) return;
    let remaining: number = dwell;
    let startedAt = 0;
    let timer: number | undefined;
    let armed = false;
    const arm = () => {
      if (armed) return;
      armed = true;
      startedAt = performance.now();
      timer = window.setTimeout(() => advanceRef.current(), remaining);
    };
    const disarm = () => {
      if (!armed) return;
      armed = false;
      window.clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - startedAt));
    };
    const onVisibility = () => (document.hidden ? disarm() : arm());
    if (!document.hidden) arm();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [auto, phase, dwell, retry, lap]);

  // Pausing mid-scene settles the world back to its resting beat.
  useEffect(() => {
    if (auto || transitioning.current) return;
    setPhase((p) => REST_PHASE[PHASE_THEME[p]]);
  }, [auto]);

  const toggleAuto = useCallback(() => {
    if (prefersReducedMotion()) return;
    setAuto((a) => !a);
  }, []);

  const skip = useCallback(() => {
    if (transitioning.current) return;
    if (auto && !prefersReducedMotion()) {
      advance(true);
      return;
    }
    // Paused or reduced motion: switch worlds directly.
    const to: ThemeId = themeRef.current === "dune" ? "doomsday" : "dune";
    if (prefersReducedMotion()) {
      document.documentElement.dataset.theme = to;
      setTheme(to);
      setPhase(REST_PHASE[to]);
    } else {
      void strike(to === "dune" ? "shockwave" : "rift", to);
    }
  }, [auto, advance, strike]);

  // Development only: jump straight to a beat (used for screenshots / tuning).
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as Record<string, unknown>).__dunesday = {
      setPhase: (p: Phase) => {
        const to = PHASE_THEME[p];
        document.documentElement.dataset.theme = to;
        setAuto(false);
        setTheme(to);
        setPhase(p);
      },
      strike,
    };
  }, [strike]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, phase, auto, reduced, toggleAuto, skip }),
    [theme, phase, auto, reduced, toggleAuto, skip]
  );

  return (
    <ThemeContext.Provider value={value}>
      <div
        className="site-theme"
        data-theme={theme}
        data-phase={phase}
        data-auto={auto ? "on" : "off"}
      >
        {children}
        <CinematicLayer />
        {!LOCKED && <ThemeControl />}
      </div>
    </ThemeContext.Provider>
  );
}
