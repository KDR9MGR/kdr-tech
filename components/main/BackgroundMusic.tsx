"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { SITE_MODE, TRACKS, type Track } from "@/lib/theme/config";

/**
 * Background music for the public site, played from hidden YouTube embeds.
 *
 * - Two embeds ("decks") are kept loaded, one per world. When the world
 *   changes they crossfade: the old track swells out while the new one comes
 *   in. If the browser refuses the second deck, it falls back to swapping the
 *   track inside the first one (fade out, load, fade in).
 * - The embeds are driven with plain postMessage commands (enablejsapi=1)
 *   instead of YouTube's iframe_api script, so the site's script-src CSP stays
 *   untouched.
 * - Playback is requested with sound on load. Browsers only allow that for
 *   visitors who have already engaged with the site; for everyone else the
 *   track starts on the first click / key / tap, and a small prompt says so.
 *   (A scroll is not a gesture a browser accepts.)
 * - The floating button pauses/resumes. The choice is remembered, and a
 *   visitor who switched it off never gets the YouTube embeds loaded again.
 * - While the shadow raises its hand the music ducks, then the shockwave
 *   brings the other world's track in over it.
 */

const YT_ORIGIN = "https://www.youtube.com";
const VOLUME = 40; // 0-100: background level, not foreground
const LOAD_DELAY_MS = 1200; // keep the heavy embed off the critical path
const SECOND_DECK_DELAY_MS = 2500; // after the first deck is up
const BLOCKED_AFTER_MS = 2500; // autoplay counts as refused if nothing plays by then
const STORAGE_KEY = "kdr-music";
const CROSSFADE_IN_MS = 2200;
const CROSSFADE_OUT_MS = 1600;

const GESTURE_EVENTS = ["click", "keydown", "touchend", "pointerup"] as const;

type DeckId = 0 | 1;
interface DeckState {
  track: Track | null;
  vol: number; // last volume we set
  heard: boolean; // the embed has started talking to us
  ok: boolean; // it has been seen playing (so autoplay is allowed for it)
  priming: boolean; // being played silently once, to unlock it
  fade?: number;
  hello?: number;
}
const freshDeck = (): DeckState => ({ track: null, vol: 0, heard: false, ok: false, priming: false });

const trackKey = (t: Track) => `${t.id}@${t.start ?? 0}`;
const embedSrc = (t: Track, autoplay: boolean) =>
  `${YT_ORIGIN}/embed/${t.id}?autoplay=${autoplay ? 1 : 0}&controls=0&disablekb=1&fs=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1${
    t.start ? `&start=${Math.round(t.start)}` : ""
  }&origin=${encodeURIComponent(window.location.origin)}`;

