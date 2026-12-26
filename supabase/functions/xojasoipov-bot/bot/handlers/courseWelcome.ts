import type { Context } from "npm:grammy@1.31.0";
import { InlineKeyboard } from "npm:grammy@1.31.0";
import { env } from "../../config.ts";
import { trackEvent } from "../../db/analytics.ts";
import {
  type Course,
  ensureMember,
  getCourse,
  getCourseCard,
  getMember,
  hasContent,
  listAnswers,
  listLessons,
  moveMember,
  saleOpen,
  saveAnswers,
} from "../../db/course.ts";
import type { UserRow } from "../../db/types.ts";
import { isAdmin } from "../../db/users.ts";
import { escapeTelegramHtml } from "../../security/validation.ts";
import { show } from "../../utils/show.ts";
import { COURSE_APP_URL } from "../keyboards.ts";

/**
 * The way in from a channel post (?start=kurs): what the course gives, ten
 * short questions, a place on the list and the free lessons as a gift.
 * People who come through the menu skip all of this and open the courses.
 */

const COURSE = "bot"; // the questions below are about this course

export const QUESTIONS: [question: string, ...options: string[]][] = [
  ["Kursdan eng ko'p nimani xohlaysiz?", "Qo'shimcha daromad", "O'z biznesimga kerak", "Yangi kasb", "Shunchaki qiziq"],
  ["Hozir nima bilan shug'ullanasiz?", "O'z biznesim bor", "Ishlayman", "O'qiyman", "Ish izlayapman"],
  ["Claude yoki ChatGPT ishlatganmisiz?", "Har kuni", "Ba'zan", "Bir-ikki marta", "Hali yo'q"],
  ["Kod yozganmisiz?", "Yo'q, umuman", "Ozgina ko'rganman", "Ha, yozaman"],
  ["Birinchi nimani yasamoqchisiz?", "Sayt", "Telegram bot", "Ikkalasini", "Hali bilmayman"],
  ["Uni kim uchun yasaysiz?", "O'zim uchun", "Biznesim uchun", "Mijozga sotish uchun"],
  ["Shu paytgacha nima to'xtatib turdi?", "Kod bilmayman", "Vaqt yo'q", "Nimadan boshlash noma'lum", "Hech narsa"],
  ["Haftasiga qancha vaqt ajratasiz?", "1-2 soat", "3-5 soat", "5 soatdan ko'p"],
  ["Nimada o'rganasiz?", "Kompyuterda", "Faqat telefonda"],
  ["Qachon boshlaysiz?", "Bugun", "Shu hafta", "Keyinroq"],
];
const [GOAL, WORK, FOR_WHOM, DEVICE] = [0, 1, 5, 8];

/** Has the course, or has sent the money and waits for the owner: nothing to ask or offer. */
const PAID = ["approved", "pending"];

function question(at: number): { text: string; kb: InlineKeyboard } {
  const [text, ...options] = QUESTIONS[at]!;
  const kb = new InlineKeyboard();
  options.forEach((o, i) => kb.text(o, `crs:q:${at}:${i}`).row());
  return { text: `<b>${at + 1}/${QUESTIONS.length}.</b> ${text}`, kb };
}

export async function showWelcome(ctx: Context, user: UserRow): Promise<boolean> {
  const course = await getCourse(COURSE);
  if (!course?.published || ctx.chat?.type !== "private") return false;
  const [lessons, member] = await Promise.all([listLessons(COURSE), getMember(user.id, COURSE)]);
  if (member && PAID.includes(member.status)) return false;
  let at = member?.answers.length ?? 0;
  if (at >= QUESTIONS.length && (await isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS))) {
    await saveAnswers(member!, []); // the owner checks this path again and again
    at = 0;
  }
  if (at >= QUESTIONS.length) {
    await showGift(ctx, user, course, member!.answers, false);
    return true;
  }
  const free = lessons.filter((l) => l.is_free && hasContent(l)).length;
  await ctx.reply(
    [
      `🎓 <b>${escapeTelegramHtml(course.title)}</b>`,
      "",
      "Kod yozmaysiz. Claude'ga o'zbekcha aytasiz, u yasaydi. Siz natijani tekshirib, odamlarga berasiz.",
      "",
      `🎁 Birinchi ${free} ta dars sizga sovg'a. Oldin ${at ? "qolgan savollarga" : `${QUESTIONS.length} ta qisqa savolga`} javob bering, bir daqiqa ketadi.`,
    ].join("\n"),
    { parse_mode: "HTML" },
  );
  const { text, kb } = question(at);
  await show(ctx, text, kb, false);
  return true;
}

