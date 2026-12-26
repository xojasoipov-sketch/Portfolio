/**
 * Regenerates the two CV documents in public/:
 *   Saidburxon-Xojasoipov-CV.pdf     the designed one, from the live /cv route
 *   Saidburxon-Xojasoipov-CV-EN.pdf  the plain English one, from cv-en.html
 *                                    (keep its facts in step with src/data/cv.ts)
 *
 * The PDF is committed rather than built in CI because Playwright is not a
 * project dependency and the GitHub Pages workflow has no browser step. CV
 * data changes rarely, so a committed artifact plus this one command is a
 * better trade than making every deploy depend on a browser download.
 *
 *   npm run build && PORT=3179 node .output/server/index.mjs &
 *   node scripts/generate-cv-pdf.mjs
 *
 * Note: the /cv page's own "PDF yuklab olish" button calls window.print(),
 * which always reflects current data — this file only exists so the Telegram
 * bot has a real document to send.
 */
import { chromium } from "playwright-core";

const URL = process.env.CV_URL ?? "http://127.0.0.1:3179/cv";
const EN_SOURCE = new globalThis.URL("./cv-en.html", import.meta.url).href;
const EN_OUT = "public/Saidburxon-Xojasoipov-CV-EN.pdf";
const OUT = "public/Saidburxon-Xojasoipov-CV.pdf";
const CHROME =
  process.env.CHROME_PATH ??
  "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.pdf({
  path: OUT,
  format: "A4",
  printBackground: true,
  margin: { top: "14mm", bottom: "14mm", left: "13mm", right: "13mm" },
});
await page.goto(EN_SOURCE);
await page.pdf({
  path: EN_OUT,
  format: "A4",
  tagged: true,
  margin: { top: "11mm", bottom: "10mm", left: "16mm", right: "16mm" },
});
await browser.close();
console.log(`wrote ${OUT} and ${EN_OUT}`);
