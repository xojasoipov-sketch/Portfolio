import { beforeEach, describe, expect, it, vi } from "vitest";
import { tables } from "./fakeDb.js";

vi.mock("../src/db/client.js", () => import("./fakeDb.js"));

const { env } = await import("../src/config.js");
const course = await import("../src/bot/handlers/course.js");
const { entitiesToHtml } = await import("../src/utils/entitiesToHtml.js");
const { handleCallbackQuery } = await import("../src/bot/handlers/callback.js");
const { handleBroadcastCommand, handleBroadcastCallback } = await import("../src/bot/commands/admin.js");

const ADMIN = 1;
const buyer = { id: "11111111-1111-4111-8111-111111111111", telegram_user_id: 50, telegram_username: "@ali", first_name: "Ali", language: "uz" } as never;
const other = { id: "22222222-2222-4222-8222-222222222222", telegram_user_id: 60, telegram_username: null, first_name: "Vali", language: "uz" } as never;
const boss = { id: "33333333-3333-4333-8333-333333333333", telegram_user_id: ADMIN, telegram_username: null, first_name: "Boss", language: "uz" } as never;

function chat(from: number, over: Record<string, unknown> = {}) {
  const buttons = (o: any): any[] => (o?.reply_markup?.inline_keyboard ?? []).flat();
  const log: { to: number; text: string; buttons: any[] }[] = [];
  const say = (to: number) => async (text: string, o?: any) => (log.push({ to, text, buttons: buttons(o) }), {});
  const ctx: any = {
    from: { id: from },
    chat: { id: from, type: "private" },
    answerCallbackQuery: vi.fn(async () => {}),
    editMessageReplyMarkup: vi.fn(async () => {}),
    editMessageText: say(from),
    reply: say(from),
    replyWithVideo: vi.fn(async () => ({ video: { file_id: "TGFILE" } })),
    api: {
      sendMessage: (to: number, text: string, o?: any) => say(to)(text, o),
      sendPhoto: (to: number, _f: string, o?: any) => say(to)(o.caption, o),
      sendDocument: (to: number, _f: string, o?: any) => say(to)(o.caption, o),
    },
    ...over,
  };
  return { ctx, log };
}
const tap = async (user: any, data: string) => {
  const c = chat(user.telegram_user_id, { callbackQuery: { data } });
  await handleCallbackQuery(c.ctx, user);
  return c;
};
const sendPhoto = async (user: any, uid: string) => {
  const c = chat(user.telegram_user_id, { message: { photo: [{ file_id: `f-${uid}`, file_unique_id: uid }] } });
  await course.handleReceipt(c.ctx, user);
  return c;
};
const status = (user: any) => tables.xbot_course_members!.find((m) => m.user_id === user.id)?.status;

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  env.TELEGRAM_ADMIN_IDS = [ADMIN];
  tables.xbot_courses = [{ id: "bot", title: "Bot kursi", tagline: "t", published: true, price: "299 000 so'm" }];
  tables.xbot_course_lessons = [
    { course_id: "bot", slot: 1, title: "Bir", body: "matn", is_free: true, video: "https://x/1.mp4" },
    { course_id: "bot", slot: 2, title: "Ikki", body: "pullik matn", is_free: false, video: null },
  ];
  tables.xbot_bot_config = [{ key: "COURSE_CARD", value: "0000 0000 0000 0000, Ism" }];
});

