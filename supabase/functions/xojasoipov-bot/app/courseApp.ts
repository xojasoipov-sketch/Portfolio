import { Api } from "npm:grammy@1.31.0";
import { env, requireBotToken } from "../config.ts";
import {
  beginPurchase,
  enterWaitlist,
  lessonFor,
  purchaseText,
  recordDone,
  recordOpen,
  sendGuide,
} from "../bot/handlers/course.ts";
import { trackEvent } from "../db/analytics.ts";
import { cacheLessonVideo, canOpen, canSee, getCourseCard, hasContent, listCourses, listLessons, listMemberships, saleOpen } from "../db/course.ts";
import type { UserRow } from "../db/types.ts";
import { isAdmin, upsertUser } from "../db/users.ts";
import { checkRateLimit } from "../security/rateLimit.ts";
import { escapeTelegramHtml } from "../security/validation.ts";
import { logger } from "../utils/logger.ts";
import { verifyInitData } from "./initData.ts";

/**
 * The server side of the courses mini app (public/kurs). One POST per action,
 * each carrying Telegram's signed initData. Every rule about who may open or
 * buy what lives in the same functions the chat uses.
 */

/** The site's domain first, then the address it had before the domain. */
const ORIGINS = ["https://xojasoipov.uz", "https://xojasoipov-sketch.github.io"];
const HEADERS = {
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });
const MAX_BODY = 16_000;

/** The body, or null once it passes the limit: a stranger must not be able to fill the memory the bot runs in. */
async function readSmall(req: Request): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += value;
    if (text.length > MAX_BODY) {
      await reader.cancel().catch(() => {});
      return null;
    }
  }
}

/** boot loads the bot's settings; it runs inside the try so that a failed start still answers in words. */
export async function handleCourseApp(req: Request, boot: () => Promise<unknown> = async () => {}): Promise<Response> {
  const res = await answer(req, boot);
  const origin = req.headers.get("Origin") ?? "";
  res.headers.set("Access-Control-Allow-Origin", ORIGINS.includes(origin) ? origin : ORIGINS[0]!);
  res.headers.set("Vary", "Origin");
  return res;
}

async function answer(req: Request, boot: () => Promise<unknown>): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== "POST") return reply({ error: "POST kerak" }, 405);
  try {
    const raw = await readSmall(req);
    if (raw === null) return reply({ error: "So'rov juda katta" }, 413);
    let input: Record<string, unknown>;
    try {
      input = Object(JSON.parse(raw));
    } catch {
      return reply({ error: "So'rov noto'g'ri" }, 400);
    }
    await boot();
    const from = await verifyInitData(String(input.init ?? ""), requireBotToken());
    if (!from) return reply({ error: "Ilovani botdan qayta oching.", reopen: true }, 401);
    // Its own allowance (the minus sign), so tapping here never mutes them in the chat.
    if (checkRateLimit(-from.id, 20) !== "allow") return reply({ error: "Juda tez bosyapsiz. 10 soniyadan keyin urining." }, 429);
    const user = await upsertUser({
      telegramUserId: from.id,
      telegramUsername: from.username ? `@${from.username}` : null,
      firstName: from.first_name ?? null,
    });
    return await act(user, String(input.action ?? ""), String(input.course ?? ""), Number(input.slot));
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err) }, "course app request failed");
    return reply({ error: "Hozir ochilmadi. Birozdan so'ng qayta urining." }, 500);
  }
}