/** One tapped answer. Buttons of a question already answered do nothing. */
export async function answerQuestion(ctx: Context, user: UserRow, at: number, option: number): Promise<void> {
  await ctx.answerCallbackQuery();
  if (!(QUESTIONS[at]?.[option + 1] && option >= 0)) return;
  const course = await getCourse(COURSE);
  if (!course?.published) return;
  const member = await ensureMember(user.id, COURSE, user.telegram_user_id);
  if (member.answers.length !== at || PAID.includes(member.status)) return;
  const answers = [...member.answers, option];
  await saveAnswers(member, answers);
  if (answers.length < QUESTIONS.length) {
    const { text, kb } = question(answers.length);
    return show(ctx, text, kb, true);
  }
  await trackEvent(user.id, "course_signup", { course: COURSE });
  await showGift(ctx, user, course, answers, true);
}

async function showGift(ctx: Context, user: UserRow, course: Course, answers: number[], edit: boolean): Promise<void> {
  const [card, lessons] = await Promise.all([getCourseCard(), listLessons(course.id)]);
  const onSale = saleOpen(course, card, lessons);
  // The text below promises a message when the rest opens, so the person is on that list every time it is shown.
  if (!onSale) await moveMember(user.id, course.id, ["none", "waitlist"], "waitpaid");
  const free = lessons.filter((l) => l.is_free && hasContent(l));
  const lines = [
    "✅ <b>Ro'yxatga yozildingiz</b>",
    "",
    `🎁 Sovg'angiz, ${free.length} ta dars:`,
    ...free.map((l) => `${l.slot}. ${escapeTelegramHtml(l.title)}`),
  ];
  if (answers[DEVICE] === 1) lines.push("", "📱 1-darsni telefonda boshlasa bo'ladi, 2-dars uchun kompyuter kerak bo'ladi.");
  lines.push(
    "",
    onSale
      ? `Qolgan ${lessons.length - free.length} ta dars to'liq kursda: ${escapeTelegramHtml(course.price!)}.`
      : `Qolgan ${lessons.length - free.length} ta dars to'liq kursda. U ochilganda shu yerga xabar keladi.`,
  );
  const kb = new InlineKeyboard().webApp("🎁 Darslarni ochish", `${COURSE_APP_URL}#${course.id}`).row();
  if (onSale) kb.text(`🔓 To'liq kurs: ${course.price}`, `crs:buy:${course.id}`).row();
  // Somebody with a business may rather have it made.
  if (answers[GOAL] === 1 || answers[WORK] === 0 || answers[FOR_WHOM] === 1) kb.text("🛠 Menga tayyor qilib bering", "crs:hire");
  await show(ctx, lines.join("\n"), kb, edit);
}

/** What the people on the list answered, for the owner. */
export async function answersReport(courseId: string): Promise<string | null> {
  if (courseId !== COURSE) return null;
  const all = await listAnswers(courseId);
  if (all.length === 0) return "📝 <b>So'rovnoma</b>\n\nHali hech kim javob bermagan.";
  const lines = ["📝 <b>So'rovnoma</b>", "", `Boshladi: ${all.length} kishi · Oxirigacha: ${all.filter((a) => a.length === QUESTIONS.length).length}`];
  QUESTIONS.forEach(([text, ...options], at) => {
    const given = all.filter((a) => a.length > at);
    if (given.length === 0) return;
    lines.push("", `<b>${at + 1}. ${text}</b>`);
    options.forEach((o, i) => lines.push(`${o}: ${given.filter((a) => a[at] === i).length}`));
  });
  return lines.join("\n");
}

/** The post link that leads here, for the owner to copy. */
export const COURSE_LINK = "https://t.me/Xojasoipovbot?start=kurs";
