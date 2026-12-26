import { beforeEach, describe, expect, it, vi } from "vitest";
import { tables } from "./fakeDb.js";

vi.mock("../src/db/client.js", () => import("./fakeDb.js"));
const sent: { to: number; what: string; o: any }[] = [];
vi.mock("grammy", async (real) => ({
  ...(await real<typeof import("grammy")>()),
  Api: class {
    sendMessage = async (to: number, what: string, o: any) => void sent.push({ to, what, o });
    sendVideo = async (to: number, what: string, o: any) => (sent.push({ to, what, o }), { video: { file_id: "TGFILE" } });
  },
}));

const { env, requireBotToken } = await import("../src/config.js");
const { handleCourseApp } = await import("../src/app/courseApp.js");
const { signInitData, verifyInitData } = await import("../src/app/initData.js");

const ALI = { id: "11111111-1111-4111-8111-111111111111", telegram_user_id: 50, first_name: "Ali" };
const now = () => String(Math.floor(Date.now() / 1000));

async function init(user: unknown, date = now(), token = requireBotToken()): Promise<string> {
  const fields: [string, string][] = [["auth_date", date], ["query_id", "q"], ["user", JSON.stringify(user)]];
  return new URLSearchParams([...fields, ["hash", await signInitData(fields, token)]]).toString();
}
async function call(tgId: number, action: string, extra = {}) {
  const res = await handleCourseApp(
    new Request("https://x/app", { method: "POST", body: JSON.stringify({ init: await init({ id: tgId, first_name: "Ali" }), action, ...extra }) }),
  );
  return { status: res.status, body: (await res.json()) as any };
}

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  sent.length = 0;
  env.TELEGRAM_BOT_TOKEN = "1:test";
  env.TELEGRAM_ADMIN_IDS = [1];
  tables.xbot_users = [{ ...ALI }];
  tables.xbot_courses = [{ id: "bot", title: "Bot <kursi>", tagline: "t", published: true, price: "299 000 so'm" }];
  tables.xbot_course_lessons = [
    { course_id: "bot", slot: 1, title: "Bir", body: "bepul matn", is_free: true, video: "https://x/1.mp4" },
    { course_id: "bot", slot: 2, title: "Ikki", body: "PULLIK MATN", is_free: false, video: "https://x/sir.mp4" },
  ];
  tables.xbot_bot_config = [{ key: "COURSE_CARD", value: "0000 0000 0000 0000" }];
});

describe("who is asking", () => {
  it("matches Telegram's documented signature and refuses every change to it", async () => {
    // The expected value comes from Python's hmac, not from this code.
    expect(await signInitData([["user", '{"id":50}'], ["query_id", "q"], ["auth_date", "1700000000"]], "1:test")).toBe(
      "7269938ed5869dcbe2e8b6fd4b456bfef300ee0d4878b93e435d6c29080bccdf",
    );
    const good = await init({ id: 50 });
    expect((await verifyInitData(good, requireBotToken()))?.id).toBe(50);
    expect(await verifyInitData(good.replace("50", "1"), requireBotToken())).toBeNull();
    expect(await verifyInitData(good, "2:other")).toBeNull();
    expect(await verifyInitData(await init({ id: 50 }, "1700000000"), requireBotToken())).toBeNull();
    expect(await verifyInitData(await init({ id: "50" }), requireBotToken())).toBeNull();
    for (const junk of ["", "hash=", "user=%7B%22id%22%3A1%7D&auth_date=" + now()]) expect(await verifyInitData(junk, requireBotToken())).toBeNull();
  });

  it("answers a stranger with 401 and touches nothing", async () => {
    const res = await handleCourseApp(new Request("https://x/app", { method: "POST", body: JSON.stringify({ init: "x", action: "buy", course: "bot" }) }));
    expect(res.status).toBe(401);
    expect(tables.xbot_course_members ?? []).toEqual([]);
    expect(sent).toEqual([]);
  });

  it("stops reading a huge body and slows down a script", async () => {
    let pulled = 0;
    const endless = new ReadableStream({ pull(c) { pulled++; c.enqueue(new TextEncoder().encode("x".repeat(8_000))); } });
    const res = await handleCourseApp(new Request("https://x/app", { method: "POST", body: endless, duplex: "half" } as RequestInit));
    expect(res.status).toBe(413);
    expect(pulled).toBeLessThan(10);
    const codes = [];
    for (let i = 0; i < 21; i++) codes.push((await call(77, "nothing")).status);
    expect([codes[19], codes[20]]).toEqual([400, 429]);
  });

  it("answers in words when the bot cannot start", async () => {
    const res = await handleCourseApp(new Request("https://x/app", { method: "POST", body: "{}" }), async () => { throw new Error("token sir"); });
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("sir");
  });
});

