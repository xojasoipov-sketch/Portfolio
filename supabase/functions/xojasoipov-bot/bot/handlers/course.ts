import type { Context } from "npm:grammy@1.31.0";
import { InlineKeyboard } from "npm:grammy@1.31.0";
import { env } from "../../config.ts";
import { type AdminSession, clearAdminSession, getAdminSession, setAdminSession } from "../../db/adminSessions.ts";
import { lessonStats, trackEvent } from "../../db/analytics.ts";
import { setConfigValue } from "../../db/botConfig.ts";
import { getOrCreateActiveConversation, setConversationIntent } from "../../db/conversations.ts";
import {
  COURSE_CARD_KEY,
  type Course,
  type CourseLesson,
  type CourseMember,
  addLesson,
  cacheLessonVideo,
  canOpen,
  canSee,
  deleteLesson,
  ensureMember,
  getCourse,
  getCourseCard,
  getMember,
  getOpenPurchase,
  hasContent,
  listCourses,
  listLessons,
  listMembers,
  listPendingReceipts,
  markDone,
  moveMember,
  receiptSeen,
  saleOpen,
  updateCourse,
  updateLesson,
} from "../../db/course.ts";
import type { UserRow } from "../../db/types.ts";
import { t } from "../i18n.ts";
import { COURSE_APP_URL } from "../keyboards.ts";
import { COURSE_LINK, answerQuestion, answersReport } from "./courseWelcome.ts";
import { getUserById, isAdmin } from "../../db/users.ts";
import { escapeTelegramHtml } from "../../security/validation.ts";
import { entitiesToHtml } from "../../utils/entitiesToHtml.ts";
import { logger } from "../../utils/logger.ts";
import { show } from "../../utils/show.ts";
import { sendToMany } from "../../utils/sendToMany.ts";

/**
 * The owner's own courses, sold inside the bot. Free lessons open for everyone;
 * paid ones after the owner has looked at a transfer receipt and tapped
 * approve. There is no payment provider: money goes straight to the owner's
 * card, and the bot never decides by itself that somebody has paid.
 *
 * Course text is Uzbek only, like the lessons.
 */

export const HELP_URL = "https://t.me/xojasoipov";
const PRIME_URL = "https://primeos.uz";
/** Telegram's limit is 4096 characters; the rest is room for the lesson title. */
const MAX_LESSON_BODY = 3800;

const userIsAdmin = (user: UserRow) => isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS);
const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

// ---------------------------------------------------------------------------
// Reader
// ---------------------------------------------------------------------------

/** The shelf: every course, open or being prepared. */
export async function showCourses(ctx: Context, user: UserRow, edit = false): Promise<void> {
  const [courses, admin] = await Promise.all([listCourses(), userIsAdmin(user)]);
  const kb = new InlineKeyboard();
  // Telegram refuses the whole message if this kind of button is sent to a group.
  if (ctx.chat?.type === "private") kb.webApp("📱 Kurslar ilovasini ochish", COURSE_APP_URL).row();
  for (const c of courses) kb.text(`${c.published ? "🎓" : "🛠"} ${c.title}`, `crs:c:${c.id}`).row();
  kb.text("🤖 Biznesimga yordamchi kerak", "crs:prime").row().url("💬 Savol berish", HELP_URL);
  const lines = ["🎓 <b>Kurslar</b>", "", "Har darsda bitta ish qilasiz va natijasini o'zingiz ko'rasiz. Birinchi darslar bepul."];
  if (courses.some((c) => !c.published)) lines.push("", "🛠 belgili kurslar tayyorlanmoqda, ochilganda xabar beramiz.");
  if (admin && courses.every((c) => !c.published)) lines.push("", "⚠️ <i>Hali birorta kurs ochilmagan. Menyudagi tugmani faqat siz ko'ryapsiz.</i>");
  if (!edit) await trackEvent(user.id, "course_open");
  await show(ctx, lines.join("\n"), kb, edit);
}

