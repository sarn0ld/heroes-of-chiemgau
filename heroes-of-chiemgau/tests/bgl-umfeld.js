// Ursachensuche zu den Startorten auf „Berchtesgadener Land“ im freien Spiel (Ergänzung zu tests/fairness-bgl.js, Ergebnisse in MESSUNGEN.md).
// Aufruf: node tests/bgl-umfeld.js [Aufbauten]                         Umfeld je Startort und Aufstellung: Minen, Fundwert, Kreaturen, neutrale Städte, Gegner –
//                                                                      Entfernungen in Tagesmärschen über die Wegsuche des Spiels (findPaths ohne Objekte), „im Gebiet“ = näher als jeder andere Startort
//         node tests/bgl-umfeld.js verlauf <2|3|4|t> <Partien> [Datei]  Verlauf je Startort (Computer gegen Computer, normal, höchstens 100 Partien): Stärke, Städte, Minen, Gold je Tag,
//                                                                      erste weitere Stadt, Kämpfe aus dem Kampfprotokoll (gegen Kreaturen, neutrale Städte, Gegner)
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const ROOT=path.join(__dirname,'..'),MIME={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.json':'application/json','.png':'image/png'};
const srv=require('http').createServer((q,a)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){a.writeHead(404);a.end();return}a.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});a.end(d)})});
async function umfeld(b){const RUNS=+(process.argv[2]||20);const pg=await b.newPage();pg.on('pageerror',e=>console.log('FEHLER',e.message));
 await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await pg.waitForTimeout(300);
 for(const [titel,teams] of [['1 gegen 1',[1,2]],['zu dritt',[1,2,3]],['zu viert',[1,2,3,4]],['2 gegen 2',[1,2,1,2]]]){
  const r=await pg.evaluate(({teams,RUNS})=>{const acc={},add=(c,k,v)=>{const e=acc[c]||(acc[c]={});e[k]=(e[k]||0)+v/RUNS},txt={};
   for(let run=0;run<RUNS;run++){UI.sim=true;UI.autoplay=true;closeModal();A.startWith({map:'bgl',diff:'normal',players:teams.map((t,i)=>({ai:true,fac:['kingdom','covenant','stronghold','kingdom'][i],team:t,diff:'normal'}))});
    const caps=G.objs.filter(o=>o.type==='town'&&o.owner>=0),objs=G.objs,heroes=G.heroes,D={},Q={};
    for(const c of caps){const h=G.heroes.find(h=>h.owner===c.owner);G.objs=[];G.heroes=[h];D[c.name]=findPaths(h).dist;G.objs=objs;G.heroes=heroes;Q[c.name]=findPaths(h).dist}
    const tag=(c,o)=>D[c.name][idx(o.x,o.y)]/1500,next=o=>caps.slice().sort((a,b)=>tag(a,o)-tag(b,o))[0];
    const wert=o=>o.type==='res'?(o.kind==='gold'?o.amt:o.kind==='crystal'?o.amt*250:o.amt*100):o.type==='chest'?1500:o.type==='art'?3000:o.type==='camp'?800:0;
    for(const c of caps){add(c.name,'n',0);
     for(const o of objs){const d=tag(c,o),mine=next(o)===c;
      if(o.type==='mine'){const g=objs.filter(m=>m.type==='mon'&&Math.max(Math.abs(m.x-o.x),Math.abs(m.y-o.y))<=1).reduce((s,m)=>s+m.n*U[m.t].aiv,0);
       if(run===0)(txt[c.name]=txt[c.name]||[]).push([d,`${o.kind}@${d.toFixed(1)}T`]);if(d<=2)add(c.name,'Minen≤2T',1);if(d<=4)add(c.name,'Minen≤4T',1);if(mine){add(c.name,'Minen im Gebiet',1);add(c.name,'  davon '+o.kind,1);add(c.name,'Wächter der Gebietsminen',g)}
       if(d<=4&&o.kind==='gold')add(c.name,'Gold≤4T',1)}
      if(['res','chest','art','camp'].includes(o.type)){for(const T of [1,2,3])if(d<=T)add(c.name,'Fundwert≤'+T+'T',wert(o));if(mine)add(c.name,'Fundwert im Gebiet',wert(o));if(Q[c.name][idx(o.x,o.y)]/1500<=2)add(c.name,'Fundwert≤2T ohne Kampf',wert(o))}
      if(o.type==='mon'){const s=o.n*U[o.t].aiv;for(const T of [2,3])if(d<=T)add(c.name,'Kreaturen≤'+T+'T',s);if(mine)add(c.name,'Kreaturen im Gebiet',s)}
      if(o.type==='town'&&o.owner<0){if(run===0)(txt[c.name]=txt[c.name]||[]).push([100+d,`Stadt ${o.name}@${d.toFixed(1)}T`]);if(mine){add(c.name,'neutrale Städte im Gebiet',1)}if(d<=4)add(c.name,'neutrale Städte≤4T',1);if(d<=6)add(c.name,'neutrale Städte≤6T',1)}
      if(o.type==='town'&&o.owner>=0&&o!==c&&run===0)(txt[c.name]=txt[c.name]||[]).push([200+d,`Gegner ${o.name}@${d.toFixed(1)}T`])}
     let f=0,tot=0;for(let i=0;i<G.W*G.H;i++){if(!isFinite(D[c.name][i]))continue;tot++;if(caps.every(k=>D[k.name][i]>=D[c.name][i]))f++}add(c.name,'Felder im Gebiet',f);
     const gegn=caps.filter(k=>k!==c&&!ally(k.owner,c.owner)).map(k=>tag(c,k));add(c.name,'nächster Gegner (Tage)',Math.min(...gegn));add(c.name,'Gegner im Mittel (Tage)',gegn.reduce((a,b)=>a+b,0)/gegn.length)}
    UI.autoplay=false;G.over=true}
   return {acc,txt:Object.fromEntries(Object.entries(txt).map(([k,v])=>[k,v.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' · ')]))}},{teams,RUNS});
  console.log(`\n=== ${titel} (Mittel aus ${RUNS} Aufbauten; T = Tagesmärsche über Gelände, 1500 Punkte)`);const names=Object.keys(r.acc),keys=[...new Set(names.flatMap(n=>Object.keys(r.acc[n])))].filter(k=>k!=='n');
  console.log(''.padEnd(28)+names.map(n=>n.padStart(16)).join(''));for(const k of keys)console.log(k.padEnd(28)+names.map(n=>String(Math.round((r.acc[n][k]||0)*10)/10).padStart(16)).join(''));
  for(const n of names)console.log(`  ${n}: ${r.txt[n]}`)}
}
async function verlauf(b){const K=process.argv[3]==='t'?'t':+(process.argv[3]||2),N=Math.min(100,+(process.argv[4]||40));let next=0;const res=[];
 async function worker(){const pg=await b.newPage();pg.on('pageerror',e=>console.log('FEHLER',e.message));await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await pg.waitForTimeout(300);
  while(next<N){const g=next++;
   const r=await pg.evaluate(async({k,g})=>{UI.sim=true;UI.autoplay=true;
    if(!window.__nd){window.__nd=newDay;newDay=function(){window.__nd();window.__tag[G.day]=G.players.map((p,i)=>({s:Math.round(playerStr(i)),t:G.objs.filter(o=>o.type==='town'&&o.owner===i).map(o=>o.name),m:G.objs.filter(o=>o.type==='mine'&&o.owner===i).length,g:p.res.gold,h:G.heroes.filter(h=>h.owner===i).length,out:!!p.out}))};
     battleLogStart=function(a,d){return {d:G.day,x:(d.ref||{}).x|0,y:(d.ref||{}).y|0,a:battleSide(a),b:battleSide(d),s0:[sideStr(a),sideStr(d)]}};window.__ffa0=JSON.stringify(BGL_FFA)}
    const n=k==='t'?4:k,FS=['kingdom','covenant','stronghold'],mix=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
    const held=mix([...DEF_NAMES.ally,...DEF_NAMES.enemy].map(l=>parseName(l).n)).slice(0,n),fac=[...Array(n)].map(()=>FS[Math.floor(Math.random()*3)]);
    Object.assign(BGL_FFA,JSON.parse(window.__ffa0));
    if(k!=='t'){const a=BGL_FFA[n],perms=l=>l.length<2?[l]:l.flatMap((x,i)=>perms([...l.slice(0,i),...l.slice(i+1)]).map(p=>[x,...p]));const P=perms(a);BGL_FFA[n]=P[g%P.length]}
    window.__tag={};closeModal();A.startWith({map:'bgl',diff:'normal',players:[...Array(n)].map((_,i)=>({ai:true,fac:fac[i],hero:held[i],team:k==='t'?1+i%2:i+1,diff:'normal'}))});
    const start=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i).name);
    UI.simMaxDay=60;let fin=false;const t1=Date.now();aiTurn(0).then(()=>endTurn()).then(()=>fin=true,e=>{fin=true});
    while(!fin&&!G.over&&G.day<60&&Date.now()-t1<150000)await new Promise(r=>setTimeout(r,20));
    const alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out);
    return {start,tag:window.__tag,blog:(G.blog||[]).filter(b=>b.d<=30),win:G.over&&alive.length?alive[0]:-1,end:G.day}},{k:K,g});
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(100);res.push(r)}
  await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);
 if(process.argv[5])fs.writeFileSync(process.argv[5],JSON.stringify(res));/* Rohdaten (Kampfprotokoll je Partie) */
 const names=[...new Set(res.flatMap(r=>r.start))].sort(),mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN,f=(v,d=1)=>isNaN(v)?'  –':v.toFixed(d);
 console.log(`${N} Partien, Aufstellung ${K}`);
 for(const s of names){const gs=res.filter(r=>r.start.includes(s)).map(r=>({r,i:r.start.indexOf(s)}));console.log(`\n== ${s}: Siege ${gs.filter(x=>K==='t'?x.r.win>=0&&x.r.win%2===x.i%2/* 2 gegen 2: Sieg des Teams */:x.r.win===x.i).length}/${gs.length}`);
  for(const d of [3,5,7,10,15,20]){const v=gs.filter(x=>x.r.tag[d]).map(x=>x.r.tag[d][x.i]);const rel=gs.filter(x=>x.r.tag[d]).map(x=>x.r.tag[d][x.i].s/(mean(x.r.tag[d].map(p=>p.s))||1));
   console.log(`  Tag ${String(d).padStart(2)}: Stärke ${f(mean(v.map(p=>p.s)),0).padStart(6)} (${f(100*mean(rel),0)} %) · Städte ${f(mean(v.map(p=>p.t.length)))} · Minen ${f(mean(v.map(p=>p.m)))} · Gold ${f(mean(v.map(p=>p.g)),0)} · Helden ${f(mean(v.map(p=>p.h)))} · raus ${v.filter(p=>p.out).length}`)}
  // erste neutrale Stadt
  const first=[],which={};for(const x of gs){let fd=null;for(let d=2;d<=30;d++){const t=x.r.tag[d];if(!t)break;const extra=t[x.i].t.filter(n=>n!==s);if(extra.length){fd=d;which[extra[0]]=(which[extra[0]]||0)+1;break}}if(fd)first.push(fd)}
  console.log(`  erste weitere Stadt: in ${first.length}/${gs.length} Partien bis Tag 30, im Mittel Tag ${f(mean(first))}; welche: ${JSON.stringify(which)}`);
  for(const [lab,lim] of [['bis Tag 7',7],['Tag 8–15',15]]){const lo=lim===7?0:7;const bl=gs.flatMap(x=>x.r.blog.filter(b=>b.d>lo&&b.d<=lim).map(b=>({b,i:x.i})));
   const att=bl.filter(e=>e.b.a[1]===e.i),def=bl.filter(e=>e.b.b[1]===e.i),typ=(l,t)=>l.filter(e=>e.b.b[0]===t);
   const mon=typ(att,'monster'),nst=att.filter(e=>e.b.b[0]==='stadt'&&e.b.b[1]<0),est=att.filter(e=>e.b.b[0]==='stadt'&&e.b.b[1]>=0),eh=att.filter(e=>e.b.b[0]==='held');
   const sum=(l,fn)=>l.reduce((a,e)=>a+fn(e.b),0)/gs.length;
   console.log(`  ${lab} je Partie: Kämpfe gegen Kreaturen ${f(mon.length/gs.length)} (verloren ${f(mon.filter(e=>e.b.w===1).length/gs.length,2)}, besiegte Stärke ${f(sum(mon,b=>b.s[2]-b.s[3]),0)}, eigene Verluste ${f(sum(mon,b=>b.s[0]-b.s[1]),0)}) · Angriffe auf neutrale Städte ${f(nst.length/gs.length,2)} (verloren ${f(nst.filter(e=>e.b.w===1).length/gs.length,2)}, Verluste ${f(sum(nst,b=>b.s[0]-b.s[1]),0)}) · Angriffe auf Gegner: Held ${f(eh.length/gs.length,2)} Stadt ${f(est.length/gs.length,2)} (gewonnen ${f([...eh,...est].filter(e=>e.b.w===0).length/gs.length,2)}) · wird angegriffen ${f(def.length/gs.length,2)} (davon verloren ${f(def.filter(e=>e.b.w===0).length/gs.length,2)})`)}
 }
}
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch();try{await (process.argv[2]==='verlauf'?verlauf(b):umfeld(b))}finally{await b.close();srv.close()}})();
