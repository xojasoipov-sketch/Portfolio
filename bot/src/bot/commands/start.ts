import type { Context } from "grammy";
import type { Source, UserRow } from "../../db/types.js";
import { trackEvent } from "../../db/analytics.js";
import { env } from "../../config.js";
import { isAdmin } from "../../db/users.js";
import { courseMenuKeyboard, mainMenuKeyboard } from "../keyboards.js";
import { t } from "../i18n.js";
import { listCourses } from "../../db/course.js";
import { showCourses } from "../handlers/course.js";
import { showWelcome } from "../handlers/courseWelcome.js";

const KNOWN_SOURCES: Source[] = ["instagram", "qr", "website", "telegram", "direct", "other"];

/** "?start=kurs" or "?start=kurs_<post>": a channel post that leads straight to the course. */
const COURSE_PAYLOAD = /^kurs(_|$)/;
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
  const [admin, courses] = await Promise.all([
    isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS),
    // Only decides one menu button; the greeting must not depend on it.
    listCourses().catch(() => []),
  ]);
  const forCourse = COURSE_PAYLOAD.test(payload);
  const open = courses.some((c) => c.published);
  // The menu can only travel with a message of its own, so both greetings carry it.
  await ctx.reply(t(user.language, forCourse ? "welcomeCourse" : "welcome"), {
    reply_markup: forCourse && open && !admin ? courseMenuKeyboard(user.language) : mainMenuKeyboard(user.language, admin, open),
  });
  if (forCourse && !(await showWelcome(ctx, user))) await showCourses(ctx, user);
}
