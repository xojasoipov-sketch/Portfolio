import { InlineKeyboard, Keyboard } from "npm:grammy@1.31.0";
import type { Language } from "../db/types.ts";
import { t } from "./i18n.ts";
import { env } from "../config.ts";

/**
 * Everything the bot links to lives on the deployed portfolio, so the origin
 * is named once here rather than repeated per URL.
 *
 * None of these addresses may be shown to a user. The catalog and the CV page
 * are opened as Telegram WebApps (not plain URL buttons) so they launch
 * full-screen inside Telegram itself, with no address bar — a `.url()` button
 * was popping the raw host open in Safari/Chrome instead.
 */
const SITE_ORIGIN = "https://xojasoipov-sketch.github.io/Portfolio";
const CATALOG_URL = `${SITE_ORIGIN}/xizmatlar`;
const CV_URL = `${SITE_ORIGIN}/cv`;
/** The courses are their own mini app, apart from the portfolio (public/kurs). */
export const COURSE_APP_URL = `${SITE_ORIGIN}/kurs/`;
export const COURSE_APP_BUTTON = "📱 Kurs ilovasini ochish";

/**
 * Never becomes a button target. The download button is a callback, and the
 * bot hands this address to Telegram to fetch server-side, so the file arrives
 * as an ordinary document and the host stays on this side of the wire.
 */
export const CV_PDF_URL = `${SITE_ORIGIN}/Saidburxon-Xojasoipov-CV.pdf`;

/**
 * `isAdmin` only adds the "⚙️ Admin panel" row -- it never removes anything
 * client-facing, so a revoked admin just loses the row on their next /start
 * (the /admin command and every "adm:"/"admin_*" callback still re-check
 * isAdmin() themselves regardless of what this keyboard shows).
 */
export function mainMenuKeyboard(lang: Language, isAdmin = false, courseOpen = false): Keyboard {
  const kb = new Keyboard();
  // Until the owner opens the course only the owner sees the way in.
  if (courseOpen || isAdmin) kb.text(t(lang, "menuCourse")).row();
  kb
    .text(t(lang, "menuCabinet"))
    .row()
    .text(t(lang, "menuPortfolio"))
    .text(t(lang, "menuAI"))
    .row()
    .text(t(lang, "menuHire"))
    .text(t(lang, "menuCV"))
    .row()
    .text(t(lang, "menuContact"))
    .text(t(lang, "menuCatalog"));
  if (isAdmin) kb.row().text(t(lang, "menuAdmin"));
  return kb.resized();
}

/** For people who came for the course: two ways to go, not nine. A plain /start brings the whole menu. */
export function courseMenuKeyboard(lang: Language): Keyboard {
  return new Keyboard().text(t(lang, "menuCourse")).text(t(lang, "menuPortfolio")).resized();
}

/** Katalog tugmasi bosilganda — to'g'ridan-to'g'ri xizmatlar katalogi sahifasiga, mini ilova sifatida ochiladi. */
export function catalogKeyboard(lang: Language): InlineKeyboard {
  return new InlineKeyboard().webApp(t(lang, "catalogOpen"), CATALOG_URL);
}

/**
 * The CV menu item used to reply with the bare string "📄 CV" and nothing
 * else — a dead end. It now opens the real CV page inside Telegram, with a
 * button beside it that sends the PDF as a document.
 */
export function cvKeyboard(lang: Language): InlineKeyboard {
  return new InlineKeyboard()
    .webApp(t(lang, "cvView"), CV_URL)
    .row()
    .text(t(lang, "cvDownload"), "cv_pdf");
}

export function portfolioKeyboard(lang: Language): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (env.MINI_APP_URL) {
    kb.webApp(t(lang, "menuPortfolio"), env.MINI_APP_URL);
  } else {
    kb.url(t(lang, "menuPortfolio"), "https://t.me/Xojasoipovbot");
  }
  return kb;
}

export function leadConfirmKeyboard(lang: Language, leadDraftKey: string): InlineKeyboard {
  return new InlineKeyboard()
    .text(t(lang, "confirmSend"), `lead_confirm:${leadDraftKey}`)
    .text(t(lang, "confirmEdit"), `lead_edit:${leadDraftKey}`)
    .row()
    .text(t(lang, "confirmCancel"), `lead_cancel:${leadDraftKey}`);
}

export function handoffKeyboard(lang: Language): InlineKeyboard {
  return new InlineKeyboard()
    .text(t(lang, "handoffSend"), "handoff_send")
    .text(t(lang, "handoffCancel"), "handoff_cancel");
}

/** Buttons under the admin's "new lead" notification (item 18). */
export function adminLeadKeyboard(leadId: string, telegramUsername: string | null): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (telegramUsername) {
    kb.url("💬 Mijoz bilan bog'lanish", `https://t.me/${telegramUsername.replace(/^@/, "")}`);
  }
  return kb
    .row()
    .text("📋 Batafsil", `lead_detail:${leadId}`)
    .text("✅ Qabul qilish", `lead_status:${leadId}:QUALIFIED`)
    .row()
    .text("🔄 Ko'rib chiqilmoqda", `lead_status:${leadId}:REVIEWING`)
    .text("💬 Bog'lanildi", `lead_status:${leadId}:CONTACTED`)
    .row()
    .text("🏁 Yakunlandi", `lead_status:${leadId}:COMPLETED`)
    .text("❌ Rad etish", `lead_status:${leadId}:REJECTED`)
    .row()
    .text("⭐ Shoshilinch", `lead_priority:${leadId}:URGENT`);
}
