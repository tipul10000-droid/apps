// 📅 לוח המבחנים של כל הילדים (אורן 8.12.2026): באזור ההורים, מעל הלשוניות.
// כל המבחנים והבחנים של ילדי המשפחה ל-8 השבועות הקרובים (study_kid_events = דשבורד המשפחה), מהקרוב לרחוק.
// הקרובים מודגשים (עד 7 ימים כתום, עד 3 ימים אדום, הראשון "הכי קרוב"). לכל מבחן: מצב החומר.
//   ✅ תרגול באפליקציה = יש תוכן לימוד עם מבחן באותו תאריך (study_tests).
//   📸 החומר אצלנו / אין חומר עדיין = סימון ידני של ההורים (study_state app 'tmat', keys.m["<d>|<t>"] = {s:1, at}).
//   🙋 ביקש/ה להתכונן = בקשה מהילד (study_requests סוג test/quiz עם התאריך).
//   🔔 תזכורת = התראה לילד עכשיו (study-push ?action=tests_remind, פעם ביום למבחן).
// תזכורות אוטומטיות על מבחן בלי חומר (study-push שלב 10): לילד ב-17:00, להורים סיכום ב-19:00.
// מבחן ב-7 הימים הקרובים בלי חומר נכנס גם ל"מחכה לכם" בלשונית של הילד (TBN).
const TB={ev:{},mat:{},tests:[],req:[],all:false,busy:{},sent:{}},TBN={};
const TB_DOW=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const tbDays=d=>Math.round((new Date(d+'T00:00:00')-new Date(new Date().toDateString()))/864e5);
const tbDm=d=>+d.slice(8,10)+'.'+(+d.slice(5,7));
const tbFull=e=>e.sub&&!String(e.t).includes(e.sub)&&e.sub.length<30?e.t+' ('+e.sub+')':e.t;
const tbKey=e=>e.d+'|'+e.t;
function tbWhen(n){return n===0?'היום':n===1?'מחר':n===2?'מחרתיים':'בעוד '+n+' ימים'}
function tbLoad(j){TB.tests=j.tests||[];try{TB.ev=JSON.parse(localStorage.getItem('study_par_tb_'+FAM))||{}}catch(e){TB.ev={}}
 tbDraw();
 KIDS.forEach(k=>{rpc('study_kid_events',{p_kid:k.id}).then(L=>{if(!Array.isArray(L))return;TB.ev[k.id]=L;try{localStorage.setItem('study_par_tb_'+FAM,JSON.stringify(TB.ev))}catch(e){}tbDraw()}).catch(()=>{});
  rpc('study_state_get',{p_kid:k.id,p_app:'tmat'}).then(s=>{TB.mat[k.id]=(s&&s.keys&&s.keys.m)||{};tbDraw()}).catch(()=>{})})}
function tbReq(items){TB.req=(items||[]).filter(x=>x.kind==='test'||x.kind==='quiz');tbDraw()}
function tbRows(){const R=[];KIDS.forEach(k=>(TB.ev[k.id]||[]).forEach(e=>{const n=tbDays(e.d);if(n<0||n>56)return;
  const ready=TB.tests.some(t=>t.kid===k.id&&t.d===e.d&&!t.done),m=(TB.mat[k.id]||{})[tbKey(e)],has=!!(m&&+m.s>0);
  const asked=TB.req.some(r=>r.kid===k.id&&String(r.txt||'').includes('('+tbDm(e.d)+')'));
  R.push({k,e,n,ready,has,asked,id:k.id+'_'+e.d+'_'+String(e.t).replace(/[^\w֐-׿]/g,'').slice(0,20)})}));
 return R.sort((a,b)=>a.n-b.n||KIDS.indexOf(a.k)-KIDS.indexOf(b.k))}
function tbRow(x,i){const k=x.k,e=x.e,n=x.n,boy=!!k.boy,miss=!x.ready&&!x.has,cl=['tbr',n<=3?'hot':n<=7?'near':'',i===0?'first':''].join(' ');
 const st=x.ready?`<span class="tbc rd">✅ תרגול באפליקציה</span>`
  :`<button type="button" class="tbc mt${x.has?' ok':''}" data-tm="${esc(x.id)}">${x.has?'✓ החומר אצלנו':'📸 אין חומר עדיין'}</button>`;
 const rm=miss?`<button type="button" class="tbc rm${TB.sent[x.id]?' ok':''}" data-tr="${esc(x.id)}">${TB.sent[x.id]?esc(TB.sent[x.id]):'🔔 תזכורת ל'+esc(k.n)}</button>`:'';
 return`<div class="${cl}" id="tb_${esc(x.id)}"><div class="tbd"><small>${TB_DOW[new Date(e.d+'T12:00:00').getDay()]}</small><b>${tbDm(e.d)}</b></div>
 <div class="tbm"><div class="tbk">${StudyProfiles.pic(k.id,'tbp')}<span>${esc(k.n)}</span>${i===0?'<em>הכי קרוב</em>':''}<i class="tbw">${tbWhen(n)}</i></div>
 <b class="tbt">${e.ty==='quiz'?'⏰ ':''}${esc(tbFull(e))}</b>
 <div class="tbs">${st}${rm}${x.asked?`<span class="tbc ak">🙋 ${boy?'ביקש':'ביקשה'} להתכונן</span>`:''}</div></div></div>`}
