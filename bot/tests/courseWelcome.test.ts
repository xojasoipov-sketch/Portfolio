import { beforeEach, describe, expect, it, vi } from "vitest";
import { tables } from "./fakeDb.js";

vi.mock("../src/db/client.js", () => import("./fakeDb.js"));

const { env } = await import("../src/config.js");
const { QUESTIONS } = await import("../src/bot/handlers/courseWelcome.js");
const { handleStart } = await import("../src/bot/commands/start.js");
const { handleCallbackQuery } = await import("../src/bot/handlers/callback.js");
const { handleLessonFile, handleReceipt, processCourseSessionText } = await import("../src/bot/handlers/course.js");
const { getAdminSession } = await import("../src/db/adminSessions.js");

const ADMIN = 1;
const guest = { id: "11111111-1111-4111-8111-111111111111", telegram_user_id: 50, telegram_username: "@ali", first_name: "Ali", language: "uz" } as never;
const boss = { id: "33333333-3333-4333-8333-333333333333", telegram_user_id: ADMIN, telegram_username: null, first_name: "Boss", language: "uz" } as never;

function chat(user: any, over: Record<string, unknown> = {}) {
  const log: { text: string; buttons: any[]; menu: string[] }[] = [];
  const say = async (text: string, o?: any) => {
    const rows = o?.reply_markup;
    log.push({ text, buttons: (rows?.inline_keyboard ?? []).flat(), menu: (rows?.keyboard ?? []).flat().map((b: any) => b.text ?? b) });
    return {};
  };
  const files: unknown[] = [];
  const ctx: any = {
    from: { id: user.telegram_user_id },
    chat: { id: user.telegram_user_id, type: "private" },
    answerCallbackQuery: vi.fn(async () => {}),
    editMessageText: say,
    reply: say,
    api: { sendDocument: async (...a: unknown[]) => files.push(a), setMyCommands: async () => true },
    ...over,
  };
  return { ctx, log, files };
}
const start = async (user: any, payload = "") => {
  const c = chat(user, { message: { text: `/start ${payload}`.trim() }, match: payload });
  await handleStart(c.ctx, user);
  return c.log;
};
const tap = async (user: any, data: string) => {
  const c = chat(user, { callbackQuery: { data } });
  await handleCallbackQuery(c.ctx, user);
  return c;
};
const member = () => tables.xbot_course_members!.find((m) => m.telegram_user_id === 50)!;

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  env.TELEGRAM_ADMIN_IDS = [ADMIN];
  tables.xbot_courses = [{ id: "bot", title: "Bot kursi", tagline: "t", published: true, price: null }];
  tables.xbot_course_lessons = [
    { course_id: "bot", slot: 1, title: "Bir", body: "matn", is_free: true, video: null, pdf: "https://x/1.pdf" },
    { course_id: "bot", slot: 2, title: "Ikki", body: "", is_free: false, video: null, pdf: null },
  ];
  tables.xbot_course_members = [];
});

