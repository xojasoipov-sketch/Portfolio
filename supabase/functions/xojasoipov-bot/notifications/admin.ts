import type { Api } from "npm:grammy@1.31.0";
import { env } from "../config.ts";
import type { LeadRow } from "../db/types.ts";
import { db } from "../db/client.ts";
import { escapeTelegramHtml } from "../security/validation.ts";
import { logger } from "../utils/logger.ts";
import { adminLeadKeyboard } from "../bot/keyboards.ts";

/**
 * Set once from index.ts after the bot is constructed. Kept as a small
 * module-level handle (not a class) so any module can notify admins without
 * threading the Api instance through every function signature.
 */
let apiRef: Api | null = null;
export function registerAdminNotifier(api: Api) {
  apiRef = api;
}

function priorityEmoji(priority: string): string {
  return { LOW: "🟢", MEDIUM: "🟡", HIGH: "🟠", URGENT: "🔴" }[priority] ?? "⚪️";
}

export const PRIORITY_LABEL: Record<string, string> = {
  LOW: "Past",
  MEDIUM: "O'rta",
  HIGH: "Yuqori",
  URGENT: "Shoshilinch",
};

export const STATUS_LABEL: Record<string, string> = {
  NEW: "Yangi",
  REVIEWING: "Ko'rib chiqilmoqda",
  CONTACTED: "Bog'lanildi",
  QUALIFIED: "Qabul qilindi",
  REJECTED: "Rad etildi",
  COMPLETED: "Yakunlandi",
};

/**
 * Builds the admin lead card's text from the lead's current DB row — the
 * single source both the first notification and every later refresh (after
 * an admin taps Qabul qilish / Reviewing / Reject) render from, so the card
 * always shows what is actually true instead of what was true when it was
 * first sent.
 */
export function buildLeadNotificationText(lead: LeadRow): string {
  const featuresLine = lead.features?.length ? lead.features.map((f) => `• ${f}`).join("\n") : "—";
  return [
    lead.status === "NEW" ? "🚨 <b>YANGI MIJOZ</b>" : "💼 <b>SO'ROV</b>",
    "",
    `👤 <b>Ism:</b> ${escapeTelegramHtml(lead.first_name ?? "—")}`,
    lead.telegram_username ? `📱 <b>Telegram:</b> ${escapeTelegramHtml(lead.telegram_username)}` : null,
    `💼 <b>Loyiha:</b> ${escapeTelegramHtml(lead.project_type ?? lead.project_title ?? "—")}`,
    `🎯 <b>Maqsad:</b> ${escapeTelegramHtml(lead.goal ?? lead.description ?? "—")}`,
    "⚙️ <b>Funksiyalar:</b>",
    escapeTelegramHtml(featuresLine),
    `💰 <b>Budjet:</b> ${escapeTelegramHtml(lead.budget ?? "Aniqlanmagan")}`,
    `⏱ <b>Muddat:</b> ${escapeTelegramHtml(lead.deadline ?? "Aniqlanmagan")}`,
    `🔥 <b>Baho:</b> ${lead.lead_score ?? 0}/100`,
    `📌 <b>Muhimligi:</b> ${priorityEmoji(lead.priority)} ${PRIORITY_LABEL[lead.priority] ?? lead.priority}`,
    `📍 <b>Holati:</b> ${STATUS_LABEL[lead.status] ?? lead.status}`,
    lead.ai_summary ? `\n🧠 <b>AI XULOSASI:</b>\n${escapeTelegramHtml(lead.ai_summary)}` : null,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");
}

/** Item 17: full new-lead notification, sent to every configured admin. */
export async function notifyNewLead(lead: LeadRow): Promise<void> {
  if (!apiRef) return logger.error({}, "notifyNewLead called before registerAdminNotifier");

  await sendToAllAdmins(buildLeadNotificationText(lead), adminLeadKeyboard(lead.id, lead.telegram_username));
  await db.from("xbot_notifications").insert({ type: "new_lead", lead_id: lead.id, payload: { score: lead.lead_score } });
}

export async function notifyHumanHandoff(params: {
  firstName: string | null;
  telegramUsername: string | null;
  summary: string;
}): Promise<void> {
  const text = [
    "👤 <b>MIJOZ SIZ BILAN GAPLASHMOQCHI</b>",
    "",
    `👤 ${escapeTelegramHtml(params.firstName ?? "Mijoz")}`,
    params.telegramUsername ? `📱 ${escapeTelegramHtml(params.telegramUsername)}` : null,
    "",
    escapeTelegramHtml(params.summary),
  ]
    .filter((l): l is string => l !== null)
    .join("\n");
  await sendToAllAdmins(text);
  await db.from("xbot_notifications").insert({ type: "human_handoff", payload: params });
}

export async function notifyAiError(context: string, error: unknown): Promise<void> {
  const text = `⚠️ <b>BOTDA XATO</b>\n\n${escapeTelegramHtml(context)}\n${escapeTelegramHtml(String(error).slice(0, 300))}`;
  await sendToAllAdmins(text);
  await db.from("xbot_notifications").insert({ type: "ai_error", payload: { context } });
}

async function sendToAllAdmins(text: string, keyboard?: ReturnType<typeof adminLeadKeyboard>): Promise<void> {
  if (!apiRef) return;
  for (const adminId of env.TELEGRAM_ADMIN_IDS) {
    try {
      await apiRef.sendMessage(adminId, text, { parse_mode: "HTML", reply_markup: keyboard });
    } catch (err) {
      logger.error({ err, adminId }, "failed to notify admin");
    }
  }
}
