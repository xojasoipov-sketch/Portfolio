import type { Context } from "npm:grammy@1.31.0";
import { InlineKeyboard } from "npm:grammy@1.31.0";
import { env } from "../../config.ts";
import {
  type CourseMember,
  canOpen,
  canSee,
  hasContent,
  listCourses,
  listLessons,
  listMemberships,
} from "../../db/course.ts";
import { getLead, listUserLeads } from "../../db/leads.ts";
import type { Language, LeadRow, UserRow } from "../../db/types.ts";
import { isAdmin } from "../../db/users.ts";
import { escapeTelegramHtml } from "../../security/validation.ts";
import { cut, show } from "../../utils/show.ts";
import { type StringKey, t } from "../i18n.ts";
import { HELP_URL, startHire } from "./course.ts";

/**
 * What a visitor has with the owner, in two panels: the client's (project
 * requests and where each one stands) and the student's (courses and the next
 * lesson). Read-only: every action goes to the flow that already owns it.
 */

const LIST_SIZE = 10;

const LEAD_STATUS: Record<string, StringKey> = {
  NEW: "reqNew",
  REVIEWING: "reqReviewing",
  CONTACTED: "reqContacted",
  QUALIFIED: "reqQualified",
  REJECTED: "reqRejected",
  COMPLETED: "reqCompleted",
};
const leadStatus = (lang: Language, lead: LeadRow) => t(lang, LEAD_STATUS[lead.status] ?? "reqNew");

const leadTitle = (lead: LeadRow) =>
  cut(lead.project_title || lead.project_type || lead.description || "—", 40);

/** dd.mm.yyyy in Tashkent (UTC+5 all year). */
const day = (iso: string) =>
  new Date(Date.parse(iso) + 5 * 3600_000).toISOString().slice(0, 10).split("-").reverse().join(".");

export async function showCabinet(ctx: Context, user: UserRow, edit = false): Promise<void> {
  const lang = user.language;
  const [leads, members, courses, admin] = await Promise.all([
    listUserLeads(user.id, LIST_SIZE),
    listMemberships(user.id),
    listCourses(),
    isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS),
  ]);
  const kb = new InlineKeyboard().text(`${t(lang, "cabRequests")} (${leads.length})`, "cab:req").row();
  // While nothing is open yet, a visitor has no student side to look at.
  if (admin || members.length > 0 || courses.some((c) => c.published)) {
    kb.text(`${t(lang, "cabStudy")} (${members.length})`, "cab:crs").row();
  }
  await show(ctx, t(lang, "cabHome"), kb.url(t(lang, "cabWrite"), HELP_URL), edit);
}

async function showRequests(ctx: Context, user: UserRow): Promise<void> {
  const lang = user.language;
  const leads = await listUserLeads(user.id, LIST_SIZE);
  const kb = new InlineKeyboard();
  for (const l of leads) kb.text(`${leadStatus(lang, l)} · ${leadTitle(l)}`, `cab:r:${l.id}`).row();
  kb.text(t(lang, "cabNew"), "cab:new").row().text(t(lang, "cabBack"), "cab:home");
  await show(
    ctx,
    `<b>${t(lang, "cabRequests")}</b>\n\n${t(lang, leads.length > 0 ? "cabRequestsHint" : "cabRequestsEmpty")}`,
    kb,
    true,
  );
}

async function showRequest(ctx: Context, user: UserRow, id: string): Promise<void> {
  const lang = user.language;
  const lead = await getLead(id);
  // The id comes from button data: never show somebody else's request.
  if (!lead || lead.user_id !== user.id) return showRequests(ctx, user);
  const lines = [
    `💼 <b>${escapeTelegramHtml(leadTitle(lead))}</b>`,
    "",
    `<b>${leadStatus(lang, lead)}</b>`,
    `📅 ${day(lead.created_at)}`,
  ];
  if (lead.description) lines.push("", escapeTelegramHtml(cut(lead.description, 1500)));
  if (lead.budget) lines.push("", `💰 ${escapeTelegramHtml(lead.budget)}`);
  if (lead.deadline) lines.push(`⏱ ${escapeTelegramHtml(lead.deadline)}`);
  await show(
    ctx,
    lines.join("\n"),
    new InlineKeyboard().url(t(lang, "cabWrite"), HELP_URL).row().text(t(lang, "cabBack"), "cab:req"),
    true,
  );
}

function studyNote(member: CourseMember, visible: boolean): string {
  switch (member.status) {
    case "approved":
      return "🔓 To'liq kurs ochiq";
    case "pending":
      return "⏳ Chekingiz tekshirilmoqda";
    case "awaiting":
      return "🧾 To'lov cheki kutilmoqda";
    case "rejected":
      return "⚠️ Chek tasdiqlanmadi, qayta yuboring";
    case "waitpaid":
      return "🔔 To'liq kurs ochilganda xabar beramiz";
    case "waitlist":
      return visible ? "🎁 Bepul darslar" : "🔔 Ochilganda xabar beramiz";
    default: // not on the waiting list, so nobody will write to them
      return visible ? "🎁 Bepul darslar" : "🔴 Kurs hozir yopiq";
  }
}

/** Uzbek only, like the courses themselves. */
async function showStudy(ctx: Context, user: UserRow): Promise<void> {
  const [members, courses, admin] = await Promise.all([
    listMemberships(user.id),
    listCourses(),
    isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS),
  ]);
  const mine = courses.flatMap((course) => {
    const member = members.find((m) => m.course_id === course.id);
    return member ? [{ course, member }] : [];
  });
  const lessons = await Promise.all(mine.map(({ course }) => listLessons(course.id)));

  const kb = new InlineKeyboard();
  const lines = ["🎓 <b>O'quvchi paneli</b>"];
  mine.forEach(({ course, member }, i) => {
    const all = lessons[i]!;
    const visible = canSee(course, member, admin);
    lines.push(
      "",
      `<b>${escapeTelegramHtml(course.title)}</b>`,
      `✅ ${member.done.length}/${all.length} dars bajarildi`,
      studyNote(member, visible),
    );
    const next = visible
      ? all.find((l) => !member.done.includes(l.slot) && hasContent(l) && canOpen(l, member, admin))
      : undefined;
    if (next) kb.text(`▶️ ${next.slot}-dars: ${next.title}`, `crs:l:${course.id}:${next.slot}`).row();
    kb.text(`📚 ${course.title}`, `crs:c:${course.id}`).row();
  });
  if (mine.length === 0) lines.push("", "Hali dars boshlamagansiz. Kursni tanlang, birinchi darslar bepul.");
  kb.text("🎓 Hamma kurslar", "crs:home").row().text(t(user.language, "cabBack"), "cab:home");
  await show(ctx, lines.join("\n"), kb, true);
}

export async function handleCabinetCallback(ctx: Context, user: UserRow, data: string): Promise<void> {
  const [, route, id = ""] = data.split(":");
  await ctx.answerCallbackQuery();
  if (route === "req") return showRequests(ctx, user);
  if (route === "r") return showRequest(ctx, user, id);
  if (route === "crs") return showStudy(ctx, user);
  if (route === "new") return startHire(ctx, user, "cabinet");
  await showCabinet(ctx, user, true);
}
