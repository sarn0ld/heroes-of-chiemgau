// Grafik-Messung wie am Handy: Chromium zeichnet über einen GPU-Prozess (SwiftShader), deshalb zeigen sich hier dieselben
// Hänger wie am Gerät – lange Bilder ohne Spielcode, weil Chrome nach dem Zeichnen auf die Grafikkarte wartet („Canvas-Bremse“).
// Ohne diese Schalter zeichnet das Test-Chromium alles in Software, die Kosten landen dann in der JS-Zeit und die Hänger fehlen.
// Immer derselbe Ablauf mit fester Zufallssaat (vergleichbar zwischen Ständen):
//   A Start (Spiel starten, gleich schieben, bis alles fertig ist)  B Laufen (Held läuft durch den Nebel)
//   C Schieben (90 Bilder)  D Zoomen (ganz heraus, schieben, wieder hinein)  E Weit (ganz herausgezoomt 120 Bilder schieben)
// Aufruf: node tools/gpu-messung.js [Läufe=3] [datei=index.html]   z. B. node tools/gpu-messung.js 3 /tmp/alt.html
// Ausgabe je Abschnitt (Median der Läufe): lange Bilder >50 ms (Anzahl/Summe/längstes), Spielcode in langen Bildern, Blockade nach dem Bild.
// Dauer: etwa 25 s je Lauf. Gemessen 12/2026: unsichtbare Minikarte malen → Schieben 23–27 lange Bilder, ohne 0–2.
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),RUNS=+process.argv[2]||3,HTML=path.resolve(process.argv[3]||path.join(ROOT,'index.html'));
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.m4a':'audio/mp4'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=p==='/index.html'?HTML:path.join(ROOT,p);
 if((f!==HTML&&!f.startsWith(ROOT))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});s.listen(0,'127.0.0.1',()=>res(s))})}
/* feste Zufallssaat: gleiche Karte, gleiche Startorte, gleicher Weg in jedem Lauf */
const SAAT=`(()=>{let a=0x2f6b4c1d;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();`;
async function lauf(b,port){
 const ctx=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:3.5,isMobile:true,hasTouch:true,serviceWorkers:'block',
  userAgent:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'});
 await ctx.addInitScript(SAAT);const pg=await ctx.newPage();const fehler=[];pg.on('pageerror',e=>fehler.push(e.message));
 await pg.goto(`http://127.0.0.1:${port}/index.html`);await pg.waitForTimeout(2500);
 const r=await pg.evaluate(async()=>{
  const F=[];let cur=null;const ch=new MessageChannel();ch.port1.onmessage=e=>{const f=F[e.data];if(f)f.post=performance.now()-f.end};
  const o=loopStep;loopStep=function(){const t=performance.now();if(cur)cur.gap=t-cur.t;try{return o()}finally{const e=performance.now();cur={t,work:e-t,end:e,z:window.__ph||''};F.push(cur);ch.port2.postMessage(F.length-1)}};
  const fr=()=>new Promise(q=>requestAnimationFrame(q));
  const ruhe=async()=>{let v=-1,n=0;for(let i=0;i<400&&n<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)n++;else n=0;v=UI.chv;await sleep(50)}};
  const pan=async(n,dx,dy)=>{for(let k=0;k<n;k++){UI.cam.x+=dx;UI.cam.y+=dy;clampCam();await fr()}};
  const out={};
  window.__ph='A';let t=performance.now();closeModal();A.startWith({map:'hh',diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'}]});closeModal();
  await sleep(300);await pan(60,6,4);await sleep(2000);await ruhe();out.tA=performance.now()-t;
  await sleep(500);const h=myHeroes()[0];h.mp=99999;const P=findPaths(h);let best=null;
  for(const [d0,d1,l0] of [[6,9,7],[4,9,5],[3,12,4]])for(let i=0;i<G.W*G.H&&best==null;i++){const x=i%G.W,y=(i/G.W)|0,d=Math.hypot(x-h.x,y-h.y);if(d>d0&&d<d1&&!objAt(i)){const st=pathTo(P,i);if(st&&st.length>=l0&&st.length<=14&&st.every(q=>!objAt(q)&&!heroAt(q)&&!guardAt(q,i)))best=i}}
  window.__ph='B';t=performance.now();if(best!=null){UI.sel=h.id;UI.path={hid:h.id,dest:best,steps:pathTo(P,best)};out.schritte=UI.path.steps.length;await A.go();await ruhe()}out.tB=performance.now()-t;
  await sleep(500);window.__ph='C';t=performance.now();await pan(90,5,3);await sleep(400);await ruhe();out.tC=performance.now()-t;
  await sleep(500);window.__ph='D';t=performance.now();for(let k=0;k<10;k++){setZoom(UI.z*0.85,200,400);await fr()}await sleep(300);await pan(40,-8,-5);for(let k=0;k<12;k++){setZoom(UI.z*1.18,200,400);await fr()}await sleep(400);await ruhe();out.tD=performance.now()-t;
  await sleep(500);setZoom(0.4,200,400);await sleep(300);await ruhe();window.__ph='E';t=performance.now();await pan(60,12,7);await pan(60,-10,8);await sleep(400);await ruhe();out.tE=performance.now()-t;window.__ph='';
  await sleep(300);
  for(const ph of ['A','B','C','D','E']){const L=F.filter(f=>f.z===ph&&f.gap!==undefined),lg=L.filter(f=>f.gap>50),s=a=>a.reduce((x,y)=>x+y,0);
   out[ph]={bilder:L.length,lang:lg.length,summe:s(lg.map(f=>f.gap)),max:Math.max(0,...L.map(f=>f.gap)),js:s(lg.map(f=>f.work)),blockade:s(L.map(f=>f.post||0))}}
  return out});
 await ctx.close();if(fehler.length)console.log('   Fehler im Spiel:',fehler.slice(0,3).join(' | '));return r}
(async()=>{
 const srv=await serve(),port=srv.address().port;
 const b=await chromium.launch({headless:true,channel:'chromium',env:{...process.env,CHROMIUM_KEEP_GL_SWITCHES:'1'},
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
 const R=[];for(let i=0;i<RUNS;i++){R.push(await lauf(b,port));process.stdout.write('.')}console.log('');
 const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},N={A:'Start',B:'Laufen',C:'Schieben',D:'Zoomen',E:'Weit'};
 console.log(`Datei ${path.relative(process.cwd(),HTML)||HTML}, ${RUNS} Läufe, Median (Schritte beim Laufen: ${med(R.map(r=>r.schritte||0))})`);
 console.log('Abschnitt   Bilder  lang>50ms  Summe lang  längstes  JS in langen  Blockade');
 for(const k of ['A','B','C','D','E']){const g=f=>Math.round(med(R.map(r=>r[k][f])));
  console.log(`${N[k].padEnd(10)} ${String(g('bilder')).padStart(7)} ${String(g('lang')).padStart(10)} ${(g('summe')+' ms').padStart(11)} ${(g('max')+' ms').padStart(9)} ${(g('js')+' ms').padStart(13)} ${(g('blockade')+' ms').padStart(9)}`)}
 await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
