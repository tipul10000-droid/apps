// Trip reminders toggle on the shared page (Oren 7.12.2026). TripPush.mount(btn, {tok, rpc, anon, vapid}).
// Needs the page saved to the home screen (iPhone): then a Web Push subscription is registered for THIS trip only (sq_trip_push).
(function () {
  var KEY = "", SW = (document.currentScript && document.currentScript.src || "").replace(/push\.js.*$/, "sw.js");
  function b64u(s) { var p = "=".repeat((4 - s.length % 4) % 4), b = (s + p).replace(/-/g, "+").replace(/_/g, "/"), r = atob(b), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function standalone() { return window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches); }
  function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function modal(title, body) {
    var o = document.createElement("div"); o.className = "tp-rmo";
    o.innerHTML = '<div class="tp-rmm" role="dialog"><b></b><p></p><button type="button">הבנתי</button></div>';
    o.querySelector("b").textContent = title; o.querySelector("p").textContent = body;
    o.addEventListener("click", function (e) { if (e.target === o || e.target.tagName === "BUTTON") o.remove(); });
    document.body.appendChild(o);
  }
  function call(c, sub, on) {
    return fetch(c.rpc, { method: "POST", headers: { "Content-Type": "application/json", apikey: c.anon }, body: JSON.stringify({ p_token: c.tok, p_sub: sub, p_on: on }), referrerPolicy: "no-referrer" }).then(function (r) { return r.ok ? r.json() : null; });
  }
  function mount(btn, c) {
    KEY = "trips_rm_" + c.tok.slice(0, 8);
    var on = localStorage.getItem(KEY) === "1";
    function paint() { btn.hidden = false; btn.classList.toggle("on", on); btn.querySelector("span").textContent = on ? "תזכורות: כן" : "תזכורות: לא"; btn.setAttribute("aria-pressed", on ? "true" : "false"); }
    paint();
    function setOn(v) { on = v; try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {} paint(); }
    btn.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (on) {
        navigator.serviceWorker.getRegistration().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (s) {
          if (s) { call(c, s.toJSON(), false); s.unsubscribe(); }
          setOn(false);
        }).catch(function () { setOn(false); });
        return;
      }
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || (isIOS() && !standalone())) {
        modal("כדי לקבל תזכורות", isIOS() ? "שומרים את הדף למסך הבית: בספארי לוחצים על כפתור השיתוף ובוחרים \"הוספה למסך הבית\", ופותחים את הדף מהאייקון. אחר כך לוחצים כאן שוב." : "הדפדפן הזה לא תומך בהתראות. אפשר לפתוח את הדף בדפדפן אחר או לשמור אותו למסך הבית.");
        return;
      }
      Notification.requestPermission().then(function (p) {
        if (p !== "granted") { modal("ההתראות חסומות", "אפשר לאשר אותן בהגדרות של המכשיר, ואז ללחוץ כאן שוב."); return null; }
        return navigator.serviceWorker.register(SW).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
          return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(c.vapid) }); });
        }).then(function (s) { return call(c, s.toJSON(), true); }).then(function (r) { if (r && r.ok) setOn(true); else modal("לא הצלחנו להפעיל", "נסו שוב בעוד רגע."); });
      }).catch(function () { modal("לא הצלחנו להפעיל", "נסו שוב בעוד רגע."); });
    });
  }
  window.TripPush = { mount: mount };
})();
