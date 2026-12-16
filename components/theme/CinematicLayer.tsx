import React from "react";

/**
 * The fixed, click-through overlay for the loop's set pieces. It has no state:
 * every animation is keyed off `data-phase` on the parent `.site-theme` wrapper
 * (see theme.css). The scenes themselves are drawn by the hero's WebGL stage
 * (components/theme/stage/); this layer only adds what must sit above the page:
 *
 *   ring      the shockwave's bright leading edge (Doomsday -> Dune)
 *   seam      a line of light along Dune's sunset horizon (Dune -> Doomsday)
 *   edges     the bright edges of the two doors as they open, up and down
 *   flash     a fallback for browsers without View Transitions
 *   captions  subtitle-style lines for each beat, and the year counter
 */
const CinematicLayer = () => (
  <div className="cine" aria-hidden="true">
    <div className="cine-ring" />

    <div className="cine-seam" />
    <div className="cine-rift-edge t" />
    <div className="cine-rift-edge b" />

    <div className="cine-flash" />

    <div className="cine-caption">
      <span className="cap cap-approach">Something is coming.</span>
      <span className="cap cap-cast">All things end.</span>
      <span className="cap cap-dune">The sands remember.</span>
      <span className="cap cap-year" />
      <span className="cap cap-rift">The seam gives way.</span>
    </div>
  </div>
);

export default CinematicLayer;