describe("what the app may see", () => {
  it("never leaks paid text, a paid video address or the card on the first screen", async () => {
    const all = JSON.stringify((await call(50, "home")).body);
    for (const secret of ["PULLIK", "sir.mp4", "0000 0000"]) expect(all).not.toContain(secret);
    const shut = await call(50, "lesson", { course: "bot", slot: 2 });
    expect(shut.status).toBe(403);
    expect(JSON.stringify(shut.body)).not.toContain("PULLIK");
    expect((await call(50, "video", { course: "bot", slot: 2 })).status).toBe(403);
    expect((await call(50, "done", { course: "bot", slot: 2 })).status).toBe(403);
    expect(sent).toEqual([]);
  });

  it("gives the first screen a video address only for a free lesson, even to a buyer", async () => {
    tables.xbot_course_members = [{ user_id: ALI.id, course_id: "bot", status: "approved", done: [], attempt: 1 }];
    const lessons = (await call(50, "home")).body.courses[0].lessons;
    expect(lessons.map((l: any) => [l.open, l.video, l.src])).toEqual([[true, true, "https://x/1.mp4"], [true, true, null]]);
  });

  it("opens the free lesson with its video and remembers it as done", async () => {
    const l = (await call(50, "lesson", { course: "bot", slot: 1 })).body;
    expect(l).toMatchObject({ body: "bepul matn", video: "https://x/1.mp4", chatVideo: false });
    const after = (await call(50, "done", { course: "bot", slot: 1 })).body;
    expect(after.courses[0].lessons.map((x: any) => x.done)).toEqual([true, false]);
  });

  it("gives a buyer the paid text, but the video only in the chat and protected", async () => {
    tables.xbot_course_members = [{ user_id: ALI.id, course_id: "bot", telegram_user_id: 50, status: "approved", attempt: 1, done: [], updated_at: "2026" }];
    const l = (await call(50, "lesson", { course: "bot", slot: 2 })).body;
    expect(l).toMatchObject({ body: "PULLIK MATN", video: null, chatVideo: true });
    expect((await call(50, "video", { course: "bot", slot: 2 })).body).toEqual({ ok: true });
    expect(sent[0]).toMatchObject({ to: 50, what: "https://x/sir.mp4", o: { protect_content: true } });
    expect(tables.xbot_course_lessons![1]!.video).toBe("TGFILE");
  });

  it("hides the lessons of a closed course from everybody but the owner", async () => {
    tables.xbot_courses![0]!.published = false;
    expect((await call(50, "home")).body.courses[0]).toMatchObject({ visible: false, lessons: [], price: null });
    expect((await call(50, "lesson", { course: "bot", slot: 1 })).status).toBe(403);
    tables.xbot_users!.push({ id: "33333333-3333-4333-8333-333333333333", telegram_user_id: 1, first_name: "Boss" });
    expect((await call(1, "home")).body.courses[0]).toMatchObject({ visible: true, ownerOnly: true });
    expect((await call(50, "wait", { course: "bot" })).body.courses[0].status).toBe("waitlist");
  });
});

describe("buying", () => {
  it("names an agreed price before the sale opens, and sells only when every paid lesson is there", async () => {
    expect((await call(50, "home")).body.courses[0]).toMatchObject({ price: "299 000 so'm", onSale: true });
    Object.assign(tables.xbot_course_lessons![1]!, { body: "", video: null });
    expect((await call(50, "home")).body.courses[0]).toMatchObject({ price: "299 000 so'm", onSale: false });
    expect((await call(50, "buy", { course: "bot" })).status).toBe(409);
  });
  it("shows the card, writes the same steps in the chat and waits for the receipt", async () => {
    const p = (await call(50, "buy", { course: "bot" })).body;
    expect(p).toMatchObject({ price: "299 000 so'm", card: "0000 0000 0000 0000", told: true });
    expect(sent[0]!.what).toContain("Bot &lt;kursi&gt;");
    expect(tables.xbot_course_members![0]!.status).toBe("awaiting");
  });
  it("never reopens a purchase whose receipt is being checked", async () => {
    tables.xbot_course_members = [{ user_id: ALI.id, course_id: "bot", telegram_user_id: 50, status: "pending", attempt: 1, done: [], updated_at: "2026" }];
    expect((await call(50, "buy", { course: "bot" })).status).toBe(409);
    await call(50, "wait", { course: "bot" });
    expect(tables.xbot_course_members![0]!.status).toBe("pending");
  });
});

describe("courses app: which sites may call it", () => {
  const allowed = async (origin: string) =>
    (await handleCourseApp(new Request("https://x/app", { method: "OPTIONS", headers: { Origin: origin } }))).headers.get("Access-Control-Allow-Origin");

  it("answers the domain and the earlier address, and nobody else", async () => {
    expect(await allowed("https://xojasoipov.uz")).toBe("https://xojasoipov.uz");
    expect(await allowed("https://xojasoipov-sketch.github.io")).toBe("https://xojasoipov-sketch.github.io");
    expect(await allowed("https://evil.example")).toBe("https://xojasoipov.uz");
  });
});
