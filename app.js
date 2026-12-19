{
/* ===== Pump · app ===== */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const DAYS = ['L','M','X','J','V','S','D'];
const GROUPS = [['pecho','Pecho'],['espalda','Espalda'],['hombro','Hombro'],['biceps','Bíceps'],['triceps','Tríceps'],['abdomen','Abdomen'],['trapecio','Trapecio'],['antebrazo','Antebrazo'],['pierna','Pierna']];
const GNAME = Object.fromEntries(GROUPS);
const PUSH = ['pecho','hombro','triceps'], PULL = ['espalda','biceps','trapecio','antebrazo'];
const ICON = {
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  lib:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',
  plan:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4M16 2v4M4 10h16"/>',
  prog:'<path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  check:'<path d="M5 12l5 5 9-10"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  swap:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>'
};
const ic = (n, sz=22, col='currentColor', fill='none') => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="${fill}" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

const S = { tab:'home', ex:[], exById:{}, me:null, partner:null, names:{}, workouts:[], routines:[], favs:[], maps:{}, body:[], notes:{}, custom:[], base:[], group:'todos', q:'', together:false, plan:null, prog:null, cur:null, timer:null, ready:false, err:'' };
let db=null, user=null, audio=null;

/* ---------- helpers ---------- */
/* ---------- músculos ---------- */
const MUS = {chest:'Pecho',shoulders:'Hombros',biceps:'Bíceps',triceps:'Tríceps',forearms:'Antebrazos',abdominals:'Abdomen',lats:'Dorsales','middle back':'Espalda media','lower back':'Lumbar',traps:'Trapecio',quadriceps:'Cuádriceps',hamstrings:'Isquios',glutes:'Glúteos',calves:'Gemelos',adductors:'Aductores',abductors:'Abductores',neck:'Cuello'};
const GMUS = {pecho:['chest'],espalda:['lats','middle back'],hombro:['shoulders'],trapecio:['traps'],biceps:['biceps'],triceps:['triceps'],abdomen:['abdominals'],antebrazo:['forearms'],pierna:['quadriceps']};
const musOf = e => ({p:(e?.mp&&e.mp.length)?e.mp:(GMUS[e?.g]||[]), s:e?.ms||[]});
/* figura de frente (x 0-100) y de espaldas (x 100-200); cada zona lleva su músculo */
const BODY_SHAPES = [
 // frente
 ['neck','<rect x="45" y="22" width="10" height="7" rx="3"/>'],
 ['traps','<path d="M38 30 L45 26 L45 31 Z M62 30 L55 26 L55 31 Z"/>'],
 ['shoulders','<ellipse cx="33" cy="35" rx="7" ry="6"/><ellipse cx="67" cy="35" rx="7" ry="6"/>'],
 ['chest','<path d="M40 31 h9 v13 c-5 2 -10 1 -12 -2 c-1 -5 0 -9 3 -11z"/><path d="M60 31 h-9 v13 c5 2 10 1 12 -2 c1 -5 0 -9 -3 -11z"/>'],
 ['biceps','<ellipse cx="29" cy="47" rx="4.5" ry="8"/><ellipse cx="71" cy="47" rx="4.5" ry="8"/>'],
 ['forearms','<ellipse cx="26" cy="64" rx="4" ry="9"/><ellipse cx="74" cy="64" rx="4" ry="9"/>'],
 ['abdominals','<rect x="44" y="46" width="12" height="22" rx="4"/>'],
 ['obl','<path d="M39 47 l4 0 l0 20 l-3 -2 z M61 47 l-4 0 l0 20 l3 -2 z"/>'],
 ['abductors','<ellipse cx="38" cy="76" rx="3" ry="6"/><ellipse cx="62" cy="76" rx="3" ry="6"/>'],
 ['adductors','<path d="M47 74 l2 0 l0 18 l-4 -3 z M53 74 l-2 0 l0 18 l4 -3 z"/>'],
 ['quadriceps','<ellipse cx="42.5" cy="88" rx="5.5" ry="14"/><ellipse cx="57.5" cy="88" rx="5.5" ry="14"/>'],
 ['calvesF','<ellipse cx="42" cy="116" rx="4" ry="10"/><ellipse cx="58" cy="116" rx="4" ry="10"/>'],
 // espalda
 ['neck','<rect x="145" y="22" width="10" height="6" rx="3"/>'],
 ['traps','<path d="M150 25 L139 32 L150 45 L161 32 Z"/>'],
 ['shoulders','<ellipse cx="133" cy="35" rx="7" ry="6"/><ellipse cx="167" cy="35" rx="7" ry="6"/>'],
 ['lats','<path d="M139 37 c-3 6 -2 14 4 20 l5 -4 l0 -10 z M161 37 c3 6 2 14 -4 20 l-5 -4 l0 -10 z"/>'],
 ['middle back','<path d="M146 40 h8 v12 h-8 z"/>'],
 ['lower back','<rect x="144" y="56" width="12" height="11" rx="3"/>'],
 ['triceps','<ellipse cx="129" cy="47" rx="4.5" ry="8"/><ellipse cx="171" cy="47" rx="4.5" ry="8"/>'],
 ['forearms','<ellipse cx="126" cy="64" rx="4" ry="9"/><ellipse cx="174" cy="64" rx="4" ry="9"/>'],
 ['glutes','<ellipse cx="144" cy="74" rx="6.5" ry="6"/><ellipse cx="156" cy="74" rx="6.5" ry="6"/>'],
 ['hamstrings','<ellipse cx="143" cy="92" rx="5.5" ry="12"/><ellipse cx="157" cy="92" rx="5.5" ry="12"/>'],
 ['calves','<ellipse cx="142" cy="115" rx="4.5" ry="10"/><ellipse cx="158" cy="115" rx="4.5" ry="10"/>']
];
function bodyMap(e, h=170){
  const {p,s}=musOf(e); const col=k=>{ const kk = k==='obl'?'abdominals':k==='calvesF'?'calves':k; return p.includes(kk)?'#FF6A2B':s.includes(kk)?'#5AA9FF':'#5A5F69'; };
  const sil = x => `<g fill="#3C4048"><circle cx="${x+50}" cy="13" r="8"/><path d="M${x+36} 29 q14 -6 28 0 l8 6 l6 36 l-4 2 l-6 -24 l-2 12 l0 18 l2 46 l-6 2 l-6 -44 l-2 0 l-6 44 l-6 -2 l2 -46 l0 -18 l-2 -12 l-6 24 l-4 -2 l6 -36 z"/></g>`;
  return `<svg viewBox="0 0 200 132" height="${h}" role="img" aria-label="Músculos: ${esc(p.map(m=>MUS[m]||m).join(', '))}" style="max-width:100%">${sil(0)}${sil(100)}${BODY_SHAPES.map(([k,d])=>`<g fill="${col(k)}">${d}</g>`).join('')}<text x="50" y="130" fill="#C3C6CD" font-size="7" text-anchor="middle">Delante</text><text x="150" y="130" fill="#C3C6CD" font-size="7" text-anchor="middle">Detrás</text></svg>`;
}
const mapURL = (e) => 'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 220 150" width="440" height="300"><rect x="-10" y="-10" width="220" height="150" fill="${LIGHT?'#EEF0F4':'#30333A'}"/>${LIGHT?bodyMap(e).replace(/#3C4048/g,'#D3D7DE').replace(/#5A5F69/g,'#B9BFC9').replace(/#C3C6CD/g,'#5D636E'):bodyMap(e).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</svg>`);
const img = (id, f=1) => { const e=S.exById[id]; if(!e) return ''; if(e.noimg || e.custom) return mapURL(e); return `img/${e.im||id}-${f}.jpg`; };
const muscleChips = e => { const {p,s}=musOf(e); return `<div class="row wrap" style="gap:6px">${p.map(m=>`<span class="mchip p">${esc(MUS[m]||m)}</span>`).join('')}${s.map(m=>`<span class="mchip s">${esc(MUS[m]||m)}</span>`).join('')}</div>`; };
const e1rm = (kg, r) => (+kg>0 && +r>0) ? r1((+kg)*(1+Math.min(+r,15)/30)) : 0;

const fmtDate = ms => new Date(ms).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'});
const startOfWeek = d => { const x=new Date(d); x.setHours(0,0,0,0); const wd=(x.getDay()+6)%7; x.setDate(x.getDate()-wd); return x.getTime(); };
const uid = () => Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const nameOf = id => S.names[id] || (id===S.me ? 'Tú' : 'Tu colega');
const range = ex => (ex && (ex.g==='abdomen' || /lateral|face pull|pajaros|frontales|encogimientos|patada/.test(norm(ex.es)))) ? [12,15] : [8,12];
const incOf = ex => { const n=norm(ex.es); if(/mancuern/.test(n)) return 2; if(/barra|multipower|peso muerto/.test(n)) return 2.5; if(/maquina|polea|jalon|remo sentado/.test(n)) return 2.5; return 2; };
const r1 = n => Math.round(n*10)/10;
const todayStr = () => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const isClaude = r => !!r.claude;
const todayPlan = () => S.routines.filter(r=>r.claude && r.date===todayStr()).sort((a,b)=>(b.created||0)-(a.created||0))[0] || null;
function toast(t){ const el=document.createElement('div'); el.className='toast'; el.setAttribute('role','status'); el.textContent=t; document.body.appendChild(el); setTimeout(()=>el.remove(),2600); }

/* history of an exercise for me: list of {start, sets:[{kg,r}]} finished, newest first */
function hist(x, who=S.me){
  const out=[];
  for(const w of S.workouts){ if(w.uid!==who || !w.end) continue;
    for(const it of (w.items||[])) if(it.x===x){ const sets=(it.sets||[]).filter(s=>s.ok && +s.r>0 && !s.w); if(sets.length) out.push({start:w.start, sets}); } }
  return out.sort((a,b)=>b.start-a.start);
}
function best(x, who=S.me, before=Infinity){
  let kg=0, r=0;
  for(const w of S.workouts){ if(w.uid!==who || w.start>=before) continue; if(!w.end && w.id!==S.cur?.id) continue;
    for(const it of (w.items||[])) if(it.x===x) for(const s of (it.sets||[])) if(s.ok && +s.r>0 && !s.w){ const k=+s.kg||0; if(k>kg || (k===kg && +s.r>r)){kg=k; r=+s.r;} } }
  return {kg, r};
}
function suggest(x){
  const ex=S.exById[x]; const [lo,hi]=range(ex); const h=hist(x);
  if(!h.length){
    const ph = S.partner ? hist(x, S.partner) : [];
    if(ph.length){ const pk=r1(Math.max(...ph[0].sets.map(s=>+s.kg||0))); return {kg:pk, lo, hi, note:`${nameOf(S.partner)} hizo ${pk} kg la última vez: empieza por ahí y ajusta`}; }
    const k0 = ex && ex.k0!==undefined ? ex.k0 : '';
    if(k0===0) return {kg:0, lo, hi, note:`Con tu peso corporal: busca ${lo}–${hi} repeticiones`};
    return {kg:k0, lo, hi, note: k0!=='' ? `Peso de inicio: ${k0} kg${ex.eq==='dumbbell'?' (cada mancuerna)':''}. Si te sobra o te falta, cámbialo` : 'Primera vez: elige un peso con el que hagas '+lo+'–'+hi+' repeticiones.'};
  }
  const last=h[0].sets; const kg=r1(Math.max(...last.map(s=>+s.kg||0)));
  const pat=last.map(s=>r1(+s.kg||0)); const lastTxt=last.map(s=>`${r1(+s.kg||0)}×${s.r}`).join(', ');
  const top=last.filter(s=>r1(+s.kg||0)===kg);
  const weeks=Math.floor((Date.now()-h[0].start)/(7*864e5));
  if(weeks>=8) return {kg, pat, lo, hi, note:`Hace ${weeks} semanas que no lo haces (${lastTxt}). Empieza igual y, si va fácil, sube`};
  const inc=incOf(ex);
  if(top.every(s=>+s.r>=hi)) return {kg:r1(kg+inc), pat:pat.map(k=>r1(k+inc)), lo, hi, up:true, note:`¡Sube! ${r1(kg+inc)} kg. La última vez: ${lastTxt}`};
  const h2=h[1]?.sets; const fail = s=>s.every(z=>+z.r<lo);
  if(h2 && fail(top) && fail(h2.filter(s=>r1(+s.kg||0)===kg))) return {kg:r1(kg*0.9), pat:pat.map(k=>r1(k*0.9)), lo, hi, note:`Baja a ${r1(kg*0.9)} kg y vuelve a subir. La última vez: ${lastTxt}`};
  return {kg, pat, lo, hi, note:`Mismo peso y busca 1 repetición más. La última vez: ${lastTxt}`};
}


/* ---------- entrenador: análisis para que mejores ---------- */
const TEC={
  drop:{n:'Drop set', i:'⬇️', d:'En la última serie, al terminar baja un 25 % el peso y sigue sin descanso hasta no poder más.'},
  rp:{n:'Rest-pause', i:'⏸️', d:'En la última serie, al terminar descansa 15 s y saca 2-4 repeticiones más con el mismo peso.'},
  tempo:{n:'Tempo lento', i:'🐢', d:'Baja en 3 segundos, pausa abajo y sube fuerte. Mismo peso, mucha más tensión.'},
  top:{n:'Serie top', i:'🎯', d:'Tras calentar, una primera serie pesada de 6-8 repeticiones (+5-10 %); el resto, como siempre.'},
  ss:{n:'Superserie', i:'🔗', d:'Alterna con el ejercicio de al lado sin descanso; descansa al acabar los dos.'}
};
const G_TARGET={pecho:10, espalda:10, hombro:8, biceps:6, triceps:6, abdomen:4, trapecio:4};
function exScore(z){ return Math.max(...z.sets.map(s=> +s.kg>0 ? e1rm(+s.kg,+s.r) : +s.r)); }
function exTrend(x){ // sesiones sin mejorar y mejora en ~8 semanas
  const h=hist(x).filter(z=>Date.now()-z.start<150*864e5); if(h.length<3) return null;
  const old=[...h].reverse(); let bestS=0, since=0;
  for(const z of old){ const sc=exScore(z); if(sc>bestS*1.005){ bestS=sc; since=0; } else since++; }
  const now=exScore(h[0]); const ref=h.find(z=>Date.now()-z.start>=49*864e5) || old[0];
  const gain = ref && ref!==h[0] ? Math.round((Math.max(...h.filter(z=>z.start>ref.start).map(exScore), now)/exScore(ref)-1)*100) : 0;
  return {since, gain, n:h.length, last:h[0].start};
}
function groupSets(days=14){
  const t0=Date.now()-days*864e5; const out={};
  for(const w of S.workouts){ if(w.uid!==S.me || !w.end || w.start<t0) continue;
    for(const it of (w.items||[])){ const g=S.exById[it.x]?.g; if(!g) continue; out[g]=(out[g]||0)+(it.sets||[]).filter(s=>s.ok && !s.w).length; } }
  for(const g in out) out[g]=Math.round(out[g]*7/days); return out;
}
function weeksStreak(){ const w0=startOfWeek(Date.now()); let k=0; for(;k<30;k++){ const a=w0-(k+1)*7*864e5, b=a+7*864e5; if(!S.workouts.some(w=>w.uid===S.me&&w.end&&w.start>=a&&w.start<b)) break; } return k; }
function coachInsights(){
  const mine=S.workouts.filter(w=>w.uid===S.me&&w.end); if(!mine.length) return [];
  const lastW=Math.max(...mine.map(w=>w.start)); const away=Math.floor((Date.now()-lastW)/(7*864e5));
  const used=Object.entries(usage()).filter(([x,o])=>o.n && S.exById[x] && lastW-(o.last||0)<45*864e5).map(([x])=>x);
  const tr=used.map(x=>[x, exTrend(x)]).filter(([,t])=>t);
  const out=[];
  const stalled=tr.filter(([,t])=>t.since>=3).sort((a,b)=>b[1].since-a[1].since);
  const ups=used.filter(x=>suggest(x).up);
  const gains=tr.filter(([,t])=>t.gain>=5 && t.gain<=60 && t.n>=4).sort((a,b)=>b[1].gain-a[1].gain);
  const ws=groupSets(14); const active=mine.filter(w=>Date.now()-w.start<14*864e5).length>=2; const low=!active?[]:Object.entries(G_TARGET).filter(([g,t])=>(ws[g]||0)<t*0.6 && used.some(x=>S.exById[x].g===g));
  if(away>=3) out.push({k:'back', i:'👋', t:`Vuelves tras ${away} semanas. Las 2 primeras sesiones, mismos pesos que la última vez (o un poco menos) y sin ir al fallo: en 2-3 semanas recuperas tu nivel y seguimos subiendo.`});
  if(stalled.length>=3 && weeksStreak()>=6) out.push({k:'deload', i:'🔋', t:`Llevas ${weeksStreak()} semanas seguidas y ${stalled.length} ejercicios parados: esta semana haz descarga (mismos ejercicios, 2 series y −20 % de peso). La siguiente volverás más fuerte.`});
  if(ups.length) out.push({k:'up', i:'📈', t:`Toca subir peso en ${ups.slice(0,3).map(x=>`<b>${esc(S.exById[x].es)}</b> (${suggest(x).kg} kg)`).join(', ')}: la última vez llegaste al tope de repeticiones.`});
  for(const [x,t] of stalled.slice(0,2)){ const e=S.exById[x]; const tec=isCompound(e)?'rp':'drop'; out.push({k:'stall', i:'🧱', t:`<b>${esc(e.es)}</b>: ${t.since} sesiones sin mejorar. La próxima vez metemos <b>${TEC[tec].n.toLowerCase()}</b> en la última serie para romperlo.`}); }
  for(const [g] of low.slice(0,1)) out.push({k:'low', i:'⚖️', t:`Haces ~${ws[g]||0} series de <b>${(GNAME[g]||g).toLowerCase()}</b> a la semana; para crecer, apunta a ${G_TARGET[g]}+. Lo meto en tu próximo entreno.`});
  if(gains.length){ const [x,t]=gains[0]; out.push({k:'gain', i:'🔥', t:`<b>${esc(S.exById[x].es)}</b>: +${t.gain} % de fuerza en 2 meses. ¡Se nota!`}); }
  return out;
}

const SPLITS={2:[['Torso completo',['pecho','espalda','hombro','biceps','triceps']],['Torso completo',['espalda','pecho','hombro','triceps','biceps']]],
  3:[['Empuje',['pecho','hombro','triceps']],['Tracción',['espalda','biceps','trapecio']],['Torso completo',['pecho','espalda','hombro','biceps','triceps']]],
  4:[['Empuje',['pecho','hombro','triceps']],['Tracción',['espalda','biceps','trapecio']],['Torso completo',['pecho','espalda','hombro','biceps','triceps']],['Hombro y brazos',['hombro','biceps','triceps']]]};
const prefDays=()=>+(S.maps?.['pref:days']||0);
function splitToday(){ const d=prefDays(); if(!SPLITS[d]) return null; const done=weekInfo().week.length; if(done>=d) return {extra:true, d, done}; return {d, done, day:SPLITS[d][done], k:done+1}; }
function blockWeek(){ return (weeksStreak() % 6) + 1; }
function weekPlanCard(){
  const d=prefDays(); const done=weekInfo().week.length;
  return `<div class="card stack"><div class="row"><div class="grow"><b style="font-size:17px">Tu semana</b><div class="mut small">${d?`Semana ${blockWeek()} de 6 del bloque · ${done}/${d} hechos`:'¿Cuántos días vas a ir? Pump te reparte la semana.'}</div></div></div>
  <div class="row" style="gap:6px">${[2,3,4].map(n=>`<button class="chip ${d===n?'on':''}" data-act="prefdays" data-id="${n}">${n} días</button>`).join('')}</div>
  ${d?`<div class="wsplit">${SPLITS[d].map(([l],k)=>`<div class="${k<done?'done':k===done?'next':''}"><span>${k<done?'✓':'Día '+(k+1)}</span><b>${esc(l)}</b></div>`).join('')}</div>`:''}</div>`;
}
function weekInfo(){
  const mine=S.workouts.filter(w=>w.uid===S.me&&w.end).sort((a,b)=>b.start-a.start);
  const w0=startOfWeek(Date.now()); const week=mine.filter(w=>w.start>=w0);
  const gs={}; for(const w of week) for(const it of (w.items||[])){ const g=S.exById[it.x]?.g; if(g) gs[g]=(gs[g]||0)+(it.sets||[]).filter(z=>z.ok&&!z.w).length; }
  const last=mine[0]||null; const t0=new Date(); t0.setHours(0,0,0,0);
  const daysLast= last? Math.floor((t0.getTime()-new Date(last.start).setHours(0,0,0,0))/864e5) : null;
  const y=t0.getTime()-864e5; const row2 = mine.some(w=>w.start>=y&&w.start<t0.getTime()) && mine.some(w=>w.start>=y-864e5&&w.start<y);
  const since=Object.fromEntries(Object.keys(G_TARGET).map(g=>[g, Math.round(lastDaysOf(g))]));
  const mins5=mine.slice(0,5).map(w=>Math.round(((w.end||w.start)-w.start)/60000)).filter(m=>m>=15&&m<=150);
  const avgMins = mins5.length? Math.min(90,Math.max(30, Math.round(mins5.reduce((a,b)=>a+b,0)/mins5.length/15)*15)) : 60;
  return {week, gs, last, daysLast, row2, since, avgMins};
}
function weekText(){
  const wi=weekInfo(); const now=new Date();
  const dd=d=>new Date(d).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
  const L=[`HOY: ${now.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}, ${now.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}.`];
  L.push(wi.last? `Último entreno: ${dd(wi.last.start)} (hace ${wi.daysLast} días), «${wi.last.title||'Entreno'}».` : 'Aún no ha entrenado con Pump.');
  L.push(`Esta semana (desde el lunes): ${wi.week.length? wi.week.map(w=>`${dd(w.start)}: ${w.title||'Entreno'}`).join('; ') : 'ningún entreno todavía'}. Objetivo: 3 entrenos.`);
  L.push(`Series hechas esta semana por músculo: ${Object.keys(G_TARGET).map(g=>`${GNAME[g]} ${wi.gs[g]||0}/${G_TARGET[g]}`).join(', ')}.`);
  const pend=Object.keys(G_TARGET).filter(g=>!(wi.gs[g])&&g!=='abdomen'&&g!=='trapecio').map(g=>GNAME[g]);
  L.push(`Sin tocar esta semana: ${pend.join(', ')||'nada, todo trabajado'}.`);
  L.push(`Días desde la última vez por músculo: ${Object.entries(wi.since).map(([g,d])=>`${GNAME[g]} ${d>=99?'nunca':d}`).join(', ')}.`);
  if(wi.row2) L.push('Ha entrenado los dos últimos días seguidos.');
  { const d=prefDays(); L.push(d? `Va ${d} días por semana; reparto: ${SPLITS[d].map(z=>z[0]).join(' / ')}. Hoy tocaría el día ${Math.min(wi.week.length+1,d)}${wi.week.length>=d?' (ya cumplió: es extra)':''}.` : 'No ha dicho cuántos días por semana va (suele ir 2-3).'); L.push(`Semana ${blockWeek()} de 6 del bloque actual.`); }
  return L.join('\n');
}
function todaySuggest(){
  const wi=weekInfo(); const why=[]; const ins=coachInsights();
  const sp=splitToday(); const [label, groups]= sp&&sp.day ? sp.day : autoFocus();
  let mins=wi.avgMins; let soft=false;
  const back=ins.find(z=>z.k==='back');
  if(back){ soft=true; mins=Math.min(mins,45); why.push(`Vuelves tras ${Math.floor(wi.daysLast/7)} semanas: algo más corto y recuperando pesos.`); }
  else if(wi.row2){ soft=true; why.push('Llevas dos días seguidos: hoy más suave (o descansa, también cuenta).'); }
  const gd0=groups.slice(0,3).map(g=>[g, Math.round(lastDaysOf(g))]); const gd=(gd0.filter(z=>z[1]<99).length?gd0.filter(z=>z[1]<99):gd0).sort((a,b)=>b[1]-a[1]);
  if(!back){ const [g,d]=gd[0]; why.push(d>=99? `Nunca has hecho ${(GNAME[g]||g).toLowerCase()} aquí.` : `Hace ${d} ${d===1?'día':'días'} que no tocas ${(GNAME[g]||g).toLowerCase()}${gd[1]?` ni ${(GNAME[gd[1][0]]||'').toLowerCase()}`:''}.`); }
  if(sp&&sp.day) why.push(`Día ${sp.k} de ${sp.d} de tu semana.`); else if(sp&&sp.extra) why.push(`Ya cumpliste tus ${sp.d} días: este es extra, con lo que menos has trabajado.`); else why.push(wi.week.length? `Esta semana llevas ${wi.week.length} de 3 entrenos.` : 'Es tu primer entreno de la semana.');
  if(blockWeek()===6 && ins.some(z=>z.k==='deload')){ soft=true; why.push('Semana 6 del bloque: toca descarga.'); }
  const up=ins.find(z=>z.k==='up'); if(up && !back) why.push('Y toca subir peso en algún ejercicio 📈');
  const text=`${label.toLowerCase()}, ${mins} min${soft?', suave':''}`;
  return {label, mins, soft, why, text};
}
function coachCard(){
  const ins=coachInsights().filter(z=>z.k!=='back').slice(0,2); if(!ins.length) return '';
  return `<div class="card stack coachsay"><div class="small" style="color:var(--or2);font-weight:800;letter-spacing:.08em">TU ENTRENADOR DICE</div>${ins.map(z=>`<div class="row" style="gap:10px;align-items:flex-start"><span style="font-size:22px;line-height:1.2">${z.i}</span><div class="grow small" style="font-size:14.5px">${z.t}</div></div>`).join('')}</div>`;
}
function goalOf(x){ const sg=suggest(x); const h=hist(x); if(!h.length) return '';
  const kgS = v=> +v>0 ? v+' kg' : 'peso corporal';
  const top0=h[0].sets.filter(z=>r1(+z.kg||0)===r1(+sg.kg||0)); const r0=top0.length? Math.max(...top0.map(z=>+z.r)) : sg.lo;
  if(Date.now()-h[0].start>=28*864e5) return `${kgS(sg.kg)} × ${r0} (recupera lo de la última vez)`;
  if(sg.up) return `${kgS(sg.kg)} × ${sg.lo}+ en todas las series (sube)`;
  const top=h[0].sets.filter(z=>r1(+z.kg||0)===r1(+sg.kg||0)); const r=top.length? Math.max(...top.map(z=>+z.r)) : sg.lo;
  return `${kgS(sg.kg)} × ${Math.min(r+1, sg.hi)} (una más que la última vez)`;
}
const rirT=r=> r>=3?'deja 3 en reserva (suave)': r===2?'deja 2 en reserva': r===1?'deja 1 en reserva':'hasta el fallo';
function applyCoach(items, o={}){ // objetivos, técnicas, superseries y series extra
  const ws=groupSets(14); const mood=o.mood; const mins=o.mins||60; const active=S.workouts.filter(w=>w.uid===S.me&&w.end&&Date.now()-w.start<14*864e5).length>=2;
  items.forEach(it=>{ it.goal=goalOf(it.x); });
  const hasTec=items.some(it=>it.tec);
  const lastW=Math.max(0,...S.workouts.filter(w=>w.uid===S.me&&w.end).map(w=>w.start)); const back=Date.now()-lastW>=21*864e5;
  if(mood!=='cansado' && !hasTec && !(back && !o.force)){
    let n=0; const maxT = mood==='ganas'?3:2;
    for(const it of items){ if(n>=maxT) break; const e=S.exById[it.x]; const t=exTrend(it.x); if(!t || t.since<3) continue;
      it.tec = isCompound(e) ? (t.since%2?'rp':'top') : (t.since%2?'drop':'tempo');
      it.why = `Llevas ${t.since} sesiones sin mejorar aquí: cambiamos el estímulo.`; n++; }
    if(mood==='ganas' && n<maxT){ const iso=[...items].reverse().find(it=>!it.tec && !isCompound(S.exById[it.x]) && hist(it.x).length); if(iso){ iso.tec='drop'; iso.why='Vienes con ganas: remata el músculo en la última serie.'; n++; } }
    // superseries de antagonistas si hay poco tiempo
    if(mins<=45 || items.length>=7){ const P=[['biceps','triceps'],['pecho','espalda'],['hombro','abdomen']];
      for(const [a,b] of P){ const ia=items.findIndex(it=>!it.tec&&!it.ss&&S.exById[it.x]?.g===a&&!isCompound(S.exById[it.x])), ib=items.findIndex(it=>!it.tec&&!it.ss&&S.exById[it.x]?.g===b&&!isCompound(S.exById[it.x]));
        if(ia>=0&&ib>=0){ const id='s'+uid().slice(0,4); const A=items[ia], B=items[ib]; A.ss=B.ss=id; A.tec=B.tec='ss'; A.why=B.why=`Superserie: ${(GNAME[a]||a).toLowerCase()} y ${(GNAME[b]||b).toLowerCase()} no se pisan, así que rindes igual y ahorras unos 6 minutos.`; items.splice(items.indexOf(B),1); items.splice(items.indexOf(A)+1,0,B); } } }
  }
  if(!o.keepSets){ const seen=new Set(); for(const it of items){ const g=S.exById[it.x]?.g; if(!g||seen.has(g)||!G_TARGET[g]) continue; seen.add(g); if(active && (ws[g]||0)<G_TARGET[g]*0.6 && it.n<5 && mood!=='cansado'){ it.n++; it.why=(it.why?it.why+' ':'')+`Vas corto de series de ${(GNAME[g]||g).toLowerCase()}: una serie extra.`; } } }
  // capa profesional: esfuerzo (repeticiones en reserva), descansos y calentamiento
  const lastW2=Math.max(0,...S.workouts.filter(w=>w.uid===S.me&&w.end).map(w=>w.start)); const easy = mood==='cansado' || Date.now()-lastW2>=21*864e5;
  items.forEach(it=>{ const e=S.exById[it.x]; if(!e) return; const comp=isCompound(e);
    if(it.rir===undefined || it.rir===null || it.rir==='') it.rir = easy?3 : comp?2 : 1;
    it.rest = Math.round(restOf(it.x)/15)*15; });
  const fc=items.find(it=>isCompound(S.exById[it.x]||{es:''}) && +suggest(it.x).kg>=20); if(fc) fc.warm=true;
  return items;
}

/* ---------- carrera: niveles, divisiones, trofeos y reto semanal ---------- */
const LEVELS=[['Rookie',0,'#B9BDC6'],['Titular',1500,'#5AA9FF'],['All-Star',6000,'#FF6A2B'],['MVP',15000,'#F5C451'],['Hall of Fame',30000,'#B48CFF'],['Leyenda',60000,'#B48CFF']];
const TIERS=[['Bronce','#D08B57'],['Plata','#D4D8DF'],['Oro','#F5C451'],['Platino','#8FE0FF']];
const BADGES=[
  {k:'debut', n:'Temporada', d:'Entrenos terminados', t:[1,10,50,150], u:'entrenos', i:'ball'},
  {k:'mil', n:'Volumen de juego', d:'Series hechas en total', t:[100,500,1000,2500], u:'series', i:'stack'},
  {k:'mvp', n:'Coleccionista', d:'Récords personales batidos', t:[10,50,150,300], u:'récords', i:'star'},
  {k:'dd', n:'Doble-doble', d:'2 récords en un mismo entreno', t:[1,5,15,40], u:'veces', i:'two'},
  {k:'td', n:'Triple-doble', d:'3 récords o más en un mismo entreno', t:[1,3,10,25], u:'veces', i:'three'},
  {k:'fire', n:'On fire', d:'Semanas seguidas entrenando (tu mejor racha)', t:[3,6,12,26], u:'semanas', i:'fire', max:1},
  {k:'b2b', n:'Back-to-back', d:'Entrenar dos días seguidos', t:[1,5,15,40], u:'veces', i:'b2b'},
  {k:'buzz', n:'Buzzer beater', d:'Récord justo en la última serie de un ejercicio', t:[1,5,20,50], u:'veces', i:'clock'},
  {k:'clutch', n:'Clutch', d:'Subir de peso en 3 ejercicios el mismo día', t:[1,5,15,40], u:'veces', i:'up'},
  {k:'heavy', n:'Peso pesado', d:'Tu serie más pesada en cualquier ejercicio', t:[50,80,100,140], u:'kg', i:'weight', max:1},
  {k:'ton', n:'Tonelada', d:'Mover 5.000 kg en un entreno (kg × reps)', t:[1,10,30,80], u:'veces', i:'truck'},
  {k:'todo', n:'Todoterreno', d:'Ejercicios distintos que has hecho', t:[10,25,50,80], u:'ejercicios', i:'grid', max:1},
  {k:'duo', n:'Dúo dinámico', d:'Entrenos juntos con tu colega', t:[1,10,30,80], u:'entrenos', i:'duo'},
  {k:'early', n:'Madrugador', d:'Entrenos empezados antes de las 9:00', t:[1,5,15,40], u:'veces', i:'sun'},
  {k:'night', n:'Partido nocturno', d:'Entrenos empezados después de las 21:00', t:[1,5,15,40], u:'veces', i:'moon'},
  {k:'long', n:'Prórroga', d:'Entrenos de 75 minutos o más', t:[1,5,15,40], u:'veces', i:'timer'}
];
const BICON={
  ball:'<circle cx="12" cy="12" r="7"/><path d="M5 12h14M12 5v14M7 7c3 2 3 8 0 10M17 7c-3 2-3 8 0 10"/>',
  stack:'<path d="M5 9l7-4 7 4-7 4zM5 13l7 4 7-4M5 17l7 4 7-4"/>',
  star:'<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>',
  two:'<path d="M8 8.5a3 3 0 0 1 6 .5c0 2-6 4-6 7h6"/>',
  three:'<path d="M8.5 7h6l-3 4a3 3 0 1 1-3 4"/>',
  fire:'<path d="M12 4c1 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/>',
  b2b:'<rect x="5" y="7" width="6" height="10" rx="1"/><rect x="13" y="7" width="6" height="10" rx="1"/>',
  clock:'<circle cx="12" cy="13" r="6"/><path d="M12 10v3l2 2M10 4h4"/>',
  up:'<path d="M12 18V7M7 11l5-5 5 5"/>',
  weight:'<path d="M7 9h10l2 9H5zM10 9a2 2 0 1 1 4 0"/>',
  truck:'<path d="M4 8h10v8H4zM14 11h4l2 3v2h-6"/><circle cx="8" cy="17" r="1.5"/><circle cx="17" cy="17" r="1.5"/>',
  grid:'<rect x="5" y="5" width="5" height="5" rx="1"/><rect x="14" y="5" width="5" height="5" rx="1"/><rect x="5" y="14" width="5" height="5" rx="1"/><rect x="14" y="14" width="5" height="5" rx="1"/>',
  duo:'<circle cx="9" cy="9" r="2.5"/><circle cx="15.5" cy="9" r="2.5"/><path d="M5 18c0-3 2-5 4-5s4 2 4 5M12 18c0-3 1.5-5 3.5-5s3.5 2 3.5 5"/>',
  sun:'<circle cx="12" cy="12" r="3.5"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4"/>',
  moon:'<path d="M16 15a6 6 0 0 1-7-9 6.5 6.5 0 1 0 7 9z"/>',
  timer:'<circle cx="12" cy="13" r="6"/><path d="M12 13l3-2M12 4v3"/>'
};
const dayKey = ms => { const d=new Date(ms); d.setHours(12,0,0,0); return Math.round(d.getTime()/864e5); };
function career(ws){
  ws=ws.filter(w=>w.end).slice().sort((a,b)=>a.start-b.start);
  const bestS={}, lastMax={}, c={}, days=new Set(), weeks=new Set(), exs=new Set(), unlocks=[];
  BADGES.forEach(b=>c[b.k]=0);
  let xp=0, recs=0, sets=0, vol=0;
  const tierNow=()=>Object.fromEntries(BADGES.map(b=>[b.k,tierOf(b,c[b.k])]));
  let prevT=tierNow();
  for(const w of ws){
    let pr=0, ups=0, v=0, n=0;
    for(const it of (w.items||[])){
      const ss=(it.sets||[]).filter(s=>s.ok && +s.r>0 && !s.w); if(!ss.length) continue;
      exs.add(it.x);
      const prior=bestS[it.x]; const beats=(s,b)=>b && ((+s.kg||0)>b.kg || ((+s.kg||0)===b.kg && +s.r>b.r));
      let top={kg:-1,r:0}, run=prior?{...prior}:null, lastPr=false;
      ss.forEach((s,i)=>{ const k=+s.kg||0, r=+s.r; v+=k*r; n++; if(k>c.heavy && !S.exById[it.x]?.assist) c.heavy=k;
        if(i===ss.length-1 && prior && beats(s,run)) lastPr=true;
        if(!run || beats(s,run)) run={kg:k,r};
        if(k>top.kg || (k===top.kg && r>top.r)) top={kg:k,r}; });
      if(prior && beats(top,prior)) pr++;
      if(lastPr) c.buzz++;
      bestS[it.x]=run;
      if(lastMax[it.x]!==undefined && top.kg>lastMax[it.x]) ups++;
      lastMax[it.x]=top.kg;
    }
    c.debut++; if(pr>=2) c.dd++; if(pr>=3) c.td++; if(ups>=3) c.clutch++; if(w.group) c.duo++; if(v>=5000) c.ton++;
    const hr=new Date(w.start).getHours(); if(hr<9) c.early++; if(hr>=21) c.night++;
    if((w.end-w.start)>=75*60000) c.long++;
    const dk=dayKey(w.start); if(!days.has(dk) && days.has(dk-1)) c.b2b++; days.add(dk);
    weeks.add(startOfWeek(w.start));
    const wk=[...weeks].sort((a,b)=>a-b); let run=0, prev=null, mx=0; for(const t of wk){ run=(prev!==null && Math.round((t-prev)/(7*864e5))===1)?run+1:1; mx=Math.max(mx,run); prev=t; } c.fire=mx;
    recs+=pr; sets+=n; vol+=v; c.mil=sets; c.mvp=recs; c.todo=exs.size;
    xp += 50 + n*5 + pr*25 + (w.group?20:0);
    const nowT=tierNow(); for(const b of BADGES) if(nowT[b.k]>prevT[b.k]) unlocks.push({k:b.k, tier:nowT[b.k], t:w.start}); prevT=nowT;
  }
  return {xp, c, recs, sets, vol, n:ws.length, unlocks};
}
function levelOf(xp){ let i=0; while(i<LEVELS.length-2 && xp>=LEVELS[i+1][1]) i++; const cur=LEVELS[i], nx=LEVELS[i+1]; const span=nx[1]-cur[1]; const into=Math.max(0,xp-cur[1]); const div=Math.min(2,Math.floor(into*3/span)); const final=i===LEVELS.length-2 && xp>=nx[1];
  return {i, name:cur[0], div:['I','II','III'][div], col:cur[2], next: i<LEVELS.length-3 ? LEVELS[i+1][0] : (final?null:'Leyenda'), need:Math.max(0,nx[1]-xp), pct: final?100:Math.min(100,Math.round(into*100/span))}; }
function tierOf(b, v){ let t=0; while(t<4 && v>=b.t[t]) t++; return t; }
const myDone = () => S.workouts.filter(w=>w.uid===S.me && w.end);
const fmtN = n => Math.round(n).toLocaleString('es-ES');
function rankBadge(lv, sz=56){ return `<svg width="${sz}" height="${sz}" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="rg${lv.i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lv.col}" stop-opacity=".55"/><stop offset="1" stop-color="${lv.col}" stop-opacity=".12"/></linearGradient></defs><path d="M24 3l17 6v13c0 11-7.5 18.5-17 23C14.5 40.5 7 33 7 22V9z" fill="url(#rg${lv.i})" stroke="${lv.col}" stroke-width="2.5"/><circle cx="24" cy="21" r="8.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M15.5 21h17M24 12.5v17M19 14.5c2.8 2.4 2.8 10.6 0 13M29 14.5c-2.8 2.4-2.8 10.6 0 13" fill="none" stroke="#fff" stroke-width="1.6"/>${Array.from({length:lv.i},(_,k)=>`<path d="M${24-(lv.i-1)*3.6+k*7.2} 35.5l1.6 1.6-1.6 1.6-1.6-1.6z" fill="#fff"/>`).join('')}</svg>`; }
function medal(b, tier, sz=54){ const col = tier? TIERS[tier-1][1] : '#6A6F79'; return `<svg width="${sz}" height="${sz}" viewBox="0 0 48 48" aria-hidden="true"><path d="M15 2h7l3 9h-7zM33 2h-7l-3 9h7z" fill="${tier?'#FF6A2B':'#4A4E57'}"/><circle cx="24" cy="28" r="17" fill="${tier?col:'#43474F'}" stroke="${tier?'#fff':col}" stroke-opacity="${tier?.5:1}" stroke-width="2"/><circle cx="24" cy="28" r="13" fill="none" stroke="${tier?'#2B2E34':'#5A5F69'}" stroke-opacity=".35" stroke-width="1.5"/><g transform="translate(12 16)" fill="none" stroke="${tier?'#2B2E34':'#9A9FA9'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${BICON[b.i]}</g></svg>`; }
function levelCard(cr, link){
  const lv=levelOf(cr.xp);
  return `<div class="card lvl" ${link?'data-act="tab" data-tab="ach" role="button" tabindex="0" aria-label="Ver logros"':''} style="--c:${lv.col}">
    <div class="row">${rankBadge(lv,link?52:72)}<div class="grow"><div class="small" style="color:${lv.col};font-weight:800;letter-spacing:.08em">${esc(lv.name.toUpperCase())} ${lv.div}</div><div style="font:700 ${link?24:32}px 'Space Grotesk',sans-serif">${fmtN(cr.xp)} <span style="font-size:.55em;color:var(--mut)">XP</span></div></div>${link?`<span class="mut small">Logros ›</span>`:''}</div>
    <div class="bar" role="progressbar" aria-valuenow="${lv.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso al siguiente nivel"><i style="width:${lv.pct}%;background:linear-gradient(90deg,${lv.col},#fff8)"></i></div>
    <div class="mut small">${lv.next?`Te faltan <b style="color:var(--ink)">${fmtN(lv.need)} XP</b> para ${esc(lv.next)}`:'Leyenda absoluta. No queda nada por encima.'}</div></div>`;
}
function weekChallenge(){
  const w0=startOfWeek(Date.now()); const ws=myDone().filter(w=>w.start>=w0);
  const n=ws.length, sets=ws.reduce((a,w)=>a+(w.items||[]).reduce((b,it)=>b+(it.sets||[]).filter(s=>s.ok&&!s.w).length,0),0);
  const ring=(v,max,col,lab,val)=>{ const p=Math.min(1,v/max), R=26, L=2*Math.PI*R; return `<div class="ring"><svg width="70" height="70" viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="${R}" fill="none" stroke="#4A4E57" stroke-width="7"/><circle cx="35" cy="35" r="${R}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L*p} ${L}" transform="rotate(-90 35 35)"/></svg><b>${val}</b><span class="small mut">${lab}</span></div>`; };
  const done = n>=3 && sets>=45;
  return `<div class="card stack" style="gap:10px"><div class="row"><div class="grow"><b style="font-size:16px">Reto de la semana</b><div class="mut small">${done?'¡Reto cumplido! +semana en tu racha':'3 entrenos y 45 series antes del domingo'}</div></div>${done?'<span class="mchip p">Cumplido</span>':''}</div><div class="row" style="justify-content:space-around">${ring(n,3,'#FF6A2B','entrenos',`${n}/3`)}${ring(sets,45,'#5AA9FF','series',`${sets}/45`)}</div></div>`;
}
function viewAch(){
  const cr=career(myDone()), lv=levelOf(cr.xp);
  let h=`<div class="stack"><h2 class="title">Logros</h2>${levelCard(cr,false)}`;
  h+=`<div class="ladder">${LEVELS.slice(0,5).map((L,k)=>`<div class="${k<lv.i?'on':k===lv.i?'on now':''}" style="--c:${L[2]}"><b>${esc(L[0])}</b><span>${fmtN(L[1])}</span></div>`).join('')}</div>`;
  h+=weekChallenge();
  // próximo trofeo
  const cand=BADGES.map(b=>{ const v=cr.c[b.k], t=tierOf(b,v); if(t>=4) return null; const lo=t?b.t[t-1]:0, hi=b.t[t]; return {b,t,v,hi,p:(v-lo)/(hi-lo)}; }).filter(Boolean).sort((a,b)=>b.p-a.p)[0];
  if(cand) h+=`<div class="card row next-trophy">${medal(cand.b,cand.t+1,58)}<div class="grow"><div class="small" style="color:var(--gold);font-weight:800;letter-spacing:.08em">PRÓXIMO TROFEO</div><b style="font-size:17px">${esc(cand.b.n)} · ${TIERS[cand.t][0]}</b><div class="mut small">${esc(cand.b.d)}</div><div class="bar thin"><i style="width:${Math.round(cand.p*100)}%;background:var(--gold)"></i></div><div class="small">${fmtN(cand.v)} / ${fmtN(cand.hi)} ${esc(cand.b.u)}</div></div></div>`;
  const got=BADGES.reduce((a,b)=>a+tierOf(b,cr.c[b.k]),0);
  h+=`<div class="row"><div class="stat"><b>${fmtN(cr.n)}</b><span class="mut small">entrenos</span></div><div class="stat"><b style="color:var(--gold)">${fmtN(cr.recs)}</b><span class="mut small">récords</span></div><div class="stat"><b>${fmtN(cr.vol/1000)} t</b><span class="mut small">levantadas</span></div></div>`;
  h+=`<div class="row" style="justify-content:space-between;align-items:flex-end"><h3 style="font-size:19px">Vitrina de trofeos</h3><span class="mut small">${got}/${BADGES.length*4} medallas</span></div><div class="trophies">${BADGES.map(b=>{ const v=cr.c[b.k], t=tierOf(b,v); const nx=b.t[t]; const lo=t?b.t[t-1]:0; const p=nx!==undefined?Math.round((v-lo)*100/(nx-lo)):100; return `<div class="trophy ${t?'got':''}" style="--tc:${t?TIERS[t-1][1]:'#6A6F79'}">${medal(b,t)}<b>${esc(b.n)}</b><span class="tier">${t?TIERS[t-1][0]:'Bloqueado'}</span><span class="mut small">${esc(b.d)}</span><div class="pips">${[1,2,3,4].map(k=>`<i class="${k<=t?'on':''}" style="${k<=t?`background:${TIERS[k-1][1]}`:''}"></i>`).join('')}</div>${nx!==undefined?`<div class="bar thin"><i style="width:${p}%;background:${t?TIERS[t-1][1]:'#8A8F99'}"></i></div><span class="small">${fmtN(v)}/${fmtN(nx)} para ${TIERS[t][0]}</span>`:`<span class="small" style="color:var(--gold)">¡Completo!</span>`}</div>`; }).join('')}</div>`;
  const ul=cr.unlocks.slice(-8).reverse();
  if(ul.length) h+=`<h3 style="font-size:19px">Últimos trofeos</h3><div class="card list" style="padding:4px 14px">${ul.map(u=>{ const b=BADGES.find(x=>x.k===u.k); return `<div class="li">${medal(b,u.tier,40)}<div class="grow"><b>${esc(b.n)}</b> <span class="small" style="color:${TIERS[u.tier-1][1]}">${TIERS[u.tier-1][0]}</span><div class="mut small">${esc(fmtDate(u.t))}</div></div></div>`; }).join('')}</div>`;
  h+=`<div class="card small mut">Ganas XP al entrenar: <b style="color:var(--ink)">+50</b> por entreno, <b style="color:var(--ink)">+5</b> por serie, <b style="color:var(--ink)">+25</b> por récord y <b style="color:var(--ink)">+20</b> si vais juntos. Cada nivel tiene 3 divisiones (I, II, III). No es contra nadie: es tu carrera.</div>`;
  return h+'</div>';
}
function daySummary(fin){
  const recs=[], ups=[];
  for(const it of (fin.items||[])){ const e=S.exById[it.x]; if(!e) continue; const ss=(it.sets||[]).filter(z=>z.ok&&!z.w&&+z.r>0); if(!ss.length) continue;
    const pr=ss.filter(z=>z.pr).sort((a,b)=>(+b.kg)-(+a.kg))[0]; if(pr) recs.push(`${esc(e.es)}: <b>${+pr.kg?esc(pr.kg)+' kg × ':''}${esc(pr.r)}</b>`);
    const prev=hist(it.x).filter(z=>z.start<fin.start)[0]; if(prev){ const a=exScore({sets:ss}), b0=exScore(prev); if(b0 && a>b0*1.005) ups.push([e.es, Math.round((a/b0-1)*100)]); } }
  const days=new Set(S.workouts.filter(w=>w.uid===S.me&&(w.end||w.id===fin.id)).map(w=>new Date(w.start).toDateString())); days.add(new Date(fin.start).toDateString());
  let dr=0; for(let k=0;k<60;k++){ const d=new Date(fin.start); d.setDate(d.getDate()-k); if(days.has(d.toDateString())) dr++; else break; }
  const wr=weeksStreak()+1;
  return `<div class="card stack daysum" style="width:100%;text-align:left">
    ${recs.length?`<div><div class="small kick2">🏆 RÉCORDS DE HOY</div>${recs.map(r=>`<div class="small">${r}</div>`).join('')}</div>`:''}
    <div><div class="small kick2">📈 MEJOR QUE LA ÚLTIMA VEZ</div>${ups.length?ups.sort((a,b)=>b[1]-a[1]).slice(0,4).map(([n,p])=>`<div class="small">${esc(n)} <b style="color:#1F9D55">+${p} %</b></div>`).join(''):'<div class="small mut">Hoy igualaste tus marcas: la próxima, una repetición más.</div>'}</div>
    <div class="row" style="gap:8px"><div class="stat"><b>🔥 ${wr}</b><span class="mut small">${wr===1?'semana':'semanas seguidas'}</span></div><div class="stat"><b>📅 ${dr}</b><span class="mut small">${dr===1?'día':'días seguidos'}</span></div></div></div>`;
}
function celebrate(before, after, nsets, fin){
  const l0=levelOf(before.xp), l1=levelOf(after.xp); const gained=after.xp-before.xp;
  const news=BADGES.map(b=>[b,tierOf(b,before.c[b.k]),tierOf(b,after.c[b.k])]).filter(([,a,z])=>z>a);
  const up=l1.i>l0.i, divUp=!up && l1.div!==l0.div; const recs=after.recs-before.recs;
  openSheet(`<div class="stack celebrate" style="align-items:center;text-align:center;padding:8px 4px">
    <div class="small" style="color:var(--or2);font-weight:800;letter-spacing:.12em">FINAL DEL PARTIDO</div>
    <h2 style="font-size:34px">+${fmtN(gained)} XP</h2>
    <div class="row" style="gap:8px;justify-content:center"><span class="mchip">${nsets} series</span>${recs?`<span class="mchip p">${recs} ${recs>1?'récords':'récord'}</span>`:''}</div>
    ${up?`<div class="card stack" style="align-items:center;border-color:${l1.col};width:100%">${rankBadge(l1,90)}<div style="font:700 24px 'Space Grotesk',sans-serif;color:${l1.col}">¡Subes a ${esc(l1.name)}!</div></div>`:divUp?`<div class="card" style="width:100%;border-color:${l1.col}"><b style="color:${l1.col}">¡Subes a ${esc(l1.name)} ${l1.div}!</b></div>`:''}
    ${fin?daySummary(fin):''}
    <div style="width:100%;text-align:left">${levelCard(after,false)}</div>
    ${news.length?`<h3 style="font-size:19px;margin-top:4px">${news.length>1?'Trofeos nuevos':'Trofeo nuevo'}</h3><div class="trophies" style="width:100%">${news.map(([b,,z])=>`<div class="trophy got" style="--tc:${TIERS[z-1][1]}">${medal(b,z)}<b>${esc(b.n)}</b><span class="tier">${TIERS[z-1][0]}</span></div>`).join('')}</div>`:''}
    <button class="btn" data-act="close" style="width:100%;margin-top:6px">Genial</button></div>`);
}

/* ---------- cuerpo: peso y medidas ---------- */
const BODY=[['kg','Peso','kg'],['grasa','Grasa','%'],['cintura','Cintura','cm'],['pecho','Pecho','cm'],['brazo','Brazo','cm'],['hombros','Hombros','cm']];
function viewBody(){
  const es=S.body; const last=es[es.length-1], prev=es[es.length-2];
  let h=`<div class="card stack"><div class="row"><div class="grow"><b style="font-size:17px">Tu cuerpo</b><div class="mut small">${last?'Última vez: '+esc(fmtDate(last.t)):'Apunta tu peso y medidas cada semana o dos'}</div></div><button class="btn sm blue" data-act="bodyadd">${ic('plus',18)} Apuntar</button></div>`;
  if(last){
    h+=`<div class="bodygrid">${BODY.map(([k,l,u])=>{ const v=last[k]; if(v===undefined||v==='') return ''; const p=[...es].reverse().slice(1).find(e=>e[k]!==undefined&&e[k]!==''); const d=p? r1(v-p[k]) : null; return `<div><span class="mut small">${l}</span><b>${esc(v)} <small>${u}</small></b>${d!==null&&d!==0?`<span class="small" style="color:var(--bl)">${d>0?'▲ +':'▼ '}${esc(d)}</span>`:'<span class="small mut">—</span>'}</div>`; }).join('')}</div>`;
    if(es.filter(e=>+e.kg).length>=2) h+=`<svg class="chart" id="bodychart" role="img" aria-label="Evolución del peso"></svg><div class="mut small">Peso corporal (últimas 60 mediciones)</div>`;
    h+=`<details><summary class="small mut">Ver todas las mediciones (${es.length})</summary><div class="list" style="margin-top:6px">${[...es].reverse().slice(0,40).map(e=>`<div class="li"><div class="grow"><b>${esc(fmtDate(e.t))}</b><div class="mut small">${BODY.filter(([k])=>e[k]!==undefined&&e[k]!=='').map(([k,l,u])=>`${l} ${esc(e[k])} ${u}`).join(' · ')}</div></div><button class="btn sec sm" data-act="delbody" data-id="${esc(e.id)}" aria-label="Borrar medición">${ic('trash',16)}</button></div>`).join('')}</div></details>`;
  }
  return h+'</div>';
}
function openBody(){
  const last=S.body[S.body.length-1]||{};
  openSheet(`<div class="stack"><div class="row"><h2 class="grow" style="font-size:22px">Apuntar medidas</h2><button class="btn sec sm" data-act="close" aria-label="Cerrar">${ic('x',18)}</button></div>
  <p class="mut small" style="margin:0">Rellena solo lo que quieras. Mejor por la mañana y en ayunas para que se pueda comparar.</p>
  <div class="bodyform">${BODY.map(([k,l,u])=>`<label><span class="small mut">${l} (${u})</span><input type="number" inputmode="decimal" step="0.1" id="b_${k}" placeholder="${last[k]!==undefined&&last[k]!==''?esc(last[k]):''}"></label>`).join('')}</div>
  <button class="btn" data-act="bodysave" style="width:100%">Guardar</button></div>`);
  setTimeout(()=>$('#b_kg')?.focus(),50);
}
function drawLine(svg, pts, unit){
  if(!svg) return; const W=svg.clientWidth||600, H=170, P=28;
  if(pts.length<2){ svg.innerHTML=`<text x="${W/2}" y="${H/2}" fill="#C3C6CD" text-anchor="middle" font-size="14">Necesito al menos dos sesiones</text>`; return; }
  const mn=Math.min(...pts.map(p=>p.v)), mx=Math.max(...pts.map(p=>p.v)), sp=(mx-mn)||1;
  const X=i=>P+i*(W-2*P)/(pts.length-1), Y=v=>H-P-(v-mn)*(H-2*P)/sp;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=`<polyline fill="none" stroke="${unit==='kg'?'#FF6A2B':'#5AA9FF'}" stroke-width="3" stroke-linejoin="round" points="${pts.map((p,i)=>X(i)+','+Y(p.v)).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.v)}" r="${i===pts.length-1?5:3}" fill="${unit==='kg'?'#FF6A2B':'#5AA9FF'}"/>`).join('')}<text x="${P}" y="${H-6}" fill="#C3C6CD" font-size="12">${esc(mn)} kg</text><text x="${W-P}" y="16" fill="#C3C6CD" font-size="12" text-anchor="end">${esc(mx)} kg</text>`;
}

/* ---------- tema ---------- */
let LIGHT=true;
try{ LIGHT = localStorage.getItem('pump-theme')!=='dark'; }catch(e){}
function setTheme(l){ LIGHT=l; document.documentElement.classList.toggle('light',l); document.documentElement.style.colorScheme=l?'light':'dark'; try{ localStorage.setItem('pump-theme',l?'light':'dark'); }catch(e){} }
setTheme(LIGHT);

/* ---------- boot ---------- */
async function boot(){
  try { S.ex = await (await fetch('exercises.json')).json(); } catch(e){ S.ex=[]; }
  S.base=S.ex; S.ex.forEach(e=>S.exById[e.id]=e);
  render();
  db = await window.claude?.use?.('db').catch(()=>null);
  user = await window.claude?.use?.('user').catch(()=>null);
  window.claude?.use?.('sample').then(x=>{ SAMPLE=x||null; }).catch(()=>{});
  window.claude?.use?.('dictation').then(x=>{ DICT=x||null; }).catch(()=>{});
  if(!db || !user){ S.err='No he podido conectar con tus datos. Revisa la conexión y vuelve a abrir Pump.'; S.ready=true; render(); return; }
  S.me = await user.id();
  if(!S.me){ S.err='Entra con tu nombre y PIN para guardar tus entrenos.'; S.ready=true; render(); return; }
  const t = setTimeout(()=>{ if(!S.ready){ S.err='Tardando en cargar tus datos… revisa la conexión.'; render(); } },10000);
  try{ const m=db.doc('members/'+S.me); const s=await m.get(); if(!s.exists) await m.set({since:Date.now()}); }
  catch(e){ if(e?.code==='invalid_argument'){ S.err='Tu cuenta solo puede ver Pump, no guardar. Pide a Iñaki que te invite como Editor.'; } }
  db.collection('members').onSnapshot(async snap=>{
    const ids=snap.docs.map(d=>d.id); S.partner = ids.find(i=>i!==S.me) || null;
    try{ const ps=await user.profiles(ids); for(const i of ids) S.names[i]=(ps[i]?.name||'').split(' ')[0]||''; }catch(e){}
    render();
  }, ()=>{});
  db.collection('workouts').orderBy('start','desc').limit(1000).onSnapshot(snap=>{
    clearTimeout(t); S.ready=true; if(S.err.startsWith('Tardando')) S.err='';
    S.workouts = snap.docs.map(d=>({id:d.id, ...d.data()}));
    if(!S.wizChecked && S.routinesReady){ S.wizChecked=true; if(shouldWiz()) openWiz(true); }
    const mine = S.workouts.find(w=>w.uid===S.me && !w.end);
    if(mine && !pending){ if(!S.cur || S.cur.id===mine.id) S.cur = JSON.parse(JSON.stringify(mine)); }
    if(!mine && S.cur && !pending && !S.cur._local) S.cur=null;
    if(!S.curChecked){ S.curChecked=true; if(S.cur && !S.cur._local){ S.wizChecked=true; setTimeout(curPrompt, 300); } }
    softRender();
  }, e=>{ S.err='No se pudieron leer los entrenos.'; S.ready=true; render(); });
  db.collection('routines').where('uid','==',S.me).onSnapshot(snap=>{ S.routines=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.order||0)-(b.order||0)); S.routinesReady=true; if(!S.wizChecked && S.ready){ S.wizChecked=true; if(shouldWiz()) openWiz(true); } softRender(); },()=>{});
  db.collection('customex').onSnapshot(snap=>{ S.custom=snap.docs.map(d=>({...d.data(), id:d.id, custom:1})); S.ex=[...S.base, ...S.custom]; S.exById={}; S.ex.forEach(e=>S.exById[e.id]=e); softRender(); },()=>{});
  db.doc('notes/'+S.me).onSnapshot(d=>{ S.notes = d.exists ? {...(d.data().m||{})} : {}; softRender(); },()=>{});
  db.doc('favs/'+S.me).onSnapshot(s=>{ S.favs = s.exists ? [...(s.data().ids||[])] : []; softRender(); },()=>{});
  const mergeBody=()=>{ S.body=[...(S.bodyC||[]), ...(S.bodyL||[])].sort((x,y)=>x.t-y.t); softRender(); };
  db.collection('body').where('uid','==',S.me).onSnapshot(snap=>{ S.bodyC=snap.docs.map(d=>({id:d.id,...d.data()})); mergeBody(); },()=>{});
  db.doc('bodylog/'+S.me).onSnapshot(d=>{ S.bodyL = d.exists ? (d.data().e||[]).map(e=>({...e, id:'log:'+e.t})) : []; mergeBody(); },()=>{});
  db.doc('maps/'+S.me).onSnapshot(s=>{ S.maps = s.exists ? {...(s.data().m||{})} : {}; },()=>{});
}
function softRender(){ const a=document.activeElement; if(a && (a.tagName==='INPUT'||a.tagName==='TEXTAREA') && a.closest('#app')) { needRender=true; return; } render(); }
let needRender=false;
document.addEventListener('focusout',()=>setTimeout(()=>{ if(needRender && !(document.activeElement?.tagName==='INPUT')){ needRender=false; render(); } },50));

/* ---------- save queue for the live workout ---------- */
let pending=false, saveTimer=null, dirty=false;
function saveCur(now){ dirty=true; pending=true; clearTimeout(saveTimer); saveTimer=setTimeout(flush, now?0:500); }
async function flush(){
  if(!dirty || !S.cur || !db) { pending=false; return; }
  dirty=false; const c=JSON.parse(JSON.stringify(S.cur)); delete c._local; const id=c.id; delete c.id;
  try{ await db.doc('workouts/'+id).set(c); }catch(e){ if(e?.code==='invalid_argument') toast('No se pudo guardar: necesitas permiso de Editor'); else toast('No se pudo guardar, lo intento de nuevo'); dirty=true; }
  if(dirty) setTimeout(flush,800); else { pending=false; if(S.cur) delete S.cur._local; }
}
async function writeOther(wid, mut){ // update partner's workout (same weight)
  const w=S.workouts.find(x=>x.id===wid); if(!w) return; const c=JSON.parse(JSON.stringify(w)); delete c.id; mut(c);
  try{ await db.doc('workouts/'+wid).set(c); }catch(e){}
}

/* ---------- render ---------- */
function render(){
  const tabs=[['home','Hoy','home'],['lib','Ejercicios','lib'],['plan','Entrenos','plan'],['prog','Progreso','prog'],['ach','Logros','trophy']];
  $('#tabs').innerHTML = tabs.map(([k,l,i])=>`<button data-tab="${k}" class="${S.tab===k?'on':''}" aria-current="${S.tab===k?'page':'false'}">${ic(i,24)}<span>${l}</span></button>`).join('');
  const head = `<div class="top"><div class="logo">${ic('lib',24,'#0E0F12')}</div><h1>Pump</h1><button class="themebtn" data-act="logout" aria-label="Cambiar de usuario" style="font:700 16px 'Space Grotesk',sans-serif">${esc(((window.pumpSession?.()?.name)||'?')[0])}</button><button class="themebtn" style="margin-left:0" data-act="theme" aria-label="${LIGHT?'Cambiar a tema oscuro':'Cambiar a tema claro'}">${LIGHT?'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>':'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'}</button></div>`;
  let body='';
  if(S.err) body+=`<div class="card" style="border-color:#5C3A22;margin-bottom:12px">${esc(S.err)}</div>`;
  if(S.cur && S.tab==='live') body+=viewLive();
  else if(S.tab==='home') body+=viewHome();
  else if(S.tab==='lib') body+=viewLib();
  else if(S.tab==='plan') body+=viewPlan();
  else if(S.tab==='prog') body+=viewProg();
  else if(S.tab==='ach') body+=viewAch();
  else { S.tab='home'; body+=viewHome(); }
  $('#app').innerHTML = (S.tab==='live'?'':head) + liveBar() + body;
  tickClocks();
  if(S.tab==='prog' && S.prog) drawChart();
  if(S.tab==='prog') drawLine($('#bodychart'), S.body.filter(e=>+e.kg).slice(-60).map(e=>({v:+e.kg})), 'kg');
  renderTimer();
}

/* ---------- entreno activo: aviso tipo iPhone, tiempos y terminar/cancelar ---------- */
const fmtDur = ms => { const t=Math.max(0,Math.floor(ms/1000)); const h=Math.floor(t/3600), m=Math.floor(t%3600/60), sec=t%60; return h? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${m}:${String(sec).padStart(2,'0')}`; };
const fmtMin = ms => { const m=Math.round(ms/60000); return m>=60? `${Math.floor(m/60)} h ${m%60} min` : `${m} min`; };
const curSets = c => { let n=0,t=0; for(const it of (c?.items||[])) for(const z of (it.sets||[])){ t++; if(z.ok) n++; } return [n,t]; };
function liveBar(){
  const c=S.cur; if(!c || S.tab==='live' || S.tab==='home') return '';
  const [n,t]=curSets(c);
  return `<button class="livebar" data-act="openlive" aria-label="Volver al entreno en marcha"><span class="ldot"></span><span class="grow"><b>${esc(c.title||'Entreno')}</b><small>${n}/${t} series${c.group?' · con '+esc(nameOf(c.partner)):''}</small></span><span class="ltime" data-clock>${fmtDur(Date.now()-c.start)}</span><span class="lgo">›</span></button>`;
}
let clockT=null;
function tickClocks(){ clearInterval(clockT); if(!S.cur) return; clockT=setInterval(()=>{ if(!S.cur){ clearInterval(clockT); return; } document.querySelectorAll('[data-clock]').forEach(el=>el.textContent=fmtDur(Date.now()-S.cur.start)); },1000); }
function exTimes(c){ // minutos dedicados a cada ejercicio (desde que acabó el anterior hasta su última serie)
  let prev=c.start; return (c.items||[]).map(it=>{ const ts=(it.sets||[]).filter(z=>z.ok&&z.t).map(z=>z.t); if(!ts.length) return 0; const last=Math.max(...ts); const first=Math.min(...ts); const from=Math.min(prev, first); const d=last-from; prev=last; return d; });
}
function askFinish(){
  const c=S.cur; if(!c) return; const [n]=curSets(c); const el=Date.now()-c.start;
  openSheet(`<div class="stack" style="text-align:center"><div style="font-size:46px">🏁</div><h2 style="font-size:24px">¿Terminar el entreno?</h2>
  <div class="row" style="justify-content:center;gap:10px"><div class="stat"><b>${fmtMin(el)}</b><span class="mut small">en total</span></div><div class="stat"><b>${n}</b><span class="mut small">series hechas</span></div></div>
  ${n?'':'<div class="sugg note">No has marcado ninguna serie: si lo terminas así, no se guarda nada.</div>'}
  <button class="btn blue" data-act="${n?'finish':'discard'}" style="width:100%">${n?'Terminar y guardar':'Cerrar sin guardar'}</button>
  <button class="btn sec" data-act="close" style="width:100%">Seguir entrenando</button>
  <button class="wlink" data-act="askdiscard" style="color:var(--red)">Descartar entreno</button></div>`);
}
function askDiscard(){
  const c=S.cur; if(!c) return; const [n]=curSets(c);
  openSheet(`<div class="stack" style="text-align:center"><div style="font-size:46px">🗑️</div><h2 style="font-size:24px">¿Descartar este entreno?</h2>
  <p class="mut" style="margin:0">Se borra entero${n?` (${n} series)`:''} y no cuenta para nada. No se puede deshacer.</p>
  <button class="btn" data-act="discard" style="width:100%;background:var(--red);color:#fff">Sí, descartar</button>
  <button class="btn sec" data-act="close" style="width:100%">No, volver</button></div>`);
}
function curPrompt(){
  const c=S.cur; if(!c) return; const [n,t]=curSets(c); const el=Date.now()-c.start; const old=el>3*3600e3;
  openSheet(`<div class="stack" style="text-align:center"><div class="livepill"><span class="ldot"></span> Entreno en marcha · <span data-clock>${fmtDur(el)}</span></div>
  <h2 style="font-size:24px">${esc(c.title||'Entreno')}</h2>
  <div class="mut">Empezado ${new Date(c.start).toLocaleString('es-ES',{weekday:'long',hour:'2-digit',minute:'2-digit'})} · ${n}/${t} series</div>
  ${old?`<div class="sugg note">Lleva abierto ${fmtMin(el)}: parece que se quedó sin cerrar.</div>`:''}
  <button class="btn" data-act="curgo" style="width:100%">Seguir entrenando</button>
  <div class="row" style="gap:8px"><button class="btn sec grow" data-act="askfinish">Terminar</button><button class="btn sec grow" data-act="askdiscard" style="color:var(--red)">Descartar</button></div></div>`);
  tickClocks();
}

