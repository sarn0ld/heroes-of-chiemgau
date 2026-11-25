// Wasserburg: Altstadt (Königreich) gegen Süden (Grabesbund) – wer gewinnt, wie stark ist jede Seite an Tag 15/30?
// Aufruf: node tests/fairness-wbg.js <Partien 1 gegen 1> [Partien 2 gegen 2] [Stufe] [Startgold-Ausgleich Süd zum Ausprobieren]
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const n2=+(process.argv[2]||12),n4=+(process.argv[3]||0),diff=process.argv[4]||'normal',bonus=process.argv[5]!=null?+process.argv[5]:null;
const jobs=[...Array(n2).fill(2),...Array(n4).fill(4)];
(async()=>{const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  while(next<jobs.length){const k=jobs[next++];
   const r=await pg.evaluate(async([k,diff,bonus])=>{UI.sim=true;UI.autoplay=true;if(bonus!=null)WBG_SUED.gold=bonus;
    const pl=[];for(let i=0;i<k;i++){const t=k===2?i+1:(i<2?1:2);pl.push({ai:true,fac:t===1?'kingdom':'covenant',team:t,diff})}
    closeModal();A.startWith({map:'wasserburg',diff,players:pl});
    const start=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i).name),str={};
    UI.simMaxDay=100;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<100&&Date.now()-t1<150000){await new Promise(r=>setTimeout(r,20));for(const d of [15,30])if(G.day>=d&&!str[d])str[d]=G.players.map((p,i)=>Math.round(playerStr(i)))}
    const team=i=>G.players[i].team,alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out);
    const towns=t=>G.objs.filter(o=>o.type==='town'&&o.owner>=0&&team(o.owner)===t).length;
    const win=G.over?team(alive[0]):(towns(1)===towns(2)?0:towns(1)>towns(2)?1:2);
    return {k,tag:G.day,over:G.over,start,win,str}},[k,diff,bonus]);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,2));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 for(const k of [2,4]){const a=res.filter(x=>x.k===k);if(!a.length)continue;
  const w=t=>a.filter(g=>g.win===t).length;
  console.log(`\n${k===2?'1 gegen 1':'2 gegen 2'} (${diff}): ${a.length} Partien, beendet ${a.filter(g=>g.over).length}, Ø ${Math.round(a.reduce((t,g)=>t+g.tag,0)/a.length)} Tage`);
  console.log(`  Altstadt (Königreich) ${w(1)}  :  ${w(2)} Süden (Grabesbund)   unentschieden ${w(0)}`);
  for(const d of [15,30]){const by={};for(const g of a)if(g.str[d])g.start.forEach((s,i)=>{(by[s]=by[s]||[]).push(g.str[d][i])});
   const avg=Object.values(by).flat().reduce((x,y)=>x+y,0)/Object.values(by).flat().length;
   console.log(`  Tag ${d}: `+Object.entries(by).map(([s,v])=>`${s} ${Math.round(v.reduce((x,y)=>x+y,0)/v.length/avg*100)} %`).join(' · '))}}
 console.log('\nDauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
