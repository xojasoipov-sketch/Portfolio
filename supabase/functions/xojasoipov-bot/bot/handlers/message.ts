import type { Context } from "npm:grammy@1.31.0";
import { generateAgentReply } from "../../ai/agent.ts";
import { buildClientSummary, buildConversationSummaryPlain } from "../../ai/summary.ts";
import { scoreLead } from "../../ai/scoring.ts";
import { trackEvent } from "../../db/analytics.ts";
import {
  appendMessage,
  getConversation,
  bumpLowConfidence,
  clearDraft,
  endConversation,
  getOrCreateActiveConversation,
  getRecentMessages,
  mergeDraft,
  setConversationIntent,
  setPendingConfirmation,
} from "../../db/conversations.ts";
import { computeDedupeHash, createLead, findRecentDuplicateLead } from "../../db/leads.ts";
import type { UserRow } from "../../db/types.ts";
import { CONTACT } from "../../ai/knowledgeData.ts";
import { notifyHumanHandoff, notifyNewLead } from "../../notifications/admin.ts";
import { checkRateLimit } from "../../security/rateLimit.ts";
import { clampMessage, looksLikeSpam } from "../../security/validation.ts";
import { logger } from "../../utils/logger.ts";
import { catalogKeyboard, cvKeyboard, handoffKeyboard, leadConfirmKeyboard, portfolioKeyboard } from "../keyboards.ts";
import { t } from "../i18n.ts";
import { env } from "../../config.ts";
import { isAdmin } from "../../db/users.ts";
import { clearAdminSession, getAdminSession } from "../../db/adminSessions.ts";
import { showCabinet } from "./cabinet.ts";
import { showCourses } from "./course.ts";
import { processAdminSessionText } from "./adminCatalog.ts";
import { handleAdminPanel } from "../commands/admin.ts";

const MENU_LOOKUP: Record<string, "portfolio" | "ai" | "hire" | "cv" | "contact" | "catalog" | "course" | "cabinet" | "admin"> = {};
for (const lang of ["uz", "en"] as const) {
  MENU_LOOKUP[t(lang, "menuPortfolio")] = "portfolio";
  MENU_LOOKUP[t(lang, "menuAI")] = "ai";
  MENU_LOOKUP[t(lang, "menuHire")] = "hire";
  MENU_LOOKUP[t(lang, "menuCV")] = "cv";
  MENU_LOOKUP[t(lang, "menuContact")] = "contact";
  MENU_LOOKUP[t(lang, "menuCatalog")] = "catalog";
  MENU_LOOKUP[t(lang, "menuCourse")] = "course";
  MENU_LOOKUP[t(lang, "menuCabinet")] = "cabinet";
  MENU_LOOKUP[t(lang, "menuAdmin")] = "admin";
}
// The names before 2026-12-26: a phone keeps the old keyboard until its next /start.
MENU_LOOKUP["🎓 Kurslar"] = "course";
MENU_LOOKUP["🎓 Courses (in Uzbek)"] = "course";
/** The same things asked for by name, typed by hand. */
const WORDS = new Map<string, (typeof MENU_LOOKUP)[string]>([
  ["kurs", "course"],
  ["kurslar", "course"],
  ["portfolio", "portfolio"],
  ["cv", "cv"],
  ["katalog", "catalog"],
  ["kabinet", "cabinet"],
  ["kabinetim", "cabinet"],
]);