/* ---------- entrenador de Pump: dile qué quieres (voz o texto) y monta el entreno ---------- */
const G_WORDS = [
  [/\b(empuje|empujes|push)\b/, ['pecho','hombro','triceps'], 'Empuje'],
  [/\b(traccion|tiron|tirones|pull)\b/, ['espalda','biceps','trapecio'], 'Tracción'],
  [/\b(torso|cuerpo completo|full body|fullbody|todo el cuerpo|de todo)\b/, ['pecho','espalda','hombro','biceps','triceps'], 'Torso completo'],
  [/\b(pecho|pectoral|pectorales)\b/, ['pecho']],
  [/\b(espalda|dorsal|dorsales)\b/, ['espalda']],
  [/\b(hombro|hombros|deltoides)\b/, ['hombro']],
  [/\b(brazo|brazos)\b/, ['biceps','triceps']],
  [/\b(biceps)\b/, ['biceps']],
  [/\b(triceps)\b/, ['triceps']],
  [/\b(abdomen|abdominal|abdominales|abs|core|tripa)\b/, ['abdomen']],
  [/\b(trapecio|trapecios)\b/, ['trapecio']],
  [/\b(antebrazo|antebrazos)\b/, ['antebrazo']],
  [/\b(pierna|piernas|cuadriceps|gluteo|gluteos|femoral|femorales|gemelo|gemelos)\b/, ['pierna']]
];
const G_W = {pecho:2, espalda:2, hombro:1.5, biceps:1, triceps:1, abdomen:1, trapecio:.6, antebrazo:.6, pierna:2};
const G_ORDER = ['pierna','pecho','espalda','hombro','trapecio','triceps','biceps','antebrazo','abdomen'];
const isCompound = e => /press|remo|jalon|dominad|peso muerto|fondos|sentadilla|prensa|hip thrust|zancada|flexiones|pullover/.test(norm(e.es));
const famOf = e => norm(e.es).split(' ').filter(w=>w.length>2).slice(0,2).join(' ');
function minsOf(t){
  let m=null;
  if(/hora y media|una hora y media/.test(t)) m=90;
  else if(/media hora/.test(t)) m=30;
  else if(/tres cuartos/.test(t)) m=45;
  else { const a=t.match(/(\d+)\s*(min|minutos|m\b)/); const b=t.match(/(\d+)\s*horas?/);
    if(a) m=+a[1]; else if(b) m=+b[1]*60; else if(/\b(una|1) hora\b/.test(t)) m=60;
    else { const w={veinte:20,treinta:30,cuarenta:40,'cuarenta y cinco':45,cincuenta:50,sesenta:60,noventa:90}; for(const k of Object.keys(w).sort((x,y)=>y.length-x.length)) if(new RegExp('\\b'+k+'\\b').test(t)){ m=w[k]; break; } }
  }
  return m ? Math.max(20, Math.min(150, m)) : null;
}
function lastDaysOf(g){ // días desde la última vez que trabajó ese grupo
  for(const w of S.workouts.filter(w=>w.uid===S.me && w.end).sort((a,b)=>b.start-a.start))
    if((w.items||[]).some(it=>S.exById[it.x]?.g===g)) return (Date.now()-w.start)/864e5;
  return 99;
}
function parseAsk(text){
  const t=norm(text); const groups=new Set(); let label=null;
  for(const [re,gs,lab] of G_WORDS) if(re.test(t)){ gs.forEach(g=>groups.add(g)); if(lab && !label) label=lab; }
  const partnerN = norm(nameOf(S.partner)||'diego');
  let together = null;
  if(new RegExp('\\b(con|y) ('+partnerN+'|diego|mi colega|el colega)\\b|\\bjuntos\\b|\\blos dos\\b').test(t)) together=true;
  if(/\b(solo|sola|sin (diego|mi colega|el colega))\b/.test(t)) together=false;
  const ex = {};
  if(/sin maquina/.test(t)) ex.noMachine=1;
  if(/sin barra/.test(t)) ex.noBarbell=1;
  if(/sin polea/.test(t)) ex.noCable=1;
  if(/solo mancuerna|solo con mancuerna|(en|desde) casa/.test(t)) ex.onlyDb=1;
  const soft = /cansad|suave|ligero|tranqui|flojo|reventad|poco tiempo/.test(t);
  const hard = /a tope|fuerte|duro|intenso|caña|cana\b/.test(t);
  const fresh = /nuevo|nuevos|variar|cambiar|distinto|diferente|probar/.test(t);
  // ejercicios que nombra (por nombre en español o sus alias)
  const named=[]; const words=' '+t+' ';
  const cands=S.ex.map(e=>({e, ns:[norm(e.es), ...(e.h||[]).map(norm)].filter(n=>n.length>=6)}));
  for(const {e,ns} of cands){ const hit=ns.find(n=>words.includes(' '+n+' ')); if(hit) named.push({e, len:hit.length}); }
  named.sort((a,b)=>b.len-a.len); const pick=[]; for(const n of named){ if(pick.length>=4) break; if(!pick.some(p=>norm(p.es).includes(norm(n.e.es))||norm(n.e.es).includes(norm(p.es)))) pick.push(n.e); }
  pick.forEach(e=>groups.add(e.g));
  // cuántos de cada grupo: "tres de pierna", "2 ejercicios de hombro", "uno de biceps y triceps"
  const NUM={un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8};
  const counts={};
  const re=/\b(\d+|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho)\s+(?:ejercicios?\s+)?(?:de|para)\s+((?:[a-z]+)(?:\s+(?:y|e)\s+(?!(?:\d+|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho)\b)[a-z]+)?)/g; let mm;
  while((mm=re.exec(t))){ const n=+mm[1]||NUM[mm[1]]||0; if(!n) continue;
    const gs=[]; for(const w of mm[2].split(/\s+(?:y|e)\s+/)) for(const [r2,g2] of G_WORDS) if(r2.test(w)){ g2.forEach(g=>{ if(!gs.includes(g)) gs.push(g); }); break; }
    if(!gs.length) continue;
    if(gs.length===1) counts[gs[0]]=(counts[gs[0]]||0)+n; else gs.forEach(g=>counts[g]=(counts[g]||0)+n); // "uno de biceps y triceps" = uno de cada
    gs.forEach(g=>groups.add(g)); }
  return {t, groups:[...groups], label, mins:minsOf(t), together, ex, soft, hard, fresh, named:pick, counts};
}
function autoFocus(){ // si no dice qué: lo que más tiempo lleva sin entrenar
  const opts=[['Empuje',['pecho','hombro','triceps']],['Tracción',['espalda','biceps','trapecio']],['Torso completo',['pecho','espalda','hombro','biceps','triceps']]];
  const score=o=>Math.min(...o[1].slice(0,2).map(lastDaysOf));
  const pushD=score(opts[0]), pullD=score(opts[1]);
  if(Math.abs(pushD-pullD)<1.5 && pushD>4) return opts[2];
  return pushD>=pullD ? opts[0] : opts[1];
}
function usage(){ // veces que ha hecho cada ejercicio (últimos 6 meses) y última fecha
  const u={}; const lim=Date.now()-183*864e5;
  for(const w of S.workouts) if(w.uid===S.me && w.end) for(const it of (w.items||[])){ const o=u[it.x]||(u[it.x]={n:0,last:0}); if(w.start>lim) o.n++; o.last=Math.max(o.last,w.start); }
  return u;
}
function okEq(e, ex){ const n=norm(e.es);
  if(ex.onlyDb && !(e.eq==='dumbbell' || e.k0===0)) return false;
  if(ex.noMachine && (e.eq==='machine' || /maquina|multipower/.test(n))) return false;
  if(ex.noBarbell && (e.eq==='barbell' || /\bbarra\b/.test(n))) return false;
  if(ex.noCable && (e.eq==='cable' || /polea/.test(n))) return false;
  return true; }
