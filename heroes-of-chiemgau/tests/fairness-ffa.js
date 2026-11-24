// Jeder gegen jeden auf „Haberer & Habsburger“: Wie oft gewinnt welcher Startort, wer scheidet früh aus?
// Aufruf: node tests/fairness-ffa.js <Partien mit 4 Spielern> <Partien mit 6 Spielern> [Partien 1 gegen 1]
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const n4=+(process.argv[2]||12),n6=+(process.argv[3]||12),n2=+(process.argv[4]||0);
const jobs=[...Array(n2).fill(2),...Array(n4).fill(4),...Array(n6).fill(6)];
(async()=>{const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  while(next<jobs.length){const k=jobs[next++];
   const r=await pg.evaluate(async k=>{UI.sim=true;UI.autoplay=true;
    const pl=[];for(let i=0;i<k;i++)pl.push({ai:true,fac:i%2?'covenant':'kingdom',team:i+1,diff:'normal'});
    closeModal();A.startWith({map:'hh',diff:'normal',players:pl});
    const start=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i).name),outDay=G.players.map(()=>null);
    /* Runde läuft bis Tag 100; nicht aufs Zeitlimit warten, sobald sie fertig ist */UI.simMaxDay=100;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<100&&Date.now()-t1<150000){await new Promise(r=>setTimeout(r,20));G.players.forEach((p,i)=>{if(p.out&&outDay[i]==null)outDay[i]=G.day})}
    const alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out);
    // Sieger: einziger Überlebender, sonst der mit den meisten Städten
    const towns=i=>G.objs.filter(o=>o.type==='town'&&o.owner===i).length;const win=G.over?alive[0]:alive.sort((a,b)=>towns(b)-towns(a))[0];
    return {k,tag:G.day,over:G.over,start,outDay,win}},k);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,2));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 for(const k of [2,4,6]){const a=res.filter(x=>x.k===k);if(!a.length)continue;const by={};
  for(const g of a)g.start.forEach((s,i)=>{const e=by[s]||(by[s]={n:0,win:0,out30:0,surv:0});e.n++;if(g.win===i)e.win++;if(g.outDay[i]!=null&&g.outDay[i]<=30)e.out30++;e.surv+=g.outDay[i]??g.tag});
  console.log(`\n${k} Spieler, jeder gegen jeden: ${a.length} Partien, beendet ${a.filter(g=>g.over).length}, Ø ${Math.round(a.reduce((t,g)=>t+g.tag,0)/a.length)} Tage  (fair wäre Siegquote ${Math.round(100/k)} %)`);
  for(const [s,e] of Object.entries(by).sort((x,y)=>y[1].win/y[1].n-x[1].win/x[1].n))
   console.log(`  ${s.padEnd(20)} Siege ${String(Math.round(e.win/e.n*100)).padStart(3)} %   bis Tag 30 ausgeschieden ${String(Math.round(e.out30/e.n*100)).padStart(3)} %   überlebt Ø ${Math.round(e.surv/e.n)} Tage   (n=${e.n})`)}
 console.log('\nDauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
