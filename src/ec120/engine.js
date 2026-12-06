/* ================= EC120 final deck engine ================= */
const SDC=(window.SD_COURSES||[]).find(c=>c.id==='ec120');
const EXAM=(SDC&&SDC.exam)||Date.UTC(2026,11,17,13,30,0); // Thu Dec 17 2026, 8:30 am Toronto
const EXAM_TEXT=(SDC&&SDC.examText)||'Final Thu Dec 17 · 8:30 to 10:30 am';
const KEY='ec120deck.v1';
const DAY=864e5;
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36);};
BANK.forEach((b,i)=>{b.id='q'+hash(b.t+'|'+b.q+'|'+(b.o||[]).join('|'));b.i=i;});
CARDS.forEach(c=>{c.id='c'+hash(c.t+'|'+c.f);});
DRILLS.forEach(d=>{d.id=d.id||'d'+hash(d.name);});
const BYID={};BANK.forEach(b=>BYID[b.id]=b);
const UNIT=id=>UNITS.find(u=>u.id===id);
const PARTS=[[1,'Foundations','Ch 1 to 4'],[2,'Analyzing markets','Ch 5 to 8'],[3,'Applications and policy','Ch 9 to 13'],[4,'Market power and strategy','Ch 14 to 17'],[5,'Advanced decisions','Ch 18 to 20']];
const ubank=t=>BANK.filter(b=>b.t===t);

/* ---------- state ---------- */
const fresh=()=>({mc:{},flag:{},read:{},cards:{},mocks:[],cur:null,sheet:{off:{},my:''},drill:{},lpos:null,theme:'auto',diag:null});
let S=fresh();
try{const r=localStorage.getItem(KEY);if(r)S=Object.assign(fresh(),JSON.parse(r));}catch(e){}
const LOAD_T=S._t||0;
let cloud=null,pushT=null,syncNote='Progress is saved in this browser.';
const H=window.EC120_HOST||null;
const pack=()=>{let ready=null;try{ready=readiness().pct;}catch(e){}return {s:JSON.stringify(S),t:S._t||Date.now(),sum:{ready,at:Date.now()}};};
const cloudPush=()=>{if(!cloud)return;clearTimeout(pushT);pushT=setTimeout(()=>{pushT=null;cloud.set(pack()).catch(e=>{if(e&&e.code!=='unavailable'){cloud=null;syncNote='Progress is saved in this browser.';setSync();}});},H?4000:1200);};
const save=()=>{S._t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}cloudPush();updateTopBar();};
const flush=()=>{if(cloud&&pushT){clearTimeout(pushT);pushT=null;try{cloud.set(pack(),true);}catch(e){}}};
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
const setSync=()=>{const sn=document.getElementById('syncNote');if(sn)sn.textContent=syncNote;};
(async()=>{try{
  if(!H)return;
  if(!H.user){syncNote=H.offline?'You are offline, so account sync is paused. Progress is saved in this browser.':'You are studying as a guest, so progress stays in this browser. Create a free account to keep it on every device.';setSync();return;}
  const ref={get:async()=>H.remote,set:(o,keep)=>H.set(o,keep)};
  const d=await ref.get();const local=LOAD_T,remote=(d&&d.t)||0;
  if(d&&d.s&&remote>local){try{S=Object.assign(fresh(),JSON.parse(d.s));try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}applyTheme();showTab(tab);}catch(e){}}
  cloud=ref;syncNote='Progress saves to your Study Deck account, so it follows you to any device where you log in.';
  if(remote<local||(d&&d.s&&remote===local&&!d.sum))cloudPush();
  setSync();
}catch(e){}})();

