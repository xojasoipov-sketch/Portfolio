import type { Context, InlineKeyboard } from "npm:grammy@1.31.0";

/** Shortens by whole characters: half an emoji makes Telegram refuse the entire message. */
export const cut = (text: string, max: number) => [...text].slice(0, max).join("");

/** Draws a screen: rewrites the tapped message when it can, sends a new one otherwise. */
export async function show(ctx: Context, text: string, kb: InlineKeyboard, edit: boolean): Promise<void> {
  const options = { parse_mode: "HTML" as const, reply_markup: kb, link_preview_options: { is_disabled: true } };
  if (edit) {
    try {
      await ctx.editMessageText(text, options);
      return;
    } catch (err) {
      if ((err instanceof Error ? err.message : String(err)).includes("message is not modified")) return;
      // Too old, or a video message: send a new one instead.
    }
  }
  await ctx.reply(text, options);
}