export function courseCard(
  course: Course,
  card: string | null,
  lessons: CourseLesson[],
  member: CourseMember | null,
  admin: boolean,
): { text: string; kb: InlineKeyboard } {
  const kb = new InlineKeyboard();
  const lines = [`🎓 <b>${escapeTelegramHtml(course.title)}</b>`, "", escapeTelegramHtml(course.tagline), ""];
  const waiting = member?.status === "waitlist" || member?.status === "waitpaid";

  if (!canSee(course, member, admin)) {
    lines.push(waiting ? "🔔 Kurs tayyorlanmoqda. Ochilganda shu yerga xabar keladi." : "Kurs tayyorlanmoqda. Ochilganda xabar beraymi?");
    if (!waiting) kb.text("🔔 Ha, xabar bering", `crs:wait:${course.id}`).row();
    return { text: lines.join("\n"), kb: kb.text("⬅️ Kurslar", "crs:home") };
  }

  const done = new Set(member?.done ?? []);
  lines.push(`Jami ${lessons.length} ta dars, ${lessons.filter((l) => l.is_free).length} tasi bepul.`);
  if (done.size > 0) lines.push(`Siz bajardingiz: ${done.size}/${lessons.length}`);
  if (!course.published && admin) lines.push("", "⚠️ <i>Kurs yopiq. Uni hozir faqat siz ko'ryapsiz.</i>");

  for (const l of lessons) {
    const mark = done.has(l.slot) ? "✅" : !hasContent(l) ? "🛠" : canOpen(l, member, admin) ? "▶️" : "🔒";
    kb.text(`${mark} ${l.slot}. ${l.title}`, `crs:l:${course.id}:${l.slot}`).row();
  }
  if (member?.status === "pending") {
    lines.push("", "⏳ Chekingiz tekshirilmoqda.");
  } else if (member?.status !== "approved" && lessons.some((l) => !l.is_free)) {
    if (saleOpen(course, card, lessons)) kb.text(`🔓 To'liq kurs: ${course.price}`, `crs:buy:${course.id}`).row();
    else if (waiting) lines.push("", "🔔 To'liq kurs ochilganda sizga xabar beramiz.");
    else kb.text("🔔 To'liq kurs ochilsa xabar bering", `crs:wait:${course.id}`).row();
  }
  kb.text("🛠 Menga qilib bering", "crs:hire").row().text("⬅️ Kurslar", "crs:home").url("💬 Savol berish", HELP_URL);
  return { text: lines.join("\n"), kb };
}

export async function showCourse(ctx: Context, user: UserRow, courseId: string, edit = false): Promise<void> {
  const [course, card, lessons, member, admin] = await Promise.all([
    getCourse(courseId),
    getCourseCard(),
    listLessons(courseId),
    getMember(user.id, courseId),
    userIsAdmin(user),
  ]);
  if (!course) return showCourses(ctx, user, edit);
  const { text, kb } = courseCard(course, card, lessons, member, admin);
  await show(ctx, text, kb, edit);
}

/** The lesson if this person may open it, otherwise the reason in words. The chat and the mini app share this gate. */
export async function lessonFor(user: UserRow, courseId: string, slot: number): Promise<CourseLesson | string> {
  const [course, lessons, member, admin] = await Promise.all([
    getCourse(courseId),
    listLessons(courseId),
    getMember(user.id, courseId),
    userIsAdmin(user),
  ]);
  const lesson = lessons.find((l) => l.slot === slot);
  if (!course || !lesson || !canSee(course, member, admin)) return "Bu dars hozir ochiq emas.";
  if (!hasContent(lesson)) return "Bu dars hali tayyorlanmoqda.";
  if (!canOpen(lesson, member, admin)) return "Bu dars to'liq kursda ochiladi.";
  return lesson;
}

async function openLesson(ctx: Context, user: UserRow, courseId: string, slot: number): Promise<CourseLesson | null> {
  const lesson = await lessonFor(user, courseId, slot);
  if (typeof lesson !== "string") return lesson;
  await ctx.answerCallbackQuery({ text: lesson, show_alert: true });
  return null;
}

/** The student panel lists what a person has started; the owner's own previews are not readers. */
export async function recordOpen(user: UserRow, courseId: string, slot: number): Promise<void> {
  if (await userIsAdmin(user)) return;
  await ensureMember(user.id, courseId, user.telegram_user_id);
  await trackEvent(user.id, "course_lesson_open", { course: courseId, slot });
}

export async function recordDone(user: UserRow, courseId: string, slot: number): Promise<void> {
  await markDone(await ensureMember(user.id, courseId, user.telegram_user_id), slot);
  if (!(await userIsAdmin(user))) await trackEvent(user.id, "course_lesson_done", { course: courseId, slot });
}

async function showLesson(ctx: Context, user: UserRow, courseId: string, slot: number): Promise<void> {
  const lesson = await openLesson(ctx, user, courseId, slot);
  if (!lesson) return;
  await ctx.answerCallbackQuery();

  const title = `<b>${slot}-dars. ${escapeTelegramHtml(lesson.title)}</b>`;
  const kb = new InlineKeyboard();
  if (lesson.pdf) kb.text("📄 PDF qo'llanma", `crs:p:${courseId}:${slot}`).row();
  kb.text("✅ Bajardim", `crs:d:${courseId}:${slot}`).row().text("⬅️ Darslar", `crs:c:${courseId}`);
  const text = lesson.body.trim();
  // protect_content: a paid lesson can't be forwarded or saved with one tap.
  const common = { parse_mode: "HTML" as const, protect_content: !lesson.is_free };
  let videoFailed = false;

  if (lesson.video) {
    try {
      const sent = await ctx.replyWithVideo(lesson.video, {
        ...common,
        caption: title,
        supports_streaming: true,
        reply_markup: text ? undefined : kb,
      });
      // Telegram has the file now; its own id is instant next time.
      // A free one keeps its address: the mini app plays it from there.
      if (sent.video && !lesson.is_free && lesson.video.startsWith("https://")) {
        // The video is already with the reader: a failed cache write must not be told as a failed video.
        await cacheLessonVideo(courseId, slot, lesson.video, sent.video.file_id).catch((err) =>
          logger.warn({ err: errorText(err), courseId, slot }, "lesson video id not cached"),
        );
      }
    } catch (err) {
      videoFailed = true;
      logger.error({ err: errorText(err), courseId, slot }, "lesson video not sent");
    }
  }
  if (text) {
    await ctx.reply(`${title}\n\n${text}`, { ...common, link_preview_options: { is_disabled: true }, reply_markup: kb });
  }
  if (videoFailed) await ctx.reply("Video hozir yuborilmadi. Birozdan so'ng darsni qayta oching.");
  await recordOpen(user, courseId, slot);
}

