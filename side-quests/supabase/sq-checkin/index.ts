// Side Quests trip check-in reminders (Oren 7.12.2026, every trip). Also sent to the subscriptions of the trip's shared page (sq_docs trip_push, written by sq_trip_push). Self-contained, called by pg_cron "sq-checkin" every 5 minutes (action=tick), SQL-gated.
// A flight in sq_docs trips/<id>.flights[] with ci {url, done, open_h = FREE window (default 24; never the paid early one), early_h = paid early window (low-cost, display only), close_h (default 3)}: check-in is open from dep - open_h until dep - close_h.
// While open and ci.done is empty: one push when it opens (even if late), again every 3 hours, and a last call when 2 hours are left. Quiet 23:00-07:00 Israel.
// Flight time = d + dep in the DEPARTURE airport's local time (TLV = Asia/Jerusalem, else the trip tz). Marking it done = ci.done (ISO) on the flight, through the door.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP = "sidequests", SRV = "sq_push_srv";
const APP_URL = "https://tipul10000-droid.github.io/apps/side-quests/";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const ms = (s: any) => { const v = Date.parse(String(s || "")); return isNaN(v) ? null : v; };

async function getDoc(app: string, coll: string, id: string) {
  const { data } = await sb.from("sq_docs").select("data").eq("app", app).eq("collection", coll).eq("id", id).maybeSingle();
  return (data?.data as any) || null;
}
async function putDoc(app: string, coll: string, id: string, patch: any) {
  const cur = (await getDoc(app, coll, id)) || {};
  const { error } = await sb.from("sq_docs").upsert({ app, collection: coll, id, data: { ...cur, ...patch }, updated_at: new Date().toISOString() }, { onConflict: "app,collection,id" });
  if (error) throw error;
}
async function listColl(app: string, coll: string) {
  const { data } = await sb.from("sq_docs").select("id,data").eq("app", app).eq("collection", coll);
  return (data || []).filter((r: any) => !(r.data && r.data._deleted)).map((r: any) => ({ id: r.id, ...(r.data || {}) }));
}
async function sendAll(msg: { title: string; body: string; tag: string; url: string }, extra: any[] = []) {
  const k = await getDoc(SRV, "secrets", "vapid");
  if (!k?.pub || !k?.priv) return 0;
  webpush.setVapidDetails(APP_URL, k.pub, k.priv);
  const list = (await listColl(APP, "push_subs")).map((s: any) => ({ ...s, _c: "push_subs" })).concat(extra.map((s: any) => ({ ...s, _c: "trip_push" }))).filter((s: any) => s.endpoint && s.keys?.p256dh && s.keys?.auth);
  let ok = 0;
  await Promise.allSettled(list.map(async (s: any) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(msg), { TTL: 3600, urgency: "high" }); ok++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await putDoc(APP, s._c, s.id, { _deleted: true, gone_at: new Date().toISOString() }); }
  }));
  return ok;
}