/* ---------- helpers ---------- */
const ctx=el=>typeof el==='string'?document.querySelector(el):el;
const $=(s,el=document)=>ctx(el).querySelector(s);
const $$=(s,el=document)=>[...ctx(el).querySelectorAll(s)];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const L='ABCDEFG';
const shuffle=(a,rnd=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const seeded=seed=>{let x=0;for(const c of String(seed))x=(x*31+c.charCodeAt(0))>>>0;x=x||1;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};};
const pct=(a,b)=>b?Math.round(100*a/b):0;
const confirm2=(btn,fn,label='Tap again to confirm')=>{if(btn.dataset.armed){fn();return;}const t=btn.textContent;btn.dataset.armed=1;btn.textContent=label;btn.classList.add('again');setTimeout(()=>{if(document.body.contains(btn)){delete btn.dataset.armed;btn.textContent=t;btn.classList.remove('again');}},4000);};
const fmtMin=ms=>{const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

/* ---------- figures: supply-and-demand style graphs drawn from data ---------- */
function drawFig(f,cap){
  if(typeof f==='string')f=FIGS[f];if(!f)return '';
  const W=f.w||360,Hh=f.h||250,ml=46,mr=16,mt=14,mb=38;
  const [x0,x1]=f.x||[0,10],[y0,y1]=f.y||[0,10];
  const X=v=>ml+(v-x0)/(x1-x0)*(W-ml-mr),Y=v=>Hh-mb-(v-y0)/(y1-y0)*(Hh-mt-mb);
  let s='';
  (f.areas||[]).forEach(a=>{const pts=a.p;s+=`<polygon class="ar ${a.c||'a'}" points="${pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}"/>`;
    if(a.l){const cx=a.at?a.at[0]:pts.reduce((t,p)=>t+p[0],0)/pts.length,cy=a.at?a.at[1]:pts.reduce((t,p)=>t+p[1],0)/pts.length;s+=`<text class="arl" x="${X(cx).toFixed(1)}" y="${(Y(cy)+4).toFixed(1)}" text-anchor="middle">${esc(a.l)}</text>`;}});
  (f.hl||[]).forEach(h=>{s+=`<line class="ln ${h.c||'m'} dash" x1="${X(x0)}" y1="${Y(h.y)}" x2="${X(h.to!=null?h.to:x1)}" y2="${Y(h.y)}"/>`;if(h.l)s+=`<text class="ll ${h.c||'m'}" x="${X(h.to!=null?h.to:x1)-2}" y="${Y(h.y)-5}" text-anchor="end">${esc(h.l)}</text>`;});
  (f.vl||[]).forEach(v=>{s+=`<line class="ln ${v.c||'m'} dash" x1="${X(v.x)}" y1="${Y(y0)}" x2="${X(v.x)}" y2="${Y(v.to!=null?v.to:y1)}"/>`;if(v.l)s+=`<text class="ll ${v.c||'m'}" x="${X(v.x)+4}" y="${Y(v.to!=null?v.to:y1)+12}">${esc(v.l)}</text>`;});
  (f.pts||[]).forEach(p=>{if(p.g!==false){s+=`<polyline class="gd" points="${X(x0)},${Y(p.p[1])} ${X(p.p[0])},${Y(p.p[1])} ${X(p.p[0])},${Y(y0)}"/>`;}});
  (f.lines||[]).forEach(l=>{const pts=l.p;s+=`<polyline class="ln ${l.c||'d'}${l.dash?' dash':''}" points="${pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}"/>`;
    if(l.l){const e=l.at||pts[pts.length-1];s+=`<text class="ll ${l.c||'d'}" x="${(X(e[0])+(l.dx||4)).toFixed(1)}" y="${(Y(e[1])+(l.dy||4)).toFixed(1)}">${esc(l.l)}</text>`;}});
  (f.pts||[]).forEach(p=>{s+=`<circle class="pt" cx="${X(p.p[0])}" cy="${Y(p.p[1])}" r="3.4"/>`;if(p.l)s+=`<text class="ptl" x="${X(p.p[0])+(p.dx||6)}" y="${Y(p.p[1])+(p.dy||-6)}">${esc(p.l)}</text>`;});
  s+=`<polyline class="ax" points="${ml},${mt-4} ${ml},${Hh-mb} ${W-mr+4},${Hh-mb}"/>`;
  (f.xt||[]).forEach(t=>{const v=Array.isArray(t)?t[0]:t,lab=Array.isArray(t)?t[1]:t;s+=`<line class="ax" x1="${X(v)}" y1="${Hh-mb}" x2="${X(v)}" y2="${Hh-mb+4}"/><text class="tk" x="${X(v)}" y="${Hh-mb+16}" text-anchor="middle">${esc(lab)}</text>`;});
  (f.yt||[]).forEach(t=>{const v=Array.isArray(t)?t[0]:t,lab=Array.isArray(t)?t[1]:t;s+=`<line class="ax" x1="${ml-4}" y1="${Y(v)}" x2="${ml}" y2="${Y(v)}"/><text class="tk" x="${ml-7}" y="${Y(v)+4}" text-anchor="end">${esc(lab)}</text>`;});
  s+=`<text class="al" x="${W-mr}" y="${Hh-6}" text-anchor="end">${esc(f.xl||'Quantity')}</text><text class="al" x="6" y="${mt+2}">${esc(f.yl||'Price')}</text>`;
  const c=cap||f.cap;
  return `<figure class="fig"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(c||'graph')}">${s}</svg>${c?`<figcaption>${esc(c)}</figcaption>`:''}</figure>`;
}
const mountFigs=el=>$$('[data-fig]',el).forEach(d=>{if(!d.dataset.done){d.outerHTML=drawFig(d.dataset.fig,d.dataset.cap);}});

/* ---------- theme, countdown ---------- */
const applyTheme=()=>{const t=S.theme||'auto';if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;const b=$('#themeBtn');if(b)b.textContent='Theme: '+t[0].toUpperCase()+t.slice(1);};
$('#themeBtn').onclick=()=>{S.theme={auto:'light',light:'dark',dark:'auto'}[S.theme||'auto'];applyTheme();save();};
const countdown=()=>{const el=$('#countdown');if(!el)return;const ms=EXAM-Date.now();if(ms<=0){el.textContent='';return;}const h=Math.floor(ms/3.6e6),d=Math.floor(h/24);el.textContent=d>=1?`${d}d ${h%24}h left`:`${h}h ${Math.floor(ms/6e4)%60}m left`;};
countdown();setInterval(countdown,60000);
{const e=$('#examLine');if(e)e.textContent='EC120 · '+EXAM_TEXT;}
const updateTopBar=()=>{const r=$('#rprog');if(r)r.style.width=readiness().pct+'%';};

/* ---------- answer records ---------- */
const rec=(id,j)=>{const b=BYID[id];const ok=j===b.a;const r=S.mc[id]||{n:0,c:0};r.n++;if(ok)r.c++;r.last=ok?1:0;r.j=j;r.t=Date.now();S.mc[id]=r;return ok;};
const triedIn=t=>ubank(t).filter(b=>S.mc[b.id]);
const unitAcc=t=>{let n=0,c=0;ubank(t).forEach(b=>{const r=S.mc[b.id];if(r){n++;c+=r.last;}});
  (S.mocks||[]).forEach(m=>m.res&&m.res[t]&&(n+=m.res[t][1]*0.5,c+=m.res[t][0]*0.5));return {n,c,p:n?c/n:null};};
const missed=()=>BANK.filter(b=>S.mc[b.id]&&S.mc[b.id].last===0);
const flagged=()=>BANK.filter(b=>S.flag[b.id]);
function readiness(){
  let tot=0;const per=UNITS.map(u=>{const bk=ubank(u.id);const tried=triedIn(u.id).length;const a=unitAcc(u.id);
    const cover=bk.length?Math.min(1,tried/Math.min(bk.length,12)):0;const acc=a.p==null?0:a.p;const read=S.read[u.id]?1:0;
    const v=0.15*read+0.35*cover+0.5*acc*cover;tot+=v;return {u,v,tried,acc:a.p,n:bk.length};});
  return {pct:Math.round(100*tot/UNITS.length),per};
}

/* ---------- option order: word options are shuffled (fixed per question) so answer letters are spread out;
   number options, lists like "(i) and (ii)", single letters and "both/either/none" options keep the written order ---------- */
const ORD={};
function dispOrder(b){if(ORD[b.id])return ORD[b.id];let ord=b.o.map((x,i)=>i);const tx=b.o.map(x=>String(x).replace(/<[^>]+>/g,'').trim());
  const numeric=tx.every(s=>/^[$−\-+]?\$?\d/.test(s));const fixed=b.keep||numeric||tx.every(s=>s.length<=2)||tx.some(s=>/^(both|either|all of|none|neither)\b/i.test(s)||/^\((i|ii|iii|iv)\)/.test(s));
  if(!fixed)ord=shuffle(ord,seeded(b.id));return ORD[b.id]=ord;}
/* ---------- question card ---------- */
// renders one multiple-choice question into host. o.mode: 'practice' (reveal on click) or 'mock' (just select)
function qCard(b,o={}){
  const u=UNIT(b.t);const r=S.mc[b.id];
  const ord=o.order||dispOrder(b);
  const fig=b.fig?drawFig(b.fig):'';
  const meta=`<div class="meta"><span class="tag">Ch ${u.n} · ${esc(u.short)}</span>${b.src?`<span>${esc(b.src)}</span>`:''}${b.calc?'<span class="tag gold">Calculation</span>':''}${o.mode!=='mock'&&r?`<span>${r.c}/${r.n} right before</span>`:''}<span style="flex:1"></span><button class="flag" type="button" data-flag aria-pressed="${!!S.flag[b.id]}">Not sure</button></div>`;
  return `<div class="q" data-q="${b.id}">${o.head||''}${meta}<div class="stem">${b.q}</div>${fig}<div class="opts">${ord.map((j,k)=>`<div class="optw"><button class="opt" type="button" data-j="${j}"><b>${L[k]}</b><span>${b.o[j]}</span></button><button class="xo" type="button" data-x="${j}" title="Cross out this option" aria-label="Cross out option ${L[k]}">✕</button></div>`).join('')}</div><div class="sol" hidden></div>${o.foot||''}</div>`;
}
const solAdd=b=>`<p class="addrow"><button class="linkbtn" type="button" data-add>+ Add this to my cheat sheet</button></p>`;
const solText=b=>{const d=document.createElement('div');d.innerHTML=b.s;const p=d.querySelector('p:last-child')||d;return p.textContent.replace(/\s+/g,' ').trim();};
const wireAdd=(el,b)=>{const a=$('[data-add]',el);if(a)a.onclick=()=>{const ok=addToSheet(b.t,solText(b));a.textContent=ok?'Added to your cheat sheet ✓ (edit it in the Cheat sheet tab)':'Already on your sheet';a.disabled=true;};};
const STRUCK={};
function wireQ(el,b,o={}){
  $$('.xo',el).forEach(x=>{const j=+x.dataset.x;const sk=b.id;STRUCK[sk]=STRUCK[sk]||{};const set=()=>{const op=x.previousElementSibling;op.classList.toggle('struck',!!STRUCK[sk][j]);x.setAttribute('aria-pressed',!!STRUCK[sk][j]);};set();x.onclick=e=>{e.stopPropagation();STRUCK[sk][j]=!STRUCK[sk][j];set();};});
  const f=$('[data-flag]',el);f.onclick=()=>{S.flag[b.id]=!S.flag[b.id];if(!S.flag[b.id])delete S.flag[b.id];f.setAttribute('aria-pressed',!!S.flag[b.id]);save();};
  const btns=$$('.opt',el);
  if(o.mode==='mock'){const pick=o.picked;btns.forEach(x=>{if(pick!=null&&+x.dataset.j===pick)x.classList.add('picked');x.onclick=()=>{btns.forEach(y=>y.classList.remove('picked'));x.classList.add('picked');o.onPick&&o.onPick(+x.dataset.j);};});return;}
  const reveal=(j,quiet)=>{btns.forEach(x=>{x.disabled=true;const v=+x.dataset.j;if(v===b.a)x.classList.add('right');else if(v===j)x.classList.add('wrong');});
    const ok=j===b.a;const sol=$('.sol',el);const k=(o.order||dispOrder(b)).indexOf(b.a);
    sol.innerHTML=`<p>${ok?'<span class="ok">Right.</span>':'<span class="miss">Not quite.</span>'} The answer is <b>${L[k]}</b>.</p>${b.s}${solAdd(b)}`;sol.hidden=false;mountFigs(sol);wireAdd(sol,b);
    if(!quiet)o.onAnswer&&o.onAnswer(ok);};
  btns.forEach(x=>x.onclick=()=>{const j=+x.dataset.j;const ok=rec(b.id,j);save();reveal(j);});
  if(o.showPrev&&S.mc[b.id]&&S.mc[b.id].j!=null)reveal(S.mc[b.id].j,true);
}

/* ---------- tabs and routing ---------- */
const TABS=['start','learn','practice','drills','mock','cards','sheet','progress'];
let tab='start';
const setHash=h=>{try{history.replaceState(null,'','#'+h);}catch(e){}};
const showTab=(t,sub)=>{if(!TABS.includes(t))t='start';if($('#sheetPanel')&&t!=='practice'&&t!=='mock')sheetPanel();tab=t;$$('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t?'true':'false'));TABS.forEach(p=>{const el=$('#pane-'+p);if(el)el.hidden=p!==t;});
  ({start:renderStart,learn:renderLearn,practice:renderPractice,drills:renderDrills,mock:renderMock,cards:renderCards,sheet:renderSheet,progress:renderProgress})[t](sub);
  setHash(t+(t==='learn'?'/'+LP.u:''));scrollTo({top:0});};
$$('.tab').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));