/**
 * The lesson's guide, as a file. Not protected even when paid: it is made to be
 * saved and handed to Claude, which a protected file would not allow.
 */
export async function sendGuide(api: Context["api"], user: UserRow, lesson: CourseLesson): Promise<boolean> {
  try {
    await api.sendDocument(user.telegram_user_id, lesson.pdf!, {
      caption: `📄 <b>${lesson.slot}-dars qo'llanmasi</b>\n\nFaylni Claude'ga biriktiring va yozing: «Shu qo'llanma bo'yicha menga yasab ber». Qolganini u o'zi so'raydi.`,
      parse_mode: "HTML",
    });
  } catch (err) {
    logger.error({ err: errorText(err), courseId: lesson.course_id, slot: lesson.slot }, "lesson guide not sent");
    return false;
  }
  if (!(await userIsAdmin(user))) await trackEvent(user.id, "course_guide", { course: lesson.course_id, slot: lesson.slot });
  return true;
}

async function showGuide(ctx: Context, user: UserRow, courseId: string, slot: number): Promise<void> {
  const lesson = await openLesson(ctx, user, courseId, slot);
  if (!lesson) return;
  await ctx.answerCallbackQuery();
  if (!lesson.pdf || !(await sendGuide(ctx.api, user, lesson))) {
    await ctx.reply("Qo'llanma hozir yuborilmadi. Birozdan so'ng qayta urinib ko'ring.");
  }
}

async function finishLesson(ctx: Context, user: UserRow, courseId: string, slot: number): Promise<void> {
  if (!(await openLesson(ctx, user, courseId, slot))) return;
  await recordDone(user, courseId, slot);
  await ctx.answerCallbackQuery({ text: "Zo'r! Belgilab qo'ydim ✅" });
  await showCourse(ctx, user, courseId);
}

/** Puts the person on the right list; false when there is no such course. */
export async function enterWaitlist(user: UserRow, courseId: string): Promise<boolean> {
  const course = await getCourse(courseId);
  if (!course) return false;
  await ensureMember(user.id, courseId, user.telegram_user_id);
  const list = course.published ? "waitpaid" : "waitlist";
  const moved = await moveMember(user.id, courseId, ["none", "waitlist", "awaiting", "rejected"], list);
  if (moved) await trackEvent(user.id, "course_waitlist", { course: courseId });
  return true;
}

async function joinWaitlist(ctx: Context, user: UserRow, courseId: string): Promise<void> {
  if (!(await enterWaitlist(user, courseId))) {
    await ctx.answerCallbackQuery();
    return;
  }
  await ctx.answerCallbackQuery({ text: "Yozib qo'ydim. Ochilganda xabar beraman." });
  await showCourse(ctx, user, courseId, true);
}

/** Opens a purchase and returns what the buyer needs, or the reason it can't be opened. */
export async function beginPurchase(user: UserRow, courseId: string): Promise<{ title: string; price: string; card: string } | string> {
  const [course, card, lessons] = await Promise.all([getCourse(courseId), getCourseCard(), listLessons(courseId)]);
  if (!course || !saleOpen(course, card, lessons)) return "To'liq kurs hozir sotuvda emas.";
  await ensureMember(user.id, courseId, user.telegram_user_id);
  const moved = await moveMember(user.id, courseId, ["none", "waitlist", "waitpaid", "awaiting", "rejected"], "awaiting", {
    price: course.price,
  });
  if (!moved) return "Chekingiz tekshirilmoqda yoki kurs sizga ochiq.";
  await trackEvent(user.id, "course_buy_open", { course: courseId });
  return { title: course.title, price: course.price!, card: card! };
}

export const purchaseText = (p: { title: string; price: string; card: string }) =>
  [
    `🔓 <b>${escapeTelegramHtml(p.title)}</b>`,
    `To'liq kurs: ${escapeTelegramHtml(p.price)}`,
    "",
    "1. Shu kartaga o'tkazing:",
    `<code>${escapeTelegramHtml(p.card)}</code>`,
    "2. Chekni rasm yoki PDF qilib shu yerga yuboring.",
    "",
    "Chekni Saidburxonning o'zi ko'radi. Tasdiqlagach darslar ochiladi va sizga xabar keladi.",
  ].join("\n");

