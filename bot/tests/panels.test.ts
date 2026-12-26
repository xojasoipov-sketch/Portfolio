import { beforeEach, describe, expect, it, vi } from "vitest";
import { tables } from "./fakeDb.js";

vi.mock("../src/db/client.js", () => import("./fakeDb.js"));

const { env } = await import("../src/config.js");
const { handleCallbackQuery } = await import("../src/bot/handlers/callback.js");
const { processAdminSessionText } = await import("../src/bot/handlers/adminCatalog.js");
const { mainMenuKeyboard } = await import("../src/bot/keyboards.js");

const person = (n: number, name: string) =>
  ({ id: `${String(n).repeat(8)}-1111-4111-8111-111111111111`, telegram_user_id: n, telegram_username: null, first_name: name, language: "uz" }) as any;
const boss = person(1, "Boss");
const ali = person(5, "Ali");
const vali = person(6, "Vali");
const lead = (id: string, user: any, over = {}) => ({
  id: `${id.repeat(8)}-2222-4222-8222-222222222222`, user_id: user.id, first_name: user.first_name, telegram_username: null,
  project_type: "Bot", description: "Buyurtma <boti>", status: "NEW", priority: "MEDIUM", created_at: "2026-12-25T20:30:00Z", ...over,
});

async function tap(user: any, data: string) {
  const log: { text: string; data: string[] }[] = [];
  const say = async (text: string, o?: any) => {
    const kb = (o?.reply_markup?.inline_keyboard ?? []).flat();
    for (const b of kb) if (b.callback_data) expect(new TextEncoder().encode(b.callback_data).length).toBeLessThanOrEqual(64);
    log.push({ text, data: kb.map((b: any) => b.callback_data ?? b.url) });
    return {};
  };
  const answered = vi.fn(async (_o?: any) => {});
  const ctx: any = {
    from: { id: user.telegram_user_id }, chat: { id: user.telegram_user_id, type: "private" },
    callbackQuery: { data }, answerCallbackQuery: answered, editMessageText: say, reply: say,
    replyWithVideo: async () => ({}), message: { message_id: 9 },
  };
  await handleCallbackQuery(ctx, user);
  return { log, answered, ctx, last: log.at(-1) };
}

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  env.TELEGRAM_ADMIN_IDS = [1];
  tables.xbot_courses = [{ id: "bot", title: "Bot kursi", tagline: "t", published: true, price: null }];
  tables.xbot_course_lessons = [1, 2, 3].map((slot) => ({
    course_id: "bot", slot, title: `D${slot}`, body: "matn", is_free: slot < 3, video: null,
  }));
});

describe("client panel", () => {
  it("shows a person their own requests and never somebody else's", async () => {
    tables.xbot_leads = [lead("a", ali, { status: "REVIEWING" }), lead("b", vali, { description: "sir" })];
    const list = (await tap(ali, "cab:req")).last!;
    expect(list.data.filter((d) => d.startsWith("cab:r:"))).toHaveLength(1);
    const own = (await tap(ali, `cab:r:${tables.xbot_leads[0]!.id}`)).last!;
    expect(own.text).toContain("Ko'rib chiqilyapti");
    expect(own.text).toContain("26.12.2026"); // 01:30 the next day in Tashkent
    expect(own.text).toContain("&lt;boti&gt;");
    expect((await tap(ali, `cab:r:${tables.xbot_leads[1]!.id}`)).last!.text).not.toContain("sir");
  });
});

it("an emoji at the cut point does not spoil the buttons", async () => {
  tables.xbot_leads = [lead("a", { ...ali, first_name: "a".repeat(13) + "🌟" }, { project_title: "a".repeat(27) + "🚀" + "a".repeat(10) + "🚀" })];
  const seen: string[] = [];
  for (const [who, data] of [[boss, "adm:l:NEW"], [ali, "cab:req"]] as const) {
    const { ctx } = await tap(who, "cab:home");
    ctx.callbackQuery.data = data;
    ctx.editMessageText = async (_: string, o: any) => seen.push(...o.reply_markup.inline_keyboard.flat().map((b: any) => b.text));
    await handleCallbackQuery(ctx, who);
  }
  expect(seen.some((s) => s.includes("🚀"))).toBe(true);
  for (const s of seen) expect(s, s).not.toMatch(/\p{Surrogate}/u);
});

describe("student panel", () => {
  it("promises news about a closed course only to those on the waiting list", async () => {
    await tap(ali, "crs:l:bot:1");
    tables.xbot_courses![0]!.published = false;
    expect((await tap(ali, "cab:crs")).last!.text).not.toContain("xabar beramiz");
    await tap(ali, "crs:wait:bot");
    expect((await tap(ali, "cab:crs")).last!.text).toContain("xabar beramiz");
  });
  it("lists a started course with the next open lesson", async () => {
    await tap(ali, "crs:l:bot:1");
    await tap(ali, "crs:d:bot:1");
    const panel = (await tap(ali, "cab:crs")).last!;
    expect(panel.text).toContain("1/3");
    expect(panel.data).toContain("crs:l:bot:2");
    await tap(ali, "crs:d:bot:2");
    expect((await tap(ali, "cab:crs")).last!.data).not.toContain("crs:l:bot:3"); // paid
  });
  it("is hidden while no course is open", async () => {
    tables.xbot_courses![0]!.published = false;
    expect((await tap(ali, "cab:home")).last!.data).not.toContain("cab:crs");
    expect((await tap(boss, "cab:home")).last!.data).toContain("cab:crs");
  });
});

