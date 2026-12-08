// הדף הציבורי של טיול. קורא רק לפונקציה sq_trip_public עם הטוקן מהלינק (?t=). בלי טוקן תקין = כלום.
(function () {
  var URL_ = "https://emgtyfksnofzzlutngbf.supabase.co/rest/v1/rpc/sq_trip_public";
  var ANON = "sb_publishable_Pa6-CuUavcT0rpD8ei_cxA_8oZ-Ykku";
  var app = document.getElementById("app");
  var tok = new URLSearchParams(location.search).get("t") || "";
  function msg(e, t) { app.innerHTML = '<div class="msg"><b>' + e + "</b>" + t + "</div>"; }
  if (!/^[A-Za-z0-9_-]{24,64}$/.test(tok)) { msg("🔒", "הלינק לא שלם. בקשו מאורן את הלינק המלא."); return; }
  var CK = "trips_c_" + tok.slice(0, 8);
  function show(j) {
    var t = j.trip; document.title = (t.flag ? t.flag + " " : "") + (t.title || "הטיול שלנו");
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc && t.theme && t.theme.c1) tc.content = t.theme.c1;
    TripView.render(app, t, { mode: "view", img: document.documentElement.getAttribute("data-img") || "img/", gfx: j.gfx || {}, wa: t.wa, rm: !!window.TripPush, onPack: function (op) { return pack(j, op); }, onGear: function (op) { return gear(j, op); } });
    var rb = app.querySelector("[data-rm]"); if (rb && window.TripPush) TripPush.mount(rb, { tok: tok, rpc: URL_.replace("sq_trip_public", "sq_trip_push"), anon: ANON, vapid: "BG4jnuAYF7dwLbC_NQAdtdlaVWLk3TKpS0E221Y3J9KrhkspmnMokjUUQwt3gCnsID8dmwCCiCjCGM94qoDCPEQ" });
  }
  // a manifest built here, so a page saved to the home screen opens THIS link (the token lives only on the device, never in the repo) and can receive push
  (function () {
    try {
      var base = new URL("../", location.href).href.replace(/trips\/.*$/, "trips/");
      var man = { name: document.title || "הטיול", short_name: "הטיול", start_url: location.href, scope: base, display: "standalone", background_color: "#fbf7ef", theme_color: "#8a1c2b", lang: "he", dir: "rtl",
        icons: [{ src: new URL("icon-512.png", location.href).href, sizes: "512x512", type: "image/png" }, { src: new URL("icon-180.png", location.href).href, sizes: "180x180", type: "image/png" }] };
      var l = document.querySelector('link[rel="manifest"]') || document.head.appendChild(Object.assign(document.createElement("link"), { rel: "manifest" }));
      l.href = "data:application/manifest+json," + encodeURIComponent(JSON.stringify(man));
    } catch (e) {}
  })();
  // packing lists: everyone with the link adds and ticks (sq_trip_pack touches only trip.pack of this shared trip)
  function pack(j, op) {
    return fetch(URL_.replace("sq_trip_public", "sq_trip_pack"), { method: "POST", headers: { "Content-Type": "application/json", apikey: ANON }, body: JSON.stringify({ p_token: tok, p_op: op }), referrerPolicy: "no-referrer" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (pk) { if (!pk || !pk.people) throw new Error("no"); j.trip.pack = pk; try { localStorage.setItem(CK, JSON.stringify(j)); } catch (e) {} return pk; });
  }
  // gear: tap a product = arrived / waiting (sq_trip_gear touches only trip.gear[].arr/st of this shared trip)
  function gear(j, op) {
    return fetch(URL_.replace("sq_trip_public", "sq_trip_gear"), { method: "POST", headers: { "Content-Type": "application/json", apikey: ANON }, body: JSON.stringify({ p_token: tok, p_op: op }), referrerPolicy: "no-referrer" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (ok) { if (ok !== true) throw new Error("no"); try { localStorage.setItem(CK, JSON.stringify(j)); } catch (e) {} return ok; });
  }
  // a page saved to the home screen may keep an old copy of this HTML: when the server's page names a newer trip-view.js, reload once (Oren 7.12.2026)
  function fresh() {
    var cur = (document.querySelector('script[src*="trip-view.js"]') || {}).src || "", m = /trip-view\.js\?v=(\d+)/.exec(cur); if (!m) return;
    fetch(location.pathname, { cache: "no-store", referrerPolicy: "no-referrer" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (h) {
      var n = /trip-view\.js\?v=(\d+)/.exec(h); if (!n || +n[1] <= +m[1]) return;
      var last = +(sessionStorage.getItem("trips_fresh") || 0); if (Date.now() - last < 60000) return;
      sessionStorage.setItem("trips_fresh", String(Date.now())); location.reload();
    }).catch(function () {});
  }
  fresh(); document.addEventListener("visibilitychange", function () { if (!document.hidden) fresh(); });
  var cached = null; try { cached = JSON.parse(localStorage.getItem(CK) || "null"); } catch (e) {}
  if (cached && cached.trip) show(cached);
  fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json", apikey: ANON }, body: JSON.stringify({ p_token: tok }), referrerPolicy: "no-referrer" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.trip) { try { localStorage.removeItem(CK); } catch (e) {} msg("🔒", "הדף הזה לא זמין כרגע."); return; }
      try { localStorage.setItem(CK, JSON.stringify(j)); } catch (e) {}
      show(j);
    }, function () { if (!cached) msg("📡", "אין חיבור. נסו שוב בעוד רגע."); });
})();