async function startPurchase(ctx: Context, user: UserRow, courseId: string): Promise<void> {
  const purchase = await beginPurchase(user, courseId);
  if (typeof purchase === "string") {
    await ctx.answerCallbackQuery({ text: purchase, show_alert: true });
    return;
  }
  await ctx.answerCallbackQuery();
  await ctx.reply(purchaseText(purchase), {
    parse_mode: "HTML",
    reply_markup: new InlineKeyboard().url("💬 Savol berish", HELP_URL),
  });
}

/** A photo or file sent privately: the receipt of an open purchase, or a stray the sender is told about. */
export async function handleReceipt(ctx: Context, user: UserRow): Promise<void> {
  if (ctx.chat?.type !== "private") return;
  const photo = ctx.message?.photo?.at(-1);
  const file = photo ?? ctx.message?.document;
  if (!file) return;
  const awaited = (await getAdminSession(user.telegram_user_id))?.action;
  if (awaited === "crs_video" || awaited === "crs_pdf") {
    await ctx.reply(
      awaited === "crs_pdf" ? "Bu PDF emas. PDF faylni yuboring." : "Bu video emas yoki fayl bo'lib keldi. Uni oddiy video qilib yuboring.",
      { reply_markup: cancelKb() },
    );
    return;
  }

  const member = await getOpenPurchase(user.id);
  if (!member) {
    await ctx.reply("Rasm va fayllarni o'qiy olmayman. Savolingizni matn qilib yozing.");
    return;
  }
  if (member.status === "pending") {
    // They may be paying for a second course: name the one being checked and say how to send the other receipt.
    const title = (await getCourse(member.course_id))?.title ?? member.course_id;
    await ctx.reply(
      `«${title}» kursi uchun chekingiz tekshirilmoqda, javob shu yerga keladi. Bu rasm yuborilmadi. Boshqa kurs uchun to'lagan bo'lsangiz, o'sha kursni ochib sotib olish tugmasini bosing va chekni qayta yuboring.`,
    );
    return;
  }

  const courseId = member.course_id;
  const attempt = member.attempt + 1;
  const moved = await moveMember(
    user.id,
    courseId,
    ["awaiting", "rejected"],
    "pending",
    { attempt, receipt_file_id: file.file_id, receipt_unique_id: file.file_unique_id },
    member.attempt,
  );
  if (!moved) return; // the second photo of an album lost the race

  const reached = await sendReceiptCard(ctx, env.TELEGRAM_ADMIN_IDS, moved, user);
  if (reached === 0) {
    // Nobody saw it, so don't leave the buyer waiting on a check that isn't happening.
    await moveMember(user.id, courseId, ["pending"], "awaiting", {}, attempt);
    await ctx.reply("Chekni yetkaza olmadim. Birozdan so'ng qayta yuboring yoki @xojasoipov ga yozing.");
    return;
  }
  await trackEvent(user.id, "course_receipt", { course: courseId });
  await ctx.reply("✅ Chek yuborildi. Tekshirilgach shu yerga javob keladi.");
}

/** Puts a pending receipt in front of the owner with its two buttons. Returns how many admins got it. */
async function sendReceiptCard(
  ctx: Context,
  adminIds: number[],
  member: CourseMember,
  buyer: Pick<UserRow, "first_name" | "telegram_username">,
): Promise<number> {
  const [reused, course] = await Promise.all([
    receiptSeen(member.receipt_unique_id!, member.user_id, member.course_id),
    getCourse(member.course_id),
  ]);
  const caption = [
    "🧾 <b>Kurs uchun chek</b>",
    "",
    `🎓 ${escapeTelegramHtml(course?.title ?? member.course_id)}`,
    `👤 ${escapeTelegramHtml(buyer.first_name ?? "—")} ${escapeTelegramHtml(buyer.telegram_username ?? "")}`.trim(),
    `💵 Ko'rsatilgan narx: ${escapeTelegramHtml(member.price ?? "—")}`,
    reused ? "\n⚠️ <b>Aynan shu chek boshqa xarid uchun ham yuborilgan.</b>" : "",
    "\nPul kartangizga tushganini ko'rib, keyin tasdiqlang.",
  ]
    .filter(Boolean)
    .join("\n");
  const at = `${member.user_id}:${member.attempt}:${member.course_id}`;
  const kb = new InlineKeyboard()
    .text("✅ Pul tushdi, kursni och", `adm:crs:ok:${at}`)
    .row()
    .text("❌ Rad etish", `adm:crs:no:${at}`);

  let reached = 0;
  const file = member.receipt_file_id!;
  const options = { caption, parse_mode: "HTML" as const, reply_markup: kb };
  for (const adminId of adminIds) {
    try {
      // The row doesn't say which kind of file it was; Telegram refuses the wrong one.
      await ctx.api.sendPhoto(adminId, file, options).catch(() => ctx.api.sendDocument(adminId, file, options));
      reached += 1;
    } catch (err) {
      logger.error({ err: errorText(err) }, "receipt not delivered to admin");
    }
  }
  return reached;
}

/** Every receipt still waiting, sent to the owner again: a card can be deleted or lost. */
async function resendReceipts(ctx: Context, courseId: string): Promise<void> {
  for (const m of await listMembers(courseId, "pending")) {
    const buyer = await getUserById(m.user_id);
    if (buyer) await sendReceiptCard(ctx, [ctx.from!.id], m, buyer);
  }
}

