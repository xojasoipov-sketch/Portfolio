import { describe, expect, it } from "vitest";

const { env } = await import("../src/config.js");
const { portfolioKeyboard } = await import("../src/bot/keyboards.js");

describe("portfolioKeyboard", () => {
  it("offers the mini app and, for computers, a browser link", () => {
    env.MINI_APP_URL = "https://xojasoipov.uz/";
    const [app, desktop] = portfolioKeyboard("uz").inline_keyboard.flat() as any[];
    expect(app.web_app.url).toBe("https://xojasoipov.uz/");
    expect(desktop).toEqual({ text: "💻 Kompyuterda ochish", url: "https://xojasoipov.uz/" });
  });
});
