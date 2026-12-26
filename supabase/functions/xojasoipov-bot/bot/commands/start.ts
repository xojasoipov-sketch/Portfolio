import type { Context } from "npm:grammy@1.31.0";
import type { Source, UserRow } from "../../db/types.ts";
import { trackEvent } from "../../db/analytics.ts";
import { mainMenuKeyboard, portfolioKeyboard } from "../keyboards.ts";
import { t } from "../i18n.ts";
import { listCourses } from "../../db/course.ts";
import { showCourses } from "../handlers/course.ts";
import { showWelcome } from "../handlers/courseWelcome.ts";

const KNOWN_SOURCES: Source[] = ["instagram", "qr", "website", "telegram", "direct", "other"];

/** "?start=kurs" or "?start=kurs_<post>": a channel post that leads straight to the course. */
const COURSE_PAYLOAD = /^kurs(_|$)/;
/** "?start=portfolio", and the portfolio site's own link. */
const PORTFOLIO_PAYLOAD = /^(portfolio|website)(_|$)/;
/** "?start=src_<post>": an ordinary channel post. */
const CHANNEL_PAYLOAD = /^src_/;

/** Deep-link source tracking (item 34): /start instagram, /start qr, etc. */
export function resolveSource(payload: string | undefined): Source {
  if (!payload) return "direct";
  const normalized = payload.trim().toLowerCase();
  if (COURSE_PAYLOAD.test(normalized) || CHANNEL_PAYLOAD.test(normalized)) return "telegram";
  return (KNOWN_SOURCES as string[]).includes(normalized) ? (normalized as Source) : "other";
}

export async function handleStart(ctx: Context, user: UserRow) {
  // Telegram allows 64 characters of payload; kept as sent, so the report can
  // tell which post a person came from and not just "telegram".
  const payload = (ctx.match?.toString() ?? "").trim().toLowerCase().slice(0, 64);
  await trackEvent(user.id, "start", { source: user.source, ...(payload ? { payload } : {}) });
  // Only decides where to lead; the greeting must not depend on it.
  const open = (await listCourses().catch(() => [])).some((c) => c.published);
  const lang = user.language;
  const forCourse = COURSE_PAYLOAD.test(payload);
  // The menu can only travel with a message of its own, so every greeting carries it.
  await ctx.reply(t(lang, forCourse ? "welcomeCourse" : "welcome"), { reply_markup: mainMenuKeyboard(lang, open) });
  if (forCourse && (await showWelcome(ctx, user))) return;
  if (forCourse || (open && !PORTFOLIO_PAYLOAD.test(payload))) return showCourses(ctx, user);
  await ctx.reply(t(lang, "portfolioPrompt"), { parse_mode: "HTML", reply_markup: portfolioKeyboard(lang) });
}
