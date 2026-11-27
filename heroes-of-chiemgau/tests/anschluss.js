// Anschluss von Kreaturen messen: Computer gegen Computer (Chiemgau, bis Tag 40), jede Begegnung Held–Kreaturen wird über monMood mitgeschrieben.
// Aufruf: node tests/anschluss.js [partien]   (24 Partien ≈ 1–2 min). Ausgabe: Anteil Anschluss/Flucht, nach Stärkeverhältnis und Woche.
const {chromium}=require('playwright');const N=+(process.argv[2]||24);const URL0=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href;
(async()=>{const b=await chromium.launch();const all=[];let next=0;
 async function worker(){const pg=await b.newPage();await pg.goto(URL0);await pg.waitForTimeout(400);
  while(next<N){next++;
   const r=await pg.evaluate(async()=>{UI.sim=true;closeModal&&closeModal();
    A.startWith({diff:'normal',map:'chiemgau',players:[{ai:true,fac:'kingdom',hero:'Stefan',name:'Stefan'},{ai:true,fac:FACS[Math.floor(Math.random()*FACS.length)],hero:'Arne',name:'Arne'}]});
    const rec=[];const orig=monMood;window.monMood=function(h,m){const o=orig(h,m);const ms=m.n*U[m.t].aiv,ra=armyStr(h.army,h)/Math.max(1,ms);
      const same=h.army.some(s=>s&&(s.t===m.t||U[s.t].up===m.t||UPG[s.t]===m.t));rec.push({d:G.day,k:o.kind||'-',r:+ra.toFixed(2),same,cost:o.cost,gold:o.kind==='join'?m.n*U[m.t].cost.gold:0});return o};
    UI.autoplay=true;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!G.over&&G.day<40&&Date.now()-t1<30000)await new Promise(r=>setTimeout(r,20));G.over=true;window.monMood=orig;return rec});
   all.push(...r)}
  await pg.close()}
 await Promise.all([0,1,2,3].map(worker));
 const n=all.length,c=k=>all.filter(x=>x.k===k).length;
 console.log('Begegnungen',n,'Anschluss',c('join'),(100*c('join')/n).toFixed(0)+'%','Flucht',c('flee'),(100*c('flee')/n).toFixed(0)+'%');
 for(const [lo,hi] of [[0,1.2],[1.2,2],[2,4],[4,5],[5,1e9]]){const a=all.filter(x=>x.r>=lo&&x.r<hi);console.log(`Stärke ${lo}-${hi}x: ${a.length} Begegnungen, Anschluss ${(100*a.filter(x=>x.k==='join').length/Math.max(1,a.length)).toFixed(0)}%, davon gleiche Einheit ${a.filter(x=>x.same).length}`)}
 const j=all.filter(x=>x.k==='join');console.log('Sold im Schnitt',Math.round(j.reduce((t,x)=>t+x.cost,0)/Math.max(1,j.length)),'statt Kaufpreis',Math.round(j.reduce((t,x)=>t+x.gold,0)/Math.max(1,j.length)),'kostenlos',j.filter(x=>!x.cost).length);
 for(const w of [0,1,2,3,4,5]){const a=all.filter(x=>Math.floor((x.d-1)/7)===w);console.log('Woche',w+1,a.length,'Begegnungen, Anschluss',(100*a.filter(x=>x.k==='join').length/Math.max(1,a.length)).toFixed(0)+'%')}
 await b.close()})();