describe("paid lessons", () => {
  it("stay shut until the owner approves the receipt, then open", async () => {
    expect((await tap(buyer, "crs:l:bot:2")).log).toEqual([]);
    await tap(buyer, "crs:buy:bot");
    const sent = await sendPhoto(buyer, "u1");
    const card = sent.log.find((m) => m.to === ADMIN)!;
    expect(card.text).toContain("299 000 so'm");
    expect((await tap(buyer, "crs:l:bot:2")).log).toEqual([]);

    for (const b of card.buttons) expect(new TextEncoder().encode(b.callback_data).length).toBeLessThanOrEqual(64);
    const ok = await tap(boss, card.buttons[0].callback_data);
    expect(ok.log.some((m) => m.to === 50 && m.text.includes("tasdiqlandi"))).toBe(true);
    expect((await tap(buyer, "crs:l:bot:2")).log[0]!.text).toContain("pullik matn");
  });

  it("cannot be approved by the buyer pressing a forwarded button", async () => {
    await tap(buyer, "crs:buy:bot");
    const card = (await sendPhoto(buyer, "u1")).log.find((m) => m.to === ADMIN)!;
    await tap(buyer, card.buttons[0].callback_data);
    expect(status(buyer)).toBe("pending");
  });

  it("an old card cannot decide a newer receipt, and a decision happens once", async () => {
    await tap(buyer, "crs:buy:bot");
    const first = (await sendPhoto(buyer, "u1")).log.find((m) => m.to === ADMIN)!;
    await tap(boss, first.buttons[1].callback_data);
    expect(status(buyer)).toBe("rejected");
    const second = (await sendPhoto(buyer, "u2")).log.find((m) => m.to === ADMIN)!;
    await tap(boss, first.buttons[0].callback_data);
    expect(status(buyer)).toBe("pending");
    await tap(boss, second.buttons[0].callback_data);
    await tap(boss, second.buttons[1].callback_data);
    expect(status(buyer)).toBe("approved");
  });

  it("warns when somebody else already sent the same receipt", async () => {
    await tap(buyer, "crs:buy:bot");
    await sendPhoto(buyer, "same");
    await tap(other, "crs:buy:bot");
    const card = (await sendPhoto(other, "same")).log.find((m) => m.to === ADMIN)!;
    expect(card.text).toContain("boshqa xarid");
  });

  it("also warns when the same buyer reuses a receipt for another course", async () => {
    tables.xbot_courses!.push({ id: "reels", title: "R", tagline: "", published: true, price: "1" });
    tables.xbot_course_lessons!.push({ course_id: "reels", slot: 1, title: "x", body: "x", is_free: false, video: null });
    await tap(buyer, "crs:buy:bot");
    await sendPhoto(buyer, "same");
    await new Promise((r) => setTimeout(r, 2));
    await tap(buyer, "crs:buy:reels");
    const card = (await sendPhoto(buyer, "same")).log.find((m) => m.to === ADMIN)!;
    expect(card.text).toContain("boshqa xarid");
  });

  it("a receipt for a second course is not lost behind the first one", async () => {
    tables.xbot_courses!.push({ id: "reels", title: "Reels kursi", tagline: "", published: true, price: "1" });
    tables.xbot_course_lessons!.push({ course_id: "reels", slot: 1, title: "x", body: "x", is_free: false, video: null });
    const pause = () => new Promise((r) => setTimeout(r, 2));
    await tap(buyer, "crs:buy:bot");
    await pause();
    await tap(buyer, "crs:buy:reels");
    await sendPhoto(buyer, "r1");
    const told = (await sendPhoto(buyer, "r2")).log;
    expect(told.filter((m) => m.to === ADMIN)).toEqual([]);
    expect(told[0]!.text).toContain("Reels kursi");
    expect(told[0]!.text).toContain("Bu rasm yuborilmadi");
    await pause();
    await tap(buyer, "crs:buy:bot");
    expect((await sendPhoto(buyer, "r2")).log.find((m) => m.to === ADMIN)!.text).toContain("Bot kursi");
  });

  it("a second photo never pays for an older, rejected course", async () => {
    tables.xbot_course_members = [
      { user_id: (buyer as any).id, course_id: "reels", telegram_user_id: 50, status: "rejected", attempt: 1, done: [], updated_at: "2020" },
    ];
    await tap(buyer, "crs:buy:bot");
    await sendPhoto(buyer, "p1");
    expect((await sendPhoto(buyer, "p2")).log.filter((m) => m.to === ADMIN)).toEqual([]);
  });

  it("stay open for a buyer after the course is closed to newcomers", async () => {
    await tap(buyer, "crs:buy:bot");
    const card = (await sendPhoto(buyer, "u1")).log.find((m) => m.to === ADMIN)!;
    await tap(boss, card.buttons[0].callback_data);
    tables.xbot_courses![0]!.published = false;
    expect((await tap(buyer, "crs:l:bot:2")).log[0]!.text).toContain("pullik matn");
    expect((await tap(other, "crs:l:bot:1")).log).toEqual([]);
  });

  it("can be shown to the owner again when the card was lost", async () => {
    await tap(buyer, "crs:buy:bot");
    await sendPhoto(buyer, "u1");
    tables.xbot_users = [buyer];
    const again = (await tap(boss, "adm:crs:rc:bot")).log.find((m) => m.buttons.length === 2)!;
    await tap(boss, again.buttons[0].callback_data);
    expect(status(buyer)).toBe("approved");
  });

  it("does not leave the buyer waiting when no admin got the receipt", async () => {
    await tap(buyer, "crs:buy:bot");
    env.TELEGRAM_ADMIN_IDS = [];
    const c = await sendPhoto(buyer, "u1");
    expect(status(buyer)).toBe("awaiting");
    expect(c.log[0]!.text).toContain("yetkaza olmadim");
  });

  it("are not sold while one of them is empty, or without a price or card", async () => {
    tables.xbot_course_lessons![1]!.body = "";
    await tap(buyer, "crs:buy:bot");
    expect(tables.xbot_course_members ?? []).toEqual([]);
    tables.xbot_course_lessons![1]!.body = "x";
    tables.xbot_bot_config = [];
    await tap(buyer, "crs:buy:bot");
    expect(tables.xbot_course_members ?? []).toEqual([]);
  });
});