async function act(user: UserRow, action: string, courseId: string, slot: number): Promise<Response> {
  if (action === "home") {
    await trackEvent(user.id, "course_open");
    return reply(await home(user));
  }

  if (action === "wait") {
    if (!(await enterWaitlist(user, courseId))) return reply({ error: "Kurs topilmadi." }, 404);
    return reply(await home(user));
  }

  if (action === "buy") {
    const purchase = await beginPurchase(user, courseId);
    if (typeof purchase === "string") return reply({ error: purchase }, 409);
    // The receipt is sent in the chat, so the same details wait for them there.
    const told = await new Api(requireBotToken())
      .sendMessage(user.telegram_user_id, purchaseText(purchase), { parse_mode: "HTML" })
      .then(() => true, () => false);
    return reply({ ...purchase, told });
  }

  if (action === "lesson" || action === "done" || action === "video" || action === "pdf") {
    const lesson = await lessonFor(user, courseId, slot);
    if (typeof lesson === "string") return reply({ error: lesson }, 403);
    if (action === "done") {
      await recordDone(user, courseId, slot);
      return reply(await home(user));
    }
    if (action === "pdf") {
      if (!lesson.pdf) return reply({ error: "Bu darsda qo'llanma yo'q." }, 404);
      return (await sendGuide(new Api(requireBotToken()), user, lesson))
        ? reply({ ok: true })
        : reply({ error: "Qo'llanma yuborilmadi. Botga /start yozib, qayta urining." }, 502);
    }
    if (action === "video") {
      if (!lesson.video) return reply({ error: "Bu darsda video yo'q." }, 404);
      const sent = await new Api(requireBotToken())
        .sendVideo(user.telegram_user_id, lesson.video, {
          caption: `<b>${slot}-dars. ${escapeTelegramHtml(lesson.title)}</b>`,
          parse_mode: "HTML",
          supports_streaming: true,
          protect_content: !lesson.is_free,
        })
        .then(
          async (message) => {
            // As in the chat: a paid address becomes Telegram's own id after the first send.
            if (!lesson.is_free && lesson.video!.startsWith("https://")) {
              await cacheLessonVideo(courseId, slot, lesson.video!, message.video.file_id).catch((err) =>
                logger.warn({ err: String(err) }, "app: video id not saved"),
              );
            }
            return true;
          },
          (err) => (logger.error({ err: String(err), courseId, slot }, "app: lesson video not sent"), false),
        );
      return sent ? reply({ ok: true }) : reply({ error: "Video yuborilmadi. Botga /start yozib, qayta urining." }, 502);
    }
    await recordOpen(user, courseId, slot);
    const url = publicVideo(lesson);
    return reply({ slot, title: lesson.title, body: lesson.body, video: url, chatVideo: Boolean(lesson.video) && !url, pdf: Boolean(lesson.pdf) });
  }
  return reply({ error: "Noma'lum amal" }, 400);
}

/** Only a free lesson's public address may reach the page. A paid video, and
 *  anything stored as a Telegram file, is delivered in the chat. */
function publicVideo(lesson: { is_free: boolean; video: string | null }): string | null {
  return lesson.is_free && lesson.video?.startsWith("https://") ? lesson.video : null;
}

/** Everything the shelf and the course screens draw. Never carries lesson text or the card number. */
async function home(user: UserRow) {
  const [courses, members, card, admin] = await Promise.all([
    listCourses(),
    listMemberships(user.id),
    getCourseCard(),
    isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS),
  ]);
  return {
    name: user.first_name ?? "",
    courses: await Promise.all(
      courses.map(async (c) => {
        const member = members.find((m) => m.course_id === c.id) ?? null;
        const visible = canSee(c, member, admin);
        const lessons = visible ? await listLessons(c.id) : [];
        return {
          id: c.id,
          title: c.title,
          tagline: c.tagline,
          visible,
          ownerOnly: visible && !c.published && admin,
          status: member?.status ?? "none",
          price: visible ? c.price : null, // may be known before the sale opens
          onSale: saleOpen(c, card, lessons),
          lessons: lessons.map((l) => ({
            slot: l.slot,
            title: l.title,
            free: l.is_free,
            ready: hasContent(l),
            open: canOpen(l, member, admin),
            video: Boolean(l.video),
            src: canOpen(l, member, admin) ? publicVideo(l) : null, // known early so one tap starts it
            done: member?.done.includes(l.slot) ?? false,
          })),
        };
      }),
    ),
  };
}
