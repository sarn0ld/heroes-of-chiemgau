// Mit Computer-Partnern: gewinnt das Team des Spielers auf „brutal“ seltener als auf „schwer“? Ergänzt tests/schwierigkeit.js (JE=2/3) um die übrigen Karten und Aufstellungen.
// Aufruf: node tests/partner.js <Aufstellung> <schwer> <brutal> [normal]   (Partien je Stufe, zusammen höchstens 100)
// Aufstellungen (Team je Platz, wie sie im Mitspieler-Dialog stehen oder von Spielern gewählt wurden): siehe AUF. Spieler 0 spielt mit Computerlogik, aber den Startmitteln eines Menschen,
// die Partner immer das Königreich (so wird es gespielt), die Gegner zufällig Grabesbund oder Horde, auf „Haberer & Habsburger“ immer den Grabesbund (wie im Spiel).
// SET="<JavaScript>" läuft vor den Partien (Stellschrauben), TABS=2 Seiten zugleich (Standard 4).
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const AUF={
 cg22:{map:'chiemgau',t:[1,2,2,1],max:70},cg22b:{map:'chiemgau',t:[1,1,2,2],max:70},
 hh22:{map:'hh',t:[1,1,2,2],max:70},hh42:{map:'hh',t:[1,1,1,1,2,2],max:70},
 hb22:{map:'hinterm',t:[1,1,2,2],max:100},
 tb4:{map:'teamberg',t:[1,2,3,4,1,2,3,4],max:100},
 zm22:{rnd:'m',t:[1,2,1,2],max:70},zl33:{rnd:'l',t:[1,1,1,2,2,2],max:70},zg55:{rnd:'g',t:[1,2,1,2,1,2,1,2,1,2],max:70}};
const A0=AUF[process.argv[2]];if(!A0){console.log('Aufstellung:',Object.keys(AUF).join(' | '));process.exit(1)}
const jobs=[];for(const [d,n] of [['hard',+(process.argv[3]||0)],['brutal',+(process.argv[4]||0)],['normal',+(process.argv[5]||0)]])for(let k=0;k<n;k++)jobs.push(d);
if(jobs.length>100){console.log('höchstens 100 Partien je Lauf');process.exit(1)}
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),t0=Date.now(),res=[],fehler=[];let next=0;
 await Promise.all(Array.from({length:+process.env.TABS||4},async()=>{const pg=await b.newPage();pg.on('pageerror',e=>/ImageBitmap/.test(e.message)||fehler.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);if(process.env.SET)await pg.evaluate(c=>(0,eval)(c),process.env.SET);
  while(next<jobs.length){const d=jobs[next++];
   const r=await pg.evaluate(async([d,A0])=>{UI.sim=true;const wahl=a=>a[Math.floor(Math.random()*a.length)],hn=wahl(['Juli','Arne','Stefan','David','Julebär']);
    const pl=A0.t.map((t,i)=>i?{ai:true,team:t,diff:d,fac:t===1?'kingdom':A0.map==='hh'?'covenant':wahl(['covenant','stronghold'])}:{ai:false,fac:'kingdom',hero:hn,name:hn,team:1});
    const o={diff:d,players:pl};if(A0.rnd)o.w=o.h=RSZ[A0.rnd][0];else o.map=A0.map;A.startWith(o);
    const T=p=>G.players[p].team,von=t=>x=>x.owner>=0&&T(x.owner)===t,str=t=>Math.round(G.heroes.filter(von(t)).reduce((s,h)=>s+armyStr(h.army,h),0)+G.objs.filter(x=>x.type==='town'&&von(t)(x)).reduce((s,x)=>s+armyStr(x.gar),0));
    const teams=[...new Set(A0.t)],heer=p=>Math.round(G.heroes.filter(h=>h.owner===p).reduce((s,h)=>s+armyStr(h.army,h),0)),start=G.players.map((_,i)=>heer(i));
    G.players[0].ai=true;UI.autoplay=true;UI.simMaxDay=A0.max;let fin=false;const t1=Date.now(),snap={};endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<A0.max&&Date.now()-t1<200000){await new Promise(r=>setTimeout(r,20));for(const x of [8,15])if(G.day>=x&&!snap[x])snap[x]=teams.map(str)}
    const lebt=t=>G.objs.some(x=>x.type==='town'&&von(t)(x))||G.heroes.some(von(t)),s=teams.map(str);
    const weg=G.players.map((_,i)=>!G.objs.some(x=>x.type==='town'&&x.owner===i)&&!G.heroes.some(h=>h.owner===i)?1:0);
    return {d,tag:G.day,sieg:G.over?(lebt(1)?'du':'Gegner'):'offen',vorn:s[0]>=Math.max(...s.slice(1)),start,snap,weg0:weg[0],f:G.players.map(p=>p.f[0]).join(''),sek:Math.round((Date.now()-t1)/1000)}},[d,A0]);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(300);res.push(r);console.log(JSON.stringify(r))}
  await pg.close()}));
 const fair=Math.round(100/new Set(A0.t).size);
 for(const [d,n] of [['normal','normal'],['hard','schwer'],['brutal','brutal']]){const a=res.filter(x=>x.d===d);if(!a.length)continue;const m=f=>Math.round(a.reduce((t,x)=>t+f(x),0)/a.length),w=a.filter(x=>x.sieg==='du').length,o=a.filter(x=>x.sieg==='offen');
  console.log('ERGEBNIS',process.argv[2],n,'dein Team gewinnt',w+'/'+a.length,`(${Math.round(100*w/a.length)} %, gleich starke Teams wären ${fair} %)`,'offen',o.length,'davon vorn',o.filter(x=>x.vorn).length,'Ø Tag',m(x=>x.tag),'Startheer je Platz',a[0].start.map((_,i)=>m(x=>x.start[i])).join('/'),'Ø',m(x=>x.sek),'s')}
 console.log('FERTIG',res.length,'Partien, Seitenfehler:',fehler.length?fehler.slice(0,3):'keine','Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