describe("a closed course", () => {
  beforeEach(() => void (tables.xbot_courses![0]!.published = false));
  it("shows no lesson to visitors, takes a waitlist, and still opens for the owner", async () => {
    expect((await tap(buyer, "crs:l:bot:1")).log).toEqual([]);
    const c = await tap(buyer, "crs:c:bot");
    expect(c.log[0]!.buttons.map((b) => b.callback_data)).toContain("crs:wait:bot");
    await tap(buyer, "crs:wait:bot");
    expect(status(buyer)).toBe("waitlist");
    expect((await tap(boss, "crs:l:bot:1")).log[0]!.text).toContain("matn");
  });
  it("writes to the waitlist once", async () => {
    await tap(buyer, "crs:wait:bot");
    tables.xbot_courses![0]!.published = true;
    expect((await tap(boss, "adm:crs:nwy:bot")).log.filter((m) => m.to === 50)).toHaveLength(1);
    expect((await tap(boss, "adm:crs:nwy:bot")).log.filter((m) => m.to === 50)).toHaveLength(0);
  });
});

it("tells full-course waiters only once the full course is on sale", async () => {
  tables.xbot_courses![0]!.price = null;
  await tap(buyer, "crs:wait:bot");
  expect((await tap(boss, "adm:crs:nwy:bot")).log.filter((m) => m.to === 50)).toHaveLength(0);
  tables.xbot_courses![0]!.price = "1 so'm";
  expect((await tap(boss, "adm:crs:nwy:bot")).log.filter((m) => m.to === 50)).toHaveLength(1);
});

it("offers the mini app only where Telegram allows that button", async () => {
  const shelf = async (type: string) => {
    const c = chat(50, { chat: { id: 50, type } });
    await course.showCourses(c.ctx, buyer);
    return c.log[0]!.buttons.some((b) => b.web_app);
  };
  expect([await shelf("private"), await shelf("supergroup")]).toEqual([true, false]);
});

it("keeps Telegram's own id after the first send of a video address", async () => {
  Object.assign(tables.xbot_course_lessons![1]!, { video: "https://x/2.mp4" });
  await tap(boss, "crs:l:bot:2");
  expect(tables.xbot_course_lessons![1]!.video).toBe("TGFILE");
  // The mini app plays a free video from its address, so that one is kept.
  await tap(buyer, "crs:l:bot:1");
  expect(tables.xbot_course_lessons![0]!.video).toBe("https://x/1.mp4");
});

it("does not call a sent video failed when only its id could not be saved", async () => {
  const { db } = await import("./fakeDb.js");
  const real = db.from;
  const from = vi.spyOn(db, "from").mockImplementation((name: string) => {
    const q = real(name);
    if (name === "xbot_course_lessons") q.update = () => { throw new Error("db"); };
    return q;
  });
  const c = await tap(buyer, "crs:l:bot:1");
  from.mockRestore();
  expect(c.ctx.replyWithVideo).toHaveBeenCalledTimes(1);
  expect(c.log.some((m) => m.text.includes("yuborilmadi"))).toBe(false);
});

it("the card prompt refuses anything but 16 digits", async () => {
  const c = chat(ADMIN);
  const session = { telegram_user_id: ADMIN, action: "crs_card", context: { course: "" }, updated_at: "" };
  await course.processCourseSessionText(c.ctx, ADMIN, session, "8600 1234");
  expect(tables.xbot_bot_config![0]!.value).toBe("0000 0000 0000 0000, Ism");
});

it("keeps the formatting of a lesson typed in Telegram", () => {
  const text = "A < b\nkod 👍 link";
  expect(
    entitiesToHtml(text, [
      { type: "bold", offset: 0, length: 5 },
      { type: "italic", offset: 4, length: 1 },
      { type: "pre", offset: 6, length: 6 },
      { type: "text_link", offset: 13, length: 4, url: 'https://x/?a="1"&b' },
      { type: "mention", offset: 0, length: 1 },
    ]),
  ).toBe('<b>A &lt; <i>b</i></b>\n<pre>kod 👍</pre> <a href="https://x/?a=&quot;1&quot;&amp;b">link</a>');
});

describe("broadcast", () => {
  const preview = async (text: string, id: number) => {
    const c = chat(ADMIN, { match: text, message: { message_id: id } });
    const { db } = await import("./fakeDb.js");
    const from = vi.spyOn(db, "from");
    from.mockImplementationOnce(() => ({ select: () => ({ eq: async () => ({ count: 1, error: null }) }) }) as never);
    await handleBroadcastCommand(c.ctx);
    from.mockRestore();
    return c;
  };
  beforeEach(() => void (tables.xbot_users = [{ id: "a", telegram_user_id: 50, is_blocked: false }]));
  const got = (c: ReturnType<typeof chat>) => c.log.filter((m) => m.to === 50).map((m) => m.text);

  it("leaves only after the tap, and only once", async () => {
    const c = await preview("Salom", 7);
    expect(got(c)).toEqual([]);
    await handleBroadcastCallback(c.ctx, true, "7");
    await handleBroadcastCallback(c.ctx, true, "7");
    expect(got(c)).toEqual(["Salom"]);
  });
  it("an older preview's button does not send the newer text", async () => {
    await preview("A", 7);
    const c = await preview("B", 8);
    await handleBroadcastCallback(c.ctx, true, "7");
    expect(got(c)).toEqual([]);
    await handleBroadcastCallback(c.ctx, true, "8");
    expect(got(c)).toEqual(["B"]);
  });
});
