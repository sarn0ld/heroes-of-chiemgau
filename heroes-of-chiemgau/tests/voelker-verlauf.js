// Wie entwickeln sich die Völker in ganzen Partien (Chiemgau, 1 gegen 1, normal) – wo fällt eines zurück? Ändert nichts am Spiel.
// Aufruf: SAAT=1000 node tests/voelker-verlauf.js <Partien je Paarung, höchstens 100 insgesamt> [Paare z. B. covenant-kingdom,kingdom-covenant]   (erstes Volk mit Spieler-Logik)
// Je Volk an Tag 8, 15, 22, 29: Stärke, Städte, Minen, Gold in der Kasse, angeworbene und liegen gebliebene Kreaturen, dazu Verluste gegen Kreaturen, Nekromantie, Gebäude.
// Dazu je Volk die Zahl der Kämpfe gegen Kreaturen und die Stärke der erweckten Skelette (Zeile VERLAUF).
// STUFE=brutal: beide Seiten sind Computer dieser Stufe mit deren Startmitteln und Einkommen (sonst Stufe normal, Platz 1 mit Spieler-Logik). Der Held von Platz 1 bleibt einer der fünf Freunde.
// ST='{"covenant":{"bau":["d3","citadel"]}}' = andere Spielweise je Volk (tests/voelker-strategie.js), ST_NUR=0 nur für den Platz mit Spieler-Logik. U_SET="<JavaScript>" läuft vor den Partien.
const {chromium}=require('playwright'),path=require('path'),{KI}=require('./voelker-strategie.js');
const N=+process.argv[2]||2,V=['kingdom','covenant','stronghold','elves'],nF={kingdom:'Königreich',covenant:'Grabesbund',stronghold:'Horde',elves:'Bergelfen'},SAAT=+process.env.SAAT||1000;
let PA=[];if(process.argv[3])PA=process.argv[3].split(',').map(x=>x.split('-'));else for(const a of V)for(const b of V)if(a!==b)PA.push([a,b]);
if(N*PA.length>100){console.log('höchstens 100 Partien je Lauf');process.exit(1)}
const VOR=stufe=>{UI.sim=true;if(stufe){const a=genWorld.toString(),b=a.replace('bot:!!x.ai&&anyHuman','bot:!!x.ai');if(a===b)throw new Error('genWorld: bot nicht gefunden');genWorld=(0,eval)('('+b+')')}/* ohne Mitspieler bekäme sonst keine Seite Startmittel und Truppen der Stufe */const ct=combat;let blog=null;
 combat=async(a,d)=>{const s=[a,d].map(x=>armyStr(x.army));const w=await ct(a,d);if(window.__D)[a,d].forEach((x,i)=>{const o=[a,d][1-i];if(x.owner>=0&&G.players[x.owner]){const n=C.stacks.filter(z=>z.side===i&&!z.sum).reduce((t,z)=>t+z.n*U[z.t].aiv,0);
   const D=window.__D[x.owner],q=o.kind==='mon'?D.mon:D.feind;q.n++;q.eig+=s[i]-n;q.geg+=s[1-i];if(w===i)q.sieg++}});return w};
 const au=addUnits;addUnits=(arr,t,n)=>{const r=au(arr,t,n);if(r&&t==='skel'&&window.__D&&new Error().stack.includes('battle')){const h=G.heroes.find(h=>h.army===arr);if(h&&h.f==='covenant')window.__D[h.owner].skel+=n*U.skel.aiv}return r};
 const db=doBuild;doBuild=(t,id)=>{if(window.__D){const D=window.__D[t.owner];if(!(id in D.bau))D.bau[id]=G.day}return db(t,id)};
 const nd=newDay;newDay=()=>{const r=nd();if([8,15,22,29].includes(G.day)&&window.__D)for(const p of [0,1]){const ts=G.objs.filter(o=>o.type==='town'&&o.owner===p),P=G.players[p];
   window.__D[p].tag[G.day]=P.out?null:{st:playerStr(p),stadt:ts.length,mine:G.objs.filter(o=>o.type==='mine'&&o.owner===p).length,gold:P.res.gold,ein:income(p).gold,rest:ts.reduce((s,t)=>s+FAC[t.f].units.reduce((q,u,k)=>q+Math.max(0,t.av[k])*U[u].aiv,0),0),held:G.heroes.filter(h=>h.owner===p).length,stufe:Math.max(0,...G.heroes.filter(h=>h.owner===p).map(h=>h.level))}}return r}};
