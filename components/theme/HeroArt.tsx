"use client";

import React from "react";
import { ViceHeroBackdrop, ViceSun } from "@/components/main/ViceScene";
import { useTheme } from "./ThemeProvider";
import WorldCanvas from "./stage/WorldCanvas";

/**
 * The hero's full-bleed scene for whichever world is active.
 * Doomsday and Dune share one WebGL canvas (so the world can change without the
 * scene being torn down); the GTA look keeps its original SVG artwork.
 */
export const HeroBackdrop = () => {
  const { theme } = useTheme();
  if (theme === "vice") return <ViceHeroBackdrop />;
  return <WorldCanvas />;
};

/** 96 graduated ticks, every 8th longer: a dial, not decoration. */
const ticks = Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * Math.PI * 2;
  const long = i % 8 === 0;
  const r1 = long ? 168 : 174;
  const r2 = 182;
  return {
    x1: +(200 + Math.cos(a) * r1).toFixed(2),
    y1: +(200 + Math.sin(a) * r1).toFixed(2),
    x2: +(200 + Math.cos(a) * r2).toFixed(2),
    y2: +(200 + Math.sin(a) * r2).toFixed(2),
    long,
  };
});

/**
 * The ring that frames the logo medallion in the hero's right-hand column:
 * hairline circles, a graduated dial and one small bead travelling the rim.
 * Colour comes entirely from the theme tokens.
 */
const Dial = ({ className }: { className: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" aria-hidden="true" focusable="false">
    <circle cx="200" cy="200" r="196" className="dial-line" strokeWidth="1" />
    <circle cx="200" cy="200" r="154" className="dial-line faint" strokeWidth="1" />
    <g className="dial-ticks">
      {ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className={`dial-line${t.long ? "" : " faint"}`} strokeWidth={t.long ? 1.4 : 1} />
      ))}
    </g>
    <g className="dial-orbit">
      <circle cx="200" cy="4" r="3.2" className="dial-bead" />
    </g>
  </svg>
);

/** The dial around the logo badge. (GTA keeps its striped sun.) */
export const HeroOrb = ({ className = "absolute inset-0 w-full h-full" }: { className?: string }) => {
  const { theme } = useTheme();
  if (theme === "vice") return <ViceSun className={`${className} vice-sun-pulse`} />;
  return <Dial className={className} />;
};
