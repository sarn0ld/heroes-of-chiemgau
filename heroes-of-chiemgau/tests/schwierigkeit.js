// Schwierigkeit messen: ganze Partien Computer gegen Computer (Spieler 0 spielt mit KI-Logik), 4 Tabs parallel, ohne Zeichnen.
// Aufruf: node tests/schwierigkeit.js <leicht> <normal> <schwer> [karte] [brutal]   (Anzahl Partien je Stufe, z. B. 200 300 200; karte: chiemgau (Standard) oder hh)
// MENSCH=6,0.7: Spieler 0 spielt wie ein Mensch (tests/mensch-modell.js, geeicht an echten Partien) – realistischer als KI gegen KI, Details MESSUNGEN.md.
// Zielwerte Siegquote: leicht ~7/8, normal ~5/8, schwer ~1/8. Unter 100 Partien je Stufe streut das Ergebnis stark.
const {chromium}=require('playwright');const MAP=process.argv[5]||'chiemgau';
const jobs=[];for(const [d,n] of [['easy',+(process.argv[2]??8)],['normal',+(process.argv[3]??8)],['hard',+(process.argv[4]??4)],['brutal',+(process.argv[6]??0)]])for(let k=0;k<n;k++)jobs.push(d);
(async()=>{const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const e=[];pg.on('pageerror',x=>e.push(x.message));
  if(process.env.SET)await pg.addInitScript(c=>{window.__set=c},process.env.SET);/* SET: JavaScript, das vor jeder Partie läuft (z. B. SET="AI_SAFE_D.push('normal')") */
  if(process.env.MENSCH){const [m,r]=process.env.MENSCH.split(',');await pg.addInitScript(([m,r,code])=>{window.MENSCH_MON=+m;window.MENSCH_REF=+r;window.__mcode=code},[m,r,require('fs').readFileSync(require('path').resolve(__dirname,'mensch-modell.js'),'utf8')])}
  if(process.env.BRUTAL_GOLD)await pg.addInitScript(g=>{window.__bg=+g},process.env.BRUTAL_GOLD);await pg.goto(''+require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href+'');await pg.waitForTimeout(300);
  while(next<jobs.length){const d=jobs[next++];
   const r=await pg.evaluate(async([d,MAP,FAC])=>{UI.sim=true;if(window.__mcode&&!window.__mDone){(0,eval)(window.__mcode);window.__mDone=1}if(window.__set&&!window.__setDone){(0,eval)(window.__set);window.__setDone=1}if(window.__bg)BRUTAL_GOLD=window.__bg;const FS=typeof FACS!=='undefined'?FACS:['kingdom','covenant'],f=FAC||FS[Math.floor(Math.random()*FS.length)],fo=FS.filter(x=>x!==f)[Math.floor(Math.random()*(FS.length-1))],hs=['Juli','Arne','Stefan','David','Julebär'];const hn=hs[Math.floor(Math.random()*5)];A.startWith({map:MAP,diff:d,players:[{ai:false,fac:f,hero:hn,name:hn},{ai:true,fac:fo}]});G.players[0].ai=true;UI.autoplay=true;
    const str=p=>Math.round(G.heroes.filter(h=>h.owner===p).reduce((t,h)=>t+armyStr(h.army,h),0)+G.objs.filter(o=>o.type==='town'&&o.owner===p).reduce((t,o)=>t+armyStr(o.gar),0));
    const snap={};UI.simMaxDay=70;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<70&&Date.now()-t1<(MAP==='hh'?90000:30000)){await new Promise(r=>setTimeout(r,20));const w=Math.floor((G.day-1)/7);if(!snap[w])snap[w]=[str(0),str(1),G.objs.filter(o=>o.type==='town'&&o.owner===1).length]}
    const alive=p=>G.objs.some(o=>o.type==='town'&&o.owner===p)||G.heroes.some(h=>h.owner===p);
    return {d,f,fo,tag:G.day,sieger:G.over?(alive(0)?'du':'Gegner'):'offen',vorn:str(0)>str(1),woche3:snap[2]||null,kiStaedte:(snap[2]||snap[1]||[0,0,0])[2],sek:Math.round((Date.now()-t1)/1000)}},[d,MAP,process.env.FAC||'']);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(300);res.push(r);console.log(JSON.stringify(r))}
  if(e.length)console.log('FEHLER-TAB',e.slice(0,2));await pg.close()}
 await Promise.all([...Array(Math.max(1,+(process.env.TABS||4))).keys()].map(worker));/* TABS: parallele Seiten, FAC: feste Fraktion des Spielers */
 for(const d of ['easy','normal','hard','brutal']){const a=res.filter(x=>x.d===d);if(!a.length)continue;console.log('ERGEBNIS',d,'KI-Städte an Tag 15–21 Ø',(a.reduce((t,x)=>t+(x.kiStaedte||0),0)/a.length).toFixed(1),'du gewinnst',a.filter(x=>x.sieger==='du').length+'/'+a.length,'offen',a.filter(x=>x.sieger==='offen').length,'(davon du vorn',a.filter(x=>x.sieger==='offen'&&x.vorn).length+')','Ø Tage',Math.round(a.reduce((t,x)=>t+x.tag,0)/a.length),'Spaziergänge (du gewinnst bis Tag 12)',a.filter(x=>x.sieger==='du'&&x.tag<=12).length+'/'+a.length)}
 for(const d of ['easy','normal','hard','brutal']){const a=res.filter(x=>x.d===d);if(!a.length)continue;const by={};for(const x of a){const k=x.f+' gegen '+x.fo;(by[k]=by[k]||[0,0])[1]++;if(x.sieger==='du')by[k][0]++}
  console.log('NACH FRAKTION',d,Object.entries(by).map(([k,[w,n]])=>`${k}: ${w}/${n}`).join(' · '));const pf={};for(const x of a){(pf[x.f]=pf[x.f]||[0,0])[1]++;if(x.sieger==='du')pf[x.f][0]++}console.log('DEINE FRAKTION',d,Object.entries(pf).map(([k,[w,n]])=>`${k}: ${w}/${n} (${Math.round(100*w/n)} %)`).join(' · '))}
 console.log('GESAMT',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
