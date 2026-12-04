// צליל מצחיק ושונה לכל סקווישי (אורן 6.11.2026): כל מזהה = צליל אחר לגמרי, בלי חזרות (WebAudio), ובערבוב גם צלילים מוקלטים (sqfx, למטה).
// דני: peach cat avo(הפלוץ היחיד) panda donut mochi + s_kimbap s_tteok s_bingsu s_dalgona s_melona s_choco + אולטרה u_ramyeon u_hotteok u_bungeo u_corndog u_mandu u_banana
// דני (אורן 14.11.2026): רק הצלילים המצוירים החמודים המקוריים, בלי ההקלטות מהאינטרנט (ממים, גרעפסים, פלוצים). גם לאולטרה שלה יש צליל מצויר משלה.
// דני חיזוק מתמטיקה: dm_pepero dm_boba dm_hoppang dm_yakult dm_gyeran dm_injeolmi
// דני הכתבה 2 (הבית של הלהקה, 19.11.2026): dh_towel dh_mug dh_spoon dh_soap dh_fridge dh_fork dh_plate dh_drawer dh_dishes dh_brush dh_bath dh_stove
// דני תנ״ך (יהושע × סטריי קידס, 19.11.2026): tn_chan tn_spies tn_felix tn_seungmin tn_changbin tn_hyunjin
// ליה: rocket pizza ufo moon toast comet + s_sun s_saturn s_alien s_taco s_galaxy s_sushi + חרקי חלל bg_lady bg_bee bg_ant bg_fire bg_fly bg_queen + מסע בין הכוכבים mt_cheese mt_shake mt_cookie mt_egg mt_jelly mt_berry
// פרס מאמץ מההורים (14.11.2026): ef_l_* ליה, ef_d_* דני, ef_v_* לביא, ef_s_* שילה. תמיד הצליל המצויר שלהם.
// לביא ושילה (9.11.2026; שילה = כלי עבודה מ-10.11): lv_* ו-sh_* (18 לכל אחד, כולל האולטרה). כולם תמיד מנגנים רק את הצליל המצויר שלהם, בלי ההקלטות מהאינטרנט (אורן 11.11.2026).
// שימוש: <script src="../../sqsound.js"></script>  SqSound.play(id, muted)
(function(){
  var AC=null;
  function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state!=='running'&&AC.state!=='closed')AC.resume();return AC}
  // מתנד עם מסלול תדר, מעטפת, פילטר וויברטו
  function osc(type,t0,d,pts,vol,lp,lfo,q){var a=AC,T=a.currentTime+t0,o=a.createOscillator(),g=a.createGain();o.type=type;
    o.frequency.setValueAtTime(pts[0][1],T);for(var i=1;i<pts.length;i++)o.frequency.linearRampToValueAtTime(pts[i][1],T+pts[i][0]*d);
    if(lfo){var l=a.createOscillator(),lg=a.createGain();l.type=lfo[2]||'sine';l.frequency.value=lfo[0];lg.gain.value=lfo[1];l.connect(lg);lg.connect(o.frequency);l.start(T);l.stop(T+d+.05)}
    g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+.012);g.gain.setValueAtTime(vol,T+d*.75);g.gain.linearRampToValueAtTime(0,T+d);
    var n=o;if(lp){var f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;if(q)f.Q.value=q;o.connect(f);n=f}n.connect(g);g.connect(a.destination);o.start(T);o.stop(T+d+.03)}
  // רעש (פלוץ, קראנץ׳, ששש) עם פילטר שזז
  function noise(t0,d,vol,type,f0,f1,q,am){var a=AC,T=a.currentTime+t0,b=a.createBuffer(1,Math.ceil(a.sampleRate*d),a.sampleRate),x=b.getChannelData(0);for(var i=0;i<x.length;i++)x[i]=Math.random()*2-1;
    var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type=type||'lowpass';f.frequency.setValueAtTime(f0,T);f.frequency.linearRampToValueAtTime(f1||f0,T+d);if(q)f.Q.value=q;
    g.gain.setValueAtTime(vol,T);g.gain.setValueAtTime(vol,T+d*.7);g.gain.linearRampToValueAtTime(0,T+d);
    if(am){var l=a.createOscillator(),lg=a.createGain();l.type='square';l.frequency.value=am;lg.gain.value=vol*.9;l.connect(lg);lg.connect(g.gain);l.start(T);l.stop(T+d)}
    s.connect(f);f.connect(g);g.connect(a.destination);s.start(T)}
  function beep(t,f,d,v,type){osc(type||'sine',t,d,[[0,f],[1,f]],v||.15)}
  var S={
  // ---- דני: להקת המאכלים ----
  peach:function(){osc('sine',0,.5,[[0,160],[.25,700],[.55,230],[1,460]],.32,0,[16,70])},// בוינג של קפיץ
  cat:function(){osc('sawtooth',0,.6,[[0,480],[.3,900],[.65,780],[1,420]],.16,1800,[5,12],6)},// מיאו
  avo:function(){osc('sawtooth',0,.85,[[0,92],[.3,110],[.6,78],[1,58]],.32,320,[26,30,'square'],4);noise(0,.85,.22,'bandpass',260,140,2.5,26)},// פלוץ רטוב וארוך
  panda:function(){osc('sawtooth',0,.55,[[0,135],[.35,110],[1,68]],.34,650,[11,18],3);noise(0,.4,.08,'lowpass',500)},// גרפס של דוב
  donut:function(){for(var i=0;i<6;i++)osc('triangle',i*.1,.09,[[0,820+i*70],[.5,1150+i*70],[1,900+i*70]],.16)},// צחקוק קטן
  mochi:function(){osc('sawtooth',0,.7,[[0,85],[.3,150],[.7,120],[1,70]],.3,500,[34,28,'square'],5)},// נהמת מפלצת
  // ---- דני: סופר סקווישים ----
  s_kimbap:function(){osc('sine',0,.9,[[0,350],[.45,1500],[1,300]],.24)},// שריקת מגלשה למעלה ולמטה
  s_tteok:function(){beep(0,1250,.07,.16,'square');beep(.1,1500,.07,.16,'square');osc('square',.22,.18,[[0,1600],[1,900]],.14,2600)},// ברווזון גומי: קוואק קוואק
  s_bingsu:function(){osc('sine',0,.9,[[0,220],[1,200]],.22,0,[22,40]);noise(0,.9,.08,'highpass',3000,3000,0,22)},// ררררר קר! רעד
  s_dalgona:function(){noise(0,.06,.35,'highpass',2500);noise(.08,.05,.3,'highpass',3000);[523,659,784,1047].forEach(function(f,i){beep(.2+i*.09,f,.12,.13,'triangle')})},// קראק ואז טה-דה
  s_melona:function(){osc('sawtooth',0,.35,[[0,392],[1,370]],.16,1400,[6,8]);osc('sawtooth',.38,.35,[[0,370],[1,349]],.16,1400,[6,8]);osc('sawtooth',.76,.8,[[0,349],[1,262]],.16,1200,[7,14])},// קזו: וואה וואה וואאאה
  s_choco:function(){[0,.17,.34].forEach(function(t,i){osc('sine',t,.13,[[0,330-i*20],[.5,190],[1,240]],.3,900)});osc('triangle',.55,.8,[[0,210],[.5,250],[1,300]],.24,1500,[5,10])},// נום נום נום... ממממ! (אוכלת עוגייה)
  // ---- דני: אולטרה סקווישים, צלילים מצוירים (14.11.2026, במקום ההקלטות) ----
  u_ramyeon:function(){noise(0,.45,.14,'highpass',3500,5000);osc('sine',.3,.7,[[0,400],[.7,1600],[1,1500]],.18,0,[9,40])},// ששש חריף ואז פִּיוּוּוּ של קומקום
  u_hotteok:function(){[0,.28,.5].forEach(function(t,i){osc('sine',t,.24,[[0,180+i*60],[.35,820+i*160],[1,300+i*80]],.26,0,[20,40])})},// בּוֹינג-בּוֹינג-בּוֹינג קפיצות עולות
  u_bungeo:function(){noise(0,.35,.12,'bandpass',600,2400,1.5);osc('sine',.35,.22,[[0,600],[.7,1250],[1,350]],.24);noise(.55,.04,.45,'bandpass',2200,2200,4);osc('sine',.7,.45,[[0,1000],[1,1400]],.1,0,[7,40])},// סלטה פְפְפ ומְוַואה! נשיקה
  u_corndog:function(){[[196,0],[196,.16],[233,.32],[262,.48]].forEach(function(p){osc('sawtooth',p[1],.14,[[0,p[0]],[1,p[0]]],.12,1600,0,3);osc('sawtooth',p[1],.14,[[0,p[0]*1.5],[1,p[0]*1.5]],.08,1600,0,3)});osc('sawtooth',.66,.7,[[0,294],[1,294]],.12,1800,[6,10],3);osc('sawtooth',.66,.7,[[0,441],[1,441]],.08,1800,[6,10],3)},// ריף גיטרה של כוכב רוק
  u_mandu:function(){noise(0,.18,.3,'lowpass',1400,300,2);osc('sine',0,.2,[[0,500],[1,160]],.22);for(var i=0;i<5;i++)osc('triangle',.3+i*.09,.08,[[0,1000+i*60],[.5,1400+i*60],[1,1100+i*60]],.14)},// סקוויש רך ואז צחקוק
  u_banana:function(){osc('triangle',0,.75,[[0,330],[.35,520],[1,420]],.22,2400,[5,12]);[1319,1568,2093].forEach(function(f,i){beep(.8+i*.07,f,.3,.08,'sine')})},// וּוּאוּ! ונצנוץ
  // ---- ליה: אוכל וחלל ----
  rocket:function(){[0,.25,.5].forEach(function(t,i){beep(t,880-i*110,.12,.12)});noise(.75,1,.3,'lowpass',300,4000);osc('sawtooth',.75,1,[[0,60],[1,600]],.12,900)},// 3, 2, 1 המראה!
  pizza:function(){osc('sine',0,.45,[[0,600],[.5,300],[1,620]],.22,0,[8,60]);osc('sine',.48,.5,[[0,620],[1,250]],.22,0,[8,60])},// מאמא מיה! וואו-וואו
  ufo:function(){osc('sine',0,1.2,[[0,700],[.3,1100],[.6,500],[1,900]],.2,0,[7,120])},// עב״ם: אוווווו־איייי
  moon:function(){osc('triangle',0,1.1,[[0,520],[.3,620],[1,180]],.22,1200)},// פיהוק מנומנם
  toast:function(){noise(0,.12,.3,'bandpass',900,600,3);osc('sine',.2,.9,[[0,1568],[1,1568]],.18);osc('sine',.2,.9,[[0,2093],[1,2093]],.06)},// טוסטר: קפיצה ודינג
  comet:function(){for(var i=0;i<10;i++)beep(i*.06,2400-i*150,.08,.09,'triangle');noise(0,.7,.06,'highpass',6000,2000)},// נצנוצים שנופלים
  // ---- ליה: סופר סקווישים ----
  s_sun:function(){noise(0,1,.16,'highpass',4000,2500);osc('sine',.1,.8,[[0,300],[1,900]],.12,0,[3,30])},// ששששש של אבטיח רותח
  s_saturn:function(){osc('triangle',0,1.1,[[0,250],[.25,500],[.5,250],[.75,500],[1,250]],.22,0,[14,25])},// סחרחורת של טבעות
  s_alien:function(){[1200,700,1500,900,1800,600,1300].forEach(function(f,i){beep(i*.07,f,.06,.13,'square')})},// דיבור חייזרי מהיר
  s_taco:function(){for(var i=0;i<5;i++)noise(i*.09,.07,.3,'bandpass',1800-i*150,1200,1.5)},// קראנץ׳ קראנץ׳
  s_galaxy:function(){for(var i=0;i<7;i++){var t=i*.11+Math.random()*.05;noise(t,.04,.35,'bandpass',1400+Math.random()*900,900,4);beep(t,300+Math.random()*200,.05,.1)}},// פופקורן מתפוצץ
  s_sushi:function(){[[523,.0],[784,.15],[659,.3],[1047,.45]].forEach(function(p){beep(p[1],p[0],.11,.14,'square')});osc('square',.62,.3,[[0,200],[1,1600]],.09,2000)},// ביפ בופ של לווין
  // ---- ליה: חרקי חלל של לוח הכפל (11.11.2026). תמיד הצליל שלהם, בלי ערבוב הקלטות ----
  bg_lady:function(){for(var i=0;i<8;i++)noise(i*.05,.035,.22,'bandpass',2600,2600,5);[0,.09,.18].forEach(function(t,i){osc('sine',.5+t,.08,[[0,1500+i*120],[.5,1900+i*120],[1,1600+i*120]],.14)})},// פרפור כנפיים וצחקוק קטנטן
  bg_bee:function(){osc('sawtooth',0,1,[[0,210],[.3,260],[.6,190],[1,300]],.14,1400,[38,22],3);noise(0,1,.05,'bandpass',800,1100,2,38)},// בזזזזז של דבורה
  bg_ant:function(){for(var i=0;i<6;i++){noise(i*.11,.03,.4,'highpass',3500);beep(i*.11,500+i*80,.05,.12,'square')}osc('sine',.75,.35,[[0,300],[1,1500]],.16)},// טיק-טק של 6 רגליים ושיגור
  bg_fire:function(){[1568,2093,1760,2349,1976,2637].forEach(function(f,i){osc('sine',i*.12,.2,[[0,f],[1,f*1.02]],.11,0,[9,20])});noise(.7,.4,.05,'highpass',6000,8000)},// נצנוץ-נצנוץ של אור
  bg_fly:function(){noise(0,.9,.16,'bandpass',500,1500,1.2,9);osc('triangle',.1,.8,[[0,700],[.5,1100],[1,800]],.1,0,[4,40])},// פְפְפְפ של כנפיים גדולות
  bg_queen:function(){noise(0,.04,.4,'bandpass',1200,1200,3);noise(.12,.04,.4,'bandpass',1500,1500,3);[523,659,784,1047].forEach(function(f,i){osc('square',.3+i*.12,i===3?.5:.13,[[0,f],[1,f]],.1,2400)})},// קליק-קלאק ותרועת מלכה
  // דני, סיבוב הופעות (חיזוק מתמטיקה, 15.11.2026): dm_*, תמיד הצליל המצויר שלהם (אורן 14.11.2026: לדני רק צלילים מצוירים חמודים)
  dm_pepero:function(){[0,.09,.18,.27].forEach(function(t,i){osc('square',t,.06,[[0,1400-i*120],[1,1100-i*120]],.08,2600);noise(t,.04,.18,'bandpass',3000,2000,5)});beep(.42,1568,.18,.12,'triangle')},// קְרַאק-קְרַאק של מקל ושירה קטנה
  dm_boba:function(){for(var i=0;i<5;i++)osc('sine',i*.11,.09,[[0,500+i*90],[1,900+i*120]],.18);osc('triangle',.6,.25,[[0,700],[1,1300]],.12)},// בּוּבּ-בּוּבּ של בועות
  dm_hoppang:function(){osc('sine',0,.3,[[0,300],[.5,900],[1,600]],.2);osc('sine',.28,.3,[[0,450],[.5,1200],[1,800]],.18);noise(.1,.5,.06,'highpass',4000,6000)},// הוֹפּ-הוֹפּ וקצת אדים
  dm_yakult:function(){osc('triangle',0,.18,[[0,880],[1,880]],.14);osc('triangle',.18,.18,[[0,988],[1,988]],.14);osc('triangle',.36,.4,[[0,1175],[1,1175]],.15,0,[6,14])},// לָה-לָה-לָההה למיקרופון
  dm_gyeran:function(){noise(0,.35,.12,'lowpass',900,400);osc('sine',.3,.35,[[0,520],[.5,780],[1,660]],.18,0,[8,20])},// טששש של מחבת ו"יאמי"
  dm_injeolmi:function(){osc('sine',0,.6,[[0,180],[.3,360],[.6,200],[1,280]],.28,0,[10,40])},// בּוֹיוֹיוֹנְג רך של עוגת אורז
  // דני, הבית של הלהקה (הכתבה 2, 19.11.2026): dh_*, תמיד הצליל המצויר שלהם (רק צלילים מצוירים חמודים)
  dh_towel:function(){noise(0,.45,.14,'bandpass',900,2600,1.5);osc('sine',.4,.3,[[0,600],[.5,1000],[1,800]],.16,0,[6,18])},// פְלַאפּ של מגבת וסיבוב
  dh_mug:function(){beep(0,1760,.12,.12,'sine');beep(.06,2637,.18,.08,'sine');for(var i=0;i<3;i++)osc('sine',.3+i*.1,.08,[[0,400+i*60],[1,700+i*60]],.15)},// טִינְג של ספל ושלוק-שלוק
  dh_spoon:function(){osc('triangle',0,.5,[[0,1200],[.3,1600],[1,1400]],.12,0,[14,60]);beep(.5,2093,.15,.1,'triangle')},// דִּינְג-דִּינְג רוטט של כף
  dh_soap:function(){for(var i=0;i<6;i++)osc('sine',i*.08,.07,[[0,900+i*150],[1,1300+i*170]],.15);noise(.5,.25,.06,'highpass',5000,7000)},// פּוֹפּ-פּוֹפּ של בועות סבון
  dh_fridge:function(){osc('sawtooth',0,.6,[[0,90],[1,95]],.08,400,[3,4]);osc('sine',.55,.3,[[0,700],[1,1400]],.15);beep(.85,1568,.15,.1,'triangle')},// זמזום של מקרר ו"ברררר קר!"
  dh_fork:function(){[0,.1,.2].forEach(function(t,i){beep(t,1047+i*262,.08,.12,'square')});osc('square',.35,.35,[[0,330],[.5,440],[1,392]],.09,1600,[5,12])},// טִינְג-טִינְג-טִינְג וריף רוק קטן
  dh_plate:function(){beep(0,1319,.1,.1,'sine');beep(.1,1661,.1,.1,'sine');beep(.2,1976,.25,.12,'sine');osc('triangle',.45,.3,[[0,2400],[1,2600]],.06,0,[8,20])},// צְלִיל כתר של צלחת: דִּינְג-דִּינְג-דִּיִּינג
  dh_drawer:function(){noise(0,.35,.1,'lowpass',600,300,1);osc('sine',.35,.25,[[0,500],[1,1100]],.15);beep(.62,1568,.12,.1,'triangle');beep(.72,2093,.18,.1,'triangle')},// שְׁרְררר של מגירה שנפתחת וטָה-דָה
  dh_dishes:function(){[0,.09,.18,.27].forEach(function(t,i){beep(t,1760+i*220,.07,.08,'square')});osc('sine',.4,.35,[[0,300],[.5,600],[1,450]],.14,0,[4,10])},// קְלִינְק-קְלִינְק של כלים ובּוּם דיסקו
  dh_brush:function(){noise(0,.5,.09,'bandpass',3000,4000,3);beep(.55,2349,.08,.1,'sine');beep(.62,3136,.15,.08,'sine')},// שְׁשְׁשְׁ של צחצוח וטִינְג של חיוך מבריק
  dh_bath:function(){for(var i=0;i<5;i++)osc('sine',i*.1,.09,[[0,500+i*90],[1,900+i*120]],.14);osc('square',.55,.2,[[0,700],[1,520]],.06,1200)},// בּוּלְבּוּל של קצף וקְוָואק של ברווז
  dh_stove:function(){noise(0,.45,.08,'highpass',3500,5000);osc('sawtooth',.1,.3,[[0,180],[1,220]],.05,900);beep(.5,1047,.1,.1,'triangle');beep(.6,1568,.2,.1,'triangle')},// טְשְׁשְׁשְׁ של מחבת ודִּינְג של מנה מוכנה
  // דני, יהושע × סטריי קידס (תנ״ך, 19.11.2026): tn_*, רק צלילים מצוירים
  tn_chan:function(){[0,.18,.36].forEach(function(t,i){osc('square',t,.14,[[0,392+i*131],[1,523+i*131]],.1,1800)});beep(.56,1047,.25,.12,'triangle')},// שלוש קריאות "חזק!" שעולות ופעמון
  tn_spies:function(){noise(0,.5,.09,'highpass',3000,5000,1,8);osc('sine',.45,.25,[[0,500],[1,350]],.12);osc('sine',.62,.2,[[0,700],[1,520]],.1)},// ששששש בלחש ו"אוּפּס" קטן
  tn_felix:function(){osc('triangle',0,.45,[[0,1400],[.5,600],[1,900]],.12,0,[9,40]);for(var i=0;i<4;i++)beep(.42+i*.06,1568+i*196,.06,.08,'sine')},// חוט שמשתלשל וצלצולי נמשים
  tn_seungmin:function(){osc('sine',0,.9,[[0,523],[1,523]],.12,0,[5,6]);osc('sine',0,.9,[[0,659],[1,659]],.09,0,[5,6]);noise(.15,.7,.07,'lowpass',600,1400,1)},// תו ארוך בהרמוניה ומים שעומדים
  tn_changbin:function(){[0,.15,.3].forEach(function(t,i){osc('sine',t,.12,[[0,160-i*15],[1,70]],.3)});osc('sawtooth',.48,.25,[[0,220],[1,330]],.08,900)},// בום-בום-בום של אבנים ו"הופ!"
  tn_hyunjin:function(){osc('sawtooth',0,.55,[[0,233],[.6,349],[1,311]],.1,1200,[5,10]);noise(.55,.35,.12,'bandpass',800,2400,1.2);[0,.08,.16].forEach(function(t,i){beep(.6+t,1319+i*330,.1,.08,'triangle')})},// שופר, תרועה וחומה שנופלת
  // ליה, מסע בין הכוכבים (חיזוק מתמטיקה, 15.11.2026): mt_*, תמיד הצליל המצויר שלהם
  mt_cheese:function(){osc('sine',0,.25,[[0,400],[1,800]],.2);osc('sine',.22,.25,[[0,600],[1,1200]],.18);osc('triangle',.45,.35,[[0,900],[.5,1400],[1,700]],.16,0,[7,30])},// בּוֹיוֹנְג של ירח קופץ
  mt_shake:function(){noise(0,.5,.12,'bandpass',600,2400,3);for(var i=0;i<5;i++)osc('sine',.15+i*.07,.06,[[0,700+i*160],[1,900+i*160]],.13);osc('triangle',.55,.4,[[0,500],[1,1800]],.15)},// שלוק-שלוק ושיגור
  mt_cookie:function(){for(var i=0;i<4;i++)noise(i*.08,.06,.35,'bandpass',1800-i*200,900,4);osc('square',.36,.18,[[0,700],[1,520]],.1,1500);osc('square',.52,.25,[[0,880],[1,1040]],.1,1500)},// קראנץ׳ ו"יאם"
  mt_egg:function(){noise(0,.6,.1,'highpass',3000,5000);osc('sine',.05,.6,[[0,300],[.4,520],[1,440]],.18,0,[12,25]);beep(.62,1320,.12,.12,'triangle');beep(.72,1760,.18,.1,'triangle')},// טששש של מחבת וצליל זריחה
  mt_jelly:function(){osc('sine',0,.8,[[0,260],[.2,420],[.4,240],[.6,380],[.8,230],[1,300]],.26,0,[9,28])},// וּוֹבּ-וּוֹבּ של ג׳לי
  mt_berry:function(){[784,988,1175].forEach(function(f,i){beep(i*.1,f,.1,.12,'triangle')});osc('sine',.35,.45,[[0,1400],[1,500]],.14);noise(.38,.25,.06,'bandpass',2000,800,3)},// טינג-טינג וזום של טלסקופ
  // ---- לביא: לגו + ישראל + תאילנד (9.11.2026) ----
  lv_dreidel:function(){osc('square',0,1.1,[[0,520],[.5,420],[1,160]],.1,1400,[18,90]);osc('sine',0,1.1,[[0,1040],[1,320]],.06,0,[18,140])},// סביבון מסתובב ומאט
  lv_falafel:function(){noise(0,.9,.12,'highpass',3500,5000,0,0);for(var i=0;i<9;i++)noise(Math.random()*.8,.02,.3,'bandpass',2500+Math.random()*2500,2000,6);osc('sine',.85,.12,[[0,300],[1,900]],.22)},// טיגון שששש ופופ
  lv_tuktuk:function(){osc('square',0,.7,[[0,70],[1,74]],.16,500,[22,0],2);noise(0,.7,.12,'lowpass',400,300,1,22);beep(.75,660,.1,.14,'square');beep(.9,660,.12,.14,'square')},// מנוע טוק טוק וצופר
  lv_sufgania:function(){noise(0,.18,.35,'lowpass',1800,250,2);osc('sine',0,.35,[[0,500],[1,90]],.25);noise(.25,.25,.15,'bandpass',600,300,3,14)},// ספלאט של ריבה
  lv_elephant:function(){osc('sawtooth',0,.9,[[0,300],[.2,620],[.6,700],[1,520]],.2,2200,[7,30],4);osc('square',0,.9,[[0,600],[.2,1240],[1,1040]],.05,3000)},// תרועת פיל
  lv_sabra:function(){[0,.09,.18].forEach(function(t,i){osc('square',t,.07,[[0,1800+i*300],[1,2600+i*300]],.1)});osc('triangle',.32,.4,[[0,900],[.3,1300],[1,500]],.2)},// אאוץ׳! עקיצות
  lv_s_shofar:function(){osc('sawtooth',0,1.4,[[0,233],[.08,233],[.85,240],[1,350]],.18,1600,[5,4],3);osc('sawtooth',0,1.4,[[0,466],[.85,480],[1,700]],.05,2400)},// תקיעה של שופר
  lv_s_menorah:function(){[523,587,659,698,784,880,988,1047,1175].forEach(function(f,i){beep(i*.08,f,.25,.09,'triangle')})},// 9 נרות נדלקים
  lv_s_padthai:function(){for(var i=0;i<3;i++)noise(i*.28,.24,.22,'bandpass',500,3000,4);osc('sine',.9,.15,[[0,800],[1,300]],.2)},// סְלֶרְרְפּ של אטריות
  lv_s_star:function(){for(var i=0;i<8;i++)beep(i*.07+Math.random()*.03,1800+Math.random()*1600,.1,.07,'sine');osc('sine',.6,.6,[[0,2093],[1,2093]],.08,0,[6,30])},// ניצוצות של כוכב
  lv_s_hummus:function(){[0,.15,.27,.45,.56].forEach(function(t,i){osc('sine',t,.12,[[0,380-i*30],[1,140]],.24)})},// בלוב בלוב של חומוס סמיך
  lv_s_mango:function(){noise(0,.15,.25,'lowpass',900,300,2);osc('sine',.18,.9,[[0,180],[.5,230],[1,170]],.24,0,[5,10])},// סקוויש ו-מממממ
  lv_u_lion:function(){noise(0,1.2,.3,'lowpass',300,1400,3,30);osc('sawtooth',0,1.2,[[0,90],[.3,140],[1,70]],.28,700,[30,20,'square'],3)},// שאגת אריה
  lv_u_bamba:function(){for(var i=0;i<6;i++)noise(i*.12,.07,.32,'highpass',2000+i*200,1500);for(var j=0;j<5;j++)osc('triangle',.8+j*.09,.08,[[0,900+j*90],[.5,1250+j*90],[1,950+j*90]],.14)},// קראנץ׳ קראנץ׳ וצחקוק
  lv_u_plane:function(){beep(0,784,.35,.14,'sine');beep(.35,622,.5,.14,'sine');noise(.9,1.2,.25,'bandpass',400,2400,1.5);osc('sawtooth',.9,1.2,[[0,180],[.5,260],[1,120]],.08,900)},// דינג-דונג וטיסה
  lv_u_boat:function(){osc('square',0,1,[[0,55],[1,60]],.14,380,[16,0],2);noise(0,1,.1,'lowpass',500,300,1,16);noise(1,.5,.22,'highpass',1200,600)},// מנוע של סירה ושפריץ
  lv_u_matkot:function(){[0,.42,.74,.98,1.16,1.3,1.4].forEach(function(t){noise(t,.03,.4,'bandpass',1500,1500,3);beep(t,1100,.04,.12,'triangle')})},// טוק טוק טוק מאיץ
  lv_u_camel:function(){osc('sawtooth',0,1,[[0,140],[.2,90],[.5,160],[.8,80],[1,60]],.26,600,[9,25],4);noise(.2,.5,.12,'lowpass',400,200,2,40)},// נחרת גמל
  // ---- שילה: לגו + ישראל + תאילנד (9.11.2026) ----
  sh_hammer:function(){[0,.22,.44].forEach(function(t){noise(t,.04,.5,'bandpass',900,900,3);osc('sine',t,.12,[[0,320],[1,140]],.3)})},// טוק טוק טוק של פטיש
  sh_screw:function(){osc('sawtooth',0,.7,[[0,500],[1,1500]],.12,2600,[22,80]);noise(0,.7,.08,'highpass',3000,5000,2)},// זִזִזִיק בורג מסתובב
  sh_wrench:function(){[[0,1250],[0,1890],[.18,980],[.18,1470]].forEach(function(p){osc('triangle',p[0],.5,[[0,p[1]],[1,p[1]*.98]],.12)});noise(0,.03,.4,'highpass',2500)},// קלנג! מתכת
  sh_tape:function(){noise(0,.45,.25,'bandpass',2200,600,2,40);osc('square',.45,.05,[[0,400],[1,300]],.2,1500)},// זיפ וקליק
  sh_roller:function(){[0,.3].forEach(function(t){noise(t,.2,.35,'lowpass',700,250,1);osc('sine',t,.18,[[0,200],[1,90]],.2)})},// פלופ פלופ
  sh_pliers:function(){noise(0,.03,.45,'highpass',3500);noise(.15,.03,.45,'highpass',2600);osc('triangle',.3,.25,[[0,900],[.5,1300],[1,1000]],.15)},// קליק-קלק וצחקוק
  sh_s_saw:function(){for(var i=0;i<4;i++)noise(i*.22,.2,.28,'bandpass',i%2?1800:2600,i%2?2600:1800,4,30)},// זזז-זזז הלוך ושוב
  sh_s_drill:function(){osc('sawtooth',0,.9,[[0,180],[.2,620],[.8,640],[1,200]],.16,1800,[45,30]);noise(0,.9,.06,'bandpass',1500,2500,2)},// ורררם
  sh_s_level:function(){osc('sine',0,.18,[[0,300],[1,900]],.28);osc('sine',.25,.12,[[0,500],[1,1300]],.2)},// בלוב! בועה
  sh_s_helmet:function(){[0,.18].forEach(function(t){noise(t,.04,.45,'bandpass',600,600,2);osc('sine',t,.2,[[0,700],[1,520]],.18)});osc('triangle',.45,.3,[[0,600],[1,900]],.12)},// נוק נוק ומי שם?
  sh_s_box:function(){for(var i=0;i<12;i++){var t=i*.06+Math.random()*.02;noise(t,.03,.25,'bandpass',1500+Math.random()*3000,2000,6);if(i%3==0)beep(t,2000+Math.random()*1500,.05,.06,'triangle')}},// טרח-טרח כלים בארגז
  sh_s_ladder:function(){[523,587,659,698,784,880].forEach(function(f,i){beep(i*.1,f,.09,.14,'triangle');noise(i*.1,.02,.2,'bandpass',800,800,3)})},// טי-טה עולים בסולם
  sh_u_digger:function(){osc('sawtooth',0,.7,[[0,60],[1,70]],.16,400,[14,8]);[.8,1.15,1.5].forEach(function(t){beep(t,1050,.18,.16,'square')})},// מנוע וביפ ביפ ביפ
  sh_u_crane:function(){osc('sawtooth',0,.9,[[0,300],[.5,420],[1,330]],.08,1200,[7,40]);noise(1,.06,.5,'lowpass',500,200,2);osc('sine',1,.4,[[0,110],[1,60]],.3)},// חריק וטרח
  sh_u_mixer:function(){for(var i=0;i<5;i++)osc('sine',i*.22,.2,[[0,180],[.5,260],[1,160]],.22,0,[12,30]);noise(0,1.1,.12,'lowpass',400,300,1,5)},// גלו-גלו מערבל
  sh_u_jack:function(){for(var i=0;i<14;i++){noise(i*.07,.03,.4,'bandpass',800,800,2);osc('square',i*.07,.03,[[0,90],[1,70]],.12,800)}},// טה-טה-טה פטיש אוויר
  sh_u_robot:function(){[880,440,1320,660,990,330,1760].forEach(function(f,i){beep(i*.09,f,.07,.12,'square')});osc('sine',.7,.4,[[0,200],[1,1200]],.12)},// ביפ-בופ-ביפ
  sh_u_tractor:function(){osc('sawtooth',0,.6,[[0,50],[1,56]],.18,350,[10,6]);osc('square',.7,.25,[[0,392],[1,392]],.14,1800);osc('square',1,.45,[[0,392],[1,392]],.14,1800)},// מנוע וטוט-טוט
  // שורה 4 (4.12.2026): 🚒 רכבי עבודה של שילה (sh_v_*) ו-🦖 דינוזאורים של לביא (lv_d_*). צליל מצויר משלו לכל אחד, בלי הקלטות.
  sh_v_fire:function(){for(var i=0;i<3;i++)osc('sawtooth',i*.4,.4,[[0,700],[.5,1050],[1,700]],.1,2400);noise(1.2,.5,.2,'highpass',2500,4000,1)},// וִיוּ-וִיוּ ופְשְׁשְׁ של צינור
  sh_v_ambu:function(){[0,.3,.6,.9].forEach(function(t,i){beep(t,i%2?660:880,.28,.13,'triangle')})},// נִי-נוּ נִי-נוּ
  sh_v_garbage:function(){osc('sawtooth',0,.7,[[0,80],[1,95]],.14,500,[9,5]);noise(.15,.5,.18,'lowpass',600,300,1,9);noise(.8,.08,.5,'lowpass',300,150,2);osc('sine',.8,.3,[[0,90],[1,45]],.32)},// גְּרְרְר... בּוּם!
  sh_v_fork:function(){beep(0,1200,.12,.12,'square');beep(.2,1200,.12,.12,'square');osc('sawtooth',.4,.7,[[0,200],[1,420]],.1,1500,[30,15])},// ביפ ביפ וזִזִזְ למעלה
  sh_v_tow:function(){for(var i=0;i<8;i++)noise(i*.07,.025,.35,'bandpass',3200,1500,6);noise(.62,.04,.5,'highpass',2500);osc('triangle',.7,.3,[[0,520],[1,780]],.12)},// רַצֶ'רְרְר שרשרת וקליק
  sh_v_roller:function(){noise(0,.8,.2,'lowpass',260,500,1,7);osc('square',0,.8,[[0,48],[1,52]],.12,300,[7,4]);noise(.85,.1,.45,'lowpass',900,300,2);osc('sine',.85,.2,[[0,240],[1,120]],.22)},// רְרְרְ-פְּלַאק
  lv_d_trex:function(){noise(0,1.1,.28,'lowpass',500,1800,2,14);osc('sawtooth',0,1.1,[[0,120],[.25,180],[1,80]],.24,900,[14,18],3)},// רוֹאַאאר
  lv_d_tri:function(){[0,.3].forEach(function(t){noise(t,.06,.5,'lowpass',400,200,2);osc('sine',t,.25,[[0,140],[1,55]],.34)})},// דּוּק-דּוּק כבד
  lv_d_stego:function(){[1568,1760,2093,2349,2637].forEach(function(f,i){beep(i*.12,f,.3,.09,'triangle');beep(i*.12,f*2.4,.2,.03,'sine')})},// טִינְג-טִינְג של צלחות
  lv_d_brachio:function(){osc('sine',0,1.3,[[0,95],[.4,110],[1,85]],.3,0,[4,6]);osc('triangle',0,1.3,[[0,190],[1,170]],.06)},// הוּוּוּם עמוק ואיטי
  lv_d_ptero:function(){noise(0,.5,.22,'bandpass',800,2500,1.5);osc('sine',.45,.35,[[0,2200],[.4,3000],[1,1600]],.12)},// סְוִויש וקְרִיא
  lv_d_egg:function(){[0,.35].forEach(function(t){noise(t,.05,.45,'highpass',2000);noise(t,.07,.3,'bandpass',900,600,4)});osc('sine',.8,.25,[[0,500],[.5,1100],[1,900]],.2,0,[10,40])},// קְרָאק... קְרָאק... הַאי!
  // ---- 💝 פרס מאמץ מההורים (14.11.2026, effort.js): צליל מצויר משלו לכל אחד, תמיד, בלי ערבוב הקלטות ----
  ef_l_sun:function(){[523,659,784,1047,1319].forEach(function(f,i){beep(i*.08,f,.35,.11,'triangle')});osc('sine',.45,.6,[[0,1047],[1,1047]],.08,0,[6,18])},// שמש עולה: טה-דה בהיר
  ef_l_tulip:function(){noise(0,.05,.45,'bandpass',1200,800,3);osc('sine',0,.18,[[0,300],[1,1100]],.28);[0,.12,.22].forEach(function(t,i){osc('sine',.3+t,.07,[[0,900+i*250],[1,1500+i*250]],.12)})},// פופ! ובועות
  ef_l_shroom:function(){osc('sine',0,.7,[[0,110],[.2,260],[.45,140],[.7,220],[1,120]],.32,0,[9,30])},// בּוֹוֹמְפּ גומי של פטרייה
  ef_l_cactus:function(){[0,.13,.26].forEach(function(t,i){osc('square',t,.06,[[0,2200+i*200],[1,2800+i*200]],.08)});for(var i=0;i<6;i++)beep(.45+i*.07,i%2?1175:988,.06,.11,'triangle')},// אאוץ׳ קטנטן ואז טרילול שמח
  ef_l_daisy:function(){[[262,0],[392,.22],[392,.38],[330,.6],[523,.82],[523,.98]].forEach(function(p,i){beep(p[1],p[0],i%3?.12:.18,i%3?.1:.15,i%3?'triangle':'sine')})},// אום-פה-פה של ריקוד
  ef_l_puff:function(){noise(0,.7,.2,'bandpass',600,2600,1.2);for(var i=0;i<6;i++)beep(.55+i*.09,2400+Math.random()*1400,.14,.06,'sine')},// פוּוּוּ ונצנוצי זרעים
  ef_d_sneaker:function(){[0,.16,.3].forEach(function(t,i){osc('sine',t,.1,[[0,2600-i*200],[.5,3400-i*200],[1,2900-i*200]],.12);noise(t,.08,.12,'bandpass',3000,3000,8)})},// צִ׳יק צִ׳יק של סוליה על הפרקט
  ef_d_bag:function(){noise(0,.5,.22,'bandpass',1500,4500,3,55);noise(.58,.03,.5,'highpass',3000);beep(.62,1760,.15,.12,'triangle')},// רוכסן זזזיפ וקליק
  ef_d_shades:function(){osc('sine',0,.9,[[0,1800],[.6,500],[1,700]],.22);osc('triangle',.95,.35,[[0,660],[1,880]],.12,0,[6,20])},// שריקה מגניבה "אוּ-לָה-לָה"
  ef_d_dress:function(){for(var i=0;i<9;i++)beep(i*.06,2093+i*180,.18,.06,'sine');osc('sawtooth',.6,.6,[[0,330],[.5,440],[1,392]],.12,1500,[5,10],4)},// נצנוצים ו"וואו"
  ef_d_lip:function(){osc('sine',0,.22,[[0,700],[.7,1300],[1,300]],.24);noise(.2,.04,.5,'bandpass',2200,2200,4);osc('sine',.35,.4,[[0,900],[1,1300]],.1,0,[7,40])},// מְוַואה! נשיקה
  ef_d_bow:function(){osc('sine',0,.35,[[0,200],[.3,900],[.6,350],[1,650]],.26,0,[18,50]);osc('sine',.4,.35,[[0,260],[.3,1100],[.6,420],[1,780]],.24,0,[18,50])},// בּוֹיְנְג-בּוֹיְנְג כפול
  ef_v_flag:function(){noise(0,.55,.16,'lowpass',900,500,1,14);[[392,.5],[392,.62],[523,.74],[659,.92]].forEach(function(p,i){osc('sawtooth',p[1],i===3?.45:.1,[[0,p[0]],[1,p[0]]],.11,2200)})},// פְּרְפְּר של דגל ותרועה
  ef_v_hoopoe:function(){[0,.3,.6].forEach(function(t){osc('sine',t,.18,[[0,520],[.3,620],[1,480]],.3,1400)})},// הוּפּ-הוּפּ-הוּפּ של דוכיפת
  ef_v_kotel:function(){[0,.25,.5].forEach(function(t,i){noise(t,.08,.45,'lowpass',500-i*80,200,2);osc('sine',t,.2,[[0,150-i*15],[1,70]],.3)})},// בּוּם בּוּם בּוּם של אבנים כבדות
  ef_v_deer:function(){[0,.14,.38,.52,.76,.9].forEach(function(t,i){noise(t,.03,.4,'bandpass',i%2?1800:1300,1300,5);beep(t,i%2?900:700,.04,.1,'triangle')})},// קְלִיפּ-קְלוֹפּ של פרסות קופצות
  ef_v_olive:function(){[0,.3,.55].forEach(function(t,i){osc('sine',t,.2,[[0,1200-i*150],[1,300]],.18);noise(t+.2,.05,.3,'lowpass',700,300,3)})},// זיתים נופלים: פְּיוּ... פְּלוֹפּ
  ef_v_tower:function(){[0,.6].forEach(function(t,i){var f=i?392:523;osc('sine',t,.9,[[0,f],[1,f*.99]],.2);osc('sine',t,.9,[[0,f*2.76],[1,f*2.7]],.05)})},// דִּינְג-דוֹנְג של פעמון במגדל
  ef_s_orange:function(){noise(0,.2,.32,'lowpass',1600,300,2);osc('sine',.05,.25,[[0,400],[1,150]],.22);noise(.35,.45,.18,'bandpass',900,2600,4)},// סְקְוִויש עסיסי וסְלְרְרְפּ
  ef_s_anemone:function(){osc('triangle',0,.7,[[0,300],[1,1200]],.18,0,[5,15]);beep(.72,1568,.3,.12,'sine');beep(.72,1976,.3,.07,'sine')},// פרח נפתח: וִוִוִי-דינג
  ef_s_deadsea:function(){noise(0,.35,.35,'lowpass',2500,400,1);osc('sine',.45,.9,[[0,330],[.5,300],[1,340]],.2,0,[3,18])},// שְׁפְּלָאש ואז אַההה רגוע
  ef_s_hermon:function(){osc('sine',0,.8,[[0,260],[1,240]],.22,0,[24,45]);noise(.1,.9,.1,'bandpass',800,1800,2)},// ברררר קר! ורוח
  ef_s_dolphin:function(){for(var i=0;i<8;i++)noise(i*.045,.015,.4,'highpass',4000);osc('sine',.42,.55,[[0,1800],[.3,3200],[.6,2400],[1,3000]],.12,0,[12,200])},// טְרְרְר קליקים וציוץ של דולפין
  ef_s_choco:function(){noise(0,.6,.2,'bandpass',500,1800,5,20);osc('sine',.7,.45,[[0,250],[1,200]],.22,0,[5,10])},// שאיבה בקש... מממ
  };
  // צלילים מוקלטים מהאינטרנט (אורן 6.11.2026): 15 צלילים מצחיקים ב-CC0 מ-Freesound (study/sqfx, קרדיטים ב-sqfx/CREDITS.txt).
  // לכל אולטרה סקווישי צליל מוקלט משלו (ULT). לסקווישים הישנים: לפעמים הצליל שלהם, ולפעמים צליל מוקלט אקראי (ערבוב).
  var BASE=((document.currentScript&&document.currentScript.src)||'').replace(/sqsound\.js.*$/,'')+'sqfx/';
  var POOL=['f_wet','f_tiny','f_three','b_burp','b_loud','v_omg','v_omg2','v_wow','v_yay','c_boing','c_squeak','c_fall','c_dizzy','c_kiss','c_blbl','v_faaa','v_faaa','v_aaah','v_woui','v_scream'];
  var ULT={u_hole:'c_fall',u_astro:'v_yay',u_donut:'c_squeak',u_meteor:'b_loud',u_robot:'c_dizzy',u_starfruit:'f_three'};
  // בלי דיליי (אורן 7.11.2026): כל ההקלטות נטענות מראש לזיכרון (WebAudio) במגע הראשון בדף, ומתנגנות מיד ובלי השקט שבתחילת הקובץ.
  // עד שהן נטענות (או אם אין WebAudio) מנגנים כמו קודם עם Audio.
  var CUR=null,SRC=null,LAST=null,BUF={},PRE=false;
  function names(){var o={};POOL.forEach(function(n){o[n]=1});for(var k in ULT)o[ULT[k]]=1;return Object.keys(o)}
  function lead(b){var x=b.getChannelData(0),r=b.sampleRate,i=0;while(i<x.length&&Math.abs(x[i])<.02)i++;return Math.max(0,i/r-.01)}
  function preload(){if(PRE||!ac()||!window.fetch)return;PRE=true;
    names().forEach(function(n){fetch(BASE+n+'.mp3').then(function(r){return r.arrayBuffer()}).then(function(ab){
      AC.decodeAudioData(ab,function(b){BUF[n]={b:b,o:lead(b)}},function(){})}).catch(function(){})})}
  function unlock(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}ac();preload()}
  ['touchend','pointerdown','click','keydown'].forEach(function(ev){document.addEventListener(ev,unlock,{capture:true,passive:true})});
  function stop(){try{if(CUR)CUR.pause()}catch(e){}try{if(SRC)SRC.stop()}catch(e){}CUR=SRC=null}
  function file(n){stop();var B=BUF[n];
    if(B&&ac()){try{var s=AC.createBufferSource(),g=AC.createGain();g.gain.value=.9;s.buffer=B.b;s.connect(g);g.connect(AC.destination);s.start(0,B.o);SRC=s;return}catch(e){}}
    preload();try{CUR=new Audio(BASE+n+'.mp3');CUR.volume=.9;var p=CUR.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}
  // דני: אף פעם לא מערבבים הקלטות (אורן 14.11.2026)
  var DANI={peach:1,cat:1,avo:1,panda:1,donut:1,mochi:1,s_kimbap:1,s_tteok:1,s_bingsu:1,s_dalgona:1,s_melona:1,s_choco:1};
  function mix(){var n;do{n=POOL[Math.floor(Math.random()*POOL.length)]}while(n===LAST&&POOL.length>1);LAST=n;return n}
  window.SqSound={has:function(id){return !!(S[id]||ULT[id])},ids:Object.keys(S).concat(Object.keys(ULT)),
    play:function(id,muted){if(muted)return false;if(ULT[id]){file(ULT[id]);return true}if(!S[id]||!ac())return false;
      if(!/^(lv|sh|ef|u|mt|dm|dh|tn)_|^bg_/.test(id)&&!DANI[id]&&Math.random()<.45){file(mix());return true}try{S[id]()}catch(e){}return true}};
})();
