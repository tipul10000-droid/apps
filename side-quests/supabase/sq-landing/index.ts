// Side Quests landing checklist push (SQ 25.97, Oren 28.11.2026). Self-contained, separate from sq-push so a 1-minute cron can run it cheaply.
// Called by pg_cron "sq-landing" every minute (action=tick). For every leg in work_flights (leg.arr_est = updated landing if present, else leg.arr):
// from 10 minutes before landing until 2 hours after, one push with the full checklist, repeated every 4 minutes until Oren taps "took everything"
// in the app (settings/landing_ack {acks:{key:ISO}}; key = "<doc id>|<flight no>"). Not quiet-hours gated. Same list as LAND_LIST in index.html.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP = "sidequests", SRV = "sq_push_srv";
const APP_URL = "https://tipul10000-droid.github.io/apps/side-quests/";
const SNOOZE_MS = 3.9 * 60000; // 4 minutes (minute-level cron)
const LAND_LIST = ["🧳 מעל הראש: שקיות ופריטים שלא בתוך התיק או המזוודה", "💺 כיס המושב שלפניך", "📱 לנתק את המאונט עם הסקשן (MagSafe)", "👕 בגדים על הכיסא ודברים מתחת למושב", "🧥 מעיל", "😴 כרית צוואר"];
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
async function sendAll(msg: { title: string; body: string; tag: string; url: string }) {
  const k = await getDoc(SRV, "secrets", "vapid");
  if (!k?.pub || !k?.priv) return 0;
  webpush.setVapidDetails(APP_URL, k.pub, k.priv);
  const list = (await listColl(APP, "push_subs")).filter((s: any) => s.endpoint && s.keys?.p256dh && s.keys?.auth);
  let ok = 0;
  await Promise.allSettled(list.map(async (s: any) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(msg), { TTL: 3600, urgency: "high" }); ok++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await putDoc(APP, "push_subs", s.id, { _deleted: true, gone_at: new Date().toISOString() }); }
  }));
  return ok;
}

async function landTick() {
  const docs = (await listColl(APP, "work_flights")).filter((d: any) => Array.isArray(d.legs));
  const now = Date.now(), due: any[] = [];
  for (const d of docs) for (const l of d.legs) {
    const eff = ms(l.arr_est) || ms(l.arr); if (!eff) continue;
    if (now < eff - 10 * 60000 || now > eff + 120 * 60000) continue;
    due.push({ k: d.id + "|" + String(l.no || l.dep || ""), eff });
  }
  if (!due.length) return { land: 0 };
  const ack = ((await getDoc(APP, "settings", "landing_ack")) || {}).acks || {};
  const st = (await getDoc(SRV, "state", "landrem")) || {};
  const last: Record<string, any> = st.last || {};
  const out: string[] = [];
  for (const x of due) {
    if (ack[x.k]) continue;
    const prev = last[x.k];
    if (prev && now - prev.at < SNOOZE_MS) continue;
    const n = (prev ? prev.n : 0) + 1, mins = Math.round((x.eff - now) / 60000);
    const title = mins > 0 ? `🛬 נוחתים בעוד ${mins} דק׳: לאסוף את כל הציוד` : "🛬 נחתנו: לקחת את כל הציוד?";
    await sendAll({ title, body: LAND_LIST.join(" · ") + " · לאישור: פתח את Side Quests ← לקחתי הכול", tag: "sq-land-" + x.k + "-" + n, url: APP_URL });
    last[x.k] = { at: now, n }; out.push(x.k);
  }
  for (const k of Object.keys(last)) if (now - last[k].at > 3 * 86400000) delete last[k];
  if (out.length) await putDoc(SRV, "state", "landrem", { last, at: new Date().toISOString() });
  return { land: out };
}

Deno.serve(async (req) => {
  try {
    const action = new URL(req.url).searchParams.get("action") || "tick";
    if (action === "tick") return json(await landTick());
    return json({ error: "unknown action" }, 400);
  } catch (e: any) { return json({ error: String(e?.message || e) }, 500); }
});