(async()=>{const b=await chromium.launch(),t0=Date.now(),fehler=[],jobs=[],res=[];for(let k=0;k<N;k++)for(const p of PA)jobs.push([...p,k]);let next=0;
 await Promise.all(Array.from({length:+process.env.TABS||2},async()=>{const pg=await b.newPage();pg.on('pageerror',e=>/ImageBitmap/.test(e.message)||fehler.push(e.message));
  await pg.goto(require('url').pathToFileURL(path.resolve(process.env.SEITE||path.join(__dirname,'../index.html'))).href);await pg.waitForTimeout(300);
  if(process.env.U_SET)await pg.evaluate(c=>(0,eval)(c),process.env.U_SET);
  await pg.evaluate(([k,s,nur])=>{(0,eval)(k);window.__ST=s;if(nur!=null)window.__ST_NUR=+nur},[KI,JSON.parse(process.env.ST||'{}'),process.env.ST_NUR??null]);await pg.evaluate(VOR,process.env.STUFE||'');
  while(next<jobs.length){const [f,g,k]=jobs[next++];res.push(await pg.evaluate(async([f,g,k,saat,stufe])=>{
   let a=saat>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};/* wie duell.js: gleiche Saat = gleiche Partie */
   const neu=()=>({tag:{},bau:{},skel:0,mon:{n:0,sieg:0,eig:0,geg:0},feind:{n:0,sieg:0,eig:0,geg:0}});
   const hs=['Juli','Arne','Stefan','David','Julebär'],hn=hs[Math.floor(Math.random()*5)];window.__D=null;
   if(stufe){UI.autoplay=true;A.startWith({map:'chiemgau',diff:stufe,players:[{ai:true,fac:f,hero:hn,name:hn,diff:stufe},{ai:true,fac:g,diff:stufe}]})}else{A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:f,hero:hn,name:hn},{ai:true,fac:g}]});G.players[0].ai=true;UI.autoplay=true;}window.__D=[neu(),neu()];
   UI.simMaxDay=60;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);while(!fin&&!G.over&&G.day<60&&Date.now()-t1<30000)await new Promise(r=>setTimeout(r,20));
   const lebt=p=>G.objs.some(o=>o.type==='town'&&o.owner===p)||G.heroes.some(h=>h.owner===p),D=window.__D;window.__D=null;
   return {f,g,k,tag:G.day,s:G.over?(lebt(0)?1:0):0.5,D}},[f,g,k,SAAT+k,process.env.STUFE||'']));
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200)}await pg.close()}));
 require('fs').writeFileSync(process.env.AUS||'/dev/null',JSON.stringify(res));
 for(const [f,g] of PA){const x=res.filter(r=>r.f===f&&r.g===g);console.log('PAAR',nF[f]+' (Spieler-Logik) gegen '+nF[g],x.filter(r=>r.s===1).length+'/'+x.length,'offen',x.filter(r=>r.s===0.5).length)}
 for(const v of V){const d=res.flatMap(r=>[r.f,r.g].map((x,p)=>x===v?r.D[p]:null)).filter(Boolean);if(d.length)console.log('VERLAUF',nF[v].padEnd(11),(d.reduce((t,x)=>t+x.mon.n,0)/d.length).toFixed(1),'Kämpfe gegen Kreaturen, Skelette (Stärke)',Math.round(d.reduce((t,x)=>t+x.skel,0)/d.length),', Stärke an Tag 8/15/22/29:',[8,15,22,29].map(t=>{const y=d.map(x=>x.tag[t]).filter(Boolean);return y.length?Math.round(y.reduce((a,b)=>a+b.st,0)/y.length):'-'}).join('/'))}
 console.log('FERTIG',res.length,'Partien, Seitenfehler:',fehler.length?fehler.slice(0,3):'keine','Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
