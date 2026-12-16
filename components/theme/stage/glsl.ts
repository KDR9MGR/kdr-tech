/**
 * GLSL for the hero stage. Two fragment shaders share one header, one set of
 * noise helpers and one figure (the hooded silhouette):
 *
 *   DOOM_FRAG  a black sun over a flooded plain, misty mountains, the figure
 *              walking out of the eclipse with its reflection
 *   DUNE_FRAG  raking light over wind-skewed dune ridges, a sun that sets, two
 *              moons, and the figure eroding into blown sand
 *
 * Everything is original procedural art. Colours are written in sRGB and
 * converted to linear light by `lin()`, mixed there, then tone-mapped.
 */
import { DUNE_SUNSET_X, DUNE_YH, FIG } from "@/lib/theme/stage";

/** GLSL needs a decimal point on every float literal. */
const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

export const VERT = `
attribute vec2 a;
void main(){ gl_Position = vec4(a, 0.0, 1.0); }
`;

const HEADER = `
precision highp float;
uniform vec2  u_res;     // canvas size in pixels
uniform float u_time;    // seconds
uniform vec2  u_mouse;   // -1..1, eased
uniform vec2  u_orb;     // centre of the logo medallion (p units)
uniform float u_orbR;    // its radius (p units)
uniform vec3  u_fig;     // figure: x, feet y, height (p units)
uniform float u_pres;    // 0..1 how close the figure is
uniform float u_cast;    // 0..1 arm raise + charge
uniform float u_day;     // 0..1 time-lapse progress (0 = golden hour)
uniform float u_burst;   // 0..1 the figure turning to sand (1 = gone)
uniform float u_intro;   // 0..1 fade up from black on first load
uniform float u_yh;      // Doomsday horizon (p units)

#define PI 3.14159265
#define ARM_SX ${f(FIG.shoulder[0])}
#define ARM_SY ${f(FIG.shoulder[1])}
#define ARM_L  ${f(FIG.armLength)}
#define ARM_A0 ${f(FIG.armRest)}
#define ARM_A1 ${f(FIG.armUp)}
`;

const COMMON = `
float sq(float x){ return x*x; }
float hash11(float p){ p = fract(p*.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float vnoise(vec2 p){
  vec2 i = floor(p), fr = fract(p); fr = fr*fr*(3. - 2.*fr);
  float a = hash21(i), b = hash21(i + vec2(1., 0.)), c = hash21(i + vec2(0., 1.)), d = hash21(i + vec2(1., 1.));
  return mix(mix(a, b, fr.x), mix(c, d, fr.x), fr.y);
}
float n1(float x){ float i = floor(x), fr = fract(x); fr = fr*fr*(3. - 2.*fr); return mix(hash11(i), hash11(i + 1.), fr); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + vec2(11.7, 5.3); a *= .5; } return s; }
float fbm3(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 3; i++){ s += a*vnoise(p); p = p*2.03 + vec2(11.7, 5.3); a *= .5; } return s; }
float pw(float x, float y){ return pow(max(x, 1e-4), y); }   // pow(0, y) is NaN on some drivers
vec3 lin(vec3 c){ return pow(max(c, vec3(1e-4)), vec3(2.2)); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.); }

// grade + vignette + grain, shared by both worlds
vec3 finish(vec3 col, vec2 fragUV, vec3 shadowTint, vec3 highTint){
  col = aces(col*1.08);
  col = pow(max(col, vec3(1e-4)), vec3(1./2.2));
  float lum = dot(col, vec3(.30, .59, .11));
  col = mix(col, col*shadowTint + vec3(0., .008, .008), 1. - lum);
  col = mix(col, col*highTint, lum*.6);
  vec2 c = fragUV - .5;
  col *= 1. - dot(c, c)*1.15;
  // just enough grain to hide banding: at 30 frames a second more reads as noise
  col += (hash21(gl_FragCoord.xy + fract(u_time)*173.) - .5)*.012;
  return col*u_intro;
}
`;

/* ------------------------------------------------------------------ figure */

