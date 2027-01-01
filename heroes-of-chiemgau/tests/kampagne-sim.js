// Kampagne simulieren: Spieler 0 spielt wie ein Mensch (tests/mensch-modell.js), der Computer nach den Missionsdaten.
// Aufruf: node tests/kampagne-sim.js <Partien> [Mission=0] [Variante]   (höchstens 100 Partien je Lauf)
// Varianten (nur für Messungen, ändern die Missionsdaten im Browser): normal = wie in CAMP, hart = Gegner „schwer“,
//   brutal = Gegner „brutal“, hartholz = schwer + keine Holzhaufen + 5 Startholz, hartfest = hartholz + Startstadt des Gegners befestigt
// SET="…": JavaScript, das vor jeder Partie läuft (Missionsdaten probeweise ändern, z. B. SET="CAMP.maibaum.ms[4].towns.Rosenheim.b.d4=1")
// Kapitel II und III (Mission 1 und 2) enden hier nie, weil niemand die Ziele ansteuert – dafür tests/kampagne-stefan.js.
// Misst je Partie den Ausgang der Mission (Sieg/Niederlage mit Grund, Tag) und (dazu Gold des Gegners und Stärke seines stärksten Helden je Tag): Tag, an dem Spieler 0 insgesamt 99 Holz eingenommen (Ziel von Kapitel I) hat (Ausgaben nicht abgezogen – ein Mensch spart fürs Ziel), ob/wann Spieler 0 seine Stadt oder seinen Helden verliert,
//   ob der Gegner ausscheidet, Stärke beider Seiten an Tag 7 und 14.
const {chromium}=require('playwright'),path=require('path'),url=require('url'),fs=require('fs');
const N=Math.min(100,+(process.argv[2]||20)),M=+(process.argv[3]||0),V=process.argv[4]||'normal';
// Heldenentwicklung aus früheren Kapiteln: DEV=<datei.json>; im Finale (Mission 4) ohne Angabe die Entwicklung aus einer echten Partie des Spielers (tests/kampagne-dev-finale.json)
const DEVF=process.env.DEV||(M===4?path.resolve(__dirname,'kampagne-dev-finale.json'):''),DEVJ=DEVF?JSON.parse(fs.readFileSync(DEVF,'utf8')):{};
(async()=>{const b=await chromium.launch(),t0=Date.now(),res=[];let next=0;const code=fs.readFileSync(path.resolve(__dirname,'mensch-modell.js'),'utf8');
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  await pg.evaluate(c=>{window.MENSCH_MON=6;window.MENSCH_REF=0.7;(0,eval)(c)},code);
  while(next<N){next++;const r=await pg.evaluate(async([M,V,SET,DEV])=>{UI.sim=true;UI.autoplay=true;const Ms=JSON.parse(JSON.stringify(CAMP.maibaum.ms[M]));const C=CAMP.maibaum.ms[M];if(SET)(0,eval)(SET);
    if(V!=='normal'&&V!=='wie')C.pl[1].diff=V==='brutal'?'brutal':'hard';if(V==='hartholz'||V==='hartfest'){C.clear=[...(C.clear||[]),{type:'res',kind:'wood'}];C.pl[0].res={wood:5}}if(V==='hartfest')C.towns={...(C.towns||{}),[C.pl[1].town]:{fort:1}};
    campBuild('maibaum',M,DEV);CAMP.maibaum.ms[M]=Ms;G.players[0].ai=true;
    const str=p=>Math.round(G.heroes.filter(h=>h.owner===p).reduce((t,h)=>t+armyStr(h.army,h),0)+G.objs.filter(o=>o.type==='town'&&o.owner===p).reduce((t,o)=>t+armyStr(o.gar),0));
    const home=G.objs.find(o=>o.type==='town'&&o.owner===0),out={gain:0,wood70:null,lostTown:null,heroDown:null,foeOut:null,s7:null,s14:null,gold:{},lead:{},mv:{},att:{}};
    out.gain=G.players[0].res.wood;/* Einnahmen zählen: Tageseinkommen und Aufsammeln (Bauen zieht ab, zählt hier nicht) */const snap=()=>{const d=G.day;out.gold[d]=G.players[1].res.gold;const h=G.heroes.filter(h=>h.owner===1).sort((a,b)=>armyStr(b.army,b)-armyStr(a.army,a))[0];out.lead[d]=h?Math.round(armyStr(h.army,h)):0};snap();/* Gold des Gegners und Stärke seines stärksten Helden zu jedem Tagesbeginn */const _nd=newDay,_ia=interact;newDay=function(){const w=G.players[0].res.wood;_nd();snap();out.gain+=Math.max(0,G.players[0].res.wood-w)};interact=async function(h,o){const w=G.players[0].res.wood,r=await _ia(h,o);if(h.owner===0)out.gain+=Math.max(0,G.players[0].res.wood-w);return r};const _mh=moveHero,_bt=battle,hn=h=>baseName(h.name);/* je Held bis Tag 14: Felder gelaufen (verbrauchte Bewegungspunkte / 100) und Angriffe (auf Helden, Städte, Monster) */
    moveHero=async function(h,st){const m0=h.mp,r=await _mh(h,st);if(G.day<=14&&h.name)out.mv[hn(h)]=(out.mv[hn(h)]||0)+Math.max(0,m0-h.mp)/100;return r};
    battle=async function(a,d){if(G.day<=14&&a.kind==='hero'&&a.hero){const o=out.att[hn(a.hero)]||(out.att[hn(a.hero)]={hero:0,town:0,mon:0});o[d.kind]=(o[d.kind]||0)+1}return _bt(a,d)};
    /* Kampagnen-Ereignisse (Missionsbeginn, Tagesereignisse wie Heinz' Bekanntmachung mit „wake“, Zeitlimit) laufen im Spiel nur in campTurn, und das nur am Zug eines Menschen (myTurn) –
       hier ist Spieler 0 ein Computer: vor seinem Zug campTurn mit myTurn=true ausführen. Ohne das blieben Parteien mit „hold“ (Heinz in Kapitel I, Stefan in Kapitel II) für immer daheim (bis 12/2026 so gemessen). */
    out.end=null;const _ce=campEnd;campEnd=async function(win,said,why){if(!out.end){const lebt=!G.players[0].out;/* Spieler 0 gilt hier als Computer: löscht der Gegner ihn aus, meldet campCheckEnd trotzdem „Gegner ausgeschaltet“ – bis 1/2027 als Sieg gezählt (Finale „99 von 100“ waren Niederlagen) */out.end={win:!!win&&lebt,why:win&&!lebt?'Spieler ausgelöscht':why||(win?'sieg':'niederlage'),day:G.day}}return _ce.apply(this,arguments)};/* Ausgang der Mission */
    const _at=aiTurn;aiTurn=async function(p){if(p===0&&G.camp&&!G.over){const _my=myTurn;myTurn=()=>true;try{await campTurn()}finally{myTurn=_my}if(G.over)return}return _at.apply(this,arguments)};
    UI.simMaxDay=30;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&G.day<30&&Date.now()-t1<60000){await new Promise(r=>setTimeout(r,15));const d=G.day;
     if(out.wood70==null&&out.gain>=99)out.wood70=d;if(out.lostTown==null&&home&&home.owner!==0)out.lostTown=d;
     if(out.heroDown==null&&!G.heroes.some(h=>h.owner===0&&h.name==='Juli'))out.heroDown=d;if(out.foeOut==null&&G.players[1].out)out.foeOut=d;
     if(d>=7&&!out.s7)out.s7=[str(0),str(1)];if(d>=14&&!out.s14)out.s14=[str(0),str(1)]}
    newDay=_nd;interact=_ia;moveHero=_mh;battle=_bt;aiTurn=_at;campEnd=_ce;return out},[M,V,process.env.SET||'',DEVJ]);
   await pg.evaluate(()=>{UI.autoplay=false;if(G)G.over=true});await pg.waitForTimeout(100);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,2));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 const q=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?`Median Tag ${s[Math.floor(s.length/2)]} (${s.length}/${a.length})`:`nie (0/${a.length})`};
 console.log(`Mission ${M}, Variante ${V}, ${res.length} Partien`);
 console.log('99 Holz erreicht:',q(res.map(r=>r.wood70)));console.log('Stadt verloren:',q(res.map(r=>r.lostTown)));console.log('Juli geschlagen:',q(res.map(r=>r.heroDown)));console.log('Gegner ausgeschieden:',q(res.map(r=>r.foeOut)));
 const avg=k=>{const a=res.map(r=>r[k]).filter(Boolean);return a.length?`${Math.round(a.reduce((t,x)=>t+x[0],0)/a.length)} gegen ${Math.round(a.reduce((t,x)=>t+x[1],0)/a.length)}`:'-'};
 const DAYS=[1,2,3,5,7,10,14,20];const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:'-'};
 console.log('Gold des Gegners (Median je Tag):',DAYS.map(d=>`T${d}: ${med(res.map(r=>r.gold[d]))}`).join('  '));
 console.log('Stärkster Gegner-Held (Median je Tag):',DAYS.map(d=>`T${d}: ${med(res.map(r=>r.lead[d]))}`).join('  '));
 const names=[...new Set(res.flatMap(r=>Object.keys(r.mv).concat(Object.keys(r.att))))];if(names.length){console.log('Je Held bis Tag 14 (Schnitt je Partie): Felder gelaufen | Angriffe auf Helden / Städte / Monster');
  for(const n of names){const f=k=>(res.reduce((t,r)=>t+((r.att[n]||{})[k]||0),0)/res.length).toFixed(1);console.log(`  ${n.padEnd(20)} ${(res.reduce((t,r)=>t+(r.mv[n]||0),0)/res.length).toFixed(0).padStart(4)} Felder | ${f('hero')} / ${f('town')} / ${f('mon')}`)}}
 {const w=res.filter(r=>r.end&&r.end.win),l=res.filter(r=>r.end&&!r.end.win),o=res.filter(r=>!r.end),by={};for(const r of res){const k=r.end?(r.end.win?'Sieg: ':'Niederlage: ')+r.end.why:'offen bis Tag 30';by[k]=(by[k]||0)+1}
  console.log(`Ausgang: Sieg ${w.length}/${res.length} (${Math.round(w.length/res.length*100)} %), Niederlage ${l.length}, offen ${o.length}`,'· Sieg Median',q(w.map(r=>r.end.day)));console.log('  ',Object.entries(by).map(([k,n])=>k+' '+n).join(' · '))}
 console.log('Stärke Tag 7 (Spieler gegen Gegner):',avg('s7'),' Tag 14:',avg('s14'));console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
