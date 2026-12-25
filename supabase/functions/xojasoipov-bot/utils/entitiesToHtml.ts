import type { Context } from "npm:grammy@1.31.0";
import { escapeTelegramHtml } from "../security/validation.ts";

type MessageEntity = NonNullable<NonNullable<Context["message"]>["entities"]>[number];

const TAG: Partial<Record<MessageEntity["type"], string>> = {
  bold: "b",
  italic: "i",
  underline: "u",
  strikethrough: "s",
  spoiler: "tg-spoiler",
  code: "code",
  pre: "pre",
  blockquote: "blockquote",
};

/** A formatted Telegram message back to the HTML that reproduces it. Telegram's offsets are UTF-16, like JS strings. */
export function entitiesToHtml(text: string, entities: MessageEntity[] = []): string {
  const marks = entities
    .map((e) => {
      const link = e.type === "text_link" ? e.url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;") : null;
      const tag = link === null ? TAG[e.type] : "a";
      return { start: e.offset, end: e.offset + e.length, tag, open: link === null ? `<${tag}>` : `<a href="${link}">` };
    })
    .filter((m) => m.tag)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  let out = "";
  let at = 0;
  const open: typeof marks = [];
  const copyTo = (to: number) => {
    out += escapeTelegramHtml(text.slice(at, to));
    at = to;
  };
  const closeUntil = (to: number) => {
    while (open.length && open.at(-1)!.end <= to) {
      const m = open.pop()!;
      copyTo(m.end);
      out += `</${m.tag}>`;
    }
  };
  for (const m of marks) {
    closeUntil(m.start);
    // Telegram nests entities; one that crosses its parent is cut at the parent's end.
    m.end = Math.min(m.end, open.at(-1)?.end ?? m.end);
    copyTo(m.start);
    out += m.open;
    open.push(m);
  }
  closeUntil(text.length);
  copyTo(text.length);
  return out;
}
