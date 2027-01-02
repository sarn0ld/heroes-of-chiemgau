// Fairness der Karte „Haberer & Habsburger“ – Computer gegen Computer, alle gleich stark.
// Aufruf: node tests/fairness-hh.js <Partien 1:1> <Partien 3:3> [Startgold Süd]
// Misst: 1) Bayern (Norden) gegen Österreich (Süden), Ziel etwa 50:50
//        2) innerhalb der Teams: Stärke je Startort und je Held an Tag 15 und 30 (100 % = Teamdurchschnitt)
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const n11=+(process.argv[2]||20),n33=+(process.argv[3]||12),gold=process.argv[4];
const jobs=[...Array(n11).fill(1),...Array(n33).fill(3)];
(async()=>{const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  while(next<jobs.length){const k=jobs[next++];
   const r=await pg.evaluate(async([k,gold])=>{UI.sim=true;UI.autoplay=true;if(gold)HH_SUED.gold=HH_SUED.gold33=+gold;
    const mix=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
    const nb=mix(DEF_NAMES.ally.map(parseName).map(e=>e.n)),ne=mix(DEF_NAMES.austria.map(parseName).map(e=>e.n));
    const pl=[];for(let i=0;i<k;i++)pl.push({ai:true,fac:'kingdom',team:1,diff:'normal',hero:nb[i]});for(let i=0;i<k;i++)pl.push({ai:true,fac:'covenant',team:2,diff:'normal',hero:ne[i]});
    closeModal();A.startWith({map:'hh',diff:'normal',players:pl});
    const start=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i).name),hero=G.players.map((p,i)=>startHeroName(i));
    const snap=()=>G.players.map((p,i)=>({str:Math.round(G.heroes.filter(h=>h.owner===i).reduce((t,h)=>t+armyStr(h.army,h),0)+G.objs.filter(o=>o.type==='town'&&o.owner===i).reduce((t,o)=>t+armyStr(o.gar),0)),
     towns:G.objs.filter(o=>o.type==='town'&&o.owner===i).length,out:!!p.out}));
    const snaps={};UI.simMaxDay=90;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<90&&Date.now()-t1<120000){await new Promise(r=>setTimeout(r,20));for(const d of [15,30])if(G.day>=d&&!snaps[d])snaps[d]=snap()}
    const alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out),teams=[...new Set(alive.map(teamOf))];
    return {k,tag:G.day,sieger:G.over?(teams[0]===1?'Bayern':'Österreich'):'offen',start,hero,snaps}},[k,gold]);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,2));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 for(const k of [1,3]){const a=res.filter(x=>x.k===k);if(!a.length)continue;const c=s=>a.filter(x=>x.sieger===s).length;
  console.log(`${k} gegen ${k}: Bayern ${c('Bayern')}, Österreich ${c('Österreich')}, offen ${c('offen')}  (Ø ${Math.round(a.reduce((t,x)=>t+x.tag,0)/a.length)} Tage)`)}
 // Stärke innerhalb des Teams (nur 3:3), relativ zum Teamdurchschnitt
 const g3=res.filter(x=>x.k===3);
 for(const d of [15,30]){const byS={},byH={};
  for(const g of g3){const s=g.snaps[d];if(!s)continue;for(const team of [[0,1,2],[3,4,5]]){const avg=team.reduce((t,i)=>t+s[i].str,0)/3||1;
   for(const i of team){const rel=s[i].str/avg*100;for(const [m,key] of [[byS,g.start[i]],[byH,g.hero[i]]]){const e=m[key]||(m[key]={n:0,rel:0,towns:0,out:0});e.n++;e.rel+=rel;e.towns+=s[i].towns;e.out+=s[i].out?1:0}}}}
  const show=(title,m)=>{console.log(`\n${title} – Tag ${d}  (Stärke 100 % = Teamdurchschnitt)`);
   for(const [k,e] of Object.entries(m).sort((a,b)=>b[1].rel/b[1].n-a[1].rel/a[1].n))console.log(`  ${k.padEnd(26)} ${String(Math.round(e.rel/e.n)).padStart(4)} %   Städte Ø ${(e.towns/e.n).toFixed(1)}   ausgeschieden ${Math.round(e.out/e.n*100)} %   (n=${e.n})`)};
  show('Je Startort',byS);show('Je Held',byH)}
 console.log('\nDauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
