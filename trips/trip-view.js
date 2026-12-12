// מיני דשבורד לטיול (19.11.2026). מצייר טיול אחד מתוך אובייקט נתונים.
// משמש גם את הדף הציבורי (trips/index.html, רק תצוגה) וגם את הדף של אורן (side-quests/trip.html, עריכה / תצוגה / שיתוף).
// אין כאן נתונים, הכול מגיע מהמסד. כל טקסט עובר escape.
(function () {
  "use strict";
  var DAY = 864e5;
  var HEB_DOW = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function url(u) { if (!u) return ""; try { var x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } }
  // לוגו גוגל מפס (סיכה בארבעת הצבעים) ליד כל קישור לגוגל מפס (אורן 19.11.2026).
  // Spotify logo (the green circle with three sound arcs)
  var SPOT = '<svg class="tp-spl" viewBox="0 0 168 168" aria-hidden="true"><circle cx="84" cy="84" r="84" fill="#1ED760"/><path fill="#000" d="M122.7 74.5C102 62.2 67.9 61 48.2 67c-3.2 1-6.5-.8-7.5-4s.8-6.5 4-7.5c22.6-6.9 60.2-5.5 84 8.6 2.9 1.7 3.8 5.4 2.1 8.3-1.7 2.8-5.4 3.8-8.1 2.1zm-.7 18.2c-1.5 2.4-4.6 3.1-7 1.7-17.2-10.6-43.5-13.7-63.9-7.5-2.6.8-5.4-.7-6.2-3.3-.8-2.6.7-5.4 3.3-6.2 23.3-7.1 52.3-3.7 72.1 8.5 2.4 1.5 3.1 4.6 1.7 6.8zm-7.8 17.4c-1.2 2-3.8 2.6-5.8 1.4-15.1-9.2-34-11.3-56.3-6.2-2.2.5-4.3-.9-4.8-3-.5-2.2.9-4.3 3-4.8 24.4-5.6 45.4-3.2 62.4 7.2 1.9 1.2 2.6 3.8 1.5 5.4z"/></svg>';
  var GMAPS = '<svg class="tp-gm" viewBox="0 0 92 132" aria-hidden="true"><path d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z" fill="#1a73e8"/><path d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z" fill="#ea4335"/><path d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3" fill="#4285f4"/><path d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3" fill="#fbbc04"/><path d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2" fill="#34a853"/></svg>';
  function ymd(s) { var p = String(s || "").split("-").map(Number); return p.length === 3 ? Date.UTC(p[0], p[1] - 1, p[2]) : NaN; }
  function dShort(s) { var p = String(s || "").split("-").map(Number); return p.length === 3 ? p[2] + "." + p[1] : ""; }
  function dowOf(s) { var t = ymd(s); return isNaN(t) ? "" : HEB_DOW[new Date(t).getUTCDay()]; }
  // today in the trip's time zone (or ?today=YYYY-MM-DD for testing)
  function todayIn(tz) {
    var q = new URLSearchParams(location.search).get("today");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz || "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function isT1(a) {
    a = a || {};
    return (a.c === "TLV" || /נתב/.test(a.n || "")) && /^\s*1\b/.test(String(a.t || "")) && !/\?/.test(String(a.t || ""));
  }
  // Terminal 1 (Oren 19.11.2026): calm, no "!", shown in the "important to remember" box, not as an alarm.
  function t1Note(f) {
    return { i: "1", h: "ממריאים מטרמינל 1 בנתב״ג", s: (f.dir ? f.dir + " " : "") + "ב-" + dShort(f.d) + " " + (f.dep || "") + ". שימו לב, לא טרמינל 3." };
  }
  function nowHM(tz) {
    var q = new URLSearchParams(location.search).get("now");
    if (q && /^\d{2}:\d{2}$/.test(q)) return q;
    try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz || "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()); }
    catch (e) { return "12:00"; }
  }

  // ---- live weather (Open-Meteo, free, no key): hourly for the coming day, calm clothing tips, every trip day (Oren 8.12.2026) ----
  var WXI = { 0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️", 51: "🌦️", 53: "🌦️", 55: "🌧️", 56: "🌧️", 57: "🌧️", 61: "🌦️", 63: "🌧️", 65: "🌧️", 66: "🌧️", 67: "🌧️", 71: "🌨️", 73: "🌨️", 75: "❄️", 77: "🌨️", 80: "🌦️", 81: "🌧️", 82: "⛈️", 85: "🌨️", 86: "❄️", 95: "⛈️", 96: "⛈️", 99: "⛈️" };
  function wxIcon(c) { return WXI[c] || "⛅"; }
  function wxAdvice(H) {
    // H = hourly rows of one day (06-23): {h, f (feels-like), p (rain %), g (gust km/h), u (uv)}; calm and practical, never alarmist
    var tips = [], em = [], f = H.map(function (x) { return x.f; }), mn = Math.min.apply(null, f), mx = Math.max.apply(null, f);
    var avg = function (a, b) { var r = H.filter(function (x) { return x.h >= a && x.h <= b; }); return r.length ? Math.round(r.reduce(function (s, x) { return s + x.f; }, 0) / r.length) : null; };
    var am = avg(7, 10), nn = avg(12, 15), pm = avg(18, 22);
    var pop = Math.max.apply(null, H.map(function (x) { return x.p; })), gust = Math.max.apply(null, H.map(function (x) { return x.g; })), uv = Math.max.apply(null, H.map(function (x) { return x.u; }));
    if (mn <= 6) { tips.push("קר (עד " + Math.round(mn) + "° בתחושה): מעיל חם, צעיף וכובע יעזרו."); em.push("🧥", "🧣"); }
    else if (mn <= 12) { tips.push("קריר בבוקר ובערב (עד " + Math.round(mn) + "°): מעיל בינוני או ג׳קט."); em.push("🧥"); }
    if (mx - mn >= 7 && am != null && nn != null) { tips.push("בבוקר כ-" + am + "° ובצהריים כ-" + nn + "°: שכבות שאפשר להוריד בצהריים."); if (em.indexOf("🧥") < 0) em.push("🧥"); }
    if (pop >= 40) { var hs = H.filter(function (x) { return x.p >= 40; }); tips.push("צפוי גשם (עד " + pop + "%, בעיקר " + hs[0].h + ":00–" + (hs[hs.length - 1].h + 1) + ":00): מטרייה קטנה בתיק, נעליים שלא חוששות מבוקות."); em.push("☂️"); }
    else if (pop >= 20) { tips.push("סיכוי קל לטפטוף (עד " + pop + "%): מטרייה מתקפלת לא תזיק."); em.push("☂️"); }
    if (gust >= 35) { tips.push("יש רוח (משבים עד " + Math.round(gust) + " קמ״ש): מעיל שחוסם רוח, וצעיף או כובע שמגנים על הראש והפנים."); if (em.indexOf("🧣") < 0) em.push("🧣"); }
    if (mx >= 26) { tips.push("חם בצהריים (עד " + Math.round(mx) + "°): בגדים קלים, כובע ומים בתיק."); em.push("🧢"); }
    if (uv >= 6) { tips.push("קרניים חזקות בצהריים: משקפי שמש וקרם הגנה."); em.push("🕶️"); }
    if (!tips.length) { tips.push("מזג אוויר נוח (כ-" + Math.round((mn + mx) / 2) + "°), בלי הכנה מיוחדת."); em.push("👕"); }
    return { tips: tips, em: em.slice(0, 4) };
  }
  function wxLive(root, t, ph, wx, chip, panel) {
    var box = panel.querySelector("[data-wxlive]"), fb = panel.querySelector("[data-wxfb]");
    var city = 0, focus = null, D = null, upd = 0, stale = false;
    var days = []; (function () { var a = String(t.from || ""), b = String(t.to || ""); if (!/^\d{4}-\d\d-\d\d$/.test(a) || !/^\d{4}-\d\d-\d\d$/.test(b)) return; for (var d = new Date(a + "T12:00:00Z"), e = new Date(b + "T12:00:00Z"), n = 0; d <= e && n < 40; d = new Date(d.getTime() + 864e5), n++) days.push(d.toISOString().slice(0, 10)); })();
    var DOW = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
    function defFocus() {
      if (!days.length) return null;
      if (ph.k === "pre") return days[0];
      if (ph.k === "trip") { var hh = +String(nowHM(t.tz)).slice(0, 2), i = days.indexOf(ph.today); if (i < 0) return days[0]; return hh >= 21 && days[i + 1] ? days[i + 1] : days[i]; }
      return null;
    }
    function key(w) { return "wx3_" + String(w.city || "").replace(/\W/g, "_") + "_" + (w.lat || ""); }
    function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
    function geo(w) {
      if (isFinite(w.lat) && isFinite(w.lon)) return Promise.resolve({ la: +w.lat, lo: +w.lon });
      var c = ls("wxg_" + w.city); if (c) return Promise.resolve(c);
      return fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=he&name=" + encodeURIComponent(w.city)).then(function (r) { return r.json(); }).then(function (j) {
        var q = j && j.results && j.results[0]; if (!q) throw new Error("geo"); var o = { la: q.latitude, lo: q.longitude }; ls("wxg_" + w.city, o); return o; });
    }
    function load(w) {
      var k = key(w), c = ls(k);
      if (c && Date.now() - c.at < 20 * 60000) return Promise.resolve({ at: c.at, d: c.d, stale: false });
      return geo(w).then(function (g) {
        return fetch("https://api.open-meteo.com/v1/forecast?latitude=" + g.la + "&longitude=" + g.lo + "&timezone=auto&forecast_days=16&wind_speed_unit=kmh&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_gusts_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,apparent_temperature_min,apparent_temperature_max,wind_gusts_10m_max,uv_index_max")
          .then(function (r) { if (!r.ok) throw new Error("wx"); return r.json(); }).then(function (j) { var o = { at: Date.now(), d: j }; ls(k, o); return { at: o.at, d: j, stale: false }; });
      }).catch(function () { if (c) return { at: c.at, d: c.d, stale: true }; throw new Error("none"); });
    }
    function hoursOf(day) {
      var h = D.hourly, out = []; if (!h) return out;
      for (var i = 0; i < h.time.length; i++) if (h.time[i].slice(0, 10) === day) { var hr = +h.time[i].slice(11, 13); out.push({ h: hr, tm: h.temperature_2m[i], f: h.apparent_temperature[i], p: h.precipitation_probability[i] || 0, g: h.wind_gusts_10m[i] || 0, u: h.uv_index[i] || 0, c: h.weather_code[i] }); }
      return out;
    }
    function dayIdx(day) { return D && D.daily ? D.daily.time.indexOf(day) : -1; }
    function dayEm(day, n) { var H = hoursOf(day).filter(function (x) { return x.h >= 7 && x.h <= 22; }); return H.length ? wxAdvice(H).em.slice(0, n || 4).join("") : ""; }
    function render() {
      var w = wx[city], h = "";
      if (wx.length > 1) h += '<div class="wxcs">' + wx.map(function (x, i) { return '<button type="button" class="wxcb' + (i === city ? " on" : "") + '" data-wxc="' + i + '">' + esc(x.city) + "</button>"; }).join("") + "</div>";
      var fd = focus && dayIdx(focus) >= 0 ? focus : null;
      if (fd) {
        var HH = hoursOf(fd), isToday = fd === ph.today, nowH = +String(nowHM(t.tz)).slice(0, 2);
        var strip = HH.filter(function (x) { return x.h >= 6 && x.h <= 23 && (!isToday || x.h >= nowH); });
        var day = HH.filter(function (x) { return x.h >= 7 && x.h <= 22; }), ad = day.length ? wxAdvice(day) : null;
        var di = days.indexOf(fd), lbl = (ph.k === "pre" && di === 0 ? "מחר" : isToday ? "היום" : "יום " + (di + 1)) + " · " + dShort(fd);
        h += '<div class="wxh"><b>' + esc(lbl) + "</b><span>" + esc(w.city) + "</span></div>";
        if (strip.length) h += '<div class="wxst" dir="ltr">' + strip.map(function (x) { return '<div class="wxhr"><i>' + (x.h < 10 ? "0" : "") + x.h + '</i><span>' + wxIcon(x.c) + "</span><b>" + Math.round(x.tm) + "°</b><em>" + (x.p >= 20 ? x.p + "%" : " ") + "</em></div>"; }).join("") + "</div>";
        if (ad) h += '<div class="wxtp">' + ad.tips.map(function (x) { return "<p>" + esc(x).replace(/\d+(?::00)?(?:\u2013\d+:00)?\u00B0?%?/g, "<bdi dir=\"ltr\">$&</bdi>") + "</p>"; }).join("") + '<div class="wxem">' + ad.em.join(" ") + "</div></div>";
      } else h += '<div class="wxtp"><p>תחזית שעתית תופיע כאן כשהטיול יתקרב (עד 16 ימים קדימה).</p></div>';
      if (days.length) h += '<div class="wxh"><b>כל ימי הטיול</b></div><div class="wxdl">' + days.map(function (d, i) {
        var k = dayIdx(d), dt = new Date(d + "T12:00:00Z"), nm = DOW[dt.getUTCDay()] + " " + dShort(d), on = d === fd ? " on" : "";
        if (k >= 0) { var dd = D.daily; return '<button type="button" class="wxd' + on + '" data-wxd="' + d + '"><span class="n">' + esc(nm) + '</span><span class="i">' + wxIcon(dd.weather_code[k]) + '</span><span class="t" dir="ltr">' + Math.round(dd.temperature_2m_min[k]) + "° / " + Math.round(dd.temperature_2m_max[k]) + '°</span><span class="r">' + (dd.precipitation_probability_max[k] >= 20 ? "💧" + dd.precipitation_probability_max[k] + "%" : "") + '</span><span class="c">' + dayEm(d) + "</span></button>"; }
        return '<div class="wxd avg"><span class="n">' + esc(nm) + '</span><span class="i">' + esc(w.e || "⛅") + '</span><span class="t" dir="ltr">' + esc(w.lo) + "° / " + esc(w.hi) + '°</span><span class="r">ממוצע</span><span class="c"></span></div>'; }).join("") + "</div>";
      var hm = new Date(upd).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }), ago = Math.max(0, Math.round((Date.now() - upd) / 60000));
      h += '<div class="tp-wxs">' + (stale ? "אין חיבור כרגע, מוצג העדכון מ-" : "עודכן ") + esc(hm) + (ago > 1 ? " (לפני " + (ago >= 120 ? Math.round(ago / 60) + " שעות" : ago + " דק׳") + ")" : "") + " · מקור: Open-Meteo (מודלים ECMWF/ICON)" + (days.some(function (d) { return dayIdx(d) < 0; }) ? " · ימים רחוקים: ממוצע לתאריכים" : "") + "</div>";
      box.innerHTML = h; if (fb) fb.hidden = true;
      var cr = chip.querySelector(".wxc"), ce = chip.querySelector(".wxe"), cx = chip.querySelector(".wxr"), k0 = dayIdx(fd || "");
      if (cr && fd) cr.textContent = dayEm(fd, 2);
      if (k0 >= 0) { ce.textContent = wxIcon(D.daily.weather_code[k0]); cx.textContent = Math.round(D.daily.temperature_2m_min[k0]) + "°–" + Math.round(D.daily.temperature_2m_max[k0]) + "°"; }
      box.querySelectorAll("[data-wxc]").forEach(function (b) { b.onclick = function () { city = +b.getAttribute("data-wxc"); go(); }; });
      box.querySelectorAll("[data-wxd]").forEach(function (b) { b.onclick = function () { focus = b.getAttribute("data-wxd"); render(); }; });
    }
    function go() { load(wx[city]).then(function (r) { D = r.d; upd = r.at; stale = r.stale; if (!focus) focus = defFocus(); if (focus && dayIdx(focus) < 0 && days[0] && dayIdx(days[0]) >= 0 && ph.k !== "pre") focus = days[0]; render(); }).catch(function () { if (fb) fb.hidden = false; box.innerHTML = ""; }); }
    focus = defFocus(); go();
  }

  function phase(t) {
    var td = todayIn(t.tz), a = ymd(t.from), b = ymd(t.to), n = ymd(td);
    if (n < a) return { k: "pre", n: Math.round((a - n) / DAY), today: td };
    if (n > b) return { k: "post", n: Math.round((n - b) / DAY), today: td };
    return { k: "trip", n: Math.round((n - a) / DAY) + 1, of: Math.round((b - a) / DAY) + 1, today: td };
  }

  // ms offset of a time zone at a moment, and the epoch of a local date+time there (for the live countdown)
  function tzOff(ms, tz) {
    try {
      var o = {}; new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
        .formatToParts(new Date(ms)).forEach(function (x) { o[x.type] = +x.value; });
      return Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute, o.second) - Math.floor(ms / 1000) * 1000;
    } catch (e) { return 7200000; }
  }
  function zEpoch(ds, hm, tz) {
    var p = String(ds || "").split("-").map(Number), q = String(hm || "00:00").split(":").map(Number);
    if (p.length !== 3) return NaN;
    var g = Date.UTC(p[0], p[1] - 1, p[2], q[0] || 0, q[1] || 0), e = g - tzOff(g, tz);
    return g - tzOff(e, tz);
  }
  // Hebrew city for an airport (the collapsed row shows cities, not codes; Oren 21.11.2026). Data wins: from/to.city
  var CITY = { TLV: "תל אביב", MXP: "מילאנו", LIN: "מילאנו", BGY: "מילאנו", FCO: "רומא", CIA: "רומא", FLR: "פירנצה", PSA: "פיזה", VCE: "ונציה", NAP: "נאפולי", LHR: "לונדון", LGW: "לונדון", STN: "לונדון", LTN: "לונדון", CDG: "פריז", ORY: "פריז", AMS: "אמסטרדם", BCN: "ברצלונה", MAD: "מדריד", ATH: "אתונה", BER: "ברלין", MUC: "מינכן", VIE: "וינה", PRG: "פראג", BUD: "בודפשט", KEF: "רייקיאוויק", JFK: "ניו יורק", EWR: "ניו יורק", LCA: "לרנקה", PFO: "פאפוס" };
  function cityOf(a) { a = a || {}; return a.city || CITY[a.c] || a.n || a.c || ""; }
  // Dan Lounge at Ben Gurion is a fixed part of every departure from TLV (Oren 21.11.2026); t.lounge = false hides it, a string/object overrides
  // El Al's King David Lounge (Oren 21.11.2026): a fixed part of every El Al departure from Ben Gurion.
  // Other airlines get no lounge unless t.lounge says otherwise (string = name, object = {h, s, logo, q}, false = hide).
  function loungeOf(t, A, f) {
    if (t.lounge === false || (A.c && A.c !== "TLV")) return null;
    var L = t.lounge && typeof t.lounge === "object" ? t.lounge : {}, own = !!t.lounge, ly = /el ?al|אל על/i.test((f && f.air) || "") || /^LY/i.test((f && f.no) || "");
    if (!own && !ly) return null;
    return { h: L.h || (typeof t.lounge === "string" ? t.lounge : "טרקלין המלך דוד של אל על"), s: L.s || ("יש לנו כניסה. בנתב״ג" + (A.t && A.t !== "?" ? ", טרמינל " + A.t : "") + ", אחרי הבידוק והדרכונים. כדאי להגיע מוקדם וליהנות"), logo: L.logo || "", q: L.q || "El Al King David Lounge Ben Gurion Airport" + (A.t && A.t !== "?" ? " Terminal " + A.t : "") };
  }


  var LAND = {
    italy: "M40 22 C70 6 140 6 162 20 C152 34 132 40 126 54 C146 84 176 108 200 128 C216 139 226 150 216 165 C206 160 200 151 190 151 C181 165 171 171 165 166 C170 151 160 136 140 126 C115 111 95 86 80 61 C70 46 52 40 40 22 Z",
    sicily: "M150 182 C165 176 186 176 196 180 C190 190 170 194 152 190 Z",
    sardinia: "M40 92 C50 88 56 98 54 116 C52 132 44 136 38 126 C34 112 34 98 40 92 Z",
    israel: "M330 112 C334 110 338 112 338 118 L336 140 C334 150 330 156 328 150 L326 128 C326 120 327 114 330 112 Z"
  };
  var PLANE = '<path d="M-7 -1 L2 -1 L-2 -7 L0.6 -7 L6 -1 L9 -1 Q11 0 9 1 L6 1 L0.6 7 L-2 7 L2 1 L-7 1 L-9 4 L-10 4 L-9 0 L-10 -4 L-9 -4 Z" fill="currentColor"/>';

  function mapSvg(m) {
    if (!m || !Array.isArray(m.pts)) return "";
    var P = {}; m.pts.forEach(function (p) { P[p.id] = p; });
    var land = (m.land || []).map(function (k) { return LAND[k] ? '<path d="' + LAND[k] + '" fill="var(--soft)" stroke="var(--line)" stroke-width="1.2"/>' : ""; }).join("");
    var legs = (m.legs || []).map(function (l, i) {
      var a = P[l.a], b = P[l.b]; if (!a || !b) return "";
      var cx = (a.x + b.x) / 2 + (l.dx || 0), cy = (a.y + b.y) / 2 + (l.dy || 0);
      var d = "M" + a.x + " " + a.y + " Q" + cx + " " + cy + " " + b.x + " " + b.y;
      var fly = l.mode === "fly";
      var s = '<path d="' + d + '" fill="none" stroke="' + (fly ? "var(--c1)" : "var(--c2)") + '" stroke-width="' + (fly ? 2 : 3) + '" stroke-linecap="round"' + (fly ? ' stroke-dasharray="5 6"' : "") + "/>";
      if (fly && l.plane) {
        var tx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x, ty = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
        var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        s += '<g transform="translate(' + tx.toFixed(1) + " " + ty.toFixed(1) + ") rotate(" + ang.toFixed(0) + ')" style="color:var(--c1)">' + PLANE + "</g>";
      }
      return s;
    }).join("");
    var pts = m.pts.map(function (p) {
      var main = !!p.main, r = main ? 7 : 5;
      var lx = p.x + (p.lx != null ? p.lx : 10), ly = p.y + (p.ly != null ? p.ly : 4);
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 4) + '" fill="var(--gold)" opacity=".35"/>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + (main ? "var(--c1)" : "var(--c2)") + '" stroke="#fff" stroke-width="2"/>' +
        '<text x="' + lx + '" y="' + ly + '" font-family="Rubik,Assistant,sans-serif" font-weight="800" font-size="' + (main ? 15 : 13) + '" fill="var(--ink)" text-anchor="' + (p.anchor || "start") + '">' + esc(p.n) + "</text>" +
        (p.sub ? '<text x="' + lx + '" y="' + (ly + 15) + '" font-family="Assistant,sans-serif" font-weight="700" font-size="11.5" fill="var(--muted)" text-anchor="' + (p.anchor || "start") + '">' + esc(p.sub) + "</text>" : "");
    }).join("");
    return '<svg viewBox="0 0 360 200" direction="ltr" role="img" aria-label="מפת המסלול"><rect width="360" height="200" fill="rgba(80,150,200,.10)"/>' + land + legs + pts + "</svg>";
  }

  // אייקונים נקיים בקו אחד (Lucide, ISC) במקום אימוג׳ים, בצבע הטקסט (אורן 19.11.2026).
  var ICP = {
    local: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.8 5.4a2 2 0 0 1-1.28 1.28l-5.4 1.8 1.8-5.4a2 2 0 0 1 1.28-1.28z"/>',
    sos: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    copy: '<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    sight: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2l8 5H4z"/>',
    view: '<path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
    food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
    sweet: '<path d="m7 11 4.08 10.35a1 1 0 0 0 1.84 0L17 11"/><path d="M17 7A5 5 0 0 0 7 7"/><path d="M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4"/>',
    bar: '<path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
    shop: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    hotel: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/>',
    map: '<path d="M14.1 4.4 9.9 2.3a2 2 0 0 0-1.8 0L3.6 4.6A1 1 0 0 0 3 5.5v14.3a1 1 0 0 0 1.4.9l3.7-1.9a2 2 0 0 1 1.8 0l4.2 2.1a2 2 0 0 0 1.8 0l4.5-2.3a1 1 0 0 0 .6-.9V3.4a1 1 0 0 0-1.4-.9l-3.7 1.9a2 2 0 0 1-1.8 0z"/><path d="M15 5.8v15"/><path d="M9 3.2v15"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    train: '<rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/>',
    wx: '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
    cam: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    school: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.7 8.97a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.17 1.17 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    bag: '<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/><path d="M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    thermo: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
    mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    planef: '<path fill="currentColor" stroke="none" d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    sofa: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z"/><path d="M4 18v2"/><path d="M20 18v2"/><path d="M12 4v9"/>',
    seat: '<path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z"/><path d="M5 18v2"/><path d="M19 18v2"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    euro: '<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    app: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    box: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="m7.5 4.27 9 5.15"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    list: '<path d="M11 6h10"/><path d="M11 12h10"/><path d="M11 18h10"/><path d="m3 6 1 1 2-2"/><path d="m3 12 1 1 2-2"/><path d="m3 18 1 1 2-2"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>'
  };
  // אימוג׳י שמגיע מהנתונים (תובנות הליסט) -> אייקון נקי
  var EMO = { "🏛️": "sight", "🏛": "sight", "🌅": "view", "🍝": "food", "🥪": "food", "🍕": "food", "☕": "coffee", "🍦": "sweet", "🍰": "sweet", "🍸": "bar", "🍷": "bar", "🛍️": "shop", "🛍": "shop", "🏨": "hotel", "🧭": "compass", "📅": "cal", "🗓️": "cal", "💡": "bulb", "🗺️": "map", "📍": "pin", "✈️": "plane", "🚆": "train", "📸": "cam", "⭐": "star",
    "🎤": "mic", "🎙️": "mic", "💸": "cash", "💰": "cash", "💵": "cash", "🏫": "school", "🎓": "school", "🧳": "bag", "🎯": "target",
    "🌡️": "thermo", "🌡": "thermo", "🏔️": "mountain", "⛰️": "mountain", "🌑": "moon", "🌙": "moon", "🎫": "ticket", "🎟️": "ticket", "🏟️": "ticket", "ℹ️": "info", "📌": "pin", "🎒": "bag", "📦": "box", "🚚": "truck", "🎁": "gift", "📋": "list" };
  // an emoji from the data: a known one becomes a clean icon, anything else (e.g. a country flag) stays as it is (Oren 21.11.2026)
  function em(e, cls) { e = e == null ? "" : String(e); return ICP[e] || EMO[e] ? ic(e, cls) : esc(e); }
  function ic(k, cls) { var d = ICP[k] || ICP[EMO[k]] || ICP.bulb; return '<svg class="tp-ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; }
  // section that opens and closes; closed by default (Oren 19.11.2026: a lot of knowledge, less scrolling)
  var GMART = '<svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gmg" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6eee2"/></radialGradient></defs><rect width="360" height="120" fill="url(#gmg)"/><path d="M0 92C70 80 110 104 180 90S290 70 360 84V120H0Z" fill="#d6e8f6" opacity=".75"/><g fill="none" stroke="#fff" stroke-linecap="round"><path d="M-10 30C60 40 110 20 180 46S300 56 370 34" stroke-width="7"/><path d="M60 -6C80 40 120 80 150 128" stroke-width="5"/><path d="M300 -6C280 40 240 80 210 128" stroke-width="5"/><path d="M-10 72C90 60 150 76 180 64" stroke-width="4"/><path d="M190 64C240 58 300 72 370 62" stroke-width="4"/></g><g fill="none" stroke="#e9d9a6" stroke-width="1.6" stroke-linecap="round" opacity=".9"><path d="M-10 30C60 40 110 20 180 46S300 56 370 34"/></g><path d="M-6 100C60 96 110 70 168 58" fill="none" stroke="#4285f4" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round" opacity=".55"/><path d="M366 12C300 24 250 40 194 56" fill="none" stroke="#ea4335" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round" opacity=".5"/><ellipse cx="180" cy="104" rx="22" ry="5" fill="#2f4a2a" opacity=".22"/><ellipse cx="180" cy="104" rx="11" ry="2.4" fill="#2f4a2a" opacity=".25"/><svg x="150" y="14" width="60" height="88" viewBox="0 0 92 132"><path d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z" fill="#1a73e8"/><path d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z" fill="#ea4335"/><path d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3" fill="#4285f4"/><path d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3" fill="#fbbc04"/><path d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2" fill="#34a853"/></svg></svg>';
  function sx(k, title, small, body, open, sub) {
    return '<section class="tp-sec"><details class="tp-sx" data-k="' + esc(k) + '"' + (open ? " open" : "") + '><summary class="tp-sh">' + ic(k, "e") + '<span class="tp-sht"><h2>' + title + "</h2>" + (sub || "") + "</span>" + (small ? "<small>" + small + "</small>" : "") + chev() + '</summary><div class="tp-sxb">' + body + "</div></details></section>";
  }
  function chev() { return '<span class="tp-chev" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'; }

  // ---- 🧭 "להסתדר כמו המקומיים" (Oren 11.12.2026, EVERY trip abroad; prominent, right after the places list) ----
  // One tidy place per country: how far to trust Google Maps (traffic light), how locals move, which apps they really use (public transport, taxi,
  // parking, food delivery, weather, navigation, scooters/bikes) with pros/cons + store/region notes, money, local must-know rules and a prep checklist.
  // Country from t.flag (same as SOS). New country = add an entry to LOCAL (research with sources; unverified facts get v:0 = "לאמת"). t.local {..} on the trip overrides fields.
  // lvl: g = green (rely on it), o = orange (rely with care), r = red (do not rely).
  var LOCAL = {
    IT: { cn: "איטליה", at: "11.12.2026",
      gm: { lvl: "o", sum: "אפשר להסתמך על המפה, לא על התחבורה הציבורית ושעות הפתיחה", rows: [
        ["g", "ניווט ברגל וברכב", "מדויק. בערים העתיקות ברגל זה כמעט תמיד הכי מהיר."],
        ["o", "רכבות בין ערים (Trenitalia, Italo)", "הלוחות בדרך כלל נכונים, אבל רציף, איחורים ושביתות רק מהאפליקציה של החברה או מהלוח בתחנה."],
        ["o", "אוטובוסים בעיר (ברומא)", "זמני ההגעה בזמן אמת לא תמיד נכונים: אוטובוסים מאחרים, נעלמים ומגיעים ביחד. מטרו וחשמלית אמינים יותר."],
        ["o", "שעות פתיחה", "אצל עסקים קטנים, בחגים, בימי ראשון ואחרי הצהריים גוגל יכול להראות פתוח כשסגור. לבדוק באתר או בטלפון, ובמסעדות להזמין מראש.", 0],
        ["r", "אזורי ZTL (כניסה מוגבלת לרכב)", "גוגל לא מזהיר בצורה אמינה. מי שנוסע ונכנס מקבל קנס אחרי שבועות. בטיול בלי רכב זה לא משנה."]] },
      move: "ברומא ובפירנצה מרכז העיר קומפקטי: רוב המקומיים והתיירים הולכים ברגל. לטווח ארוך יותר מטרו וחשמלית ברומא, חשמלית ואוטובוס בפירנצה. מונית לשדה ולערב מאוחר (מפיומיצ'ינו לרומא: מונית בתעריף קבוע, כ-55 €, או לאונרדו אקספרס, 32 דק׳). בין הערים רכבת מהירה. קורקינטים ואופניים להשכרה קיימים אבל לא הדרך המרכזית, ורחובות האבן לא נוחים להם.",
      cats: [
        { h: "תחבורה ציבורית", i: "train", apps: [
          { n: "Moovit", u: "https://moovit.com/", pick: 1, pro: "בעברית. מאז ספטמבר 2025 אפשר לקנות ולאמת כרטיס ATAC (רומא) בתוך האפליקציה, ויש בה זמן אמת.", con: "הכרטיסים בתוכה הם רק של ATAC ברומא, לא של פירנצה." },
          { n: "Citymapper", u: "https://citymapper.com/rome", pro: "מתכנן מסלול ברור לרומא, לפי נוסעים כאן הוא עובד טוב.", con: "מתכנן בלבד, בלי כרטיסים." },
          { n: "Probus Rome (ATAC)", u: "https://apps.apple.com/us/app/id640500090", pro: "מיקום אוטובוסים על המפה. נמצא בחנות האמריקאית וגם בישראלית.", con: "רק רומא." },
          { n: "תשלום בכרטיס אשראי (Tap&Go / Tip Tap)", pick: 1, pro: "ברומא מצמידים כרטיס או טלפון בכניסה לאוטובוס, חשמלית ומטרו, חלון של 100 דקות. בפירנצה Tip Tap באוטובוסי Autolinee Toscane, 90 דקות. בלי אפליקציה.", con: "לכל נוסע כרטיס משלו, ואותו כרטיס לכל ההצמדות בנסיעה. הצמדה בחשמלית בפירנצה לא נבדקה.", v: 0, u: "https://www.at-bus.it/en/tiptap" },
          { n: "Trenitalia ו-Italo", u: "https://www.trenitalia.com/", pro: "הכרטיסים בין הערים כבר שלנו. מכאן מקבלים רציף, עיכובים וביטולים.", con: "ביום שביתה עדיף להסתמך עליהן ולא על גוגל." }] },
        { h: "מוניות", i: "car", apps: [
          { n: "IT Taxi", u: "https://apps.apple.com/us/app/it-taxi/id527559443", pick: 1, pro: "האפליקציה הכי מוכרת למוניות רשמיות, 95 ערים. משלמים באפליקציה או לנהג.", con: "בחנות הישראלית לא נבדק, לבדוק לפני הטיסה." },
          { n: "FreeNow", u: "https://free-now.com/", pro: "פועלת ברומא, תשלום מראש באפליקציה, מחיר סביר לפי נוסעים.", con: "יש תוספת עומס (surge)." },
          { n: "Uber", u: "https://www.uber.com/", pro: "קיימת ברומא ועובדת עם מוניות צהובות.", con: "הרבה פחות נפוצה מאפליקציות המוניות, פחות נהגים וזמני המתנה ארוכים." }],
          note: "במונית ברחוב לבדוק שהמונה על Tariffa 1 (תעריף 2 או 3 רק מחוץ לחומות או לשדה). מוקד המוניות העירוני ברומא: 060609." },
        { h: "חניה ו-ZTL", i: "pin", intro: "רלוונטי רק אם שוכרים רכב. בטיול הזה לא.", apps: [
          { n: "EasyPark", u: "https://easypark.com/en-it", pick: 1, pro: "נפוצה ביותר, 700+ ערים. מתחילים ומאריכים חניה מהטלפון.", con: "צריך להכניס מספר רכב." },
          { n: "MyCicero", u: "https://www.mycicero.it/", pro: "אפליקציה מקומית שנפוצה בערים רבות.", con: "בעיקר באיטלקית.", v: 0 }],
          note: "קו כחול = חניה בתשלום, לבן = חינם (נדיר במרכז), צהוב = שמור לתושבים." },
        { h: "משלוחי אוכל", i: "food", apps: [
          { n: "Glovo", u: "https://glovoapp.com/it/en/", pick: 1, pro: "ב-50+ ערים, גם מכולת ותרופות, קודי הנחה למצטרפים חדשים.", con: "" },
          { n: "Just Eat", u: "https://www.justeat.it/", pro: "מבחר גדול של פיצה, סושי, המבורגר. משלמים גם במזומן.", con: "" },
          { n: "Deliveroo", u: "https://deliveroo.it/", pro: "קצת יותר פרימיום, מעקב בזמן אמת.", con: "" }],
          note: "Uber Eats פרשה מאיטליה ב-15.7.2023, אין טעם להוריד." },
        { h: "מזג אוויר", i: "sun", apps: [
          { n: "iLMeteo.it", u: "https://apps.apple.com/us/app/-/id338851554", pro: "הנפוצה אצל האיטלקים, פרוגנוזה מפורטת. בחנות האמריקאית, באיטלקית.", con: "מלאה פרסומות." },
          { n: "3B Meteo", u: "https://apps.apple.com/app/3b-meteo-weather-forecasts/id346004125", pro: "גם נפוצה, באיטלקית.", con: "", v: 0 },
          { n: "Apple Weather", pro: "מספיק לטיול. כאן אין אפליקציה אחת שכל המדינה עובדת מולה, אז אפשר להישאר איתה.", con: "פחות פירוט מקומי על גשם והתראות." }] },
        { h: "ניווט ופקקים", i: "car", apps: [
          { n: "Google Maps", pick: 1, pro: "ברגל ובנהיגה אמין. נשמור את רשימת המקומות שלנו בו.", con: "ראו את הרמזור למעלה על תחבורה ושעות." },
          { n: "Waze", u: "https://www.waze.com/", pro: "מדווח פקקים ומצלמות, כדאי לנהיגה.", con: "לא מצאתי נתון על מספר המשתמשים באיטליה, לכן לא ידוע כמה הדיווחים עשירים.", v: 0 }] },
        { h: "קורקינטים ואופניים", i: "bike", apps: [
          { n: "Lime, Dott", pro: "קיימות בערים הגדולות להשכרה קצרה.", con: "מגבלות עירוניות משתנות ורחובות האבן לא נוחים. לא נבדקה זמינות בפירנצה ובחנות הישראלית.", v: 0 }] }],
      money: [["מטבע", "יורו (€), כמו שאר גוש האירו."], ["כרטיס מול מזומן", "כרטיסים מתקבלים כמעט בכל מקום (חוק מ-2022), אבל מכשירי סליקה לפעמים נופלים, ו-Amex נדחה יותר. כדאי כמה עשרות יורו מזומן לבר קטן, שוק ומונית."], ["קופרטו וטיפ", "קופרטו (כ-2 € לאדם) הוא תשלום קבוע על השולחן, לא טיפ. טיפ לא נהוג חובה, ומוסיפים רק על שירות טוב במיוחד."], ["שעות אוכל", "צהריים סביב 13:00, ארוחת ערב רק מ-20:00 בערך. מסעדה טובה בערב כדאי להזמין."]],
      rules: [["🎫", "מאמתים כרטיס נייר מיד במכונה הצהובה או הכתומה, גם בלי מבקר. קנס 54.90 € במקום (כרטיס דיגיטלי או כרטיס אשראי שהוצמד לא צריכים אימות נוסף)."], ["⛲", "טרווי: מ-2026 כניסה קרובה למזרקה בתשלום של 2 € בשעות היום (9:00-21:00), לקנות מראש באינטרנט. התצפית מלמעלה חופשית. אסור להיכנס למים."], ["🪜", "אסור לשבת על המדרגות הספרדיות. קנס עד כ-250 €."], ["🥪", "בפירנצה אסור לאכול ברחוב בכמה מקומות במרכז (Via de' Neri, Piazzale degli Uffizi, Piazza del Grano, Via della Ninna) בין 12:00 ל-15:00 ובין 18:00 ל-22:00."], ["🍷", "ברומא אסור לשתות מזכוכית ברחוב ובתחבורה אחרי 22:00."], ["⛪", "בכנסיות כתפיים וברכיים מכוסות, גם בחורף.", 0], ["🚰", "ברזי ה-Nasoni ברומא שותים מהם, בלי שהפה ייגע בברז."], ["👜", "גנבים ביד קלה: בטרמיני, במטרו ובאוטובוסים עמוסים. תיק סגור מקדימה.", 0]],
      before: ["להוריד: Moovit, Trenitalia, Italo, IT Taxi, FreeNow, Glovo ו-iLMeteo.", "לבדוק בחנות של כל אחד (אורן אמריקאית, ליאור ישראלית) שהאפליקציות מופיעות. אם אפליקציה חסרה אצל אחד, השני מזמין.", "להירשם מראש עם הטלפון הישראלי (+972) ולוודא שקוד האימות מגיע. לא מצאתי שדורשים מספר איטלקי, אבל לא אימתתי בכל אפליקציה.", "להוסיף כרטיס אשראי ל-Apple Pay ולוודא שמצמידים בלי PIN. כרטיס נפרד לכל נוסע לתשלום בתחבורה.", "להוריד מפות אופליין של רומא ופירנצה ב-Google Maps ולהכניס את כרטיסי הרכבת ל-Wallet.", "להכניס לטלפון eSIM או חבילת גלישה לפני הטיסה."],
      during: ["לפני כל רכבת לבדוק את אפליקציית Trenitalia או Italo ואת לוח השביתות הרשמי.", "להתקשר או לבדוק באתר לפני שנוסעים למקום קטן, ולהזמין מסעדה לערב.", "לאמת כרטיס נייר מיד, ולשמור אותו עד סוף הנסיעה.", "במונית: מונה על Tariffa 1, ולהעדיף הזמנה באפליקציה."],
      src: [["Italyplanner: אוטובוסי רומא", "https://italyplanner.com/rome-bus-guide.html"], ["Moovit ו-ATAC", "https://moovit.com/press-releases/moovit-atac-ticketing-partnership-rome/"], ["Autolinee Toscane: תשלום מגע", "https://www.at-bus.it/en/faq/contactless"], ["Lonely Planet: כללים לתיירים", "https://www.lonelyplanet.com/articles/italy-tourist-rules"], ["NPR: אגרת טרווי", "https://www.npr.org/2026/02/03/g-s1-108471/trevi-fountain-fee-takes-effect"], ["Boundless Roads: אפליקציות מוניות", "https://www.boundlessroads.com/taxi-apps-in-italy/"]] }
  };
  var LT = { g: ["ירוק", "אפשר להסתמך"], o: ["כתום", "להסתמך בזהירות"], r: ["אדום", "לא להסתמך"] };
  function ltDot(l) { return '<span class="tp-lt ' + l + '" aria-hidden="true"></span>'; }
  function localApp(a) {
    var lk = a.u && url(a.u) ? '<a class="tp-pill" href="' + esc(url(a.u)) + '" target="_blank" rel="noopener">פתיחה</a>' : "";
    return '<div class="tp-app"><div class="h">' + esc(a.n) + (a.pick ? '<span class="pk">מומלצת</span>' : "") + (a.v === 0 ? '<span class="vv">לאמת</span>' : "") + "</div>" +
      (a.pro ? '<div class="a pro"><b>＋</b> ' + esc(a.pro) + "</div>" : "") + (a.con ? '<div class="a con"><b>－</b> ' + esc(a.con) + "</div>" : "") + (lk ? '<div class="lk">' + lk + "</div>" : "") + "</div>";
  }
  function localSection(t, own) {
    var c = "", fl = String(t.flag || "").match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if (t.sos && t.sos.c) c = t.sos.c; else if (fl) c = String.fromCodePoint.apply(null, Array.from(fl[0]).map(function (ch) { return ch.codePointAt(0) - 0x1F1E6 + 65; }));
    var D = LOCAL[c] || null, ov = t.local && typeof t.local === "object" ? t.local : null;
    if (!D && !ov) return own ? sx("local", "להסתדר כמו המקומיים", "", '<div class="tp-sosnote">עוד לא נאסף מידע למדינה הזו. לפני הטיול צריך לחקור ולהוסיף ל-LOCAL ב-trip-view.js: רמזור ל-Google Maps, אפליקציות מקומיות, מזומן מול כרטיס וכללים מקומיים.</div>', false) : "";
    D = Object.assign({}, D || {}, ov || {});
    var gm = D.gm || null, lv = gm ? gm.lvl : "";
    var sub = gm ? '<span class="tp-ltl">' + ltDot(lv) + "Google Maps: " + LT[lv][0] + "</span>" : "";
    var B = "";
    if (gm) {
      B += '<div class="tp-ltc ' + lv + '"><div class="th">' + ltDot(lv) + "<b>Google Maps: " + LT[lv][0] + "</b><span>" + esc(LT[lv][1]) + "</span></div><p>" + esc(gm.sum || "") + "</p>" +
        (gm.rows || []).map(function (r) { return '<div class="r">' + ltDot(r[0]) + "<div><b>" + esc(r[1]) + (r[3] === 0 ? '<span class="vv">לאמת</span>' : "") + "</b><span>" + esc(r[2]) + "</span></div></div>"; }).join("") + "</div>";
    }
    if (D.move) B += '<div class="tp-sosi"><div class="h">איך זזים בעיר</div><div class="a">' + esc(D.move) + "</div></div>";
    (D.cats || []).forEach(function (g) {
      B += sosGroup(g.h, (g.intro ? '<div class="tp-sosnote">' + esc(g.intro) + "</div>" : "") + (g.apps || []).map(localApp).join("") + (g.note ? '<div class="tp-sosnote">' + esc(g.note) + "</div>" : ""), false);
    });
    if (D.money) B += sosGroup("כסף: מטבע, כרטיס ומזומן", D.money.map(function (m) { return '<div class="tp-sosi"><div class="h">' + esc(m[0]) + '</div><div class="a">' + esc(m[1]) + "</div></div>"; }).join(""), false);
    if (D.rules) B += sosGroup("מה כל המקומיים יודעים", D.rules.map(function (m) { return '<div class="tp-sosi"><div class="a">' + esc(m[0]) + " " + esc(m[1]) + (m[2] === 0 ? '<span class="vv">לאמת</span>' : "") + "</div></div>"; }).join(""), false);
    var ck = function (arr) { return arr.map(function (x) { return '<li>' + esc(x) + "</li>"; }).join(""); };
    if (D.before || D.during) B += sosGroup("הכנות: לפני הטיסה ובמהלך הטיול", (D.before ? '<div class="tp-sosi"><div class="h">לפני הטיסה</div><ul class="tp-ck">' + ck(D.before) + "</ul></div>" : "") + (D.during ? '<div class="tp-sosi"><div class="h">במהלך הטיול</div><ul class="tp-ck">' + ck(D.during) + "</ul></div>" : ""), false);
    var sr = (D.src || []).filter(function (s) { return url(s[1]); });
    B += '<div class="tp-sosnote small">נאסף ' + esc(D.at || "") + " מאתרים ציבוריים" + (sr.length ? ": " + sr.map(function (s) { return '<a href="' + esc(url(s[1])) + '" target="_blank" rel="noopener">' + esc(s[0]) + "</a>"; }).join(" · ") : "") + '. פרט שמסומן "לאמת" לא נבדק מול המקום. מידע על חנות האפליקציות (אמריקאית מול ישראלית) כדאי לבדוק בטלפון לפני הטיסה.</div>';
    return sx("local", "להסתדר כמו המקומיים", esc(D.cn || ""), B, false, sub);
  }

  // ---- 🆘 essential info & emergency centre (Oren 9.12.2026, EVERY trip abroad, always the last section) ----
  // Public facts only (numbers, addresses of embassy / Chabad / synagogues). Country from t.flag (flag emoji) or t.sos.c; city from hotels[].city (Hebrew).
  // v:0 = collected from public sites, not confirmed with the place: shown with a small "לאמת" tag. Own insurance comes from t.ins (owner view only).
  var SOS = {
    IT: { cn: "איטליה", nums: [["112", "חירום כללי", "מוקד אחד לכל אירופה, מעביר למשטרה, אמבולנס וכיבוי"], ["113", "משטרה", "Polizia di Stato"], ["118", "אמבולנס", "חינם, מוקד רפואי"], ["115", "כיבוי אש", "Vigili del Fuoco"]],
      embassy: { n: "שגרירות ישראל ברומא", a: "Via Michele Mercati 14, Roma", t: [["+39 06 36198586", "מרכזייה"], ["+39 06 36198503", "חירום וסופי שבוע"]], h: "קבלת טלפונים א׳-ו׳ 08:30-10:00 ו-13:30-15:00; סגור מיום ו׳ 14:30 עד יום ב׳ 08:30", q: "Embassy of Israel Via Michele Mercati 14 Roma", u: "https://embassies.gov.il/", v: 0 },
      cities: { "רומא": [{ k: "chabad", n: "בית חב״ד, פיאצה בולוניה", a: "Viale di Villa Massimo 39, Roma", q: "Chabad Piazza Bologna Viale di Villa Massimo 39 Roma", v: 0 }, { k: "chabad", n: "בית חב״ד רומא (הרב חזן)", a: "Via O. Panciroli 7, Roma", t: [["+39 06 8632 4176"]], q: "Chabad Via Panciroli 7 Roma", v: 0 }, { k: "syn", n: "בית הכנסת הגדול של רומא (Tempio Maggiore)", a: "Lungotevere de' Cenci, Roma · ליד המלון ברובע היהודי", q: "Tempio Maggiore Roma Lungotevere de' Cenci" }],
        "פירנצה": [{ k: "chabad", n: "בית חב״ד טוסקנה (הרב וולובסקי)", a: "Borgo Pinti 8, Firenze", t: [["+39 388 999 0549"]], q: "Chabad of Tuscany Borgo Pinti 8 Firenze", v: 0 }, { k: "syn", n: "בית הכנסת הגדול של פירנצה (Tempio Maggiore)", a: "Via Luigi Carlo Farini 4, Firenze · משרד הקהילה פתוח א׳-ו׳ 09:30-12:30", q: "Tempio Maggiore Firenze Via Farini 4" }, { k: "note", n: "אין שגרירות ישראל בפירנצה", a: "השגרירות הקרובה ברומא (כשעה וחצי ברכבת מהירה)" }] } }
  };
  var SOS_MFA = { t: [["+972 2 5303155", "חדר מצב, משרד החוץ"], ["+972 2 5303287", "אגף ישראלים בחו״ל"]], u: "https://embassies.gov.il/", v: 0 };
  function sosPhone(n, l) { var d = String(n).replace(/[^\d+]/g, ""); return '<a class="tp-sosp" href="tel:' + esc(d) + '" dir="ltr">' + esc(n) + "</a>" + (l ? '<small class="sl">' + esc(l) + "</small>" : ""); }
  function sosItem(x) {
    return '<div class="tp-sosi"><div class="h">' + esc(x.n) + (x.v === 0 ? '<span class="vv">לאמת</span>' : "") + "</div>" + (x.a ? '<div class="a">' + esc(x.a) + "</div>" : "") +
      (x.h ? '<div class="a">' + esc(x.h) + "</div>" : "") + (x.t ? '<div class="ph">' + x.t.map(function (z) { return sosPhone(z[0], z[1]); }).join("") + "</div>" : "") +
      (x.q ? '<div class="lk">' + gml({ q: x.q }) + "</div>" : "") + (x.u ? '<div class="lk"><a class="tp-pill" href="' + esc(url(x.u)) + '" target="_blank" rel="noopener">אתר רשמי</a></div>' : "") + "</div>";
  }
  function sosGroup(title, body, open) { return '<details class="tp-sosd"' + (open ? " open" : "") + "><summary>" + esc(title) + chev() + '</summary><div class="tb">' + body + "</div></details>"; }
  function sosSection(t, own, base) {
    var c = "", fl = String(t.flag || "").match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if (t.sos && t.sos.c) c = t.sos.c; else if (fl) c = String.fromCodePoint.apply(null, Array.from(fl[0]).map(function (ch) { return ch.codePointAt(0) - 0x1F1E6 + 65; }));
    var D = SOS[c] || null, cn = D ? D.cn : (t.sos && t.sos.cn) || "";
    var nums = D ? D.nums : [["112", "חירום כללי", "עובד ברוב מדינות אירופה"]];
    var B = '<div class="tp-sosnote">הכול במקום אחד, למקרה שיהיה צורך. כדאי לשמור צילום מסך של הסקשן הזה, כי ייתכן שלא תהיה קליטה.</div>' +
      '<div class="tp-sosgrid">' + nums.map(function (n) { return '<a class="tp-sosn" href="tel:' + esc(n[0]) + '"><b dir="ltr">' + esc(n[0]) + "</b><span>" + esc(n[1]) + "</span>" + (n[2] ? "<small>" + esc(n[2]) + "</small>" : "") + "</a>"; }).join("") + "</div>" +
      '<div class="tp-sosnote">מטלפון ישראלי מחייגים את המספר כמו שהוא, בלי קידומת. 112 עובד גם בלי כיסוי של החברה הסלולרית, ושולחים אליו גם מקום (שיתוף מיקום בטלפון).</div>';
    // own insurance (Oren 9.12.2026): public-safe part in t.sos.ins (shown to everyone with the link), owner-only extras (policy link) in t.ins
    var I0 = t.ins && typeof t.ins === "object" ? t.ins : {}, I1 = t.sos && t.sos.ins && typeof t.sos.ins === "object" ? t.sos.ins : {}, I = {};
    Object.keys(I0).forEach(function (k) { if (own || k === "st" || k === "note") I[k] = I0[k]; }); Object.keys(I1).forEach(function (k) { I[k] = I1[k]; });
    if (I.insurer || I.note || I.t || I.wa) {
      var brand = I.logo ? logo(base, I.logo) : "";
      var btn = function (h, ic2, lbl, sub) { return h ? '<a class="tp-insb" href="' + esc(h) + '" target="_blank" rel="noopener">' + ic(ic2) + "<b>" + lbl + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</a>" : ""; };
      var ph = I.t && I.t[0] ? String(I.t[0][0]).replace(/[^\d+]/g, "") : "", wn = I.wa ? String(I.wa).replace(/\D/g, "") : "";
      var acts = btn(ph ? "tel:" + ph : "", "phone", "חיוג למוקד החירום", esc(I.hours || "")) + btn(wn ? "https://wa.me/" + wn : "", "chat", "וואטסאפ למוקד", I.wa_sub ? esc(I.wa_sub) : "");
      var more = btn(I.ad_wa ? "https://wa.me/" + String(I.ad_wa).replace(/\D/g, "") : "", "chat", "Air Doctor: רופא בחו״ל", "לא למקרי חירום");
      B += sosGroup("הביטוח שלנו" + (I.insurer ? ": " + I.insurer : ""), '<div class="tp-sosi">' + (brand ? '<div class="tp-insh">' + brand + '<span class="tp-insn">' + esc(I.insurer || "") + "</span></div>" : "") + (I.note ? '<div class="a">' + esc(I.note) + "</div>" : "") +
        (I.who ? '<div class="a"><b>למי פונים:</b> ' + esc(I.who) + "</div>" : "") + (I.how ? '<div class="a">' + esc(I.how) + "</div>" : "") +
        (acts ? '<div class="tp-insg">' + acts + "</div>" : "") + (more ? '<div class="tp-insg one">' + more + "</div>" : "") +
        (I.t ? '<div class="ph">' + I.t.map(function (z) { return sosPhone(z[0], z[1]); }).join("") + "</div>" : "") +
        (Array.isArray(I.links) && I.links.length ? '<div class="lk">' + I.links.map(function (l) { return '<a class="tp-pill" href="' + esc(url(l.u)) + '" target="_blank" rel="noopener">' + esc(l.l) + "</a>"; }).join("") + "</div>" : "") + "</div>", true);
    }
    if (D && D.embassy) B += sosGroup(D.embassy.n, sosItem(D.embassy), false);
    B += sosGroup("משרד החוץ: ישראלים בחו״ל", '<div class="tp-sosi"><div class="a">אובדן דרכון, מעצר, פציעה או כל מצוקה: אפשר לפנות לאגף ישראלים בחו״ל ולנציגות הקרובה.</div><div class="ph">' + SOS_MFA.t.map(function (z) { return sosPhone(z[0], z[1]); }).join("") + '</div><div class="lk"><a class="tp-pill" href="' + esc(SOS_MFA.u) + '" target="_blank" rel="noopener">אתרי השגרירויות והקונסוליות</a></div><span class="vv">לאמת</span></div>', false);
    var seenC = {};
    (Array.isArray(t.hotels) ? t.hotels : []).forEach(function (h) { var city = h && h.city; if (!city || seenC[city]) return; seenC[city] = 1;
      var L = D && D.cities && D.cities[city]; if (!L) return;
      B += sosGroup("בתי חב״ד ובתי כנסת: " + city, L.map(function (x) { return x.k === "note" ? '<div class="tp-sosi"><div class="h">' + esc(x.n) + '</div><div class="a">' + esc(x.a) + "</div></div>" : sosItem(x); }).join(""), false); });
    B += '<div class="tp-sosnote small">חלק מהפרטים נאספו מאתרים ציבוריים ומסומנים "לאמת": כדאי להתקשר לוודא לפני שנוסעים למקום.</div>';
    return sx("sos", "מידע חיוני וחירום", cn || "", B, false);
  }
  // כל מקום בטיול = קישור קטן ושקט לגוגל מפס עם סיכה וכיתוב "Google Maps" (אורן 19.11.2026).
  // x.g = קישור מוכן, x.q = מה לחפש בגוגל מפס. בלי אף אחד מהם = בלי קישור.
  function gq(x) { if (!x) return ""; var g = x.g ? url(x.g) : ""; return g || (x.q ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x.q) : ""); }
  // Apple Maps + Waze (Oren 9.12.2026, all trips): destination text from x.q, else from the Google link (query= / destination=)
  var APM = '<svg class="tp-am" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#34c759"/><path d="M6 17.5 17.8 6.4l-3.6 12-2.2-4.9z" fill="#fff"/></svg>';
  var WZM = '<svg class="tp-am" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="12" fill="#33ccff"/><circle cx="9" cy="11" r="1.2" fill="#123"/><circle cx="15" cy="11" r="1.2" fill="#123"/><path d="M8.5 14.5c1.9 1.6 5.1 1.6 7 0" fill="none" stroke="#123" stroke-width="1.4" stroke-linecap="round"/></svg>';
  function dest(x) { if (!x) return ""; if (x.q) return x.q; var g = x.g ? url(x.g) : ""; if (!g) return ""; try { var u = new URL(g); return u.searchParams.get("destination") || u.searchParams.get("query") || ""; } catch (e) { return ""; } }
  function carMode(x) { return !!(x && (x.mode === "car" || x.drive === true || /ברכב|נסיעה ברכב|רכב שכור|מונית|taxi|uber/i.test((x.h || "") + " " + (x.s || "")))); }
  function aplUrl(x, nav) { var q = dest(x); if (!q) return ""; return nav ? "https://maps.apple.com/?daddr=" + encodeURIComponent(q) + "&dirflg=" + (carMode(x) ? "d" : "w") : "https://maps.apple.com/?q=" + encodeURIComponent(q); }
  function wazeUrl(x) { var q = dest(x); return q ? "https://waze.com/ul?q=" + encodeURIComponent(q) + "&navigate=yes" : ""; }
  function gml(x, cls) {
    var u = gq(x), a = aplUrl(x, false); if (!u) return "";
    return '<span class="tp-mlk"><a class="tp-gl' + (cls ? " " + cls : "") + '" href="' + esc(u) + '" target="_blank" rel="noopener">' + GMAPS + '<span dir="ltr">Google Maps</span></a>' +
      (a ? '<a class="tp-gl ap' + (cls ? " " + cls : "") + '" aria-label="Apple Maps" title="Apple Maps" href="' + esc(a) + '" target="_blank" rel="noopener">' + APM + '<span dir="ltr">Apple Maps</span></a>' : "") + "</span>";
  }
  function img(base, k) { return k ? (/^(data:|https?:)/.test(k) ? k : base + k + (/\.(png|webp|svg|jpg)$/.test(k) ? "" : ".webp")) : ""; }
  // brand logo next to a name (Oren 19.11.2026): hotel, airline, chain. k = "logo-citizenm.png"
  function logo(base, k) { return k ? '<img class="tp-logo" src="' + esc(img(base, k)) + '" alt="" loading="lazy">' : ""; }
  // all brand logos of one place (Oren 21.11.2026): chain + the place's own logo. x.logo, x.logo2 or x.logos[]
  function lgs(x) { if (!x) return []; var a = Array.isArray(x.logos) ? x.logos.slice() : [x.logo, x.logo2]; return a.filter(function (k, i) { return k && a.indexOf(k) === i; }); }
  function logos(base, x) { return lgs(x).map(function (k) { return logo(base, k); }).join(""); }


  // ---- gear & preparations (Oren 21.11.2026, a fixed part of every trip ticket abroad) ----
  // t.gear  = gear bought for this trip [{id, h, s, e, art, for, st: ordered|shipped|arrived|packed, eta, qty, price, ccy}]
  //           price/ccy are the owner's only (stripped from the shared page).
  // t.pack  = packing list per person {wa, people:[{id, n, to, self, items:[{id, t, done}]}]}; self = the owner's own list,
  //           folded small at the end. Everyone adds and ticks on the shared page too (sq_trip_pack), or sends Dad a screenshot.
  // Small original drawings for gear (no product photos). Unknown art = the item's icon.
  var ART = {
    lightstick: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="21" r="15.5" fill="#EEF2F7" stroke="#9AA4B0" stroke-width="2"/><ellipse cx="26" cy="14" rx="4.5" ry="2.6" fill="#fff" opacity=".9" transform="rotate(-30 26 14)"/><rect x="27.5" y="15" width="9" height="15" rx="3" fill="#F6C1D3" stroke="#C8577D" stroke-width="1.5"/><path d="M23 35h18l-2.5 4h-13z" fill="#6E747C"/><rect x="27" y="39" width="10" height="21" rx="3.5" fill="#4F555C"/><rect x="29.5" y="43" width="5" height="6" rx="1.4" fill="#8A9199"/><path d="M50 9l1.3 3 3 1.3-3 1.3L50 17.6l-1.3-3-3-1.3 3-1.3zM13 30l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#E8B54A"/></svg>',
    strap: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 10c-6 10-5 26 4 34" fill="none" stroke="#F4F1EA" stroke-width="6" stroke-linecap="round"/><path d="M14 10c-6 10-5 26 4 34" fill="none" stroke="#B9B2A6" stroke-width="7.5" stroke-linecap="round" opacity=".35"/><rect x="11" y="40" width="16" height="12" rx="4" fill="#F4F1EA" stroke="#B9B2A6" stroke-width="1.6"/><circle cx="19" cy="46" r="3.2" fill="#D9D3C8"/><path d="M44 8c8 9 8 27-2 36" fill="none" stroke="#2B2E33" stroke-width="6" stroke-linecap="round"/><rect x="34" y="40" width="16" height="12" rx="4" fill="#2B2E33"/><circle cx="42" cy="46" r="3.2" fill="#5A5F66"/><path d="M30 14l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" fill="#E8B54A"/></svg>',
    plush: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 22c-3 6 0 12 8 12l2-8z" fill="#E86FA2"/><path d="M56 22c3 6 0 12-8 12l-2-8z" fill="#E86FA2"/><path d="M18 12l-2-7 8 4zM46 12l2-7-8 4z" fill="#E9852F"/><path d="M19 10.5l-1-3.5 3.6 2zM45 10.5l1-3.5-3.6 2z" fill="#8BC34A"/><rect x="14" y="9" width="36" height="42" rx="17" fill="#F08A35"/><rect x="17" y="46" width="30" height="9" rx="4.5" fill="#E2772A"/><circle cx="32" cy="31" r="10.5" fill="#EEF2F7" stroke="#C9692A" stroke-width="2"/><rect x="29.5" y="25" width="5" height="12" rx="2" fill="#D7DEE6"/><ellipse cx="32" cy="18.5" rx="6" ry="4" fill="#FFF3E6"/><rect x="29.4" y="20.5" width="2.2" height="3" rx=".6" fill="#fff" stroke="#C9692A" stroke-width=".6"/><rect x="32.4" y="20.5" width="2.2" height="3" rx=".6" fill="#fff" stroke="#C9692A" stroke-width=".6"/><circle cx="25" cy="17" r="1.6" fill="#2B2E33"/><circle cx="39" cy="17" r="1.6" fill="#2B2E33"/><path d="M22 11.5l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="#C6E36B"/><rect x="29" y="55" width="6" height="7" rx="2" fill="#4F555C"/></svg>'
  };
  var GST = { ordered: ["box", "הוזמן"], shipped: ["truck", "בדרך"], arrived: ["check", "הגיע הביתה"], packed: ["bag", "ארוז"] };
  function gotIt(g) { return !!g.arr || g.st === "arrived" || g.st === "packed"; }
  // tap a product to flip it between "waiting" and "arrived" (green check). Oren 8.12.2026, every trip with gear.
  function gearRow(g, own) {
    var got = gotIt(g), st = got ? GST.arrived : (g.st === "shipped" ? GST.shipped : GST.ordered), art = ART[g.art] || '<span class="ico">' + em(g.e || "🎁") + "</span>";
    var eta = got ? "" : g.eta ? " · מגיע " + g.eta : "";
    return '<div class="tp-gr' + (got ? " got" : "") + '" data-g="' + esc(g.id || "") + '" role="button" tabindex="0" aria-pressed="' + (got ? "true" : "false") + '"><div class="art">' + art + '</div><div class="x"><b>' + esc(g.h) + (g.qty > 1 ? ' <small dir="ltr">×' + esc(g.qty) + "</small>" : "") + "</b>" +
      (g.s ? "<span>" + esc(g.s) + "</span>" : "") + '<div class="m"><span class="tp-pill' + (got ? " g" : "") + '">' + ic(st[0]) + esc((got ? "הגיע" : (g.st === "shipped" ? st[1] : "ממתין")) + eta) + "</span>" +
      (g.for ? '<span class="tp-pill">' + esc(g.for) + "</span>" : "") + (own && g.price != null ? '<span class="tp-pill pr" dir="ltr">' + esc((g.ccy || "₪") + g.price) + "</span>" : "") + '</div></div><span class="gck" aria-hidden="true">' + ic("check") + "</span></div>";
  }
  function gearWire(root, t, o) {
    var box = root.querySelector(".tp-gear"); if (!box) return;
    function flip(row) {
      var id = row.getAttribute("data-g"), g = (t.gear || []).filter(function (x) { return x && x.id === id; })[0]; if (!g) return;
      var was = { arr: g.arr, st: g.st }, on = !gotIt(g);
      g.arr = on; if (!on && g.st === "arrived") g.st = "ordered"; else if (on && g.st !== "packed") g.st = "arrived";
      var tmp = document.createElement("div"); tmp.innerHTML = gearRow(g, o.mode === "edit"); row.replaceWith(tmp.firstChild);
      var cnt = root.querySelector(".tp-gear-n"); if (cnt) cnt.textContent = (t.gear || []).filter(function (x) { return x && !gotIt(x); }).length || "";
      var r = o.onGear ? o.onGear({ id: id, arr: on }) : null;
      if (r && r.then) r.then(null, function () { g.arr = was.arr; g.st = was.st; var cur = box.querySelector('[data-g="' + id + '"]'); if (cur) { var w = document.createElement("div"); w.innerHTML = gearRow(g, o.mode === "edit"); cur.replaceWith(w.firstChild); } });
    }
    box.addEventListener("click", function (e) { var r = e.target.closest(".tp-gr"); if (r) flip(r); });
    box.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("tp-gr")) { e.preventDefault(); flip(e.target); } });
  }
  function packCount(p) { var it = p.items || []; return { n: it.length, d: it.filter(function (x) { return x && x.done; }).length }; }
  function packRow(p, t, own, wa) {
    var c = packCount(p), title = p.h || (p.self && own ? "הרשימה שלי" : "הרשימה של " + (p.n || ""));
    var waU = wa && !(own && p.self) ? "https://wa.me/" + wa + "?text=" + encodeURIComponent("היי" + (p.self ? "" : " " + (p.to_n || "אבא")) + ", הנה צילום של רשימת הציוד של " + (p.n || "") + " ל" + (t.short || t.title || "טיול") + " 📸") : "";
    return '<details class="tp-pp' + (p.self ? " self" : "") + '" data-k="pp:' + esc(p.id) + '" data-p="' + esc(p.id) + '"><summary><span class="av">' + (p.e ? em(p.e) : esc(String(p.n || "?").slice(0, 1))) + "</span><b>" + esc(title) + '</b><small data-cnt>' + (c.n ? c.d + "/" + c.n + " מוכן" : "ריקה") + "</small>" + chev() + "</summary>" +
      '<div class="tp-ppb"><ul class="tp-pl">' + (p.items || []).map(function (x) { return packLi(x); }).join("") + "</ul>" +
      '<p class="tp-pe"' + (c.n ? " hidden" : "") + ">" + esc(p.empty || (p.self ? "עוד אין פריטים. כותבים כאן מה לא לשכוח." : "עוד אין פריטים. אפשר להוסיף כאן, או לשלוח צילום של רשימה (למשל מ-Keep) " + (p.to || "לאבא") + " בוואטסאפ.")) + "</p>" +
      '<form class="tp-pa" autocomplete="off"><input type="text" maxlength="120" enterkeyhint="done" placeholder="להוסיף פריט…" aria-label="פריט חדש"><button type="submit">' + ic("plus") + "הוספה</button></form>" +
      (waU ? '<a class="tp-pwa" href="' + esc(waU) + '" target="_blank" rel="noopener">' + WA_SVG + "<span>צילום של רשימה " + esc(p.to || "לאבא") + " בוואטסאפ</span></a>" : "") + "</div></details>";
  }
  function packLi(x) { return '<li data-i="' + esc(x.id) + '"' + (x.done ? ' class="on"' : "") + '><button type="button" class="ck" aria-label="מוכן">' + ic("check") + '</button><span>' + esc(x.t) + '</span><button type="button" class="dl" aria-label="מחיקה">×</button></li>'; }
  // apply one list change to a pack object (owner page and the shared page share this)
  function packApply(pk, op) {
    var p = (pk.people || []).filter(function (x) { return x.id === op.p; })[0]; if (!p) return pk;
    p.items = p.items || [];
    if (op.a === "add") p.items.push({ id: op.id, t: op.t, done: false });
    else if (op.a === "tog") p.items.forEach(function (x) { if (x.id === op.id) x.done = !!op.done; });
    else if (op.a === "del") p.items = p.items.filter(function (x) { return x.id !== op.id; });
    return pk;
  }
  var WA_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.6 14.6 0 0 0 5.6 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.2-.6-.4z"/></svg>';
  function packWire(root, t, o) {
    root.querySelectorAll(".tp-pp").forEach(function (box) {
      var pid = box.getAttribute("data-p"), ul = box.querySelector(".tp-pl"), cnt = box.querySelector("[data-cnt]"), pe = box.querySelector(".tp-pe");
      var send = function (op, undo) {
        var p = o.onPack ? o.onPack(op) : null;
        if (p && p.then) p.then(null, function () { undo(); });
      };
      var recount = function () { var n = ul.children.length, d = ul.querySelectorAll("li.on").length; cnt.textContent = n ? d + "/" + n + " מוכן" : "ריקה"; pe.hidden = !!n; };
      ul.addEventListener("click", function (e) {
        var b = e.target.closest("button"), li = e.target.closest("li"); if (!b || !li) return;
        var id = li.getAttribute("data-i");
        if (b.classList.contains("ck")) { var on = !li.classList.contains("on"); li.classList.toggle("on", on); recount(); send({ p: pid, a: "tog", id: id, done: on }, function () { li.classList.toggle("on", !on); recount(); }); }
        else if (b.classList.contains("dl")) { var nx = li.nextSibling; li.remove(); recount(); send({ p: pid, a: "del", id: id }, function () { ul.insertBefore(li, nx); recount(); }); }
      });
      box.querySelector(".tp-pa").addEventListener("submit", function (e) {
        e.preventDefault(); var inp = this.querySelector("input"), v = inp.value.trim().slice(0, 120); if (!v) return;
        var id = "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        var w = document.createElement("ul"); w.innerHTML = packLi({ id: id, t: v }); var li = w.firstChild; ul.appendChild(li); inp.value = ""; recount();
        send({ p: pid, a: "add", id: id, t: v }, function () { li.remove(); recount(); });
      });
    });
  }


  // ---- next stop + tips (Oren 9.12.2026, every trip): tips live as DATA on days[].items[].tips {how, enter, book, tips[], says, src[{l,u}]} ----
  function isAirStep(it) { return !!(it.air || /✈|🛫|🛬/.test(it.e || "") || /airport|terminal|gate/i.test(it.q || "") || /נתב״ג|המראה|נוחתים|בשדה|לשדה/.test(it.h || "")); }
  function tipsHtml(tp) {
    if (!tp) return "";
    // plain divs on purpose: inside the day timeline (ul.tp-tl) any li / b / span would inherit the timeline row rules
    var R = [["how", "איך מגיעים"], ["enter", "לאן להגיע, מאיזה צד להיכנס"], ["book", "הזמנה"]].map(function (r) { return tp[r[0]] ? '<div class="r"><div class="k">' + r[1] + '</div><div class="v">' + esc(tp[r[0]]) + "</div></div>" : ""; }).join("");
    var L = Array.isArray(tp.tips) && tp.tips.length ? '<div class="r"><div class="k">טיפים</div>' + tp.tips.map(function (x) { return '<div class="v li">' + esc(x) + "</div>"; }).join("") + "</div>" : "";
    var S = tp.says ? '<div class="r"><div class="k">מה אומרים בביקורות</div><div class="v">' + esc(tp.says) + "</div></div>" : "";
    var U = Array.isArray(tp.src) && tp.src.length ? '<div class="r src">' + tp.src.filter(function (x) { return x && /^https:\/\//.test(x.u || ""); }).map(function (x) { return '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.l || "מקור") + "</a>"; }).join("") + "</div>" : "";
    return R + L + S + U;
  }
  // the next point to reach in the multi-day plan (never an airport step like "go to the gate")
  function nextStop(days, today, hm) {
    var good = function (it) { return it && !isAirStep(it); };
    var pick = function (arr, minT) { var a = (arr || []).filter(function (it) { return good(it) && (!minT || (it.t && it.t >= minT)); }); return a.filter(function (it) { return gq(it); })[0] || a[0] || null; };
    var di = -1; days.forEach(function (d, i) { if (d.d === today) di = i; });
    if (di < 0) return null;
    var it = pick(days[di].items, hm);
    if (it) return { it: it, d: days[di], later: false };
    for (var j = di + 1; j < days.length; j++) { it = pick(days[j].items); if (it) return { it: it, d: days[j], later: true }; }
    return null;
  }

  function render(root, t, o) {
    o = o || {};
    var base = o.img || "img/", G = o.gfx || {}, own = o.mode === "edit";
    var th = t.theme || {};
    root.className = "tp";
    if (th.c1) root.style.setProperty("--c1", th.c1);
    if (th.c2) root.style.setProperty("--c2", th.c2);
    if (th.gold) root.style.setProperty("--gold", th.gold);
    var ph = phase(t), H = [], SEC = {};
    if (root._cdT) { clearInterval(root._cdT); root._cdT = 0; }
    var gfxUrl = function (key) { var s = (t.gfx || {})[key], g = s && G[s.id]; return g && g.data ? "data:" + (g.mime || "image/webp") + ";base64," + g.data : ""; };

    // ---- hero ----
    var hdef = (t.gfx || {}).hero, hg = hdef && G[hdef.id], hban = gfxUrl("hero");
    // a ready-made banner (with its own title, e.g. 3:1 from ChatGPT) is shown whole, not cropped, with the chips under it
    var isBan = !!hban && (hdef.banner || (hg && hg.w && hg.h && hg.w / hg.h >= 2.2));
    // a poster with its own text in hero_img (hero_full) = shown whole too, never cropped
    var hFull = !hban && !!t.hero_img && !!t.hero_full; if (hFull) isBan = true;
    var hero = hban || img(base, t.hero_img);
    var cd = t.stage === "plan" ? (t.when || "בתכנון") : ph.k === "pre" ? (ph.n === 1 ? "מחר טסים!" : "עוד " + ph.n + " ימים") : ph.k === "trip" ? "יום " + ph.n + " מתוך " + ph.of : "היה מדהים";
    // weather = a chip at the top; tap opens the detail right under the header (Oren 21.11.2026)
    var wx = Array.isArray(t.weather) ? t.weather : [], WXC = "";
    if (wx.length) {
      var whi = Math.max.apply(null, wx.map(function (w) { return +w.hi; }).filter(isFinite)), wlo = Math.min.apply(null, wx.map(function (w) { return +w.lo; }).filter(isFinite));
      WXC = '<button type="button" class="tp-chip tp-wxc noico" data-wxt aria-expanded="false" aria-label="מזג אוויר ולבוש מומלץ, לחצו לפרטים"><span class="wxe">' + esc(wx[0].e || "⛅") + '</span> <span class="wxr" dir="ltr">' + (isFinite(wlo) ? wlo + "°–" : "") + (isFinite(whi) ? whi + "°" : "") + '</span><span class="wxv" aria-hidden="true">\u2304</span></button>';
    }
    // the live countdown already says how many days are left, so the "עוד N ימים" chip steps aside while it shows (Oren 21.11.2026: no duplicates)
    var fl0 = (Array.isArray(t.flights) ? t.flights : [])[0], cdAt = fl0 ? zEpoch(fl0.d, fl0.dep, "Asia/Jerusalem") : NaN;
    var cdOn = t.stage !== "plan" && ph.k === "pre" && !isNaN(cdAt) && cdAt > Date.now();
    var chips = '<div class="tp-chips">' + (cdOn ? "" : '<span class="tp-chip big">' + esc(cd) + "</span>") + '<span class="tp-chip" dir="ltr">' + esc(dShort(t.from) + " – " + dShort(t.to) + "." + String(t.to || "").slice(2, 4)) + "</span>" +
      WXC + "</div>";
    if (isBan) H.push('<header class="tp-hero ban' + (hFull ? " full" : "") + '"><img src="' + esc(hero) + '" alt="' + esc(t.title) + '"><div class="in"><h1 class="tp-sr">' + esc(t.title) + "</h1>" + chips + "</div></header>");
    // no image yet (e.g. gfx.hero still waiting for its file) = a compact text header, no empty banner
    else H.push('<header class="tp-hero' + (hero ? "" : " noimg") + '">' + (hero ? '<img src="' + esc(hero) + '" alt="">' : "") + (t.snow ? '<div class="tp-snow"></div>' : "") +
      '<div class="in">' + (t.flag ? '<div class="tp-flag">' + em(t.flag) + "</div>" : "") + "<h1>" + esc(t.title) + '</h1><p class="sub">' + esc(t.tagline || "") + "</p>" + chips + "</div></header>");
    // (no ChatGPT prompt frame under the header any more, also on Oren's own page; Oren 22.11.2026)

    H.push('<div class="w">');
    if (wx.length) H.push('<div class="tp-wxp noico" data-wxp><div><div class="tp-card tp-wxin"><div data-wxlive></div><div data-wxfb><div class="tp-grid">' +
      wx.map(function (w) { return '<div class="tp-tile"><div class="tp-wx"><span class="e">' + esc(w.e || "⛅") + '</span><div><b>' + esc(w.city) + '</b><span class="tmp">' + esc(w.hi) + "°<small> / " + esc(w.lo) + "°</small></span></div></div><span>" + esc(w.s || "") + "</span></div>"; }).join("") + "</div>" +
      (t.wx_tip ? '<div class="tp-tip">\uD83E\uDDE5 ' + esc(t.wx_tip) + "</div>" : "") + '<div class="tp-wxs">ממוצע לתאריכים</div></div></div></div></div>');
    // ---- a caption line between the top banner and the countdown, kept exactly as written: no em(), no icon swap (Oren 5.12.2026) ----
    // `cd_cap` in the trip doc; until that field is whitelisted for the shared page, a built-in default per trip, keyed by its hero image
    var CAPS = { "enh-hero2": "ENHYPEN concert \u0AEE\u208D\u02F6 \u2022. \u2022 \u2445\u208E\u10D0 \u2661\uD83C\uDFA4\u2728\uD83E\uDD79 \uD83C\uDDEE\uD83C\uDDF9" };
    var cdCap = t.cd_cap || CAPS[t.hero_img] || "";
    if (cdCap) H.push('<p class="tp-cap noico"><bdi dir="ltr">' + esc(cdCap) + "</bdi></p>");
    // ---- live countdown to take-off, with seconds, at the top of the ticket (planning mode; Oren 21.11.2026) ----
    if (cdOn) {
      H.push('<section class="tp-cd" aria-label="ספירה לאחור"><div class="h">' + ic("plane") + '<span>ההמראה בעוד</span></div><div class="tp-cdg" dir="ltr">' +
        [["d", "ימים"], ["h", "שעות"], ["m", "דקות"], ["s", "שניות"]].map(function (x) { return '<div><b data-cd="' + x[0] + '">00</b><span>' + x[1] + "</span></div>"; }).join("") + // days on the left → seconds on the right, airport-board style (Oren 21.11.2026)
        '</div><div class="tp-nmslot"></div></section>'); // the flight itself is right below in "טיסות", no repeat here
    }
    // (the stats strip is gone: every number in it was already in the chips, the flights or the hotels; Oren 21.11.2026)

    // ---- now / next ----
    var days = Array.isArray(t.days) ? t.days : [];
    var nowBox = "";
    if (ph.k === "trip") {
      var dd = days.filter(function (d) { return d.d === ph.today; })[0], hm = nowHM(t.tz);
      var ns = nextStop(days, ph.today, hm), nx = ns && ns.it;
      var strip = '<div class="tp-now"><span class="ic">' + em(nx ? nx.e || "⭐" : "🌙") + "</span><div><b>" + esc(nx ? "התחנה הבאה: " + (nx.t ? (ns.later ? dowOf(ns.d.d) + " " : "") + nx.t + " · " : "") + nx.h : (dd ? dd.title : "יום בטיול")) + "</b><span>" + esc(nx ? nx.s || "" : "תהנו מהערב") + "</span></div></div>";
      // split nav row (Oren 9.12.2026): walking = Google (the place: photos, reviews, hours) | Apple (walking nav, better with the watch); driving = Google | Apple | Waze (both straight to navigation)
      var nav = "";
      if (nx && (gq(nx) || dest(nx))) {
        var car = carMode(nx), gB = gq(nx), aB = aplUrl(nx, true), wB = car ? wazeUrl(nx) : "";
        var bt = function (h, ic2, a, b) { return h ? '<a class="tp-nb" href="' + esc(h) + '" target="_blank" rel="noopener">' + ic2 + "<b>" + a + "</b><small>" + b + "</small></a>" : ""; };
        nav = '<div class="tp-nav3 n' + [gB, aB, wB].filter(Boolean).length + '">' + bt(gB, GMAPS, "Google", "המקום, תמונות, שעות") + bt(aB, APM, "Apple", car ? "ניווט ברכב" : "ניווט ברגל") + bt(wB, WZM, "Waze", "ניווט ברכב") + "</div>";
      }
      var tb = nx && nx.tips ? '<details class="tp-tipd" open><summary>טיפים לתחנה</summary><div class="tb">' + tipsHtml(nx.tips) + "</div></details>" : "";
      nowBox = nav || tb ? '<div class="tp-nsw">' + strip + '<div class="tp-nsb">' + nav + tb + "</div></div>" : strip;
    } else if (ph.k === "pre" && t.next_up) {
      nowBox = '<div class="tp-now"><span class="ic">' + em(t.next_up.e || "🧳") + "</span><div><b>" + esc(t.next_up.h) + "</b><span>" + esc(t.next_up.s || "") + "</span>" + gml(t.next_up, "lt") + "</div></div>";
    }
    H.push(nowBox);

    // ---- 📌 important to remember (calm notices: Terminal 1 + t.alerts [{e,h,s}]) ----
    var NOTES_I = H.length; H.push("");
    var notesFill = function () {
    var t1f = (Array.isArray(t.flights) ? t.flights : []).filter(function (f) { return isT1(f.from) && (!ph.today || f.d >= ph.today); })[0];
    var notes = [];
    // a stage reminder (the terminal one) lives only until the next timeline milestone after "leave for the airport" (Oren 9.12.2026, every flight ticket)
    if (t1f && ph.k !== "post" && !stageDone(t1f)) notes.push(t1Note(t1f));
    var seenT = {}; if (t.next_up && t.next_up.tid) seenT[t.next_up.tid] = 1;
    if (own) (Array.isArray(t.gaps) ? t.gaps : []).forEach(function (g) { if (g && g.tid) seenT[g.tid] = 1; });
    (Array.isArray(t.alerts) ? t.alerts : []).forEach(function (a) { if (a && a.h && !(a.tid && seenT[a.tid])) notes.push({ i: a.e || "•", h: a.h, s: a.s || "", g: a.g, q: a.q }); });
    // "good to know" lives here now, only what is critical (crit:true) (Oren 21.11.2026)
    (Array.isArray(t.notes) ? t.notes : []).forEach(function (n) { if (n && n.h && n.crit) notes.push({ i: n.e || "•", h: n.h, s: n.s || "", g: n.g, q: n.q, L: n.links, low: n.low, bad: n.bad }); });
    var noteIt = function (n) {
      return '<div class="it"><span class="ic">' + em(n.i) + "</span><div><b>" + esc(n.h) + "</b>" + (n.s ? "<span>" + esc(n.s) + "</span>" : "") + gml(n) + (Array.isArray(n.L) && n.L.length ? '<span class="tp-nl">' + n.L.filter(function (x) { return x && /^https:\/\//.test(x.u || ""); }).map(function (x) { return '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.l) + "</a>"; }).join("") + "</span>" : "") + "</div></div>";
    };
    // a status line that is fine (n.low, e.g. "no strike expected") sits at the BOTTOM of the ticket; it jumps to the top only when n.bad is true (Oren 9.12.2026)
    var topN = notes.filter(function (n) { return !n.low || n.bad; }), lowN = notes.filter(function (n) { return n.low && !n.bad; });
    if (topN.length) H[NOTES_I] = ('<section class="tp-notes" aria-label="חשוב לזכור"><div class="h">' + ic("pin") + 'חשוב לזכור</div>' + topN.map(noteIt).join("") + "</section>");
    if (lowN.length) SEC.notesLow = '<section class="tp-notes low" aria-label="סטטוס">' + lowN.map(noteIt).join("") + "</section>";
    };

    // ---- a slideshow (deck) kept with the trip: one cover card, tap = full-screen swipe viewer (Oren 21.11.2026) ----
    // t.deck {h, sub, pub, slides:[{img, cap}]}; the shared page gets it only when deck.pub is true
    var dk = t.deck && Array.isArray(t.deck.slides) ? t.deck.slides.filter(function (x) { return x && x.img; }) : [];
    var DKH = !dk.length ? "" : ('<section class="tp-sec"><button type="button" class="tp-dk" data-dk="0" aria-label="' + esc(t.deck.h || "מצגת") + '"><img src="' + esc(img(base, dk[0].img)) + '" alt="" loading="lazy"><span class="x"><b>' + ic(t.deck.i || "cam") + esc(t.deck.h || "מצגת") + "</b><span>" + esc(t.deck.sub || "") + '</span></span><span class="n" dir="ltr">' + dk.length + " ▸</span></button></section>");
    // the deck sits at the very end of the ticket (Oren 21.11.2026), on the owner's page and (deck.pub) on the shared page too
    if (DKH) SEC.deck = DKH;

    // ---- the trip playlist (Oren 21.11.2026): t.playlist {h, sub, id (Spotify playlist id) or url}
    // one card with the Spotify logo; tap = opens the playlist inside the Spotify app (spotify: deep link), web link as fallback
    var pl = t.playlist, plId = pl && (pl.id || (String(pl.url || "").match(/playlist[\/:]([A-Za-z0-9]{10,40})/) || [])[1]);
    if (plId && /^[A-Za-z0-9]{10,40}$/.test(plId)) {
      SEC.music = '<section class="tp-sec"><a class="tp-sp" data-sp="' + esc(plId) + '" href="https://open.spotify.com/playlist/' + esc(plId) + '" target="_blank" rel="noopener">' + SPOT +
        '<span class="x"><b>' + esc(pl.h || "הפלייליסט של הטיול") + "</b><span>" + esc(pl.sub || "פותחים ב-Spotify ושומעים בדרך") + '</span></span><span class="go" dir="ltr">Spotify ▸</span></a></section>';
    }

    // ---- map ----
    if (t.map) {
      SEC.map=(sx("map", esc(t.map.h || "המסלול"), esc(t.map.note || ""), '<div class="tp-card tp-map">' + mapSvg(t.map) +
        '<div class="tp-legend"><span style="color:var(--acc)"><u style="border-top-style:dashed"></u>טיסה</span><span style="color:var(--acc2)"><u></u>רכבת</span>' + (t.map.legend || []).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div></div>"));
    }

    // ---- days ----
    // a full day-by-day only when a real daily plan was sent (days_full); otherwise just the key days:
    // first, last and key:true (e.g. the concert day) (Oren 21.11.2026)
    var dsh = t.days_full ? days.map(function (d, i) { return [d, i]; }) : days.map(function (d, i) { return [d, i]; }).filter(function (x) { return x[1] === 0 || x[1] === days.length - 1 || x[0].key || (ph.k === "trip" && x[0].d === ph.today); });
    if (days.length) {
      SEC.days=('<section class="tp-sec"><div class="tp-sh">' + ic("cal", "e") + "<h2>תכנון ימים</h2>" + '<small><span class="tp-lg fx">' + ic("lock") + 'נעוץ בלו״ז</span><span class="tp-lg sg">הצעה</span></small></div><div class="tp-days">' +
        dsh.map(function (x) { var d = x[0], i = x[1];
          var isT = ph.k === "trip" && d.d === ph.today, hm = isT ? nowHM(t.tz) : "", nextDone = false;
          return '<details class="tp-day' + (isT ? " today" : "") + '"' + (isT || (ph.k === "pre" && i === 0 && o.openFirst) ? " open" : "") + "><summary>" +
            '<div class="tp-dimg">' + (d.img ? '<img src="' + esc(img(base, d.img)) + '" alt="" loading="lazy">' : "") + '<span class="tp-dnum">יום ' + (i + 1) + "</span></div>" +
            '<div class="tp-dt"><small>' + esc((isT ? "היום · " : "") + "יום " + dowOf(d.d) + " " + dShort(d.d) + (d.city ? " · " + d.city : "")) + "</small><b>" + esc(d.title) + "</b>" + (d.sub ? "<span>" + esc(d.sub) + "</span>" : "") + "</div>" + chev() + "</summary>" +
            '<ul class="tp-tl">' + (d.items || []).map(function (it) {
              var nx = isT && !nextDone && it.t && it.t >= hm; if (nx) nextDone = true;
              return '<li class="' + (it.open ? "open " : "") + (it.fx ? "fx " : "") + (nx ? "next" : "") + '"><span class="t">' + esc(it.t || "") + '<br>' + (it.fx ? '<i class="tp-fxl">' + ic("lock") + "נעוץ בלו״ז</i>" : '<i class="tp-sgl">הצעה</i>') + '</span><span class="e">' + esc(it.e || "•") + '</span><span class="x"><b>' + logos(base, it) + esc(it.h) + "</b>" + (it.s ? "<span>" + esc(it.s) + "</span>" : "") + gml(it) + (it.tips ? '<details class="tp-tipd"><summary>טיפים</summary><div class="tb">' + tipsHtml(it.tips) + "</div></details>" : "") + "</span></li>";
            }).join("") + "</ul>" + (gq(d) ? '<div class="tp-dgl">' + gml(d) + "</div>" : "") + "</details>";
        }).join("") + "</div></section>");
    }


    // ---- journey state (Oren 7.12.2026): the page re-orders itself as the trip moves ----
    var fl = Array.isArray(t.flights) ? t.flights : [];
    var AIRTZ = function (a) { return a && a.c === "TLV" ? "Asia/Jerusalem" : (t.tz || "Europe/Rome"); };
    var nowMs = zEpoch(ph.today, nowHM(t.tz), t.tz);
    fl.forEach(function (f) {
      var A = f.from || {}, B = f.to || {};
      f._za = AIRTZ(A); f._zb = AIRTZ(B);
      f._dep = zEpoch(f.d, f.dep, f._za);
      var ad = f.d; if (f.arr && f.dep && f.arr < f.dep) ad = new Date(ymd(f.d) + DAY).toISOString().slice(0, 10);
      f._arr = zEpoch(ad, f.arr, f._zb);
    });
    var dyn = o.mode !== "edit" && t.stage !== "plan" && fl.length && fl.every(function (f) { return !isNaN(f._dep) && !isNaN(f._arr); });
    var NM_HTML = "", HR = 3600000, J = { flightSoon: false, hotelTop: false, started: false, over: false, nextF: null };
    var ho = Array.isArray(t.hotels) ? t.hotels : [];
    if (dyn) {
      var fDeps = fl.map(function (f) { return f._dep; }), fArrs = fl.map(function (f) { return f._arr; });
      J.started = nowMs >= Math.min.apply(null, fDeps); J.over = nowMs >= Math.max.apply(null, fArrs);
      J.nextF = fl.filter(function (f) { return f._arr > nowMs; }).sort(function (a, b) { return a._dep - b._dep; })[0] || null;
      J.flightSoon = !!J.nextF && J.nextF._dep - nowMs <= 24 * HR;
      var hin = function (h) { return zEpoch(h.in, "15:00", t.tz); }, hout = function (h) { return zEpoch(h.out, "12:00", t.tz); };
      if (J.started && !J.over) {
        var cur = ho.filter(function (h) { return hin(h) <= nowMs && nowMs < hout(h); })[0];
        var nxt = ho.filter(function (h) { return hin(h) > nowMs; }).sort(function (a, b) { return hin(a) - hin(b); })[0];
        J.hotelTop = !!nxt && (!cur || hin(nxt) - nowMs <= 20 * HR);
        // only what is still ahead: past hotels drop out, the one about to start comes first
        ho = ho.filter(function (h) { return hout(h) > nowMs; }).sort(function (a, b) { return (a === nxt ? -1 : b === nxt ? 1 : 0) || hin(a) - hin(b); });
      }
      if (J.started && !J.over) fl = fl.filter(function (f) { return f._arr > nowMs; }); // flights already flown stop mattering
    }
    // exact times of a flight (Oren 7.12.2026): the work-flight rules. Real values win: f.times {ci, leave, board, gate} "HH:MM" on the flight date, f.ci_txt, f.leave_l
    var rNow = new URLSearchParams(location.search).get("now") ? nowMs : Date.now(); // seconds are real in live mode (nowMs is minute-based)
    var pad2 = function (v) { return (v < 10 ? "0" : "") + v; };
    var cdFmt = function (d) { var r = Math.max(0, Math.floor(d / 1000)), h = Math.floor(r / 3600), m = Math.floor(r % 3600 / 60), sc = r % 60; return (h ? h + ":" + pad2(m) : pad2(m)) + ":" + pad2(sc); };
    var fmtT = function (ms, tz) { var l = new Date(ms + tzOff(ms, tz)); return { hm: pad2(l.getUTCHours()) + ":" + pad2(l.getUTCMinutes()), d: l.getUTCDate() + "." + (l.getUTCMonth() + 1), w: HEB_DOW[l.getUTCDay()] }; };
    function flightTimes(f) {
      var A = f.from || {}, B = f.to || {}, T = f.times || {}, za = f._za, dep = f._dep, ev = [];
      var at = function (hm) { return hm ? zEpoch(f.d, hm, za) : NaN; };
      var tlv = A.c === "TLV", arrH = +f.arrive_h || 0;
      var ci = at(T.ci); if (isNaN(ci)) ci = dep - ((f.ci && +f.ci.open_h) || 24) * HR;
      var lv = at(T.leave); if (isNaN(lv)) lv = dep - (tlv ? Math.max(150, arrH ? arrH * 60 + 30 : 0) : 240) * 60000;
      var bd = at(T.board); if (isNaN(bd)) bd = dep - 40 * 60000;
      var gt = at(T.gate); if (isNaN(gt)) gt = dep - 15 * 60000;
      var cx = f.ci || {}, cdone = !!cx.done, cc = dep - ((+cx.close_h) || 3) * HR;
      if (cx.early_h && +cx.early_h > (+cx.open_h || 24)) ev.push({ k: "צ׳ק-אין מוקדם בתשלום נפתח", ms: dep - (+cx.early_h) * HR, z: za, ci: 1, nonext: 1 });
      ev.push({ k: "צ׳ק-אין אונליין חינם נפתח", ms: ci, z: za, txt: f.ci_txt, ci: 1, nonext: cdone });
      if (cx.url || cx.done || cx.open_h) ev.push({ k: "צ׳ק-אין אונליין נסגר", ms: cc, z: za, ci: 1, nonext: 1 });
      ev.push({ k: f.leave_l || (tlv ? "יוצאים לנתב״ג" : "יוצאים לשדה"), ms: lv, z: za, lv: 1, cl: "יציאה לשדה", sub: arrH ? "בשדה עד " + fmtT(dep - arrH * HR, za).hm : "" });
      ev.push({ k: "העלייה למטוס נפתחת", ms: bd, z: za });
      ev.push({ k: "השער נסגר", ms: gt, z: za, cl: "סגירת השער" });
      ev.push({ k: "ההמראה", ms: dep, z: za, big: 1, cl: "המראה" });
      // personal reminders on a flight (Oren 8.12.2026): f.rem [{t:"HH:MM" on the flight date, h:"text"}], shown among the times and in "הבא"
      (Array.isArray(f.rem) ? f.rem : []).forEach(function (r) { var m = at(r && r.t); if (!isNaN(m) && r.h) ev.push({ k: String(r.h), ms: m, z: za, rem: 1 }); });
      ev.push({ k: "הנחיתה", ms: f._arr, z: f._zb, big: 1, cl: "נחיתה", lbl: "שעון " + cityOf(B) });
      return ev;
    }
    // true once the milestone that follows "leave for the airport" has passed: stage reminders (terminal etc.) are then hidden
    function stageDone(f) {
      if (!f || isNaN(nowMs)) return false;
      if (isNaN(f._dep)) {
        var za = AIRTZ(f.from), zb = AIRTZ(f.to), ad = f.d;
        f._za = za; f._zb = zb; f._dep = zEpoch(f.d, f.dep, za);
        if (f.arr && f.dep && f.arr < f.dep) ad = new Date(ymd(f.d) + DAY).toISOString().slice(0, 10);
        f._arr = zEpoch(ad, f.arr, zb);
      }
      if (isNaN(f._dep) || isNaN(f._arr)) return false;
      var evs = flightTimes(f).sort(function (a, b) { return a.ms - b.ms; }), li = -1;
      evs.forEach(function (e, i) { if (e.lv) li = i; });
      var nx = li >= 0 ? evs.slice(li + 1).filter(function (e) { return !e.nonext && !e.rem; })[0] : null;
      return !!nx && nowMs >= nx.ms;
    }
    notesFill();
    var firstUp = true;
    // ---- flights ----
    if (fl.length) {
      var plane = '<svg viewBox="0 0 84 26" aria-hidden="true"><path d="M4 18 Q42 -2 80 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 4"/><g transform="translate(42 8)">' + PLANE + "</g></svg>";
      SEC.flights=('<section class="tp-sec"><div class="tp-sh">' + ic("planef", "e") + '<h2>טיסות</h2><small>' + (o.rm ? '<button type="button" class="tp-rm" data-rm hidden aria-pressed="false">' + ic("bell") + '<span>תזכורות: לא</span></button>' : "") + 'לחיצה לפרטים</small></div>' +
        fl.map(function (f) {
          var A = f.from || {}, B = f.to || {}, P = f.plane || {}, lg = loungeOf(t, A, f);
          // collapsed = one compact row: airline logo (tail emblem when there is one), airline + flight no., direction and date,
          // times, and the cities in Hebrew (airports only inside); everything else opens on tap (Oren 21.11.2026)
          var em1 = f.logo_s || f.logo;
          var mk = em1 ? '<span class="tp-flg"><img src="' + esc(img(base, em1)) + '" alt="' + esc(f.air || "") + '" loading="lazy"></span>' : '<span class="tp-flg">' + ic("planef") + "</span>";
          // shared page = only the positive (Oren 21.11.2026): the plane is mentioned only when it is a plus (P.good, or a wide body);
          // standard or negative facts (narrow body, "not a Dreamliner", "may change", seat layout, seat maps) stay on the owner's page
          var pk = own ? [P.t ? ["מטוס", P.t + (P.wide ? " · רחב גוף" : " · צר גוף")] : f.ac ? ["מטוס", f.ac] : null,
            P.cfg ? ["תצורת ישיבה", P.cfg] : null, P.age ? ["כמה חדש", P.age] : null, P.note ? ["טוב לדעת", P.note] : null].filter(Boolean) // the duration is on the boarding pass
            : [P.good ? ["מטוס", (P.t ? P.t + ": " : "") + P.good] : P.wide && P.t ? ["מטוס", P.t + " · רחב גוף"] : null].filter(Boolean); // the duration already shows on the boarding pass
          var tA = A.t && A.t !== "?" ? A.t : "", tB = B.t && B.t !== "?" ? B.t : "";
          // Oren 12.12.2026: each terminal names its own airport, never an arrow (RTL made "1 <- 3" unreadable and it was wrong data)
          var trmP = function (lbl, p, t) { var code = esc(p.c || p.n || ""); return t || own ? lbl + ": " + (code ? "<bdi>" + code + "</bdi> " : "") + "טרמינל <b>" + esc(t || "?") + "</b>" : ""; };
          var trm = (tA || tB || own) ? "<span>" + [trmP("יציאה", A, tA), trmP("נחיתה", B, tB)].filter(Boolean).join(" · ") + "</span>" : "";
          var maps = !own ? [] : [P.map ? { u: P.map, l: "מפת מושבים" } : null, P.map2 ? { u: P.map2, l: P.map2_l || "עוד מפה" } : null].filter(function (x) { return x && url(x.u); });
          var isNext = dyn && J.nextF === f, /*nm goes under the countdown*/ soon = false /*collapsed by default, Oren 9.12.2026*/, xt = "", nm = "", cdn = "";
          // check-in (Oren 7.12.2026, every flight on every trip): f.ci {url, done, open_h (default 24), close_h (default 3)}.
          // not done: a link; open and not done: a small calm marker "צ׳ק-אין נפתח"; done (a matching confirmation mail exists): green tag, no link. Reminder push: sq-push tripCiTick.
          var cik = "", cib = "", ci = f.ci;
          if (ci && (ci.done || (ci.url && url(ci.url)))) {
            var cOpen = f._dep - (+ci.open_h || 24) * HR, cClose = f._dep - (+ci.close_h || 3) * HR, cnow = dyn || !isNaN(f._dep) ? nowMs : NaN;
            if (ci.done) cib = '<span class="tp-cid">' + ic("check") + "צ׳ק-אין בוצע</span>";
            else if (!isNaN(cnow) && cnow >= cClose) cib = '<span class="tp-cix">הצ׳ק-אין האונליין נסגר, ממשיכים בדלפק בשדה</span>';
            else {
              var isOpen = !isNaN(cnow) && cnow >= cOpen, TC = fmtT(cClose, f._za), TO = fmtT(cOpen, f._za);
              var closeTx = "נסגר " + TC.w + " " + TC.d + " ב-" + TC.hm;
              // low-cost: ci.early_h = paid early window (seat buyers); only the FREE window (open_h) is "open" and gets the reminder
              var early = ci.early_h && !isNaN(cnow) && cnow >= f._dep - (+ci.early_h) * HR && !isOpen ? '<small class="tp-cie">כבר אפשר בתשלום (מוקדם). החינמי נפתח בקרוב</small>' : "";
              cib = '<a class="tp-cil' + (isOpen ? " on" : "") + '" href="' + esc(url(ci.url)) + '" target="_blank" rel="noopener">' + (isOpen ? '<b>צ׳ק-אין חינם נפתח</b>' : '<b>צ׳ק-אין חינם</b>') + "<span>" + (isOpen ? closeTx : "נפתח " + TO.w + " " + TO.d + " ב-" + TO.hm) + "</span><u>לצ׳ק-אין ›</u></a>" + early;
              
            }
          }

          if (dyn || f._dep) {
            var evs = flightTimes(f), nk = -1;
            evs.sort(function (a, b) { return a.ms - b.ms; });
            evs.forEach(function (e, i) { if (nk < 0 && e.ms > nowMs && !e.txt && !e.nonext) nk = i; });
            if (nk >= 0 && (dyn || !isNaN(nowMs))) { var NE = evs[nk], NT = fmtT(NE.ms, NE.z); nm = '<div class="tp-nm"><span>הבא</span><b>' + esc(NE.k) + "</b><i>" + esc(NT.w + " " + NT.d + " · " + NT.hm) + "</i></div>"; if (isNext) NM_HTML = nm; }
            // a clearly labelled countdown to the next KEY moment (leave for the airport, gate closes, take-off, landing), only when it is under a day away, also in the air (Oren 9.12.2026)
            var kn = null; evs.forEach(function (e) { if (!kn && e.cl && e.ms > rNow && e.ms - rNow < 24 * HR) kn = e; });
            if (kn && !isNaN(nowMs)) cdn = '<div class="tp-cdn"><span>עוד</span><b dir="ltr" data-wfcd="' + kn.ms + '">' + cdFmt(kn.ms - rNow) + "</b><span>ל" + esc(kn.cl) + "</span></div>";
            xt = '<details class="tp-xt"' + (soon ? " open" : "") + '><summary><span class="i">' + ic("clock") + "</span><b>זמנים מדויקים</b>" + chev() + '</summary><ol class="tp-xtl">' +
              evs.map(function (e, i) {
                var T = fmtT(e.ms, e.z), past = dyn && e.ms <= nowMs;
                return '<li class="' + (past ? "past " : "") + (e.big ? "big " : "") + (e.rem ? "rem " : "") + (isNext && i === nk ? "nx" : "") + '"><span class="k">' + (e.rem ? '<span class="i">' + ic("bell") + "</span>" : "") + esc(e.k) + (e.sub ? "<small>" + esc(e.sub) + "</small>" : "") + '</span><span class="v">' +
                  (e.txt ? esc(e.txt) : '<b dir="ltr">' + T.hm + "</b><small>" + esc(T.w + " " + T.d + (e.lbl ? " · " + e.lbl : (e.z === "Asia/Jerusalem" ? " · שעון ישראל" : ""))) + "</small>") + "</span></li>";
              }).join("") + '</ol><p class="tp-xtn">הזמנים לפי כללי הטיסה הרגילים (העלייה נפתחת 40 דקות לפני ההמראה ונסגרת 15 דקות לפני). שעת כל נקודה בשעון השדה שלה.</p></details>';
          }
          return '<details class="tp-bp' + cik + '"' + (soon ? " open" : "") + '><summary><div class="tp-fs">' + mk +
            '<div class="tp-fsm"><b dir="ltr">' + esc(((f.air || "") + " " + (f.no || "")).trim()) + "</b><span>" + esc([f.dir, dShort(f.d)].filter(Boolean).join(" · ")) + "</span></div>" +
            '<div class="tp-fst"><b dir="ltr">' + esc(f.dep || "") + " → " + esc(f.arr || "") + "</b><span>" + esc(cityOf(A) + " ← " + cityOf(B)) + "</span></div>" +
            chev() + '</div>' + cdn + (cib ? '<div class="tp-ci">' + cib + "</div>" : "") +
            "</summary><div class=\"tp-more tp-fmore\">" +
            (f.logo ? '<div class="tp-fwm"><img src="' + esc(img(base, f.logo)) + '" alt="' + esc(f.air || "") + '" loading="lazy"></div>' : "") +
            '<div class="tp-bpm"><div class="tp-ap"><b>' + esc(A.c) + "</b><span>" + esc(A.n) + "</span><i>" + esc(f.dep) + '</i></div><div class="tp-fly">' + plane + esc(f.dur || "") + '</div><div class="tp-ap r"><b>' + esc(B.c) + "</b><span>" + esc(B.n) + "</span><i>" + esc(f.arr) + "</i></div></div>" +
            '<div class="tp-bpf">' + trm + (f.seats ? "<span>מושבים <b dir=\"ltr\">" + esc(f.seats) + "</b></span>" : "") + "</div>" +
            (lg ? '<div class="tp-lng">' + (lg.logo ? '<img src="' + esc(img(base, lg.logo)) + '" alt="" loading="lazy">' : '<span class="i">' + ic("sofa") + "</span>") + '<div><b>' + esc(lg.h) + "</b><span>" + esc(lg.s) + "</span>" + gml(lg) + "</div></div>" : "") +
            '<div class="tear"></div><dl class="tp-kv">' +
            pk.concat(f.kv || []).map(function (x) { return "<dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd>"; }).join("") + "</dl>" +
            xt +
            (maps.length ? '<div class="tp-gls tp-sm">' + maps.map(function (x) { return '<a class="tp-gl" href="' + esc(url(x.u)) + '" target="_blank" rel="noopener">' + ic("seat") + "<span>" + esc(x.l) + "</span></a>"; }).join("") + "</div>" : "") +
            '<div class="tp-gls">' + [A, B].map(function (p) { return p.c || p.n ? '<span>' + esc(p.n || p.c) + gml({ g: p.g, q: p.q || (p.c ? p.c + " Airport" + (p.t && p.t !== "?" ? " Terminal " + p.t : "") : p.n) }) + "</span>" : ""; }).join("") + "</div></div></details>";
        }).join("") + "</section>");
    }

    // ---- hotels ----
    if (ho.length) {
      SEC.hotels=('<section class="tp-sec"><div class="tp-sh">' + ic("hotel", "e") + '<h2>איפה ישנים</h2><small>' + esc(ho.length > 1 ? t.nights_l || "" : "") + "</small></div>" + // one hotel: its card already says the nights
        ho.map(function (x) {
          var mu = url(x.maps || "");
          return '<details class="tp-hotel"><summary><div class="tp-himg">' + (x.img ? '<img src="' + esc(img(base, x.img)) + '" alt="" loading="lazy">' : "") + '<span class="tp-hn">' + esc(x.city || "") + " · " + esc(x.nights_l || "") + "</span>" + (lgs(x).length ? '<span class="tp-hbadge">' + lgs(x).map(function (k) { return '<img src="' + esc(img(base, k)) + '" alt="" loading="lazy">'; }).join("") + "</span>" : "") + "</div>" +
            '<div class="tp-hb"><b>' + logos(base, x) + esc(x.name) + "</b><span>" + esc(x.area || x.addr || "") + "</span></div>" +
            '<div class="tp-hrow"><span class="tp-pill" dir="rtl">📅 ' + esc(dShort(x.in) + " ← " + dShort(x.out)) + "</span>" + (x.pills || []).map(function (p) { return '<span class="tp-pill ' + esc(p.c || "") + '">' + esc(p.t) + "</span>"; }).join("") + "</div>" +
            '<span class="tp-tap"></span></summary><div class="tp-more">' + (Array.isArray(x.pics) && x.pics.length ? '<div class="tp-gal tp-hgal">' + x.pics.map(function (p) { return '<figure><img src="' + esc(img(base, p.img)) + '" alt="" loading="lazy">' + (p.cap ? "<figcaption>" + esc(p.cap) + "</figcaption>" : "") + "</figure>"; }).join("") + "</div>" : "") + '<dl class="tp-kv">' + (x.kv || []).map(function (k) { return "<dt>" + esc(k[0]) + "</dt><dd>" + esc(k[1]) + "</dd>"; }).join("") + "</dl>" +
            (mu ? '<a class="tp-mapsph" style="margin-top:10px" href="' + esc(mu) + '" target="_blank" rel="noopener">' + GMAPS + "<span>פתיחה ב-Google Maps</span></a>" : "") + '<button type="button" class="tp-hclose">▴ סגירת הפרטים</button></div></details>';
        }).join("") + "</section>");
    }

    // ---- costs (owner only; never in the public page): paid, missing, vs the cashflow trip key, live spend (Oren 21.11.2026) ----
    var C = t.costs;
    if (own && C && Array.isArray(C.items) && C.items.length) {
      var nis = function (v) { return "₪" + Math.round(+v || 0).toLocaleString("en-US"); };
      var sum = function (f) { return C.items.filter(f).reduce(function (a, i) { return a + (+i.ils || 0); }, 0); };
      var KL = (C.key && C.key.lines) || [], kTot = KL.reduce(function (a, l) { return a + (+l.ils || 0); }, 0);
      var inK = function (i) { return i.line !== "extra" && !i.out; };
      var fIn = sum(inK), fAll = sum(function () { return true; });
      var paid = sum(function (i) { return i.st === "paid"; }), field = sum(function (i) { return i.field; });
      var toPay = sum(function (i) { return i.st === "due" || i.st === "pending" || i.st === "missing"; });
      var pct = kTot ? Math.round((fIn / kTot - 1) * 100) : 0;
      var vk = !kTot ? "" : pct > 5 ? "over" : pct < -5 ? "under" : "on";
      var vtx = vk === "over" ? "מעל המפתח ב-" + nis(fIn - kTot) + " (" + pct + "%)" : vk === "under" ? "מתחת למפתח ב-" + nis(kTot - fIn) + " (" + (-pct) + "%)" : vk ? "בתוך המפתח (" + (pct > 0 ? "+" : "") + pct + "%)" : "";
      var ST = { paid: ["שולם", "g"], due: ["משלמים במקום", ""], pending: ["מחכה לאישור חיוב", "w"], missing: ["חסר", "r"], est: ["הערכה ביעד", "s"] };
      var B = [];
      B.push('<div class="tp-cs3"><div><span>שולם</span><b dir="ltr">' + nis(paid) + '</b></div><div><span>עוד לשלם או להזמין</span><b dir="ltr">' + nis(toPay) + '</b></div><div><span>הוצאות ביעד</span><b dir="ltr">' + nis(field) + "</b></div></div>");
      B.push('<div class="tp-cv v-' + vk + '"><div><span>צפוי בסך הכול</span><b dir="ltr">' + nis(fAll) + "</b></div>" + (kTot ? '<div><span>מול המפתח</span><b>' + esc(vtx) + "</b></div>" : "") + "</div>");
      // line by line against the key
      var lines = KL.map(function (l) {
        var f = sum(function (i) { return i.line === l.k && !i.out; }), d = f - (+l.ils || 0);
        return '<details class="tp-cl"><summary><span class="x">' + esc(l.l) + '</span><span class="n" dir="ltr">' + nis(l.ils) + '</span><span class="n" dir="ltr">' + nis(f) + '</span><span class="n d ' + (d > 50 ? "up" : d < -50 ? "dn" : "") + '" dir="ltr">' + (d > 0 ? "+" : d < 0 ? "−" : "") + nis(Math.abs(d)).replace("₪-", "₪") + "</span></summary><p>" + esc(l.f || "") + "</p></details>";
      }).join("");
      var ext = C.items.filter(function (i) { return i.line === "extra" || i.out; });
      B.push('<div class="tp-card tp-ctab"><div class="tp-clh"><span class="x"></span><span class="n">מפתח</span><span class="n">צפוי</span><span class="n">הפרש</span></div>' + lines +
        '<div class="tp-clt"><span class="x">בתוך המפתח</span><span class="n" dir="ltr">' + nis(kTot) + '</span><span class="n" dir="ltr">' + nis(fIn) + '</span><span class="n d ' + (vk === "over" ? "up" : vk === "under" ? "dn" : "") + '" dir="ltr">' + (fIn >= kTot ? "+" : "−") + nis(Math.abs(fIn - kTot)) + "</span></div>" +
        (ext.length ? '<div class="tp-cle"><span class="x">מחוץ למפתח: ' + esc(ext.map(function (i) { return i.l.replace(/ \(.*\)$/, ""); }).join(", ")) + '</span><span class="n" dir="ltr">' + nis(ext.reduce(function (a, i) { return a + (+i.ils || 0); }, 0)) + "</span></div>" : "") +
        (C.key && C.key.alt ? '<div class="tp-cle"><span class="x">' + esc(C.key.alt.h) + ": מפתח " + nis(C.key.alt.ils) + '</span><span class="n" dir="ltr">' + ((fIn - C.key.alt.ils) >= 0 ? "+" : "−") + Math.abs(Math.round((fIn / C.key.alt.ils - 1) * 100)) + "%</span></div>" : "") + "</div>");
      // every component with its state
      B.push('<div class="tp-card tp-cits">' + C.items.map(function (i) {
        var s = ST[i.st] || ST.est, tx = i.tx && i.tx.d ? " · חויב ב-" + dShort(i.tx.d) : "";
        return '<details class="tp-ci"><summary><span class="tp-pill ' + s[1] + '">' + esc(s[0]) + '</span><span class="x">' + esc(i.l) + '</span><span class="n" dir="ltr">' + nis(i.ils) + "</span></summary><p>" + esc((i.s || "") + tx) + "</p></details>";
      }).join("") + "</div>");
      // live: card charges abroad during the trip vs the field budget
      var L = C.live, fr = String(t.from || "");
      if (ph.k === "pre" || !L) {
        B.push('<div class="tp-clive">' + ic("cash", "e") + "<div><b>מעקב תוך כדי הטיול</b><span>מ-" + esc(dShort(fr)) + ", כל חיוב באשראי בחו״ל בימי הטיול נכנס לכאן לבד (פעם בשעה) מול תקציב היעד של " + esc(nis(field)) + ". מה ששולם מראש לא נספר פעמיים.</span></div></div>");
      } else {
        var ndays = Math.max(1, Math.round((ymd(t.to) - ymd(t.from)) / DAY) + 1), dn = ph.k === "trip" ? ph.n : ndays;
        var exp = Math.round(field * dn / ndays), sp = +L.total || 0, ok = sp <= exp;
        var w = field ? Math.min(100, Math.round(sp / field * 100)) : 0, we = field ? Math.min(100, Math.round(exp / field * 100)) : 0;
        var KN = { food: "אוכל", transport: "תחבורה", shopping: "קניות", attractions: "אטרקציות", other: "אחר" };
        B.push('<div class="tp-clive on ' + (ok ? "ok" : "bad") + '"><div class="h"><b>' + (ph.k === "trip" ? "עד עכשיו בטיול" : "בפועל בטיול") + '</b><span dir="ltr">' + nis(sp) + " / " + nis(field) + "</span></div>" +
          '<div class="bar"><i style="width:' + w + '%"></i><u style="inset-inline-start:' + we + '%"></u></div>' +
          "<p>" + esc(ok ? (ph.k === "trip" ? "בתקציב: עד יום " + dn + " צפוי עד " + nis(exp) + "." : "נשארתם בתקציב היעד.") : "מעל הקצב: עד יום " + dn + " צפוי עד " + nis(exp) + ", יצא " + nis(sp) + ".") + "</p>" +
          '<div class="by">' + Object.keys(L.by || {}).map(function (k) { return "<span>" + esc(KN[k] || k) + ' <b dir="ltr">' + nis(L.by[k]) + "</b></span>"; }).join("") + "</div>" +
          ((L.last || []).length ? '<details class="tp-cl"><summary><span class="x">' + L.n + " חיובים, האחרונים</span></summary>" + L.last.map(function (x) { return '<div class="tp-clr"><span>' + esc(dShort(x.d)) + '</span><span class="x" dir="ltr">' + esc(x.m) + '</span><span dir="ltr">' + nis(x.ils) + "</span></div>"; }).join("") + "</details>" : "") +
          '<small>עודכן מהאשראי ' + esc((function () { try { return new Date(L.at).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } })()) + "</small></div>");
      }
      // insights: one line each, tap for the full text
      var cn = Array.isArray(C.notes) ? C.notes : [];
      if (cn.length) B.push('<div class="tp-card tp-cits">' + cn.map(function (n) { return '<details class="tp-ci"><summary>' + ic("bulb") + '<span class="x">' + esc(n.h) + "</span>" + chev() + "</summary><p>" + esc(n.t) + "</p></details>"; }).join("") + "</div>");
      if (C.key) B.push('<p class="tp-csrc">' + esc(C.key.src + ": " + [C.key.region, C.key.season, C.key.style, C.key.pax + " נוסעים", C.key.nights + " לילות"].join(" · ") + (C.fx ? ". שער: $ " + C.fx.USD + ", € " + C.fx.EUR : "")) + "</p>");
      SEC.costs=(sx("cash", "עלויות ותקציב", vk ? esc(vk === "over" ? "מעל המפתח" : vk === "under" ? "מתחת למפתח" : "במפתח") : "", B.join(""), false, '<span class="tp-shs" dir="ltr">' + nis(fAll) + "</span>"));
    }

    // ---- getting around ----
    var mv = Array.isArray(t.moves) ? t.moves : [];
    if (mv.length) {
      SEC.moves=(sx("train", "איך מתניידים", "", '<div class="tp-grid">' +
        mv.map(function (m) { return '<div class="tp-tile' + (m.open ? " open" : "") + (m.full ? " full" : "") + '"><span class="e">' + em(m.e) + "</span><b>" + logos(base, m) + esc(m.h) + "</b><span>" + esc(m.s || "") + "</span>" + gml(m) + "</div>"; }).join("") + "</div>"));
    }


    // ---- flight analysis per option (a trip still being planned, Oren 21.11.2026) ----
    // options[{e, h, sub, venue, q, miss, verdict, sky, fl:[{tag, l, pp, tot, bag, note, kiwi, out:{a, fn, fr, to, dep, arr, dur, sky}, back:{...}}]}]
    var ops = Array.isArray(t.options) ? t.options : [];
    if (ops.length && t.stage === "plan") { // only while still planning: after booking it is history (Oren 21.11.2026)
      var SKY = '<svg class="tp-sky" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.5c-.6 0-1.1-.3-1.4-.8L8.4 17c-.3-.6-.1-1.4.5-1.7.6-.3 1.4-.1 1.7.5l1.4 2.4 1.4-2.4c.3-.6 1.1-.8 1.7-.5.6.3.8 1.1.5 1.7l-2.2 3.7c-.3.5-.8.8-1.4.8zM5.6 14.6c-.5 0-1-.3-1.2-.8-.3-.6 0-1.4.6-1.7L8.6 10c.6-.3 1.4 0 1.7.6.3.6 0 1.4-.6 1.7l-3.6 2.1c-.2.1-.3.2-.5.2zm12.8 0c-.2 0-.4-.1-.6-.2l-3.6-2.1c-.6-.3-.8-1.1-.5-1.7.3-.6 1.1-.8 1.7-.5l3.6 2.1c.6.3.8 1.1.5 1.7-.2.4-.7.7-1.1.7zM12 10.4c-.7 0-1.3-.6-1.3-1.3V4.2c0-.7.6-1.3 1.3-1.3s1.3.6 1.3 1.3v4.9c0 .7-.6 1.3-1.3 1.3z"/></svg>';
      var skyA = function (u, lbl) { u = url(u || ""); return u ? '<a class="tp-skyl" href="' + esc(u) + '" target="_blank" rel="noopener">' + SKY + '<span dir="ltr">' + esc(lbl || "Skyscanner") + "</span></a>" : ""; };
      var leg = function (k, x) {
        if (!x) return "";
        return '<div class="tp-leg"><span class="k">' + esc(k) + '</span><div class="x"><span class="fn"><b><bdi dir="ltr">' + esc(x.fn || "") + "</bdi></b> · " + esc(x.a || "") + "</span>" +
          '<span class="tm"><bdi dir="ltr">' + esc((x.fr || "") + " " + (x.dep || "") + " → " + (x.to || "") + " " + (x.arr || "")) + "</bdi>" + (x.dur ? " · " + esc(x.dur) : "") + "</span>" +
          (x.d ? '<span class="d">' + esc(x.d) + "</span>" : "") + skyA(x.sky, "Skyscanner") + "</div></div>";
      };
      var fcard = function (f) {
        var kw = url(f.kiwi || "");
        return '<div class="tp-fo t-' + esc(f.tag || "alt") + '"><div class="tp-foh"><span class="tp-pill' + (f.tag === "cheap" ? " g" : f.tag === "elal" ? "" : " w") + '">' + esc(f.l || "") + '</span><span class="pr"><b dir="ltr">$' + esc(f.pp) + '</b> לאדם<small dir="ltr">$' + esc(f.tot) + " ל-5</small></span></div>" +
          leg("הלוך", f.out) + leg("חזור", f.back) +
          '<div class="tp-fof">' + (f.bag ? "<span>" + ic("bag") + esc(f.bag) + "</span>" : "") + (f.note ? "<span>" + esc(f.note) + "</span>" : "") +
          (kw ? '<a class="tp-gl" href="' + esc(kw) + '" target="_blank" rel="noopener"><span dir="ltr">Kiwi.com</span></a>' : "") + "</div></div>";
      };
      SEC.ops=(sx(t.options_i || "plane", esc(t.options_h || "ניתוח הטיסות לכל אפשרות"), ops.length + " אפשרויות",
        (t.options_note ? '<div class="tp-tip">' + esc(t.options_note) + "</div>" : "") +
        ops.map(function (op) {
          var lo = (op.fl || []).reduce(function (m, f) { return m == null || +f.pp < m ? +f.pp : m; }, null);
          return '<details class="tp-card tp-plg tp-op"><summary><span class="tp-ope">' + em(op.e || "🎫") + '</span><span class="x"><b>' + esc(op.h) + "</b><span>" + esc(op.sub || "") + "</span></span>" +
            (lo != null ? '<span class="tp-opp" dir="ltr">$' + lo + "</span>" : "") + chev() + '</summary><div class="tp-plb tp-opb">' +
            '<div class="tp-opi">' + (op.venue ? "<span>" + ic("ticket") + esc(op.venue) + "</span>" : "") + (op.miss ? "<span>" + ic("school") + esc(op.miss) + "</span>" : "") + gml(op) + "</div>" +
            (op.fl || []).map(fcard).join("") +
            (op.verdict ? '<p class="tp-opv">' + ic("bulb") + esc(op.verdict) + "</p>" : "") +
            (op.sky ? '<div class="tp-oprt">' + skyA(op.sky, "Skyscanner: הלוך-חזור, ישיר, 5 נוסעים") + "</div>" : "") +
            "</div></details>";
        }).join("")));
    }

    // ---- about the destination (Oren 21.11.2026): Wikipedia + practical facts for whoever got the link ----
    var ds = t.dest || null;
    if (ds && ((ds.wiki && ds.wiki.length) || (ds.facts && ds.facts.length))) {
      var wk = (ds.wiki || []).filter(function (w) { return url(w.u); });
      SEC.dest = sx("globe", esc(ds.h || "על היעד"), "",
        (wk.length ? '<div class="tp-wk">' + wk.map(function (w) { return '<a href="' + esc(url(w.u)) + '" target="_blank" rel="noopener">' + ic("book") + "<b>" + esc(w.n) + "</b><small>Wikipedia</small></a>"; }).join("") + "</div>" : "") +
        ((ds.facts || []).length ? '<div class="tp-dfx">' + ds.facts.map(function (f) { return '<div class="tp-df">' + (f.i ? ic(f.i) : em(f.e)) + "<b>" + esc(f.h) + "</b><span>" + esc(f.s || "") + "</span></div>"; }).join("") + "</div>" : ""));
    }

    // ---- our Google Maps list: one direct link; every place is managed in Google Maps itself (Oren 21.11.2026) ----
    var mp = t.maps || null, lurl = mp && url(mp.url || "");
    var lnm = mp && (mp.name || "הרשימה שלנו"), lsb = mp && (mp.label || "כל המקומות שלנו, ב-Google Maps");
    if (lurl) SEC.places = '<section class="tp-sec"><a class="tp-glist big min" href="' + esc(lurl) + '" target="_blank" rel="noopener"><span class="gmart" aria-hidden="true">' + GMART + '</span><span class="gmb"><b dir="auto">' + esc(lnm) + '</b><span class="gmgo" aria-hidden="true">›</span></span></a></section>';
    else if (mp) SEC.places = '<section class="tp-sec"><div class="tp-glist off">' + GMAPS + '<span class="x"><b>רשימת Google Maps</b><small>' + esc(mp.pending || "תגיע בקרוב") + "</small></span></div></section>";

    // ---- gallery ----
    var phs = Array.isArray(t.photos) ? t.photos : [];
    if (phs.length) SEC.photos = sx("cam", "תמונות", "", '<div class="tp-gal">' + phs.map(function (p) { return '<figure><img src="' + esc(img(base, p.img)) + '" alt="" loading="lazy"><figcaption>' + esc(p.cap) + "</figcaption></figure>"; }).join("") + "</div>");

    // ---- owner: what's left to plan ----
    // links (owner page only; a planned trip keeps its older planning pages here)
    var lk = (Array.isArray(t.links) ? t.links : []).filter(function (l) { return l && url(l.url || ""); });
    if (own && lk.length) SEC.links=(sx("link", "קישורים", String(lk.length), '<div class="tp-grid">' + lk.map(function (l) { return '<a class="tp-tile full tp-lk" href="' + esc(url(l.url)) + '" target="_blank" rel="noopener"><b>' + esc(l.label || "קישור") + "</b>" + (l.s ? "<span>" + esc(l.s) + "</span>" : "") + "</a>"; }).join("") + "</div>"));
    if (own && Array.isArray(t.gaps) && t.gaps.length) SEC.gaps=(sx("bulb", "נותר עוד לתכנן", "רק אצלך", '<div class="tp-gaps" data-gaps></div>'));

    // ---- 🎒 gear & preparations: what we bought for the trip + a packing list per person (Oren 21.11.2026) ----
    var gear = (Array.isArray(t.gear) ? t.gear : []).filter(function (g) { return g && g.h; });
    var ppl = t.pack && Array.isArray(t.pack.people) ? t.pack.people.filter(function (p) { return p && p.id; }) : [];
    // ---- 🛡️ free travel-insurance check (Oren 8.12.2026, EVERY trip abroad, work or private, short ones too) ----
    // t.ins = {st: check|free|paid|na, note} ; default (no field) = check. Owner view only. free = Cal card gives 5 free days per trip.
    var insB = "", insBadge = "";
    if (own && ((t.flights || []).length || t.ins)) {
      var I = t.ins && typeof t.ins === "object" ? t.ins : {}, ist = I.st || "check", idone = ist !== "check";
      var ihead = { check: "לבדוק ביטוח נסיעות חינם", free: "ביטוח חינם סודר", paid: "ביטוח בתשלום סודר", na: "ביטוח לא נדרש" }[ist] || "לבדוק ביטוח נסיעות חינם";
      var isub = I.note || (idone ? "" : "לפני שמשלמים על פוליסה: כרטיס אשראי שנותן ביטוח חינם לנסיעה (כאל: עד 5 ימים לנסיעה, גם קצרה). כל נוסע בכרטיס שלו. חוסך הרבה כסף, במיוחד בנסיעות קצרות.");
      insB = '<div class="tp-sub">' + ic("shield") + "<b>ביטוח נסיעות</b><small>" + (idone ? "סודר" : "לבדוק לפני שקונים") + "</small></div>" +
        '<div class="tp-gear"><div class="tp-gr' + (idone ? " got" : "") + '"><div class="x"><b>' + esc(ihead) + "</b>" + (isub ? "<span>" + esc(isub) + "</span>" : "") +
        (idone ? "" : '<div class="m"><a class="tp-pill" href="https://www.cal-online.co.il/goingabroad/abroad-benefits/insurance/" target="_blank" rel="noopener">כאל: ביטוח חינם</a></div>') +
        '</div><span class="gck" aria-hidden="true">' + ic("check") + "</span></div></div>";
      insBadge = idone ? "" : "ביטוח לבדוק";
    }
    if (gear.length || ppl.length || insB) {
      var GB = [], waN = String((t.pack && t.pack.wa) || "").replace(/\D/g, "");
      if (gear.length) {
        var gtot = own ? gear.reduce(function (a, g) { return a + (+g.price || 0) * (g.ccy && g.ccy !== "₪" ? 0 : 1); }, 0) : 0;
        GB.push('<div class="tp-sub">' + ic("gift") + "<b>" + esc(t.gear_h || "קנינו לטיול") + "</b><small>" + (gtot ? '<span dir="ltr">₪' + gtot.toFixed(2).replace(/\.00$/, "") + "</span> · " : "") + gear.length + "</small></div>");
        GB.push('<div class="tp-gear">' + gear.map(function (g) { return gearRow(g, own); }).join("") + "</div>");
      }
      if (ppl.length) {
        var mine = ppl.filter(function (p) { return p.self; }), rest = ppl.filter(function (p) { return !p.self; });
        GB.push('<div class="tp-sub">' + ic("list") + "<b>רשימות ציוד</b><small>לכל אחד רשימה משלו</small></div>");
        GB.push('<div class="tp-pps">' + rest.concat(mine).map(function (p) { return packRow(p, t, own, waN); }).join("") + "</div>");
      }
      var pc = ppl.reduce(function (a, p) { var c = packCount(p); a.n += c.n; a.d += c.d; return a; }, { n: 0, d: 0 });
      if (insB) GB.unshift(insB);
      var gIn = gear.filter(function (g) { return !gotIt(g); }).length;
      SEC.prep = sx("bag", "ציוד והכנות", esc(insBadge || (gIn ? gIn + " ממתינים" : gear.length && !pc.n ? "הכול הגיע ✓" : pc.n ? pc.d + "/" + pc.n + " מוכן" : "")), GB.join(""));
    }

    // ---- share card (Oren 7.12.2026): whoever got the link can pass the trip on ----
    if (o.mode !== "edit" && !own) {
      SEC.share = '<section class="tp-sec tp-shr"><div class="tp-sh">' + ic("heart", "e") + '<h2>רוצים לשתף?</h2></div><div class="tp-shb"><button type="button" class="tp-shbtn" data-share="1">' + ic("share") + '<span>שיתוף</span></button><button type="button" class="tp-shbtn" data-copy="1">' + ic("copy") + '<span data-cl>העתקת קישור</span></button></div></section>';
    }
    // ---- WhatsApp to the owner (view) ----
    var wa = String(o.wa || "").replace(/\D/g, "");
    if (wa && o.mode !== "edit") {
      var txt = (t.wa_text || ("היי, ראיתי את הדף של הטיול \"" + (t.title || "") + "\" ויש לי המלצה: "));
      SEC.wa=('<a class="tp-wa" href="https://wa.me/' + wa + "?text=" + encodeURIComponent(txt) + '" target="_blank" rel="noopener"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.6 14.6 0 0 0 5.6 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.2-.6-.4z"/></svg><span>' +
        esc(t.wa_label || "תוספות, הערות, תכנונים נוספים? שלחו בוואטסאפ!") + "<small>" + esc(t.wa_sub || "מסעדה, מקום, טיפ או תמונה") + "</small></span></a>");
    }
    // ---- the Google Maps list always sits right under the hotels (Oren 21.11.2026)
    // ---- order by mode (Oren 21.11.2026): planning = anticipation (flights, hotel, the destination first); trip = what happens today first ----
    var REST = ["moves", "prep", "music", "photos", "map", "ops", "costs", "dest", "links", "gaps", "deck"];
    SEC.sos = sosSection(t, own, base);
    SEC.local = localSection(t, own);
    var ORD;
    if (dyn && J.started && !J.over) {
      // in the middle of the trip (Oren 7.12.2026, a general SQ rule for every trip): what matters now leads. The Google Maps list and the days lead
      // most of the vacation; a flight within 24h or a hotel about to start jumps to the top; flights already flown and past hotels are gone.
      ORD = [].concat(J.flightSoon ? ["flights"] : [], J.hotelTop ? ["hotels"] : [], ["places", "local", "days", "hotels", "flights"], REST);
    } else if (dyn && J.over) ORD = ["days", "places", "local", "hotels", "flights"].concat(REST);
    else if (ph.k === "pre" || t.stage === "plan" || (dyn && !J.started)) ORD = ["flights", "hotels", "places", "local", "prep", "music", "days", "moves", "photos", "map", "ops", "costs", "dest", "links", "gaps", "deck"];
    else ORD = ["days", "hotels", "places", "local", "flights", "moves", "prep", "music", "photos", "map", "ops", "costs", "dest", "links", "gaps", "deck"];
    var seen = {}; ORD = ORD.filter(function (k) { return seen[k] ? 0 : (seen[k] = 1); });
    ORD.concat(["notesLow", "share", "wa", "sos"]).forEach(function (k) { if (SEC[k]) H.push(SEC[k]); });
    var sqf = /^Side Quests/i.test(t.foot || "");
    H.push('<div class="tp-foot">' + (sqf ? '<span class="tp-sqf"><img src="' + esc(img(base, "sq-logo.png")) + '" alt="" width="22" height="22">' + esc(t.foot) + "</span>" : esc(t.foot || "נבנה באהבה לטיול הזה") + '<div class="tp-credit">Side Quests</div>') + "</div></div>");
    // a re-render (e.g. after a list change) keeps what was open and the add box in focus
    var wasOpen = [].map.call(root.querySelectorAll("details[open][data-k]"), function (d) { return d.getAttribute("data-k"); });
    var ae = document.activeElement, fk = ae && root.contains(ae) && ae.closest(".tp-pa") ? ae.closest(".tp-pp").getAttribute("data-k") : "";
    root.innerHTML = H.join("");
    // "next event" line: its own small line under the take-off countdown, not part of the flight row (Oren 7.12.2026)
    if (NM_HTML) {
      var slot = root.querySelector(".tp-nmslot");
      if (slot) slot.innerHTML = NM_HTML;
      else { var fb = root.querySelector("details.tp-bp"); if (fb && fb.parentNode) { var dv = document.createElement("div"); dv.className = "tp-nmslot"; dv.innerHTML = NM_HTML; fb.parentNode.insertBefore(dv, fb); } }
    }
    wasOpen.forEach(function (k) { var d = root.querySelector('details[data-k="' + k.replace(/["\\]/g, "") + '"]'); if (d) d.open = true; });
    if (fk) { var fi = root.querySelector('details[data-k="' + fk.replace(/["\\]/g, "") + '"] .tp-pa input'); if (fi) fi.focus({ preventScroll: true }); }
    packWire(root, t, o);
    gearWire(root, t, o);
    root.querySelectorAll("[data-share]").forEach(function (b) { b.onclick = function () { var u = location.href.split("#")[0], tt = t.title || document.title; if (navigator.share) navigator.share({ title: tt, url: u }).catch(function () {}); else window.open("https://wa.me/?text=" + encodeURIComponent(tt + " " + u), "_blank", "noopener"); }; });
    root.querySelectorAll("[data-copy]").forEach(function (b) { b.onclick = function () { var u = location.href.split("#")[0], l = b.querySelector("[data-cl]"), done = function () { l.textContent = "הועתק ✓"; setTimeout(function () { l.textContent = "העתקת קישור"; }, 1800); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, done); else { var x = document.createElement("textarea"); x.value = u; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); } catch (e) {} x.remove(); done(); } }; });
    var cdb = root.querySelector(".tp-cdg");
    if (cdb) {
      var cdq = {}; cdb.querySelectorAll("[data-cd]").forEach(function (b) { cdq[b.getAttribute("data-cd")] = b; });
      var tick = function () {
        if (!root.isConnected || !cdb.isConnected) { clearInterval(root._cdT); root._cdT = 0; return; }
        var r = Math.max(0, Math.floor((cdAt - Date.now()) / 1000)), p2 = function (v) { return (v < 10 ? "0" : "") + v; };
        cdq.d.textContent = String(Math.floor(r / 86400)); cdq.h.textContent = p2(Math.floor(r % 86400 / 3600)); cdq.m.textContent = p2(Math.floor(r % 3600 / 60)); cdq.s.textContent = p2(r % 60);
      };
      tick(); root._cdT = setInterval(tick, 1000);
    }

    // live ticking of the labelled countdowns; at zero the ticket is redrawn so the next milestone takes over
    if (root._wfT) { clearInterval(root._wfT); root._wfT = 0; }
    var wfEls = root.querySelectorAll("[data-wfcd]");
    if (wfEls.length && !isNaN(nowMs)) {
      var rT0 = Date.now(), wfTick = function () {
        if (!root.isConnected) { clearInterval(root._wfT); root._wfT = 0; return; }
        var cur = rNow + (Date.now() - rT0);
        for (var i = 0; i < wfEls.length; i++) {
          var d = +wfEls[i].getAttribute("data-wfcd") - cur;
          if (d <= 0) { clearInterval(root._wfT); root._wfT = 0; try { render(root, t, o); } catch (e) {} return; }
          var v = cdFmt(d); if (wfEls[i].textContent !== v) wfEls[i].textContent = v;
        }
      };
      root._wfT = setInterval(wfTick, 1000);
    }

    var wxb = root.querySelector("[data-wxt]"), wxp = root.querySelector("[data-wxp]");
    if (wxb && wxp) wxb.onclick = function () { var on = !wxp.classList.contains("on"); wxp.classList.toggle("on", on); wxb.setAttribute("aria-expanded", on ? "true" : "false"); wxb.classList.toggle("on", on); };
    if (wxb && wxp && wx.length) wxLive(root, t, ph, wx, wxb, wxp);
    root.querySelectorAll("[data-sp]").forEach(function (a) {
      a.onclick = function (ev) {
        // the app first (spotify:playlist:<id>); if the page is still visible after a moment, the web player opens
        ev.preventDefault();
        var id = a.getAttribute("data-sp"), web = a.href, gone = false;
        var hid = function () { if (document.hidden) gone = true; };
        document.addEventListener("visibilitychange", hid);
        try { (window.top || window).location.href = "spotify:playlist:" + id; } catch (e) { location.href = "spotify:playlist:" + id; }
        setTimeout(function () { document.removeEventListener("visibilitychange", hid); if (!gone && !document.hidden) window.open(web, "_blank", "noopener"); }, 1400);
      };
    });
    // hotel details = a drawer: the summary toggles, and a close button at the bottom (Oren 21.11.2026)
    root.querySelectorAll(".tp-hclose").forEach(function (b) { b.onclick = function () { var d = b.closest("details"); if (!d) return; var sm = d.querySelector("summary"), y0 = sm.getBoundingClientRect().top; d.open = false; var y1 = sm.getBoundingClientRect().top; if (y1 < 0 || y1 !== y0) sm.scrollIntoView({ block: "nearest" }); }; });
    if (dk.length) root.querySelectorAll("[data-dk]").forEach(function (b) { b.onclick = function () { deckOpen(dk.map(function (x) { return { src: img(base, x.img), cap: x.cap || "" }; }), +b.getAttribute("data-dk") || 0, t.deck.h || ""); }; });
    if (own && o.slot) { var sl = root.querySelector('[data-slot="hero"]'); if (sl) o.slot(sl, "hero"); }
    if (own && o.gaps) { var g = root.querySelector("[data-gaps]"); if (g) o.gaps(g); }
  }

  // full-screen viewer: fixed height, close always visible, swipe (scroll-snap) + arrows + keys; the buttons never move
  function deckOpen(sl, at, title) {
    var ov = document.createElement("div"); ov.className = "tp-dkv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", title);
    ov.innerHTML = '<div class="tp-dkt"><button type="button" class="c" aria-label="סגירה">✕</button><b>' + esc(title) + '</b><span class="i" dir="ltr"></span></div>' +
      '<div class="tp-dks">' + sl.map(function (x) { return '<figure><img src="' + esc(x.src) + '" alt="">' + (x.cap ? "<figcaption>" + esc(x.cap) + "</figcaption>" : "") + "</figure>"; }).join("") + "</div>" +
      '<div class="tp-dkb"><button type="button" class="p" aria-label="הקודם">→</button><span class="d">' + sl.map(function () { return "<i></i>"; }).join("") + '</span><button type="button" class="nx" aria-label="הבא">←</button></div>';
    document.body.appendChild(ov); var keep = document.body.style.overflow; document.body.style.overflow = "hidden";
    var sc = ov.querySelector(".tp-dks"), ind = ov.querySelector(".i"), dots = ov.querySelectorAll(".d i");
    var cur = function () { return Math.round(Math.abs(sc.scrollLeft) / (sc.clientWidth || 1)); };
    var paint = function () { var k = cur(); ind.textContent = (k + 1) + " / " + sl.length; dots.forEach(function (d, j) { d.className = j === k ? "on" : ""; }); };
    var rtl = getComputedStyle(sc).direction === "rtl";
    var go = function (k, now) { k = Math.max(0, Math.min(sl.length - 1, k)); sc.scrollTo({ left: (rtl ? -1 : 1) * k * sc.clientWidth, behavior: now ? "auto" : "smooth" }); };
    var close = function () { document.removeEventListener("keydown", key); document.body.style.overflow = keep; ov.remove(); };
    var key = function (e) { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(cur() + 1); else if (e.key === "ArrowRight") go(cur() - 1); };
    document.addEventListener("keydown", key);
    ov.querySelector(".c").onclick = close; ov.querySelector(".p").onclick = function () { go(cur() - 1); }; ov.querySelector(".nx").onclick = function () { go(cur() + 1); };
    sc.addEventListener("scroll", paint, { passive: true });
    requestAnimationFrame(function () { if (at) go(at, 1); paint(); });
  }

  window.TripView = { render: render, phase: phase, esc: esc, packApply: packApply };
})();