export async function handleTextMessage(ctx: Context, user: UserRow) {
  const text = ctx.message?.text;
  if (!text) return;

  // The AI lead flow is a one-to-one conversation. Once the bot was added to a
  // group it answered every message posted there -- turning a working group
  // into a chatbot that interrupts constantly, and burning model quota on
  // conversations between other people. Groups get commands only.
  if (ctx.chat && ctx.chat.type !== "private") return;

  const verdict = checkRateLimit(user.telegram_user_id);
  if (verdict === "throttle_silent") return;
  if (verdict === "throttle_notice") {
    await ctx.reply(t(user.language, "rateLimited"));
    return;
  }

  // An admin mid-way through the catalog/packages panel (adminCatalog.ts) has
  // left a pending session row -- this text is the field value they were
  // asked for, not a question for the AI. Re-checked against isAdmin() here
  // too, not just trusted from the row's existence, in case admin status was
  // revoked while the session was open.
  const menuAction = MENU_LOOKUP[text.trim()];
  const pendingAdminSession = await getAdminSession(user.telegram_user_id);
  if (pendingAdminSession && (await isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS))) {
    if (!menuAction) {
      await processAdminSessionText(ctx, user.telegram_user_id, pendingAdminSession, text);
      return;
    }
    // A menu button means "never mind", not a new price called "📄 CV".
    await clearAdminSession(user.telegram_user_id);
  }

  if (menuAction) return handleMenuAction(ctx, user, menuAction);
  const word = WORDS.get(text.trim().toLowerCase().replace(/[.!?]+$/, ""));
  if (word) return handleMenuAction(ctx, user, word);

  if (looksLikeSpam(text)) return; // silently drop obvious spam, no engagement signal to give it

  await handleFreeText(ctx, user, clampMessage(text));
}

async function handleMenuAction(
  ctx: Context,
  user: UserRow,
  action: "portfolio" | "ai" | "hire" | "cv" | "contact" | "catalog" | "course" | "cabinet" | "admin",
) {
  const lang = user.language;
  switch (action) {
    // The button is on admins' older keyboards only (now /admin), and the
    // tap is re-checked anyway -- same caution as every "adm:"/"admin_*"
    // callback: admin status can be revoked after the keyboard was sent, and
    // a forwarded button press shouldn't be trusted just because it exists.
    case "admin": {
      if (!(await isAdmin(user.telegram_user_id, env.TELEGRAM_ADMIN_IDS))) return;
      await handleAdminPanel(ctx);
      return;
    }
    case "portfolio":
      await trackEvent(user.id, "mini_app_open");
      await ctx.reply(t(lang, "portfolioPrompt"), { parse_mode: "HTML", reply_markup: portfolioKeyboard(lang) });
      return;
    case "catalog":
      await trackEvent(user.id, "catalog_open");
      await ctx.reply(t(lang, "catalogPrompt"), { reply_markup: catalogKeyboard(lang) });
      return;
    case "course":
      await showCourses(ctx, user);
      return;
    case "cabinet":
      await showCabinet(ctx, user);
      return;
    case "ai":
      await ctx.reply(t(lang, "aiPrompt"));
      return;
    case "hire": {
      const conversation = await getOrCreateActiveConversation(user.id);
      await setConversationIntent(conversation.id, "HIRE");
      await trackEvent(user.id, "project_inquiry");
      await ctx.reply(t(lang, "hirePrompt"));
      return;
    }
    case "cv":
      await trackEvent(user.id, "cv_view");
      await ctx.reply(t(lang, "cvText"), { reply_markup: cvKeyboard(lang) });
      return;
    case "contact": {
      await trackEvent(user.id, "contact_click");
      await ctx.reply(
        [
          t(lang, "contactHeader"),
          `📧 ${CONTACT.email}`,
          `💬 ${CONTACT.telegram}`,
        ].join("\n"),
      );
      return;
    }
  }
}

