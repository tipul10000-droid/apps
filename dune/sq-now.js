/* 25.94 (Oren 28.11.2026, dynamic view stage 3): one shared "now" for every Side Quests page.
   The app and every dashboard ask the same question the same way: what moment is it for Oren?
   SQNow.get() -> {iso, dow (0 = Sunday), dom, h, min (minutes since 00:00, Israel time), part, tags[], abroad, win}
   tags (a page opens what belongs to the moment, see data-now in sq-calm.js):
     morning 05:00-11:00 · noon 11:00-15:00 · afternoon 15:00-18:30 · evening 18:30-23:30 · night 23:30-05:00
     workday (Sun-Thu) · atwork (Sun-Thu 08:30-18:30, not abroad) · home (not at work, not abroad) · abroad
     weekend (Fri 13:00 - Sat night) · friam (Fri until 13:00) · suneve (Sat 18:00 - Sun night: the week ahead) · schoolam (Sun-Fri 06:30-08:30)
     meal (07:00-09:00, 12:00-14:00, 19:00-21:00) · som (day 1-5 of the month) · bill (day 8-11) · eom (day 25+)
   The app (index.html) knows more than the clock (abroad mode, the chosen time window) and shares it through localStorage
   sq_now_ctx {abroad, win, at}; a dashboard reads it for 6 hours. Computed when asked, never on a timer: a page only changes
   on open or on coming back to it. Testing: ?now=2026-11-17T21:45 on any page. */
(function(){
  if(window.SQNow)return;
  var fixed=null;try{var m=/[?&]now=([^&#]+)/.exec(location.search);if(m){var d=new Date(decodeURIComponent(m[1]));if(!isNaN(d))fixed=d;}}catch(e){}
  function il(d){var o={};try{new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Jerusalem",hourCycle:"h23",weekday:"short",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(d).forEach(function(p){o[p.type]=p.value;});}
    catch(e){return {iso:d.toISOString().slice(0,10),dow:d.getDay(),dom:d.getDate(),h:d.getHours(),min:d.getHours()*60+d.getMinutes()};}
    var h=Number(o.hour)%24;return {iso:o.year+"-"+o.month+"-"+o.day,dow:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(o.weekday),dom:Number(o.day),h:h,min:h*60+Number(o.minute)};}
  function shared(){try{var c=JSON.parse(localStorage.getItem("sq_now_ctx")||"null");if(c&&Date.now()-(c.at||0)<6*3600e3)return c;}catch(e){}return null;}
  function get(o){o=o||{};var n=il(o.at||fixed||new Date()),c=o.ctx||shared()||{},t=[],m=n.min,d=n.dow;
    n.part=m<300||m>=1410?"night":m<660?"morning":m<900?"noon":m<1110?"afternoon":"evening";t.push(n.part);
    n.abroad=!!c.abroad;n.win=c.win||"";
    if(d<=4)t.push("workday");
    if(n.abroad)t.push("abroad");else if(d<=4&&m>=510&&m<1110)t.push("atwork");else t.push("home");
    if((d===5&&m>=780)||d===6)t.push("weekend");
    if(d===5&&m<780)t.push("friam");
    if((d===6&&m>=1080)||(d===0&&m>=1080))t.push("suneve");
    if(d!==6&&m>=390&&m<510)t.push("schoolam");
    if((m>=420&&m<540)||(m>=720&&m<840)||(m>=1140&&m<1260))t.push("meal");
    if(n.dom<=5)t.push("som");if(n.dom>=8&&n.dom<=11)t.push("bill");if(n.dom>=25)t.push("eom");
    n.tags=t;return n;}
  // is("evening weekend") = any of them is true now; "atwork+noon" = both
  function is(q,o){var n=get(o);return String(q||"").split(/[\s,]+/).filter(Boolean).some(function(k){return k.split("+").every(function(x){return n.tags.indexOf(x)>=0;});});}
  // days from today (Israel) to a date "YYYY-MM-DD": 0 = today, negative = passed
  function days(iso,o){if(!iso)return null;var a=Date.parse(String(iso).slice(0,10)+"T00:00:00Z"),b=Date.parse(get(o).iso+"T00:00:00Z");return isNaN(a)?null:Math.round((a-b)/864e5);}
  function share(c){try{var p=shared()||{};if(p.abroad===!!c.abroad&&p.win===(c.win||"")&&Date.now()-(p.at||0)<3600e3)return;localStorage.setItem("sq_now_ctx",JSON.stringify({abroad:!!c.abroad,win:c.win||"",at:Date.now()}));}catch(e){}}
  window.SQNow={get:get,is:is,days:days,share:share};
})();