describe("admin panel", () => {
  it("puts what is waiting on the front page", async () => {
    tables.xbot_leads = [lead("a", ali), lead("b", vali, { status: "COMPLETED" })];
    tables.xbot_course_members = [{ user_id: ali.id, course_id: "bot", status: "pending", done: [] }];
    const home = (await tap(boss, "adm:root")).last!;
    expect(home.text).toContain("Yangi so'rov: 1");
    expect(home.text).toContain("chek: 1");
    for (const d of home.data) expect((await tap(boss, d)).answered, d).toHaveBeenCalled();
  });
  it("opens a request from its list, and the client sees the new status", async () => {
    tables.xbot_leads = [lead("a", ali)];
    const id = tables.xbot_leads[0]!.id;
    expect((await tap(boss, "adm:l:NEW")).last!.data).toContain(`adm:ld:${id}`);
    expect((await tap(boss, `adm:ld:${id}`)).last!.data).toContain(`lead_status:${id}:COMPLETED`);
    await tap(boss, `lead_status:${id}:COMPLETED`);
    expect((await tap(ali, `cab:r:${id}`)).last!.text).toContain("Yakunlandi");
  });
  it("leaves closed requests out of the urgent list", async () => {
    tables.xbot_leads = [lead("a", ali, { priority: "URGENT", status: "REJECTED" }), lead("b", vali, { priority: "HIGH" })];
    expect((await tap(boss, "adm:l:HOT")).last!.data.filter((d) => d.startsWith("adm:ld:"))).toHaveLength(1);
  });
  it("finds an old open urgent request behind many closed ones", async () => {
    tables.xbot_leads = [lead("a", ali, { priority: "URGENT", created_at: "2026-11-01T00:00:00Z" })];
    for (let i = 0; i < 20; i++) tables.xbot_leads.push(lead("b", vali, { priority: "URGENT", status: "COMPLETED" }));
    expect((await tap(boss, "adm:l:HOT")).last!.data.filter((d) => d.startsWith("adm:ld:"))).toHaveLength(1);
  });
  it("sends to everyone once, only after the tap on that very preview", async () => {
    tables.xbot_users = [1, 5, 6].map((n) => ({ id: `u${n}`, telegram_user_id: n, is_blocked: false }));
    const sent: unknown[] = [];
    const { ctx } = await tap(boss, "adm:ch:all");
    ctx.api = { sendMessage: async (...a: unknown[]) => sent.push(a) };
    ctx.editMessageReplyMarkup = async () => {};
    const press = (data: string, user = boss) => ((ctx.callbackQuery.data = data), handleCallbackQuery(ctx, user));
    await processAdminSessionText(ctx, 1, tables.xbot_admin_sessions![0] as any, "Salom");
    expect(sent).toEqual([]);
    await press("adm:bc:go:9", ali);
    await press("adm:bc:go:8");
    expect(sent).toEqual([]);
    await press("adm:bc:go:9");
    await press("adm:bc:go:9");
    expect(sent).toHaveLength(3);
  });
  it("counts people per lesson once, without the owner", async () => {
    for (const who of [ali, ali, vali, boss]) await tap(who, "crs:l:bot:1");
    await tap(ali, "crs:d:bot:1");
    await tap(boss, "crs:d:bot:1");
    expect((await tap(boss, "adm:crs:c:bot")).last!.text).toContain("1-dars: 2 kishi ochdi, 1 kishi bajardi");
  });
  it("refuses a visitor, and buttons of old panels still work", async () => {
    tables.xbot_leads = [lead("a", ali)];
    expect((await tap(ali, "adm:l")).log).toEqual([]);
    expect((await tap(boss, "admin_leads:NEW")).last!.data.some((d) => d.startsWith("adm:ld:"))).toBe(true);
    expect((await tap(boss, "admin_leads:ALL")).last!.text).toContain("Jami 1");
  });
  it("a message for everyone is asked for, never sent, by the button", async () => {
    const c = await tap(boss, "adm:ch:all");
    const session = tables.xbot_admin_sessions![0] as any;
    expect(session.action).toBe("bc_text");
    c.ctx.api = { sendMessage: vi.fn() };
    await processAdminSessionText(c.ctx, 1, session, "bekor");
    expect(tables.xbot_admin_sessions).toEqual([]);
    expect(c.ctx.api.sendMessage).not.toHaveBeenCalled();
  });
});

it("everyone has the cabinet, only the owner has the panel", () => {
  const texts = (admin: boolean) => mainMenuKeyboard("uz", admin, false).keyboard.flat().map((b: any) => b.text ?? b);
  expect(texts(false)).toContain("👤 Kabinetim");
  expect(texts(false)).not.toContain("⚙️ Admin panel");
  expect(texts(true)).toContain("⚙️ Admin panel");
});
