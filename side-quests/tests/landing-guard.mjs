// שומר רגרסיה לבדיקת הנחיתה (25.97). לא פונה לשרת האמיתי (כל /rest/v1/ מיורט).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
let fail = 0;
const bad = (m) => { fail++; console.error("✗ " + m); };
const ok = (m) => console.log("✓ " + m);
let chromium;

try { const { createRequire } = await import("node:module"); ({ chromium } = createRequire(process.cwd() + "/")("playwright")); } catch { console.error("אין playwright, דילוג על הבדיקה הדינמית"); process.exit(fail ? 1 : 0); }
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => { localStorage.setItem("sq_pin", "123456"); });
await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)[^/]+\/.*/, (r) => {
  const u = r.request().url(); if (/supabase|googleapis|gstatic/.test(u)) return r.fulfill({ status: 200, body: "" }); return r.continue();
});
// הנתיב האחרון שנרשם גובר ב-playwright, לכן הרשת הכללית קודם ו-/rest/v1 אחריה
await ctx.route("**/rest/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "ok", rows: [] }) }));
const page = await ctx.newPage();
const http = await import("node:http");
const repo = path.resolve(root, "..");
const srv = http.createServer((q, s) => {
  const f = path.join(repo, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(repo) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.statusCode = 404; return s.end(""); }
  s.setHeader("content-type", { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".json": "application/json" }[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(s);
}).listen(0);
const port = srv.address().port;
await page.goto(`http://localhost:${port}/side-quests/index.html?nosw=1`, { waitUntil: "load" });
await page.waitForSelector("#addBtn", { state: "attached", timeout: 15000 });
await page.waitForSelector("#sq-pin", { state: "detached", timeout: 20000 }).catch(() => {});
await page.waitForSelector("#sqSplash", { state: "detached", timeout: 20000 }).catch(() => {});
await page.waitForTimeout(800);


const T = (dMin) => new Date(Date.now() + dMin * 60000).toISOString();
const flight = (arrMin, extra = {}) => [{ id: "wf-t", legs: [{ no: "AZ1", dep: T(arrMin - 120), arr: T(arrMin), to: { city: "תל אביב", code: "TLV" }, ...extra }] }];
const st = async () => page.evaluate(() => ({ pop: !!document.querySelector(".land-pop"), bar: !!document.querySelector(".land-bar"), items: document.querySelectorAll(".land-l li").length, txt: (document.querySelector(".land-pb")||{}).textContent || "" }));
await page.evaluate(() => localStorage.removeItem("sq_land_snz"));
await page.evaluate((d) => window.SQLand.test(d), flight(30));
let s = await st(); (!s.pop && !s.bar) ? ok("30 דק׳ לנחיתה: שקט") : bad("הופיע מוקדם מדי");
await page.evaluate((d) => window.SQLand.test(d), flight(8));
s = await st(); (s.pop && s.items === 6) ? ok("10 דק׳ לפני: כרטיס עם 6 פריטים") : bad("אין כרטיס/פריטים: " + JSON.stringify(s));
for (const w of ["מעיל", "MagSafe", "כרית", "כיס המושב", "מתחת למושב", "שקיות"]) if (!s.txt.includes(w)) bad("חסר בטקסט: " + w);
const btns = () => page.evaluate(() => [...document.querySelectorAll(".land-pa button")].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
const b0 = await btns();
await page.click(".land-pa button:not(.go)");
s = await st(); (!s.pop && s.bar) ? ok("סנוז: עבר לפס אדום") : bad("סנוז לא עבד: " + JSON.stringify(s));
const sn = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("sq_land_snz") || "{}"))[0] - Date.now());
(sn > 3.8 * 60000 && sn <= 4 * 60000) ? ok("הסנוז 4 דקות") : bad("סנוז לא 4 דק׳: " + sn);
await page.evaluate(() => { const o = JSON.parse(localStorage.getItem("sq_land_snz")); for (const k in o) o[k] = Date.now() - 1000; localStorage.setItem("sq_land_snz", JSON.stringify(o)); });
await page.evaluate((d) => window.SQLand.test(d), flight(8));
s = await st(); (s.pop && !s.bar) ? ok("אחרי 4 דקות: חוזר לקפוץ") : bad("לא חזר: " + JSON.stringify(s));
await page.evaluate((d) => window.SQLand.test(d), flight(-25));
s = await st(); s.pop ? ok("נחיתה התעכבה/עברה, עדיין לא אושר: ממשיך") : bad("נעלם בלי אישור");
await page.evaluate((d) => window.SQLand.test(d), flight(-25, { arr_est: T(8) }));
s = await st(); (s.pop && /בעוד/.test(s.txt)) ? ok("זמן נחיתה מעודכן (arr_est) נלקח בחשבון") : bad("arr_est לא נלקח: " + s.txt.slice(0, 60));
await page.click(".land-pa button.go");
s = await st(); (!s.pop && !s.bar) ? ok("אישור: נסגר") : bad("אישור לא סגר");
const ack = await page.evaluate(() => { const a = {}; return window.SQLand.due(Date.now(), [{ id: "wf-t", legs: [{ no: "AZ1", dep: new Date().toISOString(), arr: new Date(Date.now() + 60000).toISOString() }] }], { "wf-t|AZ1": "x" }); });
ack === null ? ok("מאושר לא מופיע שוב") : bad("מאושר מופיע");
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