/** From the courses back to the portfolio side: the next message opens a project request. */
export async function startHire(ctx: Context, user: UserRow, from = "course"): Promise<void> {
  const conversation = await getOrCreateActiveConversation(user.id);
  await setConversationIntent(conversation.id, "HIRE");
  await trackEvent(user.id, "project_inquiry", { from });
  await ctx.reply(t(user.language, "hirePrompt"));
}

export async function handleCourseCallback(ctx: Context, user: UserRow, data: string): Promise<void> {
  const [, route, courseId = "", slot] = data.split(":");
  if (route === "l") return showLesson(ctx, user, courseId, Number(slot));
  if (route === "d") return finishLesson(ctx, user, courseId, Number(slot));
  if (route === "p") return showGuide(ctx, user, courseId, Number(slot));
  if (route === "q") return answerQuestion(ctx, user, Number(courseId), Number(slot));
  if (route === "wait") return joinWaitlist(ctx, user, courseId);
  if (route === "buy") return startPurchase(ctx, user, courseId);
  await ctx.answerCallbackQuery();
  if (route === "c") return showCourse(ctx, user, courseId, true);
  if (route === "hire") return startHire(ctx, user);
  if (route === "prime") {
    await trackEvent(user.id, "prime_open", { from: "course" });
    return show(
      ctx,
      "🤖 <b>PRIME OS</b>\n\nKompyuteringizda ishlaydigan yordamchi. Siz aytasiz, PRIME bajaradi: mijozga javob, post, hisob, eslatma.",
      new InlineKeyboard()
        .url("Batafsil", PRIME_URL)
        .text("📝 Ariza qoldirish", "crs:hire")
        .row()
        .text("⬅️ Kurslar", "crs:home"),
      true,
    );
  }
  if (route === "home") await showCourses(ctx, user, true);
}

// ---------------------------------------------------------------------------
// Admin ("adm:crs:*"; the caller has already re-checked isAdmin)
// ---------------------------------------------------------------------------

const cancelKb = () => new InlineKeyboard().text("❌ Bekor qilish", "adm:cancel");

async function showAdminCourses(ctx: Context, edit: boolean): Promise<void> {
  const [courses, card, receipts] = await Promise.all([listCourses(), getCourseCard(), listPendingReceipts()]);
  const kb = new InlineKeyboard();
  const waiting = (id: string) => receipts.filter((r) => r.course_id === id).length;
  for (const c of courses) kb.text(`${c.published ? "🟢" : "🔴"} ${c.title}${waiting(c.id) ? ` · 🧾 ${waiting(c.id)}` : ""}`, `adm:crs:c:${c.id}`).row();
  kb.text(card ? "💳 Kartani almashtirish" : "💳 Karta qo'yish", "adm:crs:card").row().text("⬅️ Admin panel", "adm:root");
  await show(ctx, `🎓 <b>Kurslar</b>\n\n🟢 ochiq · 🔴 faqat siz ko'rasiz\nKarta: ${card ? "qo'yilgan" : "qo'yilmagan"}`, kb, edit);
}

async function showAdminCourse(ctx: Context, id: string, edit: boolean): Promise<void> {
  const [course, card, lessons, pending, approved, waitlist, waitpaid, stats] = await Promise.all([
    getCourse(id),
    getCourseCard(),
    listLessons(id),
    listMembers(id, "pending"),
    listMembers(id, "approved"),
    listMembers(id, "waitlist"),
    listMembers(id, "waitpaid"),
    lessonStats(id),
  ]);
  if (!course) return showAdminCourses(ctx, edit);
  const ready = (await peopleToTell(id)).length;
  const missing = lessons.filter((l) => !hasContent(l)).map((l) => l.slot);
  const lines = [
    `🎓 <b>${escapeTelegramHtml(course.title)}</b>`,
    "",
    `Holati: ${course.published ? "ochiq" : "yopiq, faqat siz ko'rasiz"}`,
    `Sotuv: ${saleOpen(course, card, lessons) ? "ochiq" : "yopiq"}`,
    `Narx: ${escapeTelegramHtml(course.price ?? "qo'yilmagan")}`,
    `Darslar: ${lessons.length} ta${missing.length ? `, tayyor emas: ${missing.join(", ")}` : ""}`,
    "",
    `🔔 Kutayotganlar: ${waitlist.length + waitpaid.length} · 🧾 Chek: ${pending.length} · 👥 O'quvchilar: ${approved.length}`,
  ];
  if (stats.size > 0) {
    lines.push("", "👁 <b>Darslarni necha kishi ko'rdi</b>");
    for (const l of lessons) {
      const s = stats.get(l.slot);
      if (s) lines.push(`${l.slot}-dars: ${s.opened} kishi ochdi, ${s.done} kishi bajardi`);
    }
  }
  const kb = new InlineKeyboard()
    .text(course.published ? "🔴 Kursni yopish" : "🟢 Kursni ochish", `adm:crs:pub:${id}:${course.published ? 0 : 1}`)
    .row()
    .text("💵 Narx", `adm:crs:price:${id}`)
    .text("📚 Darslar", `adm:crs:ls:${id}`)
    .row();
  if (await answersReport(id)) {
    lines.push("", `🔗 Kanal uchun havola: ${COURSE_LINK}`);
    kb.text("📝 So'rovnoma javoblari", `adm:crs:an:${id}`).row();
  }
  if (pending.length > 0) kb.text(`🧾 Cheklarni ko'rish (${pending.length})`, `adm:crs:rc:${id}`).row();
  if (ready > 0) kb.text(`🔔 Kutayotgan ${ready} kishiga yozish`, `adm:crs:nw:${id}`).row();
  await show(ctx, lines.join("\n"), kb.text("⬅️ Kurslar", "adm:crs"), edit);
}