function rankGroup(g, ask, u, seed){
  const favs=new Set(S.favs);
  return S.ex.filter(e=>e.g===g && okEq(e, ask.ex)).map(e=>{
    const us=u[e.id]||{n:0,last:0}; const days=us.last?(Date.now()-us.last)/864e5:999;
    let s = Math.min(us.n,12)*1.2 + (favs.has(e.id)?6:0) + (isCompound(e)?1.5:0) + (S.notes?.[e.id]?1:0);
    if(us.n===0) s += ask.fresh ? 5 : -3;           // nuevo: solo si quiere variar
    if(days<3) s -= 3;                               // lo hizo hace nada
    if(e.assist) s -= 1;
    s += (((seed*9301 + e.id.length*49297 + parseInt(e.id.replace(/\D/g,'')||'0',10)*233) % 233280)/233280) * (seed?4:0.3);
    return {e, s};
  }).sort((a,b)=>b.s-a.s).map(x=>x.e);
}
function buildWorkout(text, seed=0){
  const ask=parseAsk(text);
  let label=ask.label, groups=ask.groups;
  if(!groups.length){ const f=autoFocus(); label=f[0]; groups=f[1]; }
  if(!label){ const ns=groups.map((g,k)=>{ const n=GNAME[g]||g; return k? n.toLowerCase() : n; }); label = groups.length<=3 ? (ns.length>1 ? ns.slice(0,-1).join(', ')+' y '+ns[ns.length-1] : ns[0]) : 'Torso completo'; }
  if(label==='Torso completo' && groups.some(g=>/pierna|gluteo|cuadri|femoral/.test(g))) label='Cuerpo completo';
  const mins = ask.mins || 60;
  let N = mins<=30?4 : mins<=45?5 : mins<=60?6 : mins<=75?7 : 8;
  if(ask.soft) N=Math.max(3,N-1);
  // reparto de ejercicios por grupo
  const ws=groups.map(g=>[g, G_W[g]||1]); const tot=ws.reduce((a,[,w])=>a+w,0);
  let alloc=ws.map(([g,w])=>[g, Math.max(1, Math.round(N*w/tot))]);
  while(alloc.reduce((a,[,n])=>a+n,0)>N){ const i=alloc.reduce((bi,x,j,arr)=>x[1]/(G_W[x[0]]||1)>arr[bi][1]/(G_W[arr[bi][0]]||1)?j:bi,0); if(alloc[i][1]<=1) break; alloc[i][1]--; }
  while(alloc.reduce((a,[,n])=>a+n,0)<N){ const i=alloc.reduce((bi,x,j,arr)=>x[1]/(G_W[x[0]]||1)<arr[bi][1]/(G_W[arr[bi][0]]||1)?j:bi,0); alloc[i][1]++; }
  if(alloc.reduce((a,[,n])=>a+n,0)>N){ alloc.sort((a,b)=>(G_W[b[0]]||1)-(G_W[a[0]]||1)); alloc=alloc.slice(0,N); }
  const cg=Object.keys(ask.counts||{});
  if(cg.length){ // lo que pide manda: esos números exactos y el resto reparte lo que quede
    const fixed=cg.reduce((a,g)=>a+ask.counts[g],0);
    const rest=groups.filter(g=>!cg.includes(g)); const left=ask.mins? Math.max(0, N-fixed) : 0;
    const rw=rest.reduce((a,g)=>a+(G_W[g]||1),0);
    alloc=[...cg.map(g=>[g, ask.counts[g]]), ...rest.map(g=>[g, rw? Math.round(left*(G_W[g]||1)/rw) : 0])].filter(([,n])=>n>0);
    if(!ask.mins) N=alloc.reduce((a,[,n])=>a+n,0);
  }
  const mins2 = (cg.length && !ask.mins) ? Math.min(90, Math.max(30, Math.round(N*9/5)*5)) : mins;
  const u=usage(); const chosen=[]; const fams=new Set();
  for(const e of ask.named){ chosen.push(e); fams.add(famOf(e)); }
  for(const [g,n] of alloc){
    let have=chosen.filter(e=>e.g===g).length; let newOnes=chosen.filter(e=>!(u[e.id]?.n)).length;
    for(const e of rankGroup(g, ask, u, seed)){
      if(have>=n) break; if(chosen.includes(e) || fams.has(famOf(e))) continue;
      if(!(u[e.id]?.n) && !(ask.counts||{})[g] && newOnes >= (ask.fresh?2:1)) continue;
      chosen.push(e); fams.add(famOf(e)); have++; if(!(u[e.id]?.n)) newOnes++;
    }
  }
  // orden: grupos grandes primero, compuestos antes que aislamiento, abdomen al final
  chosen.sort((a,b)=> (G_ORDER.indexOf(a.g)-G_ORDER.indexOf(b.g)) || ((isCompound(b)?1:0)-(isCompound(a)?1:0)) );
  const big=chosen.filter(isCompound).slice(0,2);
  const ordered=[...big, ...chosen.filter(e=>!big.includes(e))].sort((a,b)=>(a.g==='abdomen')-(b.g==='abdomen'));
  const items=ordered.map(e=>{ const sg=suggest(e.id); const comp=isCompound(e);
    let n = comp ? (mins2>=60 && !ask.soft ? 4 : 3) : 3; if(ask.soft) n=Math.max(2,n-1); if(ask.hard && comp) n=4;
    return {x:e.id, n, lo:sg.lo, hi:sg.hi, kg:sg.kg, tip:(u[e.id]?.n? '' : 'Nuevo para ti: mira la foto y empieza con un peso cómodo')}; });
  applyCoach(items, {mood: ask.soft?'cansado':ask.hard?'ganas':(S.ck?.mood||null), mins:mins2});
  const together = ask.together===null ? !!S.together : ask.together;
  const note = `${mins2} min · ${items.length} ejercicios. ${ask.soft?'Hoy suave: una serie menos y sin ir al fallo. ':''}${ask.hard?'Hoy a tope: 4 series en los básicos. ':''}${items.some(it=>it.tec)?'Hoy hay técnicas para que sigas progresando: mira el porqué en cada ejercicio. ':''}Cada ejercicio lleva tu objetivo 🎯: supéralo y habrás mejorado.`;
  return {name:label, mins:mins2, together, note, items, text, seed};
}
let REC=null, SAMPLE=null, DICT=null;
function micFallback(msg){
  const ta=$('#asktext'); if(ta){ ta.focus(); ta.setSelectionRange?.(ta.value.length, ta.value.length); }
  let h=$('#michint'); if(!h && ta){ h=document.createElement('div'); h.id='michint'; h.className='sugg'; h.style.cssText='display:block;margin:0'; ta.insertAdjacentElement('afterend', h); }
  if(h) h.innerHTML=msg||'🎙️ Aquí dentro no me dejan usar el micro. Toca el <b>micrófono del teclado</b> (abajo, al lado de la barra espaciadora), habla y luego pulsa <b>Montar mi entreno</b>.';
}
const inFrame = (()=>{ try{ return window.top!==window.self; }catch(e){ return true; } })();
function setAskText(v){ S.askText=v; const el=$('#asktext'); if(el) el.value=v; }
function listen(){
  // 1) dictado de Claude (en el ordenador); 2) micro del navegador (web); 3) micro del teclado
  if(DICT){
    if(S.listening){ DICT.stop().catch(()=>{}); return; }
    const base=(($('#asktext')?.value)||'').trim(); let fin=base;
    DICT.onPartial?.(({text})=>setAskText((fin?fin+' ':'')+text));
    DICT.onFinal?.(({text})=>{ fin=(fin?fin+' ':'')+text; setAskText(fin); });
    DICT.onState?.(({state})=>{ const on=state==='listening'; if(on!==S.listening){ S.listening=on; drawAsk(); } });
    DICT.start().catch(e=>{ S.listening=false; drawAsk(); micFallback(e?.code==='not_granted'?'Sin permiso para el micro: usa el <b>micrófono del teclado</b>.':undefined); });
    return;
  }
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR || inFrame){ micFallback(); return; }
  if(REC){ try{ REC.stop(); }catch(e){} return; }
  const base=(($('#asktext')?.value)||'').trim();
  let r; try{ r=new SR(); }catch(e){ micFallback(); return; }
  REC=r; r.lang='es-ES'; r.interimResults=true; r.continuous=false;
  let heard=false, started=false;
  r.onstart=()=>{ started=true; }; r.onaudiostart=()=>{ started=true; };
  r.onresult=ev=>{ heard=true; let t=''; for(const res of ev.results) t+=res[0].transcript; setAskText((base?base+' ':'')+t); };
  r.onerror=()=>{ REC=null; S.listening=false; drawAsk(); micFallback(); };
  r.onend=()=>{ const was=REC; REC=null; S.listening=false; drawAsk(); if(!heard && was) micFallback('No te he oído. Pulsa otra vez el micro naranja o usa el <b>micrófono del teclado</b>.'); };
  S.listening=true; drawAsk();
  try{ r.start(); }catch(e){ REC=null; S.listening=false; drawAsk(); micFallback(); return; }
  setTimeout(()=>{ if(REC===r && !started){ try{ r.abort(); }catch(e){} REC=null; S.listening=false; drawAsk(); micFallback(); } }, 2500);
}
const ASK_CHIPS=['Empuje','Tracción','Torso completo','Pecho y tríceps','Espalda y bíceps','Hombro y brazos'];
const MOODS=[['ganas','🔥 Con ganas'],['normal','🙂 Normal'],['cansado','😮‍💨 Cansado']];
const TIMES=[30,45,60,90];
function ck(){ return S.ck || (S.ck={mood:null, mins:null, with:null}); }
function askCard(){
  const c=ck(); const pn=esc(nameOf(S.partner)||'Diego');
  const chip=(act,id,label,on)=>`<button class="chip ${on?'on':''}" data-act="${act}" data-id="${id}" aria-pressed="${!!on}">${label}</button>`;
  return `<div class="card stack coach" id="askcard"><div class="row" style="gap:12px;align-items:flex-start"><div class="grow"><div class="small" style="color:var(--or2);font-weight:800;letter-spacing:.08em">TU ENTRENADOR${SAMPLE?' · CON CLAUDE':''}</div><h3 style="font-size:21px;margin-top:2px">¿Qué entrenamos hoy?</h3></div>
    <button class="mic ${S.listening?'on':''}" data-act="listen" aria-label="${S.listening?'Parar':'Hablar'}">${S.listening?'<span class="pulse"></span>':''}<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div>
    <div class="ckq"><b>¿Cómo vienes hoy?</b><div class="row wrap" style="gap:6px">${MOODS.map(([k,l])=>chip('ckmood',k,l,c.mood===k)).join('')}</div></div>
    <div class="ckq"><b>¿Cuánto tiempo tienes?</b><div class="row wrap" style="gap:6px">${TIMES.map(m=>chip('ckmins',m,m+' min',c.mins===m)).join('')}</div></div>
    ${S.partner||true?`<div class="ckq"><b>¿Vas con ${pn}?</b><div class="row wrap" style="gap:6px">${chip('ckwith','1','Sí, juntos',c.with===true)}${chip('ckwith','0','Voy solo',c.with===false)}</div></div>`:''}
    <div class="ckq"><b>¿Qué te apetece? ¿Algo especial?</b>
    <textarea id="asktext" rows="2" placeholder="Ej.: «full body, pero 3 de pierna, 2 de hombro y uno de bíceps y tríceps»" aria-label="Qué te apetece entrenar">${esc(S.askText||'')}</textarea>
    <div class="row wrap" style="gap:6px">${ASK_CHIPS.map(x=>`<button class="chip sm" data-act="askchip" data-id="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
    <button class="btn" data-act="genask" id="genbtn" style="width:100%">Montar mi entreno</button></div>`;
}
function drawAsk(){ if(S.wiz){ drawWiz(); return; } const c=$('#askcard'); if(c){ const v=$('#asktext')?.value; if(v!==undefined) S.askText=v; c.outerHTML=askCard(); } }

/* ---------- "¿Preparamos el entreno?" (asistente al abrir) ---------- */
const WIZ_G=[['pecho','Pecho'],['espalda','Espalda'],['hombro','Hombro'],['biceps','Bíceps'],['triceps','Tríceps'],['pierna','Pierna'],['abdomen','Abdomen'],['trapecio','Trapecio']];
function wizMap(g){ const e={g, mp: g==='pierna'?['quadriceps','glutes','hamstrings','calves']:g==='espalda'?['lats','middle back','lower back']:GMUS[g]}; let m=bodyMap(e,56).replace(/<text[^>]*>[^<]*<\/text>/g,''); if(LIGHT) m=m.replace(/#3C4048/g,'#D3D7DE').replace(/#5A5F69/g,'#B9BFC9'); return m; }
const WIZ_STEPS=['mood','time','with','what'];
const WIZ_LOAD=['Mirando tus últimos pesos…','Tirando de tus favoritos…','Cuadrando el tiempo…','Ordenando: básicos primero…','Casi listo…'];
function wizOn(){ return !!S.wiz; }
function openWiz(intro){ S.wiz={step: intro?'hi':'mood', sel:{}, dir:1}; S.ck={mood:null, mins:null, with:null}; S.askText=''; drawWiz(); }
function closeWiz(mark){ if(mark) try{ localStorage.setItem('pump.wiz', todayStr()); }catch(e){} clearInterval(S.wizT); S.wiz=null; const w=$('#wiz'); if(w) w.innerHTML=''; document.body.classList.remove('wizon'); }
function shouldWiz(){
  if(!S.me || S.cur || S.wiz || todayPlan()) return false;
  const t0=new Date(); t0.setHours(0,0,0,0);
  if(S.workouts.some(w=>w.uid===S.me && w.start>=t0.getTime())) return false;
  try{ if(localStorage.getItem('pump.wiz')===todayStr()) return false; }catch(e){}
  return true;
}
function wizNext(){ const w=S.wiz; const i=WIZ_STEPS.indexOf(w.step); w.dir=1; w.step=WIZ_STEPS[Math.min(WIZ_STEPS.length-1, i+1)]; drawWiz(); }
function wizBack(){ const w=S.wiz; const i=WIZ_STEPS.indexOf(w.step); w.dir=-1; if(i<=0){ closeWiz(true); return; } w.step=WIZ_STEPS[i-1]; drawWiz(); }
function wizGroupsText(){
  const sel=S.wiz?.sel||{}; const NUMW=['','uno','dos','tres','cuatro'];
  const counted=[], auto=[];
  for(const [g,l] of WIZ_G){ const v=sel[g]; if(v===undefined) continue; if(v===0) auto.push(l.toLowerCase()); else counted.push(`${v===1?'uno':NUMW[v]} de ${l.toLowerCase()}`); }
  const j=a=>a.length>1? a.slice(0,-1).join(', ')+' y '+a[a.length-1] : (a[0]||'');
  return [auto.length?j(auto):'', counted.length?j(counted):''].filter(Boolean).join(', con ');
}
function wizSummary(){
  const c=ck(); const bits=[];
  if(c.mood) bits.push(MOODS.find(m=>m[0]===c.mood)?.[1]);
  if(c.mins) bits.push('⏱ '+c.mins+' min');
  if(c.with!==null) bits.push(c.with?'👯 Con '+esc(nameOf(S.partner)||'Diego'):'🎧 Solo');
  return bits.length? `<div class="wsum">${bits.map(b=>`<span>${b}</span>`).join('')}</div>` : '';
}
function drawWiz(){
  const host=$('#wiz'); if(!host) return; const w=S.wiz; if(!w){ host.innerHTML=''; return; }
  const ta=$('#asktext'); if(ta) S.askText=ta.value;
  document.body.classList.add('wizon');
  const c=ck(); const pn=esc(nameOf(S.partner)||'Diego'); const name=esc(S.names[S.me]||'');
  const big=(act,id,emo,label,sub,on)=>`<button class="wopt ${on?'on':''}" data-act="${act}" data-id="${id}" aria-pressed="${!!on}"><span class="we">${emo}</span><span class="grow"><b>${label}</b>${sub?`<small>${sub}</small>`:''}</span></button>`;
  const i=WIZ_STEPS.indexOf(w.step);
  const dots= i>=0? `<div class="wdots">${WIZ_STEPS.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>` : '';
  const top=`<div class="wtop">${i>=0?`<button class="wlink" data-act="wizback" aria-label="Atrás">‹</button>`:'<span></span>'}${dots}<button class="wlink" data-act="wizskip">Ahora no</button></div>`;
  let body='';
  if(w.step==='hi'){
    body=`<div class="wcenter"><div class="wbell" style="font-size:60px">🏋️</div><div class="wkick">${new Date().toLocaleDateString('es-ES',{weekday:'long'}).toUpperCase()}</div>
      <h1 class="wh">${name?`¡Hola, ${name}!<br>`:''}¿Preparamos el entreno?</h1>
      ${(()=>{ const sg=todaySuggest(); w.sug=sg; return `<div class="wsug"><div class="wkick" style="color:var(--bl)">YO TE SUGIERO</div><b>${esc(sg.label)} · ${sg.mins} min${sg.soft?' · suave':''}</b><ul>${sg.why.map(x=>`<li>${x}</li>`).join('')}</ul></div>`; })()}
      <button class="btn wgo" data-act="wizsug">¡Dale, prepáralo! 💪</button>
      <button class="btn sec" data-act="wizgo" style="width:100%">Prefiero elegir yo</button>
      <button class="wlink" data-act="wizskip" style="margin-top:2px">Hoy no, gracias</button></div>`;
  } else if(w.step==='mood'){
    body=`<div class="wq"><div class="wkick">1 · ÁNIMO</div><h2 class="wh">¿Cómo vienes hoy?</h2>
      ${big('wmood','ganas','🔥','Con ganas','A tope: series fuertes en los básicos',c.mood==='ganas')}
      ${big('wmood','normal','🙂','Normal','Lo de siempre',c.mood==='normal')}
      ${big('wmood','cansado','😮‍💨','Cansado','Algo más suave, sin ir al fallo',c.mood==='cansado')}
      <button class="wlink" data-act="wiznext">Saltar ›</button></div>`;
  } else if(w.step==='time'){
    body=`<div class="wq"><div class="wkick">2 · TIEMPO</div><h2 class="wh">¿Cuánto tiempo tienes?</h2>
      <div class="wgrid">${[[30,'⚡','Exprés'],[45,'⏱','Corto'],[60,'💪','Normal'],[90,'🦍','Largo']].map(([m,e,l])=>`<button class="wtile ${c.mins===m?'on':''}" data-act="wmins" data-id="${m}"><span class="we">${e}</span><b>${m} min</b><small>${l}</small></button>`).join('')}</div>
      <button class="wlink" data-act="wiznext">Saltar ›</button></div>`;
  } else if(w.step==='with'){
    body=`<div class="wq"><div class="wkick">3 · COMPAÑÍA</div><h2 class="wh">¿Vas con ${pn}?</h2>
      ${big('wwith','1','👯',`Sí, con ${pn}`,'Se guarda a los dos',c.with===true)}
      ${big('wwith','0','🎧','Voy solo','Solo para ti',c.with===false)}
      <button class="wlink" data-act="wiznext">Saltar ›</button></div>`;
  } else if(w.step==='what'){
    const sel=w.sel; const gt=wizGroupsText();
    body=`<div class="wq"><div class="wkick">4 · LO QUE TE APETECE</div><h2 class="wh">¿Qué quieres trabajar?</h2>
      <p class="mut small" style="margin:-4px 0 2px">Toca un músculo. Vuelve a tocar para decir cuántos ejercicios.</p>
      <div class="wgrid g4">${WIZ_G.map(([g,l])=>{ const v=sel[g]; const on=v!==undefined; return `<button class="wtile sm ${on?'on':''}" data-act="wgrp" data-id="${g}" aria-pressed="${on}"><span class="wmap" aria-hidden="true">${wizMap(g)}</span><b>${l}</b>${on?`<span class="wbadge">${v===0?'✓':v+' ej.'}</span>`:''}</button>`; }).join('')}</div>
      ${gt?`<div class="wsay">«${esc(gt)}»</div>`:''}
      <div class="ckq"><b>¿Algo especial? Dilo o escríbelo</b>
      <div class="row" style="gap:10px;align-items:flex-start"><textarea id="asktext" class="grow" rows="2" placeholder="Ej.: «nada de máquinas», «quiero probar algo nuevo», «incluye dominadas»" aria-label="Algo especial">${esc(S.askText||'')}</textarea>
      <button class="mic ${S.listening?'on':''}" data-act="listen" aria-label="${S.listening?'Parar':'Hablar'}">${S.listening?'<span class="pulse"></span>':''}<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div>
      <div class="row wrap" style="gap:6px">${ASK_CHIPS.map(x=>`<button class="chip sm" data-act="askchip" data-id="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      ${wizSummary()}
      <button class="btn wgo" data-act="wizmake" id="genbtn">${SAMPLE?'✨ ¡Prepáralo, Claude!':'✨ ¡Prepáralo!'}</button></div>`;
  } else if(w.step==='load'){
    body=`<div class="wcenter"><div class="wbell spin">🏋️</div><h2 class="wh">${SAMPLE&&w.by!=='pump'?'Claude está montando tu entreno':'Montando tu entreno'}</h2><p class="mut" id="wload">${WIZ_LOAD[0]}</p>${wizSummary()}</div>`;
  }
  host.innerHTML=`<div class="wiz" role="dialog" aria-modal="true" aria-label="Preparar el entreno">${w.step==='load'?'':top}<div class="wbody ${w.dir<0?'back':''}" key="${w.step}">${body}</div></div>`;
  clearInterval(S.wizT);
  if(w.step==='load'){ let k=0; S.wizT=setInterval(()=>{ const el=$('#wload'); if(!el){ clearInterval(S.wizT); return; } k=(k+1)%WIZ_LOAD.length; el.textContent=WIZ_LOAD[k]; }, 1400); }
}
function prepCard(again){
  if(again) return `<button class="card prep sm" data-act="wizopen"><span class="we">✨</span><span class="grow"><b>Preparar otro entreno</b><small>Dime cómo vienes y qué te apetece</small></span><span class="arrow">›</span></button>`;
  const sg=todaySuggest();
  return `<div class="card hero"><div class="small kick">TU ENTRENADOR${SAMPLE?' · CON CLAUDE':''}</div>
  <h2>Preparar entreno</h2>
  <div class="herosug"><span>Hoy te sugiero</span><b>${esc(sg.label)} · ${sg.mins} min${sg.soft?' · suave':''}</b><small>${sg.why[0]||''}</small></div>
  <button class="btn herogo" data-act="wizopen">💪 Preparar mi entreno</button></div>`;
}
function askFullText(){
  const c=ck(); const parts=[];
  if(c.mood==='cansado') parts.push('hoy estoy cansado'); else if(c.mood==='ganas') parts.push('hoy vengo con ganas, a tope');
  if(c.mins) parts.push(c.mins+' min');
  if(c.with===true) parts.push('voy con '+(nameOf(S.partner)||'Diego')); else if(c.with===false) parts.push('voy solo');
  const free=(($('#asktext')?.value ?? S.askText ?? '')+'').trim(); S.askText=free;
  const gt=S.wiz? wizGroupsText() : '';
  return {free, full:[gt, free, ...parts].filter(Boolean).join('. ')};
}
function claudePrompt(full){
  const u=usage(); const favs=new Set(S.favs);
  const done=Object.entries(u).filter(([x,o])=>o.n && S.exById[x]).sort((a,b)=>b[1].n-a[1].n).slice(0,60)
    .map(([x,o])=>{ const sg=suggest(x); return `${x} ${S.exById[x].es} · ${o.n} veces · último ${sg.kg} kg`; }).join('\n');
  const cat=GROUPS.map(([g,l])=>`# ${l}\n`+S.ex.filter(e=>e.g===g).map(e=>`${e.id} ${e.es}${favs.has(e.id)?' ★':''}`).join('\n')).join('\n');
  const last=S.workouts.filter(w=>w.uid===S.me&&w.end).sort((a,b)=>b.start-a.start).slice(0,3)
    .map(w=>`${new Date(w.start).toLocaleDateString('es-ES')}: ${(w.items||[]).map(it=>S.exById[it.x]?.es).filter(Boolean).join(', ')}`).join('\n');
  return `Eres el entrenador personal de Pump, la app de gimnasio de ${nameOf(S.me)||'Iñaki'} (entrena con su amigo ${nameOf(S.partner)||'Diego'}). Objetivo: ganar músculo y definir. Normalmente no entrena pierna salvo que lo pida.

LO QUE PIDE HOY (cúmplelo al pie de la letra: si dice cuántos ejercicios de cada grupo, pon EXACTAMENTE esos; si dice la duración, ajústala; si nombra ejercicios, inclúyelos; si pone restricciones, respétalas):
"""${full}"""

Reglas:
- Unos 8-10 min por ejercicio con 3 series (30 min ≈ 4 ejercicios, 45 ≈ 5, 60 ≈ 6, 90 ≈ 8), salvo que pida un número concreto.
- Orden: compuestos pesados primero, aislamiento después, abdomen al final.
- Prioriza los que ya hace (historial) y los favoritos (★). Como mucho 1 ejercicio nuevo, salvo que pida variar.
- Cansado: 1 serie menos y nada de fallo. Con ganas: 4 series en los básicos.
- Repeticiones: 8-12 en general; 12-15 en abdomen, elevaciones laterales/frontales, face pull, pájaros, encogimientos y patada de tríceps.
- No repitas dos ejercicios casi iguales.
- Usa SOLO ids del catálogo.

CONTEXTO DE HOY (tenlo en cuenta: fecha, lo hecho y lo que falta):
${weekText()}

TU TRABAJO ES QUE MEJORE, no repetir lo de siempre. Usa el análisis:
- Si un ejercicio lleva 3+ sesiones sin mejorar, cambia el estímulo: técnica (tec) o una variante parecida.
- Si un músculo va corto de series semanales, dale una serie más o un ejercicio más.
- Con poco tiempo, junta antagonistas en superserie. Con ganas, remata con un drop set. Cansado: sin técnicas.
- Técnicas válidas en "tec": drop (drop set), rp (rest-pause), tempo (bajar en 3 s), top (serie pesada 6-8), ss (superserie; pon el mismo "ss" en los DOS ejercicios, seguidos). Máximo 3 técnicas.
- En "why" explica en una frase corta por qué ese ejercicio o esa técnica le hace mejorar hoy.
CRITERIOS PROFESIONALES (aplícalos siempre):
- Volumen semanal por músculo: 10-20 series efectivas (hombro lateral, bíceps y tríceps ~6-12 directas). Reparte lo que falta esta semana.
- Esfuerzo con repeticiones en reserva ("rir"): básicos 2, aislamiento 1, técnicas 0 en la última serie; cansado o vuelta de parón: 3.
- Orden: básico pesado primero (con calentamiento), luego compuestos, luego aislamiento, abdomen al final.
- Descansos: básicos 2-3 min, compuestos 2 min, aislamiento 60-90 s.
- Superserie SOLO si compensa: va justo de tiempo (≤45 min) o hay muchos ejercicios, y con músculos que no se pisan (bíceps+tríceps, pecho+espalda en aislamiento, hombro lateral+abdomen). Nunca con básicos pesados, ni cansado, ni volviendo de un parón. Explica en "why" por qué compensa.
- Progresión doble: dentro del rango, cuando llegue al tope en todas las series, sube peso.
- Bloques de 6 semanas: 1-4 subir cargas, 5 apretar, 6 descarga si hay estancamientos.

ANÁLISIS DEL ENTRENADOR:
${coachInsights().map(z=>'- '+z.t.replace(/<[^>]+>/g,'')).join('\n')||'- (nada destacable)'}
Series por semana (últimas 2 semanas) vs objetivo: ${Object.entries(G_TARGET).map(([g,t])=>`${GNAME[g]} ${groupSets(14)[g]||0}/${t}`).join(', ')}
Estancados: ${Object.keys(usage()).map(x=>[x,exTrend(x)]).filter(([x,t])=>t&&t.since>=3&&S.exById[x]).map(([x,t])=>`${x} ${S.exById[x].es} (${t.since} sesiones)`).join('; ')||'ninguno'}

Últimos entrenos:
${last||'(ninguno)'}

Su historial (id, nombre, veces, último peso):
${done||'(sin historial)'}

Catálogo:
${cat}

Responde SOLO con JSON, sin texto alrededor:
{"name":"nombre corto del entreno","mins":número,"together":true|false|null,"note":"1-2 frases en español, de tú, explicando cómo has cuadrado lo que pidió","items":[{"x":"e0","n":3,"lo":8,"hi":12,"tec":"opcional: drop|rp|tempo|top|ss","ss":"opcional: misma letra en los dos de la superserie","rir":2,"why":"por qué le hace mejorar, 1 frase","tip":"opcional, técnica de ejecución, muy corto"}]}`;
}
async function genAsk(seed=0){
  const {free, full}=askFullText();
  const btn=$('#genbtn');
  const ask = full.trim() || 'lo que me toque según mis últimos entrenos';
  if(S.wiz){ S.wiz.step='load'; S.wiz.by=SAMPLE?'claude':'pump'; drawWiz(); }
  if(SAMPLE && !seed){
    if(btn){ btn.disabled=true; btn.textContent='Claude está montando tu entreno…'; }
    try{
      const r=await SAMPLE.json(claudePrompt(ask), {modelTier:'default'});
      const items=(r?.items||[]).filter(it=>S.exById[it?.x]).slice(0,12).map(it=>{ const sg=suggest(it.x); const lo=+it.lo||sg.lo, hi=+it.hi||sg.hi;
        return {x:it.x, n:Math.max(1,Math.min(6,+it.n||3)), lo, hi, kg:sg.kg, tip:String(it.tip||'').slice(0,160), tec:TEC[it.tec]?it.tec:undefined, rir:(it.rir!==undefined&&it.rir!==null&&!isNaN(+it.rir))?Math.max(0,Math.min(4,+it.rir)):undefined, why:String(it.why||'').slice(0,200)||undefined, ss:it.ss?String(it.ss).slice(0,8):undefined}; });
      items.forEach((it,k)=>{ if(it.ss && !items.some((z,j)=>j!==k && z.ss===it.ss)){ delete it.ss; if(it.tec==='ss') delete it.tec; } });
      { const seen=new Set(), out=[]; for(const it of items){ if(it.ss){ if(seen.has(it.ss)) continue; seen.add(it.ss); out.push(...items.filter(z=>z.ss===it.ss)); } else out.push(it); } items.splice(0,items.length,...out); }
      applyCoach(items, {mood:ck().mood, mins:+r.mins||ck().mins||60, keepSets:true});
      if(items.length){
        const together = typeof r.together==='boolean' ? r.together : (ck().with ?? !!S.together);
        S.gen={name:String(r.name||'Entreno de hoy').slice(0,60), mins:+r.mins||ck().mins||60, together, note:String(r.note||'').slice(0,400), items, text:full, seed:0, by:'claude'};
        closeWiz(true); openGen(); if(btn){ btn.disabled=false; btn.textContent='Montar mi entreno'; } return;
      }
    }catch(e){ if(e?.code==='not_granted') SAMPLE=null; toast(e?.code==='rate_limited'?'Claude está saturado: lo monto yo con las reglas':'No he podido preguntar a Claude: lo monto yo'); }
    if(btn){ btn.disabled=false; btn.textContent='Montar mi entreno'; }
  }
  if(S.wiz && !SAMPLE) await new Promise(r=>setTimeout(r,1600));
  const w=buildWorkout(full, seed); if(!w.items.length){ if(S.wiz){ S.wiz.step='what'; drawWiz(); } toast('No encuentro ejercicios con eso. Prueba con otras palabras'); return; }
  closeWiz(true);
  if(ck().with!==null) w.together=ck().with;
  w.by='pump'; S.gen=w; openGen();
}
function openGen(){
  const g=S.gen; if(!g) return;
  openSheet(`<div class="stack"><div class="row"><div class="grow"><div class="small" style="color:var(--or2);font-weight:800;letter-spacing:.08em">TU ENTRENO DE HOY · ${g.by==='claude'?'MONTADO POR CLAUDE':'MONTADO POR PUMP'}</div><h2 style="font-size:24px">${esc(g.name)}</h2></div><button class="btn sec sm" data-act="close" aria-label="Cerrar">${ic('x',18)}</button></div>
  ${g.text?`<div class="small mut">«${esc(g.text)}»</div>`:''}
  <div class="sugg tip" style="margin:0">${esc(g.note)}</div>
  ${S.partner?`<div class="card row" style="padding:10px 14px"><div class="grow"><b>Con ${esc(nameOf(S.partner))}</b><div class="mut small">${g.together?'Se guarda a los dos':'Solo para ti'}</div></div><button class="switch" role="switch" aria-checked="${!!g.together}" aria-label="Vamos juntos" data-act="gentog"></button></div>`:''}
  <div class="card list" style="padding:2px 12px">${g.items.map((it,i)=>{ const e=S.exById[it.x]; return `<div class="li"><img src="${img(it.x)}" alt="" style="width:56px;height:56px;border-radius:12px;object-fit:cover;flex:none"><div class="grow small"><b style="font-size:15px">${esc(e?.es||it.x)}</b><div class="mut">${it.n} × ${it.lo}–${it.hi}${it.kg!==''&&it.kg!==undefined?` · <b style="color:var(--ink)">${it.kg===0?'peso corporal':esc(it.kg)+' kg'}</b>`:''}</div>${it.goal?`<div class="goal">🎯 ${esc(it.goal)}</div>`:''}${it.rir!==undefined?`<div class="mut" style="font-size:12.5px">💪 ${rirT(+it.rir)}${it.rest?` · ⏸ ${it.rest>=120?(it.rest/60)+' min':it.rest+' s'}`:''}${it.warm?' · 🔥 con calentamiento':''}</div>`:''}${it.tec?`<div class="tecb">${TEC[it.tec].i} ${TEC[it.tec].n}</div>`:''}${it.why?`<div class="mut" style="font-size:12.5px;margin-top:2px">${esc(it.why)}</div>`:''}</div><button class="btn sec sm" data-act="genswap" data-i="${i}" aria-label="Cambiar ${esc(e?.es||'')}">${ic('swap',16)}</button><button class="btn sec sm" data-act="gendel" data-i="${i}" aria-label="Quitar ${esc(e?.es||'')}">${ic('x',16)}</button></div>`; }).join('')}</div>
  <button class="btn" data-act="genstart" style="width:100%">Empezar ya</button>
  <div class="row" style="gap:8px"><button class="btn sec grow" data-act="gensave">Guardar para luego</button><button class="btn sec grow" data-act="genagain">Otra propuesta</button></div>
  <button class="wlink" data-act="genroutine">📋 Guardar como rutina para repetirla</button></div>`);
}
function genSwap(i){
  const g=S.gen; const it=g.items[i]; const e=S.exById[it.x]; if(!e) return;
  const ask=parseAsk(g.text||''); const u=usage();
  const used=new Set(g.items.map(z=>z.x)); const fams=new Set(g.items.filter((z,j)=>j!==i).map(z=>famOf(S.exById[z.x]||{es:''})));
  const list=rankGroup(e.g, {...ask, fresh:true}, u, 0).filter(c=>!used.has(c.id) && !fams.has(famOf(c)));
  const pool=list.slice(0,8); if(!pool.length){ toast('No tengo más opciones de '+(GNAME[e.g]||e.g)); return; }
  g.swapN=(g.swapN||0)+1; const c=pool[(g.swapN-1)%pool.length]; const sg=suggest(c.id);
  g.items[i]={x:c.id, n:it.n, lo:sg.lo, hi:sg.hi, kg:sg.kg, tip:(u[c.id]?.n?'':'Nuevo para ti: mira la foto y empieza con un peso cómodo')}; openGen();
}
async function genSave(start){
  const g=S.gen; if(!g||!g.items.length) return;
  const id='rg'+uid();
  const doc={uid:S.me, claude:true, auto:g.by!=='claude', date:todayStr(), created:Date.now(), name:g.name, mins:g.mins, together:!!g.together, note:g.note, items:g.items};
  try{ await db.doc('routines/'+id).set(doc); }catch(e){ toast('No se pudo guardar'); return; }
  closeSheet(); S.gen=null; S.askText=''; S.ck=null;
  if(start){ if(g.together && S.partner) S.together=true; newWorkout(g.name, g.items.map(it=>({...it, force:true})), id); }
  else { toast('Guardado en Hoy'); render(); }
}
function askClaude(){
  const text=($('#asktext')?.value ?? S.askText ?? '').trim();
  const q='Pump: '+(text||'monta mi entreno de hoy');
  window.open('https://claude.ai/new?q='+encodeURIComponent(q), '_blank', 'noopener');
}

function viewHome(){
  const now=Date.now(), w0=startOfWeek(now), today=(new Date().getDay()+6)%7;
  const mine=S.workouts.filter(w=>w.uid===S.me && w.end);
  const doneDays=new Set(mine.filter(w=>w.start>=w0).map(w=>(new Date(w.start).getDay()+6)%7));
  let streak=0; for(let k=0;k<200;k++){ const a=w0-k*7*864e5, b=a+7*864e5; if(mine.some(w=>w.start>=a&&w.start<b)) streak++; else if(k>0) break; }
  const monthStart=new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);
  const recs=countRecords(monthStart.getTime());
  const greet = S.names[S.me] ? 'Hola, '+esc(S.names[S.me]) : 'Hola';
  let h=`<div class="stack">
  <div class="row" style="align-items:flex-end;gap:8px"><div class="grow"><div class="mut small">${esc(new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))}</div><h2 style="font-size:28px;margin-top:2px">${greet}</h2></div>
  <div class="hstat"><b>🔥 ${streak}</b><span>${streak===1?'semana':'semanas'}</span></div><div class="hstat"><b>🏅 ${recs}</b><span>récords mes</span></div></div>
`;
  const weekStrip=`<div class="week">${DAYS.map((d,i)=>`<div class="${i===today?'today':''}">${d}<div class="dot ${doneDays.has(i)?'done':''}"></div></div>`).join('')}</div>`;
  if(!S.me) return h+weekStrip+'</div>';
  if(S.cur){
    const [n,t]=curSets(S.cur);
    h+=`<div class="card stack livecard"><div class="row"><div class="grow"><div class="livepill" style="margin:0"><span class="ldot"></span> EN MARCHA · <span data-clock>${fmtDur(Date.now()-S.cur.start)}</span></div><h3 style="font-size:22px;margin-top:8px">${esc(S.cur.title||'Entreno')}</h3><div class="mut small">${n}/${t} series${S.cur.group?' · juntos con '+esc(nameOf(S.cur.partner)):''}</div></div></div>
    <button class="btn" data-act="openlive" style="width:100%">Seguir entreno</button>
    <div class="row" style="gap:8px"><button class="btn sec grow" data-act="askfinish">Terminar</button><button class="btn sec grow" data-act="askdiscard" style="color:var(--red)">Descartar</button></div></div>`+weekStrip;
  } else {
    const tp=todayPlan();
    h+= tp ? `<div class="card stack today-plan"><div class="row"><div class="grow"><div class="small" style="color:var(--bl);font-weight:800;letter-spacing:.08em">PLAN DE HOY · HECHO POR ${tp.auto?'PUMP':'CLAUDE'}</div><h3 style="font-size:22px;margin-top:4px">${esc(tp.name)}</h3><div class="mut small">${(tp.items||[]).length} ejercicios${tp.mins?' · '+esc(tp.mins)+' min':''}${tp.together?' · juntos con '+esc(nameOf(S.partner)):''}</div></div></div>${tp.note?`<div class="sugg tip" style="margin:0">${esc(tp.note)}</div>`:''}<div class="list">${(tp.items||[]).filter(it=>S.exById[it.x]).map(it=>`<div class="li" style="padding:8px 0"><img src="${img(it.x)}" alt=""><div class="grow small"><b>${esc(S.exById[it.x].es)}</b><div class="mut">${esc(it.n)} × ${esc(it.lo||'')}–${esc(it.hi||'')}${(()=>{ const k=(it.kg!==undefined&&it.kg!==''&&it.kg!==null)?it.kg:suggest(it.x).kg; return k===''?'':(k===0?' · peso corporal':' · '+esc(k)+' kg'); })()}</div></div></div>`).join('')}</div><button class="btn" data-act="startr" data-id="${esc(tp.id)}" style="width:100%">Empezar el plan de hoy</button></div>`+prepCard(true) : prepCard();
    h+=weekStrip+coachCard();
    const rs=S.routines.filter(r=>!isClaude(r));
    h+=`<div class="qrow">${S.partner?`<button class="qbtn ${S.together?'on':''}" data-act="together" aria-pressed="${S.together}"><span>👯</span><b>${S.together?'Juntos hoy':'¿Juntos hoy?'}</b><small>${S.together?'Se guarda a los dos':'Con '+esc(nameOf(S.partner))}</small></button>`:''}<button class="qbtn" data-act="startfree"><span>⚡</span><b>Entreno libre</b><small>Sin plan</small></button>${rs.length?`<button class="qbtn" data-act="tab" data-tab="plan"><span>📋</span><b>Mis entrenos</b><small>${rs.length} rutina${rs.length===1?'':'s'}</small></button>`:''}</div>`;
  }
  h+=`<h3 class="sech">Tu temporada</h3>`+levelCard(career(mine), true)+weekChallenge();
  const last=mine.slice(0,3);
  if(last.length) h+=`<h3 class="sech">Últimos entrenos</h3><div class="card list" style="padding:4px 14px">${last.map(w=>`<button class="li wbtn" data-act="openw" data-id="${esc(w.id)}"><div class="grow" style="text-align:left"><b>${esc(w.title||'Entreno')}</b><div class="mut small">${esc(fmtDate(w.start))} · ${(w.items||[]).length} ejercicios${w.end&&w.end-w.start>5*60000&&w.end-w.start<5*3600e3?' · '+fmtMin(w.end-w.start):''}${w.group?' · juntos':''}${w.imported?' · Hevy':''}</div></div><span class="mut">›</span></button>`).join('')}</div>`;
  return h+'</div>';
}
function countRecords(since){
  let n=0; const mine=S.workouts.filter(w=>w.uid===S.me && w.end).sort((a,b)=>a.start-b.start); const bestKg={};
  for(const w of mine) for(const it of (w.items||[])) { const k=Math.max(0,...(it.sets||[]).filter(s=>s.ok&&+s.r>0).map(s=>+s.kg||0)); if(!k) continue; if(bestKg[it.x]!==undefined && k>bestKg[it.x] && w.start>=since) n++; bestKg[it.x]=Math.max(bestKg[it.x]||0,k); }
  return n;
}

function exList(filter){
  const q=norm(S.q);
  return S.ex.filter(e=>{
    if(S.group==='fav' && !S.favs.includes(e.id)) return false;
    if(S.group!=='todos' && S.group!=='fav' && e.g!==S.group) return false;
    if(filter && !filter(e)) return false;
    if(q && !(norm(e.es).includes(q) || norm(e.en).includes(q))) return false;
    return true;
  }).sort((a,b)=>(S.favs.includes(b.id)-S.favs.includes(a.id)) || (a.g==='pierna')-(b.g==='pierna'));
}
function libControls(){
  const chips=[['fav','Favoritos'],['todos','Todos'],...GROUPS];
  return `<input type="search" id="q" placeholder="Buscar (español o inglés)" value="${esc(S.q)}" aria-label="Buscar ejercicio" autocomplete="off">
  <div class="scroll" role="group" aria-label="Filtrar por músculo">${chips.map(([k,l])=>`<button class="chip ${S.group===k?'on':''}" data-group="${k}">${l}</button>`).join('')}</div>`;
}
function tiles(list, mode){
  if(!list.length) return `<div class="empty">${S.group==='fav'?'Aún no tienes favoritos. Toca el corazón de un ejercicio.':'No hay ejercicios con ese nombre.'}</div>`;
  return `<div class="grid">${list.map(e=>{ const fav=S.favs.includes(e.id); const sel=mode?.sel?.includes(e.id);
    return `<div class="tile"><button style="display:block;width:100%;text-align:left" data-act="${mode?'pick':'ficha'}" data-id="${e.id}" aria-label="${esc(e.es)}"><img loading="lazy" src="${img(e.id)}" alt=""><div class="nm">${esc(e.es)}<span class="en">${esc(e.en)}</span></div></button>${sel?`<span class="tag">${ic('check',16,'#0E0F12')}</span>`:''}<button class="heart" data-act="fav" data-id="${e.id}" aria-label="${fav?'Quitar de favoritos':'Marcar favorito'}" aria-pressed="${fav}">${ic('heart',18,fav?'#FF6A2B':'#D9DBE0',fav?'#FF6A2B':'none')}</button></div>`; }).join('')}</div>`;
}
function viewLib(){
  return `<div class="stack"><div class="row"><h2 class="title grow">Ejercicios</h2><span class="mut small">${S.ex.length}</span><button class="btn sec sm" data-act="newcustom">${ic('plus',16)} Crear</button></div>${libControls()}<div id="libgrid">${tiles(exList())}</div><div class="card row"><div class="grow small mut">¿No está el que buscas? Créalo con su nombre y los músculos que trabaja.</div><button class="btn sm" data-act="newcustom">Crear ejercicio</button></div></div>`;
}

/* ---------- ficha ---------- */
function repRecords(x){ const m={}; for(const w of S.workouts){ if(w.uid!==S.me||!w.end) continue; for(const it of (w.items||[])) if(it.x===x) for(const s of (it.sets||[])) if(s.ok&&+s.r>0&&!s.w){ const r=+s.r, k=+s.kg||0; if(!m[r]||k>m[r].kg) m[r]={kg:k,t:w.start}; } } return m; }
function best1rm(x){ let b=0; for(const h of hist(x)) for(const s of h.sets) b=Math.max(b,e1rm(s.kg,s.r)); return b; }
function openFicha(id){
  const e=S.exById[id]; if(!e) return; const fav=S.favs.includes(id); const h=hist(id).slice(0,8); const b=best(id); const sg=suggest(id); const rm=best1rm(id); const rr=repRecords(id); const note=S.notes[id]||'';
  const pics = (e.noimg||e.custom) ? '' : `<div class="photos"><img src="${img(id,0)}" alt="${esc(e.es)}: inicio"><img src="${img(id,1)}" alt="${esc(e.es)}: final"></div>`;
  const reps=Object.keys(rr).map(Number).sort((a,b)=>a-b).slice(0,12);
  openSheet(`<div class="stack">
    <div class="row"><div class="grow"><h2 style="font-size:22px">${esc(e.es)}</h2><div class="mut small">${esc(e.en||'')}${e.custom?' · creado por vosotros':''}</div></div><button class="btn sec sm" data-act="close" aria-label="Cerrar">${ic('x',18)}</button></div>
    ${pics}
    <div class="card mapcard"><div class="bodymap">${bodyMap(e,150)}</div><div class="stack" style="gap:6px"><div class="small mut"><span class="dotc" style="background:var(--or)"></span> Principal <span class="dotc" style="background:var(--bl);margin-left:8px"></span> Secundario</div>${muscleChips(e)}<div class="row wrap" style="gap:6px"><span class="mchip">${esc(GNAME[e.g]||e.g)}</span>${e.eq?`<span class="mchip">${esc(eqEs(e.eq))}</span>`:''}${e.assist?'<span class="mchip">Asistida: menos peso = mejor</span>':''}</div></div></div>
    ${e.d?`<p style="margin:0">${esc(e.d)}</p>`:''}
    <div class="card stack" style="gap:10px"><div class="row"><div class="grow"><div class="mut small">Mejor marca</div><b class="big">${b.kg||b.r?esc(b.kg)+' kg × '+esc(b.r):'—'}</b></div><div class="grow"><div class="mut small">1RM estimado</div><b class="big">${rm?esc(rm)+' kg':'—'}</b></div><div class="grow"><div class="mut small">Rango</div><b class="big">${sg.lo}–${sg.hi}</b></div></div><div class="sugg">${esc(sg.note)}</div></div>
    <div class="card stack" style="gap:6px"><div class="row"><b class="grow">Tu nota</b><button class="btn sec sm" data-act="note" data-id="${id}">${note?'Editar':'Añadir nota'}</button></div><div class="${note?'':'mut'} small">${note?esc(note):'Apunta el asiento, el agarre o lo que quieras recordar. Te saldrá en el entreno.'}</div></div>
    ${reps.length?`<div class="card stack" style="gap:8px"><b>Récords por repeticiones</b><div class="reprec">${reps.map(r=>`<div><span class="small mut">${r} rep${r>1?'s':''}</span><b>${esc(rr[r].kg)} kg</b></div>`).join('')}</div></div>`:''}
    ${h.length?`<div class="card stack" style="gap:4px"><b>Historial</b><div class="list">${h.map(x=>`<div class="li"><div class="grow small"><b>${esc(fmtDate(x.start))}</b><div class="mut">${x.sets.map(s=>esc(s.kg)+'×'+esc(s.r)).join(' · ')}</div></div><span class="small" style="color:var(--gold)">${esc(Math.max(...x.sets.map(s=>e1rm(s.kg,s.r))))} 1RM</span></div>`).join('')}</div></div>`:''}
    <div class="row wrap">
      <button class="btn sec grow" data-act="fav" data-id="${id}" aria-pressed="${fav}">${ic('heart',18,fav?'#FF6A2B':'currentColor',fav?'#FF6A2B':'none')} ${fav?'Favorito':'Marcar favorito'}</button>
      ${S.cur?`<button class="btn grow" data-act="addcur" data-id="${id}">Añadir al entreno</button>`:''}
    </div>
    ${e.custom?`<button class="btn sec" data-act="delcustom" data-id="${id}">${ic('trash',16)} Borrar este ejercicio</button>`:''}
    </div>`);
}
function openNote(id){ const e=S.exById[id]; openSheet(`<div class="stack"><div class="row"><h2 class="grow" style="font-size:20px">Nota · ${esc(e?.es||'')}</h2><button class="btn sec sm" data-act="close" aria-label="Cerrar">${ic('x',18)}</button></div><textarea id="notetext" style="min-height:110px;font:15px Inter,sans-serif" placeholder="Ej.: asiento en el 4, agarre neutro, no bloquear codos">${esc(S.notes[id]||'')}</textarea><button class="btn" data-act="notesave" data-id="${id}">Guardar nota</button></div>`); setTimeout(()=>$('#notetext')?.focus(),50); }
const CGROUPS=GROUPS; const CMUS=Object.keys(MUS);
function openCustom(prefill){ S.cf={g:'pecho', mp:[], eq:'machine', ...(prefill||{})};
  const draw=()=>openSheet(`<div class="stack"><div class="row"><h2 class="grow" style="font-size:22px">Crear ejercicio</h2><button class="btn sec sm" data-act="close" aria-label="Cerrar">${ic('x',18)}</button></div>
  <label class="small mut" for="cf_es">Nombre</label><input type="text" id="cf_es" value="${esc(S.cf.es||'')}" placeholder="Ej.: Press de pecho en máquina Hammer">
  <div class="small mut">Grupo</div><div class="row wrap" style="gap:6px">${CGROUPS.map(([k,l])=>`<button class="chip ${S.cf.g===k?'on':''}" data-act="cfg" data-id="${k}">${l}</button>`).join('')}</div>
  <div class="small mut">Músculos que trabaja (toca los que quieras)</div><div class="row wrap" style="gap:6px">${CMUS.map(k=>`<button class="chip ${S.cf.mp.includes(k)?'on':''}" data-act="cfm" data-id="${k}">${MUS[k]}</button>`).join('')}</div>
  <div class="small mut">Material</div><div class="row wrap" style="gap:6px">${['barbell','dumbbell','cable','machine','body only','other'].map(k=>`<button class="chip ${S.cf.eq===k?'on':''}" data-act="cfe" data-id="${k}">${k==='other'?'Otro':eqEs(k)}</button>`).join('')}</div>
  <div class="card" style="display:grid;place-items:center">${bodyMap({mp:S.cf.mp.length?S.cf.mp:(GMUS[S.cf.g]||[]),ms:[],g:S.cf.g},140)}</div>
  <label class="small mut" for="cf_d">Cómo se hace (opcional)</label><textarea id="cf_d" style="min-height:80px;font:15px Inter,sans-serif">${esc(S.cf.d||'')}</textarea>
  <button class="btn" data-act="cfsave">Crear ejercicio</button></div>`);
  S.cfDraw=()=>{ S.cf.es=$('#cf_es')?.value??S.cf.es; S.cf.d=$('#cf_d')?.value??S.cf.d; draw(); }; draw();
}
const eqEs = q => ({barbell:'Barra',dumbbell:'Mancuernas',cable:'Polea',machine:'Máquina','body only':'Peso corporal','e-z curl bar':'Barra Z'}[q]||q);

/* ---------- picker ---------- */
let pick=null;
function openPicker(opts){ pick={sel:[], ...opts}; S.qSaved=S.q; S.gSaved=S.group; S.q=''; if(opts.group) S.group=opts.group; drawPicker(); }
function drawPicker(){
  if(!pick) return;
  const list=exList();
  openSheet(`<div class="stack"><div class="row"><h2 class="grow" style="font-size:22px">${esc(pick.title)}</h2><button class="btn sec sm" data-act="closepick" aria-label="Cerrar">${ic('x',18)}</button></div>${libControls()}<div id="libgrid">${tiles(list,{sel:pick.sel})}</div><button class="btn sec" data-act="newcustom" style="width:100%;margin-top:10px">${ic('plus',16)} ¿No está? Crear ejercicio</button>${pick.multi?`<div style="position:sticky;bottom:0;padding-top:8px;background:var(--bg)"><button class="btn" data-act="pickdone" style="width:100%" ${pick.sel.length?'':'disabled'}>Añadir ${pick.sel.length||''} ${pick.sel.length===1?'ejercicio':'ejercicios'}</button></div>`:''}</div>`);
}
function closePickerSoft(){ if(pick){ pick=null; S.q=S.qSaved||''; S.group=S.gSaved||'todos'; } }
function closePicker(){ pick=null; S.q=S.qSaved||''; S.group=S.gSaved||'todos'; closeSheet(); }

/* ---------- sheet ---------- */
function openSheet(html){ const keep=document.activeElement?.id; $('#layer').innerHTML=`<div class="modal" data-act="bg"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`; if(keep==='q'){ const q=$('#layer #q'); if(q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length);} } }
function closeSheet(){ $('#layer').innerHTML=''; }