/* ================= START ================= */
function renderStart(){
  const R=readiness();const done=Object.keys(S.mc).length;const m=missed().length;
  const next=UNITS.find(u=>!S.read[u.id])||UNITS[0];
  const lastMock=(S.mocks||[]).filter(x=>x.done).slice(-1)[0];
  $('#pane-start').innerHTML=`
  <div class="card"><span class="eyebrow">How the final works</span>
   <ul class="facts" style="margin-top:8px">
    <li><b>80</b><span>multiple-choice questions, Scantron, pencil</span></li>
    <li><b>2 hours</b><span>about 90 seconds a question</span></li>
    <li><b>Ch 1 to 20</b><span>cumulative: every chapter, midterm material included</span></li>
    <li><b>1 sheet</b><span>8.5 × 11, both sides, plus a calculator</span></li>
   </ul>
   <p class="small" style="margin-top:10px">From the instructor's final exam page and cover sheet on MyLS. The format matches the midterm (40 questions in 60 minutes), so the midterm's mix of definition, graph and calculation questions is the best guide. Always check MyLS for the room and any updates.</p></div>
  <div class="grid3">
   <button class="tile" data-go="diag"><b>Find your weak chapters</b><span class="small">${S.diag&&S.diag.done?`Last check: ${S.diag.score}/20. Run it again any time.`:'20 questions, one from each chapter, about 25 minutes. Tells you where to start.'}</span></button>
   <button class="tile" data-go="learn"><b>${S.read[next.id]?'Review the lessons':'Learn: Ch '+next.n+' · '+esc(next.short)}</b><span class="small">20 short lessons with the graphs, formulas and exam traps for each chapter.</span></button>
   <button class="tile" data-go="mock"><b>${lastMock?'Mock final again':'Take a mock final'}</b><span class="small">${lastMock?`Last mock: ${lastMock.score}/${lastMock.ids.length}. `:''}80 questions, 2 hours, scored by chapter.</span></button>
   <button class="tile" data-go="drills"><b>Number drills</b><span class="small">Elasticity, tax incidence, surplus, MR = MC, expected value and more, with new numbers every time.</span></button>
   <button class="tile" data-go="sheet"><b>Your cheat sheet</b><span class="small">${S.sheet&&S.sheet.made?'Built. Edit it, add to it, or rebuild it from your progress.':'One sheet is allowed. Have it made from your progress, or build your own, then print.'}</span></button>
   <button class="tile" data-go="redo"><b>Redo what you missed</b><span class="small">${m?m+' question'+(m>1?'s':'')+' to redo.':'Nothing missed yet.'} ${flagged().length?flagged().length+' marked not sure.':''}</span></button>
  </div>
  <div class="card"><h3 style="margin-top:0">Ready for the final: ${R.pct}%</h3><div class="meter"><i style="width:${R.pct}%"></i></div>
   <p class="small">Counts lessons read, how much of each chapter's bank you've tried, and how many you got right. ${done} questions answered so far.</p>
   <div class="grid2" style="margin-top:8px">${PARTS.map(p=>{const us=UNITS.filter(u=>u.part===p[0]);const v=Math.round(100*R.per.filter(x=>x.u.part===p[0]).reduce((t,x)=>t+x.v,0)/us.length);return `<div><div class="row-btns" style="justify-content:space-between"><b style="font-size:13.5px">Part ${p[0]}: ${p[1]}</b><span class="small">${p[2]} · ${v}%</span></div><div class="meter ${v>=70?'g':v>=40?'w':''}"><i style="width:${v}%"></i></div></div>`;}).join('')}</div></div>
  <div class="card"><h3 style="margin-top:0">80 questions in 2 hours: how to play it</h3>
   <ul class="small" style="font-size:14px;color:var(--ink);line-height:1.6;padding-left:20px;margin:0">
    <li><b>Pace:</b> 90 seconds a question. Checkpoints: question 20 by 0:30, 40 by 1:00, 60 by 1:30, leaving 10 to 15 minutes for skipped questions and a Scantron check.</li>
    <li><b>Two passes:</b> answer everything you know first. Circle long calculations on the paper and come back. Easy definition questions are worth exactly as much as the hard ones.</li>
    <li><b>Bubble as you go.</b> The cover sheet says there's no extra time to transfer answers to the Scantron.</li>
    <li><b>Never leave a blank.</b> The instructions don't mention any penalty for wrong answers, so guess on anything you can't finish.</li>
    <li><b>Cross out</b> options you've ruled out (practise with the ✕ beside each option here). With two options left, check the exact wording: "definitely" vs "ambiguous", demand vs quantity demanded.</li>
    <li><b>Use your sheet</b> for formulas and tables, not for learning. If a lookup takes more than 20 seconds, the sheet needs reorganizing.</li>
   </ul>
   <details class="more" style="margin-top:10px"><summary>The traps that cost the most marks</summary>
    <div class="tbl"><table class="brk"><tr><th>Trap</th><th>Check</th><th></th></tr>
    <tr><td>Shift vs movement</td><td>Own price → movement (quantity demanded/supplied). Anything else → shift.</td><td><button class="btn" data-tr="c2">Ch 2</button></td></tr>
    <tr><td>Total vs marginal</td><td>Hiring and buying use the <b>change</b> (extra output, MB), never totals.</td><td><button class="btn" data-tr="c1">Ch 1</button></td></tr>
    <tr><td>Two shifts at once</td><td>One of P or Q is "ambiguous". Pick the option that says so.</td><td><button class="btn" data-tr="c4">Ch 4</button></td></tr>
    <tr><td>Elasticity upside down</td><td>%ΔQ on top; midpoint uses averages; keep the sign for cross-price.</td><td><button class="btn" data-tr="c5">Ch 5</button></td></tr>
    <tr><td>Who pays the tax</td><td>Statutory side doesn't matter; the inelastic side pays more.</td><td><button class="btn" data-tr="c6">Ch 6</button></td></tr>
    <tr><td>Non-binding controls</td><td>Ceiling above / floor below equilibrium does nothing.</td><td><button class="btn" data-tr="c6">Ch 6</button></td></tr>
    <tr><td>Absolute vs comparative</td><td>Comparative = lower opportunity cost, a ratio.</td><td><button class="btn" data-tr="c8">Ch 8</button></td></tr>
    <tr><td>Tariff revenue</td><td>t × imports <b>after</b> the tariff.</td><td><button class="btn" data-tr="c9">Ch 9</button></td></tr>
    <tr><td>Price with market power</td><td>Q from MR = MC, price from the <b>demand</b> curve.</td><td><button class="btn" data-tr="c14">Ch 14</button></td></tr>
    <tr><td>Accounting vs economic profit</td><td>Subtract forgone salary and interest.</td><td><button class="btn" data-tr="c15">Ch 15</button></td></tr>
    <tr><td>Adverse selection vs moral hazard</td><td>Hidden characteristics before / hidden actions after.</td><td><button class="btn" data-tr="c19">Ch 19</button></td></tr>
    <tr><td>Risk attitude</td><td>Taking a bet with higher EV doesn't reveal whether you're risk-averse.</td><td><button class="btn" data-tr="c20">Ch 20</button></td></tr>
    </table></div></details></div>
  <div class="card"><h3 style="margin-top:0">A good order, whatever time you have</h3>
   <ol class="small" style="font-size:14px;color:var(--ink);line-height:1.6;padding-left:20px;margin:0">
    <li>Run <b>Find your weak chapters</b>. It takes 25 minutes and tells you where your time goes furthest.</li>
    <li>Ch 14 to 20 were never on the midterm, so most people need those lessons first. Read them, then do each chapter's questions.</li>
    <li>Do the <b>number drills</b> until the calculations are automatic. On the midterm, about a third of the questions needed a calculation.</li>
    <li>Take a <b>mock final</b> under time, then redo every miss and every question you marked <b>Not sure</b>.</li>
    <li>Build your <b>cheat sheet</b> early, add to it from every question you miss (the <b>+ Add</b> link under explanations), and practise with it open so lookups are fast.</li>
   </ol></div>
  <p class="small" id="syncNote" style="text-align:center">${esc(syncNote)}</p>`;
  $$('[data-tr]','#pane-start').forEach(b=>b.onclick=()=>{PM={mode:'unit',t:b.dataset.tr};showTab('practice');});
  $$('[data-go]','#pane-start').forEach(b=>b.onclick=()=>{const g=b.dataset.go;if(g==='diag'){PM={mode:'diag'};showTab('practice');}else if(g==='redo'){PM={mode:'redo'};showTab('practice');}else if(g==='learn'){LP.u=next.id;showTab('learn');}else showTab(g);});
}

/* ================= LEARN ================= */
const LP={u:(S.lpos&&S.lpos.u)||UNITS[0].id};
function renderLearn(sub){
  if(sub&&UNIT(sub))LP.u=sub;const u=UNIT(LP.u)||UNITS[0];LP.u=u.id;S.lpos={u:u.id};
  const idx=UNITS.indexOf(u),prev=UNITS[idx-1],nxt=UNITS[idx+1];
  const rail=PARTS.map(p=>`<div class="ph">Part ${p[0]} · ${p[1]}</div>`+UNITS.filter(x=>x.part===p[0]).map(x=>{const a=unitAcc(x.id);return `<button data-u="${x.id}" aria-current="${x.id===u.id}"><span class="dot ${S.read[x.id]?(a.p!=null&&a.p>=0.7?'d':'r'):''}"></span>Ch ${x.n} · ${esc(x.short)}</button>`;}).join('')).join('');
  const sel=`<select class="rail-sel" aria-label="Chapter">${UNITS.map(x=>`<option value="${x.id}"${x.id===u.id?' selected':''}>Ch ${x.n} · ${esc(x.short)}${S.read[x.id]?' ✓':''}</option>`).join('')}</select>`;
  const chk=shuffle(ubank(u.id)).slice(0,4);
  $('#pane-learn').innerHTML=`<div class="learn"><nav class="rail" aria-label="Chapters">${rail}</nav><div style="display:flex;flex-direction:column;gap:14px;min-width:0">${sel}
   <article class="lesson"><div class="lhead"><span class="eyebrow">Chapter ${u.n} · ${esc(u.lec)} · ${esc(u.time)}</span><h2>${esc(u.title)}</h2>${u.mid?'<span class="small">This was midterm material, so it\'s also fair game on the final.</span>':'<span class="small">New since the midterm, so expect several questions on it.</span>'}</div>
   <ul class="keys">${u.k.map(k=>`<li>${k}</li>`).join('')}</ul>${u.lesson}
   <div class="check"><h3>Check yourself: 4 questions from Ch ${u.n}</h3><div id="lchk" style="display:flex;flex-direction:column;gap:12px"></div>
   <div class="row-btns" style="margin-top:12px"><button class="btn primary" id="ldone" type="button">${S.read[u.id]?'Read ✓':'Mark as read'}</button><button class="btn" id="lprac" type="button">All ${ubank(u.id).length} Ch ${u.n} questions</button><button class="btn" id="lcards" type="button">Ch ${u.n} flashcards</button></div></div>
   <div class="lnav">${prev?`<button class="btn" data-u="${prev.id}">← Ch ${prev.n}</button>`:'<span></span>'}${nxt?`<button class="btn" data-u="${nxt.id}">Ch ${nxt.n}: ${esc(nxt.short)} →</button>`:''}</div></article></div></div>`;
  const pane=$('#pane-learn');mountFigs(pane);
  const host=$('#lchk');host.innerHTML=chk.map(b=>qCard(b)).join('');chk.forEach(b=>wireQ($(`[data-q="${b.id}"]`,host),b));
  $$('[data-u]',pane).forEach(b=>b.onclick=()=>{LP.u=b.dataset.u;save();showTab('learn');});
  $('.rail-sel',pane).onchange=e=>{LP.u=e.target.value;save();showTab('learn');};
  $('#ldone').onclick=()=>{S.read[u.id]=Date.now();save();$('#ldone').textContent='Read ✓';};
  $('#lprac').onclick=()=>{PM={mode:'unit',t:u.id};showTab('practice');};
  $('#lcards').onclick=()=>{CP.t=u.id;showTab('cards');};
  save();
}