async function showAdminLessons(ctx: Context, id: string): Promise<void> {
  const kb = new InlineKeyboard();
  for (const l of await listLessons(id)) {
    kb.text(`${hasContent(l) ? "✅" : "🛠"} ${l.slot}. ${l.title}${l.is_free ? " (bepul)" : ""}`, `adm:crs:e:${id}:${l.slot}`).row();
  }
  kb.text("➕ Yangi dars", `adm:crs:add:${id}`).row();
  await show(ctx, "📚 <b>Darslar</b>\n\nO'zgartirish uchun darsni tanlang:", kb.text("⬅️ Orqaga", `adm:crs:c:${id}`), true);
}

async function showAdminLesson(ctx: Context, id: string, slot: number, edit: boolean): Promise<void> {
  const lesson = (await listLessons(id)).find((l) => l.slot === slot);
  if (!lesson) return showAdminLessons(ctx, id);
  const at = `${id}:${slot}`;
  const kb = new InlineKeyboard()
    .text("✏️ Nomi", `adm:crs:t:${at}`)
    .text("📝 Matni", `adm:crs:b:${at}`)
    .row()
    .text(lesson.video ? "🎬 Videoni almashtirish" : "🎬 Video qo'shish", `adm:crs:v:${at}`)
    .row()
    .text(lesson.pdf ? "📄 PDFni almashtirish" : "📄 PDF qo'shish", `adm:crs:pdf:${at}`)
    .row()
    .text(lesson.is_free ? "🔒 Pullik qilish" : "🎁 Bepul qilish", `adm:crs:free:${at}:${lesson.is_free ? 0 : 1}`)
    .row();
  // Only an empty one can go: nobody has opened, finished or bought it.
  if (hasContent(lesson)) kb.text("👀 Darsni ko'rish", `crs:l:${at}`).row();
  else kb.text(lesson.pdf ? "🗑 Darsni PDF bilan o'chirish" : "🗑 Bo'sh darsni o'chirish", `adm:crs:del:${at}`).row();
  await show(
    ctx,
    [
      `📖 <b>${slot}. ${escapeTelegramHtml(lesson.title)}</b>`,
      "",
      `Turi: ${lesson.is_free ? "bepul" : "to'liq kursda"}`,
      `Matn: ${lesson.body.trim() ? "bor" : "yo'q"}`,
      `Video: ${lesson.video ? "bor" : "yo'q"}`,
      `PDF: ${lesson.pdf ? "bor" : "yo'q"}`,
      ...(hasContent(lesson) || lesson.is_free ? [] : ["", "Matn yoki video qo'yilmaguncha to'liq kurs sotilmaydi."]),
    ].join("\n"),
    kb.text("⬅️ Darslar", `adm:crs:ls:${id}`),
    edit,
  );
}

async function setPublished(ctx: Context, id: string, on: boolean): Promise<void> {
  if (on && !(await listLessons(id)).some((l) => l.is_free && hasContent(l))) {
    await ctx.answerCallbackQuery({ text: "Avval kamida bitta bepul dars tayyor bo'lsin.", show_alert: true });
    return;
  }
  await updateCourse(id, { published: on });
  await ctx.answerCallbackQuery({ text: on ? "Kurs ochildi" : "Kurs yopildi" });
  await showAdminCourse(ctx, id, true);
}