describe("the way in", () => {
  it("is one button to the course app, for the owner too, and the portfolio when that is asked for", async () => {
    const app = [expect.objectContaining({ text: "📱 Kurs ilovasini ochish", web_app: expect.anything() })];
    for (const who of [guest, boss]) {
      const log = await start(who);
      expect(log).toHaveLength(2);
      expect(log[0]!.menu).toEqual(["🎓 Kurs", "🚀 Portfolio"]);
      expect(log[1]!.buttons).toEqual(app);
    }
    for (const link of ["portfolio", "website"]) {
      const last = (await start(guest, link)).at(-1)!;
      expect(last.text).toContain("bir gapda yozing");
      expect(last.buttons).not.toEqual(app);
    }
    tables.xbot_courses![0]!.published = false;
    const closed = await start(guest);
    expect(closed[0]!.menu).toEqual(["🚀 Portfolio"]);
    expect(closed.at(-1)!.text).toContain("Portfolio");
  });

  it("asks ten questions from the course link, then hands over the lessons and keeps the place", async () => {
    const log = await start(guest, "kurs_post7");
    expect(log.map((m) => m.text).join("\n")).not.toContain("bir gapda yozing");
    expect(log.at(-1)!.text).toContain("1/10.");
    expect(QUESTIONS).toHaveLength(10);

    let last = log.at(-1)!;
    for (let i = 0; i < 10; i++) {
      for (const b of last.buttons) expect(new TextEncoder().encode(b.callback_data).length).toBeLessThanOrEqual(64);
      last = (await tap(guest, last.buttons[0].callback_data)).log.at(-1)!;
    }
    expect(last.text).toContain("Ro'yxatga yozildingiz");
    expect(last.buttons[0].web_app.url).toMatch(/\/kurs\/#bot$/);
    expect(member().answers).toHaveLength(10);
    expect(member().status).toBe("waitpaid"); // hears when the rest is on sale

    expect((await start(guest, "kurs")).at(-1)!.text).toContain("Ro'yxatga yozildingiz");
  });

  it("goes on from the question where the person stopped, and an old button changes nothing", async () => {
    await start(guest, "kurs");
    await tap(guest, "crs:q:0:2");
    expect((await tap(guest, "crs:q:0:1")).log).toEqual([]);
    expect((await tap(guest, "crs:q:1:9")).log).toEqual([]);
    expect(member().answers).toEqual([2]);
    expect((await start(guest, "kurs")).at(-1)!.text).toContain("2/10.");
  });

  it("does not ask while the course is closed, nor somebody who has bought it", async () => {
    tables.xbot_courses![0]!.published = false;
    expect((await start(guest, "kurs")).at(-1)!.text).not.toContain("1/10");
    tables.xbot_courses![0]!.published = true;
    tables.xbot_course_members = [{ user_id: (guest as any).id, course_id: "bot", telegram_user_id: 50, status: "approved", attempt: 1, done: [], answers: [] }];
    expect((await start(guest, "kurs")).at(-1)!.text).not.toContain("1/10");
  });
});

describe("one thing to press", () => {
  it("answers the menu, its old name and the plain word with the app button alone", async () => {
    const { handleTextMessage } = await import("../src/bot/handlers/message.js");
    for (const text of ["🎓 Kurs", "🎓 Kurslar", "kurs", "Kurslar!"]) {
      const c = chat(guest, { message: { text } });
      await handleTextMessage(c.ctx, guest);
      expect(c.log, text).toHaveLength(1);
      expect(c.log[0]!.buttons, text).toEqual([expect.objectContaining({ text: "📱 Kurs ilovasini ochish", web_app: expect.anything() })]);
    }
  });

  it("still answers the buttons of older keyboards and their names typed by hand", async () => {
    const { handleTextMessage } = await import("../src/bot/handlers/message.js");
    for (const [text, says] of [["👤 Kabinetim", "Kabinetim"], ["kabinet", "Kabinetim"], ["Portfolio.", "Ishlarni ko'rish"], ["📄 CV", "CV"], ["📋 Xizmatlar katalogi", "katalogi"]] as const) {
      const other = { ...(guest as any), telegram_user_id: 60 }; // its own message allowance
      const c = chat(other, { message: { text } });
      await handleTextMessage(c.ctx, other);
      expect(c.log.at(-1)!.text, text).toContain(says);
    }
    const c = chat(boss, { message: { text: "⚙️ Admin panel" } });
    await handleTextMessage(c.ctx, boss);
    expect(c.log.length).toBeGreaterThan(0);
  });

  it("gives the gift one button even when the course is on sale", async () => {
    tables.xbot_courses![0]!.price = "1 so'm";
    tables.xbot_course_lessons![1]!.body = "pullik";
    tables.xbot_bot_config = [{ key: "COURSE_CARD", value: "0000 0000 0000 0000" }];
    await tap(guest, "crs:q:0:0");
    Object.assign(member(), { answers: Array(10).fill(0) });
    const gift = (await start(guest, "kurs")).at(-1)!;
    expect(gift.text).toContain("to'liq kursda: 1 so'm");
    expect(gift.buttons).toHaveLength(1);
  });
});

describe("promises", () => {
  const paid = (status: string, answers: number[] = []) => {
    tables.xbot_course_members = [{ user_id: (guest as any).id, course_id: "bot", telegram_user_id: 50, status, attempt: 1, done: [], answers }];
  };

  it("neither asks nor sells to somebody whose receipt is being checked", async () => {
    paid("pending");
    expect((await start(guest, "kurs")).at(-1)!.text).not.toContain("1/10");
    paid("pending", [0]);
    expect((await tap(guest, "crs:q:1:0")).log).toEqual([]);
  });

  it("puts a returning person back on the list whenever it says a message will come", async () => {
    paid("none", Array(10).fill(0)); // told once, then the sale closed again
    expect((await start(guest, "kurs")).at(-1)!.text).toContain("xabar keladi");
    expect(member().status).toBe("waitpaid");
  });

  it("keeps one ready free lesson in an open course", async () => {
    await tap(boss, "adm:crs:free:bot:1:0");
    expect(tables.xbot_course_lessons![0]!.is_free).toBe(true);
    tables.xbot_courses![0]!.published = false;
    await tap(boss, "adm:crs:free:bot:1:0");
    expect(tables.xbot_course_lessons![0]!.is_free).toBe(false);
  });
});

describe("the owner's lessons", () => {
  it("can be added, given a PDF, made free and removed while empty; nobody else can", async () => {
    await tap(guest, "adm:crs:add:bot");
    expect(await getAdminSession(50)).toBeNull();

    await tap(boss, "adm:crs:add:bot");
    const c = chat(boss, { message: { text: "Uchinchi dars" } });
    await processCourseSessionText(c.ctx, ADMIN, (await getAdminSession(ADMIN))!, "Uchinchi dars");
    const added = () => tables.xbot_course_lessons!.find((l) => l.slot === 3);
    expect(added()).toMatchObject({ title: "Uchinchi dars", is_free: false });

    await tap(boss, "adm:crs:pdf:bot:3");
    const wrong = chat(boss, { message: { document: { file_id: "Z", mime_type: "application/zip" } } });
    expect(await handleLessonFile(wrong.ctx, boss)).toBe(false);
    await handleReceipt(wrong.ctx, boss);
    expect(wrong.log[0]!.text).toContain("PDF emas");
    const right = chat(boss, { message: { document: { file_id: "PDF", mime_type: "application/pdf" } } });
    expect(await handleLessonFile(right.ctx, boss)).toBe(true);
    expect(added()!.pdf).toBe("PDF");

    await tap(boss, "adm:crs:free:bot:3:1");
    expect(added()!.is_free).toBe(true);
    await tap(boss, "adm:crs:del:bot:1");
    await tap(boss, "adm:crs:del:bot:3");
    expect(tables.xbot_course_lessons!.map((l) => l.slot)).toEqual([1, 2]);
  });

  it("gives the guide only with a lesson the person may open", async () => {
    Object.assign(tables.xbot_course_lessons![1]!, { body: "pullik", pdf: "P2" });
    expect((await tap(guest, "crs:p:bot:2")).files).toEqual([]);
    expect((await tap(guest, "crs:p:bot:1")).files[0]).toEqual([50, "https://x/1.pdf", expect.anything()]);
  });

  it("shows the owner what people answered", async () => {
    await tap(guest, "crs:q:0:2");
    const { log } = await tap(boss, "adm:crs:an:bot");
    expect(log[0]!.text).toContain("Boshladi: 1 kishi");
    expect(log[0]!.text).toContain("Yangi kasb: 1");
  });
});
