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
): Promise<{ sent: number; blocked: number; failed: number[] }> {
  const send = (id: number) => api.sendMessage(id, html, { parse_mode: "HTML", reply_markup: keyboard });
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  let sent = 0;
  let blocked = 0;
  const failed: number[] = [];
  for (const id of chatIds) {
    try {
      await send(id).catch(async (err) => {
        // 429 = too fast: Telegram says how long to wait, then it goes through.
        if (!(err instanceof GrammyError) || err.error_code !== 429) throw err;
        await wait((err.parameters.retry_after ?? 1) * 1000);
        await send(id);
      });
      sent += 1;
    } catch (err) {
      logger.warn({ err: err instanceof Error ? err.message : String(err) }, "bulk send failed");
      // 403 = the person blocked the bot: stop writing to them.
      if (err instanceof GrammyError && err.error_code === 403) {
        blocked += 1;
        await db.from("xbot_users").update({ is_blocked: true }).eq("telegram_user_id", id);
      } else {
        failed.push(id);
      }
    }
    await wait(GAP_MS);
  }
  return { sent, blocked, failed };
}
