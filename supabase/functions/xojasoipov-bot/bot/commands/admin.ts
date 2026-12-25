import type { Api, Context } from "npm:grammy@1.31.0";
import { InlineKeyboard } from "npm:grammy@1.31.0";
import { env } from "../../config.ts";
import { getSiteReport, getWeeklyReport } from "../../db/analytics.ts";
import { db } from "../../db/client.ts";
import { listLeads } from "../../db/leads.ts";
import { isAdmin } from "../../db/users.ts";
import { escapeTelegramHtml } from "../../security/validation.ts";
import { adminPanelKeyboard } from "../keyboards.ts";
import { PRIORITY_LABEL, STATUS_LABEL } from "../../notifications/admin.ts";
import { getAdminSession, setAdminSession, takeAdminSession } from "../../db/adminSessions.ts";
import { logger } from "../../utils/logger.ts";
import { sendToMany } from "../../utils/sendToMany.ts";

async function requireAdmin(ctx: Context): Promise<boolean> {
  const telegramUserId = ctx.from?.id;
  if (!telegramUserId || !(await isAdmin(telegramUserId, env.TELEGRAM_ADMIN_IDS))) {
    await ctx.reply("Bu buyruq faqat admin uchun.");
    return false;
  }
  return true;
}

export async function handleAdminPanel(ctx: Context) {
  if (!(await requireAdmin(ctx))) return;
  await ctx.reply("⚙️ Admin panel", { reply_markup: adminPanelKeyboard() });
  await syncCommands(ctx.api);
}

/**
 * The "/" menu: visitors get /start, admins the rest. The live bot is a webhook
 * with no startup of its own, so opening the panel is what refreshes it.
 */
export async function syncCommands(api: Api): Promise<void> {
  const start = { command: "start", description: "Botni boshlash" };
  const admin = [
    start,
    { command: "admin", description: "Admin panel" },
    { command: "leads", description: "So'rovlar ro'yxati" },
    { command: "stats", description: "Haftalik hisobot" },
    { command: "kanal", description: "Navbatdagi kanal posti" },
    { command: "broadcast", description: "Hammaga xabar yuborish" },
  ];
  // An admin who never started the bot fails here; the others still get theirs.
  const results = await Promise.allSettled([
    api.setMyCommands([start]),
    ...env.TELEGRAM_ADMIN_IDS.map((id) => api.setMyCommands(admin, { scope: { type: "chat", chat_id: id } })),
  ]);
  for (const r of results) {
    if (r.status === "rejected") logger.warn({ err: String(r.reason) }, "command menu not updated");
  }
}

export async function handleStatsCommand(ctx: Context) {
  if (!(await requireAdmin(ctx))) return;
  const [report, site] = await Promise.all([getWeeklyReport(), getSiteReport()]);
  await ctx.reply(formatWeeklyReport(report, site), { parse_mode: "HTML" });
}

/**
 * One weekly card covering both the bot and the public site, so there is a
 * single place to look instead of a separate analytics dashboard.
 */
export function formatWeeklyReport(
  report: Awaited<ReturnType<typeof getWeeklyReport>>,
  site: Awaited<ReturnType<typeof getSiteReport>>,
): string {
  const lines = [
    "📊 <b>HAFTALIK HISOBOT</b>",
    "",
    "🤖 <b>Bot</b>",
    `👥 Foydalanuvchilar: ${report.users}`,
    `💬 AI suhbatlar: ${report.aiConversations}`,
    `💼 Loyiha so'rovlari: ${report.projectInquiries}`,
    `🚨 So'rov: ${report.leads} · 🔥 Issiq: ${report.hotLeads} · ✅ Qabul: ${report.qualified}`,
    `📈 Konversiya: ${report.conversionRate}%`,
    "",
    "🌐 <b>Sayt</b>",
    `👁 Ko'rishlar: ${site.pageviews}`,
    `🧍 Tashrifchilar: ${site.visitors}`,
    `📱 Telegram orqali: ${site.fromTelegram}`,
  ];

  if (site.topPaths.length > 0) {
    lines.push("", "🔝 <b>Eng ko'p ochilgan sahifalar</b>");
    for (const p of site.topPaths) {
      lines.push(`• <code>${escapeTelegramHtml(p.path)}</code> — ${p.views}`);
    }
  }

  return lines.join("\n");
}