/* ================= PRACTICE ================= */
let PM={mode:null};
function practiceSet(){
  const m=PM.mode;
  if(m==='unit')return ubank(PM.t);
  if(m==='part')return BANK.filter(b=>UNIT(b.t).part===PM.p);
  if(m==='redo')return missed();
  if(m==='flag')return flagged();
  if(m==='calc')return BANK.filter(b=>b.calc);
  if(m==='graph')return BANK.filter(b=>b.fig);
  if(m==='qs')return BANK.filter(b=>b.src==='Practice quiz style');
  if(m==='new')return BANK.filter(b=>!S.mc[b.id]);
  if(m==='mix')return PM.list.map(id=>BYID[id]);
  if(m==='diag')return PM.list?PM.list.map(id=>BYID[id]):[];
  return [];
}
function renderPractice(){
  const pane=$('#pane-practice');
  if(PM.mode==='diag'&&!PM.list){const rnd=Math.random;PM.list=UNITS.map(u=>{const bk=ubank(u.id);const un=bk.filter(b=>!S.mc[b.id]);const pool=un.length?un:bk;return pool[Math.floor(rnd()*pool.length)].id;});PM.i=0;PM.score=0;PM.ans={};}
  if(!PM.mode){
    const m=missed().length,f=flagged().length,nw=BANK.filter(b=>!S.mc[b.id]).length;
    pane.innerHTML=`<div class="pane-narrow"><div class="card"><h2 style="margin-top:0">Practice</h2><p class="lede">${BANK.length} exam-style multiple-choice questions, every one with a worked explanation. They're written in the style of the EC120 midterms, the MyLS practice quizzes and the textbook's question bank.</p>
     <div class="row-btns"><button class="btn primary" data-m="mix">20 mixed from every chapter</button><button class="btn" data-m="diag">Weak-chapter check (20)</button><button class="btn" data-m="new">Only ones I haven't tried (${nw})</button></div>
     <div class="row-btns" style="margin-top:8px"><button class="btn" data-m="redo"${m?'':' disabled'}>Redo missed (${m})</button><button class="btn" data-m="flag"${f?'':' disabled'}>Marked not sure (${f})</button><button class="btn" data-m="calc">Calculations only (${BANK.filter(b=>b.calc).length})</button><button class="btn" data-m="graph">Graph questions (${BANK.filter(b=>b.fig).length})</button><button class="btn" data-m="qs">MyLS practice-quiz style (${BANK.filter(b=>b.src==='Practice quiz style').length})</button></div></div>
     ${PARTS.map(p=>`<div class="card"><div class="row-btns" style="justify-content:space-between"><h3 style="margin:0">Part ${p[0]}: ${p[1]}</h3><button class="btn" data-p="${p[0]}">All of Part ${p[0]} (${BANK.filter(b=>UNIT(b.t).part===p[0]).length})</button></div><div style="margin-top:6px">${UNITS.filter(u=>u.part===p[0]).map(u=>{const a=unitAcc(u.id);const n=ubank(u.id).length,t=triedIn(u.id).length;const v=a.p==null?null:Math.round(a.p*100);return `<div class="pgrow"><button data-u="${u.id}">Ch ${u.n} · ${esc(u.short)}</button><div class="meter ${v==null?'':v>=70?'g':v>=50?'w':'b'}"><i style="width:${v||0}%"></i></div><span class="n small">${t}/${n}</span></div>`;}).join('')}</div></div>`).join('')}</div>`;
    $$('[data-m]',pane).forEach(b=>b.onclick=()=>{const k=b.dataset.m;if(k==='mix'){PM={mode:'mix',list:shuffle(UNITS.map(u=>{const bk=ubank(u.id);const un=bk.filter(x=>!S.mc[x.id]||S.mc[x.id].last===0);const pool=un.length?un:bk;return pool[Math.floor(Math.random()*pool.length)].id;}))};}else PM={mode:k};renderPractice();scrollTo({top:0});});
    $$('[data-p]',pane).forEach(b=>b.onclick=()=>{PM={mode:'part',p:+b.dataset.p};renderPractice();scrollTo({top:0});});
    $$('[data-u]',pane).forEach(b=>b.onclick=()=>{PM={mode:'unit',t:b.dataset.u};renderPractice();scrollTo({top:0});});
    return;
  }
  const set=practiceSet();
  const title={unit:()=>'Ch '+UNIT(PM.t).n+' · '+UNIT(PM.t).short,part:()=>'Part '+PM.p+': '+PARTS[PM.p-1][1],redo:()=>'Redo what you missed',flag:()=>'Marked not sure',calc:()=>'Calculation questions',graph:()=>'Graph questions',qs:()=>'MyLS practice-quiz style',new:()=>'Questions you haven\'t tried',mix:()=>'20 mixed questions',diag:()=>'Weak-chapter check'}[PM.mode]();
  if(!set.length){pane.innerHTML=`<div class="pane-narrow"><div class="card"><h2 style="margin-top:0">${esc(title)}</h2><p class="empty">Nothing here right now.</p><button class="btn" id="pback">Back to practice</button></div></div>`;$('#pback').onclick=()=>{PM={mode:null};renderPractice();};return;}
  if(PM.i==null||PM.i>=set.length)PM.i=0;
  if(PM.mode==='diag')return renderDiag(set);
  const b=set[PM.i];
  pane.innerHTML=`<div class="pane-narrow"><div class="qnav"><button class="btn" id="pback">← All practice</button><span class="small"><b>${esc(title)}</b> · ${PM.i+1} of ${set.length}</span></div>
   <div class="row-btns pacebar"><button class="btn" id="psheet">My cheat sheet</button><button class="btn" id="ppace" aria-pressed="${!!S.pace}">Exam pace: ${S.pace?'on':'off'}</button><span class="clock small" id="pclock"></span></div>
   ${qCard(b,{})}<div class="qnav"><button class="btn" id="pprev"${PM.i?'':' disabled'}>Previous</button><button class="btn primary" id="pnext">${PM.i<set.length-1?'Next question':'Finish'}</button></div></div>`;
  wireQ($('[data-q]',pane),b,{showPrev:PM.mode!=='redo'&&PM.mode!=='new'&&PM.seen&&PM.seen[b.id]});
  PM.seen=PM.seen||{};PM.seen[b.id]=1;
  $('#psheet').onclick=sheetPanel;
  $('#ppace').onclick=()=>{S.pace=!S.pace;save();renderPractice();};
  clearInterval(window._pt);if(S.pace){const t0=Date.now();const tick=()=>{const el=$('#pclock');if(!el){clearInterval(window._pt);return;}const left=90-Math.floor((Date.now()-t0)/1000);el.textContent=left>=0?left+'s left (exam pace: 90 s a question)':'Over 90 s: on the exam, guess and move on';el.classList.toggle('late',left<0);};tick();window._pt=setInterval(tick,1000);$$('.opt',$('#pane-practice')).forEach(o=>o.addEventListener('click',()=>{clearInterval(window._pt);const s=Math.round((Date.now()-t0)/1000);const el=$('#pclock');if(el)el.textContent='Answered in '+s+' s'+(s>90?' (over pace)':'');S.paceLog=(S.paceLog||[]).concat([s]).slice(-200);save();},{once:true}));}
  $('#pback').onclick=()=>{PM={mode:null};renderPractice();};
  $('#pprev').onclick=()=>{PM.i--;renderPractice();};
  $('#pnext').onclick=()=>{if(PM.i<set.length-1){if(PM.mode==='redo'||PM.mode==='new'){/* the set shrinks as you answer; keep position */const s2=practiceSet();PM.i=Math.min(s2.indexOf(b)>=0?PM.i+1:PM.i,s2.length-1);}else PM.i++;renderPractice();scrollTo({top:0});}else{PM={mode:null};renderPractice();}};
}
function renderDiag(set){
  const pane=$('#pane-practice');
  if(PM.i>=set.length||PM.fin){
    const res=set.map(b=>[b,PM.ans[b.id]===b.a]);const sc=res.filter(r=>r[1]).length;S.diag={done:Date.now(),score:sc,miss:res.filter(r=>!r[1]).map(r=>r[0].t)};save();
    pane.innerHTML=`<div class="pane-narrow"><div class="card"><h2 style="margin-top:0">Weak-chapter check: ${sc}/20</h2><p class="lede">${sc>=16?'Strong across the board. Spend your time on mock finals and drills.':sc>=11?'A solid base. Start with the chapters below, then take a mock.':'Plenty of room to grow. Work through the lessons for the chapters below first.'}</p>
     <table class="brk"><tr><th>Chapter</th><th>Result</th><th></th></tr>${res.map(([b,ok])=>{const u=UNIT(b.t);return `<tr><td>Ch ${u.n} · ${esc(u.short)}</td><td>${ok?'<span class="ok">Right</span>':'<span class="miss">Missed</span>'}</td><td class="n">${ok?'':`<button class="btn" data-l="${u.id}">Lesson</button>`}</td></tr>`;}).join('')}</table>
     <p class="small">One question per chapter is a quick signal. Every question you answered here is saved, so misses show up in <b>Redo missed</b>.</p>
     <div class="row-btns"><button class="btn primary" id="dback">Back to practice</button></div></div></div>`;
    $$('[data-l]',pane).forEach(x=>x.onclick=()=>{LP.u=x.dataset.l;showTab('learn');});$('#dback').onclick=()=>{PM={mode:null};renderPractice();};return;}
  const b=set[PM.i];
  pane.innerHTML=`<div class="pane-narrow"><div class="qnav"><button class="btn" id="pback">← All practice</button><span class="small"><b>Weak-chapter check</b> · ${PM.i+1} of 20 · answers at the end</span></div>${qCard(b,{mode:'mock'})}<div class="qnav"><span class="small">Pick an answer, then go on. Guess if you're unsure.</span><button class="btn primary" id="pnext" disabled>${PM.i<19?'Next':'See results'}</button></div></div>`;
  wireQ($('[data-q]',pane),b,{mode:'mock',onPick:j=>{PM.ans[b.id]=j;$('#pnext').disabled=false;}});
  $('#pback').onclick=()=>{PM={mode:null};renderPractice();};
  $('#pnext').onclick=()=>{rec(b.id,PM.ans[b.id]);save();PM.i++;renderDiag(set);scrollTo({top:0});};
}