const FIGURE = `
float smin(float a, float b, float k){ float h = clamp(.5 + .5*(b - a)/k, 0., 1.); return mix(b, a, h) - k*h*(1. - h); }
float sdCap(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.); return length(pa - ba*h) - r; }
float sdUCap(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.); return length(pa - ba*h) - mix(ra, rb, h); }

float armAng(float c){ return mix(ARM_A0, ARM_A1, 1. - pw(1. - clamp(c*1.6, 0., 1.), 3.)); }
vec2 handPos(float c){ float a = armAng(c); return vec2(ARM_SX, ARM_SY) + ARM_L*vec2(cos(a), sin(a)); }

// cloak: a tall bell, broad at the hem, narrow at the shoulders
float figBody(vec2 q){
  float y = clamp(q.y, 0., 1.);
  float w = mix(.30, .125, smoothstep(0., .72, y));
  w += .05*exp(-sq((y - .70)/.075));
  w *= 1. - .16*smoothstep(.72, .80, y);
  float sway = (vnoise(vec2(q.y*3.2 - u_time*.35, 4.7)) - .5)*.03*(1. - y);
  float hem = sin(q.x*13. + 1.3 + u_time*.4)*.007*(1. - y);
  float d = abs(q.x + sway) - w + hem;
  d = max(d, q.y - .78);
  d = max(d, -q.y);
  return d;
}
// pointed hood
float figHood(vec2 q){
  float rx = .108*(1. - .52*smoothstep(.87, 1., q.y));
  vec2 e = (q - vec2(0., .858))/vec2(rx, .152);
  return (length(e) - 1.)*.105;
}
float figure(vec2 q, float cst){
  float d = smin(figBody(q), figHood(q), .04);
  float a = armAng(cst);
  vec2 S = vec2(ARM_SX, ARM_SY);
  vec2 H = handPos(cst);
  float da = sdUCap(q, S, H, .05, .02);
  float fo = smoothstep(.12, .55, cst);
  float dh = length(q - H - vec2(cos(a), sin(a))*.01) - .026;
  for (int i = 0; i < 4; i++){
    float fa = a + (float(i) - 1.5)*.36;
    dh = min(dh, sdCap(q, H, H + vec2(cos(fa), sin(fa))*.062*fo, .0065));
  }
  return smin(d, min(da, dh), .025);
}

// The figure lit from the eclipse: near-black cloth, a thin rim on every edge
// that faces the light, two slits for eyes, and the charge gathering in the hand.
void figureShade(vec2 p, vec2 lightPos, float lightK, out vec3 col, out float cov, out vec3 add){
  col = vec3(0.); cov = 0.; add = vec3(0.);
  vec2 q = (p - u_fig.xy)/u_fig.z;
  if (abs(q.x) > .9 || q.y < -.03 || q.y > 1.32) return;
  float px = 1.1/(u_res.y*u_fig.z);
  float d = figure(q, u_cast);
  cov = 1. - smoothstep(-px, px, d);

  vec2 e = vec2(px*1.5, 0.);
  vec2 g = vec2(figure(q + e.xy, u_cast) - figure(q - e.xy, u_cast),
                figure(q + e.yx, u_cast) - figure(q - e.yx, u_cast));
  vec2 n = g/(length(g) + 1e-5);
  vec2 ld = lightPos - p; ld /= length(ld) + 1e-4;
  float rim = exp(-max(-d, 0.)/.011)*pw(dot(n, ld), 1.2);
  vec3 lc = lin(vec3(.40, .97, .66));
  col = lin(vec3(.012, .020, .019)) + lc*rim*lightK;

  // eyes: two slits, only readable once he is close
  vec2 qa = vec2(abs(q.x), q.y);
  float de = sdCap(qa, vec2(.014, .832), vec2(.046, .846), .0026);
  float eyeVis = smoothstep(.12, .38, u_fig.z);
  float eI = eyeVis*(.25 + .9*u_pres + 1.2*u_cast);
  add += lin(vec3(.55, 1., .78))*(exp(-max(de, 0.)*260.)*1.2 + exp(-max(de, 0.)*55.)*.18)*eI*cov;

  // charge gathering in the raised hand
  vec2 H = handPos(u_cast);
  float hd = length(q - H);
  float cc = u_cast*u_cast;
  float fl = .85 + .15*sin(u_time*38.);
  add += lin(vec3(.55, 1., .74))*(exp(-hd*9.)*.9 + exp(-hd*34.)*2.2)*cc*fl;
}
`;

/* ------------------------------------------------------------------ doomsday */

