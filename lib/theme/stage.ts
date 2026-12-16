/**
 * Shared constants for the hero "stage": the WebGL scene that renders the
 * Doomsday and Dune worlds (components/theme/stage/*).
 *
 * The figure that walks out of the black sun is positioned and posed from
 * numbers defined here, and the same numbers are written into the shader, so the
 * place the shockwave starts from (the raised hand) always matches the pixels.
 *
 * Units: the stage uses "p units" — the hero's height is 1.0, x = 0 and y = 0
 * are the hero's centre, so y runs from -0.5 (bottom) to +0.5 (top).
 */

/** Where Dune's horizon sits. (Doomsday's follows the logo medallion, see WorldCanvas.) */
export const DUNE_YH = -0.05;

/** Where Dune's sun goes down, as a fraction of the stage width right of centre. */
export const DUNE_SUNSET_X = 0.3;

export const FIG = {
  /** Height at full approach, as a fraction of the stage height. */
  maxHeight: 0.78,
  /** Walking distance, far and near (arbitrary units; only the ratio matters). */
  dFar: 40,
  dNear: 2.2,
  /** Right shoulder, as a fraction of the figure's height. */
  shoulder: [0.162, 0.705] as const,
  armLength: 0.3,
  /** Arm angle at rest (hanging) and fully raised, in radians. */
  armRest: -1.42,
  armUp: 0.8,
};

/** Smooth ease used for the arm raise. Must match `armAng` in the shader. */
export function armAngle(cast: number): number {
  const t = Math.min(Math.max(cast * 1.6, 0), 1);
  const e = 1 - Math.pow(1 - t, 3);
  return FIG.armRest + (FIG.armUp - FIG.armRest) * e;
}

/** Hand position in the figure's own units (height = 1, centred on its x). */
export function handLocal(cast: number): [number, number] {
  const a = armAngle(cast);
  return [FIG.shoulder[0] + FIG.armLength * Math.cos(a), FIG.shoulder[1] + FIG.armLength * Math.sin(a)];
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Where the figure stands for a given amount of approach (0 = far away under
 * the black sun, 1 = close). Perspective: a figure `u` below the horizon is
 * `u * ratio` tall, and walking in at a steady pace shrinks the distance
 * exponentially, so it grows slowly at first and then looms. `yh` is the
 * horizon and `floor` the lowest the feet reach, both in p units.
 */
export function figureGeometry(
  pres: number,
  aspect: number,
  orbX: number,
  wide: boolean,
  yh: number,
  floor: number
): { x: number; feet: number; height: number } {
  const span = yh - floor;
  const k = span * FIG.dNear;
  const dist = FIG.dFar * Math.pow(FIG.dNear / FIG.dFar, pres);
  const u = k / dist;
  const ratio = FIG.maxHeight / span;
  const xNear = wide ? aspect * 0.07 : 0;
  const w = smooth(Math.pow(Math.min(Math.max(pres, 0), 1), 1.5));
  return { x: orbX + (xNear - orbX) * w, feet: yh - u, height: u * ratio };
}

/**
 * Bridge between the WebGL stage and the theme provider, so the shockwave can
 * start from the raised hand and the loop can wait until the hero is on screen.
 */
export const stageBridge: {
  /** The raised hand in viewport pixels, or null when it is not on screen. */
  getHand: (() => { x: number; y: number } | null) | null;
  /**
   * Where Dune's sun sets on the horizon, in viewport pixels (the rift opens
   * along that line), or null when it is not on screen.
   */
  getSunset: (() => { x: number; y: number } | null) | null;
  /** True while at least a quarter of the hero is in view. */
  heroVisible: boolean;
} = {
  getHand: null,
  getSunset: null,
  heroVisible: true,
};
