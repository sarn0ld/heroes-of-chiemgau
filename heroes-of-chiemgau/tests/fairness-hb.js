// Fraktionen (je Partie) und Starthelden (alle 4 Partien) wandern durch die Täler – Partienzahl am besten ein Vielfaches von 16, mit „dreh“ von 64. BOSS=4 node … setzt die Zahl der Bosse je Pass. MENSCH=6,0.7,3 node …: alle vier spielen nach dem Menschen-Modell (dritte Zahl: nötige Übermacht gegen den Pass-Boss, sonst wie gegen Monster) (tests/mensch-modell.js, „vier Menschen gegeneinander“).
// „Hinterm Berg“: vier Computer, jeder gegen jeden. Wie oft gewinnt welches Tal, wann fällt welcher Pass-Boss, wie stark ist jeder an Tag 14/21/28?
// Aufruf: node tests/fairness-hb.js <Partien> [Stufe] [Höchsttag] [dreh]   – mit „dreh“ wandern auch die Täler durch die Sitzplätze (trennt Tal von Zugreihenfolge); die Fraktionen wandern je Partie ein Tal weiter (sonst misst man die Fraktion statt des Tals)
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const n=+(process.argv[2]||8),diff=process.argv[3]||'normal',maxDay=+(process.argv[4]||100),dreh=process.argv[5]==='dreh',bossN=+(process.env.BOSS||0);
(async()=>{const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  if(process.env.MENSCH){const [m,r,bo]=process.env.MENSCH.split(',');await pg.evaluate(([m,r,c,bo])=>{window.MENSCH_MON=+m;window.MENSCH_REF=+r;window.MENSCH_BOSS=+bo||0;window.MENSCH_ALLE=1;(0,eval)(c)},[m,r,require('fs').readFileSync(path.resolve(__dirname,'mensch-modell.js'),'utf8'),bo])}
  while(next<n){const k=next++;
   const r=await pg.evaluate(async([k,diff,maxDay,dreh,bossN])=>{UI.sim=true;UI.autoplay=true;if(bossN)HB_BOSS=bossN;const MM=!!window.MENSCH_ALLE,HELD=MM?['Juli','Arne','Stefan','David']:['Heinz vom Stein','Herzog Tassilo','Der Abt von Seeon','Wildschütz Jennerwein'];/* Menschen-Modell: als Menschen anlegen (Startmittel und Einkommen eines Menschen), gespielt wird mit der KI-Logik der Stufe */const rot=dreh?(k>>4)%4:0;/* Täler wandern alle 16 Partien weiter: sonst hätte jedes Tal immer denselben Helden (so gemessen: „Nord 46 %“ war der Abt von Seeon) */window.__reg0=window.__reg0||HB.reg.slice();HB.reg.splice(0,4,...__reg0.slice(rot),...__reg0.slice(0,rot));const F=['kingdom','covenant','stronghold','kingdom'];
    const pl=[];for(let i=0;i<4;i++)pl.push({ai:!MM,fac:F[(i+k)%4],hero:HELD[(i+(k>>2))%4],name:HELD[(i+(k>>2))%4],team:i+1,diff});
    closeModal();window.HB_FEST=1;/* Täler der Reihe nach (das Spiel lost sie aus), damit „dreh“ gezielt Tal und Sitzplatz trennt */A.startWith({map:'hinterm',diff,players:pl});if(MM)G.players.forEach(P=>{P.ai=true});
    const fac=G.players.map(p=>p.f),held=G.players.map((p,i)=>G.heroes.find(h=>h.owner===i).name),boss=G.objs.filter(o=>o.type==='mon'&&o.boss).map(o=>o.id),bossDay=boss.map(()=>null),outDay=G.players.map(()=>null),str={},fortDay=[null];let seen=0;
    /* wer die Festung zuerst nimmt, genau nach jedem Zug festhalten (beim Abfragen alle 10 ms sähe man oft schon den Nächsten) */const _ai=aiTurn;aiTurn=async function(p){await _ai(p);if(fortDay[0]==null){const f=G.objs.find(o=>o.type==='town'&&o.name==='Reit im Winkl');if(f&&f.owner>=0){fortDay[0]=G.day;fortDay[1]=f.owner}}};
    UI.simMaxDay=maxDay;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<maxDay&&Date.now()-t1<240000){await new Promise(r=>setTimeout(r,10));
     boss.forEach((id,i)=>{if(bossDay[i]==null&&!G.objs.some(o=>o.id===id))bossDay[i]=G.day});G.players.forEach((p,i)=>{if(p.out&&outDay[i]==null)outDay[i]=G.day});
     if(G.day!==seen){seen=G.day;if([14,21,28].includes(seen))str[seen]=G.players.map((p,i)=>Math.round(playerStr(i)))}}
    aiTurn=_ai;const alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out),towns=i=>G.objs.filter(o=>o.type==='town'&&o.owner===i).length;
    return {rot,held,tag:G.day,over:G.over,fac,bossDay,outDay,str,fort:fortDay[0],fortWer:fortDay[1],win:G.over?alive[0]:alive.sort((a,b)=>towns(b)-towns(a))[0]}},[k,diff,maxDay,dreh,bossN]);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,3));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 const TAL=['West (Aschau)','Ost (Ruhpolding)','Nord (Marquartstein)','Süd (Walchsee)'],avg=a=>a.length?Math.round(a.reduce((s,v)=>s+v,0)/a.length):'–',pct=(a,b)=>b?Math.round(a/b*100):0;
 console.log(`Hinterm Berg, 4 Computer (${diff}), jeder gegen jeden: ${res.length} Partien, beendet ${res.filter(g=>g.over).length}, Ø ${avg(res.map(g=>g.tag))} Tage  (fair wäre Siegquote 25 %)`);
 const sitz=(g,t)=>(t-g.rot+4)%4;/* welcher Sitzplatz spielt Tal t */
 TAL.forEach((t,ti)=>{const bd=res.map(g=>g.bossDay[sitz(g,ti)]).filter(v=>v!=null),s=d=>avg(res.filter(g=>g.str[d]).map(g=>g.str[d][sitz(g,ti)]/(g.str[d].reduce((a,v)=>a+v,0)/4)*100));
  console.log(`  ${t.padEnd(20)} Siege ${String(pct(res.filter(g=>g.win===sitz(g,ti)).length,res.length)).padStart(3)} %   Boss fällt Ø Tag ${String(avg(bd)).padStart(3)} (in ${pct(bd.length,res.length)} %)   Stärke Tag 14/21/28: ${s(14)}/${s(21)}/${s(28)} %   ausgeschieden ${pct(res.filter(g=>g.outDay[sitz(g,ti)]!=null).length,res.length)} %`)});
 console.log('  Sitzplätze (Zugreihenfolge): Siege '+[0,1,2,3].map(i=>`${i+1}. ${pct(res.filter(g=>g.win===i).length,res.length)} %`).join(', ')+'   Festung zuerst '+[0,1,2,3].map(i=>`${i+1}. ${pct(res.filter(g=>g.fortWer===i).length,res.length)} %`).join(', ')+'   davon später Sieger '+pct(res.filter(g=>g.fortWer!=null&&g.fortWer===g.win).length,res.filter(g=>g.fortWer!=null).length)+' %   Boss fällt Ø Tag '+[0,1,2,3].map(i=>avg(res.map(g=>g.bossDay[i]).filter(v=>v!=null))).join('/'));
 const byF={};for(const g of res)g.fac.forEach((f,i)=>{const e=byF[f]||(byF[f]={n:0,w:0});e.n++;if(g.win===i)e.w++});
 console.log('  Fraktionen: '+Object.entries(byF).map(([f,e])=>`${f} ${pct(e.w,e.n)} % (n=${e.n})`).join(', ')+`   Festung erobert Ø Tag ${avg(res.map(g=>g.fort).filter(v=>v!=null))} (in ${pct(res.filter(g=>g.fort!=null).length,res.length)} %)`);
 /* je Fraktion: Aufbau und Durchbruch (wo liegt eine Fraktion zurück?) */
 for(const f of Object.keys(byF)){const pl=[];for(const g of res)g.fac.forEach((x,i)=>{if(x===f)pl.push([g,i])});const s=d=>avg(pl.filter(([g])=>g.str[d]).map(([g,i])=>g.str[d][i]/(g.str[d].reduce((a,v)=>a+v,0)/4)*100)),bd=pl.map(([g,i])=>g.bossDay[i]).filter(v=>v!=null);
  console.log(`    ${f.padEnd(11)} Stärke Tag 14/21/28: ${s(14)}/${s(21)}/${s(28)} %   Boss fällt Ø Tag ${avg(bd)}   Festung zuerst ${pct(pl.filter(([g,i])=>g.fortWer===i).length,pl.length)} %   ausgeschieden ${pct(pl.filter(([g,i])=>g.outDay[i]!=null).length,pl.length)} %`)}
 const byH={};for(const g of res)g.held.forEach((h,i)=>{const e=byH[h]||(byH[h]={n:0,w:0});e.n++;if(g.win===i)e.w++});
 console.log('  Helden: '+Object.entries(byH).map(([h,e])=>`${h} ${pct(e.w,e.n)} % (n=${e.n})`).join(', ')+(bossN?`   BOSS=${bossN}`:''));
 console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
