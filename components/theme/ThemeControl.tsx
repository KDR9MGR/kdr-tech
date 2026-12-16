"use client";

import React from "react";
import { Pause, Play, SkipForward } from "lucide-react";
import { THEME_META } from "@/lib/theme/config";
import { useTheme } from "./ThemeProvider";

/**
 * Small pill next to the music button: shows which world you are in, pauses or
 * resumes the automatic loop, and skips to the next scene. Visitors who prefer
 * reduced motion get no automatic loop, so for them the pill is just a button
 * that switches worlds.
 */
export default function ThemeControl() {
  const { theme, auto, reduced, toggleAuto, skip } = useTheme();
  const other = theme === "dune" ? "Doomsday" : "Dune";

  const btn =
    "flex h-9 w-9 items-center justify-center rounded-full text-theme-haze transition-colors hover:bg-theme-accent/15 hover:text-theme-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-accent";

  return (
    <div
      role="group"
      aria-label="Site theme"
      className="fixed bottom-6 left-[4.75rem] z-[100] flex h-12 items-center rounded-full border border-theme-line bg-theme-card/90 px-1.5 backdrop-blur"
    >
      {!reduced && (
        <button
          type="button"
          onClick={toggleAuto}
          aria-pressed={auto}
          aria-label={auto ? "Pause the theme cycle" : "Resume the theme cycle"}
          title={auto ? "Pause the theme cycle" : "Resume the theme cycle"}
          className={btn}
        >
          {auto ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}

      <span
        aria-live="polite"
        className="flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-theme-haze select-none"
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full bg-theme-accent ${auto ? "motion-safe:animate-pulse" : "opacity-60"}`}
        />
        {THEME_META[theme].label}
      </span>

      <button
        type="button"
        onClick={skip}
        aria-label={auto && !reduced ? "Skip to the next scene" : `Switch to ${other}`}
        title={auto && !reduced ? "Skip to the next scene" : `Switch to ${other}`}
        className={btn}
      >
        <SkipForward className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