/* ================= DRILLS ================= */
let DP={id:null,cur:null};
function renderDrills(){
  const pane=$('#pane-drills');
  if(!DP.id){
    pane.innerHTML=`<div class="pane-narrow"><div class="card"><h2 style="margin-top:0">Number drills</h2><p class="lede">The calculations that keep coming up, with new numbers every time you press <b>New numbers</b>. The wrong answers are the ones you'd get from the usual slips, so a miss tells you exactly what went wrong.</p></div>
     ${PARTS.map(p=>{const ds=DRILLS.filter(d=>UNIT(d.t).part===p[0]);if(!ds.length)return '';return `<div><h3>Part ${p[0]}: ${p[1]}</h3><div class="dlist">${ds.map(d=>{const r=S.drill[d.id];return `<button class="tile" data-d="${d.id}"><b>${esc(d.name)}</b><span class="small">Ch ${UNIT(d.t).n} · ${esc(d.blurb)}</span>${r?`<span class="small">${r[1]}/${r[0]} right</span>`:''}</button>`;}).join('')}</div></div>`;}).join('')}</div>`;
    $$('[data-d]',pane).forEach(b=>b.onclick=()=>{DP={id:b.dataset.d,cur:null};renderDrills();scrollTo({top:0});});return;}
  const d=DRILLS.find(x=>x.id===DP.id);if(!DP.cur)DP.cur=d.gen();const g=DP.cur;const r=S.drill[d.id]||[0,0];
  pane.innerHTML=`<div class="pane-narrow"><div class="qnav"><button class="btn" id="dback">← All drills</button><span class="small"><b>${esc(d.name)}</b> · ${r[1]}/${r[0]} right so far</span></div>
   <div class="q" id="dq"><div class="meta"><span class="tag">Ch ${UNIT(d.t).n} · ${esc(UNIT(d.t).short)}</span><span class="tag gold">New numbers each time</span></div><div class="stem">${g.q}</div>${g.fig?drawFig(g.fig):''}<div class="opts">${g.o.map((x,k)=>`<button class="opt" data-j="${k}"><b>${L[k]}</b><span>${x}</span></button>`).join('')}</div><div class="sol" hidden></div></div>
   <div class="qnav"><span class="small">${esc(d.tip||'')}</span><button class="btn primary" id="dnew">New numbers</button></div></div>`;
  $$('#dq .opt').forEach(x=>x.onclick=()=>{const j=+x.dataset.j;$$('#dq .opt').forEach(y=>{y.disabled=true;if(+y.dataset.j===g.a)y.classList.add('right');else if(+y.dataset.j===j)y.classList.add('wrong');});
    const rr=S.drill[d.id]||[0,0];rr[0]++;if(j===g.a)rr[1]++;S.drill[d.id]=rr;save();const sol=$('#dq .sol');sol.innerHTML=`<p>${j===g.a?'<span class="ok">Right.</span>':'<span class="miss">Not quite.</span>'} The answer is <b>${L[g.a]}</b>.</p>${g.s}`;sol.hidden=false;});
  $('#dback').onclick=()=>{DP={id:null};renderDrills();};
  $('#dnew').onclick=()=>{DP.cur=null;renderDrills();};
}

/* ================= MOCK FINALS ================= */
const MOCKS=[
 {k:'A',name:'Mock Final A',n:4,mins:120,blurb:'80 questions, 4 from every chapter, 2 hours. Same format as the real final.'},
 {k:'B',name:'Mock Final B',n:4,mins:120,blurb:'80 different questions in the same format.'},
 {k:'C',name:'Mock Final C',n:4,mins:120,blurb:'80 more. A, B and C barely overlap.'},
 {k:'H',name:'Half final',n:2,mins:60,blurb:'40 questions, 2 per chapter, 60 minutes: the midterm\'s pace across the whole course.'},
 {k:'W',name:'Recent-weighted final',n:3,mins:120,wt:u=>u.n<14?3:(u.n===14?5:6),blurb:'80 questions, 2 hours, with Ch 14 to 20 doubled (5 to 6 each) and 3 from every earlier chapter. The Dec 8 review covers Ch 14–20, and recent material carries more weight.'},
 {k:'P',name:'Since the midterm',n:4,mins:72,parts:[3,4,5],blurb:'48 questions from Ch 9 to 20 only, 72 minutes. For the chapters the midterm never tested.'},
 {k:'N',name:'Fresh mock',n:4,mins:120,blurb:'80 questions picked from ones you haven\'t seen in a mock yet. New each time.'}
];
function buildMock(M){
  const units=UNITS.filter(u=>!M.parts||M.parts.includes(u.part));const ids=[];
  units.forEach(u=>{const ord=shuffle(ubank(u.id),seeded('ec120|'+u.id));let pick;const NN=M.wt?M.wt(u):M.n;
    if(M.k==='A')pick=ord.slice(0,4);else if(M.k==='B')pick=ord.slice(4,8);else if(M.k==='C')pick=ord.slice(8,12);
    else{const inM=new Set((S.mocks||[]).flatMap(m=>m.ids));const pool=shuffle(ord);pick=[...pool.filter(b=>!inM.has(b.id)),...pool.filter(b=>inM.has(b.id))].slice(0,NN);}
    if(pick.length<NN)pick=pick.concat(ord.filter(b=>!pick.includes(b)).slice(0,NN-pick.length));
    ids.push(...pick.map(b=>b.id));});
  return shuffle(ids,M.k==='N'||M.k==='H'||M.k==='P'||M.k==='W'?Math.random:seeded('mock'+M.k));
}
let mockTimer=null,MI=0;
function renderMock(){
  clearInterval(mockTimer);const pane=$('#pane-mock');const cur=S.cur;
  if(cur&&!cur.done)return mockRun();
  const hist=(S.mocks||[]).filter(m=>m.done).slice(-6).reverse();
  pane.innerHTML=`<div class="card"><h2 style="margin-top:0">Mock finals</h2><p class="lede">Written to match the real one: 80 multiple-choice questions, 2 hours, every chapter. Answers stay hidden until you submit, like the Scantron. The clock keeps running if you leave this tab, so you can come back to it.</p>
   <p class="small">The real exam's split across chapters isn't published. Mocks A, B and C give every chapter the same weight (4 questions each). Lecture 22 says the Dec 8 review covers Ch 14–20, so the Recent-weighted mock doubles those chapters in case the final leans that way.</p></div>
   <div class="grid2">${MOCKS.map(M=>{const last=(S.mocks||[]).filter(m=>m.k===M.k&&m.done).slice(-1)[0];return `<button class="tile" data-mk="${M.k}"><b>${M.name}</b><span class="small">${M.blurb}</span>${last?`<span class="small">Last time: <b>${last.score}/${last.ids.length}</b> (${pct(last.score,last.ids.length)}%)</span>`:''}</button>`;}).join('')}</div>
   ${hist.length?`<div class="card"><h3 style="margin-top:0">Your mocks</h3><table class="brk">${hist.map(m=>`<tr><td>${esc((MOCKS.find(x=>x.k===m.k)||{}).name||'Mock')}</td><td>${new Date(m.end).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</td><td class="n"><b>${m.score}/${m.ids.length}</b> · ${pct(m.score,m.ids.length)}%</td><td class="n"><button class="btn" data-rev="${m.end}">Review</button></td></tr>`).join('')}</table></div>`:''}`;
  $$('[data-mk]',pane).forEach(b=>b.onclick=()=>{const M=MOCKS.find(x=>x.k===b.dataset.mk);S.cur={k:M.k,ids:buildMock(M),ans:{},start:Date.now(),mins:M.mins,i:0};MI=0;save();renderMock();});
  $$('[data-rev]',pane).forEach(b=>b.onclick=()=>{const m=S.mocks.find(x=>String(x.end)===b.dataset.rev);if(m)mockReview(m);});
}
function mockRun(){
  const pane=$('#pane-mock');const c=S.cur;MI=Math.min(Math.max(0,c.i||0),c.ids.length-1);const b=BYID[c.ids[MI]];
  if(!b){S.cur=null;save();return renderMock();}
  const nAns=Object.keys(c.ans).length;
  pane.innerHTML=`<div class="mockbar"><b>${esc((MOCKS.find(x=>x.k===c.k)||{}).name)}</b><span class="clock" id="mclock"></span><span class="small">${nAns}/${c.ids.length} answered</span><button class="btn" id="msheet">My sheet</button><button class="btn" id="msub">Submit</button></div>
   ${qCard(b,{mode:'mock',head:`<div class="small">Question ${MI+1} of ${c.ids.length}</div>`})}
   <div class="qnav"><button class="btn" id="mprev"${MI?'':' disabled'}>Previous</button><button class="btn primary" id="mnext">${MI<c.ids.length-1?'Next':'Review answer sheet'}</button></div>
   <details class="more"${c.sheetOpen?' open':''}><summary>Answer sheet (tap a number to jump; gold underline = not sure)</summary><div class="sheet-grid" style="margin-top:8px">${c.ids.map((id,k)=>`<button data-k="${k}" class="${c.ans[id]!=null?'ans':''}${S.flag[id]?' fl':''}${k===MI?' cur':''}">${k+1}</button>`).join('')}</div></details>
   <div class="row-btns"><button class="btn" id="mquit">Abandon this mock</button></div>`;
  wireQ($('[data-q]',pane),b,{mode:'mock',picked:c.ans[b.id],onPick:j=>{c.ans[b.id]=j;save();const g=$(`.sheet-grid [data-k="${MI}"]`,pane);if(g)g.classList.add('ans');$('.mockbar .small',pane).textContent=Object.keys(c.ans).length+'/'+c.ids.length+' answered';}});
  const go=k=>{c.i=k;save();mockRun();scrollTo({top:0});};
  $('#msheet').onclick=sheetPanel;
  $('#mprev').onclick=()=>go(MI-1);
  $('#mnext').onclick=()=>{if(MI<c.ids.length-1)go(MI+1);else{c.sheetOpen=1;save();mockRun();$('details.more',pane).scrollIntoView();}};
  $$('.sheet-grid [data-k]',pane).forEach(x=>x.onclick=()=>go(+x.dataset.k));
  $('details.more',pane).ontoggle=e=>{c.sheetOpen=e.target.open?1:0;save();};
  $('#msub').onclick=e=>{const left=c.ids.length-Object.keys(c.ans).length;confirm2(e.target,mockSubmit,left?`${left} blank. Tap again to submit`:'Tap again to submit');};
  $('#mquit').onclick=e=>confirm2(e.target,()=>{S.cur=null;save();renderMock();},'Tap again to abandon');
  const tick=()=>{const el=$('#mclock');if(!el){clearInterval(mockTimer);return;}const left=c.start+c.mins*6e4-Date.now();const used=(Date.now()-c.start)/(c.mins*6e4),done=Object.keys(c.ans).length,should=Math.round(used*c.ids.length),gap=should-done;el.textContent=(left>=0?fmtMin(left)+' left':fmtMin(-left)+' over time')+(left>0&&used>0.05?(gap>3?' · '+gap+' behind pace':' · on pace'):'');el.classList.toggle('late',left<0||gap>6);};
  tick();clearInterval(mockTimer);mockTimer=setInterval(tick,1000);
}
function mockSubmit(){
  const c=S.cur;let sc=0;const res={};
  c.ids.forEach(id=>{const b=BYID[id];const ok=c.ans[id]===b.a;if(ok)sc++;res[b.t]=res[b.t]||[0,0];res[b.t][1]++;if(ok)res[b.t][0]++;if(c.ans[id]!=null)rec(id,c.ans[id]);else{const r=S.mc[id]||{n:0,c:0};r.n++;r.last=0;r.t=Date.now();S.mc[id]=r;}});
  const m={k:c.k,ids:c.ids,ans:c.ans,start:c.start,end:Date.now(),score:sc,res,done:1};
  S.mocks=(S.mocks||[]).concat([m]).slice(-12);S.cur=null;save();clearInterval(mockTimer);mockReview(m);
}
function mockReview(m){
  const pane=$('#pane-mock');const n=m.ids.length,mins=Math.round((m.end-m.start)/6e4);
  const rows=Object.keys(m.res).map(t=>[UNIT(t),m.res[t]]).sort((a,b)=>a[0].n-b[0].n);
  const weak=rows.filter(r=>r[1][0]/r[1][1]<0.75);
  pane.innerHTML=`<div class="card"><span class="eyebrow">${esc((MOCKS.find(x=>x.k===m.k)||{}).name||'Mock')}</span><h2 style="margin:4px 0">${m.score} / ${n} · ${pct(m.score,n)}%</h2><p class="small">${mins} minutes used${m.ids.length===80?' of 120':''}. ${pct(m.score,n)>=80?'That\'s an A-range result.':pct(m.score,n)>=65?'Solid. The chapters below are where the next marks are.':'Work through the chapters below, then try another mock.'}</p>
   <div class="row-btns"><button class="btn primary" id="mback">All mocks</button>${weak.length?`<button class="btn" id="mweak">Practise my weakest chapters</button>`:''}</div></div>
   <div class="card"><h3 style="margin-top:0">By chapter</h3><table class="brk">${rows.map(([u,r])=>{const v=pct(r[0],r[1]);return `<tr><td>Ch ${u.n} · ${esc(u.short)}</td><td style="width:30%"><div class="meter ${v>=75?'g':v>=50?'w':'b'}"><i style="width:${v}%"></i></div></td><td class="n">${r[0]}/${r[1]}</td></tr>`;}).join('')}</table></div>
   <h3>Every question, with explanations</h3><div class="sheet-grid">${m.ids.map((id,k)=>`<button data-k="${k}" class="${m.ans[id]===BYID[id].a?'r':'w'}">${k+1}</button>`).join('')}</div><div id="mrev" style="display:flex;flex-direction:column;gap:12px;margin-top:12px"></div>`;
  const host=$('#mrev');
  const show=k=>{const id=m.ids[k],b=BYID[id];host.innerHTML=qCard(b,{head:`<div class="small">Question ${k+1} · ${m.ans[id]==null?'left blank':'you chose '+L[m.ans[id]]}</div>`});const el=$('[data-q]',host);
    $$('.opt',el).forEach(x=>{x.disabled=true;const v=+x.dataset.j;if(v===b.a)x.classList.add('right');else if(v===m.ans[id])x.classList.add('wrong');});
    const sol=$('.sol',el);sol.innerHTML=b.s+solAdd(b);sol.hidden=false;mountFigs(sol);wireAdd(sol,b);$('[data-flag]',el).onclick=e=>{S.flag[id]=!S.flag[id];if(!S.flag[id])delete S.flag[id];e.target.setAttribute('aria-pressed',!!S.flag[id]);save();};};
  const firstWrong=m.ids.findIndex(id=>m.ans[id]!==BYID[id].a);show(firstWrong<0?0:firstWrong);
  $$('.sheet-grid [data-k]',pane).forEach(x=>x.onclick=()=>{show(+x.dataset.k);host.scrollIntoView({block:'start'});});
  $('#mback').onclick=()=>renderMock();
  const w=$('#mweak');if(w)w.onclick=()=>{const ids=weak.flatMap(([u])=>shuffle(ubank(u.id)).slice(0,5).map(b=>b.id));PM={mode:'mix',list:shuffle(ids)};showTab('practice');};
}

