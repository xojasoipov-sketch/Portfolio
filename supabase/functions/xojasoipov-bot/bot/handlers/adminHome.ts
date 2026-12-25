import type { Context } from "npm:grammy@1.31.0";
import { InlineKeyboard } from "npm:grammy@1.31.0";
import { setAdminSession } from "../../db/adminSessions.ts";
import { listPendingReceipts } from "../../db/course.ts";
import { countLeadsByStatus, getLead, listLeads } from "../../db/leads.ts";
import type { LeadRow, LeadStatus } from "../../db/types.ts";
import { STATUS_LABEL, buildLeadNotificationText } from "../../notifications/admin.ts";
import { cut, show } from "../../utils/show.ts";
import { adminLeadKeyboard } from "../keyboards.ts";
import { handleChannelCommand } from "./channel.ts";

/**
 * The front page of the admin panel and its short sections. Every caller has
 * already re-checked isAdmin().
 */

const LIST_SIZE = 10;
const STATUS_ICON: Record<LeadStatus, string> = {
  NEW: "🆕",
  REVIEWING: "🔄",
  CONTACTED: "💬",
  QUALIFIED: "✅",
  REJECTED: "❌",
  COMPLETED: "🏁",
};
const STATUSES = Object.keys(STATUS_ICON) as LeadStatus[];

/** Five sections, and above them only what is waiting for the owner. */
export async function showAdminHome(ctx: Context, edit: boolean): Promise<void> {
  const [counts, receipts] = await Promise.all([countLeadsByStatus(), listPendingReceipts()]);
  const waiting: string[] = [];
  if (counts.NEW) waiting.push(`🆕 Yangi so'rov: ${counts.NEW}`);
  if (receipts.length > 0) waiting.push(`🧾 Tekshirilmagan chek: ${receipts.length}`);
  const kb = new InlineKeyboard()
    .text("💼 Mijozlar", "adm:l")
    .text("🎓 Kurslar", "adm:crs")
    .row()
    .text("💰 Narxlar", "adm:pr")
    .text("📢 Kanal va xabar", "adm:ch")
    .row()
    .text("📊 Hisobot", "admin_stats");
  const body = waiting.length > 0 ? `Sizni kutyapti:\n${waiting.join("\n")}` : "Kutib turgan ish yo'q.";
  await show(ctx, `⚙️ <b>Admin panel</b>\n\n${body}`, kb, edit);
}

export async function showLeadsHome(ctx: Context, edit: boolean): Promise<void> {
  const counts = await countLeadsByStatus();
  const kb = new InlineKeyboard();
  STATUSES.filter((s) => counts[s]).forEach((s, i) => {
    kb.text(`${STATUS_ICON[s]} ${STATUS_LABEL[s]}: ${counts[s]}`, `adm:l:${s}`);
    if (i % 2 === 1) kb.row();
  });
  kb.row().text("🔥 Shoshilinchlar", "adm:l:HOT").text("👥 Foydalanuvchilar", "adm:u:0").row();
  kb.text("⬅️ Admin panel", "adm:root");
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  await show(ctx, `💼 <b>Mijozlar</b>\n\n${total > 0 ? `Jami ${total} ta so'rov.` : "Hali so'rov yo'q."}`, kb, edit);
}

const isOpen = (l: LeadRow) => l.status !== "REJECTED" && l.status !== "COMPLETED";

export async function showLeadList(ctx: Context, filter: string): Promise<void> {
  const status = STATUSES.find((s) => s === filter);
  const leads = status
    ? await listLeads({ status, limit: LIST_SIZE })
    : [...(await listLeads({ priority: "URGENT", limit: 1000 })), ...(await listLeads({ priority: "HIGH", limit: 1000 }))]
        .filter(isOpen)
        .slice(0, LIST_SIZE);
  const kb = new InlineKeyboard();
  for (const l of leads) {
    const what = cut(l.project_title || l.project_type || l.description || "—", 28);
    kb.text(`${STATUS_ICON[l.status] ?? ""} ${what} · ${cut(l.first_name ?? "—", 14)}`, `adm:ld:${l.id}`).row();
  }
  const title = status ? `${STATUS_ICON[status]} ${STATUS_LABEL[status]}` : "🔥 Shoshilinchlar";
  const hint = leads.length === 0 ? "Bu yerda so'rov yo'q." : "Ochish uchun so'rovni tanlang.";
  const more = leads.length === LIST_SIZE ? ` Oxirgi ${LIST_SIZE} tasi ko'rsatilgan.` : "";
  await show(ctx, `<b>${title}</b>\n\n${hint}${more}`, kb.text("⬅️ Mijozlar", "adm:l"), true);
}

/** The same card as the notification, sent below so the list stays where it was. */
export async function showLeadCard(ctx: Context, id: string): Promise<void> {
  const lead = await getLead(id);
  if (!lead) {
    await ctx.reply("So'rov topilmadi.");
    return;
  }
  await show(ctx, buildLeadNotificationText(lead), adminLeadKeyboard(lead.id, lead.telegram_username), false);
}

export async function handleAdminHomeCallback(ctx: Context, parts: string[]): Promise<void> {
  const [route, arg = ""] = parts;
  await ctx.answerCallbackQuery();
  if (route === "l") return arg ? showLeadList(ctx, arg) : showLeadsHome(ctx, true);
  if (route === "ld") return showLeadCard(ctx, arg);
  if (route === "pr") {
    return show(
      ctx,
      "💰 <b>Narxlar</b>\n\nBu yerdagi o'zgarish saytda ham, bot javobida ham ko'rinadi.",
      new InlineKeyboard()
        .text("💵 Xizmatlar", "adm:cat")
        .text("📦 Paketlar", "adm:pk")
        .row()
        .text("⬅️ Admin panel", "adm:root"),
      true,
    );
  }
  if (route === "ch" && arg === "next") return handleChannelCommand(ctx);
  if (route === "ch" && arg === "all") {
    await setAdminSession(ctx.from!.id, "bc_text");
    await ctx.reply("Hammaga ketadigan xabarni yozing. Avval sizga ko'rsataman, siz tasdiqlaysiz.", {
      reply_markup: new InlineKeyboard().text("❌ Bekor qilish", "adm:cancel"),
    });
    return;
  }
  if (route === "ch") {
    return show(
      ctx,
      "📢 <b>Kanal va xabar</b>\n\nIkkalasi ham siz tasdiqlamaguncha ketmaydi.",
      new InlineKeyboard()
        .text("📝 Navbatdagi kanal posti", "adm:ch:next")
        .row()
        .text("✉️ Bot foydalanuvchilariga xabar", "adm:ch:all")
        .row()
        .text("⬅️ Admin panel", "adm:root"),
      true,
    );
  }
  await showAdminHome(ctx, true);
}
