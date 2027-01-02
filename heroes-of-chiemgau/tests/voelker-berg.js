// Die vier Völker auf „Hinterm Berg“ (jeder gegen jeden, je ein Tal): Wer gewinnt, und wer wird spät stark? Lange Partien, weil die Pässe erst fallen müssen. Ändert nichts am Spiel.
// Aufruf: SAAT=1000 node tests/voelker-berg.js 64 [Stufe normal|brutal …] [Höchsttag 100]
//   Alle vier sind echte Computer der Stufe. Völker, Helden und Täler wandern durch die Plätze: Partienzahl am besten 64 (dann hatte jedes Volk jeden Platz, jeden Helden und jedes Tal gleich oft).
//   Gleiche Saat = gleiche Karte und Helden. U_SET="<JavaScript>" läuft vor den Partien (Werte ändern), AUS=<datei.json>, TABS=2, SEITE=<index.html>.
// KARTE=s (x|s|m|l …, Stufen wie RSZ): statt „Hinterm Berg“ Zufallskarten dieser Größe – gleiche Saat = gleiche Karte, die Völker wandern durch die vier Startplätze.
// Ausgabe je Volk: Siege (fair 25 %), Anteil an der Stärke aller an Tag 7/14/…/70, Skelette im Heer, Ausscheiden, Tag des Pass-Bosses.
const {chromium}=require('playwright'),path=require('path');
const N=+process.argv[2]||8,STUFE=process.argv[3]||'normal',MAX=+process.argv[4]||100,V=['kingdom','covenant','stronghold','elves'],nF={kingdom:'Königreich',covenant:'Grabesbund',stronghold:'Horde',elves:'Bergelfen'},SAAT=+process.env.SAAT||1000,KARTE=process.env.KARTE||'',TAGE=[7,14,21,28,35,42,49,56,63,70];
if(N>100){console.log('höchstens 100 Partien je Lauf');process.exit(1)}
(async()=>{const b=await chromium.launch(),t0=Date.now(),fehler=[],res=[];let next=0;
 await Promise.all(Array.from({length:+process.env.TABS||2},async()=>{const pg=await b.newPage();pg.on('pageerror',e=>/ImageBitmap/.test(e.message)||fehler.push(e.message));
  await pg.goto(require('url').pathToFileURL(path.resolve(process.env.SEITE||path.join(__dirname,'../index.html'))).href);await pg.waitForTimeout(300);
  if(process.env.U_SET)await pg.evaluate(c=>(0,eval)(c),process.env.U_SET);
  await pg.evaluate(()=>{UI.sim=true;window.HB_FEST=1;window.__reg0=HB.reg.slice();
   const a=genWorld.toString(),z=a.replace('bot:!!x.ai&&anyHuman','bot:!!x.ai');if(a===z)throw new Error('genWorld: bot nicht gefunden');genWorld=(0,eval)('('+z+')');/* ohne Menschen bekäme sonst niemand Startmittel und Truppen der Stufe */
   const bt=battle;battle=async(x,y)=>{const w=await bt(x,y);if(window.__D&&y.kind==='mon'&&U[y.ref.t].boss&&w===0&&x.owner>=0&&window.__D.boss[x.owner]==null)window.__D.boss[x.owner]=G.day;return w};
   const au=addUnits;addUnits=(arr,t,n)=>{const r=au(arr,t,n);if(r&&t==='skel'&&window.__D&&new Error().stack.includes('battle')){const h=G.heroes.find(h=>h.army===arr);if(h&&h.f==='covenant')window.__D.skel[h.owner]+=n}return r};
   const nd=newDay;newDay=()=>{const r=nd(),D=window.__D;if(D){G.players.forEach((p,i)=>{if(p.out&&D.aus[i]==null)D.aus[i]=G.day});
    if(G.day%7===0)D.verlauf[G.day]=G.players.map((p,i)=>({st:playerStr(i),stadt:G.objs.filter(o=>o.type==='town'&&o.owner===i).length,sk:[...G.heroes.filter(h=>h.owner===i).map(h=>h.army),...G.objs.filter(o=>o.type==='town'&&o.owner===i).map(t=>t.gar)].flat().filter(s=>s&&(s.t==='skel'||U[s.t].up==='skel')).reduce((s,x)=>s+x.n,0)}))}return r}});
  while(next<N){const k=next++;res.push(await pg.evaluate(async([k,saat,stufe,MAX,V,karte])=>{
   let a=saat>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   const rot=(k>>4)%4,HE=['Heinz vom Stein','Herzog Tassilo','Der Abt von Seeon','Wildschütz Jennerwein'];HB.reg.splice(0,4,...__reg0.slice(rot),...__reg0.slice(0,rot));window.__D=null;
   const pl=[0,1,2,3].map(i=>{const hn=HE[(i+(k>>2))%4];return {ai:true,fac:V[(i+k)%4],hero:hn,name:hn,team:i+1,diff:stufe}});
   UI.autoplay=true;closeModal();A.startWith({...(karte?{w:RSZ[karte][0],h:RSZ[karte][0]}:{map:'hinterm'}),diff:stufe,players:pl});const f=G.players.map(p=>p.f),D=window.__D={verlauf:{},aus:[null,null,null,null],boss:[null,null,null,null],skel:[0,0,0,0]};
   UI.simMaxDay=MAX;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);while(!fin&&!G.over&&G.day<MAX&&Date.now()-t1<240000)await new Promise(r=>setTimeout(r,10));
   const lebt=[0,1,2,3].filter(i=>G.objs.some(o=>o.type==='town'&&o.owner===i)||G.heroes.some(h=>h.owner===i));[0,1,2,3].forEach(i=>{if(!lebt.includes(i)&&D.aus[i]==null)D.aus[i]=G.day});window.__D=null;const ende=[0,1,2,3].map(i=>playerStr(i));
   return {k,f,rot,ende,tag:G.day,over:!!G.over,sieg:G.over&&lebt.length===1?lebt[0]:null,...D}},[k,SAAT+(KARTE?k>>2:k),STUFE,MAX,V,KARTE]));
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200)}await pg.close()}));
 require('fs').writeFileSync(process.env.AUS||'/dev/null',JSON.stringify(res));
 const m=l=>l.length?l.reduce((s,x)=>s+x,0)/l.length:NaN,z=(x,n=0)=>isNaN(x)?'-':x.toFixed(n);
 console.log(`${KARTE?'Zufallskarte '+KARTE:'Hinterm Berg'}, ${STUFE}: ${res.length} Partien, entschieden ${res.filter(r=>r.sieg!=null).length}, im Mittel Tag ${z(m(res.map(r=>r.tag)))}`);
 for(const v of V){const p=res.map(r=>[r,r.f.indexOf(v)]);
  const an=w=>TAGE.map(t=>z(m(p.filter(([r])=>r.verlauf[t]).map(([r,i])=>w(r.verlauf[t],i))))).join('/');
  console.log(nF[v].padEnd(11),'Siege',p.filter(([r,i])=>r.sieg===i).length,'+ bei offenen vorn',p.filter(([r,i])=>r.sieg==null&&r.ende[i]===Math.max(...r.ende)).length,'| Anteil an der Stärke aller in %:',an((x,i)=>100*x[i].st/Math.max(1,x.reduce((s,y)=>s+y.st,0))),'| Städte',an((x,i)=>10*x[i].stadt),'(zehntel) | Skelette',an((x,i)=>x[i].sk),'| Boss Tag',z(m(p.map(([r,i])=>r.boss[i]).filter(x=>x!=null))),'| ausgeschieden',p.filter(([r,i])=>r.aus[i]!=null).length,'Tag',z(m(p.map(([r,i])=>r.aus[i]).filter(x=>x!=null))))}
 console.log('Partien, die an Tag '+TAGE.join('/')+' noch laufen:',TAGE.map(t=>res.filter(r=>r.verlauf[t]).length).join('/'));
 console.log('FERTIG',res.length,'Partien, Seitenfehler:',fehler.length?fehler.slice(0,3):'keine','Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
