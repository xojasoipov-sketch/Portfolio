import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";

/**
 * A product video that behaves like a moving picture: silent, looping, and
 * playing only while it is on screen. Nothing is downloaded before then.
 * One button turns the sound on.
 *
 * With reduced motion or data saver it stays on its poster until the
 * visitor presses play.
 */
export function LoopVideo({
  src,
  poster,
  title,
  vertical = false,
}: {
  src: string;
  poster: string;
  title: string;
  vertical?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const calm =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      Boolean(connection?.saveData);

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          video.pause();
          video.muted = true;
          setSound(false);
        } else if (!calm) {
          // Rejected when the browser forbids autoplay; the poster and the
          // button are still there.
          video.play().catch(() => {});
        }
      },
      { threshold: 0.55 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  const press = () => {
    const video = ref.current;
    if (!video) return;
    if (playing && sound) {
      video.muted = true;
      setSound(false);
      return;
    }
    if (!sound) video.currentTime = 0;
    video.muted = false;
    setSound(true);
    video.play().catch(() => setSound(false));
  };

  const label = playing && sound ? "Ovozni o'chirish" : "Ovoz bilan ko'rish";

  return (
    <div className="hx-loop" data-vertical={vertical || undefined}>
      <video
        ref={ref}
        src={asset(src)}
        poster={asset(poster)}
        muted
        loop
        playsInline
        preload="none"
        aria-label={title}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className="hx-loop-btn"
        onClick={press}
        aria-label={`${title}: ${label.toLowerCase()}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
          {playing && sound ? (
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
          ) : (
            <path d="m16 9.5 5 5m0-5-5 5" />
          )}
        </svg>
        {!vertical && <span>{label}</span>}
      </button>
    </div>
  );
}