/* ---------- live workout ---------- */
function newWorkout(title, items, routine){
  audioInit();
  const w={id:'w'+uid(), uid:S.me, title, start:Date.now(), end:null, group:null, partner:null, routine:routine||null, items:items.map(it=>{ const m=mkItem(it.x, it.n, it.kg, it.force); if(it.tip) m.tip=String(it.tip).slice(0,200); if(it.tec&&TEC[it.tec]) m.tec=it.tec; if(it.why) m.why=String(it.why).slice(0,200); if(it.ss) m.ss=it.ss; if(it.rir!==undefined) m.rir=+it.rir; if(it.rest) m.rest=+it.rest;
    if(it.warm){ const k=+(m.sets.find(z=>+z.kg>0)?.kg||0); if(k>=20){ const rd=v=>Math.round(v/2.5)*2.5; m.sets.unshift({kg:rd(k*0.5), r:'', ok:false, w:true}, {kg:rd(k*0.75), r:'', ok:false, w:true}); } }
    return m; })};
  if(S.together && S.partner){
    w.group='g'+uid(); w.partner=S.partner;
    const p={uid:S.partner, title, start:w.start, end:null, group:w.group, partner:S.me, routine:null, items:JSON.parse(JSON.stringify(w.items)).map(it=>({...it, sets:it.sets.map(s=>({...s, ok:false}))}))};
    db.doc('workouts/w'+uid()).set(p).catch(()=>toast('No se pudo crear el entreno de tu colega'));
  }
  w._local=true; S.cur=w; S.tab='live'; saveCur(true); render();
}
function mkItem(x, n, kg, force){ const sg=suggest(x); const given = kg!==undefined && kg!=='' && kg!==null && (!hist(x).length || (force && +kg!==+sg.kg));
  const N=n||(sg.pat?.length)||3; const kgAt=j=> given ? kg : (sg.pat ? (sg.pat[Math.min(j, sg.pat.length-1)] ?? sg.kg) : sg.kg);
  return {x, sets:Array.from({length:N},(_,j)=>{ const k=kgAt(j); return {kg:k===''?'':k, r:'', ok:false}; })}; }