/* ================= FLASHCARDS ================= */
const CP={t:'all',i:0,flip:false,q:null};
const cardDue=c=>{const r=S.cards[c.id];return !r||r.due<=Date.now();};
function renderCards(){
  const pane=$('#pane-cards');
  const pool=CARDS.filter(c=>CP.t==='all'||c.t===CP.t||(CP.t.startsWith('p')&&UNIT(c.t).part===+CP.t.slice(1)));
  if(!CP.q||CP.qt!==CP.t){CP.q=shuffle(pool.filter(cardDue)).map(c=>c.id);CP.qt=CP.t;CP.flip=false;}
  const c=CARDS.find(x=>x.id===CP.q[0]);const known=pool.filter(x=>S.cards[x.id]&&S.cards[x.id].box>=2).length;
  pane.innerHTML=`<div class="card"><h2 style="margin-top:0">Flashcards</h2><p class="small">${CARDS.length} cards covering every definition, formula and rule in the lectures. <b>Again</b> brings a card back this session; <b>Got it</b> spaces it out over the coming days.</p>
   <select class="rail-sel" style="display:block;margin-top:8px" id="cpick"><option value="all">All chapters (${CARDS.length})</option>${PARTS.map(p=>`<option value="p${p[0]}"${CP.t==='p'+p[0]?' selected':''}>Part ${p[0]}: ${p[1]}</option>`).join('')}${UNITS.map(u=>`<option value="${u.id}"${CP.t===u.id?' selected':''}>Ch ${u.n} · ${esc(u.short)} (${CARDS.filter(x=>x.t===u.id).length})</option>`).join('')}</select>
   <p class="small" style="margin:8px 0 0">${known}/${pool.length} known · ${CP.q.length} left in this round</p></div>
   ${c?`<button class="fc" id="fc" type="button"><span class="tag">Ch ${UNIT(c.t).n} · ${esc(UNIT(c.t).short)}</span><div class="front">${c.f}</div>${CP.flip?`<div class="back">${c.b}</div>`:'<span class="small">Tap to flip</span>'}</button>
   <div class="row-btns" style="justify-content:center">${CP.flip?'<button class="btn again" id="cagain">Again</button><button class="btn got" id="cgot">Got it</button>':'<button class="btn primary" id="cflip">Show answer</button>'}</div>`
   :`<div class="card"><p class="lede">Nothing due in this set. ${pool.length?'Come back later, or study the whole set again.':''}</p><button class="btn" id="call">Study all ${pool.length} again</button></div>`}`;
  $('#cpick').onchange=e=>{CP.t=e.target.value;CP.q=null;renderCards();};
  if(c){$('#fc').onclick=()=>{CP.flip=!CP.flip;renderCards();};const fl=$('#cflip');if(fl)fl.onclick=()=>{CP.flip=true;renderCards();};
    const grade=ok=>{const r=S.cards[c.id]||{box:0};if(ok){r.box=Math.min(5,(r.box||0)+1);const gap=[0,1,2,4,7,12][r.box]*DAY;r.due=Math.min(Date.now()+gap,Math.max(Date.now()+36e5,EXAM-12*36e5));CP.q.shift();}else{r.box=0;r.due=Date.now();CP.q.push(CP.q.shift());}S.cards[c.id]=r;CP.flip=false;save();renderCards();};
    const a=$('#cagain'),g=$('#cgot');if(a)a.onclick=()=>grade(false);if(g)g.onclick=()=>grade(true);}
  else $('#call').onclick=()=>{CP.q=shuffle(pool).map(x=>x.id);renderCards();};
}

/* ================= STUDY SHEET (cheat sheet builder) =================
   S.sheet: off{chapter:1} hidden chapters, ed{key:html} your edits, order[keys], custom[{id,h,html}], adds[{t,txt}], my (free notes), layout 'dense'|'read', made (auto sheet date) */