export const DOOM_FRAG = `${HEADER}
#define YH u_yh
${COMMON}
${FIGURE}

float mtn(float x){
  float s = 0., a = 1., fr = 1.;
  for (int i = 0; i < 4; i++){
    float n = n1(x*fr + float(i)*4.7);
    n = 1. - abs(2.*n - 1.);
    s += a*n*n;
    a *= .5; fr *= 2.1;
  }
  return s*.53;
}

vec3 coronaColor(float r){
  vec3 g = lin(vec3(.26, .93, .56));
  vec3 y = lin(vec3(1., .86, .52));
  return mix(g, y, exp(-(r - 1.)*4.2)*.75);
}

// sky, eclipse, mountains: everything above the waterline
vec3 doomWorld(vec2 p){
  vec2 O = u_orb; float R = u_orbR;
  float k = 1. + .9*u_cast + .25*u_pres;

  float t = clamp((p.y - YH)/(.5 - YH), 0., 1.);
  vec3 skyTop = lin(vec3(.028, .044, .050));
  vec3 skyMid = lin(vec3(.062, .108, .106));
  vec3 skyHor = lin(vec3(.135, .265, .235));
  vec3 col = mix(skyHor, skyMid, smoothstep(0., .42, t));
  col = mix(col, skyTop, smoothstep(.28, 1., t));

  vec2 rel = p - O;
  float r = length(rel)/R;
  float ang = atan(rel.y, rel.x);
  float lf = exp(-(max(r, 1.) - 1.)*1.5);
  vec3 cc = coronaColor(max(r, 1.));

  // storm cloud, lit from behind by the eclipse
  vec2 cp = vec2(p.x*.9 - u_time*.004, p.y*2.4);
  float cl = fbm(cp*1.7 + 1.7*fbm(cp*.7 + 3.1));
  cl = smoothstep(.40, .80, cl)*smoothstep(0., .18, t);
  col = mix(col, col*.45, cl*.7);
  col += cc*cl*lf*.30*k;

  // corona: a tight bright inner ring, feathery streamers, a faint wide glow
  float rr = max(r, 1.);
  float inner = exp(-(rr - 1.)*7.5);
  float outer = exp(-(rr - 1.)*1.7);
  float wideg = exp(-(rr - 1.)*.75);
  float streak = fbm(vec2(ang*4.5 + 2., r*.8 - u_time*.015));
  float streak2 = fbm(vec2(ang*11. + 5., r*1.4 - u_time*.02));
  float corona = (inner*1.5 + outer*(.22 + .95*streak)*(.65 + .7*streak2) + wideg*.06)*smoothstep(.98, 1.03, r);
  col += mix(lin(vec3(.26, .93, .56)), lin(vec3(1., .88, .56)), clamp(inner*1.2, 0., 1.))*corona*1.35*k;
  float limb = exp(-sq((r - 1.008)*60.));
  col += lin(vec3(.95, 1., .90))*limb*1.7*k;
  vec2 bp = O + R*vec2(cos(-.50), sin(-.50));
  col += lin(vec3(1., .95, .76))*exp(-length(p - bp)/R*34.)*1.5*k;
  col *= smoothstep(.994, 1., r);                      // the black sun

  float rays = pw(fbm(vec2(ang*6. + 1.7, u_time*.012)), 2.4);
  col += cc*rays*exp(-(max(r, 1.) - 1.)*.9)*.13*k*smoothstep(0., .25, t)*smoothstep(1., 1.06, r);

  // three ranges of mountains, fading into mist
  float mx = p.x - u_mouse.x*.01;
  float h0 = YH + .118*mtn(mx*1.25 + 1.7);
  float h1 = YH + .078*mtn((mx + u_mouse.x*.006)*2.0 + 9.3);
  float h2 = YH + .040*mtn((mx + u_mouse.x*.012)*3.3 + 21.);
  vec3 hz = mix(skyHor, cc*.35, .15);

  float c0 = 1. - smoothstep(0., .0016, p.y - h0);
  vec3 m0 = mix(lin(vec3(.055, .095, .092)), skyHor, .50);
  col = mix(col, m0, c0);
  col += cc*exp(-max(h0 - p.y, 0.)*60.)*c0*lf*.35*k;
  col = mix(col, hz, .22*exp(-sq((p.y - YH - .035)/.10)));

  float c1 = 1. - smoothstep(0., .0016, p.y - h1);
  vec3 m1 = mix(lin(vec3(.030, .054, .054)), skyHor, .32);
  col = mix(col, m1, c1);
  col += cc*exp(-max(h1 - p.y, 0.)*80.)*c1*lf*.18*k;
  col = mix(col, hz, .28*exp(-sq((p.y - YH - .02)/.07)));

  float c2 = 1. - smoothstep(0., .0016, p.y - h2);
  col = mix(col, mix(lin(vec3(.014, .026, .026)), skyHor, .16), c2);

  col = mix(col, col*.12, (1. - smoothstep(.985, 1.02, r))*max(c0, max(c1, c2)));

  float mist = fbm(vec2(p.x*2.0 + u_time*.010, p.y*16.));
  float band = exp(-sq((p.y - YH - .012)/.05));
  col = mix(col, hz*1.25, band*.55*(.4 + .6*mist));
  col += cc*band*mist*lf*.10*k;
  return col;
}

// ripples compress toward the horizon, like real water seen at a grazing angle
float ripple(vec2 p){
  float z = 1./(max(YH - p.y, 0.) + .09);
  return vnoise(vec2(p.x*z*1.2 + u_time*.02, z*6. + u_time*.30)) - .5;
}

// the flooded plain: a dark mirror, rippled, more reflective toward the horizon
vec3 doomWater(vec2 p){
  float f = clamp((YH - p.y)/.42, 0., 1.);
  float rA = fbm3(vec2(p.x*5. + u_time*.015, p.y*38. - u_time*.05)) - .5;
  float rB = ripple(p);
  vec2 pr = vec2(p.x + rA*.05*(.3 + f), 2.*YH - p.y + rB*.010*(.3 + f));
  vec3 refl = doomWorld(pr);
  float fres = mix(.80, .20, f);
  vec3 col = lin(vec3(.005, .011, .011)) + refl*fres;
  float gl = exp(-abs(p.x - u_orb.x)/(u_orbR*(.55 + f*1.5)))*pw(clamp(rB*5. + .1, 0., 1.), 2.)*(1. - f*.5);
  col += lin(vec3(.7, 1., .8))*gl*.55*(1. + u_cast);
  return col;
}

void main(){
  vec2 uv = gl_FragCoord.xy/u_res;
  vec2 p = (gl_FragCoord.xy - .5*u_res)/u_res.y;

  vec3 col = (p.y >= YH) ? doomWorld(p) : doomWater(p);

  float vis = smoothstep(0., .06, u_pres);
  if (vis > 0.){
    float lightK = exp(-(max(length(p - u_orb)/u_orbR, 1.) - 1.)*.55)*1.5*(1. + .9*u_cast);
    vec3 fogc = lin(vec3(.13, .26, .23));
    float fogAmt = (1. - smoothstep(0., .85, u_pres))*.72;

    vec3 fc, fa; float fcov;
    figureShade(p, u_orb, lightK, fc, fcov, fa);
    col = mix(col, mix(fc, fogc, fogAmt), fcov*vis) + fa*vis;

    if (p.y < u_fig.y){
      float rB = ripple(p);
      float rA = fbm3(vec2(p.x*5. + u_time*.015, p.y*38. - u_time*.05)) - .5;
      vec2 pr = vec2(p.x + rA*.03 + rB*.004, 2.*u_fig.y - p.y);
      vec3 rc, ra; float rcov;
      figureShade(pr, u_orb, lightK, rc, rcov, ra);
      float fade = exp(-(u_fig.y - p.y)/(u_fig.z*.55));
      col = mix(col, mix(rc, fogc, fogAmt), rcov*vis*.55*fade) + ra*vis*.4*fade;
    }
  }

  // a charge of light flares across the water as he casts
  col += lin(vec3(.4, 1., .65))*u_cast*u_cast*.05;

  gl_FragColor = vec4(finish(col, uv, vec3(.92, 1., .97), vec3(1.04, 1., .92)), 1.);
}
`;

