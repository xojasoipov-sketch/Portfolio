import { useEffect } from "react";
import { openInBrowser, useTelegramOnComputer } from "@/lib/telegram-miniapp";
import { Arrow } from "./icons";

/**
 * Telegram on a computer opens a Mini App in a phone-sized window, so the
 * page lays itself out for a phone. The page cannot resize that window, and
 * Telegram's fullscreen mode broke scrolling there (see telegram-miniapp.ts),
 * so this strip offers the full desktop site in the browser instead.
 *
 * It takes real space at the top (--desk-bar, styles.css) rather than
 * floating, and disappears once the window is wide enough for the desktop
 * layout.
 */
export function DesktopBar() {
  const show = useTelegramOnComputer();

  useEffect(() => {
    if (!show) return;
    document.documentElement.dataset.deskBar = "true";
    return () => {
      delete document.documentElement.dataset.deskBar;
    };
  }, [show]);

  if (!show) return null;
  return (
    <button type="button" className="desk-bar" onClick={openInBrowser}>
      Kompyuter ko'rinishida ochish
      <Arrow direction="upRight" size="1em" />
    </button>
  );
}