function partnerCur(){ if(!S.cur?.group) return null; return S.workouts.find(w=>w.group===S.cur.group && w.uid!==S.me && !w.end) || null; }
function viewLive(){
  const c=S.cur; const pc=partnerCur();
  const done=(c.items||[]).reduce((a,it)=>a+(it.sets||[]).filter(s=>s.ok).length,0);
  const total=(c.items||[]).reduce((a,it)=>a+(it.sets||[]).length,0);
  const firstOpen=(c.items||[]).findIndex(it=>(it.sets||[]).some(s=>!s.ok));
  const mins=Math.floor((Date.now()-c.start)/60000);
  const pct=total?Math.round(done*100/total):0;
  let h=`<div class="stack"><div class="row"><button class="btn sec sm" data-act="tab" data-tab="home" aria-label="Volver">‹ Hoy</button><div class="grow" style="min-width:0"><h2 style="font-size:18px;line-height:1.2">${esc(c.title||'Entreno')}</h2><div class="mut small">${done}/${total} series${c.group?' · juntos con '+esc(nameOf(c.partner)):''}</div></div><div class="liveclock"><span class="ldot"></span><b data-clock>${fmtDur(Date.now()-c.start)}</b></div><button class="btn blue sm" data-act="askfinish">Terminar</button></div><div class="bar"><i style="width:${pct}%;background:linear-gradient(90deg,var(--or),var(--gold))"></i></div>`;
  if(c.group) h+=`<div class="card row small" style="padding:10px 14px"><span class="grow">${pc?esc(nameOf(c.partner))+' va por '+pcStatus(pc):esc(nameOf(c.partner))+' aún no ha abierto el entreno'}</span><label class="row" style="gap:8px"><input type="checkbox" id="both" ${S.both?'checked':''} style="width:22px;height:22px"> Marcar también a ${esc(nameOf(c.partner))}</label></div>`;
  const ssName={}; let ssN=0; (c.items||[]).forEach(it=>{ if(it.ss && !ssName[it.ss]) ssName[it.ss]=String.fromCharCode(65+(ssN++)); });
  const xt=exTimes(c);
  const SSC=['#5AA9FF','#F5C451','#B48CFF','#4ED6A0'];
  const head=(it,i,lab)=>{ const e=S.exById[it.x]; const sg=suggest(it.x); const note=S.notes[it.x]; const b=best(it.x, S.me, c.start);
    return `<div class="exh"><button data-act="ficha" data-id="${it.x}" style="flex:none;position:relative" aria-label="Ver ficha de ${esc(e.es)}"><img src="${img(it.x)}" alt="">${lab?`<span class="sstag">${lab}</span>`:''}</button><div class="grow"><b>${esc(e.es)}</b><div class="mut small">${esc(e.en||'')}${xt[i]>=60000?` · <span class="extime">⏱ ${fmtMin(xt[i])}</span>`:''}</div>${(b.kg||b.r)?`<div class="prline">🏆 Récord: <b>${b.kg?esc(b.kg)+' kg × ':''}${esc(b.r)}</b>${b.kg?` · 1RM ${e1rm(b.kg,b.r)} kg`:''}</div>`:''}<div class="sugg">${esc(sg.note)}</div>${it.rir!==undefined?`<div class="prline">💪 ${rirT(+it.rir)}${it.rest?` · ⏸ descanso ${it.rest>=120?(it.rest/60)+' min':it.rest+' s'}`:''}</div>`:''}${i===firstOpen&&e.d?`<div class="prline">📐 ${esc(e.d)}</div>`:''}${it.tec&&it.tec!=='ss'&&TEC[it.tec]?`<div class="sugg tecbox"><b>${TEC[it.tec].i} ${TEC[it.tec].n}:</b> ${esc(TEC[it.tec].d)}${it.why?` <span class="mut">${esc(it.why)}</span>`:''}</div>`:''}${it.tip?`<div class="sugg tip">${/^Nuevo para ti/.test(it.tip)?"":"Claude: "}${esc(it.tip)}</div>`:''}${note?`<div class="sugg note">${ic('plan',13)} ${esc(note)}</div>`:''}</div></div>`; };
  const lastOf=x=>{ const hh=hist(x).filter(z=>z.start<c.start); return hh[0]?.sets||[]; };
  const setRow=(it,i,j,lab,col)=>{ const s=it.sets[j]; const e=S.exById[it.x]; const sg=suggest(it.x); const L=lastOf(it.x); const nw=it.sets.slice(0,j+1).filter(z=>!z.w).length; const prev=s.w?null:L.filter(z=>!z.w)[nw-1];
  if(a==='logout'){ window.pumpLogout?.(); return; }
    const lastTxt = prev ? `Última vez: ${+prev.kg?esc(r1(+prev.kg))+' kg × ':''}${esc(prev.r)}` : '';
    const badge = s.ok ? (s.pr?'<span class="pb">🏆 ¡Récord!</span>' : s.up?'<span class="pb up">▲ Mejor que la última vez</span>' : '') : '';
    return `<button class="n ${s.w?'warm':''}" ${col?`style="color:${col}"`:''} data-act="warm" data-i="${i}" data-j="${j}" aria-label="${s.w?'Serie de calentamiento: toca para hacerla normal':'Serie '+nw+': toca para marcarla como calentamiento'}">${s.w?'C':lab}</button><input type="number" inputmode="decimal" step="0.5" min="0" aria-label="Kilos ${esc(e.es)} serie ${j+1}" data-in="kg" data-i="${i}" data-j="${j}" value="${esc(s.kg)}" ${s.ok?'class="done"':''}><input type="number" inputmode="numeric" min="0" aria-label="Repeticiones ${esc(e.es)} serie ${j+1}" placeholder="${prev?esc(prev.r):sg.lo+'–'+sg.hi}" data-in="r" data-i="${i}" data-j="${j}" value="${esc(s.r)}" ${s.ok?'class="done"':''}><button class="ok ${s.ok?'on':''}" data-act="ok" data-i="${i}" data-j="${j}" aria-label="Serie ${j+1} hecha" aria-pressed="${!!s.ok}">${ic('check',22,s.ok?'#0E0F12':'#C3C6CD')}</button>${(lastTxt||badge)?`<div class="shint">${badge||lastTxt}</div>`:''}`; };
  const ctrls=(it,i,inGroup)=>`<button class="btn sec sm" data-act="swap" data-i="${i}">${ic('swap',16)} Cambiar</button><button class="btn sec sm" data-act="note" data-id="${it.x}" aria-label="Nota del ejercicio">Nota</button><button class="btn sec sm" data-act="delex" data-i="${i}" aria-label="Quitar ejercicio">${ic('trash',16)}</button>`;
  const items=c.items||[]; let i=0;
  while(i<items.length){
    const it=items[i]; if(!S.exById[it.x]){ i++; continue; }
    let g=[i]; if(it.ss){ let k=i+1; while(k<items.length && items[k].ss===it.ss){ g.push(k); k++; } }
    if(g.length>1){
      const L=ssName[it.ss]; const col=SSC[(L.charCodeAt(0)-65)%4]; const maxS=Math.max(...g.map(k=>items[k].sets.length));
      const cur=g.some(k=>k===firstOpen);
      h+=`<div class="ex ss ${cur?'cur':''}" style="--ssc:${col}"><div class="sslabel">🔗 Superserie ${L}</div><div class="sshow">Haz una serie de <b>${L}1</b> y, <b>sin descansar</b>, una de <b>${L}2</b>${g.length>2?` y ${L}3`:''}. Luego descansa y repite. El descanso salta solo al acabar la vuelta.</div>
      ${g.map((k,m)=>`<div class="ssmember">${head(items[k],k,L+(m+1))}<div class="row wrap" style="gap:6px;margin-top:6px">${ctrls(items[k],k,true)}</div></div>`).join('')}
      <div class="sets"><span class="h">Serie</span><span class="h">kg</span><span class="h">Reps</span><span class="h">Hecha</span>`;
      for(let j=0;j<maxS;j++){ h+=`<div class="ssround">Vuelta ${j+1}</div>`; g.forEach((k,m)=>{ if(items[k].sets[j]) h+=setRow(items[k],k,j,`${L}${m+1}`,col); }); }
      h+=`</div><div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn sec sm" data-act="addsetss" data-i="${g.join(',')}">${ic('plus',16)} Vuelta</button><button class="btn sec sm on" data-act="ss" data-i="${g[g.length-2]}">Quitar superserie</button></div></div>`;
      i=g[g.length-1]+1; continue;
    }
    let n=0;
    h+=`<div class="ex ${i===firstOpen?'cur':''}">${head(it,i,'')}
    <div class="sets"><span class="h">Serie</span><span class="h">kg${S.exById[it.x].assist?' ayuda':''}</span><span class="h">Reps</span><span class="h">Hecha</span>
    ${(it.sets||[]).map((z,j)=>{ if(!z.w) n++; return setRow(it,i,j,n,''); }).join('')}</div>
    <div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn sec sm" data-act="addset" data-i="${i}">${ic('plus',16)} Serie</button>${ctrls(it,i)}${i<items.length-1?`<button class="btn sec sm" data-act="ss" data-i="${i}">🔗 Superserie con el siguiente</button>`:''}${i>0?`<button class="btn sec sm" data-act="up" data-i="${i}" aria-label="Subir">↑</button>`:''}</div></div>`;
    i++;
  }
  h+=`<div class="small mut" style="text-align:center">Toca el número de una serie para marcarla como calentamiento (C): no cuenta para récords.</div>
  <button class="btn sec" data-act="addex" style="width:100%">${ic('plus',18)} Añadir ejercicio</button>
  <div class="row"><button class="btn sec grow" data-act="askdiscard" style="color:var(--red)">Descartar</button><button class="btn blue grow" data-act="askfinish">Terminar entreno</button></div></div>`;
  return h;
}
function pcStatus(w){ let n=0,t=0,cur=''; for(const it of (w.items||[])){ for(const s of it.sets||[]){ t++; if(s.ok) n++; } if(!cur && (it.sets||[]).some(s=>!s.ok)) cur=S.exById[it.x]?.es||''; } return `${n}/${t} series${cur?' · '+cur:''}`; }