const SHK=s=>s.t;                       // a chapter block's key
const sheetState=()=>{const s=S.sheet=S.sheet||{};s.off=s.off||{};s.ed=s.ed||{};s.custom=s.custom||[];s.adds=s.adds||[];s.order=s.order||[];s.layout=s.layout||'dense';return s;};
const cleanHTML=h=>String(h).replace(/<\s*(script|style|iframe|object|embed)[\s\S]*?<\/\s*\1\s*>/gi,'').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/javascript:/gi,'');
const SNUM=t=>+String(t).slice(1);
function sheetBlocks(){
  const s=sheetState();const xt=s.xtra||{};
  const chap=b=>({key:SHK(b),t:b.t,side:SNUM(b.t)<=10?1:2,h:'Ch '+UNIT(b.t).n+' · '+b.h,html:s.ed[SHK(b)]!=null?s.ed[SHK(b)]:b.html,orig:b.html,x:(SHEETX.find(x=>x.t===b.t)||{}).html});
  const ext=k=>{const e=SHEETP.find(x=>x.k===k);return e&&xt[k]?[{key:'p:'+k,t:null,side:e.side,h:e.h,html:s.ed['p:'+k]!=null?s.ed['p:'+k]:e.html,extra:1}]:[];};
  const c1=SHEET.filter(b=>SNUM(b.t)<=10).map(chap),c2=SHEET.filter(b=>SNUM(b.t)>10).map(chap);
  const cus=s.custom.map(c=>({key:'x'+c.id,t:null,side:2,h:c.h,html:c.html,custom:1}));
  let all=[...ext('formulas'),...c1,...ext('graphs'),...ext('rules'),...c2,...cus,...ext('traps'),...ext('graphs2')];
  if(s.order.length){const pos=k=>{const i=s.order.indexOf(k);return i<0?1e6+all.findIndex(b=>b.key===k):i;};all.sort((a,b)=>pos(a.key)-pos(b.key));}
  return all;
}
const figsIn=h=>String(h).replace(/<div data-fig="(\w+)"(?: data-cap="([^"]*)")?><\/div>/g,(m,f)=>{const F=FIGS[f];if(!F)return '';return drawFig(Object.assign({},F,{cap:''}));});
function sheetBody(forPanel,side){
  const s=sheetState();let bl=sheetBlocks().filter(b=>!(b.t&&s.off[b.t]));
  if(side)bl=bl.filter(b=>b.side===side);
  const withX=b=>b.t&&s.ex&&s.ex[b.t]&&b.x?'<div class="ssx">'+b.x+'</div>':'';
  const ctl=b=>forPanel?'':`<span class="ssc"><button data-up="${b.key}" title="Move up" aria-label="Move up">↑</button><button data-dn="${b.key}" title="Move down" aria-label="Move down">↓</button><button data-ed="${b.key}" title="Edit" aria-label="Edit">✎</button>${b.custom?`<button data-del="${b.key}" title="Delete" aria-label="Delete">✕</button>`:b.extra?`<button data-xoff="${b.key.slice(2)}" title="Remove" aria-label="Remove">✕</button>`:`<button data-hide="${b.t}" title="Hide this chapter" aria-label="Hide">✕</button>`}</span>`;
  let h=bl.map(b=>`<div class="blk${b.extra?' ext':''}" data-k="${b.key}"><h4>${esc(b.h)}${ctl(b)}</h4><div class="bb">${figsIn(b.html)}</div>${withX(b)}</div>`).join('');
  if(!side||side===2){
    if(s.adds.length)h+=`<div class="blk" data-k="adds"><h4>Added while practising</h4><ul class="ssadds">${s.adds.map((a,i)=>`<li>${a.t?'<b>Ch '+UNIT(a.t).n+':</b> ':''}${esc(a.txt)}${forPanel?'':` <button class="ssrm" data-rm="${i}" aria-label="Remove">✕</button>`}</li>`).join('')}</ul></div>`;
    if(s.my)h+=`<div class="blk" data-k="my"><h4>My notes</h4><p>${esc(s.my).replace(/\n/g,'<br>')}</p></div>`;
  }
  return h;
}
function sheetHTML(){
  const s=sheetState();const cls='ss '+(s.layout==='read'?'read':'');
  if(!s.split)return `<div class="${cls}">${sheetBody(false)}</div>`;
  return `<div class="sslab">Side 1 · Chapters 1–10</div><div class="${cls} side1">${sheetBody(false,1)}</div><div class="sslab">Side 2 · Chapters 11–20</div><div class="${cls} side2">${sheetBody(false,2)}</div>`;
}
// fill estimate: lay the blocks out in one column at the printed column width and compare with the columns available.
// With the side split, each side is measured against one page; otherwise everything against two pages.
function sheetFill(side){
  // lay the blocks out exactly as printed (Letter, 0.3in margins: 758 × 998 px per page) and see where the last line lands
  const s=sheetState();const rd=s.layout==='read';const n=rd?2:3,gap=12,W=758,H=998;const colW=(W-gap*(n-1))/n;
  const probe=document.createElement('div');probe.className='ss ss-probe pd '+(rd?'read':'');
  probe.innerHTML=sheetBody(true,side)+'<div class="ss-end" style="height:1px"></div>';mountFigs(probe);
  probe.style.cssText=`position:absolute;left:-99999px;top:0;width:${W}px;height:${H}px;column-count:${n};column-gap:${gap}px;column-fill:auto;font-size:${rd?11:10}px;overflow:visible`;
  document.body.appendChild(probe);const e=probe.querySelector('.ss-end');const pr=probe.getBoundingClientRect(),er=e.getBoundingClientRect();
  const col=Math.round((er.left-pr.left)/(colW+gap));const frac=(col+Math.min(1,(er.top-pr.top)/H))/n;probe.remove();
  return Math.round(100*frac/(side?1:2));
}
const fillNow=()=>{const s=sheetState();return s.split?[sheetFill(1),sheetFill(2)]:[sheetFill()];};
function addToSheet(t,txt){const s=sheetState();txt=String(txt).trim();if(!txt)return false;if(s.adds.some(a=>a.txt===txt))return false;s.adds.push({t,txt:txt.slice(0,300)});save();return true;}
// drop worked examples (from the listed order) until every side fits
function fitSheet(dropOrder){const s=sheetState();let f=fillNow();let i=0;while(f.some(x=>x>100)&&i<dropOrder.length){const t=dropOrder[i++];if(!s.ex[t])continue;const side=SNUM(t)<=10?0:1;if(s.split&&f[side]<=100)continue;delete s.ex[t];f=fillNow();}return f;}
function presetSheet(){
  const s=sheetState();s.off={};s.order=[];s.ex={};UNITS.forEach(u=>s.ex[u.id]=1);s.xtra={formulas:1,graphs:1,traps:1,rules:1,graphs2:1};s.split=1;s.layout='dense';s.made=Date.now();s.kind='preset';
  // keep examples for the calculation-heavy chapters longest
  const keep=['c5','c6','c1','c7','c8','c14','c20','c9','c11','c15','c13','c16','c19','c4','c2','c3','c10','c12','c18','c17'];
  fitSheet(keep.slice().reverse());save();
}
function autoSheet(){
  const s=sheetState();const R=readiness();s.off={};s.ex={};s.order=[];s.xtra={formulas:1,graphs:1,traps:1};s.split=1;s.layout=s.layout||'dense';s.kind='auto';
  const per=R.per.map(x=>({t:x.u.id,acc:x.acc,tried:x.tried}));
  per.forEach(x=>{if(x.acc==null||x.acc<0.75||x.tried<4)s.ex[x.t]=1;});
  const weak=per.filter(x=>s.ex[x.t]).sort((a,b)=>(a.acc==null?-1:a.acc)-(b.acc==null?-1:b.acc)).map(x=>x.t);
  s.made=Date.now();
  let f=fitSheet(weak.slice().reverse());
  if(f.some(x=>x>100)){delete s.xtra.graphs;f=fillNow();}
  save();return {weak,f};
}
let sheetEdit=false;
function renderSheet(){
  const pane=$('#pane-sheet');const s=sheetState();if(s.xtra===undefined)presetSheet();const fl=fillNow();const fill=Math.max(...fl);const nEx=Object.keys(s.ex||{}).length;const xt=s.xtra||{};
  pane.innerHTML=`<div class="card"><h2 style="margin-top:0">Your cheat sheet</h2><p class="lede">You're allowed one 8.5 × 11 sheet, both sides, typed or handwritten, and printed graphs are fine (confirmed by the instructor on the course forum). No formulas are given on the exam, so they all have to be here. On an all multiple-choice exam it's worth real marks: formulas, shifter lists and traps you can check in seconds.</p>
   <div class="grid2" style="margin-top:6px">
    <div class="tile" style="cursor:default"><b>Ready-made exam sheet</b><span class="small">Both sides filled and ready to print: Side 1 has the formula box, Chapters 1–10 with worked examples and a graph pack; Side 2 has every Rational Rule, Chapters 11–20, a list of multiple-choice traps and a second graph pack.</span><div class="row-btns"><button class="btn primary" id="sspre">${s.kind==='preset'?'Reset to the ready-made sheet':'Use the ready-made sheet'}</button></div></div>
    <div class="tile" style="cursor:default"><b>Make it for me</b><span class="small">Tailored to your progress: every chapter's rules, plus worked examples only for the chapters you're weakest on (or haven't tried yet), leaving room for your own notes.</span><div class="row-btns"><button class="btn" id="ssauto">${s.kind==='auto'?'Rebuild from my progress':'Make my sheet'}</button></div></div>
    <div class="tile" style="cursor:default"><b>Build your own</b><span class="small">Edit any block, reorder, hide chapters, add your own blocks, and add rules straight from questions you miss (the <b>+ Add to my sheet</b> button under every explanation).</span><div class="row-btns"><button class="btn" id="ssedit" aria-pressed="${sheetEdit}">${sheetEdit?'Done editing':'Edit the sheet'}</button><button class="btn" id="ssnew">+ New block</button></div></div>
   </div>
   <div class="row-btns" style="margin-top:12px;justify-content:space-between"><div class="row-btns"><span class="small">Layout:</span><button class="btn" data-lay="dense" aria-pressed="${s.layout==='dense'}">Dense (3 columns)</button><button class="btn" data-lay="read" aria-pressed="${s.layout==='read'}">Easier to read (2 columns)</button></div><button class="btn primary" id="ssprint">Print or save as PDF</button></div>
   <div style="margin-top:10px"><div class="row-btns" style="justify-content:space-between"><span class="small"><b>${s.split?'Side 1 about '+fl[0]+'% full · Side 2 about '+fl[1]+'% full':'About '+fill+'% of your two sides'}</b> ${fill>100?'· too long: hide a chapter, turn off worked examples, switch to Dense, or trim a block':fill>90?'· nearly full':'· room to add your own notes'}${nEx?' · worked examples on for '+nEx+' chapter'+(nEx>1?'s':''):''}</span></div><div class="meter ${fill>100?'b':fill>85?'w':'g'}"><i style="width:${Math.min(100,fill)}%"></i></div></div>
   <p class="small" style="margin-bottom:4px">Extras:</p>
   <div class="ss-pick"><button class="chip" data-xt="formulas" aria-pressed="${!!xt.formulas}">Formula box</button><button class="chip" data-xt="graphs" aria-pressed="${!!xt.graphs}">Graph pack</button><button class="chip" data-xt="traps" aria-pressed="${!!xt.traps}">MC traps</button><button class="chip" data-xt="rules" aria-pressed="${!!xt.rules}">Every Rational Rule</button><button class="chip" data-xt="graphs2" aria-pressed="${!!xt.graphs2}">Graph pack 2</button><button class="chip" id="sssplit" aria-pressed="${!!s.split}">Side 1: Ch 1–10 · Side 2: Ch 11–20</button><button class="chip" id="ssexall" aria-pressed="${nEx===UNITS.length}">Worked examples for every chapter</button></div>
   <p class="small" style="margin-bottom:4px;margin-top:8px">Chapters on the sheet (tap to hide or show):</p>
   <div class="ss-pick">${UNITS.map(u=>`<button class="chip" data-t="${u.id}" aria-pressed="${!s.off[u.id]}">Ch ${u.n}${s.ex&&s.ex[u.id]?' +ex':''}</button>`).join('')}</div>
   <div class="ss-my" style="margin-top:10px"><label class="small" for="ssmy"><b>Free notes</b> (printed at the end)</label><textarea id="ssmy" placeholder="Things you keep forgetting, shortcuts, your own examples...">${esc(s.my||'')}</textarea></div>
   <details class="more" style="margin-top:10px"><summary>Tips for a cheat sheet that earns marks</summary><ul class="small" style="font-size:13.5px;color:var(--ink);line-height:1.55">
    <li>Put the things you <b>look up</b>, not the things you know: formulas with the exact order (%ΔQ on top), shifter tables, the 4-way equilibrium table, the market-structure table, the bias list.</li>
    <li>Add one tiny worked example for each calculation type you miss (midpoint elasticity, tax table, MR from a demand table, METR, expected value).</li>
    <li>Group by question type as well as chapter: "graph questions", "which curve shifts", "calculations".</li>
    <li>Practise with it open (the <b>My sheet</b> button in Practice and Mock finals) so you know where everything is. On exam day you have about 90 seconds a question.</li>
    <li>Writing it by hand helps you remember it. The printed version here works as a checklist for that.</li></ul></details>
   <p class="small">Printing: Letter, 100% scale, two-sided. Check the print preview. Edits and blocks are saved to your account.</p></div>
   <div class="ss-wrap${sheetEdit?' editing':''}">${sheetHTML()}</div>`;
  mountFigs(pane);
  $('#ssauto').onclick=()=>{const r=autoSheet();renderSheet();};
  $('#sspre').onclick=()=>{presetSheet();renderSheet();};
  $$('[data-xt]',pane).forEach(b=>b.onclick=()=>{s.xtra=s.xtra||{};const k=b.dataset.xt;if(s.xtra[k])delete s.xtra[k];else s.xtra[k]=1;save();renderSheet();});
  $$('[data-xoff]',pane).forEach(b=>b.onclick=()=>{delete s.xtra[b.dataset.xoff];save();renderSheet();});
  $('#sssplit').onclick=()=>{s.split=s.split?0:1;save();renderSheet();};
  $('#ssexall').onclick=()=>{if(nEx===UNITS.length)s.ex={};else{s.ex={};UNITS.forEach(u=>s.ex[u.id]=1);}save();renderSheet();};
  $('#ssedit').onclick=()=>{sheetEdit=!sheetEdit;renderSheet();};
  $('#ssnew').onclick=()=>{s.custom.push({id:Date.now().toString(36),h:'My block',html:''});sheetEdit=true;save();renderSheet();const last=$$('.ss .blk',pane).filter(b=>b.dataset.k&&b.dataset.k[0]==='x').pop();if(last){last.scrollIntoView({block:'center'});startEdit(last.dataset.k);}};
  $$('[data-lay]',pane).forEach(b=>b.onclick=()=>{s.layout=b.dataset.lay;save();renderSheet();});
  $$('[data-t]',pane).forEach(b=>b.onclick=()=>{const t=b.dataset.t;if(s.off[t])delete s.off[t];else s.off[t]=1;save();renderSheet();});
  $$('[data-hide]',pane).forEach(b=>b.onclick=()=>{s.off[b.dataset.hide]=1;save();renderSheet();});
  $$('[data-del]',pane).forEach(b=>b.onclick=()=>confirm2(b,()=>{s.custom=s.custom.filter(c=>'x'+c.id!==b.dataset.del);save();renderSheet();},'Delete?'));
  $$('[data-rm]',pane).forEach(b=>b.onclick=()=>{s.adds.splice(+b.dataset.rm,1);save();renderSheet();});
  const move=(k,d)=>{const keys=sheetBlocks().map(b=>b.key);const i=keys.indexOf(k),j=i+d;if(j<0||j>=keys.length)return;[keys[i],keys[j]]=[keys[j],keys[i]];s.order=keys;save();renderSheet();};
  $$('[data-up]',pane).forEach(b=>b.onclick=()=>move(b.dataset.up,-1));$$('[data-dn]',pane).forEach(b=>b.onclick=()=>move(b.dataset.dn,1));
  const startEdit=k=>{const blk=$(`.ss .blk[data-k="${k}"]`,pane);if(!blk)return;const body=$('.bb',blk),h4=$('h4',blk);body.contentEditable='true';body.focus();
    const isC=k[0]==='x';if(isC){const t=h4.firstChild;const span=document.createElement('span');span.contentEditable='true';span.textContent=t.textContent;span.className='ssh';h4.replaceChild(span,t);}
    const fin=()=>{const html=cleanHTML(body.innerHTML);if(isC){const c=s.custom.find(c=>'x'+c.id===k);c.html=html;const hs=$('.ssh',h4);if(hs)c.h=hs.textContent.trim()||'My block';}else{const orig=k.startsWith('p:')?(SHEETP.find(b=>'p:'+b.k===k)||{}).html:(SHEET.find(b=>b.t===k)||{}).html;if(html===orig)delete s.ed[k];else s.ed[k]=html;}save();};
    body.addEventListener('blur',()=>{fin();},{once:false});const hs=$('.ssh',h4);if(hs)hs.addEventListener('blur',fin);
    if(!isC&&!$('.ssreset',blk)){const r=document.createElement('button');r.className='btn ssreset';r.textContent='Undo my edits to this block';r.onclick=()=>{delete s.ed[k];save();renderSheet();};blk.appendChild(r);}};
  $$('[data-ed]',pane).forEach(b=>b.onclick=()=>startEdit(b.dataset.ed));
  let tt=null;$('#ssmy').oninput=e=>{s.my=e.target.value;clearTimeout(tt);tt=setTimeout(save,400);};$('#ssmy').onchange=()=>{save();renderSheet();};
  $('#ssprint').onclick=()=>{save();sheetEdit=false;renderSheet();setTimeout(()=>window.print(),60);};
}
/* the sheet beside a question: a drawer you can open while practising or in a mock */
function sheetPanel(){
  let p=$('#sheetPanel');if(p){p.remove();document.documentElement.classList.remove('sp-open');return;}
  p=document.createElement('aside');p.id='sheetPanel';p.setAttribute('aria-label','My cheat sheet');
  p.innerHTML=`<div class="sp-top"><b>My cheat sheet</b><input type="search" id="spq" placeholder="Find on sheet (e.g. midpoint, tariff)"><button class="btn" id="spx">Close</button></div><div class="sp-body ss read">${sheetBody(true)}</div>`;
  document.body.appendChild(p);document.documentElement.classList.add('sp-open');
  $('#spx').onclick=sheetPanel;
  $('#spq').oninput=e=>{const q=e.target.value.trim().toLowerCase();$$('.sp-body .blk',p).forEach(b=>{b.hidden=q&&!b.textContent.toLowerCase().includes(q);});};
}

