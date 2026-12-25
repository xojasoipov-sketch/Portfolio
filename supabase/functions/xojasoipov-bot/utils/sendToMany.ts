import { GrammyError, type Api } from "npm:grammy@1.31.0";
import type { InlineKeyboard } from "npm:grammy@1.31.0";
import { db } from "../db/client.ts";
import { logger } from "./logger.ts";

/**
 * Telegram allows about 30 messages a second across chats. 50 ms keeps under
 * it while a list of a few hundred still fits one edge invocation (~60 s); the
 * old 3 s pause ran out of time at twenty users.
 * ponytail: needs a queue once there are more than ~500 recipients.
 */
const GAP_MS = 50;

export async function sendToMany(
  api: Api,
  chatIds: number[],
  html: string,
  keyboard?: InlineKeyboard,
): Promise<{ delivered: number[]; failed: number }> {
  const delivered: number[] = [];
  let failed = 0;
  for (const id of chatIds) {
    try {
      await api.sendMessage(id, html, { parse_mode: "HTML", reply_markup: keyboard });
      delivered.push(id);
    } catch (err) {
      failed += 1;
      logger.warn({ err: err instanceof Error ? err.message : String(err) }, "bulk send failed");
      // 403 = the person blocked the bot: stop writing to them.
      if (err instanceof GrammyError && err.error_code === 403) {
        await db.from("xbot_users").update({ is_blocked: true }).eq("telegram_user_id", id);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, GAP_MS));
  }
  return { delivered, failed };
}