function prFlash(name, s, b){
  let el=$('#prflash'); if(!el){ el=document.createElement('div'); el.id='prflash'; el.setAttribute('role','status'); document.body.appendChild(el); }
  el.innerHTML=`<div class="prbig">🏆</div><b>¡NUEVO RÉCORD!</b><span>${esc(name)}</span><span class="prv">${+s.kg?esc(s.kg)+' kg × ':''}${esc(s.r)} <small>(antes ${b.kg?esc(b.kg)+' × ':''}${esc(b.r)})</small></span>`;
  el.className='on'; try{ navigator.vibrate?.([80,60,80,60,160]); }catch(e){} clearTimeout(el._t); el._t=setTimeout(()=>el.className='',2600);
}
function restOf(x){ const e=S.exById[x]; if(S.restSet) return S.rest; if(!e) return 90; if(/peso muerto|sentadilla|press de banca con barra|press militar con barra|remo con barra/.test(norm(e.es))) return 150; return isCompound(e)? 120 : 75; }
function markSet(i,j){
  const it=S.cur.items[i], s=it.sets[j];
  if(!s.ok){
    const kgIn=document.querySelector(`[data-in=kg][data-i="${i}"][data-j="${j}"]`), rIn=document.querySelector(`[data-in=r][data-i="${i}"][data-j="${j}"]`);
    if(kgIn) s.kg = kgIn.value===''?'':+kgIn.value; if(rIn) s.r = rIn.value===''?'':+rIn.value;
    if(s.r===''){ const sg=suggest(it.x); s.r=sg.lo; }
    const b=best(it.x, S.me, S.cur.start);
    s.ok=true; s.t=Date.now();
    delete s.pr; delete s.up;
    if(!s.w && (b.kg||b.r) && ((+s.kg>b.kg) || (+s.kg===b.kg && +s.r>b.r))){ s.pr=true; prFlash(S.exById[it.x].es, s, b); }
    else if(!s.w){ const L=(hist(it.x).filter(z=>z.start<S.cur.start)[0]?.sets||[]).filter(z=>!z.w); const nw=it.sets.slice(0,j+1).filter(z=>!z.w).length; const pv=L[nw-1]; if(pv && (+s.kg>+pv.kg || (+s.kg===+pv.kg && +s.r>+pv.r))) s.up=true; }
    // propagate following sets' kg if empty
    for(let k=j+1;k<it.sets.length;k++) if(!it.sets[k].ok && (it.sets[k].kg==='' || it.sets[k].kg===undefined)) it.sets[k].kg=s.kg;
    { const nx=S.cur.items[i+1]; if(it.ss && nx && nx.ss===it.ss){ if(!s.pr) toast('🔗 Sin descanso: ahora '+(S.exById[nx.x]?.es||'el siguiente')); } else startTimer(s.w?60:(it.rest||restOf(it.x))); }
    if(S.both && S.cur.group){ const pc=partnerCur(); if(pc){ const val={kg:s.kg, r:s.r}; writeOther(pc.id, c=>{ const pi=(c.items||[]).find(z=>z.x===it.x); if(pi){ while(pi.sets.length<=j) pi.sets.push({kg:'',r:'',ok:false}); pi.sets[j]={...val, ok:true}; } }); } }
  } else s.ok=false;
  saveCur(); render();
}