/* ================= PROGRESS ================= */
function renderProgress(){
  const pane=$('#pane-progress');const R=readiness();
  const answered=Object.keys(S.mc).length,right=Object.values(S.mc).filter(r=>r.last).length;
  const weak=R.per.filter(x=>x.tried>=3&&x.acc!=null).sort((a,b)=>a.acc-b.acc).slice(0,4);
  const untouched=R.per.filter(x=>!x.tried);
  pane.innerHTML=`<div class="card"><h2 style="margin-top:0">Progress</h2><div class="stat"><span><b>${R.pct}%</b> ready</span><span><b>${answered}</b>/${BANK.length} questions tried</span><span><b>${pct(right,answered)}%</b> right on last try</span><span><b>${(S.mocks||[]).filter(m=>m.done).length}</b> mocks</span><span><b>${Object.keys(S.read).length}</b>/20 lessons read</span></div></div>
   ${weak.length?`<div class="card"><h3 style="margin-top:0">Where your next marks are</h3>${weak.map(x=>`<div class="pgrow"><button data-u="${x.u.id}">Ch ${x.u.n} · ${esc(x.u.short)}</button><div class="meter b"><i style="width:${Math.round(x.acc*100)}%"></i></div><span class="n">${Math.round(x.acc*100)}%</span></div>`).join('')}<p class="small">Your lowest-scoring chapters, among those where you've tried at least 3 questions.</p></div>`:''}
   ${untouched.length?`<div class="card"><h3 style="margin-top:0">Not started</h3><div class="chips">${untouched.map(x=>`<button class="chip" data-u="${x.u.id}">Ch ${x.u.n} · ${esc(x.u.short)}</button>`).join('')}</div></div>`:''}
   <div class="card"><h3 style="margin-top:0">Every chapter</h3>${R.per.map(x=>{const a=x.acc==null?null:Math.round(x.acc*100);return `<div class="pgrow"><button data-u="${x.u.id}">Ch ${x.u.n} · ${esc(x.u.short)}${S.read[x.u.id]?' ✓':''}</button><div class="meter ${a==null?'':a>=70?'g':a>=50?'w':'b'}"><i style="width:${a||0}%"></i></div><span class="n small">${x.tried}/${x.n}</span></div>`;}).join('')}<p class="small">Bar: share right on your latest try (mock answers count half). Number: questions tried out of the chapter's bank. ✓ means the lesson is marked read.</p></div>
   <div class="card"><h3 style="margin-top:0">Start over</h3><p class="small">Clears every answer, mock, flashcard and setting in this deck.</p><button class="btn" id="preset">Reset this deck</button></div>`;
  $$('[data-u]',pane).forEach(b=>b.onclick=()=>{PM={mode:'unit',t:b.dataset.u};showTab('practice');});
  $('#preset').onclick=e=>confirm2(e.target,()=>{const th=S.theme;S=fresh();S.theme=th;save();showTab('start');},'Tap again to erase everything');
}

/* ---------- boot ---------- */
applyTheme();updateTopBar();
{const h=(location.hash||'').slice(1).split('/');if(h[0]==='learn'&&h[1]&&UNIT(h[1]))LP.u=h[1];showTab(TABS.includes(h[0])?h[0]:(S.cur&&!S.cur.done?'mock':'start'));}