const BackgroundMusic = () => {
  const { theme, phase } = useTheme();
  const track = TRACKS[theme];
  const otherTheme = theme === "doomsday" ? "dune" : theme === "dune" ? "doomsday" : theme;
  const wantsSecond = SITE_MODE === "loop" && trackKey(TRACKS[otherTheme]) !== trackKey(TRACKS[theme]);

  const frames = [useRef<HTMLIFrameElement>(null), useRef<HTMLIFrameElement>(null)];
  const decks = useRef<[DeckState, DeckState]>([freshDeck(), freshDeck()]);
  const active = useRef<DeckId>(0);
  const singleMode = useRef(false); // second deck unavailable: swap tracks inside deck 0
  const switching = useRef(false); // a track change is under way
  const duck = useRef(1); // 1 = normal, lower while the shadow gathers its power
  const offRef = useRef(false);
  const playingRef = useRef(false);
  const trackRef = useRef(track);
  const loadedKey = useRef(""); // the world the active deck was last told to hold

  const [mounted, setMounted] = useState(false);
  const [off, setOff] = useState(false); // visitor chose silence
  const [loadPlayer, setLoadPlayer] = useState(false);
  const [loadSecond, setLoadSecond] = useState(false);
  const [ready, setReady] = useState(false); // deck 0 is talking to us
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(false); // autoplay was refused
  // The embeds' src is fixed once mounted; later tracks are loaded by command.
  const [srcs, setSrcs] = useState<{ a: string; b: string }>({ a: "", b: "" });

  const post = useCallback((i: DeckId, payload: Record<string, unknown>) => {
    frames[i].current?.contentWindow?.postMessage(JSON.stringify(payload), YT_ORIGIN);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const command = useCallback(
    (i: DeckId, func: string, args: unknown[] = []) => post(i, { event: "command", func, args }),
    [post]
  );

  const level = useCallback((t: Track | null) => Math.round(VOLUME * (t?.gain ?? 1) * duck.current), []);

  const setVol = useCallback(
    (i: DeckId, v: number) => {
      decks.current[i].vol = v;
      command(i, "setVolume", [Math.max(0, Math.min(100, v))]);
    },
    [command]
  );

  /** Ramp a deck's volume (YouTube has no native fade). */
  const ramp = useCallback(
    (i: DeckId, to: number, ms: number, done?: () => void) => {
      const d = decks.current[i];
      window.clearInterval(d.fade);
      const from = d.vol;
      const steps = Math.max(1, Math.round(ms / 60));
      let n = 0;
      d.fade = window.setInterval(() => {
        n++;
        setVol(i, Math.round(from + ((to - from) * n) / steps));
        if (n >= steps) {
          window.clearInterval(d.fade);
          done?.();
        }
      }, ms / steps);
    },
    [setVol]
  );

  /** Load a track into a deck and start it from its starting point. */
  const loadInto = useCallback(
    (i: DeckId, t: Track, play: boolean) => {
      decks.current[i].track = t;
      const arg = t.start ? { videoId: t.id, startSeconds: t.start } : t.id;
      command(i, play ? "loadVideoById" : "cueVideoById", [arg]);
    },
    [command]
  );

  useEffect(() => {
    offRef.current = off;
  }, [off]);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useEffect(() => {
    trackRef.current = track;
  }, [track]);

  const startLoading = useCallback(() => {
    const t = trackRef.current;
    loadedKey.current = trackKey(t);
    decks.current[0].track = t;
    setSrcs((s) => ({ ...s, a: embedSrc(t, true) }));
    setLoadPlayer(true);
  }, []);

  // Read the saved preference, then load the first deck a moment after load.
  useEffect(() => {
    let isOff = false;
    try {
      isOff = localStorage.getItem(STORAGE_KEY) === "off";
    } catch {}
    setOff(isOff);
    setMounted(true);
    if (isOff) return;
    const t = window.setTimeout(startLoading, LOAD_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [startLoading]);

  // Bring up the second deck (the other world's track) once the first is alive.
  useEffect(() => {
    if (!ready || off || !wantsSecond || singleMode.current || loadSecond) return;
    const t = window.setTimeout(() => {
      const other = TRACKS[otherTheme];
      decks.current[1].track = other;
      setSrcs((s) => ({ ...s, b: embedSrc(other, false) }));
      setLoadSecond(true);
    }, SECOND_DECK_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [ready, off, wantsSecond, otherTheme, loadSecond]);

  // The world changed: bring its track in. (Declared before the duck effect so
  // `switching` is already set when that one runs.)
  useEffect(() => {
    if (!loadPlayer || !loadedKey.current) return;
    const key = trackKey(track);
    if (loadedKey.current === key) return;
    loadedKey.current = key;

    const cur = active.current;
    const nxt = (1 - cur) as DeckId;
    const audible = playingRef.current && !offRef.current;
    const second = decks.current[nxt];
    const haveSecond =
      !singleMode.current && loadSecond && second.heard && !!second.track && trackKey(second.track) === key;

    if (!audible) {
      // Nothing to fade: just line the right track up.
      if (haveSecond) {
        active.current = nxt;
        command(nxt, "seekTo", [track.start ?? 0, true]);
      } else {
        if (wantsSecond) singleMode.current = true; // second deck not ready: carry on with one
        loadInto(cur, track, false);
      }
      return;
    }

    switching.current = true;
    duck.current = 1;

    if (haveSecond) {
      active.current = nxt;
      setVol(nxt, 0);
      command(nxt, "seekTo", [track.start ?? 0, true]);
      command(nxt, "playVideo");
      ramp(nxt, level(track), CROSSFADE_IN_MS, () => {
        switching.current = false;
      });
      ramp(cur, 0, CROSSFADE_OUT_MS, () => {
        command(cur, "pauseVideo");
        command(cur, "seekTo", [decks.current[cur].track?.start ?? 0, true]);
      });
      // If the browser refused the second deck, go back to one deck.
      window.setTimeout(() => {
        if (active.current !== nxt || decks.current[nxt].ok || offRef.current) return;
        singleMode.current = true;
        active.current = cur;
        command(nxt, "pauseVideo");
        decks.current[cur].track = track;
        loadInto(cur, track, true);
        setVol(cur, 0);
        ramp(cur, level(track), 1500, () => {
          switching.current = false;
        });
      }, 3500);
      return;
    }

    // One deck only: fade out, load the new track, fade in.
    singleMode.current = true;
    if (loadSecond) command(1, "pauseVideo");
    ramp(cur, 0, 500, () => {
      loadInto(cur, track, true);
      setVol(cur, 0);
      ramp(cur, level(track), 1800, () => {
        switching.current = false;
      });
    });
  }, [track, loadPlayer, loadSecond, wantsSecond, command, ramp, setVol, loadInto, level]);

  // Duck the music while the shadow gathers its power.
  useEffect(() => {
    if (!playingRef.current || offRef.current || switching.current) return;
    const cur = active.current;
    if (phase === "cast") {
      duck.current = 0.3;
      ramp(cur, level(trackRef.current), 1400);
    } else if (phase === "approach") {
      duck.current = 0.8;
      ramp(cur, level(trackRef.current), 4000);
    } else {
      duck.current = 1;
      ramp(cur, level(trackRef.current), 1200);
    }
  }, [phase, ramp, level]);

  // Listen to the players so the button reflects what is really playing.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT_ORIGIN) return;
      const i: DeckId | -1 = e.source === frames[0].current?.contentWindow ? 0 : e.source === frames[1].current?.contentWindow ? 1 : -1;
      if (i === -1) return;
      let data: { event?: string; info?: unknown } | null = null;
      try {
        data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!data || typeof data !== "object") return;
      const d = decks.current[i];

      if (!d.heard) {
        d.heard = true;
        window.clearInterval(d.hello);
        // The second deck waits silently; the first starts at its level.
        setVol(i, i === 0 ? level(d.track) : 0);
        if (i === 0) setReady(true);
      }
      if (data.event === "onReady" && i === 0) setVol(0, level(d.track));

      let state: unknown;
      if (data.event === "onStateChange") state = data.info;
      else if (data.event === "infoDelivery" && data.info && typeof data.info === "object") {
        state = (data.info as { playerState?: unknown }).playerState;
      }

      // The second deck is played silently once, the moment the first is
      // playing, so the browser lets it start later without a gesture.
      if (i === 1 && d.priming && state === 1) {
        d.priming = false;
        d.ok = true;
        command(1, "pauseVideo");
        command(1, "seekTo", [d.track?.start ?? 0, true]);
        return;
      }
      if (i !== active.current) return;

      // 1 playing, 2 paused, 0 ended. Buffering (3), unstarted (-1) and cued (5)
      // are transient (notably while a track changes), so they leave the
      // button as it was instead of flickering it.
      if (state === 1) {
        setPlaying(true);
        setNeedsTap(false);
        d.ok = true;
      } else if ((state === 2 && !switching.current) || state === 0) setPlaying(false);
      if (state === 0 && !offRef.current) {
        // loop: back to the track's starting point
        command(i, "seekTo", [d.track?.start ?? 0, true]);
        command(i, "playVideo");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command, setVol, level]);

  // Prime the second deck as soon as the first is audible and the second is up.
  useEffect(() => {
    if (!playing || !loadSecond) return;
    const d = decks.current[1];
    if (d.ok || d.priming || singleMode.current) return;
    const go = () => {
      if (!decks.current[1].heard) return false;
      d.priming = true;
      setVol(1, 0);
      command(1, "playVideo");
      return true;
    };
    if (go()) return;
    const t = window.setInterval(() => {
      if (go()) window.clearInterval(t);
    }, 500);
    return () => window.clearInterval(t);
  }, [playing, loadSecond, command, setVol]);

  // Ask a player to start talking to us (it ignores us until it has loaded).
  const handleLoad = useCallback(
    (i: DeckId) => {
      const d = decks.current[i];
      d.heard = false;
      window.clearInterval(d.hello);
      let tries = 0;
      const hello = () => {
        if (d.heard || ++tries > 20) {
          window.clearInterval(d.hello);
          return;
        }
        post(i, { event: "listening", id: i + 1, channel: "widget" });
      };
      hello();
      d.hello = window.setInterval(hello, 500);
    },
    [post]
  );

  useEffect(
    () => () => {
      decks.current.forEach((d) => {
        window.clearInterval(d.hello);
        window.clearInterval(d.fade);
      });
    },
    []
  );

  // If sound has not started shortly after the player came up, the browser
  // refused it: say so, and start on the first gesture.
  useEffect(() => {
    if (!ready || off || playing) {
      setNeedsTap(false);
      return;
    }
    const t = window.setTimeout(() => setNeedsTap(true), BLOCKED_AFTER_MS);
    return () => window.clearTimeout(t);
  }, [ready, off, playing]);

  useEffect(() => {
    if (!loadPlayer || off || playing) return;
    const start = () => {
      const cur = active.current;
      setVol(cur, level(decks.current[cur].track));
      command(cur, "playVideo");
    };
    GESTURE_EVENTS.forEach((ev) => window.addEventListener(ev, start, { capture: true, passive: true }));
    return () => {
      GESTURE_EVENTS.forEach((ev) => window.removeEventListener(ev, start, { capture: true }));
    };
  }, [loadPlayer, off, playing, command, setVol, level]);

  // Don't keep playing in a background tab.
  useEffect(() => {
    let resumeOnShow = false;
    const onVisibility = () => {
      const cur = active.current;
      if (document.hidden) {
        resumeOnShow = playing;
        if (playing) command(cur, "pauseVideo");
      } else if (resumeOnShow && !offRef.current) {
        resumeOnShow = false;
        command(cur, "playVideo");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [playing, command]);

  const toggle = () => {
    const turnOff = playing;
    setOff(turnOff);
    offRef.current = turnOff;
    try {
      localStorage.setItem(STORAGE_KEY, turnOff ? "off" : "on");
    } catch {}
    if (turnOff) {
      decks.current.forEach((d) => window.clearInterval(d.fade));
      switching.current = false;
      command(0, "pauseVideo");
      command(1, "pauseVideo");
    } else if (loadPlayer) {
      const cur = active.current;
      setVol(cur, level(decks.current[cur].track));
      command(cur, "playVideo");
    } else {
      startLoading(); // first play after opting out: the embed autoplays on mount
    }
  };

  if (!mounted) return null;

  const label = playing ? "Pause music" : "Play music";
  const deckClass = "pointer-events-none fixed bottom-0 left-0 -z-10 h-[113px] w-[200px] opacity-0";

  return (
    <>
      {loadPlayer && (
        <iframe
          ref={frames[0]}
          title="Background music"
          src={srcs.a}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => handleLoad(0)}
          className={deckClass}
        />
      )}
      {loadSecond && (
        <iframe
          ref={frames[1]}
          title="Background music, second track"
          src={srcs.b}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => handleLoad(1)}
          className={deckClass}
        />
      )}

      {needsTap && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-full border border-theme-accent/50 bg-theme-card/95 px-5 py-2.5 text-sm font-medium text-theme-cream shadow-lg backdrop-blur motion-safe:animate-pulse"
        >
          Tap anywhere to start the soundtrack
        </div>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-pressed={playing}
        className="group fixed bottom-6 left-6 z-[100]"
      >
        <span
          className={`relative flex h-12 w-12 items-center justify-center rounded-full border bg-theme-card/90 backdrop-blur transition-all duration-200 hover:scale-110 ${
            playing ? "border-theme-accent/70 neon-accent" : "border-theme-line hover:border-theme-accent/60"
          }`}
        >
          {needsTap && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-theme-accent/70 motion-safe:animate-ping"
            />
          )}
          {playing ? (
            <span aria-hidden="true" className="flex h-5 items-end gap-[3px]">
              {[0, 0.3, 0.15, 0.45].map((delay) => (
                <span
                  key={delay}
                  className="theme-eq-bar h-full w-[3px] rounded-full bg-gradient-to-t from-theme-accent to-theme-sun"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </span>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5 text-theme-haze group-hover:text-theme-cream"
            >
              <path d="M11 5 6 9H3v6h3l5 4V5z" />
              {off ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
            </svg>
          )}
        </span>
        {/* absolute: the label must not widen the button's clickable area */}
        <span className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-theme-card px-3 py-2 text-sm font-medium text-theme-cream opacity-0 shadow-lg ring-1 ring-theme-line transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {label}
        </span>
      </button>
    </>
  );
};

export default BackgroundMusic;