/* ---------- rest timer ---------- */
function audioInit(){ try{ if(!audio) audio=new (window.AudioContext||window.webkitAudioContext)(); if(audio.state==='suspended') audio.resume(); }catch(e){} }
function beep(){ try{ if(!audio) return; [0,0.25,0.5].forEach(t=>{ const o=audio.createOscillator(), g=audio.createGain(); o.frequency.value=880; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(0.25,audio.currentTime+t); g.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+t+0.2); o.start(audio.currentTime+t); o.stop(audio.currentTime+t+0.22); }); }catch(e){} try{ navigator.vibrate?.([200,100,200]); }catch(e){} }
let tick=null;
function startTimer(sec){ audioInit(); const d=sec||S.rest||90; S.timer={end:Date.now()+d*1000, dur:d, rang:false}; clearInterval(tick); tick=setInterval(renderTimer,250); renderTimer(); }
function renderTimer(){
  let el=$('#timer'); if(!S.timer){ el?.remove(); return; }
  const left=Math.ceil((S.timer.end-Date.now())/1000);
  if(left<=0 && !S.timer.rang){ S.timer.rang=true; beep(); toast('Descanso terminado: ¡a por la siguiente serie!'); }
  if(left<-30){ S.timer=null; clearInterval(tick); el?.remove(); return; }
  if(!el){ el=document.createElement('div'); el.id='timer'; el.className='timer'; el.setAttribute('role','timer'); document.body.appendChild(el); }
  el.className='timer'+(left<=0?' end':'');
  const t=Math.max(0,left); const txt=`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;
  const html=`<div class="grow"><div class="small mut">${left<=0?'¡Siguiente serie!':'Descanso'}</div><b>${txt}</b></div><button class="btn sec sm" data-act="t-" aria-label="Quitar 15 segundos">−15</button><button class="btn sec sm" data-act="t+" aria-label="Añadir 15 segundos">+15</button><button class="btn sec sm" data-act="tx" aria-label="Cerrar descanso">${ic('x',16)}</button>`;
  if(el.dataset.h!==html){ el.innerHTML=html; el.dataset.h=html; }
}

/* ---------- plan ---------- */
function viewPlan(){
  const p=S.plan;
  const tp=todayPlan(); const d7=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
  const recent=S.routines.filter(r=>isClaude(r) && r.date!==todayStr() && (r.date||'')>=d7).sort((a,b)=>(b.created||0)-(a.created||0));
  const rs=S.routines.filter(r=>!isClaude(r));
  const row=(r,tag)=>`<div class="li"><div class="thumbs mini">${(r.items||[]).slice(0,3).map(it=>S.exById[it.x]?`<img src="${img(it.x)}" alt="">`:'').join('')}</div><div class="grow"><b>${esc(r.name)}</b><div class="mut small">${tag?esc(tag)+' · ':''}${(r.items||[]).length} ejercicios${r.mins?' · '+esc(r.mins)+' min':''}</div></div><button class="btn sm" data-act="startr" data-id="${esc(r.id)}">Empezar</button><button class="btn sec sm" data-act="delr" data-id="${esc(r.id)}" aria-label="Borrar">${ic('trash',16)}</button></div>`;
  let h=`<div class="stack"><h2 style="font-size:26px">Mis entrenos</h2>`;
  h+= tp ? `<h3 class="sech">Para hoy</h3><div class="card list" style="padding:4px 14px">${row(tp, tp.auto?'Hecho por Pump':'Hecho por Claude')}</div>` : prepCard(true);
  h+=weekPlanCard();
  if(recent.length) h+=`<h3 class="sech">Preparados estos días</h3><div class="card list" style="padding:4px 14px">${recent.map(r=>row(r, new Date(r.date).toLocaleDateString('es-ES',{weekday:'short',day:'numeric'}))).join('')}</div>`;
  h+=`<div class="row" style="justify-content:space-between;margin-top:6px"><h3 class="sech" style="margin:0">Mis rutinas</h3><button class="btn sec sm" data-act="newroutine">${ic('plus',16)} Crear rutina</button></div>`;
  h+= rs.length ? `<div class="card list" style="padding:4px 14px">${rs.map(r=>row(r, r.day||'')).join('')}</div>` : `<div class="empty">Aún no tienes rutinas. Crea una, o en un entreno preparado pulsa «Guardar como rutina».</div>`;
  if(p){
    h+=`<h3 style="font-size:19px">Así queda tu semana</h3>`;
    p.days.forEach((d,di)=>{ h+=`<div class="card stack" style="gap:8px"><div class="row"><div class="grow"><div class="small" style="color:var(--or2);font-weight:700">${esc(d.day)}</div><b style="font:700 18px 'Space Grotesk'">${esc(d.name)}</b>${d.mins?`<span class="mut small"> · ${esc(d.mins)} min</span>`:''}</div></div>`+
      d.items.map((it,ii)=>{ const e=S.exById[it.x]; return `<div class="li">${e?`<img src="${img(it.x)}" alt="">`:`<div style="width:48px;height:48px;border-radius:10px;background:#5A3220;flex:none"></div>`}<div class="grow small"><b>${e?esc(e.es):esc(it.raw)}</b>${e?'':`<div style="color:var(--or2)">No lo encuentro: «${esc(it.raw)}»</div>`}<div class="mut">${it.n} series · ${it.lo}–${it.hi} reps${it.kg!==''?' · '+esc(it.kg)+' kg':''}</div></div><button class="btn sec sm" data-act="planfix" data-d="${di}" data-i="${ii}">${e?'Cambiar':'Elegir foto'}</button><button class="btn sec sm" data-act="plandel" data-d="${di}" data-i="${ii}" aria-label="Quitar">${ic('x',16)}</button></div>`; }).join('')+`</div>`; });
    const bad=p.days.some(d=>d.items.some(it=>!S.exById[it.x]));
    h+=`<button class="btn" data-act="saveplan" ${bad?'disabled':''}>${bad?'Elige la foto de los que faltan':'Guardar semana'}</button>`;
  }
  h+=`<details class="card more"><summary><b>Otras formas</b><span class="mut small">Pedírselo a Claude en el chat o copiar y pegar un plan</span></summary><div class="stack" style="margin-top:12px">
  <div class="stack"><div><b>En tu chat de Claude</b><div class="mut small" style="margin-top:4px">Di, por ejemplo: <i style="color:var(--ink)">«Pump: hoy quiero pecho y tríceps, tengo una hora y voy con Diego»</i>. Aparece solo en <b>Hoy</b>.</div></div><a class="btn sec" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></div>
  <div class="card stack"><div><b>1 · Copia las instrucciones</b><div class="mut small">Llevan tus favoritos, tus últimos pesos y la lista de ejercicios de Pump.</div></div><button class="btn" data-act="copyprompt">${ic('copy',18,'#0E0F12')} Copiar instrucciones</button><div id="promptbox"></div></div>
  <div class="card stack"><div><b>2 · Pégaselas a Claude</b><div class="mut small">En tu chat de Claude, pega y añade lo de esta semana. Por ejemplo: «voy lunes, miércoles y viernes, una hora, empuje, tracción y torso completo».</div></div><a class="btn sec" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir Claude</a></div>
  <div class="card stack"><div><b>3 · Pega aquí su respuesta</b><div class="mut small">Pump la lee y pone cada ejercicio con su foto.</div></div><textarea id="plantext" aria-label="Plan de Claude" placeholder="DÍA: Lunes | Empuje | 60 min&#10;- Press de banca con barra | 4x8-12 | 60 kg&#10;…">${esc(S.planText||'')}</textarea><button class="btn blue" data-act="parse">Leer plan</button></div></div></details>`;
  return h+'</div>';
}
function buildPrompt(){
  const favs=S.favs.map(i=>S.exById[i]?.es).filter(Boolean);
  const lastW=[]; const seen=new Set();
  for(const w of S.workouts.filter(w=>w.uid===S.me&&w.end)) for(const it of w.items||[]){ if(seen.has(it.x)||!S.exById[it.x]) continue; const s=(it.sets||[]).filter(z=>z.ok); if(!s.length) continue; seen.add(it.x); lastW.push(`${S.exById[it.x].es} ${Math.max(...s.map(z=>+z.kg||0))} kg × ${s.map(z=>z.r).join(', ')}`); if(lastW.length>=15) break; }
  const byG=GROUPS.map(([g,l])=>`${l}: ${S.ex.filter(e=>e.g===g).map(e=>e.es).join('; ')}`).join('\n');
  return `Eres mi entrenador personal. Esta semana: [AQUÍ DI QUÉ DÍAS VAS, QUÉ QUIERES TRABAJAR Y CUÁNTO TIEMPO TIENES]

Cómo entreno: 2 o 3 días a la semana. Con 3 días: empuje, tracción y torso completo. Con 2 días: dos de torso completo. No entreno pierna salvo que lo pida. Objetivo: ganar músculo y definir (8 a 12 repeticiones; 12 a 15 en ejercicios pequeños).
Mis favoritos: ${favs.length?favs.join(', '):'(ninguno todavía)'}
Mis últimos pesos: ${lastW.length?lastW.join('; '):'(sin datos todavía)'}

Usa SOLO ejercicios de esta lista, escritos exactamente así:
${byG}

Devuélveme el plan SOLO en este formato, sin nada más:
DÍA: Lunes | Empuje | 60 min
- Press de banca con barra | 4x8-12 | 60 kg
- Elevaciones laterales | 3x12-15 | 8 kg`;
}
function matchEx(raw){
  const n=norm(raw); if(!n) return null;
  const m=S.maps['p:'+n]; if(m && S.exById[m]) return m;
  for(const e of S.ex) if(norm(e.es)===n || norm(e.en)===n || e.h.some(a=>norm(a)===n)) return e.id;
  const tk=n.split(' ').filter(t=>t.length>2); let bestId=null, bs=0;
  for(const e of S.ex){ const tt=new Set(norm(e.es).split(' ')); const hit=tk.filter(t=>tt.has(t)).length; const sc=hit/Math.max(tk.length, tt.size); if(sc>bs){bs=sc; bestId=e.id;} }
  return bs>=0.6?bestId:null;
}
function parsePlan(txt){
  const days=[]; let d=null;
  for(let line of txt.split(/\r?\n/)){
    line=line.trim().replace(/^\*+|\*+$/g,'').trim(); if(!line) continue;
    const dm=line.match(/^(?:#+\s*)?d[ií]a\s*:?\s*(.*)$/i);
    if(dm){ const p=dm[1].split('|').map(s=>s.trim()); d={day:p[0]||'', name:p[1]||p[0]||'Rutina', mins:(p[2]||'').replace(/[^0-9]/g,''), items:[]}; days.push(d); continue; }
    const em=line.match(/^(?:[-•*·]|\d+[.)])\s*(.+)$/); if(!em) continue;
    if(!d){ d={day:'', name:'Rutina', mins:'', items:[]}; days.push(d); }
    const p=em[1].split('|').map(s=>s.trim()); const raw=p[0].replace(/\*\*/g,'');
    let n=3, lo=8, hi=12; const sm=(p[1]||'').match(/(\d+)\s*[x×]\s*(\d+)(?:\s*[-–a]\s*(\d+))?/i); if(sm){ n=+sm[1]; lo=+sm[2]; hi=+(sm[3]||sm[2]); }
    const km=(p[2]||'').replace(',','.').match(/(\d+(?:\.\d+)?)/); const kg=km?+km[1]:'';
    d.items.push({raw, x:matchEx(raw), n:Math.min(n,8), lo, hi, kg});
  }
  return days.filter(x=>x.items.length);
}

/* ---------- progreso ---------- */
function weekStats(w0){ const w1=w0+7*864e5; const ws=myDone().filter(w=>w.start>=w0&&w.start<w1); const mus={}; let sets=0, vol=0, mins=0;
  for(const w of ws){ mins+=Math.round((w.end-w.start)/60000); for(const it of (w.items||[])){ const e=S.exById[it.x]; const ss=(it.sets||[]).filter(s=>s.ok&&!s.w); sets+=ss.length; for(const s of ss) vol+=(+s.kg||0)*(+s.r||0); const {p,s:sec}=musOf(e); p.forEach(m=>mus[m]=(mus[m]||0)+ss.length); sec.forEach(m=>mus[m]=(mus[m]||0)+ss.length*0.5); } }
  return {n:ws.length, sets, vol, mins, mus}; }
function viewSummary(){
  const w0=startOfWeek(Date.now()); const a=weekStats(w0), b=weekStats(w0-7*864e5);
  const delta=(x,y,u='')=>{ const d=x-y; return d? `<span class="small" style="color:${d>0?'#4ED6A0':'var(--mut)'}">${d>0?'▲':'▼'} ${fmtN(Math.abs(d))}${u}</span>`:'<span class="small mut">=</span>'; };
  let h=`<div class="card stack"><div class="row"><b class="grow" style="font-size:17px">Esta semana</b><span class="small mut">vs. la anterior</span></div><div class="wkgrid"><div><span class="small mut">Entrenos</span><b>${a.n}</b>${delta(a.n,b.n)}</div><div><span class="small mut">Series</span><b>${a.sets}</b>${delta(a.sets,b.sets)}</div><div><span class="small mut">Volumen</span><b>${fmtN(a.vol)}<small> kg</small></b>${delta(a.vol,b.vol,' kg')}</div><div><span class="small mut">Tiempo</span><b>${a.mins}<small> min</small></b>${delta(a.mins,b.mins,' min')}</div></div>`;
  const mus=Object.entries(a.mus).sort((x,y)=>y[1]-x[1]); const mx=Math.max(10,...mus.map(m=>m[1]));
  h+= mus.length? `<div class="small mut" style="margin-top:4px">Series por músculo (las secundarias cuentan media)</div><div class="musbars">${mus.map(([m,v])=>`<div><span>${esc(MUS[m]||m)}</span><i style="width:${Math.round(v*100/mx)}%"></i><b>${r1(v)}</b></div>`).join('')}</div>` : `<div class="small mut">Aún no has entrenado esta semana.</div>`;
  h+=`</div>`;
  // calendario
  const off=S.calM||0; const base=new Date(); base.setDate(1); base.setHours(0,0,0,0); base.setMonth(base.getMonth()+off);
  const y=base.getFullYear(), m=base.getMonth(); const first=(new Date(y,m,1).getDay()+6)%7; const nd=new Date(y,m+1,0).getDate();
  const byDay={}; for(const w of myDone()){ const d=new Date(w.start); if(d.getFullYear()===y&&d.getMonth()===m) (byDay[d.getDate()]=byDay[d.getDate()]||[]).push(w); }
  const today=new Date(); const cnt=Object.keys(byDay).length;
  h+=`<div class="card stack" style="gap:10px"><div class="row"><button class="btn sec sm" data-act="calm" data-id="-1" aria-label="Mes anterior">‹</button><b class="grow" style="text-align:center;font-size:17px">${esc((t=>t[0].toUpperCase()+t.slice(1))(base.toLocaleDateString('es-ES',{month:'long',year:'numeric'})))}</b><button class="btn sec sm" data-act="calm" data-id="1" aria-label="Mes siguiente" ${off>=0?'disabled':''}>›</button></div>
  <div class="cal">${DAYS.map(d=>`<span class="h">${d}</span>`).join('')}${'<span></span>'.repeat(first)}${Array.from({length:nd},(_,k)=>{ const d=k+1, ws=byDay[d]; const isT=today.getFullYear()===y&&today.getMonth()===m&&today.getDate()===d; return ws?`<button class="d on ${ws.some(w=>w.group)?'duo':''} ${isT?'t':''}" data-act="openw" data-id="${esc(ws[0].id)}" aria-label="${d}: ${esc(ws.map(w=>w.title).join(', '))}">${d}</button>`:`<span class="d ${isT?'t':''}">${d}</span>`; }).join('')}</div><div class="small mut">${cnt} ${cnt===1?'día':'días'} entrenados este mes · en azul, los que fuisteis juntos</div></div>`;
  const all=myDone();
  if(all.length) h+=`<h3 style="font-size:19px">Historial</h3><div class="card list" style="padding:4px 14px">${all.slice(0,40).map(w=>`<button class="li wbtn" data-act="openw" data-id="${esc(w.id)}"><div class="grow" style="text-align:left"><b>${esc(w.title||'Entreno')}</b><div class="mut small">${esc(fmtDate(w.start))} · ${(w.items||[]).length} ejercicios · ${(w.items||[]).reduce((a,it)=>a+(it.sets||[]).filter(s=>s.ok).length,0)} series${w.group?' · juntos':''}${w.imported?' · Hevy':''}</div></div><span class="mut">›</span></button>`).join('')}</div>`;
  h+=`<div class="card stack"><div><b>Traer tu historial de Hevy</b><div class="mut small">En Hevy: Perfil › Ajustes › Exportar datos › Exportar entrenos. Te da un archivo .csv: elígelo aquí.</div></div><label class="btn sec" style="position:relative">Elegir archivo de Hevy<input type="file" id="hevy" accept=".csv,text/csv" style="position:absolute;inset:0;opacity:0;width:100%"></label><div id="hevyout"></div></div>`;
  return h;
}
function viewProg(){
  const pt=S.ptab||'res';
  let h=`<div class="stack"><h2 class="title">Progreso</h2><div class="seg" role="tablist">${[['res','Resumen'],['ex','Ejercicios'],['body','Cuerpo']].map(([k,l])=>`<button role="tab" aria-selected="${pt===k}" class="${pt===k?'on':''}" data-act="ptab" data-id="${k}">${l}</button>`).join('')}</div>`;
  if(pt==='res') h+=viewSummary();
  else if(pt==='body') h+=viewBody();
  else {
    const used=[...new Set(myDone().flatMap(w=>(w.items||[]).map(i=>i.x)))].filter(x=>S.exById[x]);
    if(!used.length) h+=`<div class="card empty">Cuando termines tu primer entreno, aquí verás cómo suben tus pesos.</div>`;
    else {
      if(!S.prog || !used.includes(S.prog)) S.prog=used[0];
      const e=S.exById[S.prog]; const b=best(S.prog); const met=S.pmet||'kg';
      h+=`<label class="small mut" for="progsel">Ejercicio</label><select id="progsel">${used.map(x=>`<option value="${x}" ${x===S.prog?'selected':''}>${esc(S.exById[x].es)}</option>`).join('')}</select>
      <div class="card stack"><div class="row"><img src="${img(S.prog)}" alt="" style="width:64px;height:64px;border-radius:14px;object-fit:cover"><div class="grow"><b>${esc(e.es)}</b><div class="mut small">Mejor marca: <b style="color:var(--gold)">${esc(b.kg)} kg × ${esc(b.r)}</b> · 1RM ${esc(best1rm(S.prog))} kg</div></div><button class="btn sec sm" data-act="ficha" data-id="${S.prog}">Ficha</button></div><div class="seg small">${[['kg','Peso máximo'],['1rm','1RM estimado'],['vol','Volumen']].map(([k,l])=>`<button class="${met===k?'on':''}" data-act="pmet" data-id="${k}">${l}</button>`).join('')}</div><svg class="chart" id="chart" role="img" aria-label="Evolución"></svg></div>`;
      const recs=[]; for(const x of used){ const bb=best(x); if(bb.kg) recs.push([x,bb]); }
      h+=`<h3 style="font-size:19px">Tus récords</h3><div class="card list" style="padding:4px 14px">${recs.sort((a,b)=>b[1].kg-a[1].kg).map(([x,bb])=>`<button class="li wbtn" data-act="ficha" data-id="${x}"><img src="${img(x)}" alt=""><div class="grow" style="text-align:left"><b>${esc(S.exById[x].es)}</b><div class="mut small">1RM ${esc(best1rm(x))} kg</div></div><b style="color:var(--gold)">${esc(bb.kg)} kg × ${esc(bb.r)}</b></button>`).join('')}</div>`;
    }
  }
  return h+'</div>';
}
function drawChart(){
  const svg=$('#chart'); if(!svg) return; const met=S.pmet||'kg';
  const pts=hist(S.prog).slice().reverse().map(x=>({v: met==='1rm'? Math.max(...x.sets.map(s=>e1rm(s.kg,s.r))) : met==='vol'? x.sets.reduce((a,s)=>a+(+s.kg||0)*(+s.r||0),0) : Math.max(...x.sets.map(s=>+s.kg||0))}));
  drawLine(svg, pts.slice(-40), met==='vol'?'kg ':'kg');
}
function openW(id){
  const w=S.workouts.find(z=>z.id===id); if(!w) return; S.edit=JSON.parse(JSON.stringify(w)); drawW();
}
function drawW(){
  const w=S.edit; if(!w) return; const mine=w.uid===S.me;
  openSheet(`<div class="stack"><div class="row"><div class="grow"><input type="text" id="wtitle" value="${esc(w.title||'')}" aria-label="Nombre del entreno" style="font:700 19px 'Space Grotesk',sans-serif" ${mine?'':'disabled'}><div class="mut small" style="margin-top:4px">${esc(new Date(w.start).toLocaleString('es-ES',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))} · ${Math.round((w.end-w.start)/60000)} min${w.imported?' · de Hevy':''}</div></div><button class="btn sec sm" data-act="closew" aria-label="Cerrar">${ic('x',18)}</button></div>
  ${(w.items||[]).map((it,i)=>{ const e=S.exById[it.x]; return `<div class="ex"><div class="exh"><img src="${img(it.x)}" alt=""><div class="grow"><b>${esc(e?.es||'Ejercicio')}</b></div>${mine?`<button class="btn sec sm" data-act="wdelex" data-i="${i}" aria-label="Quitar ejercicio">${ic('trash',16)}</button>`:''}</div>
    <div class="sets e"><span class="h">Serie</span><span class="h">kg</span><span class="h">Reps</span><span class="h"></span>${(it.sets||[]).map((s,j)=>`<button class="n ${s.w?'warm':''}" data-act="wwarm" data-i="${i}" data-j="${j}">${s.w?'C':j+1}</button><input type="number" inputmode="decimal" step="0.5" data-win="kg" data-i="${i}" data-j="${j}" value="${esc(s.kg)}" aria-label="Kilos" ${mine?'':'disabled'}><input type="number" inputmode="numeric" data-win="r" data-i="${i}" data-j="${j}" value="${esc(s.r)}" aria-label="Repeticiones" ${mine?'':'disabled'}>${mine?`<button class="ok" data-act="wdelset" data-i="${i}" data-j="${j}" aria-label="Borrar serie">${ic('x',18,'#C3C6CD')}</button>`:'<span></span>'}`).join('')}</div>
    ${mine?`<button class="btn sec sm" data-act="waddset" data-i="${i}" style="margin-top:8px">${ic('plus',16)} Serie</button>`:''}</div>`; }).join('')}
  ${mine?`<button class="btn sec" data-act="waddex">${ic('plus',18)} Añadir ejercicio</button><button class="btn" data-act="wsave">Guardar cambios</button><button class="btn sec" data-act="delw2">${ic('trash',16)} Borrar entreno</button>`:''}</div>`);
}

/* ---------- Hevy import ---------- */
function csv(text){ const rows=[]; let r=[], f='', q=false; for(let i=0;i<text.length;i++){ const c=text[i]; if(q){ if(c==='"'){ if(text[i+1]==='"'){f+='"';i++;} else q=false; } else f+=c; } else if(c==='"') q=true; else if(c===','){ r.push(f); f=''; } else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; r.push(f); rows.push(r); r=[]; f=''; } else f+=c; } if(f||r.length){ r.push(f); rows.push(r); } return rows.filter(x=>x.length>1); }
const MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11,ene:0,abr:3,ago:7,dic:11};
function hevyDate(s){ const m=String(s).match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/); if(m) return new Date(+m[3], MON[m[2].toLowerCase()]??0, +m[1], +m[4], +m[5]).getTime(); const t=Date.parse(s); return isNaN(t)?null:t; }
let hevy=null;
async function readHevy(file){
  const rows=csv(await file.text()); const hd=rows.shift().map(h=>h.trim().toLowerCase()); const ix=k=>hd.indexOf(k);
  const iT=ix('title'), iS=ix('start_time'), iE=ix('end_time'), iX=ix('exercise_title'), iK=ix('weight_kg'), iL=ix('weight_lbs'), iR=ix('reps'), iTy=ix('set_type');
  if(iS<0||iX<0){ $('#hevyout').innerHTML='<p class="small" style="color:var(--or2)">Este archivo no parece de Hevy.</p>'; return; }
  const ws={}; const names=new Set();
  for(const r of rows){ const st=hevyDate(r[iS]); if(!st) continue; const key=st+'|'+r[iT]; const w=ws[key]||(ws[key]={title:r[iT]||'Entreno', start:st, end:hevyDate(r[iE])||st+3600e3, ex:{}});
    const nm=r[iX]; names.add(nm); const kg= iK>=0&&r[iK]!==''? +r[iK] : (iL>=0&&r[iL]!==''? r1(+r[iL]*0.4536):0); const reps=+r[iR]||0; if(iTy>=0 && /warm/i.test(r[iTy])) continue;
    (w.ex[nm]||(w.ex[nm]=[])).push({kg:r1(kg), r:reps, ok:true}); }
  const map={}; const unk=[];
  for(const n of names){ const k='h:'+norm(n); if(S.maps[k]) map[n]=S.maps[k]; else { const m=matchHevy(n); if(m) map[n]=m; else unk.push(n); } }
  hevy={ws:Object.values(ws), map, unk};
  drawHevy();
}
function matchHevy(n){ const nn=norm(n); for(const e of S.ex) if(e.h.some(a=>norm(a)===nn) || norm(e.en)===nn) return e.id; const base=norm(n.replace(/\(.*\)/,'')); for(const e of S.ex) if(e.h.some(a=>norm(a.replace(/\(.*\)/,''))===base)) return e.id; return null; }
function drawHevy(){
  const o=$('#hevyout'); if(!o||!hevy) return;
  const opts=`<option value="">— No importar —</option>`+GROUPS.map(([g,l])=>`<optgroup label="${l}">${S.ex.filter(e=>e.g===g).map(e=>`<option value="${e.id}">${esc(e.es)}</option>`).join('')}</optgroup>`).join('');
  o.innerHTML=`<p class="small">He encontrado <b>${hevy.ws.length}</b> entrenos. ${hevy.unk.length?`Hay <b>${hevy.unk.length}</b> ejercicios que no reconozco: dime cuál es cada uno (o déjalo en «No importar»).`:'Reconozco todos los ejercicios.'}</p>
  ${hevy.unk.map((n,i)=>`<div class="stack" style="gap:4px;margin-bottom:10px"><label class="small" for="hv${i}"><b>${esc(n)}</b></label><select id="hv${i}" data-hv="${i}">${opts}</select></div>`).join('')}
  <button class="btn" data-act="hevygo" style="width:100%">Importar ${hevy.ws.length} entrenos</button>`;
}
async function hevyGo(btn){
  for(const sel of document.querySelectorAll('[data-hv]')){ const n=hevy.unk[+sel.dataset.hv]; if(sel.value) hevy.map[n]=sel.value; }
  btn.disabled=true; const maps={...S.maps}; for(const [n,x] of Object.entries(hevy.map)) maps['h:'+norm(n)]=x;
  try{ await db.doc('maps/'+S.me).set({m:maps}); }catch(e){}
  let k=0; for(const w of hevy.ws){ const items=Object.entries(w.ex).filter(([n])=>hevy.map[n]).map(([n,sets])=>({x:hevy.map[n], sets}));
    if(!items.length) continue; const id='h'+S.me.slice(0,6)+w.start.toString(36);
    try{ await db.doc('workouts/'+id).set({uid:S.me, title:w.title, start:w.start, end:w.end, group:null, partner:null, imported:true, items}); }catch(e){ if(e?.code==='quota_exceeded'){ toast('No caben más entrenos'); break; } }
    k++; btn.textContent=`Importando… ${k}/${hevy.ws.length}`; }
  hevy=null; toast(`Historial de Hevy importado: ${k} entrenos`); render();
}

/* ---------- events ---------- */
document.addEventListener('click', async ev=>{
  const t=ev.target.closest('[data-act],[data-tab],[data-group]'); if(!t) return;
  if(t.dataset.group){ S.group=t.dataset.group; if(pick) drawPicker(); else render(); return; }
  if(t.dataset.tab && !t.dataset.act){ S.tab=t.dataset.tab; closeSheet(); pick=null; render(); window.scrollTo(0,0); return; }
  const a=t.dataset.act, id=t.dataset.id, i=+t.dataset.i, j=+t.dataset.j;
  if(a==='bg'){ if(ev.target===t){ if(pick) closePicker(); else closeSheet(); } return; }
  if(a==='tab'){ S.tab=t.dataset.tab; render(); return; }
  if(a==='close'){ closeSheet(); return; }
  if(a==='closepick'){ closePicker(); return; }
  if(a==='ficha'){ openFicha(id); return; }
  if(a==='fav'){ ev.stopPropagation(); const f=new Set(S.favs); f.has(id)?f.delete(id):f.add(id); S.favs=[...f]; render(); if(pick) drawPicker(); else if($('#layer .sheet')) openFicha(id); try{ await db.doc('favs/'+S.me).set({ids:S.favs}); }catch(e){ toast('No se pudo guardar el favorito'); } return; }
  if(a==='listen'){ listen(); return; }
  if(a==='wizopen'){ openWiz(true); return; }
  if(a==='wizsug'){ const sg=S.wiz.sug||todaySuggest(); S.wiz.sel={}; S.askText=sg.text; genAsk(0); return; }
  if(a==='wizgo'){ S.wiz.dir=1; S.wiz.step='mood'; drawWiz(); return; }
  if(a==='wizskip'){ closeWiz(true); render(); return; }
  if(a==='wiznext'){ wizNext(); return; }
  if(a==='wizback'){ wizBack(); return; }
  if(a==='wmood'){ ck().mood=id; drawWiz(); setTimeout(()=>S.wiz?.step==='mood'&&wizNext(), 260); return; }
  if(a==='wmins'){ ck().mins=+id; drawWiz(); setTimeout(()=>S.wiz?.step==='time'&&wizNext(), 260); return; }
  if(a==='wwith'){ ck().with=id==='1'; drawWiz(); setTimeout(()=>S.wiz?.step==='with'&&wizNext(), 260); return; }
  if(a==='wgrp'){ const sel=S.wiz.sel; const v=sel[id]; if(v===undefined) sel[id]=0; else if(v>=4) delete sel[id]; else sel[id]=v+1; drawWiz(); return; }
  if(a==='wizmake'){ genAsk(0); return; }
  if(a==='ckmood'){ const c=ck(); c.mood = c.mood===id? null : id; drawAsk(); return; }
  if(a==='ckmins'){ const c=ck(); c.mins = c.mins===+id? null : +id; drawAsk(); return; }
  if(a==='ckwith'){ const c=ck(); const v=id==='1'; c.with = c.with===v? null : v; drawAsk(); return; }
  if(a==='askchip'){ const ta=$('#asktext'); const cur=((ta?.value)||'').trim(); setAskText(cur? cur+', '+id.toLowerCase() : id); return; }
  if(a==='genask'){ genAsk(0); return; }
  if(a==='genagain'){ const sd=(S.gen?.seed||0)+1; const w=buildWorkout(S.gen?.text||askFullText().full, sd); if(ck().with!==null) w.together=ck().with; w.by='pump'; S.gen=w; openGen(); return; }
  if(a==='askclaude'){ ev.preventDefault(); askClaude(); return; }
  if(a==='gentog'){ if(S.gen){ S.gen.together=!S.gen.together; openGen(); } return; }
  if(a==='genswap'){ genSwap(i); return; }
  if(a==='gendel'){ if(S.gen){ S.gen.items.splice(i,1); if(!S.gen.items.length){ closeSheet(); S.gen=null; } else openGen(); } return; }
  if(a==='genstart'){ genSave(true); return; }
  if(a==='prefdays'){ S.maps={...(S.maps||{}), 'pref:days':+id}; render(); try{ await db.doc('maps/'+S.me).set({m:S.maps}); }catch(e){ toast('No se pudo guardar'); } return; }
  if(a==='genroutine'){ const g=S.gen; if(!g) return; try{ await db.doc('routines/r'+uid()).set({uid:S.me, plan:false, order:100+S.routines.length, day:'', name:g.name, mins:g.mins||'', items:g.items.map(it=>{ const o={x:it.x, n:it.n, lo:it.lo, hi:it.hi}; if(it.ss) o.ss=it.ss; if(it.tec) o.tec=it.tec; return o; })}); toast('Guardada en Mis entrenos'); }catch(e){ toast('No se pudo guardar'); } return; }
  if(a==='gensave'){ genSave(false); return; }
  if(a==='together'){ S.together=!S.together; render(); return; }
  if(a==='askfinish'){ askFinish(); return; }
  if(a==='askdiscard'){ askDiscard(); return; }
  if(a==='curgo'){ closeSheet(); S.tab='live'; render(); window.scrollTo(0,0); return; }
  if(a==='openlive'){ S.tab='live'; render(); window.scrollTo(0,0); return; }
  if(a==='startfree'){ newWorkout('Entreno libre', []); return; }
  if(a==='startr'){ const r=S.routines.find(z=>z.id===id); if(r){ if(r.claude && r.together && S.partner) S.together=true; newWorkout(r.name, (r.items||[]).filter(it=>S.exById[it.x]).map(it=>r.claude?{...it, force:true}:it), r.id); } return; }
  if(a==='ok'){ markSet(i,j); return; }
  if(a==='addsetss'){ String(t.dataset.i).split(',').forEach(k=>{ const it=S.cur.items[+k]; const l=it.sets[it.sets.length-1]; it.sets.push({kg:l?.kg??'', r:'', ok:false}); }); saveCur(); render(); return; }
  if(a==='addset'){ const it=S.cur.items[i]; const l=it.sets[it.sets.length-1]; it.sets.push({kg:l?.kg??'', r:'', ok:false}); saveCur(); render(); return; }
  if(a==='delex'){ S.cur.items.splice(i,1); saveCur(); render(); return; }
  if(a==='up'){ const it=S.cur.items.splice(i,1)[0]; S.cur.items.splice(i-1,0,it); saveCur(); render(); return; }
  if(a==='swap'){ const g=S.exById[S.cur.items[i].x]?.g; openPicker({title:'Cambiar por…', group:g, onPick:x=>{ S.cur.items[i]=mkItem(x, S.cur.items[i].sets.length); saveCur(); render(); }}); return; }
  if(a==='addex'){ openPicker({title:'Añadir ejercicios', multi:true, onDone:xs=>{ xs.forEach(x=>S.cur.items.push(mkItem(x,3))); saveCur(); render(); }}); return; }
  if(a==='addcur'){ S.cur.items.push(mkItem(id,3)); saveCur(); closeSheet(); S.tab='live'; render(); toast('Añadido al entreno'); return; }
  if(a==='pick'){ if(pick.multi){ const s=new Set(pick.sel); s.has(id)?s.delete(id):s.add(id); pick.sel=[...s]; drawPicker(); } else { const f=pick.onPick; closePicker(); f(id); } return; }
  if(a==='pickdone'){ const f=pick.onDone, s=pick.sel; closePicker(); f(s); return; }
  if(a==='finish'){ closeSheet(); if(!S.cur) return; const before=career(myDone().filter(w=>w.id!==S.cur.id)); S.cur.end=Date.now(); const done=S.cur.items.filter(it=>it.sets.some(s=>s.ok)); S.cur.items=done.map(it=>({...it, sets:it.sets.filter(s=>s.ok)})); const n=done.reduce((a,it)=>a+it.sets.filter(z=>z.ok).length,0); const fin=JSON.parse(JSON.stringify(S.cur)); delete fin._local; saveCur(true); await new Promise(r=>setTimeout(r,50)); while(pending) await new Promise(r=>setTimeout(r,100)); S.cur=null; S.timer=null; S.tab='home'; render(); if(n){ const after=career([...myDone().filter(w=>w.id!==fin.id), fin]); celebrate(before, after, n, fin); } else toast('Entreno cerrado'); return; }
  if(a==='discard'){ closeSheet(); if(!S.cur) return; const id2=S.cur.id; if(S.cur.group && S.partner){ const pw=S.workouts.find(w=>w.group===S.cur.group&&w.uid!==S.me&&!w.end&&!curSets(w)[0]); if(pw) db.doc('workouts/'+pw.id).delete().catch(()=>{}); } S.cur=null; S.timer=null; S.tab='home'; render(); try{ await db.doc('workouts/'+id2).delete(); }catch(e){} return; }
  if(a==='t+'){ S.timer.end+=15000; S.timer.rang=false; S.rest=Math.min(300,(S.rest||90)+15); renderTimer(); return; }
  if(a==='t-'){ S.timer.end-=15000; S.rest=Math.max(30,(S.rest||90)-15); renderTimer(); return; }
  if(a==='tx'){ S.timer=null; clearInterval(tick); renderTimer(); return; }
  if(a==='copyprompt'){ const p=buildPrompt(); let ok=false; try{ await navigator.clipboard.writeText(p); ok=true; }catch(e){} $('#promptbox').innerHTML=`<p class="small" style="color:var(--bl)">${ok?'Copiado. Ahora pégalo en Claude.':'No he podido copiarlo solo: mantén pulsado el texto y cópialo.'}</p><pre class="prompt">${esc(p)}</pre>`; return; }
  if(a==='parse'){ S.planText=$('#plantext').value; const days=parsePlan(S.planText); if(!days.length){ toast('No encuentro ejercicios. Revisa que Claude usara el formato.'); return; } S.plan={days}; render(); return; }
  if(a==='plandel'){ S.plan.days[+t.dataset.d].items.splice(i,1); render(); return; }
  if(a==='planfix'){ const it=S.plan.days[+t.dataset.d].items[i]; openPicker({title:'¿Cuál es «'+it.raw+'»?', onPick:async x=>{ it.x=x; S.maps['p:'+norm(it.raw)]=x; render(); try{ await db.doc('maps/'+S.me).set({m:S.maps}); }catch(e){} }}); return; }
  if(a==='saveplan'){ t.disabled=true; for(const r of S.routines.filter(r=>r.plan)){ try{ await db.doc('routines/'+r.id).delete(); }catch(e){} } let o=0; for(const d of S.plan.days){ try{ await db.doc('routines/r'+uid()).set({uid:S.me, plan:true, order:o++, day:d.day, name:d.name, mins:d.mins, items:d.items.filter(it=>S.exById[it.x]).map(it=>({x:it.x, n:it.n, lo:it.lo, hi:it.hi, kg:it.kg}))}); }catch(e){ toast('No se pudo guardar la rutina'); } } S.plan=null; S.planText=''; S.tab='home'; render(); toast('Semana guardada'); return; }
  if(a==='newroutine'){ openPicker({title:'Elige los ejercicios', multi:true, onDone:async xs=>{ const name=(S.routines.length? 'Rutina '+(S.routines.length+1):'Mi rutina'); try{ await db.doc('routines/r'+uid()).set({uid:S.me, plan:false, order:100+S.routines.length, day:'', name, mins:'', items:xs.map(x=>({x, n:3}))}); toast('Rutina creada'); }catch(e){ toast('No se pudo guardar'); } }}); return; }
  if(a==='delr'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='¿Borrar?'; return; } try{ await db.doc('routines/'+id).delete(); }catch(e){} return; }
  if(a==='delw'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='¿Borrar?'; return; } try{ await db.doc('workouts/'+id).delete(); }catch(e){} return; }
  if(a==='hevygo'){ hevyGo(t); return; }
  if(a==='note'){ openNote(id); return; }
  if(a==='notesave'){ const v=($('#notetext')?.value||'').trim().slice(0,300); const m={...S.notes}; if(v) m[id]=v; else delete m[id]; S.notes=m; closeSheet(); render(); try{ await db.doc('notes/'+S.me).set({m}); toast('Nota guardada'); }catch(e){ toast('No se pudo guardar la nota'); } return; }
  if(a==='newcustom'){ closePickerSoft(); openCustom({es:S.q||''}); return; }
  if(a==='cfg'){ S.cf.g=id; S.cfDraw(); return; }
  if(a==='cfm'){ const m=new Set(S.cf.mp); m.has(id)?m.delete(id):m.add(id); S.cf.mp=[...m]; S.cfDraw(); return; }
  if(a==='cfe'){ S.cf.eq=id; S.cfDraw(); return; }
  if(a==='cfsave'){ const es=($('#cf_es')?.value||'').trim(); if(!es){ toast('Ponle un nombre'); return; } const d=($('#cf_d')?.value||'').trim(); const cid='c'+uid(); const doc={es:es.slice(0,80), en:'', g:S.cf.g, mp:S.cf.mp.length?S.cf.mp:(GMUS[S.cf.g]||[]), ms:[], eq:S.cf.eq, d:d.slice(0,400), h:[es], k0:'', by:S.me}; t.disabled=true; try{ await db.doc('customex/'+cid).set(doc); closeSheet(); toast('Ejercicio creado'); }catch(e){ t.disabled=false; toast('No se pudo crear'); } return; }
  if(a==='delcustom'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='Toca otra vez para borrarlo'; return; } try{ await db.doc('customex/'+id).delete(); closeSheet(); }catch(e){} return; }
  if(a==='warm'){ const s2=S.cur.items[i].sets[j]; s2.w=!s2.w; if(!s2.w) delete s2.w; saveCur(); render(); return; }
  if(a==='ss'){ const it=S.cur.items[i], nx=S.cur.items[i+1]; if(!nx) return; if(it.ss && nx.ss===it.ss){ delete nx.ss; if(!S.cur.items.some((z,k)=>k!==i&&z.ss===it.ss)) delete it.ss; } else { const g=it.ss||('s'+uid().slice(0,4)); it.ss=g; nx.ss=g; } saveCur(); render(); return; }
  if(a==='theme'){ setTheme(!LIGHT); render(); return; }
  if(a==='ptab'){ S.ptab=id; render(); return; }
  if(a==='pmet'){ S.pmet=id; render(); return; }
  if(a==='calm'){ S.calM=Math.min(0,(S.calM||0)+(+id)); render(); return; }
  if(a==='openw'){ openW(id); return; }
  if(a==='closew'){ S.edit=null; closeSheet(); return; }
  if(a==='wwarm'){ const s2=S.edit.items[i].sets[j]; s2.w=!s2.w; if(!s2.w) delete s2.w; drawW(); return; }
  if(a==='wdelset'){ S.edit.items[i].sets.splice(j,1); if(!S.edit.items[i].sets.length) S.edit.items.splice(i,1); drawW(); return; }
  if(a==='waddset'){ const ss=S.edit.items[i].sets; const l=ss[ss.length-1]; ss.push({kg:l?.kg??'', r:l?.r??'', ok:true}); drawW(); return; }
  if(a==='wdelex'){ S.edit.items.splice(i,1); drawW(); return; }
  if(a==='waddex'){ const keep=S.edit; openPicker({title:'Añadir al entreno', multi:true, onDone:xs=>{ S.edit=keep; xs.forEach(x=>S.edit.items.push({x, sets:[{kg:suggest(x).kg, r:'', ok:true}]})); drawW(); }}); return; }
  if(a==='wsave'){ const w=S.edit; w.title=($('#wtitle')?.value||w.title||'Entreno').slice(0,80); w.items=w.items.map(it=>({...it, sets:it.sets.filter(z=>z.kg!==''||z.r!=='').map(z=>({...z, ok:true}))})).filter(it=>it.sets.length); const id2=w.id; const c={...w}; delete c.id; t.disabled=true; try{ await db.doc('workouts/'+id2).set(c); S.edit=null; closeSheet(); toast('Entreno actualizado'); }catch(e){ t.disabled=false; toast('No se pudo guardar'); } return; }
  if(a==='delw2'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='Toca otra vez para borrar el entreno'; return; } const id2=S.edit.id; S.edit=null; closeSheet(); try{ await db.doc('workouts/'+id2).delete(); toast('Entreno borrado'); }catch(e){} return; }
  if(a==='bodyadd'){ openBody(); return; }
  if(a==='bodysave'){ const e={uid:S.me, t:Date.now()}; let any=false; for(const [k] of BODY){ const v=$('#b_'+k)?.value; if(v!==undefined && v!==''){ const n=+String(v).replace(',','.'); if(n>0){ e[k]=r1(n); any=true; } } } if(!any){ toast('Escribe al menos un dato'); return; } t.disabled=true; try{ await db.doc('body/b'+uid()).set(e); closeSheet(); toast('Medidas guardadas'); }catch(err){ t.disabled=false; toast(err?.code==='invalid_argument'?'Necesitas permiso de Editor para guardar':'No se pudo guardar'); } return; }
  if(a==='delbody'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='¿Borrar?'; return; } try{ if(id.startsWith('log:')){ const tt=+id.slice(4); const ref=db.doc('bodylog/'+S.me); const d=await ref.get(); if(d.exists) await ref.set({e:(d.data().e||[]).filter(e=>e.t!==tt)}); } else await db.doc('body/'+id).delete(); }catch(e){} return; }
});
document.addEventListener('input', ev=>{
  const t=ev.target;
  if(t.id==='asktext'){ S.askText=t.value; return; }
  if(t.id==='q'){ S.q=t.value; const g=document.querySelector(pick?'#layer #libgrid':'#libgrid'); if(g) g.innerHTML=tiles(exList(), pick?{sel:pick.sel}:null); return; }
  if(t.dataset.win && S.edit){ const z=S.edit.items[+t.dataset.i]?.sets[+t.dataset.j]; if(z) z[t.dataset.win]= t.value===''?'':+t.value; return; }
  if(t.dataset.in && S.cur){ const i=+t.dataset.i, j=+t.dataset.j, it=S.cur.items[i]; const s=it?.sets[j]; if(!s) return; const old=s[t.dataset.in]; const v=t.value===''?'':+t.value; s[t.dataset.in]=v;
    if(t.dataset.in==='kg') for(let k=j+1;k<it.sets.length;k++){ const z=it.sets[k]; if(!z.ok && (z.kg===old || z.kg==='')){ z.kg=v; const el=document.querySelector(`[data-in=kg][data-i="${i}"][data-j="${k}"]`); if(el && el!==t) el.value=v; } }
    saveCur(); }
});
document.addEventListener('change', ev=>{
  const t=ev.target;
  if(t.id==='progsel'){ S.prog=t.value; render(); }
  if(t.id==='both'){ S.both=t.checked; }
  if(t.id==='hevy' && t.files?.[0]) readHevy(t.files[0]).catch(()=>{ $('#hevyout').innerHTML='<p class="small" style="color:var(--or2)">No he podido leer el archivo.</p>'; });
});
document.addEventListener('keydown', ev=>{ if(ev.key==='Enter' && ev.target.matches?.('[role=button][data-act]')){ ev.target.click(); return; } if(ev.key==='Escape' && $('#layer .modal')){ if(pick) closePicker(); else closeSheet(); } });

boot();
}