function tbDraw(){const box=$('tb');if(!box)return;const R=tbRows();
 KIDS.forEach(k=>{TBN[k.id]=R.filter(x=>x.k===k&&x.n<=7&&!x.ready&&!x.has);if(typeof drawNeed==='function')drawNeed(k)});
 const miss=R.filter(x=>!x.ready&&!x.has).length,none=KIDS.filter(k=>!R.some(x=>x.k===k)).map(k=>k.n);
 const SH=4,top=R.slice(0,SH),rest=R.slice(SH);
 box.innerHTML=`<div class="tbh"><b>📅 המבחנים של כל הילדים</b><small>${R.length?R.length+' ב-8 השבועות הקרובים'+(miss?` · <span class="tbx">${miss} בלי חומר</span>`:' · לכולם יש חומר 👍'):'אין מבחנים ב-8 השבועות הקרובים 🎉'}</small></div>`+
  top.map(tbRow).join('')+
  (rest.length?`<button type="button" class="tbmore" id="tbmore" aria-expanded="${TB.all}"><span>${TB.all?'פחות':'כל המבחנים ('+R.length+')'}</span><span class="cv">▾</span></button><div class="tbrest${TB.all?' on':''}"><div>${rest.map((x,i)=>tbRow(x,i+SH)).join('')}</div></div>`:'')+
  (none.length&&R.length?`<div class="tbn">${esc(none.join(', '))}: אין מבחנים קרובים בדשבורד.</div>`:'')+
  `<details class="tbi"><summary>🔔 איך עובדות התזכורות</summary><div>מבחן בלי חומר ובלי תרגול באפליקציה:<br>• <b>לילד</b>: התראה ב-17:00, שבועיים, שבוע ו-3 ימים לפני, לשלוח לכם צילומים של החומר (לא אם כבר ביקש להתכונן).<br>• <b>לכם</b>: סיכום ב-19:00 של מבחנים בלי חומר ב-10 הימים הקרובים.<br>• מסמנים "📸 אין חומר עדיין" ← "✓ החומר אצלנו" כשהחומר הגיע, והתזכורות על המבחן הזה נעצרות.<br>• "🔔 תזכורת" שולחת לילד התראה עכשיו (פעם ביום לכל מבחן).<br>המבחנים מגיעים מדשבורד המשפחה.</div></details>`;
 const mo=$('tbmore');if(mo)mo.onclick=()=>{TB.all=!TB.all;mo.setAttribute('aria-expanded',TB.all);mo.firstChild.textContent=TB.all?'פחות':'כל המבחנים ('+R.length+')';box.querySelector('.tbrest').classList.toggle('on',TB.all)};
 box.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>tbMat(R.find(x=>x.id===b.dataset.tm),b));
 box.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>tbRemind(R.find(x=>x.id===b.dataset.tr),b))}
function tbMat(x,b){if(!x||TB.busy[x.id])return;TB.busy[x.id]=1;const k=x.k.id,m=Object.assign({},TB.mat[k]||{}),key=tbKey(x.e);
 if(x.has)m[key]={s:0,at:new Date().toISOString()};else m[key]={s:1,at:new Date().toISOString()};
 // ניקוי מבחנים שעברו
 for(const q in m){if(tbDays(q.slice(0,10))<-14)delete m[q]}
 b.textContent='שומר...';
 rpc('study_state_put',{p_kid:k,p_app:'tmat',p_keys:{m},p_score:Math.floor(Date.now()/1000)}).then(ok=>{TB.busy[x.id]=0;TB.mat[k]=m;tbDraw();const r=$('tb_'+x.id);if(r){r.classList.add('fl');setTimeout(()=>r.classList.remove('fl'),1300)}})
  .catch(()=>{TB.busy[x.id]=0;b.textContent='לא נשמר, נסו שוב'})}
function tbRemind(x,b){if(!x||TB.busy['r'+x.id]||TB.sent[x.id])return;TB.busy['r'+x.id]=1;b.textContent='שולח...';
 fetch(SB_URL+'/functions/v1/study-push?action=tests_remind&kid='+encodeURIComponent(x.k.id)+'&d='+encodeURIComponent(x.e.d)+'&pin='+encodeURIComponent(PIN),{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}})
  .then(r=>r.json()).then(j=>{TB.busy['r'+x.id]=0;
   TB.sent[x.id]=j&&j.ok?(j.sent?'✓ נשלחה':'אין התראות במכשיר'):j&&j.err==='today'?'✓ נשלחה היום':j&&j.err==='quiet'?'שעות שקט, מחר':'לא נשלחה';
   b.textContent=TB.sent[x.id];b.classList.add('ok')})
  .catch(()=>{TB.busy['r'+x.id]=0;b.textContent='לא נשלחה, נסו שוב'})}
// קפיצה מהלשונית של הילד או מההתראה (?tests=1) ללוח
function tbGo(id){const r=id&&$('tb_'+id),el=r||$('tb');if(!el)return;if(r&&r.closest('.tbrest')&&!TB.all)$('tbmore').click();
 setTimeout(()=>{el.scrollIntoView({behavior:'smooth',block:'center'});if(r){r.classList.add('fl');setTimeout(()=>r.classList.remove('fl'),1600)}},60)}