const short = (s: any, n = 120) => { s = String(s || "").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
function zOffMs(ms: number, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms));
  const g = (k: string) => +(f.find((x) => x.type === k)?.value || 0);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - ms;
}
function zEpochS(d: string, hm: string, tz: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""), h = /^(\d{1,2}):(\d{2})$/.exec(hm || "");
  if (!m || !h) return NaN;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +h[1], +h[2]);
  return guess - zOffMs(guess - zOffMs(guess, tz), tz);
}
async function ciTick() {
  const now = Date.now();
  const hour = new Date(now + zOffMs(now, "Asia/Jerusalem")).getUTCHours();
  if (hour >= 23 || hour < 7) return { ci: 0, quiet: true };
  const docs = (await listColl(APP, "trips")).filter((d: any) => !d._deleted && Array.isArray(d.flights));
  const st = (await getDoc(SRV, "state", "tcirem")) || {};
  const sent: Record<string, number> = st.sent || {};
  const out: string[] = [];
  const tps = (await listColl(APP, "trip_push")).filter((x: any) => x.on === true);
  for (const d of docs) for (const f of d.flights) {
    const ci = f && f.ci; if (!ci || ci.done) continue;
    const tz = f.from && f.from.c === "TLV" ? "Asia/Jerusalem" : (d.tz || "Europe/Rome");
    const dep = zEpochS(f.d, f.dep, tz); if (isNaN(dep) || dep <= now) continue;
    const openAt = dep - (+ci.open_h || 24) * 3600000, closeAt = dep - (+ci.close_h || 3) * 3600000;
    if (now < openAt || now >= closeAt) continue;
    const key = d.id + "|" + String(f.no || f.d), last = sent[key] || 0, left = closeAt - now;
    const lastCall = left <= 2 * 3600000 && !sent[key + "|last"];
    if (!lastCall && last && now - last < 3 * 3600000) continue;
    const cl = new Date(closeAt + zOffMs(closeAt, tz)), hm = String(cl.getUTCHours()).padStart(2, "0") + ":" + String(cl.getUTCMinutes()).padStart(2, "0") + " (" + ["א׳","ב׳","ג׳","ד׳","ה׳","ו׳","שבת"][cl.getUTCDay()] + " " + cl.getUTCDate() + "." + (cl.getUTCMonth() + 1) + ")";
    const route = ((f.from && (f.from.city || f.from.c)) || "") + " ← " + ((f.to && (f.to.city || f.to.c)) || "");
    const n = await sendAll({ title: (lastCall ? "⚠️ צ׳ק-אין נסגר בעוד " + Math.max(1, Math.round(left / 3600000)) + " שעות · " : "✈️ צ׳ק-אין נפתח · ") + String(f.no || "").trim(), body: short(route + " · הצ׳ק-אין החינמי נסגר ב-" + hm + ". לוחצים ומבצעים."), tag: "sq-tci-" + key, url: /^https:\/\//.test(String(ci.url || "")) ? ci.url : APP_URL }, tps.filter((x: any) => x.trip === d.id));
    if (n > 0) { sent[key] = now; if (lastCall) sent[key + "|last"] = now; out.push(key); }
  }
  for (const k of Object.keys(sent)) if (now - sent[k] > 14 * 86400000) delete sent[k];
  if (out.length) await putDoc(SRV, "state", "tcirem", { sent, at: new Date().toISOString() });
  return { ci: out };
}

// Leave-by reminders for EVERY fixed event of a trip (Oren 7.12.2026, permanent, all trips): flights (leave for the airport), trains and restaurants (any day item with fx:true).
// Flight leave = f.times.leave, else TLV max(150, arrive_h*60+30) min / abroad 240 min before take-off (same as trips/trip-view.js flightTimes). Day item leave = it.leave "HH:MM", else t - it.lv min, default train 40 / restaurant 30 / other 20.
// Skipped: take-off, landing, hotel check-in and the airport-leave rows (the flight covers them), it.nr:true. Two pushes per event: 30 min before leaving and at leaving time. Not quiet-hours gated (a fixed event is time-critical).
const SKIP_E = /[✈🛬🛫🏠🏨🚗🧳]/u, TRAIN_E = /🚆|🚄|🚅/u, FOOD_E = /[🍝🍷🥂🍽🍕🥪🍴🍜🥘]/u;
const mapsUrl = (x: any) => x.g && /^https:\/\//.test(x.g) ? x.g : x.q ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x.q) : APP_URL;
async function fixedTick() {
  const now = Date.now();
  const docs = (await listColl(APP, "trips")).filter((d: any) => !d._deleted && (Array.isArray(d.flights) || Array.isArray(d.days)));
  const st = (await getDoc(SRV, "state", "tfixrem")) || {};
  const sent: Record<string, number> = st.sent || {};
  const tps = (await listColl(APP, "trip_push")).filter((x: any) => x.on === true);
  const out: string[] = [];
  const ev: { id: string; trip: string; leave: number; at: number; title: string; body: string; url: string }[] = [];
  const rems: { key: string; trip: string; at: number; title: string; body: string }[] = [];
  for (const d of docs) {
    const tz0 = d.tz || "Europe/Rome";
    for (const f of d.flights || []) {
      const tz = f.from && f.from.c === "TLV" ? "Asia/Jerusalem" : tz0;
      const dep = zEpochS(f.d, f.dep, tz); if (isNaN(dep)) continue;
      const tlv = f.from && f.from.c === "TLV", arrH = +f.arrive_h || 0;
      let lv = f.times && f.times.leave ? zEpochS(f.d, f.times.leave, tz) : NaN;
      if (isNaN(lv)) lv = dep - (tlv ? Math.max(150, arrH ? arrH * 60 + 30 : 0) : 240) * 60000;
      for (const r of Array.isArray(f.rem) ? f.rem : []) {
        const ra = r && r.t && r.h ? zEpochS(f.d, r.t, tz) : NaN; if (isNaN(ra)) continue;
        rems.push({ key: d.id + "|r|" + String(f.no || f.d) + "|" + r.t, trip: d.id, at: ra, title: "🔔 " + short(r.h, 90), body: "טיסה " + String(f.no || "").trim() + " · המראה " + f.dep });
      }
      ev.push({ id: d.id + "|f|" + String(f.no || f.d), trip: d.id, leave: lv, at: dep, title: (f.leave_l || (tlv ? "יוצאים לנתב״ג" : "יוצאים לשדה")) + " · " + String(f.no || "").trim(), body: "המראה " + f.dep + " (" + ((f.from && (f.from.city || f.from.c)) || "") + " ← " + ((f.to && (f.to.city || f.to.c)) || "") + ")", url: tlv ? "https://www.google.com/maps/search/?api=1&query=Ben+Gurion+Airport+Terminal+1" : APP_URL });
    }
    for (const day of d.days || []) for (const it of day.items || []) {
      if (!it || !it.fx || !it.t || it.nr || SKIP_E.test(String(it.e || ""))) continue;
      const tz = day.tz || tz0, at = zEpochS(day.d, it.t, tz); if (isNaN(at)) continue;
      let lv = it.leave ? zEpochS(day.d, it.leave, tz) : NaN;
      if (isNaN(lv)) lv = at - (+it.lv || (TRAIN_E.test(String(it.e || "")) ? 40 : FOOD_E.test(String(it.e || "")) ? 30 : 20)) * 60000;
      ev.push({ id: d.id + "|i|" + day.d + "|" + it.t + "|" + String(it.h || "").slice(0, 24), trip: d.id, leave: lv, at, title: (TRAIN_E.test(String(it.e || "")) ? "🚆 יוצאים לרכבת" : FOOD_E.test(String(it.e || "")) || /ארוחה|ארוחת/.test(String(it.h)) ? "🍽️ יוצאים למסעדה" : "יוצאים") + " · " + short(it.h, 60), body: "ב-" + it.t + (it.s ? " · " + short(it.s, 80) : ""), url: mapsUrl(it) });
    }
  }
  for (const e of ev) {
    if (now > e.at) continue;
    for (const [k, off, pre] of [["a", 30 * 60000, "בעוד 30 דק׳ · "], ["b", 0, "עכשיו · "]] as [string, number, string][]) {
      const when = e.leave - off, key = e.id + "|" + k;
      if (sent[key] || now < when || now > when + 25 * 60000) continue;
      const n = await sendAll({ title: pre + e.title, body: e.body, tag: "sq-tfx-" + key, url: e.url }, tps.filter((x: any) => x.trip === e.trip));
      if (n > 0) { sent[key] = now; out.push(key); }
    }
  }
  // flight reminders (f.rem): one push at the set time, to SQ and to the trip's share-page subscribers
  for (const r of rems) {
    if (sent[r.key] || now < r.at || now > r.at + 25 * 60000) continue;
    const n = await sendAll({ title: r.title, body: r.body, tag: "sq-trem-" + r.key, url: APP_URL }, tps.filter((x: any) => x.trip === r.trip));
    if (n > 0) { sent[r.key] = now; out.push(r.key); }
  }
  for (const k of Object.keys(sent)) if (now - sent[k] > 14 * 86400000) delete sent[k];
  if (out.length) await putDoc(SRV, "state", "tfixrem", { sent, at: new Date().toISOString() });
  return { fx: out };
}

Deno.serve(async (_req) => {
  try { return json({ ...(await ciTick()), ...(await fixedTick()) }); } catch (e: any) { return json({ error: String(e?.message || e) }, 500); }
});