/* ---------------------------------------------------------------------- dune */

export const DUNE_FRAG = `${HEADER}
#define DYH (${f(DUNE_YH)})
${COMMON}
${FIGURE}

// ridged 1-D noise, skewed by a slow warp: razor crests, soft troughs
float dunes(float x, float seed, float freq){
  x = x*freq + seed*9.37;
  float warp = (n1(x*.45 + 3.1) - .5)*.9;
  float s = 0., a = 1., fr = 1.;
  for (int i = 0; i < 3; i++){
    float n = n1((x + warp)*fr + float(i)*5.2);
    n = max(1. - sqrt(sq(2.*n - 1.) + .03), 0.);
    s += a*n*n;
    a *= .38; fr *= 2.;
  }
  return s*.70;
}

vec3 duneSky(vec2 p, vec2 S, float dayF, float twiF, float nightF, float sunAmt){
  float t = clamp((p.y - DYH)/(.5 - DYH), 0., 1.);
  vec3 hor = mix(lin(vec3(.05, .07, .15)), lin(vec3(.93, .58, .30)), dayF) + twiF*lin(vec3(.50, .10, .16))*.8;
  vec3 mid = mix(mix(lin(vec3(.02, .03, .09)), lin(vec3(.42, .26, .18)), dayF), lin(vec3(.18, .07, .17)), twiF*.7);
  vec3 top = mix(lin(vec3(.008, .012, .04)), lin(vec3(.13, .09, .08)), dayF);
  vec3 col = mix(hor, mid, smoothstep(0., .35, t));
  col = mix(col, top, smoothstep(.25, 1., t));

  float ds = length(p - S);
  float glow = (exp(-ds*5.5)*.34 + exp(-ds*16.)*.6 + exp(-ds*60.)*.8)*sunAmt;
  col += lin(vec3(1., .82, .52))*glow;
  col = mix(col, lin(vec3(1., .97, .86))*3., (1. - smoothstep(.022, .026, ds))*sunAmt);
  col += lin(vec3(.9, .6, .35))*exp(-sq((p.y - DYH)/.05))*.22*dayF;
  return col;
}

vec3 moon(vec3 col, vec2 p, vec2 M, float r, float vis){
  vec2 d = (p - M)/r;
  float l = length(d);
  float cov = 1. - smoothstep(.98, 1.02, l);
  vec3 nrm = vec3(d, sqrt(max(1. - l*l, 0.)));
  float lit = clamp(dot(nrm, normalize(vec3(.9, .35, .45)))*1.1 + .05, 0., 1.);
  float tex = .72 + .28*fbm3(d*3. + M*10.);
  vec3 mc = lin(vec3(.86, .88, .95))*lit*tex*1.25;
  col = mix(col, mc, cov*vis);
  col += lin(vec3(.55, .66, 1.))*exp(-max(l - 1., 0.)*3.)*.16*vis*(1. - cov);
  return col;
}

void main(){
  vec2 uv = gl_FragCoord.xy/u_res;
  float ar = u_res.x/u_res.y;
  vec2 p = (gl_FragCoord.xy - .5*u_res)/u_res.y;

  // the sun slides down to the horizon over the time-lapse
  float day = u_day;
  vec2 S = vec2(ar*mix(.075, ${f(DUNE_SUNSET_X)}, day), mix(.15, DYH - .09, pw(day, 1.45)));
  float se = S.y - DYH;
  float dayF = smoothstep(-.03, .22, se);
  float twiF = exp(-sq((se + .01)/.08));
  float nightF = 1. - smoothstep(-.14, -.02, se);
  float sunK = smoothstep(-.06, .12, se);
  float sunAmt = 1. - smoothstep(.55, 1., day);

  vec3 col = duneSky(p, S, dayF, twiF, nightF, sunAmt);

  // stars, turning slowly about a pole, and two moons rising as night falls
  float starVis = nightF*smoothstep(DYH, DYH + .25, p.y);
  if (starVis > 0.){
    float ca = day*.16, cs = cos(ca), sn = sin(ca);
    vec2 sp = mat2(cs, -sn, sn, cs)*p;
    vec2 sg = sp*90.;
    vec2 id = floor(sg), fr = fract(sg) - .5;
    float h = hash21(id);
    vec2 jit = (vec2(hash21(id + 1.), hash21(id + 2.)) - .5)*.5;
    float star = step(.972, h)*(1. - smoothstep(0., .12 + .1*hash21(id + 3.), length(fr - jit)));
    star *= .6 + .4*sin(u_time*(1. + h*3.) + h*40.);
    col += lin(vec3(.85, .9, 1.))*star*starVis;
  }
  float moonVis = smoothstep(.35, .9, day);
  vec2 M1 = vec2(ar*mix(-.46, -.30, day), mix(DYH - .10, .24, smoothstep(.3, 1., day)));
  col = moon(col, p, M1, .034, moonVis);
  col = moon(col, p, M1 + vec2(ar*.06, .07), .013, moonVis);

  // dunes, far to near
  vec3 hazeCol = duneSky(vec2(p.x, DYH + .02), S, dayF, twiF, nightF, 0.);
  vec3 sunCol = mix(lin(vec3(1., .66, .34)), lin(vec3(1., .86, .62)), dayF)*sunK;
  vec3 amb = mix(lin(vec3(.030, .040, .090)), lin(vec3(.11, .050, .036)), dayF);
  vec3 albedo = lin(vec3(.86, .47, .22));
  vec3 moonCol = lin(vec3(.40, .52, .90));

  for (int i = 0; i < 6; i++){
    float fi = float(i);
    float u = fi/5.;
    float yb = DYH - .44*pw(u, 1.3);
    float A = .026 + .21*pw(u, 1.45);
    float fq = 4.4 - 2.6*u;
    float xs = p.x - u_mouse.x*(.004 + .016*u);
    float sd = fi*1.7 + .3;
    float h = yb + A*dunes(xs, sd, fq);
    float e = .018;
    float dh = (dunes(xs + e, sd, fq) - dunes(xs - e, sd, fq))*A/(2.*e);
    vec2 n = normalize(vec2(-clamp(dh, -1.1, 1.1), 1.));
    vec2 Ls = normalize(vec2(S.x - xs, max(S.y - h, 0.)*.45 + .04));
    float lam0 = smoothstep(-.10, .60, dot(n, Ls));
    // the flank is shaded near the crest and relaxes to a mid tone below it
    float lam = mix(lam0, .30 + .30*lam0, smoothstep(0., 1., clamp((h - p.y)/(A*1.3 + .03), 0., 1.)));
    float mlam = clamp(dot(n, normalize(vec2(-.55, .8))), 0., 1.);

    float cover = 1. - smoothstep(0., .0014 + .0012*u, p.y - h);
    vec3 lit = amb + sunCol*pw(lam, 1.1)*1.55 + moonCol*mlam*nightF*.18;
    vec3 c = albedo*lit;
    float rip = vnoise(vec2(xs*(20. + 10.*u), (p.y - h)*(120. + 80.*u)));
    c *= .94 + .10*rip;
    c *= mix(1., .66, clamp((h - p.y)/(A + .02), 0., 1.));
    c += sunCol*exp(-max(h - p.y, 0.)*220.)*step(p.y, h)*lam*.9;
    c = mix(c, hazeCol, .88*pw(1. - u, 2.2));
    col = mix(col, c, cover);

    // sand lifting off the crest
    if (i >= 2){
      float above = max(p.y - h, 0.);
      float veil = exp(-above*30.)*(1. - cover)*(.5 + .5*vnoise(vec2(xs*9. - u_time*(.5 + u), p.y*34.)));
      col += sunCol*veil*lam*.30;
    }
  }

  // the figure, turning to sand
  if (u_burst < 1.){
    vec2 q = (p - u_fig.xy)/u_fig.z;
    if (abs(q.x) < 1.2 && q.y > -.05 && q.y < 1.35){
      float t = u_burst;
      float px = 1.1/(u_res.y*u_fig.z);
      float d0 = figure(q, 1.);
      float cov0 = 1. - smoothstep(-px, px, d0);
      float nz = vnoise(q*vec2(9., 13.) + 2.3)*.6 + vnoise(q*vec2(28., 40.))*.4;
      float front = mix(-.55, 1.35, t) + q.x*.45;
      float keep = smoothstep(front - .08, front + .08, nz);
      vec3 body = mix(lin(vec3(.015, .012, .010)), albedo*(amb + sunCol*.9), smoothstep(0., .5, t));
      col = mix(col, body, cov0*keep);

      vec2 off = vec2(1.6, .25)*t*t;
      float d1 = figure(q - off, 1.);
      float gr = hash21(floor(gl_FragCoord.xy*.5));
      float plume = (1. - smoothstep(-.01, .01, d1))*step(gr, .6*(1. - t))*smoothstep(0., .15, t)*(1. - keep);
      col = mix(col, albedo*(amb + sunCol*1.1)*1.2, plume);
    }
  }

  gl_FragColor = vec4(finish(col, uv, vec3(1.02, .98, .94), vec3(1.05, 1., .90)), 1.);
}
`;