/** The owner's decision on a receipt. Acts once, and only on the receipt it was sent with. */
async function decideReceipt(ctx: Context, userId: string, attempt: number, id: string, approve: boolean): Promise<void> {
  const member = await moveMember(
    userId,
    id,
    ["pending"],
    approve ? "approved" : "rejected",
    { decided_by: ctx.from?.id ?? null, decided_at: new Date().toISOString() },
    attempt,
  );
  if (!member) {
    await ctx.answerCallbackQuery({ text: "Bu chek allaqachon ko'rib chiqilgan.", show_alert: true });
    return;
  }
  // From here on the buyer must hear about it, even if this tap is too old to answer.
  await ctx.answerCallbackQuery({ text: approve ? "Kurs ochildi" : "Rad etildi" }).catch(() => {});
  await trackEvent(userId, approve ? "course_paid" : "course_rejected", { course: id });

  let told = true;
  try {
    await ctx.api.sendMessage(
      member.telegram_user_id,
      approve
        ? "🎉 To'lov tasdiqlandi. Hamma darslar sizga ochildi."
        : "To'lov tasdiqlanmadi. Chekni tekshirib, shu yerga qayta yuboring yoki @xojasoipov ga yozing.",
      { reply_markup: approve ? new InlineKeyboard().text("🎓 Darslarni ochish", `crs:c:${id}`) : undefined },
    );
  } catch (err) {
    told = false;
    logger.warn({ err: errorText(err) }, "buyer not told about the decision");
  }
  const result = approve ? "✅ Tasdiqlandi, kurs ochildi." : "❌ Rad etildi.";
  await ctx.editMessageReplyMarkup().catch(() => {});
  await ctx.reply(told ? result : `${result}\n⚠️ Xaridorga xabar bormadi, unga o'zingiz yozing.`);
}

/** Those whose wait is over: the course opened, or its paid part went on sale. */
async function peopleToTell(id: string): Promise<CourseMember[]> {
  const [course, card, lessons] = await Promise.all([getCourse(id), getCourseCard(), listLessons(id)]);
  if (!course?.published) return [];
  return [
    ...(await listMembers(id, "waitlist")),
    ...(saleOpen(course, card, lessons) ? await listMembers(id, "waitpaid") : []),
  ];
}

async function notifyWaitlist(ctx: Context, id: string): Promise<void> {
  const [course, waiting] = await Promise.all([getCourse(id), peopleToTell(id)]);
  await ctx.answerCallbackQuery().catch(() => {});
  await ctx.editMessageReplyMarkup().catch(() => {});
  // Take people off the list first: a crash halfway may skip someone, never write twice.
  const claimed: CourseMember[] = [];
  for (const m of waiting) {
    if (await moveMember(m.user_id, id, [m.status], "none")) claimed.push(m);
  }
  if (!course || claimed.length === 0) {
    await ctx.reply("Kutayotgan odam yo'q.");
    return;
  }
  const { sent, blocked, failed } = await sendToMany(
    ctx.api,
    claimed.map((m) => m.telegram_user_id),
    `🎓 <b>${escapeTelegramHtml(course.title)}</b>\n\nSiz kutgan kurs ochildi.`,
    new InlineKeyboard().text("🎓 Darslarni ochish", `crs:c:${id}`),
  );
  // A network hiccup is not their fault: they go back on the list for the next try.
  for (const m of claimed.filter((c) => failed.includes(c.telegram_user_id))) {
    await moveMember(m.user_id, id, ["none"], m.status);
  }
  await ctx.reply(`✅ Yuborildi: ${sent} · ❌ Yetmadi: ${blocked + failed.length}`);
}

export async function handleCourseAdminCallback(ctx: Context, parts: string[]): Promise<void> {
  const [route, a = "", b = "", c = ""] = parts;
  const ask = async (action: string, text: string) => {
    await setAdminSession(ctx.from!.id, action, { course: a, slot: Number(b) });
    await ctx.answerCallbackQuery();
    await ctx.reply(text, { parse_mode: "HTML", reply_markup: cancelKb() });
  };

  if (route === "ok" || route === "no") return decideReceipt(ctx, a, Number(b), c, route === "ok");
  if (route === "pub") return setPublished(ctx, a, b === "1");
  if (route === "price") return ask("crs_price", "Kurs narxini yozing. Masalan: <code>299 000 so'm</code>");
  if (route === "card") {
    return ask("crs_card", "Karta raqami va egasini yozing. Uni kurs sotib olayotganlar ko'radi.\n\nMasalan: <code>0000 0000 0000 0000, Ism Familiya</code>");
  }
  if (route === "t") return ask("crs_title", `${b}-darsning yangi nomini yozing:`);
  if (route === "b") return ask("crs_body", `${b}-dars matnini bitta xabar qilib yuboring (${MAX_LESSON_BODY} belgigacha):`);
  if (route === "v") return ask("crs_video", `${b}-dars videosini shu yerga yuboring:`);
  if (route === "pdf") return ask("crs_pdf", `${b}-darsning PDF qo'llanmasini fayl qilib yuboring (20 MB gacha):`);
  if (route === "add") return ask("crs_add", "Yangi darsning nomini yozing (50 belgigacha):");
  if (route === "nwy") return notifyWaitlist(ctx, a);
  if (route === "free") {
    const [course, lessons] = await Promise.all([getCourse(a), listLessons(a)]);
    // The same rule as opening the course: the gift must never be empty.
    if (c !== "1" && course?.published && !lessons.some((l) => l.slot !== Number(b) && l.is_free && hasContent(l))) {
      await ctx.answerCallbackQuery({ text: "Ochiq kursda kamida bitta tayyor bepul dars qolishi kerak.", show_alert: true });
      return;
    }
    await updateLesson(a, Number(b), { is_free: c === "1" });
    await ctx.answerCallbackQuery({ text: c === "1" ? "Endi bepul" : "Endi to'liq kursda" });
    return showAdminLesson(ctx, a, Number(b), true);
  }
  if (route === "del") {
    const lesson = (await listLessons(a)).find((l) => l.slot === Number(b));
    const empty = lesson && !hasContent(lesson);
    if (empty) await deleteLesson(a, lesson.slot);
    await ctx.answerCallbackQuery({ text: empty ? "O'chirildi" : "Bu dars bo'sh emas, o'chirilmadi" });
    return showAdminLessons(ctx, a);
  }

  await ctx.answerCallbackQuery();
  if (route === "c") return showAdminCourse(ctx, a, true);
  if (route === "ls") return showAdminLessons(ctx, a);
  if (route === "rc") return resendReceipts(ctx, a);
  if (route === "an") {
    return show(ctx, (await answersReport(a)) ?? "Bu kursda so'rovnoma yo'q.", new InlineKeyboard().text("⬅️ Orqaga", `adm:crs:c:${a}`), true);
  }
  if (route === "e") return showAdminLesson(ctx, a, Number(b), true);
  if (route === "nw") {
    const count = (await peopleToTell(a)).length;
    return show(
      ctx,
      `🔔 ${count} kishiga "Siz kutgan kurs ochildi" xabari ketadi. Yuborilgan xabar qaytmaydi.`,
      new InlineKeyboard().text("✅ Ha, yuborilsin", `adm:crs:nwy:${a}`).text("⬅️ Yo'q", `adm:crs:c:${a}`),
      true,
    );
  }
  await showAdminCourses(ctx, true);
}

