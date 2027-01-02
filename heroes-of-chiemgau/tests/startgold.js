// Startgold des Südens auf den beiden Karten mit ungleichen Startplätzen messen: Norden (Königreich) gegen Süden (Grabesbund), beide Seiten Computer derselben Stufe. Ändert nichts am Spiel.
// Aufruf: SAAT=1000 node tests/startgold.js <hh|wbg> <Spieler je Seite: hh 1–3, wbg 1–2> <easy|normal|hard|brutal> <Startgold Süd je Spieler> [Partien, höchstens 100]
//   hh = „Haberer & Habsburger“ (Bayern gegen Österreich), wbg = Wasserburg (Altstadt gegen Süden). Gold ersetzt die Werte im Spiel (HH_SUED.gold/gold33, WBG_SUED.gold/WBG_SUED1); „heute“ lässt sie.
//   Anders als fairness-hh.js/fairness-wbg.js bekommen beide Seiten die Startmittel und Zusatztruppen ihrer Stufe, wie Computer in einer echten Partie (ohne Menschen gäbe das Spiel sie sonst nicht).
//   Gleiche Saat = gleicher Anfang, auch bei anderem Gold. AUS=<datei.json>, TABS=2, SEITE=<index.html>, U_SET="<JavaScript>" (läuft vor den Partien).
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const [,,KARTE,sK,STUFE,GOLD]=process.argv,K=+sK,N=+process.argv[6]||100,SAAT=+process.env.SAAT||1000,MAX=90;
if(!['hh','wbg'].includes(KARTE)||!(K>=1&&K<=(KARTE==='hh'?3:2))||!['easy','normal','hard','brutal'].includes(STUFE)||(GOLD!=='heute'&&!Number.isFinite(+GOLD))){console.log('Aufruf: startgold.js <hh|wbg> <je Seite> <Stufe> <Gold|heute> [Partien]');process.exit(1)}
if(N>100){console.log('höchstens 100 Partien je Lauf');process.exit(1)}
(async()=>{const b=await chromium.launch(),t0=Date.now(),fehler=[],res=[];let next=0,wert=null;
 await Promise.all(Array.from({length:+process.env.TABS||2},async()=>{const pg=await b.newPage();pg.on('pageerror',e=>/ImageBitmap/.test(e.message)||fehler.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(process.env.SEITE||path.join(__dirname,'../index.html'))).href);await pg.waitForTimeout(300);
  if(process.env.U_SET)await pg.evaluate(c=>(0,eval)(c),process.env.U_SET);
  wert=await pg.evaluate(([karte,gold])=>{UI.sim=true;const a=genWorld.toString(),z=a.replace('bot:!!x.ai&&anyHuman','bot:!!x.ai');if(a===z)throw new Error('genWorld: bot nicht gefunden');genWorld=(0,eval)('('+z+')');
   if(gold==='heute')return gold;if(karte==='hh')HH_SUED.gold=HH_SUED.gold33=+gold;else{WBG_SUED.gold=+gold;if(typeof WBG_SUED1!=='undefined')for(const d in WBG_SUED1)WBG_SUED1[d]=+gold}return +gold},[KARTE,GOLD]);
  while(next<N){const k=next++;res.push(await pg.evaluate(async([k,saat,karte,K,stufe,MAX])=>{
   let a=saat>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   const mix=l=>l.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]),nb=mix(DEF_NAMES.ally.map(parseName).map(e=>e.n)),ne=mix(DEF_NAMES.austria.map(parseName).map(e=>e.n)),pl=[];
   for(let t=1;t<=2;t++)for(let i=0;i<K;i++)pl.push({ai:true,fac:t===1?'kingdom':'covenant',team:t,diff:stufe,...(karte==='hh'?{hero:(t===1?nb:ne)[i]}:{})});
   UI.autoplay=true;closeModal();A.startWith({map:karte==='hh'?'hh':'wasserburg',diff:stufe,players:pl});
   const start=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i).name),gold=G.players.map(p=>p.res.gold),str={};
   UI.simMaxDay=MAX;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
   while(!fin&&!G.over&&G.day<MAX&&Date.now()-t1<150000){await new Promise(r=>setTimeout(r,10));for(const d of [8,15,22,30])if(G.day>=d&&!str[d])str[d]=G.players.map((p,i)=>playerStr(i))}
   const lebt=[...new Set(G.players.map((p,i)=>i).filter(i=>!G.players[i].out).map(teamOf))],stadt=t=>G.objs.filter(o=>o.type==='town'&&o.owner>=0&&teamOf(o.owner)===t).length;
   return {k,start,gold,tag:G.day,sieg:G.over&&lebt.length===1?lebt[0]:0,ende:G.players.map((p,i)=>playerStr(i)),stadt:[stadt(1),stadt(2)],str}},[k,SAAT+k,KARTE,K,STUFE,MAX]));
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200)}await pg.close()}));
 require('fs').writeFileSync(process.env.AUS||'/dev/null',JSON.stringify(res));
 const s=t=>res.filter(r=>r.sieg===t).length,halb=r=>[r.ende.slice(0,K),r.ende.slice(K)].map(l=>l.reduce((x,y)=>x+y,0)),vorn=res.filter(r=>!r.sieg&&halb(r)[0]>halb(r)[1]).length,e=s(1)+s(2);
 console.log(`${KARTE==='hh'?'Haberer & Habsburger':'Wasserburg'} ${K} gegen ${K}, ${STUFE}, Startgold Süd ${wert}: Norden ${s(1)} : ${s(2)} Süden (${e?Math.round(100*s(1)/e):'-'} % der entschiedenen), offen ${s(0)}, davon Norden vorn ${vorn}; im Mittel Tag ${Math.round(res.reduce((t,r)=>t+r.tag,0)/res.length)}; Gold Platz 1/letzter ${res[0].gold[0]}/${res[0].gold.at(-1)}`);
 console.log('FERTIG',res.length,'Partien, Seitenfehler:',fehler.length?fehler.slice(0,3):'keine','Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
