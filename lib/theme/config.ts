/**
 * Theme + cinematic-loop configuration for the public site.
 *
 * The site cycles forever between two worlds:
 *
 *   DOOMSDAY ──(shadow approaches, raises a hand)──▶ DUNE
 *      ▲                                                │
 *      └──(time-lapse, night falls, a rift tears open)──┘
 *
 * Everything you are likely to tune (how long each beat lasts, which YouTube
 * track plays in each world) lives in this file.
 */

export type ThemeId = "vice" | "doomsday" | "dune";

/**
 * Which look the public site wears.
 *
 *   "loop"      Doomsday <-> Dune, forever (the default)
 *   "vice"      the GTA VI / Vice City look, permanently, with its own music
 *   "doomsday"  Doomsday only, no loop
 *   "dune"      Dune only, no loop
 *
 * Change this one word to switch the whole site. Visitors can still preview
 * another world with ?theme=vice | doomsday | dune in the address.
 */
export const SITE_MODE: "loop" | ThemeId = "loop";

/**
 * The beats of the loop. Each one is exposed as `data-phase` on the public
 * wrapper, and the scenes / overlay animate purely from that attribute.
 *
 *  doom       Doomsday at rest. A black sun over a flooded plain.
 *  approach   A hooded figure walks out of the black sun, toward us.
 *  cast       It raises a hand. The hand charges. (ends in the shockwave)
 *  dune       Arrakis. The figure erodes into blown sand.
 *  dune-rest  Arrakis with no arrival effects: where the world rests when the
 *             loop is paused, pinned (?theme=dune) or switched by hand.
 *  timelapse  The sun sets, night falls, twin moons rise.
 *  rift       A seam of light splits the world along the horizon.
 *             (ends in the rift transition, back to Doomsday)
 */
export type Phase = "doom" | "approach" | "cast" | "dune" | "dune-rest" | "timelapse" | "rift";

/** How long each beat lasts, in ms. The loop is ~65s end to end. */
// NOTE: approach / cast / timelapse lengths are mirrored in
// components/theme/stage/WorldCanvas.tsx (APPROACH_S, CAST_RAISE_S, TIMELAPSE_S).
export const TIMING = {
  /** Doomsday at rest the very first time, so visitors see the hero quickly. */
  doomFirst: 7000,
  /** Doomsday at rest on every later lap. */
  doom: 14000,
  approach: 10000,
  /** Raise hand + charge; the shockwave fires when this ends. */
  cast: 2600,
  dune: 16000,
  "dune-rest": 16000,
  timelapse: 10000,
  /** Crack forms; the rift transition fires when this ends. */
  rift: 2400,
  /** When something is in the way (typing in a form), look again after this. */
  retry: 4000,
} as const;

/** Length of the two reveal transitions (kept in sync with theme.css). */
export const TRANSITION_MS = { shockwave: 1700, rift: 1300 } as const;

/** Which world each beat belongs to. */
export const PHASE_THEME: Record<Phase, ThemeId> = {
  doom: "doomsday",
  approach: "doomsday",
  cast: "doomsday",
  dune: "dune",
  "dune-rest": "dune",
  timelapse: "dune",
  rift: "dune",
};

/** The beat a world rests in when the loop is paused or locked. */
export const REST_PHASE: Record<ThemeId, Phase> = {
  doomsday: "doom",
  dune: "dune-rest",
  vice: "doom",
};

export const THEME_META: Record<ThemeId, { label: string; themeColor: string }> = {
  doomsday: { label: "Doomsday", themeColor: "#0C1112" },
  dune: { label: "Dune", themeColor: "#130D08" },
  vice: { label: "Vice", themeColor: "#0D0620" },
};

/** One piece of music: a YouTube video, played audio-only. */
export interface Track {
  /** The 11-character id from the video URL: youtube.com/watch?v=<ID> */
  id: string;
  /** Where in the track to start (seconds) each time the world arrives. */
  start?: number;
  /** Loudness trim for this track, 1 = normal. Use it to balance the worlds. */
  gain?: number;
  /** What it is, so the choice is easy to review or swap. */
  label: string;
}

/**
 * Background music, one track per world, played from a hidden YouTube embed
 * (see components/main/BackgroundMusic.tsx). Both worlds' tracks are kept
 * loaded, so when the world changes they CROSSFADE: the old one swells out as
 * the new one comes in. While the shadow raises its hand the music ducks.
 *
 * All are official uploads, and were checked to be embeddable. Not every video
 * can be: if its owner blocks embedding, the player stays quiet. Other good
 * candidates, ready to paste in:
 *   Doomsday  y9kRZShpHx4  Out of Their Depths (Silvestri)
 *             4Kfa9rMJkpw  Huge Space Crisis (Silvestri)
 *             3sdKaoqdvCw  The Avengers Theme, Doomsday rendition (Silvestri)
 *   Dune      iPypPemhFls  Arrival (Zimmer)     j-xwY8hKxy0  The Sietch (Zimmer)
 *             COELrJTyosw  Only I Will Remain   zzYPIuHi4fA  Worm Ride
 */
export const TRACKS: Record<ThemeId, Track> = {
  doomsday: { id: "gSJeHDlhYls", gain: 0.85, label: "Madvillain (MF DOOM & Madlib): All Caps" },
  dune: { id: "mn5kFTG6gpg", gain: 0.9, label: "Hans Zimmer: Lisan al Gaib (Dune: Part Two)" },
  vice: { id: "0u31qTtS-q8", label: "The GTA VI theme the site shipped with" },
};