/** Text typed after one of the prompts above. Returns false for sessions that aren't the courses'. */
export async function processCourseSessionText(
  ctx: Context,
  adminId: number,
  session: AdminSession,
  text: string,
): Promise<boolean> {
  const id = String(session.context.course ?? "");
  const slot = Number(session.context.slot);
  switch (session.action) {
    case "crs_price":
      if (text.length > 40 || !/\d/.test(text)) {
        await ctx.reply("Narxda raqam bo'lsin va 40 belgidan oshmasin. Qayta yozing:");
        return true;
      }
      await updateCourse(id, { price: text });
      await clearAdminSession(adminId);
      await showAdminCourse(ctx, id, false);
      return true;
    case "crs_card":
      if (text.length > 100 || text.replace(/\D/g, "").length !== 16) {
        await ctx.reply("Karta raqamida 16 ta raqam bo'lishi kerak. Qayta yozing:");
        return true;
      }
      if (!(await setConfigValue(COURSE_CARD_KEY, text))) {
        await ctx.reply("Saqlab bo'lmadi. Birozdan so'ng qayta yozing.");
        return true;
      }
      await clearAdminSession(adminId);
      await showAdminCourses(ctx, false);
      return true;
    case "crs_title":
    case "crs_add":
      if (text.length < 3 || text.length > 50) {
        await ctx.reply("Nom 3 tadan 50 belgigacha bo'lsin. Qayta yozing:");
        return true;
      }
      if (session.action === "crs_add") {
        const added = await addLesson(id, text);
        await clearAdminSession(adminId);
        await showAdminLesson(ctx, id, added, false);
        return true;
      }
      await updateLesson(id, slot, { title: text });
      break;
    case "crs_body": {
      const body = entitiesToHtml(ctx.message?.text ?? text, ctx.message?.entities);
      if (body.length > MAX_LESSON_BODY) {
        await ctx.reply(`Matn uzun: ${body.length} belgi. ${MAX_LESSON_BODY} dan oshmasin, qisqartirib yuboring:`);
        return true;
      }
      await updateLesson(id, slot, { body });
      break;
    }
    case "crs_video":
      await ctx.reply("Video kutyapman. Matn emas, videoning o'zini yuboring.", { reply_markup: cancelKb() });
      return true;
    case "crs_pdf":
      await ctx.reply("PDF kutyapman. Matn emas, faylning o'zini yuboring.", { reply_markup: cancelKb() });
      return true;
    default:
      return false;
  }
  await clearAdminSession(adminId);
  await showAdminLesson(ctx, id, slot, false);
  return true;
}

/** The video or PDF the admin was just asked for. Returns whether it was one. */
export async function handleLessonFile(ctx: Context, user: UserRow): Promise<boolean> {
  const video = ctx.message?.video;
  const pdf = ctx.message?.document?.mime_type === "application/pdf" ? ctx.message.document : undefined;
  if (!(video || pdf) || ctx.chat?.type !== "private" || !(await userIsAdmin(user))) return false;
  const session = await getAdminSession(user.telegram_user_id);
  if (session?.action !== (video ? "crs_video" : "crs_pdf")) return false;
  const id = String(session.context.course);
  const slot = Number(session.context.slot);
  await updateLesson(id, slot, video ? { video: video.file_id } : { pdf: pdf!.file_id });
  await clearAdminSession(user.telegram_user_id);
  await ctx.reply(video ? "✅ Video saqlandi." : "✅ PDF saqlandi.");
  await showAdminLesson(ctx, id, slot, false);
  return true;
}
