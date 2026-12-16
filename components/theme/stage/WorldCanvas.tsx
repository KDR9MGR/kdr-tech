"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTheme } from "../ThemeProvider";
import type { Phase } from "@/lib/theme/config";
import { DUNE_SUNSET_X, DUNE_YH, figureGeometry, handLocal, stageBridge } from "@/lib/theme/stage";
import { DOOM_FRAG, DUNE_FRAG, VERT } from "./glsl";

/**
 * The hero's living backdrop for the Doomsday and Dune worlds: one WebGL canvas
 * running a fragment shader per world (see ./glsl.ts).
 *
 * The loop's phases drive a handful of uniforms:
 *   approach  `pres` 0 -> 1   the figure walks out of the black sun toward us
 *   cast      `cast` 0 -> 1   the arm rises and the hand charges
 *   dune      `burst` 0 -> 1  the figure erodes into blown sand
 *   timelapse `day` 0 -> 1    the sun sets, stars and two moons come out
 *
 * It shares the GPU with whatever else the visitor is doing (a film on a second
 * screen, say), so it keeps its appetite small: it draws only while the hero is
 * on screen and the tab is visible, at a capped frame rate and resolution, and
 * it scales the resolution down further if the GPU is struggling. It falls back
 * to a painted poster (CSS, see theme.css) when WebGL is unavailable.
 */

type ProgramInfo = {
  program: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
};

const UNIFORMS = [
  "u_res",
  "u_time",
  "u_mouse",
  "u_orb",
  "u_orbR",
  "u_fig",
  "u_pres",
  "u_cast",
  "u_day",
  "u_burst",
  "u_intro",
  "u_yh",
] as const;

const APPROACH_S = 10; // keep in step with TIMING.approach in lib/theme/config.ts
const CAST_RAISE_S = 2.2;
const BURST_S = 2.8;
const TIMELAPSE_S = 10;

/** Frames a second, however fast the display refreshes. */
const FPS = 30;

/**
 * Most pixels ever shaded per frame (CSS scales the canvas up to fit). Much
 * below this and a 1080p screen shows it as soft and grainy.
 */
const MAX_PIXELS_WIDE = 1.7e6;
const MAX_PIXELS_SMALL = 0.8e6;
/** How far a struggling GPU may scale the capped size down. */
const MIN_QUALITY = 0.7;

