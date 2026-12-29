// Fairness der Startorte auf „Berchtesgadener Land“ im freien Spiel – Computer gegen Computer, alle normal.
// Aufruf: node tests/fairness-bgl.js <Partien 1 gegen 1> [zu dritt] [zu viert] [2 gegen 2]   (je Lauf höchstens 100 Partien)
//         node tests/fairness-bgl.js karte                      (Städte, Minen, Besitzer zu Spielbeginn)
//         node tests/fairness-bgl.js auswerten <Ausgabe> …      (mehrere Läufe zusammenzählen)
// OFFSET=<n>: Nummer der ersten Partie (bei weiteren Etappen anschließen, damit die Startort-Tausche gleich oft vorkommen).
// SET="…": Stellschrauben für Vergleichsläufe, z. B. SET="BGL_GOLD[4].Hallein=-6000" oder andere Startorte SET="BGL_FFA[2]=['Bad Reichenhall','Hallein']".
// Ausgegeben werden Siege je Startort und Sitzplatz, Stärke sowie Städte und Minen je Startort an Tag 7, 15 und 30. Umfeld und Verlauf je Startort: tests/bgl-umfeld.js.
// Volk und Startheld werden je Partie ausgelost (nur Königreich, Grabesbund, Horde; Helden: Freunde und Bösewichte, ohne Doppelte).
// Jeder gegen jeden: die Startorte aus BGL_FFA wandern reihum durch alle Sitzplätze (alle Vertauschungen), damit Startort und Zugreihenfolge getrennt sind.
// 2 gegen 2: abwechselnd ziehen; das Team von Platz 1 startet immer in den Salzstädten (so legt es bglStart fest) – Zugreihenfolge dort nicht getrennt.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const MODE=process.argv[2]||'12';

function auswerten(res){const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?(a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2):'–'};
 const mean=v=>v.reduce((x,y)=>x+y,0)/v.length,pm=(w,n)=>`${String(Math.round(100*w/n)).padStart(3)} % ±${Math.round(196*Math.sqrt(Math.max(w/n*(1-w/n),1/n/4)/n))}`;
 for(const k of ['2','3','4','t']){const a=res.filter(x=>String(x.k)===k);if(!a.length)continue;const fin=a.filter(g=>g.over);
  console.log(`\n=== ${k==='t'?'2 gegen 2':k==='2'?'1 gegen 1':'jeder gegen jeden zu '+k}: ${a.length} Partien, beendet ${fin.length}, offen nach Tag 100 oder Zeitlimit ${a.length-fin.length}, Tag des Sieges Median ${med(fin.map(g=>g.tag))}, Fehler ${a.filter(g=>g.err).length}`);
  if(k==='t'){const w=s=>a.filter(g=>g.seite===s).length;console.log(`  Siege (offene: mehr Städte): Salzstädte ${w('Salzstädte')} (${pm(w('Salzstädte'),a.length)}) : Elfenorte ${w('Elfenorte')} (${pm(w('Elfenorte'),a.length)}), unentschieden ${w('')}`);
   console.log(`  nur beendete: Salzstädte ${fin.filter(g=>g.seite==='Salzstädte').length} : Elfenorte ${fin.filter(g=>g.seite==='Elfenorte').length}`)}
  else{const names=[...new Set(a.flatMap(g=>g.start))].sort();console.log(`  Siege je Startort (fair ${Math.round(100/+k)} %; offene Partien: wer die meisten Städte hat, Gleichstand zählt niemandem)`);
   for(const s of names){const n=a.filter(g=>g.start.includes(s)).length,w=a.filter(g=>g.win>=0&&g.start[g.win]===s).length,wf=fin.filter(g=>g.start[g.win]===s).length;console.log(`    ${s.padEnd(18)} ${String(w).padStart(3)}/${n}  ${pm(w,n)}   nur beendete: ${wf}/${fin.length}`)}
   console.log('  Siege je Sitzplatz (Zugreihenfolge): '+[...Array(+k).keys()].map(i=>`Platz ${i+1}: ${a.filter(g=>g.win===i).length}`).join(' · '))}
  for(const d of [7,15,30]){const by={};let n=0;for(const g of a)if(g.str[d]){n++;const avg=mean(g.str[d])||1;g.start.forEach((s,i)=>{const e=by[s]=by[s]||{v:[],r:[],t:[],m:[]};e.v.push(g.str[d][i]);e.r.push(g.str[d][i]/avg);if(g.tw&&g.tw[d]){e.t.push(g.tw[d][i]);e.m.push(g.mi[d][i])}})}
   if(!n)continue;const all=mean(Object.values(by).flatMap(e=>e.v));
   console.log(`  Stärke Tag ${d} (${n} Partien erreichen ihn; 100 % = Durchschnitt): `+Object.keys(by).sort().map(s=>`${s} ${Math.round(mean(by[s].v)/all*100)} %`).join(' · '));
   console.log(`    dasselbe je Partie gemittelt (Anteil am Partiedurchschnitt): `+Object.keys(by).sort().map(s=>`${s} ${Math.round(mean(by[s].r)*100)} %`).join(' · '));
   if(Object.values(by).every(e=>e.t.length))console.log(`    Städte / Minen im Mittel: `+Object.keys(by).sort().map(s=>`${s} ${mean(by[s].t).toFixed(1)} / ${mean(by[s].m).toFixed(1)}`).join(' · '))}
  const gr=f=>{const m={};for(const g of a)g.start.forEach((s,i)=>{const e=m[g[f][i]]||(m[g[f][i]]=[0,0]);e[1]++;if(k==='t'?g.seite&&g.seite===g.seiten[i]:g.win===i)e[0]++});return Object.entries(m).map(([x,[w,n]])=>`${x} ${w}/${n} (${Math.round(100*w/n)} %)`).join(' · ')};
  console.log('  Kontrolle Volk:  '+gr('fac'));console.log('  Kontrolle Held:  '+gr('held'))}
 const err=res.filter(g=>g.err);if(err.length)console.log('\nPARTIEFEHLER',err.slice(0,5).map(g=>g.err))}