/**
 * /broadcast <matn>: shows the text and the number of people first. A message
 * sent to everyone cannot be taken back, so nothing leaves without the tap.
 */
export async function handleBroadcastCommand(ctx: Context) {
  if (!(await requireAdmin(ctx))) return;
  const text = ctx.match?.toString().trim();
  if (!text) {
    await ctx.reply("Foydalanish: /broadcast Xabar matni");
    return;
  }
  const { count, error } = await db
    .from("xbot_users")
    .select("id", { count: "exact", head: true })
    .eq("is_blocked", false);
  if (error || count === null) {
    await ctx.reply("Foydalanuvchilar ro'yxatini olib bo'lmadi.");
    return;
  }
  // The id ties the buttons to this text: an older preview must not send a newer one.
  const id = String(ctx.message?.message_id ?? Date.now());
  await ctx.reply(escapeTelegramHtml(text), { parse_mode: "HTML" });
  await setAdminSession(ctx.from!.id, "broadcast", { text, id });
  await ctx.reply(`📢 Yuqoridagi xabar ${count} kishiga ketadi. Yuborilgach qaytmaydi.`, {
    reply_markup: new InlineKeyboard().text("✅ Yuborish", `adm:bc:go:${id}`).text("❌ Bekor qilish", `adm:bc:no:${id}`),
  });
}

/** The tap on that preview. The caller has already re-checked isAdmin. */
export async function handleBroadcastCallback(ctx: Context, send: boolean, id: string) {
  // Taking the row is the claim: a second tap, or Telegram retrying the
  // update, finds nothing and sends nothing.
  const current = await getAdminSession(ctx.from!.id);
  const session = current?.context.id === id ? await takeAdminSession(ctx.from!.id, "broadcast") : null;
  await ctx.editMessageReplyMarkup().catch(() => {});
  await ctx
    .answerCallbackQuery({ text: !session ? "Bu xabar eskirgan." : send ? "Yuborilmoqda" : "Bekor qilindi" })
    .catch(() => {});
  if (!session || !send) return;

  const text = String(session.context.text);
  const ids: number[] = [];
  const PAGE = 1000; // Supabase returns at most this many rows per request
  for (let from = 0; from % PAGE === 0; from = ids.length) {
    const { data, error } = await db
      .from("xbot_users")
      .select("telegram_user_id")
      .eq("is_blocked", false)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error || !data) {
      await ctx.reply("Foydalanuvchilar ro'yxatini olib bo'lmadi. Hech kimga yuborilmadi.");
      return;
    }
    if (data.length === 0) break;
    ids.push(...data.map((u) => u.telegram_user_id as number));
  }
  const { sent, blocked, failed } = await sendToMany(ctx.api, ids, escapeTelegramHtml(text));
  const missed = blocked + failed.length;
  await db.from("xbot_notifications").insert({ type: "broadcast", payload: { text, sent, failed: missed } });
  await ctx.reply(`✅ Yuborildi: ${sent} · ❌ Yetmadi: ${missed}`);
}

export async function handleAdminLeadsList(ctx: Context) {
  if (!(await requireAdmin(ctx))) return;
  const leads = await listLeads({ limit: 10 });
  if (leads.length === 0) return ctx.reply("So'rov yo'q.");
  const text = leads
    .map((l) => `• <b>${escapeTelegramHtml(l.project_type ?? "—")}</b> — ${escapeTelegramHtml(l.first_name ?? "—")} (${PRIORITY_LABEL[l.priority] ?? l.priority}, ${STATUS_LABEL[l.status] ?? l.status})`)
    .join("\n");
  await ctx.reply(text, { parse_mode: "HTML" });
}