async function handleFreeText(ctx: Context, user: UserRow, text: string) {
  const lang = user.language;
  const conversation = await getOrCreateActiveConversation(user.id);

  if (conversation.pending_confirmation) {
    // New free text while a confirmation card is open reads as "let me add/
    // change something" — fold back into the normal AI flow instead of
    // leaving a stale Ha/Yo'q prompt hanging (item 35: don't cage the user
    // in buttons).
    await setPendingConfirmation(conversation.id, false);
  }

  const history = (await getRecentMessages(conversation.id, 20)).map((m) => ({
    role: m.role === "user" ? ("user" as const) : ("assistant" as const),
    content: m.content,
  }));

  await appendMessage(conversation.id, "user", text);

  const previousIntent = conversation.intent;
  const { output, usedFallback } = await generateAgentReply({
    currentDraft: conversation.draft,
    history,
    userMessage: text,
    languageHint: lang,
  });

  await appendMessage(conversation.id, "assistant", output.reply);
  await ctx.reply(output.reply);

  if (usedFallback) {
    await trackEvent(user.id, "ai_fallback_used");
    return; // no draft/intent/handoff logic to run on a canned reply
  }

  await trackEvent(user.id, "ai_question", { intent: output.intent });
  if (output.intent === "PROJECT_INQUIRY" || output.intent === "HIRE") {
    await trackEvent(user.id, "project_inquiry");
  }

  if (output.intent && output.intent !== previousIntent) {
    await setConversationIntent(conversation.id, output.intent);
  }

  const mergedDraft = await mergeDraft(conversation.id, conversation.draft, output.draftUpdates);
  const lowStreak = await bumpLowConfidence(conversation.id, output.confidence === "low");

  if (output.readyForSummary) {
    await setPendingConfirmation(conversation.id, true);
    await ctx.reply(buildClientSummary(mergedDraft), {
      parse_mode: "HTML",
      reply_markup: leadConfirmKeyboard(lang, conversation.id),
    });
    return;
  }

  // Offer human handoff once the model signals it, or after repeated
  // low-confidence turns (item 24/25) — but not on every single low-
  // confidence turn, so the offer doesn't nag.
  if (output.needsHandoff || lowStreak >= 3) {
    await ctx.reply(t(lang, "handoffOffer"), { reply_markup: handoffKeyboard(lang) });
  }
}

export async function handleLeadConfirm(ctx: Context, user: UserRow, conversationId: string) {
  const lang = user.language;
  const conversation = await getConversation(conversationId);
  if (!conversation) return ctx.answerCallbackQuery();

  const draft = conversation.draft ?? {};
  const dedupeHash = await computeDedupeHash(user.id, draft);
  const duplicate = await findRecentDuplicateLead(dedupeHash);
  if (duplicate) {
    await ctx.answerCallbackQuery();
    await ctx.reply(t(lang, "leadDuplicate"));
    await clearDraft(conversationId);
    return;
  }

  const score = scoreLead(draft);
  const conversationSummary = buildConversationSummaryPlain(draft);

  const lead = await createLead({
    ...draft,
    conversationId,
    userId: user.id,
    telegramUsername: user.telegram_username,
    firstName: user.first_name,
    language: lang,
    conversationSummary,
    aiSummary: conversationSummary,
    leadScore: score.score,
    priority: score.priority,
    source: user.source,
  });

  await notifyNewLead(lead);
  await endConversation(conversationId, conversationSummary);
  await clearDraft(conversationId);
  await trackEvent(user.id, "lead_created", { lead_id: lead.id, score: score.score, priority: score.priority });

  await ctx.answerCallbackQuery();
  await ctx.reply(t(lang, "leadSent"));
  logger.info({ leadId: lead.id, score: score.score, priority: score.priority }, "lead created");
}

export async function handleLeadEdit(ctx: Context, user: UserRow, conversationId: string) {
  await setPendingConfirmation(conversationId, false);
  await ctx.answerCallbackQuery();
  await ctx.reply(t(user.language, "editPrompt"));
}

export async function handleLeadCancel(ctx: Context, user: UserRow, conversationId: string) {
  await clearDraft(conversationId);
  await ctx.answerCallbackQuery();
  await ctx.reply(t(user.language, "leadCancelled"));
}

export async function handleHandoffSend(ctx: Context, user: UserRow) {
  const conversation = await getOrCreateActiveConversation(user.id);
  const summary = buildConversationSummaryPlain(conversation.draft);
  await notifyHumanHandoff({ firstName: user.first_name, telegramUsername: user.telegram_username, summary });
  await ctx.answerCallbackQuery();
  await ctx.reply(t(user.language, "handoffSent"));
}

export async function handleHandoffCancel(ctx: Context) {
  await ctx.answerCallbackQuery();
}