if(MODE==='auswerten'){const res=[];for(const f of process.argv.slice(3))for(const l of fs.readFileSync(f,'utf8').split('\n'))if(l.startsWith('P {'))res.push(JSON.parse(l.slice(2)));auswerten(res);return}

const counts=MODE==='karte'?[]:[2,3,4,'t'].map((k,i)=>[k,+(process.argv[2+i]||0)]);
const OFF=+(process.env.OFFSET||0);const jobs=[];for(const [k,n] of counts)for(let i=0;i<n;i++)jobs.push({k,g:OFF+i});
if(jobs.length>100){console.log('Höchstens 100 Partien je Lauf');process.exit(1)}
/* eigener kleiner Webserver wie in tests/run.js: unter file:// wirft die Kachel-Werkstatt Fehler */
const ROOT=path.join(__dirname,'..'),MIME={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.json':'application/json','.png':'image/png'};
const srv=require('http').createServer((q,a)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){a.writeHead(404);a.end();return}a.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});a.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;const fehler=[];
 async function seite(){const pg=await b.newPage();pg.on('pageerror',e=>fehler.push(e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await pg.waitForTimeout(300);if(process.env.SET)await pg.evaluate(c=>(0,eval)(c),process.env.SET);/* SET="BGL_GOLD[4].Hallein=-6000" oder SET="BGL_FFA[2]=['Bad Reichenhall','Hallein']": Stellschrauben für Vergleichsläufe */return pg}
 if(MODE==='karte'){const pg=await seite();
  for(const [titel,teams] of [['2 Spieler',[1,2]],['3 Spieler',[1,2,3]],['4 Spieler jeder gegen jeden',[1,2,3,4]],['2 gegen 2',[1,2,1,2]]]){
   const r=await pg.evaluate(teams=>{UI.sim=true;UI.autoplay=true;closeModal();A.startWith({map:'bgl',diff:'normal',players:teams.map((t,i)=>({ai:true,fac:['kingdom','covenant','stronghold','kingdom'][i],team:t,diff:'normal'}))});
    const o={groesse:G.W+'×'+G.H,staedte:G.objs.filter(x=>x.type==='town').map(t=>`${t.name}: ${t.owner<0?'neutral':'Platz '+(t.owner+1)} (${FAC[t.f].n}${t.fort?', Festung':''})`),
     minen:G.objs.filter(x=>x.type==='mine').map(m=>`${m.name} [${m.kind}]: ${m.owner<0?'ohne Besitzer':'Platz '+(m.owner+1)}`),
     doerfer:G.objs.filter(x=>['Bischofswiesen','Marktschellenberg'].includes(x.name)&&x.type==='town').length,helden:G.heroes.map(h=>`${h.name} (Platz ${h.owner+1}) ${h.x}/${h.y}`)};UI.autoplay=false;G.over=true;return o},teams);
   console.log(`\n--- ${titel}: Karte ${r.groesse}, Dorf-Städte Bischofswiesen/Marktschellenberg: ${r.doerfer}`);console.log('Städte: '+r.staedte.join(' · '));console.log('Minen ('+r.minen.length+'): '+r.minen.join(' · '));console.log('Helden: '+r.helden.join(' · '))}
  console.log('\nSeitenfehler:',fehler.length?fehler.slice(0,5):'keine');await b.close();srv.close();return}
 async function worker(){const pg=await seite();
  while(next<jobs.length){const job=jobs[next++];const vor=fehler.length;
   const r=await pg.evaluate(async({k,g})=>{UI.sim=true;UI.autoplay=true;
    if(!window.__nd){window.__nd=newDay;newDay=function(){window.__nd();if([7,15,30].includes(G.day)){window.__str[G.day]=G.players.map((p,i)=>playerStr(i));window.__tw[G.day]=G.players.map((p,i)=>G.objs.filter(o=>o.type==='town'&&o.owner===i).length);window.__mi[G.day]=G.players.map((p,i)=>G.objs.filter(o=>o.type==='mine'&&o.owner===i).length)}};window.__ffa0=JSON.stringify(BGL_FFA)}
    const n=k==='t'?4:k,FS=['kingdom','covenant','stronghold'],mix=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
    const held=mix([...DEF_NAMES.ally,...DEF_NAMES.enemy].map(l=>parseName(l).n)).slice(0,n),fac=[...Array(n)].map(()=>FS[Math.floor(Math.random()*3)]);
    Object.assign(BGL_FFA,JSON.parse(window.__ffa0));
    if(k!=='t'){const a=BGL_FFA[n],perms=l=>l.length<2?[l]:l.flatMap((x,i)=>perms([...l.slice(0,i),...l.slice(i+1)]).map(p=>[x,...p]));const P=perms(a);BGL_FFA[n]=P[g%P.length]}
    window.__str={};window.__tw={};window.__mi={};closeModal();A.startWith({map:'bgl',diff:'normal',players:[...Array(n)].map((_,i)=>({ai:true,fac:fac[i],hero:held[i],team:k==='t'?1+i%2:i+1,diff:'normal'}))});
    const start=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i).name),seiten=k==='t'?G.players.map((p,i)=>i%2?'Elfenorte':'Salzstädte'):null;
    UI.simMaxDay=100;let fin=false,err='';const t1=Date.now();/* Platz 1 zieht auch an Tag 1: endTurn() allein beendet seinen ersten Zug ungespielt */aiTurn(0).then(()=>endTurn()).then(()=>fin=true,e=>{err=String(e&&e.stack||e).slice(0,300);fin=true});
    while(!fin&&!G.over&&G.day<100&&Date.now()-t1<150000)await new Promise(r=>setTimeout(r,20));
    if(!fin&&!G.over&&G.day<100)err=err||'Zeitlimit an Tag '+G.day;
    const alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out),towns=i=>G.objs.filter(o=>o.type==='town'&&o.owner===i).length;
    let win=-1,seite='';
    if(k==='t'){const t=s=>G.players.reduce((x,p,i)=>x+(seiten[i]===s?towns(i):0),0);seite=G.over&&alive.length?seiten[alive[0]]:t('Salzstädte')>t('Elfenorte')?'Salzstädte':t('Elfenorte')>t('Salzstädte')?'Elfenorte':''}
    else if(G.over&&alive.length)win=alive[0];else{const m=Math.max(...alive.map(towns)),best=alive.filter(i=>towns(i)===m);if(best.length===1)win=best[0]}
    return {k,g,tag:G.day,over:!!G.over&&alive.length>0,start,seiten,fac:fac.map(f=>FAC[f].n),held,win,seite,str:window.__str,tw:window.__tw,mi:window.__mi,err}},job);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);if(fehler.length>vor)r.err=(r.err?r.err+' | ':'')+'Seite: '+fehler[vor];res.push(r);console.log('P '+JSON.stringify(r))}
  await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);
 auswerten(res);console.log('\nSeitenfehler:',fehler.length?fehler.slice(0,5):'keine');console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close();srv.close()})();