/** A frame slower than this (ms) lowers the resolution; faster raises it again. */
const SLOW_FRAME_MS = 12;
const FAST_FRAME_MS = 5;

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const damp = (cur: number, target: number, rate: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-rate * dt));

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("[stage] shader failed to compile:\n" + gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function link(gl: WebGLRenderingContext, fragSrc: string): ProgramInfo | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("[stage] program failed to link:\n" + gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const u: ProgramInfo["u"] = {};
  for (const name of UNIFORMS) u[name] = gl.getUniformLocation(program, name);
  return { program, u };
}

export default function WorldCanvas() {
  const { theme, phase, reduced } = useTheme();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // What the draw loop reads. Kept in refs so a phase change never rebuilds GL.
  const live = useRef<{ theme: string; phase: Phase; since: number; reduced: boolean }>({
    theme,
    phase,
    since: 0,
    reduced,
  });
  const state = useRef({ pres: 0, cast: 0, day: 0, burst: 1, intro: 0 });
  const drawNow = useRef<null | (() => void)>(null);

  // Phase changes land here synchronously, so the very first frame of a new
  // world is already painted when the view transition photographs it.
  useLayoutEffect(() => {
    const L = live.current;
    L.theme = theme;
    L.phase = phase;
    L.reduced = reduced;
    L.since = performance.now();
    const S = state.current;
    if (phase === "doom" || phase === "dune-rest") {
      S.pres = 0;
      S.cast = 0;
    }
    if (phase === "cast") S.pres = 1;
    if (phase === "dune") {
      S.pres = 1;
      S.cast = 1;
    }
    drawNow.current?.();
  }, [theme, phase, reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
    }) as WebGLRenderingContext | null;
    if (!gl) {
      setFailed(true);
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      // Dev only: lets the console run debug variants of the shaders.
      (window as unknown as Record<string, unknown>).__stageGlsl = { VERT, DOOM_FRAG, DUNE_FRAG };
    }

    const programs: Record<"doomsday" | "dune", ProgramInfo | null> = {
      doomsday: link(gl, DOOM_FRAG),
      dune: link(gl, DUNE_FRAG),
    };
    if (!programs.doomsday || !programs.dune) {
      setFailed(true);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // ------------------------------------------------------------- layout
    const layout = { W: 1, H: 1, orbX: 0.2, orbY: 0.08, orbR: 0.12, ar: 1.6, wide: true, yh: -0.08, floor: -0.48 };
    let quality = 1;
    let t0 = performance.now();
    let mouseX = 0;
    let mouseTX = 0;
    let lastMs = t0;
    let frames = 0;
    let slow = 0;
    let fast = 0;
    let resize = false;
    let raf = 0;
    let visible = true;
    let running = false;
    const pixel = new Uint8Array(4);
    // Reading a pixel back is the one call that really waits for the GPU:
    // browsers turn gl.finish() into a plain flush, which returns at once.
    const waitForGpu = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);

    const measure = () => {
      const cr = canvas.getBoundingClientRect();
      if (!cr.width || !cr.height) return;
      layout.W = cr.width;
      layout.H = cr.height;
      layout.ar = cr.width / cr.height;
      layout.wide = window.innerWidth >= 1024;
      // The black sun sits behind the logo medallion when it is on screen; on a
      // phone the medallion is below the fold, so the sun takes a default seat.
      const el = document.getElementById("hero-medallion");
      let tied = false;
      if (el && layout.wide) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2 - cr.left;
        const cy = r.top + r.height / 2 - cr.top;
        if (cy > 0 && cy < cr.height * 0.7) {
          layout.orbX = (cx - cr.width / 2) / cr.height;
          layout.orbY = (cr.height / 2 - cy) / cr.height;
          layout.orbR = r.width / 2 / cr.height;
          tied = true;
        }
      }
      if (!tied) {
        // Narrow screens: a smaller black sun high in the corner, clear of the copy.
        layout.orbX = layout.wide ? layout.ar * 0.22 : layout.ar * 0.28;
        layout.orbY = layout.wide ? 0.14 : 0.31;
        layout.orbR = layout.wide ? 0.12 : 0.085;
      }
      // Horizon: just below the sun, kept within a pleasant band of the frame.
      const yhPx = Math.min(Math.max((0.5 - layout.orbY + layout.orbR * 1.3) * cr.height, cr.height * 0.56), cr.height * 0.74);
      layout.yh = 0.5 - yhPx / cr.height;
      layout.floor = -0.5 + 14 / cr.height;
    };

    const size = () => {
      measure();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const small = layout.W < 700;
      const maxPx = small ? MAX_PIXELS_SMALL : MAX_PIXELS_WIDE;
      // Dev only: window.__stageQuality = 1 pins full resolution for screenshots.
      const pinned =
        process.env.NODE_ENV !== "production"
          ? (window as unknown as { __stageQuality?: number }).__stageQuality
          : undefined;
      const q = typeof pinned === "number" ? pinned : quality;
      // Quality scales the capped size, so backing off always sheds pixels.
      const scale = Math.min(dpr, Math.sqrt(maxPx / (layout.W * layout.H))) * q;
      const w = Math.max(2, Math.round(layout.W * scale));
      const h = Math.max(2, Math.round(layout.H * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    // ----------------------------------------------- phase -> uniform targets
    const advanceState = (nowMs: number, dt: number) => {
      const L = live.current;
      const S = state.current;
      const age = (nowMs - L.since) / 1000;
      switch (L.phase) {
        case "doom":
        case "dune-rest":
          S.pres = damp(S.pres, 0, 6, dt);
          S.cast = damp(S.cast, 0, 6, dt);
          S.day = 0;
          S.burst = 1;
          break;
        case "approach":
          S.pres = damp(S.pres, easeInOut(clamp01(age / APPROACH_S)), 8, dt);
          S.cast = damp(S.cast, 0, 6, dt);
          S.day = 0;
          S.burst = 1;
          break;
        case "cast":
          S.pres = damp(S.pres, 1, 8, dt);
          S.cast = damp(S.cast, clamp01(age / CAST_RAISE_S), 8, dt);
          S.day = 0;
          S.burst = 1;
          break;
        case "dune":
          S.pres = 1;
          S.cast = 1;
          S.day = 0;
          S.burst = clamp01(age / BURST_S);
          break;
        case "timelapse":
          S.day = clamp01(age / TIMELAPSE_S);
          S.burst = 1;
          break;
        case "rift":
          S.day = 1;
          S.burst = 1;
          break;
      }
      S.intro = Math.min(1, S.intro + dt / 1.4);
    };

    // ------------------------------------------------------------------ draw
    const draw = (nowMs: number) => {
      const dt = Math.min(0.1, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      // Resizing clears the canvas, so it happens here, just before repainting.
      if (resize) {
        resize = false;
        size();
      }
      const L = live.current;
      const still = L.reduced;
      if (!still) advanceState(nowMs, dt);
      else {
        // Reduced motion: no loop, so just settle on the resting beat.
        const S = state.current;
        S.pres = 0;
        S.cast = 0;
        S.day = 0;
        S.burst = 1;
        S.intro = 1;
      }
      const S = state.current;

      const info = L.theme === "dune" ? programs.dune! : programs.doomsday!;
      gl.useProgram(info.program);

      mouseX = damp(mouseX, mouseTX, 3, dt);
      const g = figureGeometry(S.pres, layout.ar, layout.orbX, layout.wide, layout.yh, layout.floor);
      const u = info.u;
      gl.uniform2f(u.u_res, canvas.width, canvas.height);
      gl.uniform1f(u.u_time, still ? 14 : (nowMs - t0) / 1000);
      gl.uniform2f(u.u_mouse, still ? 0 : mouseX, 0);
      gl.uniform2f(u.u_orb, layout.orbX, layout.orbY);
      gl.uniform1f(u.u_orbR, layout.orbR);
      gl.uniform3f(u.u_fig, g.x, g.feet, g.height);
      gl.uniform1f(u.u_pres, S.pres);
      gl.uniform1f(u.u_cast, S.cast);
      gl.uniform1f(u.u_day, S.day);
      gl.uniform1f(u.u_burst, S.burst);
      gl.uniform1f(u.u_intro, S.intro);
      gl.uniform1f(u.u_yh, layout.yh);

      frames += 1;
      if (frames % 120 === 0) measure();

      // Every so often, time this frame on the GPU. (Timing the gap between
      // frames would blame a throttled display for a slow shader.) Back off the
      // resolution if a frame costs too much, creep back up if it is cheap.
      const timed = frames % 24 === 0;
      let t = 0;
      if (timed) {
        waitForGpu(); // clear the queue so only this frame is on the clock
        t = performance.now();
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!timed) return;
      waitForGpu();
      const cost = performance.now() - t;
      if (cost > SLOW_FRAME_MS) {
        slow += 1;
        fast = 0;
      } else if (cost < FAST_FRAME_MS) {
        fast += 1;
        slow = 0;
      } else {
        slow = 0;
        fast = 0;
      }
      if (slow >= 2 && quality > MIN_QUALITY) {
        quality = Math.max(MIN_QUALITY, quality * 0.8);
        slow = 0;
        resize = true;
      } else if (fast >= 6 && quality < 1) {
        quality = Math.min(1, quality * 1.15);
        fast = 0;
        resize = true;
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (!running) return;
      // The display may tick at 144Hz or more: skip the ticks we don't need.
      // (The 1ms of slack stops a 60Hz display from landing a tick late.)
      if (now - lastMs >= 1000 / FPS - 1) draw(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || live.current.reduced || !visible || document.hidden) return;
      running = true;
      lastMs = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    drawNow.current = () => {
      measure();
      draw(performance.now());
    };

    // Where the raised hand is, in viewport pixels: the shockwave starts there.
    stageBridge.getHand = () => {
      if (live.current.theme !== "doomsday") return null;
      const cr = canvas.getBoundingClientRect();
      const S = state.current;
      const g = figureGeometry(S.pres, layout.ar, layout.orbX, layout.wide, layout.yh, layout.floor);
      const [hx, hy] = handLocal(S.cast);
      const x = cr.left + (g.x + hx * g.height) * cr.height + cr.width / 2;
      const y = cr.top + cr.height / 2 - (g.feet + hy * g.height) * cr.height;
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return null;
      return { x, y };
    };

    // Where Dune's sun goes down: the rift seam runs along this horizon.
    stageBridge.getSunset = () => {
      if (live.current.theme !== "dune") return null;
      const cr = canvas.getBoundingClientRect();
      const x = cr.left + cr.width * (0.5 + DUNE_SUNSET_X);
      const y = cr.top + cr.height * (0.5 - DUNE_YH);
      if (y < 0 || y > window.innerHeight) return null;
      return { x, y };
    };

    // ---------------------------------------------------------- housekeeping
    size();
    draw(performance.now());
    setReady(true);

    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now()); // at once: the next loop frame may be a while off
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        stageBridge.heroVisible = e.intersectionRatio >= 0.25 || e.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: [0, 0.25] }
    );
    io.observe(wrap);

    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    const onMove = (ev: PointerEvent) => {
      mouseTX = (ev.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const onLost = (ev: Event) => {
      ev.preventDefault();
      stop();
      setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    start();

    return () => {
      stop();
      drawNow.current = null;
      stageBridge.getHand = null;
      stageBridge.getSunset = null;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buf);
      if (programs.doomsday) gl.deleteProgram(programs.doomsday.program);
      if (programs.dune) gl.deleteProgram(programs.dune.program);
    };
  }, []);

  // Reduced-motion users never run the loop: repaint when the world changes.
  useEffect(() => {
    if (reduced) drawNow.current?.();
  }, [reduced, theme]);

  return (
    <div ref={wrapRef} className="stage" aria-hidden="true">
      <div className="stage-poster" />
      {!failed && <canvas ref={canvasRef} className={`stage-canvas${ready ? " is-ready" : ""}`} />}
      <div className="stage-scrim" />
    </div>
  );
}
