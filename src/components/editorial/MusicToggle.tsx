import { useCallback, useEffect, useRef, useState } from "react";

import { asset } from "@/lib/asset";

/** Where the gain lands once the fade-in finishes: quiet, under the page. */
const VOLUME = 0.12;

/** How long the fade at play/pause takes, in ms. */
const FADE_MS = 700;

/**
 * Optional background music, off until the visitor asks for it. It never
 * starts on its own: an employer opening the site at work must not be met by
 * sound (owner's decision, 2026-12-26; it used to autoplay).
 *
 * It lives in the root route, above the outlet, so one player serves every
 * page and moving between them does not interrupt the track.
 *
 * Playback runs through the Web Audio API rather than a bare
 * `HTMLMediaElement.volume` ramp. Two problems pushed it there: some mobile
 * WebViews (Telegram's in-app browser among them) do not reliably play audio
 * from an `<audio>` element that was constructed in JS and never attached to
 * the document, and several of them also silently ignore writes to
 * `.volume` -- the element just plays at whatever it started at, so a fade
 * built on that property can end up either silent or stuck at full volume
 * depending on the engine. Both problems disappear once the element feeds a
 * GainNode: the element is real markup in the tree, and the fade lives on
 * the node graph instead of on the element.
 *
 * A context is `suspended` the moment it is constructed, and it takes an
 * explicit `resume()` to start it -- Chromium is lenient about this when the
 * constructor itself ran inside a gesture handler and will often start the
 * context running on its own, but WebKit (which is what Telegram's in-app
 * browser uses on iOS) does not extend that courtesy: it stays suspended
 * until `resume()` is called and awaited, gesture or not.
 */
export function MusicToggle() {
  const elRef = useRef<HTMLAudioElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const graph = useRef<{
    ctx: AudioContext;
    source: MediaElementAudioSourceNode;
    gain: GainNode;
  } | null>(null);

  const ensureGraph = useCallback(async () => {
    let g = graph.current;
    if (!g) {
      const el = elRef.current;
      if (!el) return null;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new Ctx();
        const source = ctx.createMediaElementSource(el);
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(gain).connect(ctx.destination);
        g = { ctx, source, gain };
        graph.current = g;
      } catch {
        // No Web Audio -- the button still
        // toggles the element itself.
        return null;
      }
    }
    // Always resume and wait for it, every time -- not only the first. A
    // context left idle can drift back to suspended on its own on some
    // engines, and this is the call WebKit will not do for us.
    //
    // Raced against a timeout because resume() on a context that has not
    // seen a user gesture does not reject -- it returns a promise that
    // simply never settles until an activation arrives. Awaiting it bare
    // meant the whole start() call hung, and the code after it never ran.
    if (g.ctx.state !== "running") {
      try {
        await Promise.race([
          g.ctx.resume(),
          new Promise((resolve) => setTimeout(resolve, 300)),
        ]);
      } catch {
        // Resume can also reject outright on some engines.
      }
    }
    // If it is still not running, the timeout won the race and the element
    // would play into a context that passes nothing to the speakers -- which
    // is silence wearing every symptom of success.
    return g.ctx.state === "running" ? g : null;
  }, []);

  /** Ramp the gain, then optionally pause the element once it reaches zero. */
  const fadeTo = useCallback((target: number, thenPause: boolean) => {
    const g = graph.current;
    if (!g) return;
    if (fadeRef.current) cancelAnimationFrame(fadeRef.current);
    const from = g.gain.gain.value;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / FADE_MS);
      g.gain.gain.value = from + (target - from) * t;
      if (t < 1) {
        fadeRef.current = requestAnimationFrame(tick);
      } else {
        fadeRef.current = null;
        if (thenPause) elRef.current?.pause();
      }
    };
    fadeRef.current = requestAnimationFrame(tick);
  }, []);

  /** Start playing; if the browser refuses, the button just stays off. */
  const start = useCallback(async () => {
    const el = elRef.current;
    if (!el) return;
    // Build (or resume) the graph before play(): on WebKit, a suspended
    // context passes no audio to its destination even while the element
    // itself is happily playing, which is silence with every other symptom
    // of success -- currentTime advancing, no error, `playing` state true.
    await ensureGraph();
    // No graph means the element's own output is what reaches the speakers,
    // and it defaults to 1. Setting volume here is the only thing standing
    // between a browser without Web Audio and full-blast playback.
    if (!graph.current) el.volume = VOLUME;
    try {
      await el.play();
      setPlaying(true);
      fadeTo(VOLUME, false);
    } catch {
      setPlaying(false);
    }
  }, [ensureGraph, fadeTo]);

  const stop = useCallback(() => {
    setPlaying(false);
    // Pause unconditionally. The graph path pauses at the end of the fade;
    // without a graph fadeTo returns immediately and would never reach it,
    // which left the music playing forever with the button showing "off".
    if (graph.current) fadeTo(0, true);
    else elRef.current?.pause();
  }, [fadeTo]);

  useEffect(() => {
    const el = elRef.current;
    return () => {
      if (fadeRef.current) cancelAnimationFrame(fadeRef.current);
      el?.pause();
      void graph.current?.ctx.close();
      // A closed context and a source node bound to the old element are worse
      // than none: a remount would find them, fail to resume, and play
      // unrouted at full volume with a fade that no longer reaches anything.
      graph.current = null;
    };
  }, []);

  const toggle = () => {
    if (playing) stop();
    else void start();
  };

  return (
    <>
      {/* Real markup, not a detached `new Audio()` -- several mobile
          WebViews only play reliably from an element that is actually in
          the document. Not muted: `createMediaElementSource` already
          reroutes the element's output through the graph above instead of
          straight to the speakers, and muting on top of that is not
          cosmetic -- it silences what the graph receives too, so the fade
          would have nothing to fade in. */}
      <audio
        ref={elRef}
        loop
        playsInline
        // "none", not "auto". This element is baked into the static HTML of
        // every route, so preloading meant the browser began pulling the
        // whole track while still parsing <head>, competing with the hero
        // image for bandwidth on every page load whether or not anyone ever
        // pressed play. Nothing here depends on it being preloaded --
        // start() calls play(), which loads it then.
        preload="none"
        style={{ display: "none" }}
      >
        {/* Two sources, one download: the browser takes the first it can
            decode and never requests the other. AAC is smaller and is what
            almost everything picks, but it is a licensed codec that
            Chromium builds without proprietary codecs genuinely cannot play
            -- shipping it alone made play() reject with
            NotSupportedError. mp3 is the floor that every engine supports. */}
        <source src={asset("audio/ambient.m4a")} type="audio/mp4" />
        <source src={asset("audio/ambient.mp3")} type="audio/mpeg" />
      </audio>
      <button
        type="button"
        className="hx-sound"
        data-playing={playing || undefined}
        onClick={toggle}
        title={playing ? "Musiqani to'xtatish" : "Fon musiqasini yoqish"}
      >
        <span aria-hidden="true">♫</span>
        {playing ? "Sound On" : "Sound Off"}
      </button>
    </>
  );
}
