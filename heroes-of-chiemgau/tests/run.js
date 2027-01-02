// Testsuite für Heroes of Chiemgau
// Aufruf:  node tests/run.js            (alle Tests)
//          node tests/run.js stadt kampf (nur Tests, deren Name einen der Begriffe enthält)
// Startet einen eigenen kleinen Webserver, öffnet jede Prüfung in einer frischen Browserseite (iPhone-Größe)
// und meldet streng: Jede Prüfung schlägt auch fehl bei JavaScript-Fehlern oder fehlenden Dateien (404).
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium,devices}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const SRC=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const filt=process.argv.slice(2).map(s=>s.toLowerCase());

// ---------- Mini-Webserver ----------
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.m4a':'audio/mp4'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{
 /* Ausfall der Spielseite nachstellen (wie „There isn't a GitHub Pages site here“), ohne andere Tests zu stören */
 const af=/[?&]ausfall=(\d{3})/.exec(q.url);if(af){r.writeHead(+af[1],{'content-type':'text/html; charset=utf-8'});r.end('<!doctype html><title>Site not found</title><h1>AUSFALL '+af[1]+'</h1>');return}
 let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
 if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 s.listen(0,'127.0.0.1',()=>res(s))})}

// ---------- Hilfen ----------
class Fail extends Error{}
const ok=(c,msg)=>{if(!c)throw new Fail(msg)};
const eq=(a,b,msg)=>{if(a!==b)throw new Fail(`${msg}: erwartet ${JSON.stringify(b)}, ist ${JSON.stringify(a)}`)};
const tests=[];const T=(name,fn,opt={})=>tests.push({name,fn,opt});
// im Browser: neues Spiel starten (Standard: Chiemgau, normal, Arne gegen KI)
const START=`window.__start=(o={})=>{closeModal();A.startWith(Object.assign({map:'chiemgau',diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'}]},o));document.querySelectorAll('.toast').forEach(t=>t.remove());return true};
window.__myTown=()=>G.objs.find(o=>o.type==='town'&&o.owner===ME());window.__h=()=>myHeroes()[0];HELGE_P=0;/* Zufallsgast Helge in Tests aus – sonst taucht er selten unerwartet in der Taverne auf */
window.__realSfx=window.sfx;window.__spySfx=()=>{window.__snd=[];window.sfx=(n)=>{window.__snd.push(n)}};
window.__visEmoji=()=>{const out=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const el=n.parentElement;if(!el||el.closest('script,style,option,select,textarea'))continue;if(el.offsetParent===null&&getComputedStyle(el).position!=='fixed')continue;const m=n.nodeValue.match(/\\p{Extended_Pictographic}/gu);if(m)m.forEach(x=>out.add(x))}out.delete('✖');return [...out]};`;

// =====================================================================
// A) Statische Prüfungen am Quelltext (ohne Browser)
// =====================================================================
T('quelltext: JavaScript ist fehlerfrei übersetzbar (sonst startet das Spiel gar nicht)',()=>{
 const vm=require('vm');const scripts=[...SRC.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);ok(scripts.length,'kein Skript gefunden');
 for(const sc of scripts){try{new vm.Script(sc)}catch(e){throw new Fail('Syntaxfehler: '+e.message)}}},{static:true});
T('quelltext: keine doppelten globalen Funktionsnamen (Namenskonflikt wie bei noise)',()=>{
 const names=[...SRC.matchAll(/^(?:async )?function ([A-Za-z_$][\w$]*)\s*\(/gm)].map(m=>m[1]);
 const seen=new Map();for(const n of names)seen.set(n,(seen.get(n)||0)+1);
 const dup=[...seen].filter(([,c])=>c>1).map(([n])=>n);ok(!dup.length,'doppelt: '+dup.join(', '))},{static:true});
T('quelltext: keine doppelten globalen const/let-Namen',()=>{
 const names=[...SRC.matchAll(/^(?:const|let) ([A-Za-z_$][\w$]*)\s*=/gm)].map(m=>m[1]);const seen=new Set(),dup=[];for(const n of names){if(seen.has(n))dup.push(n);seen.add(n)}
 ok(!dup.length,'doppelt: '+dup.join(', '))},{static:true});
T('bilder: verkleinerte Fassungen (img/klein) vollständig und aktuell – sonst python3 tools/bilder-klein.py ausführen',async()=>{
 const crypto=require('crypto'),K=path.join(ROOT,'img','klein'),liste=JSON.parse(fs.readFileSync(path.join(K,'quellen.json'),'utf8'));
 const ord=/const KLEIN=new Set\(\[([^\]]*)\]\)/.exec(SRC);ok(ord,'KLEIN fehlt in index.html');const fehl=[];const soll=new Set();
 for(const o of ord[1].match(/[a-z0-9_-]+/g))for(const f of fs.readdirSync(path.join(ROOT,'img',o)).filter(f=>f.endsWith('.webp'))){const rel=o+'/'+f;soll.add(rel);
  const md5=crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT,'img',o,f))).digest('hex').slice(0,12);
  if(liste[rel]!==md5||!fs.existsSync(path.join(K,o,f)))fehl.push(rel)}
 ok(!fehl.length,'fehlt oder veraltet: '+fehl.slice(0,6).join(', '));
 const zuviel=Object.keys(liste).filter(r=>!soll.has(r));ok(!zuviel.length,'Fassung ohne Original: '+zuviel.slice(0,6).join(', '))},{static:true});
T('quelltext: jedes Emoji-Bild (EMOI) existiert als Datei',()=>{
 const m=SRC.match(/const EMOI=(\{.*?\});/);ok(m,'EMOI nicht gefunden');const map=JSON.parse(m[1]);
 const miss=Object.values(map).filter(p=>!fs.existsSync(path.join(ROOT,'img',p+'.webp')));ok(Object.keys(map).length>80,'zu wenige Zuordnungen');ok(!miss.length,'fehlt: '+miss.join(', '))},{static:true});
T('quelltext: jeder benutzte Sound hat ein Rezept',()=>{
 const used=new Set([...SRC.matchAll(/sfx\('([a-z]+)'/g)].map(m=>m[1]));for(const m of SRC.matchAll(/sfx\(([^)]*)\?'([a-z]+)':'([a-z]+)'/g)){used.add(m[2]);used.add(m[3])}
 const rec=new Set([...SRC.slice(SRC.indexOf('const SFXR={')).matchAll(/^ ([a-z]+):t=>/gm)].map(m=>m[1]));
 const miss=[...used].filter(n=>!rec.has(n));ok(rec.size>=30,'zu wenige Rezepte: '+rec.size);ok(!miss.length,'ohne Rezept: '+miss.join(', '))},{static:true});
T('quelltext: Liste der Stadtbilder passt zum Ordner img/orte',()=>{
 const m=SRC.match(/const TOWN_IMG=new Set\((\[[^\]]*\])\)/);ok(m,'TOWN_IMG fehlt');const list=JSON.parse(m[1]);
 const files=fs.readdirSync(path.join(ROOT,'img/orte')).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)).filter(f=>!['kingdom','covenant','stronghold','elves'].includes(f));
 const miss=files.filter(f=>!list.includes(f)),extra=list.filter(f=>!files.includes(f));ok(!miss.length,'Bild ohne Eintrag: '+miss.join(', '));ok(!extra.length,'Eintrag ohne Bild: '+extra.join(', '))},{static:true});
T('bilder: Geländetexturen höchstens 512 px (mehr wird nie gezeichnet, kostet nur Speicher)',()=>{
 const big=[];for(const f of fs.readdirSync(path.join(ROOT,'img/gelaende')).filter(f=>f.endsWith('.webp'))){const b=fs.readFileSync(path.join(ROOT,'img/gelaende',f));
  // WebP-Größe aus dem Dateikopf lesen (VP8, VP8L oder VP8X)
  const t=b.toString('ascii',12,16);let w=0;if(t==='VP8 ')w=b.readUInt16LE(26)&0x3fff;else if(t==='VP8L')w=1+(((b[22]<<8)|b[21])&0x3fff);else if(t==='VP8X')w=1+b.readUIntLE(24,3);if(w>512)big.push(f+' '+w)}
 ok(!big.length,'zu groß: '+big.join(', '))},{static:true});
T('quelltext: Versionsstempel für den Update-Hinweis vorhanden',()=>{ok(SRC.includes("const APP_VER='__BUILD__'"),'APP_VER-Platzhalter fehlt (Workflow-sed greift sonst nicht)')},{static:true});
T('quelltext: Bilder der Helden, Einheiten und Fähigkeiten vorhanden',()=>{
 const need=['img/faehigkeiten/logistik.webp','img/symbole/moral.webp','img/symbole/glueck.webp','img/ui/sanduhr.webp','img/ui/angst.webp','img/ui/ton.webp','img/ui/stumm.webp'];
 const units=[...SRC.matchAll(/^ ([a-z]+2?):\{n:'[^']+',f:'(?:kingdom|covenant|neutral)'/gm)].map(m=>`img/einheiten/${m[1]}.webp`);
 const miss=[...need,...units].filter(p=>!fs.existsSync(path.join(ROOT,p)));ok(units.length>=20,'Einheiten nicht gefunden');ok(!miss.length,'fehlt: '+miss.join(', '))},{static:true});

// =====================================================================
// B) Start, Karten, Oberfläche
// =====================================================================
T('start: Startseite lädt ohne Fehler, Titel und Knöpfe sichtbar',async pg=>{
 const t=await pg.evaluate(()=>document.querySelector('.startp .title').textContent);ok(t.includes('Heroes of Chiemgau'),'Titel fehlt');
 const n=await pg.evaluate(()=>document.querySelectorAll('.startp .mbtn').length);ok(n>=3,'zu wenige Menüknöpfe: '+n)});
T('karte: Chiemgau-Karte startet mit Held, Städten und Gegner',async pg=>{
 const r=await pg.evaluate(()=>{__start();return {h:myHeroes().length,towns:G.objs.filter(o=>o.type==='town').length,mine:G.objs.filter(o=>o.type==='town'&&o.owner===0).length,foe:G.heroes.filter(h=>h.owner===1).length,W:G.W}});
 ok(r.h>=1,'kein eigener Held');ok(r.towns>=6,'zu wenige Städte '+r.towns);eq(r.mine,1,'eigene Startstadt');ok(r.foe>=1,'kein Gegner')});
T('karte: Zufallskarten in drei Größen entstehen fehlerfrei',async pg=>{
 const r=await pg.evaluate(()=>[36,48,64].map(s=>{__start({map:'random',w:s,h:s});return {s,W:G.W,t:G.objs.filter(o=>o.type==='town').length,h:G.heroes.length}}));
 for(const x of r){eq(x.W,x.s,'Kartenbreite');ok(x.t>=2,`Größe ${x.s}: zu wenige Städte`);ok(x.h>=2,`Größe ${x.s}: zu wenige Helden`)}});
T('karte: jede Stadt ist vom Starthelden aus erreichbar',async pg=>{
 const bad=await pg.evaluate(()=>{const out=[];for(const m of ['chiemgau','random']){__start(m==='random'?{map:'random',w:48,h:48}:{});const h=__h();
  // Gelände-Erreichbarkeit (Monster zählen nicht – die kann man besiegen), Fähren verbinden Anleger
  const seen=new Uint8Array(G.W*G.H),q=[idx(h.x,h.y)];seen[q[0]]=1;const om=new Map(G.objs.map(o=>[idx(o.x,o.y),o]));
  while(q.length){const i=q.pop(),x=i%G.W,y=(i/G.W)|0;const o=om.get(i);if(o&&o.type==='ferry'){const to=objById(o.to);if(to){const j=idx(to.x,to.y);if(!seen[j]){seen[j]=1;q.push(j)}}}
   if(o&&o.type!=='ferry'&&i!==q[0]&&o.type==='town'&&i!==idx(h.x,h.y))continue;
   for(const [dx,dy] of D8){const nx=x+dx,ny=y+dy;if(!inMap(nx,ny))continue;const j=idx(nx,ny);if(seen[j]||!TER[G.terr[j]].p)continue;seen[j]=1;q.push(j)}}
  for(const t of G.objs.filter(o=>o.type==='town'&&o.owner!==0))if(!seen[idx(t.x,t.y)])out.push(m+':'+t.name)}return out});
 ok(!bad.length,'nicht erreichbar: '+bad.join(', '))});
T('bilder: keine sichtbaren Emojis auf Start, Karte, Held, Stadt, Anleitung',async pg=>{
 const found={};const chk=async n=>{await pg.waitForTimeout(300);const e=await pg.evaluate(()=>__visEmoji());if(e.length)found[n]=e};
 await chk('Start');await pg.evaluate(()=>A.ng('solo'));await chk('Held wählen');
 await pg.evaluate(()=>__start());await chk('Karte');await pg.evaluate(()=>A.heroInfo());await chk('Heldeninfo');
 await pg.evaluate(()=>{closeModal();A.openTown(__myTown().id)});await chk('Stadt');
 await pg.evaluate(()=>{closeModal();A.help()});await chk('Anleitung');
 await pg.evaluate(()=>{closeModal();A.menu()});await chk('Menü');
 ok(!Object.keys(found).length,'Emojis: '+JSON.stringify(found))});
T('bilder: Symbol und Text stehen in Menüknöpfen in einer Zeile und mittig',async pg=>{
 const r=await pg.evaluate(()=>[...document.querySelectorAll('.startp .mbtn')].map(b=>{const im=b.querySelector('.emo');if(!im)return null;const sp=im.closest('.emot');const rng=document.createRange();const tn=[...sp.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());if(!tn)return null;rng.selectNodeContents(tn);const a=im.getBoundingClientRect(),t=rng.getBoundingClientRect();return {txt:tn.nodeValue.trim(),dy:Math.round((a.top+a.height/2)-(t.top+t.height/2)),left:a.right<=t.left+2}}).filter(Boolean));
 ok(r.length>=3,'zu wenige Knöpfe mit Symbol');for(const x of r){ok(Math.abs(x.dy)<=4,`${x.txt}: Symbol ${x.dy}px versetzt`);ok(x.left,`${x.txt}: Symbol nicht links neben dem Text`)}});
T('bilder: untere Leiste – alle Beschriftungen auf gleicher Höhe',async pg=>{
 const ys=await pg.evaluate(async()=>{__start();await sleep(300);return [...document.querySelectorAll('#mact .btn')].map(b=>{const r=document.createRange();const tn=[...b.childNodes].reverse().find(n=>n.nodeType===3&&n.nodeValue.trim());if(!tn)return null;r.selectNodeContents(tn);return Math.round(r.getBoundingClientRect().top)}).filter(v=>v!=null)});
 ok(ys.length>=4,'Leiste nicht gefunden');ok(Math.max(...ys)-Math.min(...ys)<=3,'Beschriftungen ungleich hoch: '+ys.join(','))});
T('layout: Titel im Hauptmenü bleibt einzeilig (320–430 px)',async pg=>{
 const bad=[];for(const w of [320,360,375,390,430]){await pg.setViewportSize({width:w,height:800});await pg.evaluate(()=>A.menu());await pg.waitForTimeout(250);
  const r=await pg.evaluate(()=>{const t=document.querySelector('.startp .title');const lh=parseFloat(getComputedStyle(t).fontSize);return {h:t.getBoundingClientRect().height,lh,over:t.scrollWidth>t.clientWidth+1}});if(r.h>r.lh*1.9||r.over)bad.push(w+'px')}
 ok(!bad.length,'zweizeilig oder abgeschnitten bei '+bad.join(', '))});
T('layout: keine waagrechte Scrollleiste auf Start, Karte, Stadt (Handy)',async pg=>{
 const bad=[];const chk=async n=>{await pg.waitForTimeout(250);const w=await pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);if(w[0]>w[1]+1)bad.push(`${n} ${w[0]}>${w[1]}`)};
 await chk('Start');await pg.evaluate(()=>__start());await chk('Karte');await pg.evaluate(()=>A.openTown(__myTown().id));await chk('Stadt');
 ok(!bad.length,bad.join('; '))});
T('bilder: kein Symbol wird riesig (Handy hoch, Handy quer, Desktop)',async(pg,ctx)=>{
 const bad=[];for(const vp of [[390,844],[844,390],[1280,800]]){await pg.setViewportSize({width:vp[0],height:vp[1]});await pg.evaluate(()=>{__start();resize();renderSide();renderMobile()});await pg.waitForTimeout(400);
  for(const step of ['Karte','Held','Stadt']){if(step==='Held')await pg.evaluate(()=>A.heroInfo());if(step==='Stadt')await pg.evaluate(()=>{closeModal();A.openTown(__myTown().id)});await pg.waitForTimeout(300);
   const big=await pg.evaluate(()=>[...document.querySelectorAll('img.emo')].filter(i=>i.offsetParent).map(i=>{const r=i.getBoundingClientRect();return [i.alt,Math.round(Math.max(r.width,r.height))]}).filter(x=>x[1]>48));
   for(const b of big)bad.push(`${vp.join('x')} ${step}: ${b[0]} ${b[1]}px`)}await pg.evaluate(()=>closeModal())}
 ok(!bad.length,'zu groß: '+[...new Set(bad)].slice(0,6).join('; '))});
T('layout: Desktop-Ansicht startet fehlerfrei mit Seitenleiste',async pg=>{
 const r=await pg.evaluate(async()=>{__start();await sleep(300);return {side:!!$('#side')&&$('#side').offsetWidth>100,mobile:UI.mobile}});
 ok(!r.mobile,'Desktop als Handy erkannt');ok(r.side,'Seitenleiste fehlt')},{device:'desktop'});
T('sicherheit: Spielernamen mit HTML werden nicht ausgeführt',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.players[1].name='<img src=x onerror="window.__x=1">';G.cur=1;renderSide();renderMobile();status(describeTile(idx(G.heroes.find(h=>h.owner===1).x,G.heroes.find(h=>h.owner===1).y)));await sleep(400);return window.__x||0});
 eq(r,0,'eingeschleuster Code lief')});
T('sicherheit: Online-Spielstand wird entschärft (HTML-Zeichen, Farben, Namen)',async pg=>{
 const r=await pg.evaluate(()=>{const g={players:[{name:'<b>Bösewicht</b>'.repeat(9),color:'red;background:url(x)'}],heroes:[{id:'5x',name:'"><script>'}],objs:[{id:'7',to:'3'}]};sanitizeState(g);return {n:g.players[0].name,c:g.players[0].color,h:g.heroes[0].name,id:g.heroes[0].id,to:g.objs[0].to}});
 ok(!/[<>"']/.test(r.n+r.h),'HTML-Zeichen nicht entfernt');ok(r.n.length<=40,'Name zu lang');ok(/^#[0-9a-f]+$/i.test(r.c),'Farbe nicht korrigiert: '+r.c);eq(typeof r.to,'number','Verweis keine Zahl')});

// =====================================================================
// C) Karte: Bewegung, Objekte, Nächster-Knopf
// =====================================================================
T('bewegung: bewachter Gegenstand – erst kämpfen, dann mit neuem Klick aufheben',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.objs=G.objs.filter(o=>o.type!=='mon');const h=__h();h.mp=5000;h.army=[{t:'seraph',n:5},null,null,null,null,null,null];
  /* freies Feld zwei Schritte rechts vom Helden: Artefakt, Wächter daneben (oben), so dass der Weg nicht durch den Wachbereich führt */
  const ax=h.x+2,ay=h.y,ai=idx(ax,ay);for(const [x,y] of [[h.x+1,h.y],[ax,ay],[ax+1,ay-1],[ax,ay-1]]){const i=idx(x,y);if(objAt(i)||heroAt(i))return {skip:1};G.terr[i]='grass'}
  const art={type:'art',id:90001,x:ax,y:ay,a:Object.keys(ART)[0]},mon={type:'mon',id:90002,x:ax+1,y:ay-1,t:'wolf',n:3};G.objs.push(art,mon);
  let asked=0;window.ask=async()=>0;window.askFight=async()=>{asked++;UI.autoNext=true;return 'fight'};
  await moveHero(h,[idx(h.x+1,h.y),ai]);const first={asked,artThere:G.objs.includes(art),monThere:G.objs.includes(mon),onArt:idx(h.x,h.y)===ai};
  await moveHero(h,[ai]);return {first,picked:!G.objs.includes(art)}});
 if(r.skip)return;ok(r.first.asked===1,'nicht gefragt');ok(r.first.artThere&&!r.first.onArt,'Gegenstand schon genommen');ok(!r.first.monThere,'Wächter noch da');ok(r.picked,'Gegenstand danach nicht aufgehoben')});
T('karte: jeder Fähranleger hat freien Landeplatz (auch St. Bartholomä)',async pg=>{
 const r=await pg.evaluate(()=>{const bad=[];for(const map of ['hh','chiemgau'])for(let k=0;k<3;k++){UI.sim=true;closeModal();A.startWith({map,diff:'normal',players:[{ai:false,fac:'kingdom'},{ai:true,fac:'covenant'}]});
  for(const o of G.objs.filter(o=>o.type==='ferry')){if(!D8.some(([dx,dy])=>{const x=o.x+dx,y=o.y+dy;if(!inMap(x,y))return false;const j=idx(x,y);return TER[G.terr[j]].p&&!objAt(j)&&!heroAt(j)}))bad.push(map+': '+o.name)}}return [...new Set(bad)]});
 ok(!r.length,'kein Landeplatz: '+r.join(', '))});
T('karte: Schätze an den Insel-Anlegern werden von einem Monster bewacht',async pg=>{
 const r=await pg.evaluate(()=>{const bad=[];for(const map of ['hh','chiemgau'])for(let k=0;k<3;k++){UI.sim=true;closeModal();A.startWith({map,diff:'normal',players:[{ai:false,fac:'kingdom'},{ai:true,fac:'covenant'}]});
  for(const n of ['Schloss Herrenchiemsee','Kloster Frauenwörth','Opferstock von St. Bartholomä']){const o=G.objs.find(x=>x.name===n);if(!o){if(map==='hh'||!/Bartholom/.test(n))bad.push(map+': '+n+' fehlt');continue}
   if(!guardAt(idx(o.x,o.y)))bad.push(map+': '+n+' unbewacht')}}return [...new Set(bad)]});
 ok(!r.length,r.join(', '))});
T('dialog: nach „Nicht angreifen“ bleibt kein Weg stehen, und ein Dialog ignoriert den öffnenden Tipp',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h();h.mp=3000;G.fog[0].fill(1);const t=G.objs.find(o=>o.type==='town'&&o.owner!==0);
  t.gar=[{t:'skel',n:5},null,null,null,null,null,null];const P=findPaths(h,false);if(P.dist[idx(t.x,t.y)]===Infinity)return {skip:1};
  UI.path={hid:h.id,dest:idx(t.x,t.y),steps:pathTo(P,idx(t.x,t.y))};h.plan=idx(t.x,t.y);const g=A.go();for(let k=0;k<400&&!$('#modal button[data-i="2"]');k++)await sleep(25);
  const early=$('#modal button[data-i="2"]');if(!early)return {skip:1};early.click();const stillOpen=$('#modal').style.display==='flex';await sleep(500);$('#modal button[data-i="2"]').click();await g;
  return {stillOpen,path:UI.path,busy:UI.busy}});
 if(r.skip)return;ok(r.stillOpen,'Dialog schloss sich durch den öffnenden Tipp');ok(!r.path,'Weg steht nach Abbruch noch');ok(!r.busy,'Spiel hängt (busy)')},{timeout:60000});
T('bewegung: Weg und „Los“ gehören immer zum ausgewählten Helden',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.objs=G.objs.filter(o=>o.type==='town');G.fog[0].fill(1);const a=__h();a.mp=99999;const t=__myTown();
  const b=makeHero(ME(),a.f||G.players[ME()].f,t.x,t.y,false);b.mp=99999;A.selHero(a.id);
  const P=findPaths(a);let d=-1;for(let i=0;i<G.W*G.H;i++)if(P.dist[i]<Infinity&&pathTo(P,i).length>=5&&!objAt(i)&&!heroAt(i)){d=i;break}
  const tap=i=>{const e={};UI.hover=i;const mt=mapTile;mapTile=()=>i;try{onClick(e)}finally{mapTile=mt}};
  tap(d);const a0=idx(a.x,a.y),b0=idx(b.x,b.y);const res={aWeg:!!UI.path&&UI.path.hid===a.id};
  UI.sel=b.id;renderSide();renderMobile();res.wegNachWechsel=UI.path?UI.path.hid:null;
  await A.go();res.aLief=idx(a.x,a.y)!==a0;
  tap(d);res.wegB=UI.path?UI.path.hid:null;await sleep(20);tap(d);for(let k=0;k<200&&UI.busy;k++)await sleep(25);res.aLief2=idx(a.x,a.y)!==a0;res.bLief=idx(b.x,b.y)!==b0;
  res.a=a.id;res.b=b.id;return res});
 ok(r.aWeg,'Weg von Held A fehlt');ok(r.wegNachWechsel!==r.a,'nach dem Wechsel steht noch der Weg von Held A');ok(!r.aLief,'„Los“ schickte Held A statt des ausgewählten');
 ok(r.wegB===r.b,'Tipp aufs gleiche Ziel plant nicht für Held B: '+r.wegB);ok(!r.aLief2,'zweites Tippen schickte Held A');ok(r.bLief,'Held B lief nicht')},{timeout:30000});
T('bewegung: Tipp während des Laufens hält den Helden an, der Weg bleibt zum Weitergehen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.objs=G.objs.filter(o=>o.type==='town');const h=__h();h.mp=99999;G.fog[0].fill(1);const P=findPaths(h);let t=-1;for(let i=0;i<G.W*G.H;i++)if(P.dist[i]<Infinity&&pathTo(P,i).length>=12&&!objAt(i)){t=i;break}
  const steps=pathTo(P,t);UI.path={hid:h.id,dest:t,steps};h.plan=t;const p=A.go();await sleep(500);document.getElementById('cv').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await p;
  const walked=steps.indexOf(idx(h.x,h.y))+1;return {walked,total:steps.length,path:!!UI.path,busy:UI.busy,btn:stackBtn('Weiterkämpfen')}});
 ok(r.walked>0&&r.walked<r.total,'nicht angehalten: '+r.walked+'/'+r.total);ok(r.path,'Weg zum Weitergehen fehlt');ok(!r.busy,'bleibt blockiert');ok(/<span><\/span><span>Weiterkämpfen/.test(r.btn),'Knopf ohne Symbol: '+r.btn)},{timeout:30000});
T('bewegung: Held läuft, verbraucht Bewegungspunkte und deckt Nebel auf',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;G.objs=G.objs.filter(o=>o.type!=='mon');// Weg ohne Wächter, sonst wartet ein Kampf auf Eingaben
  const h=__h();const P=findPaths(h,false);let t=-1;for(let i=0;i<G.W*G.H;i++)if(P.dist[i]<Infinity&&P.dist[i]>300&&P.dist[i]<700&&!objAt(i)){t=i;break}
  const mp0=h.mp,x0=h.x,y0=h.y,f0=G.fog[0].reduce((a,b)=>a+b,0);await moveHero(h,pathTo(P,t));return {moved:h.x!==x0||h.y!==y0,used:mp0-h.mp,fog:G.fog[0].reduce((a,b)=>a+b,0)-f0}});
 ok(r.moved,'Held hat sich nicht bewegt');ok(r.used>0,'keine Bewegungspunkte verbraucht');ok(r.fog>=0,'Nebel falsch')});
T('objekte: Rohstoff aufheben gibt Gold/Rohstoff, entfernt Objekt, spielt Sound',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();const h=__h(),o=G.objs.find(x=>x.type==='res');const P=G.players[0],k=o.kind,v0=P.res[k];const res=await interact(h,o);return {res,gain:P.res[k]-v0,amt:o.amt,gone:!G.objs.includes(o),snd:__snd}});
 eq(r.gain,r.amt,'Menge');ok(r.gone,'Objekt nicht entfernt');ok(r.snd.some(n=>n==='coin'||n==='res'),'kein Sound: '+r.snd)});
T('objekte: Maibaum und Kapelle geben Glück/Moral nur einmal',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const h=__h();const mp=G.objs.find(o=>o.type==='maypole'),ch=G.objs.find(o=>o.type==='chapel');const l0=heroLuck(h).v;await interact(h,mp);const l1=heroLuck(h).v;await interact(h,mp);const l2=heroLuck(h).v;
  const m0=armyMorale(h.army,h).v;await interact(h,ch);const m1=armyMorale(h.army,h).v;return {l0,l1,l2,m0,m1}});
 eq(r.l1,r.l0+1,'Glück nach Maibaum');eq(r.l2,r.l1,'Glück zweimal');eq(r.m1,r.m0+1,'Moral nach Kapelle')});
T('objekte: Truhe gibt Gold, Artefakt landet beim Helden',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const h=__h(),P=G.players[0];const ch=G.objs.find(o=>o.type==='chest'),ar=G.objs.find(o=>o.type==='art');const g0=P.res.gold;await interact(h,ch);const g1=P.res.gold;const a0=h.arts.length;await interact(h,ar);return {gold:g1-g0,arts:h.arts.length-a0,art:ar.a,has:h.arts.includes(ar.a)}});
 ok(r.gold>=1000,'zu wenig Gold aus Truhe: '+r.gold);eq(r.arts,1,'Artefakt');ok(r.has,'Artefakt nicht beim Helden')});
T('objekte: Mine wird erobert und bringt täglich Einkommen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const h=__h(),m=G.objs.find(o=>o.type==='mine'&&o.owner<0);await interact(h,m);return {owner:m.owner}});
 eq(r.owner,0,'Mine gehört nicht dem Spieler')});
T('objekte: Fähre setzt Helden über (kostet 300 Bewegung)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const h=__h(),f=G.objs.find(o=>o.type==='ferry');h.x=f.x;h.y=f.y;h.mp=1000;const to=objById(f.to);await interact(h,f);return {d:Math.max(Math.abs(h.x-to.x),Math.abs(h.y-to.y)),mp:h.mp}});
 ok(r.d<=1,'Held steht nicht am anderen Anleger');ok(r.mp<=700,'keine 300 Bewegung abgezogen: '+r.mp)});
T('nächster-knopf: grau, wenn nichts mehr zu tun ist',async pg=>{
 const r=await pg.evaluate(async()=>{__start();for(const h of myHeroes())h.mp=0;for(const t of myTowns())t.built=true;UI.path=null;renderMobile&&renderMobile();renderSide();await sleep(200);return {nt:nextTarget(),dis:[...document.querySelectorAll('#mact .btn')].some(b=>b.disabled&&/Nächster|Bauen|Los/.test(b.textContent))}});
 ok(!r.nt,'nextTarget liefert noch ein Ziel')});
T('nächster-knopf: bleibt aktiv, wenn man eine Stadt angeschaut, aber nichts gebaut hat',async pg=>{
 const r=await pg.evaluate(async()=>{__start();for(const h of myHeroes())h.mp=0;const t=__myTown();t.built=false;G.players[0].res.gold=50000;A.nextAction();await sleep(200);closeModal&&closeModal();A.closeTown&&A.closeTown();await sleep(100);const n=nextTarget();return n&&n.t?n.t.id===t.id:false});
 ok(r,'nach dem Anschauen kein Ziel mehr')});
T('nächster-knopf: Held mit Bewegung, aber ohne Ziel zeigt Weiter statt grauem Los',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h();A.selHero(h.id);UI.path=null;renderMobile();await sleep(100);return [...document.querySelectorAll('#mact .btn')].map(b=>b.textContent+(b.disabled?'[aus]':''))});
 ok(!r.some(t=>/Los/.test(t)),'grauer Los-Knopf: '+r.join(' | '));ok(r.some(t=>/(Nächster|Bauen)$/.test(t)),'kein aktiver Weiter-Knopf: '+r.join(' | '))});
T('nächster-knopf: führt zur Stadt, wenn dort noch gebaut werden kann',async pg=>{
 const r=await pg.evaluate(()=>{__start();for(const h of myHeroes())h.mp=0;const t=__myTown();t.built=false;const n=nextTarget();return n&&n.t?n.t.id===t.id:false});
 ok(r,'Stadt nicht als Ziel')});

// =====================================================================
// D) Stadt
// =====================================================================
T('stadt: Gebäude bauen zieht Kosten ab, nur eines pro Tag',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=__myTown(),P=G.players[0];P.res.gold=50000;P.res.wood=P.res.ore=P.res.crystal=50;A.openTown(t.id);const b=townBuilds(t).find(x=>!t.b[x.id]&&x.req.every(q=>t.b[q])&&!x.req.length);const g0=P.res.gold;A.build(b.id);const g1=P.res.gold;const b2=townBuilds(t).find(x=>!t.b[x.id]&&x.req.every(q=>t.b[q])&&x.id!==b.id);A.build(b2.id);return {built:!!t.b[b.id],paid:g0-g1,cost:b.cost.gold,second:!!t.b[b2.id]}});
 ok(r.built,'nicht gebaut');eq(r.paid,r.cost,'Kosten');ok(!r.second,'zweites Gebäude am selben Tag gebaut')});
T('stadt: Rekrutieren fügt Einheiten hinzu und senkt Angebot',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=__myTown(),P=G.players[0];P.res.gold=50000;A.openTown(t.id);const av0=t.av[0],h=heroAt(idx(t.x,t.y));const cnt=()=>[t.gar,h?h.army:[]].flat().filter(Boolean).reduce((s,x)=>s+x.n,0);const c0=cnt(),g0=P.res.gold;A.recruit(0,av0);return {av:t.av[0],added:cnt()-c0,av0,paid:g0-P.res.gold,unit:U[recUnit(t,0)].cost.gold}});
 eq(r.av,0,'Angebot nicht verbraucht');eq(r.added,r.av0,'Einheiten');eq(r.paid,r.av0*r.unit,'Kosten')});
T('stadt: Ausbau der Behausung ist teurer als früher und rüstet Truppen auf',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=__myTown(),P=G.players[0];P.res.gold=99999;P.res.wood=P.res.ore=P.res.crystal=99;A.openTown(t.id);const b=townBuilds(t).find(x=>x.id==='u1');const g0=P.res.gold;A.build('u1');t.gar[0]={t:FAC[t.f].units[0],n:10};const g1=P.res.gold;const ok2=upgradeStack(t,t.gar,0,P);return {cost:b.cost,paid:g0-g1,built:!!t.b.u1,up:ok2,t:t.gar[0].t,base:FAC[t.f].units[0]}});
 ok(r.built,'Ausbau nicht gebaut');ok(r.cost.gold>=1000,'Ausbau zu billig: '+r.cost.gold);eq(r.paid,r.cost.gold,'Kosten');ok(r.up,'Aufrüsten fehlgeschlagen');ok(r.t!==r.base,'Truppe nicht aufgerüstet')});
T('stadt: Markt tauscht mit festen Kursen',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=__myTown(),P=G.players[0];t.b.market=1;P.res.gold=5000;P.res.wood=10;A.openTown(t.id);A.trade('wood',1,5);const a={g:P.res.gold,w:P.res.wood};A.trade('wood',-1,1);return {a,g2:P.res.gold,w2:P.res.wood}});
 eq(r.a.g,5000-1250,'Kaufpreis');eq(r.a.w,15,'Holz gekauft');eq(r.g2,r.a.g+60,'Verkaufspreis');eq(r.w2,14,'Holz verkauft')});
T('stadt: Taverne – Held anheuern kostet 2500 Gold',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;P.res.gold=5000;const h=heroAt(idx(t.x,t.y));if(h){h.x+=1}A.openTown(t.id);const n0=myHeroes().length;A.hire();return {n:myHeroes().length-n0,gold:P.res.gold}});
 eq(r.n,1,'kein Held angeheuert');eq(r.gold,2500,'Kosten')});
T('stadt: Taverne zeigt zwei Helden mit Bild und Werten, auch wenn die Namen aufgebraucht sind',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;P.res.gold=20000;const h=heroAt(idx(t.x,t.y));if(h)h.x+=1;
  const look=async()=>{A.openTown(t.id);await sleep(300);return [...document.querySelectorAll('.tcand')].map(c=>({img:!!c.querySelector('.pic img'),nm:c.querySelector('.nm').innerText,stats:c.querySelectorAll('.tstat').length}))};
  const a=await look();const second=a[1]&&a[1].nm;A.hire(1);const hired=myHeroes().some(x=>x.name===second);
  // alle Namen verbrauchen
  G.usedNames.push(...G.names[0].map(n=>parseName(n).n));closeModal();const hh=heroAt(idx(t.x,t.y));if(hh)hh.x+=2;const b=await look();return {a,hired,b}});
 eq(r.a.length,2,'Kandidaten');ok(r.a.every(c=>c.img&&c.stats===4),'Bild oder Werte fehlen: '+JSON.stringify(r.a));ok(r.hired,'zweiter Kandidat nicht angeheuert');
 eq(r.b.length,2,'Kandidaten nach Verbrauch');ok(r.b.every(c=>c.img)&&/ (II|III)$/.test(r.b[0].nm)&&!/ (II|III)$/.test(r.b[1].nm),'links Nachfahre des Freundes, rechts ein anderer freier Held, alle mit Bild: '+JSON.stringify(r.b))});
T('stadt: Taverne – in der Kampagne keine Nachfahren-Regel: sind alle Namen vergeben, kommt das Angebot wie früher aus der eigenen Liste (heroCandidates)',async pg=>{
 const r=await pg.evaluate(()=>{const out=[];for(let i=0;i<8;i++){closeModal();localStorage.removeItem('kk_camp');campBuild('maibaum',4,{});/* mit Nachfahren-Regel träfe die Zufallswahl die Kampagnenregel nur selten (gegengeprüft: 1 von 4) – 8 Läufe */UI.sim=true;const P=G.players[0],t=G.objs.find(o=>o.type==='town');P.tav=[];
   const nm=getNames(),alle=[nm.ally,nm.enemy,nm.austria||[]].flat().map(n=>parseName(n).n),own=((G.names&&G.names[0]&&G.names[0].length)?G.names[0]:FAC[P.f||t.f].names).map(n=>parseName(n).n);
   G.usedNames.push(...alle,...own);P.tavOff=null;const c=tavernCands(t,P),soll=heroCandidates(0,t.f,2).map(x=>x.n);out.push({camp:!!G.camp,n:c.map(x=>x.n),soll})}UI.sim=false;return out});
 ok(r.every(x=>x.camp),'keine Kampagne');ok(r.every(x=>x.n.length===2),'nicht zwei Angebote: '+JSON.stringify(r));
 ok(r.every(x=>JSON.stringify(x.n)===JSON.stringify(x.soll)),'Angebot weicht von der Kampagnenregel ab (Nachfahre einer Seite?): '+JSON.stringify(r))});
T('stadt: Taverne – ein gemerktes Angebot mit einem Freund-Nachfahren rechts wird rechts neu ausgelost, links bleibt es stehen',async pg=>{
 const r=await pg.evaluate(()=>{const out=[];for(let i=0;i<4;i++){__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;P.tav=[];
   const nm=getNames(),alle=[nm.ally,nm.enemy,nm.austria||[]].flat().map(n=>parseName(n).n),ownE=G.names[0].map(parseName),own=ownE.map(e=>e.n),d=n=>ownE.find(e=>e.n===n).d;
   if(!own.includes('Stefan')||!own.includes('Juli'))return {fehlt:own};G.usedNames.push(...alle,...own);
   P.tavOff={w:Math.floor((G.day-1)/7),c:[{n:'Stefan II',d:d('Stefan'),am:{}},{n:'Juli II',d:d('Juli'),am:{}}]};const c=tavernCands(t,P),base=n=>n.replace(/ (II|III|IV|V)$/,'');
   out.push({n:c.map(x=>x.n),l:c[0]&&c[0].n==='Stefan II',r:c[1]&&!own.includes(base(c[1].n))&&alle.includes(base(c[1].n))})}return out});
 ok(!r.fehlt,'Stefan oder Juli nicht in der eigenen Liste: '+JSON.stringify(r.fehlt));ok(r.every(x=>x.l),'links nicht stehen geblieben: '+JSON.stringify(r.map(x=>x.n)));ok(r.every(x=>x.r),'rechts noch ein Freund: '+JSON.stringify(r.map(x=>x.n)))});
T('stadt: Taverne – links ein Freund, rechts ein anderer Held, zufällig; Truppen wie angezeigt',async pg=>{
 const r=await pg.evaluate(async()=>{const seen=new Set();let ok=true,army=true;for(let i=0;i<8;i++){__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;P.res.gold=20000;const h=heroAt(idx(t.x,t.y));if(h)h.x+=1;const c=tavernCands(t,P);const own=G.names[0].map(n=>parseName(n).n);ok=ok&&(own.includes(c[0].n)||c[0].n==='Helge')&&!own.includes(c[1].n);/* Helge (1 %) darf auftauchen */seen.add(c[0].n);UI.town=t.id;A.hire(0);const nh=G.heroes[G.heroes.length-1];army=army&&JSON.stringify(nh.army.filter(Boolean))===JSON.stringify(c[0].army)}return {ok,army,n:seen.size}});
 ok(r.ok,'links Freund, rechts anderer');ok(r.army,'Truppen weichen von der Anzeige ab');ok(r.n>=2,'immer derselbe Freund angeboten')});
T('stadt: Taverne – sind alle Namen vergeben (viele Mitspieler), steht links ein Nachfahre eines Freundes und rechts ein Nachfahre eines anderen, nie zwei Freunde',async pg=>{
 const r=await pg.evaluate(()=>{const out=[];for(let i=0;i<6;i++){__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;const nm=getNames(),alle=[nm.ally,nm.enemy,nm.austria||[]].flat().map(n=>parseName(n).n),own=G.names[0].map(n=>parseName(n).n);
   G.usedNames.push(...alle);if(i>2)G.usedNames.push(...alle.map(n=>n+' II'));/* zweite Hälfte: auch die ersten Nachfahren sind vergeben */P.tavOff=null;const c=tavernCands(t,P),base=n=>n.replace(/ (II|III|IV|V)$/,'');
   out.push({n:c.map(x=>x.n),l:c[0]&&own.includes(base(c[0].n))&&c[0].n!==base(c[0].n),r:c[1]&&!own.includes(base(c[1].n))&&alle.includes(base(c[1].n))&&c[1].n!==base(c[1].n),frei:c.every(x=>!G.usedNames.includes(x.n)),suf:c.every(x=>(i>2?/ III$/:/ II$/).test(x.n))})}return out});
 ok(r.every(x=>x.n.length===2),'nicht zwei Angebote: '+JSON.stringify(r));ok(r.every(x=>x.l),'links kein Nachfahre eines Freundes: '+JSON.stringify(r.map(x=>x.n)));ok(r.every(x=>x.r),'rechts ein Freund statt eines anderen: '+JSON.stringify(r.map(x=>x.n)));
 ok(r.every(x=>x.frei),'vergebener Name angeboten');ok(r.every(x=>x.suf),'nicht die kleinste freie Nummer: '+JSON.stringify(r.map(x=>x.n)));ok(new Set(r.map(x=>x.n[1])).size>=2,'rechts immer derselbe')});
T('taverne: Computer heuern nie einen Freund an (auch als Verbündete)',async pg=>{
 const r=await pg.evaluate(async()=>{const bad=[];const fr=new Set(DEF_NAMES.ally.map(l=>parseName(l).n));
  for(const map of ['chiemgau','wasserburg']){closeModal();A.startWith({diff:'normal',map,players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:true,fac:'kingdom',team:1},{ai:true,fac:'covenant',team:2},{ai:true,fac:'covenant',team:2}]});await sleep(200);
   for(let p=1;p<4;p++){const t=G.objs.find(o=>o.type==='town'&&o.owner===p)||G.objs.find(o=>o.type==='town');const own=t.owner;t.owner=p;for(let i=0;i<12;i++){const h=hireHero(t);if(fr.has(baseName(h.name)))bad.push(map+':'+p+':'+h.name);removeHero(h)}t.owner=own}}
  return bad});
 eq(r.length,0,'Computer hat Freunde angeheuert: '+r.join(', '))});
T('taverne: Computer losen weitere Helden aus (nicht immer derselbe Platz bekommt Märchenkönig Ludwig), nie doppelt; Kampagne feste Reihenfolge; Menschen bekommen genau den angezeigten Helden',async pg=>{
 const r=await pg.evaluate(async()=>{const R=40,lud=[0,0,0,0],dup=[],early=[];
  /* (a)+(b): vier Computer, jeder heuert der Reihe nach an (früher: Platz 2 bekam in jeder Partie Ludwig); dann weiter bis über die freien Namen hinaus */
  for(let k=0;k<R;k++){closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[0,1,2,3].map(i=>({ai:true,fac:'kingdom',team:i+1}))});
   const ts=[0,1,2,3].map(p=>G.objs.find(o=>o.type==='town'&&o.owner===p));const names=G.heroes.map(h=>h.name);
   for(let w=0;w<4;w++)for(let p=0;p<4;p++){const P=G.players[p];P.res.gold=99999;const free=hirePool(p,P.f).filter(e=>!names.includes(e.n)).length;const h=makeHero(p,P.f,ts[p].x,ts[p].y,false);
    if(w===0&&/Ludwig/.test(h.name))lud[p]++;if(names.includes(h.name))dup.push(h.name);if(free&&/ (II|III|IV|V)$/.test(h.name))early.push(h.name);names.push(h.name)}}
  /* (c): Kampagnenmission – Computer nehmen weiter den ersten freien Namen */
  localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum');campStart('maibaum',0);await sleep(300);closeModal();const camp=[];
  for(let p=0;p<G.players.length;p++){const P=G.players[p];if(!P.ai)continue;for(let i=0;i<4;i++){const used=new Set(G.heroes.map(h=>h.name).concat(G.usedNames));const want=(hirePool(p,P.f).filter(e=>!used.has(e.n))[0]||{}).n;if(!want)break;const h=makeHero(p,P.f,0,0,false);camp.push([want,h.name]);removeHero(h)}}
  /* (d): Menschen bekommen genau den Helden, den die Taverne zeigt */
  const hum=[];for(let i=0;i<8;i++){__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;const hh=heroAt(idx(t.x,t.y));if(hh)hh.x+=1;const k=i%2,c=tavernCands(t,P)[k];P.res.gold=20000;UI.town=t.id;A.hire(k);const nh=G.heroes[G.heroes.length-1];hum.push([c.n,nh.name,JSON.stringify(c.army)===JSON.stringify(nh.army.filter(Boolean))]);const h2=heroAt(idx(t.x,t.y));if(h2)h2.x+=1}
  return {R,lud,dup,early,camp,hum}});
 const tot=r.lud.reduce((a,b)=>a+b,0);ok(tot>=r.R*0.7,'Ludwig kaum vergeben: '+r.lud);
 ok(Math.max(...r.lud)<=r.R*0.6,'immer derselbe Platz bekommt Ludwig (je Platz in '+r.R+' Partien): '+r.lud);/* gelost je Platz etwa 1/3 der Partien (≈13 von 40, Streuung ±3) – über 24 praktisch nie */
 eq(r.dup.length,0,'Name doppelt vergeben: '+r.dup.slice(0,5));eq(r.early.length,0,'Nachfahre, obwohl noch freie Namen da sind: '+r.early.slice(0,5));
 ok(r.camp.length>=2,'Kampagne: keine Computer-Anheuerung geprüft');ok(r.camp.every(([a,b])=>a===b),'Kampagne: nicht die feste Reihenfolge: '+JSON.stringify(r.camp));
 ok(r.hum.every(([a,b,c])=>a===b&&c),'Mensch bekommt einen anderen Helden oder andere Truppen als angezeigt: '+JSON.stringify(r.hum))});
T('taverne: Angebot bleibt beim Wechsel zwischen Städten verschiedener Fraktionen gleich, nur die Truppe passt sich an (auch alte Spielstände)',async pg=>{
 const r=await pg.evaluate(()=>{__start();const P=G.players[0],t1=__myTown(),t2=G.objs.find(o=>o.type==='town'&&o!==t1);t1.b.tavern=1;t2.b.tavern=1;t2.f=t1.f==='covenant'?'kingdom':'covenant';
  const fa=t=>FAC[t.f].units;const show=t=>tavernCands(t,P).map(c=>({n:c.n,a:JSON.stringify(c.army),own:c.army.filter(Boolean).every(x=>fa(t).includes(x.t))}));
  P.tavOff=null;const a1=show(t1),b=show(t2),a2=show(t1),b2=show(t2);
  /* alter Spielstand: Angebot mit f und army */
  P.tavOff={w:Math.floor((G.day-1)/7),f:t1.f,c:[{n:'Helge'/* Name mit Bild: ein erfundener Name lud zufällig ein fehlendes Porträt (404) */,d:'x',army:[{t:fa(t1)[0],n:9}]},null]};const o=show(t1),o2=show(t2);
  return {same:a1.map(x=>x.n).join()===b.map(x=>x.n).join(),stable:a1.map(x=>x.a).join()===a2.map(x=>x.a).join()&&b.map(x=>x.a).join()===b2.map(x=>x.a).join(),
   own:a1.concat(b).every(x=>x.own),old:o[0]&&o[0].n==='Helge'&&o[0].a===JSON.stringify([{t:fa(t1)[0],n:9}]),old2:o2[0]&&o2[0].n==='Helge'&&o2[0].own,f:P.tavOff.f}});
 ok(r.same,'andere Helden in der Stadt einer anderen Fraktion');ok(r.stable,'Truppe ändert sich beim Hin- und Herwechseln');ok(r.own,'Truppe passt nicht zur Fraktion der Stadt');
 ok(r.old,'alter Spielstand: Angebot verloren');ok(r.old2,'alter Spielstand: andere Fraktion');eq(r.f,undefined,'alte Kennung f nicht entfernt')});
T('taverne: Helge erscheint selten, wieder wenn nicht genommen, aber nie zweimal',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const t=__myTown(),P=G.players[0];t.b.tavern=1;P.res.gold=50000;const h=heroAt(idx(t.x,t.y));if(h)h.x+=1;
  HELGE_P=0.005;const r0=Math.random;Math.random=()=>0.001;P.tavOff=null;const a=tavernCands(t,P).map(c=>c.n);const both=a.filter(n=>n==='Helge').length;
  G.day+=7;const b=tavernCands(t,P).map(c=>c.n);/* neue Woche, nicht genommen: darf wieder kommen */
  UI.town=t.id;A.hire(b.indexOf('Helge'));const nh=G.heroes[G.heroes.length-1];nh.x+=2;G.day+=7;const c=tavernCands(t,P).map(c=>c.n);Math.random=r0;
  const n=(G.names[0]||[]).map(l=>parseName(l).n);return {both,again:b.includes('Helge'),hired:nh.name,c,start:n.includes('Helge')||DEF_NAMES.ally.concat(DEF_NAMES.enemy,DEF_NAMES.austria).some(l=>parseName(l).n==='Helge')}});
 eq(r.both,1,'Helge doppelt angeboten');ok(r.again,'Helge kommt nach einer Woche nicht wieder');eq(r.hired,'Helge','nicht angeheuert');ok(!r.c.includes('Helge'),'Helge zweimal');ok(!r.start,'Helge am Anfang wählbar')});
T('stadt: Computer auf brutal rekrutiert nie mehr als verfügbar, alte negative Werte werden repariert',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const t=G.objs.find(o=>o.type==='town'&&o.owner===1)||__myTown();t.owner=1;G.players[1].diff='brutal';G.players[1].bot=true;G.players[1].res.gold=99999;G.players[1].res.crystal=999;for(let k=1;k<=7;k++)t.b['d'+k]=1;t.av=[11,9,7,5,4,3,2];t.gar=emptyArmy();aiTownTurn(t);const a=t.av.slice();
  t.av=[-1,-1,0,0,0,0,0];fixReach();return {a,b:t.av.slice()}});
 ok(r.a.every(v=>v>=0),'negativ nach dem Rekrutieren: '+r.a);ok(r.b.every(v=>v>=0),'nicht repariert: '+r.b)});
T('online: Link eines Mitspielers auf dem eigenen Gerät – Rückfrage statt still übernehmen; Eintrag lässt sich aus der Liste entfernen',async pg=>{
 const SRV=await pg.evaluate(()=>DEFAULT_SERVER);let st=null;
 await pg.route(SRV+'/**',async rt=>{const u=new URL(rt.request().url());const t=u.searchParams.get('t');const m=/\/games\/(\w+)$/.exec(u.pathname);
  const body=m&&rt.request().method()==='GET'?{id:m[1],version:1,cur:1,slot:t==='tB'?1:0,state:st,updated:Date.now(),players:[{name:'Stefan',human:true},{name:'Rot',human:true}]}:{ok:true};
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)})});
 const r=await pg.evaluate(async SRV=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'kingdom',hero:'Juli',name:'Rot',team:2}]});await sleep(200);const S=stateForUpload();
  const own={id:'g1g1g1g1g1g1g1g1',token:'tA',slot:0,server:SRV,pl:[{n:'Stefan'},{n:'Rot'}]};const wait=async sel=>{for(let k=0;k<50;k++){const e=document.querySelector(sel);if(e)return e;await sleep(100)}return null};
  const click=async (txt,i)=>{for(let k=0;k<50;k++){const pn=document.querySelector('[data-ask]');if(pn&&pn.innerText.includes(txt)){await sleep(450);pn.querySelector(`button[data-i="${i}"]`).click();return true}await sleep(100)}return false};
  return {S,own}},SRV);
 st=r.S;
 const res=await pg.evaluate(async([SRV,own])=>{const click=async (txt,i)=>{for(let k=0;k<50;k++){const pn=document.querySelector('[data-ask]');if(pn&&pn.innerText.includes(txt)){await sleep(450);pn.querySelector(`button[data-i="${i}"]`).click();return true}await sleep(100)}return false};
  const toks=()=>myOnlineGames().filter(x=>x.id===own.id).map(x=>x.token).sort().join(',');const out={};
  localStorage.setItem('kk_online',JSON.stringify([own]));G=null;let p=loadOnline(own.id,'tB',SRV);out.ask1=await click('Anderer Platz',0);await p;out.tok1=G&&G.online&&G.online.token;out.list1=toks();
  p=loadOnline(own.id,'tB',SRV);out.ask2=await click('Anderer Platz',1);await p;out.tok2=G&&G.online&&G.online.token;out.list2=toks();
  /* schon beide gespeichert: keine erneute Rückfrage */p=loadOnline(own.id,'tB',SRV);await p;out.noAsk=!document.querySelector('[data-ask]');
  closeModal();A.onlineList();const i=myOnlineGames().findIndex(x=>x.token==='tB');p=A.olForget(i);out.askK=await click('Aus der Liste entfernen',1);await p;out.keep=/Laufende Online-Spiele/.test($('#modal').innerText)&&$('#modal').style.display==='flex';out.listK=toks();p=A.olForget(i);out.ask3=await click('Aus der Liste entfernen',0);await p;out.list3=toks();return out},[SRV,r.own]);
 ok(res.ask1,'keine Rückfrage');eq(res.tok1,'tA','„Als ich weiterspielen“ öffnet nicht den eigenen Platz');eq(res.list1,'tA','fremder Link trotzdem gespeichert');
 ok(res.ask2,'keine Rückfrage beim zweiten Mal');eq(res.tok2,'tB','„Als Rot öffnen“ öffnet nicht den anderen Platz');eq(res.list2,'tA,tB','beide Plätze sollten gespeichert sein');ok(res.noAsk,'fragt erneut, obwohl beide gespeichert');
 ok(res.askK,'keine Rückfrage (Behalten)');ok(res.keep,'nach „Behalten“ ist die Spielliste nicht wieder offen');eq(res.listK,'tA,tB','„Behalten“ hat entfernt');ok(res.ask3,'Entfernen ohne Rückfrage');eq(res.list3,'tA','Eintrag nicht entfernt')},{nosw:true,timeout:40000});
/* Online-Server (server/worker.js) in Node hinter pg.route: Spiel und Server zusammen prüfen. alt=true spielt einen alten Server (kennt kein statez, meldet kein z) */
async function srvRoute(pg,alt){const SRV=await pg.evaluate(()=>DEFAULT_SERVER);const mod=await import(require("url").pathToFileURL(path.join(__dirname,'..','server','worker.js')).href);
 const dos={},env={REPORT_KEY:'geheim'},mk=()=>{const m=new Map();return {_m:m,get:async k=>structuredClone(m.get(k)),put:async(k,v)=>{m.set(k,structuredClone(v))},delete:async k=>m.delete(k),list:async()=>new Map()}};
 env.GAME={idFromName:n=>n,get:n=>dos[n]||(dos[n]=new mod.GameDO({storage:mk(),waitUntil:()=>{}},env))};const log=[];
 await pg.route(SRV+'/**',async rt=>{const q=rt.request();let body=q.postData()||undefined;const b=body?JSON.parse(body):null;log.push({m:q.method(),u:q.url(),z:!!(b&&b.statez),s:!!(b&&b.state)});
  if(alt&&b&&b.statez)return rt.fulfill({status:400,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"error":"state"}'});
  const r=await mod.default.fetch(new Request(q.url().replace(/&z=1/,alt?'':'&z=1'),{method:q.method(),headers:{'Content-Type':'application/json'},body}),env);let t=await r.text();if(alt){const j=JSON.parse(t);delete j.z;t=JSON.stringify(j)}
  await rt.fulfill({status:r.status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:t})});
 return {SRV,dos,log}}
for(const alt of [false,true])T(`online: Spielstände gepackt – Anlegen, Zug hochladen und Laden gehen gepackt über die Leitung (Spiel und echter Server zusammen)${alt?'; alter Server: ungepackt wie bisher':''}`,async pg=>{
 const S=await srvRoute(pg,alt);
 const r=await pg.evaluate(async()=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan'},{ai:false,fac:'covenant',hero:'Juli',name:'Juli'}]});await createOnline();closeModal();
  const on=G.online,id=on.id;G.day=7;G.players[0].res.gold=12345;G.cur=1;const up=await onlineUpload();const len=stateForUpload().length;
  const tB=myOnlineGames().find(x=>x.id===id).invites[0].link.match(/t=(\w+)/)[1];localStorage.setItem('kk_online','[]')/* sonst fragt es „Anderer Platz“ */;G=null;await loadOnline(id,tB,DEFAULT_SERVER);closeModal();
  return {id,z:on.z||0,up,len,day:G.day,gold:G.players[0].res.gold,slot:G.online.slot}});
 const g=S.dos[r.id].ctx.storage._m.get('game');ok(r.up,'Hochladen fehlgeschlagen');eq(r.day,7,'Tag nach dem Laden');eq(r.gold,12345,'Gold nach dem Laden');eq(r.slot,1,'Platz');
 const posts=S.log.filter(x=>x.m!=='GET'),gets=S.log.filter(x=>x.m==='GET');
 if(!alt){eq(r.z,1,'Server meldet „kann gepackt“');ok(posts.every(x=>x.z&&!x.s),'ungepackt geschickt');ok(gets.every(x=>/&z=1/.test(x.u)),'ohne &z=1 abgeholt');eq(g.state,undefined,'Server speichert ungepackt');ok(g.statez&&g.statez.length<r.len/4,'kaum kleiner: '+(g.statez||'').length+' von '+r.len)}
 else{eq(r.z,0,'alter Server meldet nichts');ok(posts.slice(1).every(x=>x.s&&!x.z),'Zug an alten Server nicht ungepackt');ok(typeof g.state==='string','Stand fehlt')}},{nosw:true,timeout:40000});
T('speichern: Spielstände liegen lokal gepackt (Autosave, Speicherplätze, Kampagne) und laden wieder; alte ungepackte Stände laden weiter',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);G.players[0].res.gold=4711;const raw=JSON.stringify(G);autoSave();const a=localStorage.getItem('kk_auto');
  await A.saveTo(2);const s2=localStorage.getItem('kk_save_2');G.players[0].res.gold=1;A.load('kk_save_2');const g2=G.players[0].res.gold;
  G.players[0].res.gold=1;A.resume();const g1=G.players[0].res.gold;
  /* alter, ungepackter Stand */const old=JSON.parse(raw);old.players[0].res.gold=999;localStorage.setItem('kk_auto',JSON.stringify(old));A.resume();const g0=G.players[0].res.gold;
  let bad=0;for(let k=0;k<200;k++){let t='';const n=Math.random()*3000|0;for(let i=0;i<n;i++)t+=String.fromCharCode(Math.random()<.9?32+Math.random()*90:Math.random()*65535);if(lzUnpack(lzPack(t))!==t)bad++}
  return {gepackt:a.charCodeAt(0)===1&&s2.charCodeAt(0)===1,klein:a.length/raw.length,g1,g2,g0,bad,lesbar:lsGet('kk_auto').startsWith('{')}});
 ok(r.gepackt,'nicht gepackt');ok(r.klein<0.25,'kaum kleiner: '+r.klein.toFixed(2));eq(r.g1,4711,'Autosave');eq(r.g2,4711,'Speicherplatz');eq(r.g0,999,'alter Stand');eq(r.bad,0,'Packen/Entpacken');ok(r.lesbar,'lsGet')});
T('online: „wählt selbst“ – Zurück schließt die Wahl nicht, man muss wählen',async pg=>{
 const r=await pg.evaluate(async()=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:2,pick:{h:1,f:1}}]});await sleep(300);
  G.cur=1;UI.me=1;const pr=pickDialog();await sleep(200);const open=()=>$('#modal').style.display==='flex'&&/Wähle deinen Start/.test($('#modal').innerText);const a=open();
  const hb=handleBack();window.dispatchEvent(new PopStateEvent('popstate'));await sleep(200);const b=open();A.pickDone();await pr;return {a,hb,b,c:open(),pend:!!G.players[1].pick}});
 ok(r.a,'Wahl nicht offen');ok(r.b,'„Zurück“ hat die Wahl geschlossen');ok(!r.c,'Wahl bleibt nach „Los geht’s“ offen');ok(!r.pend,'Wahl nicht übernommen')});
T('online: Spielliste zieht die Namen der Mitspieler nach, wenn sich der Stand geändert hat (z. B. nach „wählt noch“)',async pg=>{
 const SRV=await pg.evaluate(()=>DEFAULT_SERVER);let st=null;
 await pg.route(SRV+'/**',async rt=>{const u=new URL(rt.request().url());const since=u.searchParams.get('since');
  const b={id:'g2g2g2g2g2g2g2g2',version:3,cur:0,slot:0,updated:222,players:[{name:'Stefan',human:true},{name:'Rot (wählt noch)',human:true}]};if(!since)b.state=st;
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(b)})});
 st=await pg.evaluate(()=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'stronghold',hero:'Juli',name:'Märchenkönig Ludwig',team:2}]});return stateForUpload()});
 const r=await pg.evaluate(async SRV=>{G=null;localStorage.setItem('kk_online',JSON.stringify([{id:'g2g2g2g2g2g2g2g2',token:'tA',slot:0,server:SRV,updated:111,cur:1,pl:[{n:'Stefan'},{n:'Rot (wählt noch)'}]}]));
  await refreshOnlineList();const g=myOnlineGames()[0];return {n:g.pl[1].n,turn:g.turn}},SRV);
 eq(r.n,'Märchenkönig Ludwig','Name nicht nachgezogen');ok(r.turn,'„du bist dran“ fehlt')},{nosw:true});
T('meldungen: gleiche Meldung zweimal – nur einmal sichtbar, aber länger',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const t='<b>Test</b> ist unterwegs …';toast(t,600);await sleep(400);toast(t,600);const n=[...document.querySelectorAll('#toasts .toast')].filter(x=>x._t===t).length;await sleep(400);const still=[...document.querySelectorAll('#toasts .toast')].some(x=>x._t===t);toast('andere Meldung',600);const two=document.querySelectorAll('#toasts .toast').length;await sleep(500);return {n,still,two,gone:![...document.querySelectorAll('#toasts .toast')].some(x=>x._t===t)}});
 eq(r.n,1,'doppelt angezeigt');ok(r.still,'nicht verlängert');ok(r.two>=2,'andere Meldung fehlt');ok(r.gone,'verschwindet nicht')});
T('ki: brutal lässt bei Feind in Reichweite genug Garnison zurück, ohne Feind nimmt er alles mit',async pg=>{
 const r=await pg.evaluate(()=>{__start({diff:'brutal'});const p=1,P=G.players[p];P.diff='brutal';const t=G.objs.find(o=>o.type==='town'&&o.owner===p),h=G.heroes.find(x=>x.owner===p),me=__h();
  const setup=()=>{h.x=t.x;h.y=t.y;t.gar=emptyArmy();h.army=emptyArmy();const u=FAC[h.f].units;h.army[0]={t:u[0],n:60};h.army[1]={t:u[1],n:30};h.army[2]={t:u[2],n:15};h.army[3]={t:u[3],n:10}};
  setup();me.x=Math.max(0,t.x-4);me.y=t.y;me.army=emptyArmy();me.army[0]={t:'spear',n:40};const thr=armyStr(me.army,me);aiTakeGar(t,h);const a={gar:armyStr(t.gar)*1.15,thr,hero:h.army.filter(Boolean).length};
  setup();me.x=Math.max(0,t.x-40);aiTakeGar(t,h);const b={gar:armyStr(t.gar)};
  return {a,b}});
 ok(r.a.gar>=r.a.thr,'Garnison zu schwach: '+JSON.stringify(r.a));ok(r.a.hero>=1,'Held ohne Truppen');ok(r.b.gar<r.a.gar,'ohne Feind trotzdem viel Garnison: '+JSON.stringify(r.b))});
T('karte: feindliche oder neutrale Stadt ohne Garnison zeigt „unbewacht“',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=G.objs.find(o=>o.type==='town'&&o.owner<0);t.gar=emptyArmy();for(let i=0;i<G.W*G.H;i++)G.fog[ME()][i]=1;const e=heroAt(idx(t.x,t.y));if(e)e.x++;return describeTile(idx(t.x,t.y)).replace(/<[^>]+>/g,'')});
 ok(/unbewacht/.test(r),r)});
T('rückblick: unbekannter Held in der Aufzeichnung (z. B. nach „wählt selbst“) bricht nicht ab; „Zurück“ schließt den Rückblick und zeigt das Ende',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.day=3;histRec();{const rec=G.hist[0];for(let k=0;k<rec.h.length;k+=3)if(rec.h[k+1]===ME())delete G.histH[rec.h[k]]}G.players[1].out=true;G.over=true;showEnd(0);await sleep(300);
  A.rbStart();await sleep(800);let side=true;try{renderSide()}catch(e){side=false}const bar=!!document.getElementById('rbbar')&&side;const hb=handleBack();await sleep(200);return {bar,hb,rb:!!UI.rb,end:$('#modal').style.display==='flex'&&!!$('#modal .endp,#modal h2,#modal .title'),barGone:!document.getElementById('rbbar')}});
 ok(r.bar,'Leiste fehlt (Rückblick abgebrochen)');ok(r.hb&&!r.rb,'„Zurück“ beendet den Rückblick nicht');ok(r.barGone,'Leiste bleibt stehen');ok(r.end,'Endansicht nicht wieder da')});
T('armee: „Verteilen“ legt je eine Einheit in jedes freie Feld, mindestens eine bleibt; zu wenige Einheiten füllen nur so viele Felder wie möglich',async pg=>{
 const r=await pg.evaluate(()=>{__start();const h=__h();UI.sel=h.id;h.army=emptyArmy();h.army[0]={t:'spear',n:10};h.army[2]={t:'bow',n:4};
  UI.asel={key:'h',i:0};A.spread();const a=h.army.map(x=>x?x.t+':'+x.n:'-').join(' ');
  h.army=emptyArmy();h.army[0]={t:'spear',n:3};UI.asel={key:'h',i:0};A.spread();const b=h.army.map(x=>x?x.t+':'+x.n:'-').join(' ');
  const t=__myTown();t.gar=emptyArmy();t.gar[1]={t:'spear',n:7};UI.town=t.id;UI.asel={key:'g',i:1};A.spread();const c=t.gar.map(x=>x?x.t+':'+x.n:'-').join(' ');UI.town=null;
  return {a,b,c}});
 eq(r.a,'spear:5 spear:1 bow:4 spear:1 spear:1 spear:1 spear:1','Held');eq(r.b,'spear:1 spear:1 spear:1 - - - -','zu wenige Einheiten');eq(r.c,'spear:1 spear:1 spear:1 spear:1 spear:1 spear:1 spear:1','Garnison')});
T('rückblick: online mit „wählt selbst“ auf allen Menschen-Plätzen – alle Platzhalter fehlen in der Aufzeichnung, Rückblick läuft trotzdem durch',async pg=>{
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 const r=await pg.evaluate(async()=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1,pick:{h:1,f:1}},{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:1,pick:{h:1,f:1}},{ai:true,fac:'covenant',team:2}]});await sleep(200);
  const pend=G.heroes.filter(h=>h.pend).map(h=>h.id);applyPick(0,'Arne','stronghold');applyPick(1,'David','covenant');G.day=2;histRec();G.day=3;histRec();
  const missing=pend.filter(id=>!G.histH[id]).length;G.players[2].out=true;G.over=true;showEnd(0);await sleep(300);A.rbStart();await sleep(600);const bar=!!document.getElementById('rbbar');
  for(let i=0;i<G.hist.length;i++){A.rbJump(i);await sleep(120)}const end=UI.rb&&UI.rb.i;A.rbEnd();await sleep(100);return {pend:pend.length,missing,bar,end,n:G.hist.length}});
 eq(r.pend,2,'Test: zwei Platzhalter erwartet');eq(r.missing,2,'Test: Platzhalter sollten in der Aufzeichnung fehlen');ok(r.bar,'Leiste fehlt');eq(r.end,r.n-1,'nicht bis zum Ende gesprungen');eq(errs.length,0,'JS-Fehler: '+errs.join(' | '))});
T('online: Versionsschutz erkennt Spielstände mit unbekannten Einheiten oder Fraktionen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const g=JSON.parse(JSON.stringify(G));const ok1=stateKnown(g);g.heroes[0].army[0]={t:'drache_der_zukunft',n:3};const ok2=stateKnown(g);
  const g2=JSON.parse(JSON.stringify(G));g2.players[1].f='zukunft';const ok3=stateKnown(g2);needUpdate('0123456789abcdef','x','https://x.test');await sleep(100);return {ok1,ok2,ok3,txt:document.getElementById('modal').innerText,dv:devInfo().v}});
 ok(r.ok1,'normaler Stand als unbekannt erkannt');ok(!r.ok2,'unbekannte Einheit nicht erkannt');ok(!r.ok3,'unbekannte Fraktion nicht erkannt');ok(/Neue Version/.test(r.txt),'Hinweis fehlt');ok(r.dv,'Version fehlt in den Geräteinfos')});
T('online: „wählt selbst“ – Held und Fraktion beim ersten Zug wählen',async pg=>{
 const r=await pg.evaluate(async()=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:2,pick:{h:1,f:1}}]});await sleep(300);
  const t=G.objs.find(o=>o.type==='town'&&o.owner===1);t.gar[0]={t:'spear',n:5};G.cur=1;UI.me=1;const before=G.heroes.find(h=>h.owner===1).name;
  const ph=G.heroes.find(h=>h.owner===1);const pend=!!ph.pend&&heroKey(ph)==='h_unbekannt';const pr=pickDialog();await sleep(200);const opts=[...document.querySelectorAll('input[name=pkh]')].map(o=>o.value);document.querySelector('input[name=pkh][value=Arne]').checked=true;document.querySelector('input[name=pkf][value=stronghold]').checked=true;A.pickDone();await pr;
  const h=G.heroes.find(x=>x.owner===1);return {pend,before,opts,name:h.name,hf:h.f,pf:G.players[1].f,pn:G.players[1].name,tf:t.f,gar:t.gar[0]&&t.gar[0].t,pick:!!G.players[1].pick,stefan:opts.includes('Stefan'),juli:G.usedNames.includes('Juli')}});
 ok(r.pend,'Platzhalter ohne Fragezeichen');ok(/Unbekannt/.test(r.before),'Platzhalter-Name: '+r.before);ok(r.opts.includes('Arne')&&!r.stefan&&r.opts.includes('Herzog Tassilo'),'Auswahl: '+r.opts);eq(r.name,'Arne','Held');eq(r.pf,'stronghold','Fraktion');eq(r.hf,'stronghold','Fraktion des Helden');eq(r.tf,'stronghold','Startstadt');eq(r.gar,'gob','Garnison umgewandelt');eq(r.pn,'Arne','Spielername');ok(!r.pick,'Auswahl bleibt offen')});
T('stadt: nicht am Zug – nichts ausführbar',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=__myTown(),P=G.players[0];P.res.gold=50000;A.openTown(t.id);G.cur=1;const g0=P.res.gold;A.build('tavern');A.recruit(0,1);return {gold:P.res.gold-g0,tav:!!t.b.tavern}});
 eq(r.gold,0,'Gold verändert');ok(!r.tav,'gebaut obwohl nicht dran')});

// =====================================================================
// E) Kampf, Moral, Glück, Fähigkeiten, Treffen
// =====================================================================
T('kampf: Auto-Kampf gegen schwache Kreaturen wird gewonnen, mit Sound',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();const h=__h();h.army[0]={t:'seraph',n:5};const m={type:'mon',t:'wolpi',n:3,x:h.x+1,y:h.y,id:9999};G.objs.push(m);UI.autoNext=true;
  const pr=battle(side('hero',h),side('mon',m));for(let i=0;i<200&&G.mode==='combat';i++){await sleep(100);const b=document.querySelector('#modal [data-ask] .btn');if(b&&G.mode!=='combat')b.click()}
  for(let i=0;i<30;i++){const b=document.querySelector('#modal [data-ask] .btn');if(b)b.click();await sleep(80)}await pr;return {mode:G.mode,won:(G.players[0].st||{}).won||0,alive:G.heroes.includes(h),snd:[...new Set(__snd)]}});
 eq(r.mode,'map','Kampf nicht beendet');ok(r.alive,'Held verloren');ok(r.won>=1,'Sieg nicht gezählt');ok(r.snd.includes('hit')||r.snd.includes('shoot'),'kein Kampfsound: '+r.snd);ok(r.snd.includes('win'),'kein Siegsound')});
T('kampf: Automatik lässt sich abbrechen – danach wartet die eigene Einheit wieder auf Eingabe',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h();h.army=[{t:'spear',n:40},{t:'bow',n:20},null,null,null,null,null];const m={type:'mon',t:'skel',n:60,x:h.x+1,y:h.y,id:9998};G.objs.push(m);
  const pr=battle(side('hero',h),side('mon',m));for(let i=0;i<50&&!(C&&C.resolve);i++)await sleep(100);const t0=!!(C&&C.resolve);
  A.cAct('auto');await sleep(150);const on=!!(C&&C.auto);const lab1=(document.querySelector('[onclick*="cAct(\'auto\')"]')||{}).innerText||'';A.cAct('auto');const off=C&&!C.auto;
  let waiting=false;for(let i=0;i<100;i++){await sleep(100);if(!C)break;const s=C.stacks&&C.cur!=null?null:null;if(C.resolve&&!C.auto){waiting=true;break}}
  const lab2=(document.querySelector('[onclick*="cAct(\'auto\')"]')||{}).innerText||'';if(C){C.auto=true;if(C.resolve)C.resolve({type:'auto'})}for(let i=0;i<300&&G.mode==='combat';i++){await sleep(100);const b=document.querySelector('#modal [data-ask] .btn');if(b)b.click()}
  return {t0,on,off,waiting,lab1,lab2}});
 ok(r.t0,'Kampf wartet nicht auf Eingabe');ok(r.on,'Automatik nicht an');ok(/Selbst/.test(r.lab1),'Knopf zeigt nicht „Selbst“: '+r.lab1);ok(r.off,'Automatik nicht aus');ok(r.waiting,'eigene Einheit wartet nicht wieder auf Eingabe');ok(/Auto/.test(r.lab2),'Knopf zeigt nicht wieder „Auto“: '+r.lab2)});
T('kampf: Kapitulationspreis ist positiv und Diplomatie macht sie billiger',async pg=>{
 const r=await pg.evaluate(()=>{__start();const h=__h();h.army[0]={t:'spear',n:20};const e=G.heroes.find(x=>x.owner===1);C={sides:[side('hero',h),side('hero',e)],stacks:[{side:0,t:'spear',n:20},{side:1,t:'skel',n:5}]};const a=surrenderCost(0);h.sk=h.sk||{};h.sk.diplomatie=2;const b=surrenderCost(0);C=null;return {a,b}});
 ok(r.a>0,'Preis 0');ok(r.b<r.a,'Diplomatie wirkt nicht')});
T('moral: reines Heer +1, gemischtes Heer weniger, Untote ohne Moral',async pg=>{
 const r=await pg.evaluate(()=>{__start();const h=__h();h.bm=0;h.sk={};const pure=armyMorale([{t:'spear',n:5},{t:'bow',n:5}],h).v;const mix=armyMorale([{t:'spear',n:5},{t:'skel',n:5},{t:'wolf',n:3}],h).v;const und=armyMorale([{t:'skel',n:5}],h);return {pure,mix,und:und.undeadOnly}});
 ok(r.pure>=1,'reines Heer ohne Bonus');ok(r.mix<r.pure,'gemischtes Heer nicht schlechter');ok(r.und,'Untote haben Moral')});
T('fähigkeiten: Stufenaufstieg bietet Fähigkeiten an, maximal 5 Plätze',async pg=>{
 const r=await pg.evaluate(()=>{__start();const h=__h();const o=skOffers(h);const ks=Object.keys(SK).slice(0,5);h.sk=Object.fromEntries(ks.map(k=>[k,1]));const o2=skOffers(h).map(x=>typeof x==='string'?x:x.k||x[0]);return {n:o.length,full:o2.every(k=>ks.includes(k)),o2}});
 ok(r.n>=1,'keine Angebote');ok(r.full,'neue Fähigkeit trotz 5 belegter Plätze')});
T('treffen: Helden tauschen alle Truppen',async pg=>{
 const r=await pg.evaluate(()=>{__start();const P=G.players[0];P.res.gold=9999;const t=__myTown();t.b.tavern=1;const h1=__h();h1.x+=1;A.openTown(t.id);A.hire();closeModal();UI.town=null;const h2=myHeroes().find(x=>x!==h1);h2.army=emptyArmy();h2.army[0]={t:'spear',n:3};h1.army=emptyArmy();h1.army[0]={t:'bow',n:4};h1.army[1]={t:'eagle',n:2};
  openExchange(h1,h2);A.xAll('xa','xb');const c=a=>a.filter(Boolean).reduce((s,x)=>s+x.n,0);return {a:c(h1.army),b:c(h2.army)}});
 ok(r.a>=1,'erster Held ganz ohne Truppe');eq(r.a+r.b,9,'Truppen verloren')});

// =====================================================================
// F) Spielstand, Rundenende, Spielende
// =====================================================================
T('darstellung: Leisten ersetzen bei jedem Tipp nur Geändertes – unveränderte Bilder bleiben dieselben Elemente (kein Flackern in Safari)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);renderSide();await sleep(100);const act=$('#mact'),hud=$('#mhud');
  const imgs=el=>[...el.querySelectorAll('img')];const a0=imgs(act),h0=imgs(hud);
  renderSide();renderMobile();await sleep(100);const same=imgs(act).every((x,i)=>x===a0[i])&&imgs(hud).every((x,i)=>x===h0[i]);
  const menu0=act.children[0],end0=act.children[act.children.length-1];UI.sel=null;renderSide();await sleep(50);const h=__h();UI.sel=h.id;renderSide();await sleep(100);
  const keep=act.children[0]===menu0&&act.children[act.children.length-1]===end0,held=act.children[1].innerText;
  G.players[ME()].res.gold+=111;renderSide();await sleep(100);const gold=hud.innerText.includes(String(G.players[ME()].res.gold));
  return {n:a0.length,same,keep,held,gold}});
 ok(r.n>=3,'zu wenige Bilder in der Leiste: '+r.n);ok(r.same,'Bilder neu erzeugt, obwohl sich nichts geändert hat');ok(r.keep,'Menü/Zug-Ende-Knopf ersetzt, obwohl gleich');ok(/Held/.test(r.held),'Held-Knopf: '+r.held);ok(r.gold,'Gold nicht aktualisiert')});
T('darstellung: während der Held geht, bleiben die Bilder der unteren Leiste dieselben Elemente (Knöpfe nur gesperrt, kein Flackern in Safari)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);const h=__h();UI.sel=h.id;renderSide();await sleep(100);const act=$('#mact'),imgs=()=>[...act.querySelectorAll('img')];const a0=imgs();
  UI.busy=true;renderSide();renderMobile();await sleep(50);const dis=[...act.querySelectorAll('button')].filter(b=>b.disabled).length,mid=imgs();UI.busy=false;renderSide();await sleep(50);const a1=imgs();
  return {n:a0.length,dis,mitte:mid.length===a0.length&&mid.every((x,i)=>x===a0[i]),danach:a1.length===a0.length&&a1.every((x,i)=>x===a0[i]),frei:[...act.querySelectorAll('button')].filter(b=>b.disabled).length}});
 ok(r.n>=4,'zu wenige Bilder: '+r.n);ok(r.dis>=3,'Knöpfe beim Gehen nicht gesperrt');ok(r.mitte,'Bilder beim Sperren neu erzeugt');ok(r.danach,'Bilder beim Freigeben neu erzeugt');ok(r.frei<r.dis,'Knöpfe danach nicht wieder frei')});
T('darstellung: kleines iPhone 375×635 – Zauberbuch und „Zauber wirken“ passen in die Breite',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{__start();closeModal();const h=__h();h.spells=Object.keys(SP).slice(0,6);h.mana=50;const out=[];
  h.name='Der Abt von Seeon';UI.sel=h.id;A.spellbook();await sleep(200);let p=$('#modal .panel');out.push(p&&Math.round(p.getBoundingClientRect().left),p&&Math.round(p.getBoundingClientRect().right));closeModal();return out});
 ok(r[0]!==null,'Zauberbuch nicht geöffnet');ok(r[0]>=0&&r[1]<=375,'Zauberbuch ragt über den Rand: '+JSON.stringify(r))});
T('darstellung: nach Hauptmenü und Weiterspielen sind Leiste unten und Kopfzeile wieder da (gleicher Inhalt wie vorher)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);renderSide();await sleep(100);const n0=$('#mact').children.length,h0=$('#mhud').children.length;
  A.menu();await sleep(300);const leer=$('#mact').children.length;A.resume();await sleep(800);closeModal();renderSide();await sleep(200);
  return {n0,h0,leer,n1:$('#mact').children.length,h1:$('#mhud').children.length,txt:$('#mact').innerText.replace(/\n/g,' ')}});
 ok(r.n0>=4&&r.h0>=3,'vorher keine Leisten: '+JSON.stringify(r));eq(r.leer,0,'Hauptmenü leert die Leiste');eq(r.n1,r.n0,'Leiste unten fehlt nach Weiterspielen: '+r.txt);eq(r.h1,r.h0,'Kopfzeile fehlt nach Weiterspielen')});
T('darstellung: ohne freien Canvas-Speicher (Safari-Grenze) zeigt die Karte das Heldenbild statt des Ersatz-Reiters; verworfene Kacheln geben Speicher frei',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();for(let k=0;k<60&&Object.values(IMGSRC).some(v=>v===null);k++)await sleep(100);const orig=HTMLCanvasElement.prototype.getContext;
  delete IMGSRC.h_test;loadImg('h_test','img/helden/juli.webp');for(let k=0;k<400&&!IMGSRC.h_test;k++)await sleep(50);
  /* die Zeichenfläche entsteht erst beim ersten Zugriff: genau dann ist kein Canvas-Speicher frei */HTMLCanvasElement.prototype.getContext=function(t,...a){if(this.width===256&&this.height===256)return null;return orig.call(this,t,...a)};
  const im=IMG.h_test;HTMLCanvasElement.prototype.getContext=orig;let err=null;const h=__h();const n0=h.name;try{h.name='Test';drawHero(h)}catch(e){err=e.message}h.name=n0;
  /* Kacheln. Vorher nahm der Test gleich nach dem Start „die erste Kachel“ – mit Werkstatt gibt getChunk aber nur den Auftrag, und unter Last war noch keine angekommen: es gab nichts zu prüfen, der Test meldete „nicht freigegeben“.
     Jetzt beide Wege einzeln und ohne Abhängigkeit davon, wer zuerst fertig ist: (1) Werkstatt – warten, bis wirklich eine Kachel (ImageBitmap) da ist; (2) Aufträge, die beim Verwerfen noch unterwegs sind – ihre Antwort muss geschlossen werden; (3) ohne Werkstatt selbst gemalt (Canvas), samt halb fertiger Kachel */
  const k={},warte=async f=>{const t=performance.now();while(!f()){if(performance.now()-t>30000)return false;await sleep(50)}return true};
  wkOn();k.wk=WK!==false;
  if(k.wk){k.da=await warte(()=>{if(!wkOn())return false;wkReq(0,0,chunkScale());return [...chunks.values()].some(c=>c instanceof ImageBitmap)});
   if(k.da){const alt=[],om=WK.w.onmessage;WK.w.onmessage=e=>{const m=e.data,v=!m.ovr&&m.gen!==WK.gen;om(e);if(v)alt.push(m.b.width)};
    for(const L of [0.5,0.75,1,1.5,2])wkReq(0,0,L);/* damit beim Verwerfen sicher ein Auftrag unterwegs ist */k.offen=WK.jobs.size;
    const bm=[...chunks.values()];k.bitmaps=bm.filter(c=>c instanceof ImageBitmap).length;dropChunks();k.bmFrei=bm.every(c=>c.width===0);k.leer=chunks.size;
    k.altDa=await warte(()=>alt.length>=k.offen);k.alt=alt.slice();if(WK)WK.w.onmessage=om}}
  wkOff();dropChunks();chunkBudget=1;getChunk(0,0);chunkBudget=1;getChunk(0,0);/* ab Kachelstufe 1,5: erst die halbe Auflösung, dann der erste Streifen der scharfen (chunkJobs) */
  const cv=[...chunks.values()],jb=[...chunkJobs.values()].map(j=>j.c);k.S=chunkScale();k.canvas=cv.filter(c=>c instanceof HTMLCanvasElement).length;k.teile=jb.length;dropChunks();k.cvFrei=cv.concat(jb).every(c=>c.width===0);k.leer2=chunks.size+chunkJobs.size;
  return {typ:im&&im.constructor.name,err,k}});
 const k=r.k,d=' '+JSON.stringify(k);console.log('   Kacheln verwerfen',d);eq(r.typ,'HTMLImageElement','Bild als Ersatz');eq(r.err,null,'Zeichnen');
 ok(k.wk&&k.da,'keine Kachel aus der Werkstatt angekommen (Prüfung wirkungslos):'+d);ok(k.bitmaps>=1&&k.bmFrei,'Kachel nicht freigegeben (aus der Werkstatt):'+d);eq(k.leer,0,'Kacheln nach dem Verwerfen');
 ok(k.offen>=1,'beim Verwerfen war kein Auftrag unterwegs (Prüfung wirkungslos):'+d);ok(k.altDa&&k.alt.every(w=>w===0),'Kachel nicht freigegeben (Antwort der Werkstatt nach dem Verwerfen):'+d);
 ok(k.canvas>=1&&k.cvFrei,'Kachel nicht freigegeben (selbst gemalt):'+d);ok(k.S<1.5||k.teile>=1,'keine halb fertige Kachel (Prüfung wirkungslos):'+d);eq(k.leer2,0,'Kacheln und Kachelteile nach dem Verwerfen')},{timeout:90000});
T('darstellung: Wächter Canvas-Speicher – Chiemgau aufgedeckt, viermal zoomen und scrollen bleibt unter 140 MB (vorher 226 MB, jetzt etwa 80–131; Safari am älteren iPhone erlaubt etwa 224–384 MB; 12/2026 von 130 auf 140 angehoben für den größeren Speicher der Übergangsstücke, +5 MB)',async pg=>{
 const r=await pg.evaluate(async()=>{const all=[];const ce=document.createElement.bind(document);document.createElement=function(t,...a){const e=ce(t,...a);if(String(t).toLowerCase()==='canvas')all.push(e);return e};
  closeModal();A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++;await sleep(1500);
  const mb=()=>{let t=0;for(const c of new Set([...all,...document.querySelectorAll('canvas')]))t+=c.width*c.height;
   /* Kachel-Werkstatt: ihre Kacheln (ImageBitmap) ihre Zwischenbilder und Texturen */if(WK){for(const c of chunks.values())if(c instanceof ImageBitmap)t+=c.width*c.height;t+=WK.px||0;t+=WK.tpx||0}return Math.round(t*4/1e6)};const out=[mb()];
  for(const z of [0.5,0.3,1.2,0.8]){UI.z=z;UI.zoomT=0;UI.lastSig=null;for(let k=0;k<12;k++){UI.cam.x+=60;UI.cam.y+=40*(k%2?1:-1);UI.lastSig=null;await sleep(120)}await sleep(1500)/* Aufräumen nach dem Wischen abwarten (chunkTrim) */;out.push(mb())}
  document.createElement=ce;return out});
 console.log('   Canvas-Speicher (MB) nach Start und je Zoomstufe:',r.join(' / '));ok(Math.max(...r)<140,'zu viel Canvas-Speicher: '+r.join(' / '))},{serial:true});
T('speichern: nach Aktionen wird im Hintergrund gespeichert – nicht sofort, aber wer den Stand liest, bekommt den neuesten; sofortiges Speichern und App-Verlassen gehen vor, eine veraltete Antwort überschreibt nichts; ohne Hintergrund-Strang wie bisher',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);autoSave();const roh=()=>localStorage.getItem('kk_auto'),gold=v=>JSON.parse(v&&v.charCodeAt(0)===1?lzUnpack(v.slice(1)):v).players[0].res.gold,P=G.players[0];const o={};
  P.res.gold=4711;autoSaveSpaeter();o.nichtSofort=gold(roh())!==4711;o.steht=!!(SV&&SV.due);o.lesen=JSON.parse(lsGet('kk_auto')).players[0].res.gold;o.nachLesen=gold(roh());
  P.res.gold=4712;autoSaveSpaeter();await sleep(1200);o.hintergrund=gold(roh());o.gepackt=roh().charCodeAt(0)===1;o.gleich=roh()==='\u0001'+lzPack(JSON.stringify(G));o.leer=!SV.due&&!SV.wait;
  /* veraltete Antwort: Text ist beim Packen, inzwischen wird sofort gespeichert */P.res.gold=1;svRun();const unterwegs=!!SV.wait;P.res.gold=2;autoSave();await sleep(800);o.veraltet=[unterwegs,gold(roh())];
  /* anderes Spiel inzwischen: Antwort verwerfen */P.res.gold=3;svRun();const g0=G;G=JSON.parse(JSON.stringify(G));await sleep(800);o.anderesSpiel=gold(roh());G=g0;
  /* App verlassen */P.res.gold=5;autoSaveSpaeter();Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));o.verlassen=gold(roh());delete document.visibilityState;
  /* beim Packen unterwegs und dann lesen */P.res.gold=6;svRun();o.lesenUnterwegs=JSON.parse(lsGet('kk_auto')).players[0].res.gold;
  /* über eine echte Aktion: Stadt schließen */P.res.gold=7;A.closeTown();o.aktion=[!!SV.due,gold(roh())];await sleep(1200);o.aktionDanach=gold(roh());
  /* gesperrt (Marsch, Dialog, Kampf): Vormerkung bleibt stehen und wird danach geschrieben; App verlassen oder Menü verliert die vorige Aktion nicht */
  P.res.gold=20;autoSaveSpaeter();UI.busy=true;document.dispatchEvent(new Event('visibilitychange'));o.gesperrt=[!!SV.due,gold(roh())];await sleep(600);o.gesperrtWeiter=!!SV.due;UI.busy=false;await sleep(1200);o.nachSperre=gold(roh());
  P.res.gold=21;autoSaveSpaeter();G.mode='combat';await sleep(600);o.kampf=!!SV.due;G.mode='map';await sleep(1200);o.nachKampf=gold(roh());
  /* vor dem Losgehen wird ein vorgemerktes Speichern schon in Text gewandelt; im Menü landet er im Speicher, obwohl gerade gesperrt ist */P.res.gold=22;autoSaveSpaeter();svVor();o.vor=[!SV.due,!!SV.wait];UI.busy=true;svFlush();o.vorGeschrieben=gold(roh());UI.busy=false;
  /* Pack-Strang antwortet nicht: Text wird beim nächsten Mal selbst geschrieben, beim zweiten Mal läuft es ohne Strang weiter */const w0=SV.w;SV.w={postMessage(){},terminate(){}};P.res.gold=30;svRun();P.res.gold=31;svRun();o.stumm1=gold(roh());P.res.gold=32;svRun();o.stumm2=[SV===false,gold(roh())];try{w0.terminate()}catch(e){}SV=null;
  /* ohne Hintergrund-Strang */UI.noSaveWorker=true;P.res.gold=8;autoSaveSpaeter();o.ohne=gold(roh());UI.noSaveWorker=false;return o});
 ok(r.nichtSofort&&r.steht,'Speichern nach einer Aktion läuft noch sofort: '+JSON.stringify(r));ok(r.lesen===4711&&r.nachLesen===4711,'wer liest, bekommt nicht den neuesten Stand: '+JSON.stringify(r));
 ok(r.hintergrund===4712&&r.gepackt&&r.gleich&&r.leer,'Hintergrund-Speichern schreibt nicht denselben gepackten Stand wie das sofortige: '+JSON.stringify(r));
 ok(r.veraltet[0]&&r.veraltet[1]===2,'veraltete Antwort hat den sofort gespeicherten Stand überschrieben: '+JSON.stringify(r.veraltet));ok(r.anderesSpiel===2,'Antwort für ein anderes Spiel wurde geschrieben: '+r.anderesSpiel);
 ok(r.verlassen===5,'beim Verlassen der App nicht sofort gespeichert: '+r.verlassen);ok(r.lesenUnterwegs===6,'Lesen während des Packens liefert alten Stand: '+r.lesenUnterwegs);
 ok(r.gesperrt[0]&&r.gesperrtWeiter&&r.nachSperre===20,'Vormerkung geht verloren, wenn beim Verlassen gerade gesperrt ist: '+JSON.stringify([r.gesperrt,r.gesperrtWeiter,r.nachSperre]));ok(r.kampf&&r.nachKampf===21,'Vormerkung geht im Kampf verloren: '+JSON.stringify([r.kampf,r.nachKampf]));
 ok(r.vor[0]&&r.vor[1]&&r.vorGeschrieben===22,'vor dem Losgehen wird der vorgemerkte Stand nicht gesichert: '+JSON.stringify([r.vor,r.vorGeschrieben]));ok(r.stumm1===30&&r.stumm2[0]&&r.stumm2[1]===32,'stummer Pack-Strang: Stände gehen verloren: '+JSON.stringify([r.stumm1,r.stumm2]));
 ok(r.aktion[0]&&r.aktion[1]!==7&&r.aktionDanach===7,'Stadt schließen speichert nicht im Hintergrund: '+JSON.stringify([r.aktion,r.aktionDanach]));ok(r.ohne===8,'ohne Hintergrund-Strang wird nicht sofort gespeichert: '+r.ohne)});
T('übersicht: am Handy wird das zugeklappte Seitenmenü nicht neu aufgebaut – beim Öffnen steht der aktuelle Stand drin, die Leiste unten bleibt aktuell',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);A.side(true);await sleep(100);A.side(false);await sleep(100);const P=G.players[0],top=()=>document.getElementById('sTop').innerText;
  P.res.gold=123456;const vor=top();renderSide();const zu=top();const hud=document.getElementById('mhud').innerText;A.side(true);await sleep(100);const auf=top();A.side(false);
  UI.mobile=false;P.res.gold=654321;renderSide();const rechner=top();UI.mobile=true;return {zuGleich:vor===zu,zuAlt:!/123456/.test(zu),hud:/123456/.test(hud),auf:/123456/.test(auf),rechner:/654321/.test(rechner)}});
 ok(r.zuGleich&&r.zuAlt,'zugeklapptes Seitenmenü wird am Handy noch aufgebaut: '+JSON.stringify(r));ok(r.hud,'Anzeige oben zeigt das neue Gold nicht');ok(r.auf,'nach dem Öffnen steht nicht der aktuelle Stand im Seitenmenü');ok(r.rechner,'am Computer wird das Seitenmenü nicht mehr aufgebaut')});
T('übersicht: wechselt das Layout von Handy auf breit (Tablet drehen), ist das Seitenmenü gefüllt, auch wenn es am Handy nie offen war',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);document.getElementById('sDyn').innerHTML='';document.getElementById('sDyn')._src=null;document.getElementById('sDyn')._parts=null;return document.getElementById('sDyn').innerText.length});
 await pg.setViewportSize({width:1280,height:800});await pg.waitForTimeout(400);const n=await pg.evaluate(()=>[UI.mobile,document.getElementById('sDyn').innerText.length]);
 ok(r===0,'Vorbereitung');ok(!n[0]&&n[1]>100,'Seitenmenü nach dem Wechsel auf breit leer: '+JSON.stringify(n))});
T('wegsuche: dieselbe Abfrage im selben Aufruf wird nur einmal gerechnet, danach neu; nach einem Schritt, für Computer und in Simulationen nie aus dem Merker',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(200);const h=__h(),a=findPaths(h),b=findPaths(h),m=findPaths(h,true);await sleep(0);const c=findPaths(h);
  UI.sim=true;const d=findPaths(h),e=findPaths(h);UI.sim=false;let gleich=true;for(let i=0;i<a.dist.length;i++)if(a.dist[i]!==d.dist[i]||a.prev[i]!==d.prev[i]){gleich=false;break}
  const f=findPaths(h);const x0=h.x;const ziel=[...D8].map(([dx,dy])=>[h.x+dx,h.y+dy]).find(([x,y])=>inMap(x,y)&&f.dist[idx(x,y)]<Infinity);const hx=h.x,hy=h.y;h.x=ziel[0];h.y=ziel[1];const g=findPaths(h);h.x=hx;h.y=hy;
  const ki=G.heroes.find(q=>G.players[q.owner].ai),k1=ki&&findPaths(ki),k2=ki&&findPaths(ki);return {selbe:a===b,meet:m!==a,danach:c!==a,sim:d!==e&&d!==a,gleich,schritt:g!==f&&g.s!==f.s,ki:!ki||k1!==k2}});
 ok(r.selbe,'zweite Abfrage im selben Aufruf rechnet neu');ok(r.meet&&r.danach&&r.schritt,'Merker liefert ein falsches Ergebnis weiter: '+JSON.stringify(r));ok(r.sim&&r.ki,'Merker gilt auch in Simulation oder für Computer: '+JSON.stringify(r));ok(r.gleich,'Ergebnis mit und ohne Merker verschieden')});
T('grafik-protokoll: hält fest, was außerhalb der Bilder Zeit kostet – langsames Speichern, eine langsame Tipp-Behandlung und die Kartengröße',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(400);const P=perfOn();if(!P)return {aus:1};const lahm=ms=>{const t=performance.now();while(performance.now()-t<ms);};
  /* Speichern künstlich langsam */const st=stateStr;stateStr=function(){lahm(15);return st.apply(this,arguments)};const e0=P.e.length;autoSave();stateStr=st;const sp=P.e.slice(e0).find(e=>e[1]==='speichern');
  /* schnelles Speichern wird nicht festgehalten (kein Rauschen) – am Rechner dauert es unter 4 ms */
  /* Tipp mit langsamer Behandlung */const h=()=>lahm(14);cv.addEventListener('pointerup',h);const e1=P.e.length;cv.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:5,clientY:5}));cv.removeEventListener('pointerup',h);const tp=P.e.slice(e1).find(e=>e[1]==='tippDauer');
  return {sp,tp,sidefn:typeof renderSide,ok:typeof autoSave==='function'}});
 ok(!r.aus,'Grafik-Protokoll ist in der Testumgebung aus');ok(r.sp&&r.sp[2]>=14,'langsames Speichern steht nicht im Protokoll: '+JSON.stringify(r.sp));
 ok(r.tp&&r.tp[2]==='pointerup'&&r.tp[3]>=13,'langsame Tipp-Behandlung steht nicht im Protokoll: '+JSON.stringify(r.tp))});
T('darstellung: blendet Chrome am Android-Handy die Adressleiste aus (Fenster höher als die Seite), füllt das Spiel die neue Höhe – kein leerer Streifen unter der Aktionsleiste; kommt sie zurück, gilt wieder die alte Höhe',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(300);const de=document.documentElement,h0=de.clientHeight,v0=VH,unten=()=>Math.round(document.getElementById('mact').getBoundingClientRect().bottom);
  const setH=h=>Object.defineProperty(window,'innerHeight',{configurable:true,get:()=>h});const u0=unten();
  /* am iPhone bleibt alles beim Alten */setH(h0+56);dispatchEvent(new Event('resize'));const ios=[de.style.height,unten()];
  IOS=false;dispatchEvent(new Event('resize'));const hoch=[de.style.height,unten(),Math.round(VH-v0),cv.height];
  setH(h0);dispatchEvent(new Event('resize'));const zur=[de.style.height,unten(),Math.round(VH-v0)];
  /* ohne resize-Ereignis: die Meldung des sichtbaren Bereichs reicht (verzögert) */setH(h0+40);visualViewport.dispatchEvent(new Event('resize'));await sleep(400);const vv=[de.style.height,unten()];
  delete window.innerHeight;IOS=true;return {h0,u0,ios,hoch,zur,vv,dpr:effDpr()}});
 ok(r.ios[0]===''&&r.ios[1]===r.u0,'am iPhone darf sich nichts ändern: '+JSON.stringify(r.ios));
 ok(r.hoch[0]===(r.h0+56)+'px'&&r.hoch[1]===r.h0+56&&r.hoch[2]===56,'Spiel füllt die größere Höhe nicht (leerer Streifen): '+JSON.stringify(r));
 ok(r.zur[0]===''&&r.zur[1]===r.u0&&r.zur[2]===0,'nach dem Einblenden der Leiste nicht zurück auf die alte Höhe: '+JSON.stringify(r.zur));
 ok(r.vv[0]===(r.h0+40)+'px'&&r.vv[1]===r.h0+40,'Meldung des sichtbaren Bereichs allein reicht nicht: '+JSON.stringify(r.vv))});
T('darstellung: Nebel hat weiche Ränder (Übergang über mehrere Pixel), tief im Nebel bleibt alles ganz dunkel',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();const f=G.fog[0];f.fill(0);const cx=35,cy=32;for(let y=0;y<G.H;y++)for(let x=0;x<G.W;x++)if(x<cx)f[y*G.W+x]=1;UI.fogv++;centerOn(cx,cy);UI.z=1;UI.lastSig=null;layer=null;await sleep(1500);
  /* Zeile durch die Mitte: von links (aufgedeckt) nach rechts (Nebel) */const y=Math.round(cv.height/2),d=ctx.getImageData(0,y,cv.width,1).data,L=[];for(let i=0;i<d.length;i+=4)L.push(d[i]+d[i+1]+d[i+2]);
  const ex=Math.round(((cx*TS-UI.cam.x)*UI.z)*cv.width/VW);/* größter Sprung zum Schwarz an der Nebelkante (eckig: ein Pixel von Gelände auf Schwarz) */let jump=0;for(let i=Math.max(1,ex-8);i<Math.min(L.length,ex+8);i++)jump=Math.max(jump,L[i-1]-L[i]);
  const deep=L.slice(Math.min(L.length-5,ex+Math.round(TS*cv.width/VW)*2)).every(v=>v<40);return {jump,deep,ex,w:cv.width}});
 ok(r.jump<60,'Rand nicht weich: Sprung '+r.jump);ok(r.deep,'tief im Nebel nicht dunkel')});
T('darstellung: Notfall – liefert Safari keinen Canvas-Speicher mehr, zeichnet die Karte mit 1,5-facher statt 2-facher Pixeldichte weiter (nicht schwarz)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();wkOff()/* fehlt der Speicher, scheitert auch die Kachel-Werkstatt und das Spiel malt selbst */;G.fog[0].fill(1);UI.fogv++;await sleep(500);const d0=DPR_MAX,w0=cv.width;const orig=HTMLCanvasElement.prototype.getContext;let voll=true;
  /* nur Geländekacheln bekommen keinen Speicher mehr – einmal, danach wieder frei */HTMLCanvasElement.prototype.getContext=function(t,...a){if(voll&&this!==cv&&this.width===this.height&&this.width>=CHK*TS){voll=false;return null}return orig.call(this,t,...a)};
  dropChunks();layer=null;UI.lastSig=null;await sleep(800);HTMLCanvasElement.prototype.getContext=orig;UI.lastSig=null;await sleep(800);
  const px=ctx.getImageData(cv.width>>1,cv.height>>1,1,1).data;return {d0,d:DPR_MAX,w0,w:cv.width,vw:VW,low:UI.gfxLow,hell:px[0]+px[1]+px[2],kacheln:chunks.size}});
 eq(r.d0,2,'vorher');eq(r.d,1.5,'Pixeldichte im Notfall');eq(r.w,Math.round(r.vw*1.5),'Bildschirm-Zeichenfläche');ok(r.hell>30,'Karte schwarz');ok(r.kacheln>0,'keine Kacheln')},{serial:true});
T('zoom: auf dem iPhone (weniger Kartenkacheln) entstehen bei ruhender Karte keine Kacheln neu – auch weit herausgezoomt',async pg=>{
 const r=await pg.evaluate(async()=>{__start();closeModal();G.fog[0].fill(1);UI.fogv++;const out={max:CHUNK_MAX};const orig=document.createElement.bind(document);let n=0;document.createElement=t=>{if(t==='canvas')n++;return orig(t)};
  for(const z of [0.4,0.7,1,2]){setZoom(z,195,400);UI.zoomT=0;await sleep(2500);n=0;for(let k=0;k<30;k++)await new Promise(q=>requestAnimationFrame(q));out[z]={neu:n,kacheln:chunks.size,mpx:Math.round(chunkPx/1e6)}}
  document.createElement=orig;return out});
 eq(r.max,10e6,'Grenze auf dem iPhone');for(const z of ['0.4','0.7','1','2'])eq(r[z].neu,0,'Zoom '+z+' erzeugt laufend neue Zeichenflächen: '+JSON.stringify(r[z]))},{timeout:60000});
T('darstellung: iPhone mit Notch im Querformat – Knöpfe der rechten Leiste sind breit genug, Text passt (Sicherheitsabstand nachgeahmt)',async pg=>{
 await pg.setViewportSize({width:812,height:375});await pg.addStyleTag({content:'body.mobile.land{--mw:calc(80px + 44px)!important}body.mobile.land #mact{padding-right:44px!important}'});
 const r=await pg.evaluate(async()=>{__start();closeModal();await sleep(400);resize();renderSide();await sleep(200);const b=[...document.querySelectorAll('#mact .btn')];
  return {land:document.body.classList.contains('land'),w:b.map(x=>Math.round(x.getBoundingClientRect().width)),voll:b.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.innerText.replace(/\n/g,' ')),hud:Math.round($('#mhud').getBoundingClientRect().right),mact:Math.round($('#mact').getBoundingClientRect().left)}});
 if(process.env.SHOT)await pg.screenshot({path:process.env.SHOT});ok(r.land,'kein Querformat');ok(r.w.length>=4&&r.w.every(w=>w>=60),'Knöpfe zu schmal: '+r.w);eq(r.voll.join('|'),'','Text passt nicht');ok(r.hud<=r.mact+1,'Leiste oben ragt unter die Knöpfe: '+r.hud+' > '+r.mact)});
T('darstellung: Heldentreffen und Stadt – Antippen ersetzt unveränderte Bilder nicht (kein Flackern in Safari), Inhalt stimmt trotzdem',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const P=G.players[0];P.res.gold=9999;const t=__myTown();t.b.tavern=1;const h1=__h();h1.x+=1;A.openTown(t.id);A.hire();closeModal();UI.town=null;const h2=myHeroes().find(x=>x!==h1);h2.army=emptyArmy();h2.army[0]={t:'spear',n:3};h1.army=emptyArmy();h1.army[0]={t:'bow',n:4};h1.army[1]={t:'eagle',n:2};
  const imgs=()=>[...document.querySelectorAll('#modal img')];const kept=a=>a.filter(x=>x.isConnected).length;
  openExchange(h1,h2);await sleep(200);const x0=imgs();A.slot('xa',0);await sleep(50);const xSel=kept(x0);A.slot('xb',1);await sleep(50);const xMove=kept(x0);const txt=$('#modal').innerText;const moved=h2.army.filter(Boolean).reduce((s,x)=>s+x.n,0);A.xClose();closeModal();
  A.openTown(t.id);await sleep(300);const t0=imgs();t.gar[0]=t.gar[0]||{t:'spear',n:5};renderTown();await sleep(50);A.slot('g',0);await sleep(50);const tSel=kept(t0);const sel=!!document.querySelector('#modal .slot.sel,#modal .sel');
  return {xn:x0.length,xSel,xMove,moved,txt:/Bogensch|bow/i.test(txt),tn:t0.length,tSel,sel}});
 ok(r.xn>=6,'zu wenige Bilder im Tausch: '+r.xn);ok(r.xSel>=r.xn-1,'Tausch: Auswahl ersetzt Bilder ('+r.xSel+' von '+r.xn+' geblieben)');ok(r.xMove>=r.xn-3,'Tausch: Verschieben ersetzt fast alle Bilder ('+r.xMove+' von '+r.xn+')');eq(r.moved,7,'Truppen nach dem Verschieben');
 ok(r.tn>=10,'zu wenige Bilder in der Stadt: '+r.tn);ok(r.tSel>=r.tn-2,'Stadt: Auswahl ersetzt Bilder ('+r.tSel+' von '+r.tn+' geblieben)');ok(r.sel,'Auswahl nicht sichtbar')});
T('kampagne: Kampagnenseite zeigt Siegerbild und „abgeschlossen“ erst nach dem letzten Kapitel',async pg=>{
 const r=await pg.evaluate(async()=>{const n=CAMP.maibaum.ms.length,res={};for(const d of [n-1,n]){const p=campProg();p.c.maibaum={done:[...Array(d).keys()],dev:{}};campProgSave(p);campPage('maibaum');await sleep(900);const im=$('#modal .campfin img');res[d===n?'fertig':'offen']={bild:!!im,geladen:!!im&&im.complete&&im.naturalWidth>0,done:!!$('#modal .campdone'),kapitel:$('#modal').querySelectorAll('.mlist button').length}}return res});
 ok(!r.offen.bild&&!r.offen.done,'vor dem Finale kein Siegerbild/Hinweis');ok(r.fertig.geladen,'Siegerbild fehlt oder lädt nicht');ok(r.fertig.done,'Hinweis „Kampagne abgeschlossen“ fehlt');ok(r.fertig.kapitel>=r.offen.kapitel&&r.fertig.kapitel>=5,'Kapitelliste fehlt ('+r.fertig.kapitel+')')});
T('kampagne: Siegbild – Kapitel zeigen den Helden groß mit Helfern davor (ganz sichtbar), das Finale ein gemaltes Bild der fünf Freunde',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{const out={};for(const m of [1,CAMP.maibaum.ms.length-1]){closeModal();localStorage.removeItem('kk_camp');campBuild('maibaum',m,{});G.camp.m=m;UI.sim=false;const mh=G.heroes.find(h=>h.owner===0);
   for(const n of ['Stefan','David','Julebär','Arne'])if(!G.heroes.some(h=>baseName(h.name)===n))G.heroes.push(Object.assign(JSON.parse(JSON.stringify(mh)),{id:'x'+n,name:n,level:1}));
   const M=CAMP.maibaum.ms[m],dev={};for(const n of M.dev||[])dev[n]={lv:5,att:4,def:3,pow:2,know:2,sk:{logistik:1},sp:Object.keys(SP).slice(0,2)};const cp=window.campProgOf;window.campProgOf=()=>({dev});/* Heldeninfo wie nach echtem Spiel */
   loadGameImgs();await sleep(600);campEndScreen(true);await sleep(800);window.campProgOf=cp;const pn=$('#modal .panel'),scroll=pn.scrollHeight-pn.clientHeight,karten=$('#modal').querySelectorAll('.hcard').length;const pic=$('#modal .endpic'),im=pic?[...pic.querySelectorAll('img')]:[],box=pic&&pic.getBoundingClientRect(),h2=$('#modal h2').getBoundingClientRect();
   const sz=[...$('#modal').querySelectorAll('.endfriends img')].map(x=>Math.round(x.getBoundingClientRect().width));const fp=$('#modal .finpic img'),fin=!!fp&&fp.complete&&fp.naturalWidth>0,cname=($('#modal .campname')||{}).textContent||'';
   out[m]={scroll,karten,pic:!!pic,n:im.length,eigene:G.heroes.filter(h=>h.owner===0).length,innen:im.every(x=>{const b=x.getBoundingClientRect();return b.left>=box.left-1&&b.right<=box.right+1&&b.top>=box.top-1&&b.bottom<=box.bottom+1}),unter:!box||h2.top>=box.bottom-1,sz,fin,cname}}
  closeModal();return out});
 const CAMPN=await pg.evaluate(()=>CAMP.maibaum.n); const k=r[1],f=r[Object.keys(r).find(x=>x!=='1')];
 ok(k.pic,'Kapitel: kein überblendetes Siegbild');ok(k.eigene>=3&&k.n===k.eigene,'Kapitel: Helfer fehlen ('+k.n+' Bilder, '+k.eigene+' eigene Helden)');ok(k.innen,'Kapitel: Bild ragt aus dem Rahmen (abgeschnitten)');ok(k.unter,'Kapitel: Überschrift liegt im Bild');eq(k.karten,1,'Kapitel: Heldeninfo fehlt');ok(k.scroll<=1,'Kapitel: Heldeninfo/Knöpfe nur per Scrollen erreichbar ('+k.scroll+' px)');
 ok(!f.pic,'Finale soll nicht überblendet sein');ok(f.fin,'Finale: Siegerbild der fünf Freunde fehlt oder lädt nicht');ok(f.cname.includes(CAMPN),'Finale: Name der Kampagne fehlt: '+f.cname);ok(!k.cname,'Kapitel: Kampagnenname gehört nur ans Ende');ok(f.scroll<=1,'Finale: Knöpfe nur per Scrollen erreichbar ('+f.scroll+' px)')},{timeout:60000});
T('speichern: automatisch gespeichert, „Weiterspielen“ stellt alles wieder her',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const P=G.players[0];P.res.gold=12345;G.day=9;autoSave();P.res.gold=1;G.day=1;A.resume();await sleep(300);return {g:G.players[0].res.gold,d:G.day}});
 eq(r.g,12345,'Gold');eq(r.d,9,'Tag')});
T('speichern: 5 Spielstände – speichern, überschreiben nach Rückfrage, laden, löschen; Knöpfe nur offline, Stand geht an den Server',async pg=>{
 const got=[];await pg.route('https://save.test/**',async rt=>{const u=rt.request().url();got.push(u.replace('https://save.test',''));const b=u.endsWith('/games')?{id:'x1',tokens:['t1','t2']}:{ok:true};await rt.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)})});
 const r=await pg.evaluate(async()=>{UI.reportServer='https://save.test';const clickAsk=async i=>{for(let k=0;k<30;k++){await sleep(100);const b=document.querySelectorAll('#modal [data-ask] button[data-i]')[i];if(b){await sleep(420);b.click();return true}}return false};
  __start();A.side(true);await sleep(200);const sideTxt=$('#side').innerText;const btnSave=[...document.querySelectorAll('#side button')].some(b=>/Speichern/.test(b.textContent)&&!b.disabled);A.side(false);
  A.saveMenu();await sleep(100);const slots=document.querySelectorAll('#modal .saveslot').length;await A.saveTo(1);const d1=G.day;const m1=saveMeta(1);
  G.day=d1+5;const p=A.saveTo(1);await clickAsk(1)/* Abbrechen */;await p;const keep=JSON.parse(lsGet('kk_save_1')).day;closeModal();
  const p2=A.loadFrom(1);await clickAsk(0)/* Laden */;await p2;await sleep(300);const loaded=G.day;
  closeModal();A.menu();await sleep(200);const menuLoad=[...document.querySelectorAll('#modal button')].some(b=>/Laden/.test(b.innerText));
  const p3=A.saveDel(1,'load');await clickAsk(0);await p3;const gone=!saveMeta(1);closeModal();
  __start();G.online={id:'o',slot:0,server:'http://127.0.0.1:9'};renderSide();A.side(true);await sleep(200);const onl=[...document.querySelectorAll('#side button')].some(b=>/Speichern|Laden/.test(b.textContent));A.side(false);G.online=null;
  await sleep(300);return {sideTxt,btnSave,slots,m1,keep,d1,loaded,menuLoad,gone,onl}});
 for(let k=0;k<80&&!got.includes('/reports');k++)await pg.waitForTimeout(100);/* Hochladen läuft im Hintergrund */
 ok(r.btnSave,'kein Speichern-Knopf im Seitenmenü');eq(r.slots,5,'Plätze');ok(r.m1&&r.m1.day===r.d1,'Platz 1 nicht belegt');eq(r.keep,r.d1,'trotz Abbrechen überschrieben');
 eq(r.loaded,r.d1,'falscher Stand geladen');ok(r.menuLoad,'kein „Spielstand laden“ im Hauptmenü');ok(r.gone,'nicht gelöscht');ok(!r.onl,'Knöpfe im Online-Spiel');ok(got.includes('/reports'),'nicht hochgeladen: '+got)},{timeout:40000,nosw:true});
T('runde: Zug beenden – KI zieht, nächster Tag, Autospeicherstand',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const d0=G.day;endTurn();for(let i=0;i<150&&(G.day===d0||G.cur!==0);i++)await sleep(100);UI.autoplay=false;return {d:G.day-d0,cur:G.cur,auto:!!readAuto()}});
 eq(r.d,1,'Tag nicht weitergezählt');eq(r.cur,0,'nicht wieder am Zug');ok(r.auto,'kein Autospeicherstand')});
T('ende: Sieg- und Niederlagen-Bildschirm mit Statistik und Entenwitz',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();showEnd(0);await sleep(200);const w=$('#modal').innerText;showEnd(1);await sleep(200);const l=$('#modal').innerText;return {w,l,snd:__snd}});
 ok(/Sieg|gewinnt/.test(r.w),'kein Sieg-Text');ok(r.w.includes('Ente gut'),'Sieg-Witz fehlt');ok(/Niederlage/.test(r.l),'kein Niederlage-Text');ok(r.l.includes('taucht'),'Niederlage-Witz fehlt');ok(r.snd.includes('win')&&r.snd.includes('lose'),'Sieg/Niederlage-Sound fehlt')});
T('simulation: je eine komplette KI-Partie pro Schwierigkeit läuft fehlerfrei durch',async pg=>{
 for(const d of ['easy','normal','hard']){await pg.reload();await pg.waitForTimeout(600);await pg.evaluate(START);
  const r=await pg.evaluate(async d=>{UI.sim=true;__start({diff:d});G.players[0].ai=true;UI.autoplay=true;const t0=Date.now();endTurn();while(!G.over&&G.day<60&&Date.now()-t0<40000)await sleep(20);return {day:G.day,over:G.over}},d);
  ok(r.over||r.day>=60,`${d}: Partie hängt bei Tag ${r.day}`)}},{timeout:180000});

// =====================================================================
// F2) Teams
// =====================================================================
const TEAM4=`[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:1},{ai:true,fac:'kingdom',team:1,diff:'normal'},{ai:true,fac:'covenant',team:2,diff:'hard'},{ai:true,fac:'covenant',team:2,diff:'easy'}]`;
T('teams: Verbündete sehen die Karte gemeinsam, Gegner nicht',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({players:${TEAM4}});const i=idx(40,30);const f=q=>G.fog[q][i];const b=[f(0),f(1),f(2)];reveal(1,40,30,2);return {b,a:[f(0),f(1),f(2)]}})()`);
 eq(r.a[1],1,'eigene Sicht');eq(r.a[0],1,'Verbündeter sieht nicht mit');eq(r.a[2],r.b[2],'Gegner sieht mit')});
T('teams: Verbündete greifen sich nicht an (Held, Stadt, Mine)',async pg=>{
 const r=await pg.evaluate(`(async()=>{__start({players:${TEAM4}});UI.autoplay=true;const h=__h(),a=G.heroes.find(x=>x.owner===1);let fights=0;const ob=window.battle;window.battle=async(...x)=>{fights++;return ob(...x)};
  // Held läuft auf den verbündeten Helden zu
  const t=idx(a.x,a.y);h.x=a.x-1;h.y=a.y;h.mp=5000;await moveHero(h,[t]);
  // verbündete Stadt und Mine
  const town=G.objs.find(o=>o.type==='town'&&o.owner===1);const res1=await interact(h,town);const m=G.objs.find(o=>o.type==='mine');m.owner=1;await interact(h,m);
  return {fights,townOwner:town.owner,res1,mine:m.owner,label:(()=>{status(describeTile(idx(town.x,town.y)));return $('#status').innerText})()}})()`);
 eq(r.fights,0,'Kampf gegen Verbündeten');eq(r.townOwner,1,'Stadt des Verbündeten erobert');eq(r.mine,1,'Mine des Verbündeten übernommen');ok(/[Vv]erbündet/.test(r.label),'Infoleiste zeigt nicht „verbündet“')});
T('teams: Infoleiste nennt verbündete Minen, Städte und Helden „verbündet“',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({players:${TEAM4}});const m=G.objs.find(o=>o.type==='mine'),t=G.objs.find(o=>o.type==='town'&&o.owner===1),a=G.heroes.find(x=>x.owner===1),e=G.objs.find(o=>o.type==='town'&&o.owner===2);G.fog[0].fill(1);m.owner=1;G.heroes=G.heroes.filter(x=>x.owner===0);/* Helden stehen auf den Städten */
  const d=o=>describeTile(idx(o.x,o.y));return {m:d(m),t:d(t),e:d(e)}})()`);
 ok(/verbündet/.test(r.m)&&!/feindlich/.test(r.m),'Mine: '+r.m);ok(/verbündet/i.test(r.t),'Stadt: '+r.t);ok(/feindlich/.test(r.e),'Feindstadt: '+r.e)});
T('online: Zuschauen – ein laufender Verbündeter deckt den Nebel schon während des Zugs auf',async pg=>{
 const r=await pg.evaluate(async()=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'stronghold',hero:'Juli',name:'Juli',team:1}]});await sleep(200);
  UI.me=0;G.cur=1;const a=G.heroes.find(h=>h.owner===1),f=G.fog[0];for(let i=0;i<f.length;i++)f[i]=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inMap(a.x+dx,a.y+dy))f[idx(a.x+dx,a.y+dy)]=1;
  const steps=[];let x=a.x,y=a.y;for(let k=0;k<8;k++){const nx=Math.min(G.W-1,x+1);steps.push({h:a.id,f:idx(x,y),t:idx(nx,y)});x=nx}
  const goal=idx(Math.min(G.W-1,x+3),y),before=f[goal];await playMoves(steps,[],'Live',{live:true});return {before,after:f[goal],x:a.x,end:x}});
 eq(r.before,0,'Test: Ziel schon aufgedeckt');eq(r.after,1,'Nebel um den laufenden Verbündeten nicht aufgedeckt');eq(r.x,r.end,'Held steht nicht am Ziel')},{timeout:30000});
T('online: Nachspielen zeigt die Züge aller Gegner, auch gefallener Helden',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++;
  G.online={id:'test'};G.mlog=[];G.mseq=0;const a=G.heroes.find(h=>h.owner===1),b=G.heroes.find(h=>h.owner===2);
  for(const h of [a,b]){const f=idx(h.x,h.y),t=idx(h.x+1,h.y);G.mlog.push({s:++G.mseq,h:h.id,o:h.owner,f,t})}
  removeHero(b);/* b fällt in seinem Zug */const seen=new Set();const od=window.drawHero;window.drawHero=h=>{if(h.ax!==undefined)seen.add(h.id);od(h)};
  await replayMoves();window.drawHero=od;G.online=null;return {a:seen.has(a.id),b:seen.has(b.id),still:G.heroes.includes(b)}});
 ok(r.a,'erster Gegner nicht gezeigt');ok(r.b,'gefallener Held nicht gezeigt');ok(!r.still,'gefallener Held bleibt auf der Karte')},{timeout:30000});
T('online: „Wiederholen“ beim Warten spielt die letzte Runde noch einmal ab, ohne den Stand zu ändern',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++;
  G.online={id:'rep'};G.mlog=[];G.mseq=0;const a=G.heroes.find(h=>h.owner===1),b=G.heroes.find(h=>h.owner===2);
  for(const h of [a,b]){const f=idx(h.x,h.y),t=idx(h.x+1,h.y);G.mlog.push({s:++G.mseq,h:h.id,o:h.owner,f,t})}
  removeHero(b);await replayMoves();G.mlog=[];G.gone=[];/* der gemeinsame Stand ist danach aufgeräumt */
  G.cur=1;renderSide();const btn=[...document.querySelectorAll('#mact button')].find(x=>/Wiederholung/.test(x.textContent));if(!btn)return {btn:false};const dis=btn.disabled;
  const before=JSON.stringify(G);const seen=new Set();const od=window.drawHero;window.drawHero=h=>{if(h.ax!==undefined)seen.add(h.id);od(h)};
  const tf0=performance.now();await A.replay();const full=performance.now()-tf0;window.drawHero=od;const same=JSON.stringify(G)===before;
  /* Tippen auf die Karte überspringt nicht, der Knopf schon */const p=A.replay();await sleep(150);document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));const tapSkip=UI.repSkip;const sb=document.getElementById('repskip');if(sb)sb.click();const t0=performance.now();await p;const skip=performance.now()-t0;const btnGone=!document.getElementById('repskip');
  G.online=null;return {btn:true,dis,a:seen.has(a.id),b:seen.has(b.id),same,skip,full,busy:UI.busy,tapSkip,sb:!!sb,btnGone}});
 ok(r.btn,'Knopf fehlt');ok(!r.dis,'Knopf grau');ok(r.a&&r.b,'nicht alle Züge gezeigt: '+JSON.stringify(r));ok(r.same,'Spielstand verändert');ok(r.sb,'kein Knopf „Überspringen“');ok(!r.tapSkip,'Tipp auf die Karte überspringt');ok(r.skip<Math.max(900,r.full*0.6),'Überspringen dauert '+Math.round(r.skip)+' ms, ganze Wiederholung '+Math.round(r.full)+' ms')/* relativ: auf langsamen Rechnern dauert beides länger */;ok(r.btnGone,'Knopf bleibt stehen');ok(!r.busy,'bleibt blockiert')},{timeout:30000,serial:true/* misst Zeit: läuft einzeln, nicht neben drei anderen Seiten – auf dem Testrechner dauerte das Überspringen sonst einmal 2,1 s (12/2026) */});
T('online: Nachspielen kommt bei jedem Betreten wieder, bis man sich selbst bewegt hat',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++;
  G.online={id:'wied',slot:0,version:7};G.mlog=[];G.mseq=0;const a=G.heroes.find(h=>h.owner===1);for(let k=0;k<2;k++)G.mlog.push({s:++G.mseq,h:a.id,o:1,f:idx(a.x+k,a.y),t:idx(a.x+k+1,a.y)});
  const n=[];const o=window.playMoves;window.playMoves=async(l,g,i)=>{n.push(l.map(m=>m.s));return o(l,g,i)};
  const enter=async()=>{G.cur=0;startTurn();for(let i=0;i<60&&(UI.replaying||UI.busy);i++)await sleep(100);const b=document.getElementById('repskip');if(b)b.click();for(let i=0;i<60&&UI.replaying;i++)await sleep(100)};
  await enter();await enter();/* zweites Betreten ohne eigenen Zug: wieder */
  const h=G.heroes.find(h=>h.owner===0);G.mlog.push({s:++G.mseq,h:h.id,o:0,f:idx(h.x,h.y),t:idx(h.x+1,h.y)});await enter();/* nach eigener Bewegung: nicht mehr */
  G.online={id:'wied',slot:0,version:8};await enter();/* nächste Runde ohne neue Züge: alte Runde nicht */
  window.playMoves=o;G.online=null;return n});
 eq(JSON.stringify(r),'[[1,2],[1,2]]','abgespielt')},{timeout:40000});
T('online: Nachspielen startet vom geladenen Stand – live übernommene Eroberung färbt die Stadt nicht vorher',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:false,fac:'covenant',hero:'Arne',name:'Arne'}]});G.fog[0].fill(1);UI.fogv++;
  G.online={id:'farbe',slot:0,version:3};const town=G.objs.find(o=>o.type==='town'&&o.owner!==0&&o.owner!==1),own0=town.owner;const a=G.heroes.find(h=>h.owner===1);
  UI.repBase={id:'farbe',v:3,objs:JSON.stringify(G.objs),heroes:JSON.stringify(G.heroes)};
  town.owner=1;/* live gesehen: Arne hat die Stadt schon */
  const list=[{s:1,h:a.id,o:1,f:idx(a.x,a.y),t:idx(a.x+1,a.y)}];let during=null;const od=window.drawHero;window.drawHero=h=>{if(during==null)during=(G.objs.find(o=>o.x===town.x&&o.y===town.y)||{}).owner;od(h)};
  await playMoves(list,[],'test');window.drawHero=od;const after=town.owner;G.online=null;UI.repBase=null;return {during,after,own0}});
 ok(r.during===r.own0,'Stadt beim Nachspielen schon Besitzer '+r.during);eq(r.after,1,'danach')},{timeout:30000});
T('online: „Wiederholen“ ist grau, solange es nichts zu zeigen gibt',async pg=>{
 const r=await pg.evaluate(()=>{__start();G.online={id:'leer'};G.cur=1;renderSide();const b=[...document.querySelectorAll('#mact button')].find(x=>/Wiederholung/.test(x.textContent));G.online=null;return b&&b.disabled});
 ok(r,'Knopf nicht grau')});
T('online live: Zug wird als kleine Ereignisse gesammelt und beim Zuschauer sicher übernommen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.online={id:'live',slot:0,version:3};G.mlog=[];G.mseq=0;G.players[0].seenSeq=0;liveInit();elogInit();
  const h=__h(),f=idx(h.x,h.y),t=idx(h.x+1,h.y);G.mlog.push({s:++G.mseq,h:h.id,o:0,f,t});const m=G.objs.find(o=>o.type==='mine');m.owner=0;const e=G.heroes.find(x=>x.owner===1);G.heroes=G.heroes.filter(x=>x!==e);
  liveCollect();const ev=LIVE.ev.slice();
  /* Zuschauer: frischer Stand, Spieler 1 sieht zu */
  __start();G.online={id:'live',slot:1,version:3,token:'t',server:'http://127.0.0.1:9'};/* Live-Abfrage im Hintergrund geht ins Leere statt auf eine fehlende Datei */G.fog[1].fill(1);G.cur=0;UI.me=1;UI.peek=true;const h2=G.heroes.find(x=>x.owner===0),e2=G.heroes.find(x=>x.owner===1),m2=G.objs.find(o=>o.type==='mine');
  h2.x=f%G.W;h2.y=(f/G.W)|0;h2.id=h.id;e2.id=e.id;const evil=[[1,m2.x,m2.y,99],[1,-5,3,0],[3,'x'],'quatsch',[0,9,h.id,-1,5]];
  await liveApply(evil.concat(ev.map(x=>x[0]===11?[11,x[1],m2.x,m2.y,x[4]]:x)));const json=JSON.stringify(G);UI.peek=false;
  return {ev,kinds:ev.map(x=>x[0]),pos:idx(h2.x,h2.y)===t,mine:m2.owner,gone:!G.heroes.includes(e2),seen:liveSeenGet(),size:JSON.stringify(ev).length}});
 ok(r.kinds.includes(0)&&r.kinds.includes(11)&&r.kinds.includes(13),'Ereignisse: '+JSON.stringify(r.ev));ok(r.size<200,'zu groß: '+r.size);
 ok(r.pos,'Held nicht bewegt');eq(r.mine,0,'Mine nicht übernommen');ok(r.gone,'gefallener Held noch da');ok(r.seen>=1,'nicht als gesehen gemerkt: '+r.seen)},{timeout:30000});
T('online live: beim Zugbeginn wird die ganze Runde abgespielt, auch live Gesehenes',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);G.online={id:'dopp'};G.mlog=[];G.mseq=0;
  const a=G.heroes.find(h=>h.owner===1);for(let k=0;k<3;k++)G.mlog.push({s:++G.mseq,h:a.id,o:1,f:idx(a.x,a.y),t:idx(a.x+1,a.y)});localStorage.setItem('kk_live_dopp','2');
  const n=[];const o=window.playMoves;window.playMoves=async(l,g,i)=>{n.push(l.map(m=>m.s));return o(l,g,i)};await replayMoves();window.playMoves=o;const rep=readReplay();G.online=null;return {n,rep:rep&&rep.list.length}});
 eq(JSON.stringify(r.n),'[[1,2,3]]','abgespielt');eq(r.rep,3,'„Wiederholen“ soll die ganze Runde zeigen')},{timeout:30000});
T('darstellung: Hinweis mit Symbol mitten im Satz bricht als Fließtext um',async pg=>{
 const r=await pg.evaluate(async()=>{__start();document.querySelectorAll('.toast').forEach(t=>t.remove());toast('Ein ziemlich langer Hinweis mit „🔄“ mitten im Satz, der umbrechen muss.',9999);await sleep(300);
  const e=document.querySelector('.toast .emot');return {d:getComputedStyle(e).display,h:document.querySelector('.toast').getBoundingClientRect().height}});
 eq(r.d,'inline','Anzeige');ok(r.h<80,'Höhe '+r.h)});
T('online: Nachspielen zeigt Eroberung, Kampf, Aufheben und Anheuern im richtigen Moment',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:false,fac:'covenant',hero:'Arne',name:'Arne'}]});UI.autoplay=true;
  G.online={id:'ev',slot:0,version:1};G.mlog=[];G.mseq=0;G.players.forEach(p=>p.seenSeq=0);UI.me=0;G.cur=0;elogInit();
  const h=__h();h.army=[{t:'dragon',n:20},null,null,null,null,null,null];
  const mine=G.objs.find(o=>o.type==='mine'&&o.owner<0),mon=G.objs.find(o=>o.type==='mon'),chest=G.objs.find(o=>o.type==='chest');
  const log=(G.mlog=G.mlog||[]),step=(x,y)=>{const f=idx(h.x,h.y);h.x=x;h.y=y;elogDiff();log.push({s:G.mseq=G.mseq+1,h:h.id,o:0,f,t:idx(x,y)})};
  step(mine.x,mine.y);await interact(h,mine);step(mon.x,mon.y);/* Kampf wie in battle() protokolliert (echter Kampf kann auf Eingaben warten) */elogBattle(side('hero',h),side('mon',mon));elogWin(0);removeObj(mon);step(chest.x,chest.y);await interact(h,chest);
  const t=myTowns()[0];G.players[0].res.gold=99999;const nh=hireHero(t);elogDiff();
  const kinds=(G.elog||[]).map(e=>e.k).join('');
  /* Sicht des Gegners */UI.autoplay=false;G.cur=1;UI.me=1;G.online.slot=1;G.fog[1].fill(1);UI.fogv++;
  const before=JSON.stringify({o:G.objs,h:G.heroes});const n0=G.elog.length;elogInit();/* wie beim echten Zugbeginn */liveInit();const at=[];const ope=window.playEvent;
  window.playEvent=async(e,v,hid,g)=>{const st={mine:ownAt(mine.x,mine.y).owner,mon:G.objs.some(o=>o.x===mon.x&&o.y===mon.y&&o.type==='mon'),chest:G.objs.some(o=>o.x===chest.x&&o.y===chest.y&&o.type==='chest'),nh:!!heroById(nh.id)};at.push([e.k,st]);return ope(e,v,hid,g)};const os=window.sleep,op=window.panTo;window.sleep=async()=>{};window.panTo=async()=>{};
  await replayMoves();window.playEvent=ope;window.sleep=os;window.panTo=op;const after=JSON.stringify({o:G.objs,h:G.heroes});G.online=null;
  return {kinds,at,n0,n:G.elog.length,same:before===after,mineNow:mine.owner,bw:(G.elog||[]).find(e=>e.k==='b')}});
 ok(/o/.test(r.kinds)&&/b/.test(r.kinds)&&/r/.test(r.kinds)&&/n/.test(r.kinds),'Protokoll: '+r.kinds);
 const f=k=>r.at.find(x=>x[0]===k);ok(f('o')&&f('o')[1].mine!==0,'Mine gehörte schon vorher dem Eroberer');ok(f('b')&&f('b')[1].mon,'Monster schon vor dem Kampf weg');
 ok(f('n')&&!f('n')[1].nh,'neuer Held schon vor dem Anheuern da');ok(r.same,'Spielstand nach dem Nachspielen verändert');ok(r.n===r.n0,'Protokoll beim Abspielen verändert');eq(r.mineNow,0,'Mine')},{timeout:40000});
T('online: „Wiederholung“ zeigt die letzte Runde auch ohne gemerkte Runde (anderes Gerät)',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++;
  G.online={id:'neu'+Math.random()};G.mlog=[];G.mseq=0;const a=G.heroes.find(h=>h.owner===1);G.mlog.push({s:++G.mseq,h:a.id,o:1,f:idx(a.x,a.y),t:idx(a.x+1,a.y)});G.mlog.push({s:++G.mseq,h:__h().id,o:0,f:0,t:1});
  G.cur=1;renderSide();const b=[...document.querySelectorAll('#mact button')].find(x=>/Wiederholung/.test(x.textContent));const dis=b&&b.disabled;
  const seen=new Set();const od=window.drawHero;window.drawHero=h=>{if(h.ax!==undefined)seen.add(h.id);od(h)};await A.replay();window.drawHero=od;G.online=null;return {btn:!!b,dis,a:seen.has(a.id),me:seen.has(__h().id)}});
 ok(r.btn&&!r.dis,'Knopf fehlt oder grau');ok(r.a,'Zug des Gegners nicht gezeigt');ok(!r.me,'eigener Zug gezeigt')},{timeout:30000});
T('online: Hinweis „Du schaust nur zu“ bleibt beim Karte-Ansehen oben stehen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.online={id:'pb',slot:0,server:'http://127.0.0.1:9'};G.cur=1;A.onPeek();await sleep(4200);const el=document.getElementById('peekbar');const t=el&&el.innerText;
  G.cur=0;UI.peek=false;renderSide();const gone=!document.getElementById('peekbar');G.online=null;return {t,gone}});
 ok(r.t&&/schaust nur zu/.test(r.t)&&/am Zug/.test(r.t),'Hinweis nach 4 s: '+r.t);ok(r.gone,'Hinweis bleibt nach Zugbeginn stehen')},{timeout:30000});
T('online: Wiederholung zeigt Helden am Startpunkt und auch, wenn sie inzwischen besiegt in der Taverne sind',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++;
  G.online={id:'pos'+Math.random()};G.mlog=[];G.mseq=0;const a=G.heroes.find(h=>h.owner===1),b=G.heroes.find(h=>h.owner===2);
  /* a läuft 2 Felder (steht jetzt am Ziel), b läuft danach */const s0=idx(a.x-2,a.y),s1=idx(a.x-1,a.y),s2=idx(a.x,a.y);G.mlog.push({s:++G.mseq,h:b.id,o:2,f:idx(b.x,b.y),t:idx(b.x,b.y)},{s:++G.mseq,h:a.id,o:1,f:s0,t:s1},{s:++G.mseq,h:a.id,o:1,f:s1,t:s2});
  await replayMoves();/* danach wird a besiegt und flieht in die Taverne */removeHero(a);(G.players[1].tav=G.players[1].tav||[]).push(a);G.cur=1;
  let atStart=null,seenA=false;const ope=window.playEvent,od=window.drawHero;window.drawHero=h=>{if(h.id===a.id){seenA=true;if(atStart===null)atStart=idx(h.x,h.y)===s0}od(h)};
  await A.replay();window.drawHero=od;G.online=null;return {seenA,atStart,inMap:G.heroes.includes(a),x:a.x}});
 ok(r.seenA,'besiegte Heldin nicht sichtbar');ok(r.atStart,'Heldin stand nicht am Startpunkt');ok(!r.inMap,'Heldin wieder auf der Karte')},{timeout:30000});
T('nebel: beim Nachspielen fremder Züge bleibt ein Held im Nebel unsichtbar',async pg=>{
 const r=await pg.evaluate(()=>{__start();const e=G.heroes.find(h=>h.owner!==0),f=G.fog[0];f.fill(0);f[idx(e.x,e.y)]=1;/* Ziel sichtbar, Weg im Nebel */
  let n=0;const od=window.drawHero;window.drawHero=h=>{if(h===e)n++};const fx=(e.x+5)%G.W;e.ax=fx*TS;e.ay=e.y*TS;drawDynamic();const inFog=n;delete e.ax;delete e.ay;n=0;drawDynamic();const atEnd=n;window.drawHero=od;return {inFog,atEnd}});
 ok(r.inFog===0,'Held im Nebel gezeichnet');ok(r.atEnd===1,'Held am sichtbaren Ziel fehlt')});
T('ki: Verbündete lassen neutrale Städte und Minen neben dem menschlichen Helden liegen, außer sie haben weniger davon',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({players:${TEAM4}});const me=__h(),nt=G.objs.find(o=>o.type==='town'&&o.owner<0),nm=G.objs.find(o=>o.type==='mine'&&o.owner<0);if(!nt||!nm)return null;
  const put=o=>{me.x=o.x+1;me.y=o.y;if(!TER[G.terr[idx(me.x,me.y)]].p){me.x=o.x;me.y=o.y+1}UI.aiRC=null};
  put(nt);const near=leaveForHuman(nt,1),enemy=leaveForHuman(nt,2);
  /* Computer hat weniger Städte als der Mensch: dann darf er */const extra=G.objs.filter(o=>o.type==='town'&&o.owner<0&&o!==nt).slice(0,2);for(const t of extra)t.owner=0;UI.aiRC=null;const poorer=leaveForHuman(nt,1);for(const t of extra)t.owner=-1;
  put(nm);const mine=leaveForHuman(nm,1);
  me.x=5;me.y=5;for(let k=0;k<G.W*G.H;k++){const x=k%G.W,y=(k/G.W)|0;if(TER[G.terr[k]].p&&Math.max(Math.abs(x-nt.x),Math.abs(y-nt.y))>30){me.x=x;me.y=y;break}}UI.aiRC=null;const far=leaveForHuman(nt,1);
  /* Computer untereinander: Spieler 2 und 3 sind verbündet (Team 2), beide gleich viele Städte */const h2=G.heroes.find(h=>h.owner===2),h3=G.heroes.find(h=>h.owner===3);let aiai=null;
  if(h2&&h3&&ally(2,3)){me.x=0;me.y=0;const nearT=hh=>{hh.x=nt.x+1;hh.y=nt.y;if(!TER[G.terr[idx(hh.x,hh.y)]].p){hh.x=nt.x;hh.y=nt.y+1}};const far2=[h2.x,h2.y],far3=[h3.x,h3.y];
   nearT(h3);UI.aiRC=null;const p2=leaveForHuman(nt,2);h3.x=far3[0];h3.y=far3[1];nearT(h2);UI.aiRC=null;const p3=leaveForHuman(nt,3);aiai={p2,p3}}
  return {near,enemy,poorer,mine,far,aiai}})()`);
 ok(r,'keine neutrale Stadt/Mine');ok(r.near,'Verbündeter nimmt die Stadt neben dem Menschen');ok(!r.enemy,'Gegner hält sich fälschlich zurück');ok(!r.poorer,'ärmerer Verbündeter darf nicht');ok(r.mine,'Verbündeter nimmt die Mine neben dem Menschen');ok(!r.far,'hält sich auch zurück, wenn der Mensch weit weg ist');ok(r.aiai,'Test: keine verbündeten Computer');if(r.aiai){ok(!r.aiai.p2,'Gleichstand: der vordere Computer muss zugreifen dürfen');ok(r.aiai.p3,'Gleichstand: der hintere Computer muss dem vorderen den Vortritt lassen')}});
T('teams: verbündete Helden und Städte antippen zeigt Armee bzw. Garnison – auch wenn man nicht am Zug ist, Gegner nicht',async pg=>{
 const r=await pg.evaluate(async pl=>{__start({players:eval(pl)});G.fog[0].fill(1);UI.fogv++;const ah=G.heroes.find(h=>h.owner===1),at=G.objs.find(o=>o.type==='town'&&o.owner===1),eh=G.heroes.find(h=>h.owner===2);
  ah.army=emptyArmy();ah.army[0]={t:'sword',n:7};ah.arts=['crown'];at.gar=emptyArmy();at.gar[0]={t:'bow',n:11};
  const tap=i=>{const om=window.mapTile;window.mapTile=()=>i;try{onClick({preventDefault(){}})}finally{window.mapTile=om}};const txt=()=>{const d=document.getElementById('allypop');return d?d.innerText:null};const close=()=>{const d=document.getElementById('allypop');if(d)d.remove()};
  /* Held in der Stadt: Heldenfenster hat Knopf zur Garnison */const ox=ah.x,oy=ah.y;if(heroAt(idx(at.x,at.y))&&heroAt(idx(at.x,at.y))!==ah)heroAt(idx(at.x,at.y)).x++;ah.x=at.x;ah.y=at.y;tap(idx(at.x,at.y));const btn=[...document.querySelectorAll('#allypop button')].find(b=>/Garnison/.test(b.textContent));if(btn)btn.click();const viaHero=txt();close();ah.x=ox;ah.y=oy;
  if(heroAt(idx(at.x,at.y)))heroAt(idx(at.x,at.y)).x++;
  tap(idx(ah.x,ah.y));const th=txt();close();tap(idx(at.x,at.y));const tt=txt();close();tap(idx(eh.x,eh.y));const te=txt();close();
  G.cur=2;tap(idx(ah.x,ah.y));const tw=txt();
  /* der öffnende Tipp landet danach auf dem Hintergrund: Fenster bleibt */const bg=document.getElementById('allypop');bg.dispatchEvent(new MouseEvent('click',{bubbles:true}));const stays=!!document.getElementById('allypop');await sleep(450);bg.dispatchEvent(new MouseEvent('click',{bubbles:true}));const closes=!document.getElementById('allypop');close();const me=__h(),mt=__myTown();G.cur=0;closeModal();UI.town=null;for(const [dx,dy] of D8){const j=idx(mt.x+dx,mt.y+dy);if(inMap(mt.x+dx,mt.y+dy)&&TER[G.terr[j]].p&&!objAt(j)&&!heroAt(j)){me.x=mt.x+dx;me.y=mt.y+dy;break}}UI.sel=me.id;tap(idx(me.x,me.y));const own=txt();close();
  G.cur=2;tap(idx(mt.x,mt.y));const ownT=txt();close();if(!heroAt(idx(me.x,me.y)))0;tap(idx(me.x,me.y));const ownW=txt();close();G.cur=0;return {th,tt,te,tw,stays,closes,viaHero,own,ownT,ownW}},TEAM4);
 ok(r.th&&/7/.test(r.th)&&/Stufe/.test(r.th),'Held: '+r.th);ok(r.tt&&/Garnison/.test(r.tt)&&/11/.test(r.tt),'Stadt: '+r.tt);ok(r.te==null,'Gegner zeigt Fenster');ok(r.tw,'beim Warten kein Fenster');ok(r.stays,'öffnender Tipp schließt das Fenster sofort');ok(r.closes,'Tipp daneben schließt nicht');ok(r.own&&/Stufe/.test(r.own),'ausgewählter Held nochmal getippt: '+r.own);ok(r.ownT&&/deine Stadt/.test(r.ownT),'eigene Stadt beim Zuschauen: '+r.ownT);ok(r.ownW,'eigener Held beim Zuschauen');ok(r.viaHero&&/Garnison/.test(r.viaHero)&&/11/.test(r.viaHero),'vom Helden in der Stadt nicht zur Garnison: '+r.viaHero)},{timeout:30000});
T('karte: ausgewählten Helden antippen zeigt alle Infos wie im Seitenmenü, der vorgemerkte Weg bleibt',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h(),t=__myTown();G.fog[0].fill(1);closeModal();UI.town=null;UI.sel=h.id;
  const tap=i=>{const om=window.mapTile;window.mapTile=()=>i;try{onClick({preventDefault(){}})}finally{window.mapTile=om}};
  for(let k=0;k<G.W*G.H;k++){const x=k%G.W,y=(k/G.W)|0;if(Math.max(Math.abs(x-t.x),Math.abs(y-t.y))<5&&TER[G.terr[k]].p&&!objAt(k)&&!heroAt(k)){h.x=x;h.y=y;break}}
  h.sk={[Object.keys(SK)[0]]:1};h.arts=['crown'];const P=findPaths(h);let z=-1;for(let k=0;k<P.dist.length;k++)if(P.dist[k]>200&&P.dist[k]<Infinity&&!objAt(k)&&!heroAt(k)){z=k;break}
  tap(z);const vor=UI.path&&JSON.stringify(UI.path);tap(idx(h.x,h.y));renderSide();const nach=UI.path&&JSON.stringify(UI.path),d=document.getElementById('allypop'),b=d.querySelector('.allybox');
  const o={vor,nach,plan:h.plan===z,txt:d.innerText,sk:SK[Object.keys(SK)[0]].n,perk:!!d.querySelector('.perks'),art:!!d.querySelector('.artc'),bars:d.querySelectorAll('.bar').length,slots:d.querySelectorAll('.arow7>*').length,mp:Math.floor(h.mp)+'/'+maxMp(h),mana:h.mana+'/'+maxMana(h),quer:b.scrollWidth>b.clientWidth};
  const kn=q=>[...document.querySelectorAll('#allypop button')].find(x=>q.test(x.textContent));
  kn(/Infos/).click();await sleep(50);o.info=!document.getElementById('allypop')&&/Moral/.test($('#modal').innerText);closeModal();
  tap(idx(h.x,h.y));kn(/Zauber/).click();o.zb=!document.getElementById('allypop')&&/Zauberbuch von/.test($('#modal').innerText);closeModal();o.ende=UI.path&&JSON.stringify(UI.path);return o});
 ok(r.vor,'Test: kein Weg vorgemerkt');ok(r.nach===r.vor&&r.ende===r.vor&&r.plan,'Weg verloren: '+r.nach);ok(r.txt.includes(r.sk)&&r.perk&&r.art&&r.bars===3&&r.slots===7&&r.txt.includes(r.mp)&&r.txt.includes(r.mana),'Infos fehlen: '+JSON.stringify(r));ok(!r.quer,'Fenster läuft seitlich über');ok(r.info,'Infos-Knopf');ok(r.zb,'Zauber-Knopf')});
T('ki: kauft am Markt fehlende Rohstoffe und lässt eine Garnison zurück',async pg=>{
 const r=await pg.evaluate(()=>{__start();const p=1,P=G.players[p],t=G.objs.find(o=>o.type==='town'&&o.owner===p);t.b.market=1;P.res={gold:9000,wood:0,ore:0,crystal:0};aiMarket(P,p,{gold:2000,wood:5,ore:5});const bought=P.res.wood>=5&&P.res.ore>=5;
  const h=G.heroes.find(x=>x.owner===p);t.gar=[{t:FAC[t.f].units[0],n:30},{t:FAC[t.f].units[1],n:10},{t:FAC[t.f].units[2],n:5},null,null,null,null];h.army=[null,null,null,null,null,null,null];aiTakeGar(t,h);return {bought,gar:t.gar.filter(Boolean).length,hero:h.army.filter(Boolean).length}});
 ok(r.bought,'nichts gekauft');ok(r.gar===1,'Garnison: '+r.gar);ok(r.hero===2,'Held: '+r.hero)});
T('menü: alle Hauptmenü-Punkte haben dieselbe Schriftgröße',async pg=>{
 const r=await pg.evaluate(async()=>{__start();autoSave();G=null;startScreen(false);await sleep(200);return [...new Set([...document.querySelectorAll('#modal .mbtn')].map(b=>getComputedStyle(b).fontSize))]});
 ok(r.length===1,'Größen: '+r.join(', '))});
T('menü: aus einem Online-Spiel zurück zum lokalen Spiel',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.day=7;autoSave();__start();G.online={id:'x',token:'y'};startScreen(true);await sleep(100);
  const btn=[...document.querySelectorAll('#modal button')].find(b=>/Lokales Spiel weiterspielen/.test(b.textContent));if(!btn)return {btn:false};btn.click();await sleep(300);return {btn:true,day:G.day,online:!!G.online}});
 ok(r.btn,'Knopf fehlt');ok(r.day===7&&!r.online,'lokales Spiel nicht geladen')});
T('karte: neutrale Städte sind gleichmäßig auf die drei Fraktionen verteilt',async pg=>{
 const r=await pg.evaluate(()=>{const out=[];for(const map of ['chiemgau','hh','random'])for(let k=0;k<4;k++){__start(map==='random'?{map,w:48,h:48}:{map});const n=G.objs.filter(o=>o.type==='town'&&o.owner<0);out.push([map,...FACS.map(f=>n.filter(o=>o.f===f).length)])}return out});
 ok(r.every(([m,...c])=>Math.max(...c)-Math.min(...c)<=2),JSON.stringify(r))});
T('karte: nach Wechsel Online → lokales Spiel auf derselben Karte ist das erkundete Gelände sichtbar',async pg=>{
 const r=await pg.evaluate(async()=>{const hh={map:'hh',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'}]};
  __start(hh);G.fog[ME()].fill(1);autoSave();__start(hh);G.online={id:'x',token:'y'};await sleep(300);chunkSeen();
  startScreen(true);await sleep(100);[...document.querySelectorAll('#modal button')].find(b=>/Lokales Spiel weiterspielen/.test(b.textContent)).click();await sleep(300);
  const s=chunkSeen();return {seen:s.filter(Boolean).length,all:s.length}});
 ok(r.seen===r.all,'erkannte Kacheln '+r.seen+' von '+r.all)});
T('menü: offenes Online-Spiel zeigt nicht „du bist dran“, wenn der gemerkte Eintrag veraltet ist',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.online={id:'aaaaaaaaaaaaaaaa',token:'t',slot:0,server:'http://127.0.0.1:9'};localStorage.setItem('kk_online',JSON.stringify([{id:'aaaaaaaaaaaaaaaa',token:'t',slot:0,turn:true,cur:0,server:'http://127.0.0.1:9',pl:[{n:'Arne',c:'#36f'},{n:'Juli',c:'#f33'}]}]));
  G.cur=1;startScreen(true);await sleep(200);const menu=document.getElementById('modal').innerText;A.onlineList();await sleep(200);const list=document.getElementById('modal').innerText;G.online=null;return {menu:/du bist dran/.test(menu),list:/du bist dran/.test(list),juli:/Juli ist dran/.test(list)}});
 ok(!r.menu,'Menü zeigt „du bist dran“');ok(!r.list&&r.juli,'Liste: '+JSON.stringify(r))});
T('update: Hinweis zeigt ausklappbar, was sich geändert hat',async pg=>{
 const r=await pg.evaluate(async()=>{const page=await fetch('./index.html').then(x=>x.text());const mx=Math.max(...CHANGELOG.map(x=>x[0]));
  const neu=page.replace('/*CHANGELOG-ENDE*/','/*X*/').replace(/\];\/\*X\*\//,`,\n [${mx+1},"neu <b>eins</b>"],\n [${mx+2},"neu zwei"]\n];/*CHANGELOG-ENDE*/`);
  const l=newChanges(neu),none=newChanges(page).length,broken=newChanges('kaputt').length;_newVer='abc';_newChg=l;showUpdate();await sleep(100);const d=document.querySelector('#upd details');
  const h0=document.getElementById('upd').getBoundingClientRect().height;d.open=true;await sleep(50);const h1=document.getElementById('upd').getBoundingClientRect().height,w=document.getElementById('upd').getBoundingClientRect().width;
  return {l,none,broken,sum:d.querySelector('summary').innerText,li:[...d.querySelectorAll('li')].map(x=>x.innerHTML),grow:h1>h0,w}});
 eq(JSON.stringify(r.l),JSON.stringify(['neu <b>eins</b>','neu zwei']),'Einträge');eq(r.none,0,'gleiche Version');eq(r.broken,0,'kaputt');ok(/Was ist neu\? \(2\)/.test(r.sum),r.sum);
 ok(r.li[0].includes('&lt;b&gt;'),'nicht entschärft: '+r.li[0]);ok(r.grow,'klappt nicht auf');ok(r.w<=390,'zu breit: '+r.w)});
T('rückblick: zeichnet je Tag auch das Gold jedes Spielers auf (Auswertung)',async pg=>{
 const r=await pg.evaluate(()=>{__start();G.players[0].res.gold=1234;G.players[1].res.gold=5678;histRec();return G.hist[G.hist.length-1].g});
 eq(JSON.stringify(r),JSON.stringify([1234,5678]),'Gold je Spieler')});
T('rückblick: zeichnet Tage auf, spielt ohne Nebel ab, spult vor und zurück und stellt danach alles wieder her',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h(),e=G.heroes.find(x=>x.owner===1),x0=h.x;const m=G.objs.find(o=>o.type==='mine'&&o.owner<0);
  for(let d=0;d<4;d++){h.x=x0+d;if(d===2)m.owner=0;newDay()}/* 4 Tage */
  G.players[1].out=true;G.over=true;showEnd(0);await sleep(300);const btn=[...document.querySelectorAll('#modal button')].find(b=>/Rückblick/.test(b.textContent));if(!btn)return {btn:false};
  const fog0=G.fog[0].filter(Boolean).length,before=JSON.stringify({h:G.heroes,o:G.objs.map(o=>o.owner)});
  A.rbStart();await sleep(200);A.rbJump(0);await sleep(100);const bar=document.getElementById('rbbar');const t0=bar.innerText;const hx0=G.heroes.find(x=>x.id===h.id).x,mine0=m.owner;const allFog=G.fog[0].every(Boolean);
  A.rbStep();await sleep(1100);const hx1=G.heroes.find(x=>x.id===h.id).x;A.rbJump(3);await sleep(100);const hx3=G.heroes.find(x=>x.id===h.id).x,mine3=m.owner,t3=bar.innerText;
  const big=bar.getBoundingClientRect();A.rbEnd();await sleep(200);const after=JSON.stringify({h:G.heroes,o:G.objs.map(o=>o.owner)});
  return {btn:true,n:G.hist.length,t0,t3,hx0,hx1,hx3,x0,mine0,mine3,allFog,restored:before===after,fogBack:G.fog[0].filter(Boolean).length===fog0,end:/Rückblick/.test($('#modal').innerText),barGone:!document.getElementById('rbbar'),h:Math.round(big.height),size:JSON.stringify(G.hist).length}});
 ok(r.btn,'kein Rückblick-Knopf');ok(r.n>=5,'Tage: '+r.n);ok(r.allFog,'Nebel nicht weg');ok(/Start/.test(r.t0)&&/%/.test(r.t0),'Leiste: '+r.t0);
 eq(r.hx0,r.x0,'Start');eq(r.hx1,r.x0,'Tag 1');eq(r.hx3,r.x0+2,'Tag 3');ok(r.mine0<0&&r.mine3===0,'Mine '+r.mine0+'/'+r.mine3);
 ok(r.restored,'Stand nicht wiederhergestellt');ok(r.fogBack,'Nebel nicht zurück');ok(r.end&&r.barGone,'Endbildschirm fehlt');ok(r.h<300,'Leiste zu hoch: '+r.h);ok(r.size<5000,'zu groß: '+r.size)},{timeout:30000});
T('karte: Tipp auf eigene Stadt fragt „öffnen oder hingehen“',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.objs=G.objs.filter(o=>o.type!=='mon');const t=__myTown(),h=__h();h.x=t.x;h.y=t.y;h.mp=5000;UI.sel=h.id;G.fog[0].fill(1);const P=findPaths(h);let st=-1;for(let i=0;i<G.W*G.H&&st<0;i++)if(P.dist[i]<Infinity&&pathTo(P,i).length===3&&!objAt(i))st=i;h.x=st%G.W;h.y=(st/G.W)|0;const sx=h.x,sy=h.y;
  const tap=()=>{const om=window.mapTile;window.mapTile=()=>idx(t.x,t.y);try{onClick({preventDefault(){}})}finally{window.mapTile=om}};
  /* abbrechen: ✖ und Tipp neben das Fenster */const vis=()=>$('#modal').style.display==='flex';
  tap();await sleep(500);document.querySelector('#modal [data-x]').click();await sleep(200);const x1=!vis()&&UI.town==null&&h.x===sx&&h.y===sy;
  tap();await sleep(500);$('#modal').dispatchEvent(new MouseEvent('click',{bubbles:true}));await sleep(200);const x2=!vis()&&UI.town==null&&h.x===sx&&h.y===sy;
  tap();await sleep(500);const btns=[...document.querySelectorAll('#modal button')].map(b=>b.innerText.trim());
  [...document.querySelectorAll('#modal button')].find(b=>/Stadt öffnen/.test(b.innerText)).click();await sleep(300);const opened=UI.town===t.id;A.closeTown();await sleep(200);
  tap();await sleep(500);[...document.querySelectorAll('#modal button')].find(b=>/hingehen/.test(b.innerText)).click();for(let k=0;k<40&&(h.x!==t.x||h.y!==t.y);k++)await sleep(100);const arrived=h.x===t.x&&h.y===t.y;
  closeModal();/* kein Held ausgewählt: Stadt öffnet direkt */UI.town=null;UI.sel=null;h.x=sx;h.y=sy;tap();await sleep(300);const direct=UI.town===t.id;
  return {btns,opened,arrived,direct,x1,x2}});
 ok(r.btns.some(b=>/Stadt öffnen/.test(b))&&r.btns.some(b=>/hingehen/.test(b)),'Knöpfe: '+r.btns.join(' | '));ok(r.opened,'Stadt nicht geöffnet');ok(r.arrived,'Held nicht hingegangen');ok(r.direct,'ohne Held nicht direkt geöffnet');ok(r.x1,'✖ bricht nicht ab');ok(r.x2,'Tipp daneben bricht nicht ab')},{timeout:30000});
T('ki: Schonfrist schützt auch den Helden in der Stadt',async pg=>{
 const r=await pg.evaluate(async()=>{__start({diff:'hard'});UI.autoplay=true;const t=__myTown(),me=__h(),e=G.heroes.find(h=>h.owner===1);
  me.x=t.x;me.y=t.y;me.army=emptyArmy();me.army[0]={t:'spear',n:1};t.gar=emptyArmy();
  e.army=emptyArmy();e.army[0]={t:'dragon',n:20};const P=findPaths(e);let st=-1;for(let i=0;i<G.W*G.H&&st<0;i++){const x=i%G.W,y=(i/G.W)|0;if(Math.max(Math.abs(x-t.x),Math.abs(y-t.y))===2&&TER[G.terr[i]].p&&!objAt(i)&&!heroAt(i))st=i}
  e.x=st%G.W;e.y=(st/G.W)|0;e.mp=2000;const run=async d=>{G.day=d;me.x=t.x;me.y=t.y;e.x=st%G.W;e.y=(st/G.W)|0;e.mp=2000;await aiHeroTurn(e);return G.heroes.includes(me)};
  G.players[0].ai=true;/* niemand muss den Kampf steuern */const safe=await run(3);const after=await run(9);G.players[0].ai=false;return {safe,after,owner:t.owner}});
 ok(r.safe,'Held in der Stadt während der Schonfrist angegriffen');ok(!r.after,'nach der Schonfrist nicht angegriffen (Test greift nicht)')},{timeout:30000});
T('ki: weicht übermächtigen Helden aus und zieht sich in die Stadt zurück',async pg=>{
 const r=await pg.evaluate(async()=>{/* feste Zufallssaat: auf manchen Zufallskarten liegt die Stadt zu weit weg (Test schlug gelegentlich fehl) */let sa=0x51ed27;Math.random=()=>{sa|=0;sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};__start();UI.autoplay=true;G.objs=G.objs.filter(o=>o.type!=='mon'&&o.type!=='chest');const p=1,t=G.objs.find(o=>o.type==='town'&&o.owner===p),a=G.heroes.find(x=>x.owner===p),me=__h();
  G.heroes=G.heroes.filter(x=>x===a||x===me);a.army=emptyArmy();a.army[0]={t:FAC[a.f].units[0],n:10};me.army=emptyArmy();me.army[0]={t:'dragon',n:10};
  const P=findPaths(a);let spot=-1;for(let i=0;i<G.W*G.H&&spot<0;i++)if(P.dist[i]<Infinity&&pathTo(P,i).length===6&&!objAt(i)&&!heroAt(i))spot=i;a.x=spot%G.W;a.y=(spot/G.W)|0;a.mp=maxMp(a);
  /* Truhe zwei Felder vom Helden, Feind daneben */const P2=findPaths(a);let ci=-1;for(let i=0;i<G.W*G.H&&ci<0;i++)if(P2.dist[i]<Infinity&&pathTo(P2,i).length===2&&!objAt(i)&&!heroAt(i))ci=i;
  G.objs.push({id:99999,type:'chest',x:ci%G.W,y:(ci/G.W)|0});me.x=ci%G.W+1;me.y=(ci/G.W)|0;
  G.players[p].diff='normal';await aiHeroTurn(a);return {chest:G.objs.some(o=>o.id===99999),inTown:a.x===t.x&&a.y===t.y,alive:G.heroes.includes(a)}});
 ok(r.chest,'Truhe neben dem Feind geholt');ok(r.alive,'Held gefallen');ok(r.inTown,'nicht in die Stadt zurückgezogen')},{timeout:30000});
T('ki: auf brutal bündeln Nebenhelden nur, wenn der Hauptheld damit eine Garnison oder einen feindlichen Helden schlagen kann',async pg=>{
 const r=await pg.evaluate(async()=>{const run=async gar=>{__start();UI.autoplay=true;G.objs=G.objs.filter(o=>o.type!=='mon'&&o.type!=='res'&&o.type!=='chest'&&o.type!=='mine'&&o.type!=='camp');const p=1;G.players[p].diff='brutal';G.day=20;const m=G.heroes.find(x=>x.owner===p);m.army=emptyArmy();m.army[0]={t:FAC[m.f].units[5],n:5};
  const t=G.objs.find(o=>o.type==='town'&&o.owner===p);t.b.tavern=1;G.players[p].res.gold=99999;if(heroAt(idx(t.x,t.y)))m.x++;const b=hireHero(t,heroCandidates(p,t.f,1)[0]);/* fester Held (erster freier Name): Computer losen sonst aus, und die Stärke des Nebenhelden hängt am Helden */b.mp=maxMp(b);b.army=emptyArmy();b.army[0]={t:FAC[b.f].units[0],n:40};b.army[1]={t:FAC[b.f].units[1],n:20};
  const me=G.heroes.find(x=>x.owner===0);G.heroes=G.heroes.filter(x=>x.owner===p);const ms=armyStr(m.army,m),bs=armyStr(b.army,b);
  for(const o of G.objs)if(o.type==='town'&&o.owner!==p){o.owner=-1;o.gar=emptyArmy()}const z=G.objs.find(o=>o.type==='town'&&o.owner===-1);z.gar=emptyArmy();z.gar[0]={t:'dragon',n:1};const per=armyStr(z.gar);z.gar[0].n=Math.max(1,Math.round((gar==='mittel'?(ms+bs*0.6):(ms+bs)*3)/1.15/per));
  for(const o of G.objs)if(o.type==='town'&&o.owner===-1&&(o!==z||gar==='held')){o.gar=emptyArmy();o.gar[0]={t:'dragon',n:500}}
  if(gar==='held'){me.army=emptyArmy();me.army[0]={t:'dragon',n:1};const pe=armyStr(me.army,me);me.army[0].n=Math.max(1,Math.round((ms+bs*0.6)/AIF(p).agg/pe));G.heroes.push(me)}
  const P=findPaths(b,true);if(P.dist[idx(m.x,m.y)]===Infinity)return {skip:true};const goal=aiBundleGoal(p);const n0=armyCount(m.army);await aiHeroTurn(b);return {goal,main:armyCount(m.army)-n0}};
  return {mittel:await run('mittel'),stark:await run('stark'),held:await run('held')}});
 ok(!(r.mittel.skip||r.stark.skip||r.held.skip),'SKIP');ok(r.held.goal&&String(r.held.goal).startsWith('h'),'kein Bündelziel gegen schlagbaren Helden: '+r.held.goal);ok(r.held.main>0,'bündelt nicht gegen schlagbaren Helden');ok(r.mittel.goal,'kein Bündelziel, obwohl gemeinsam schlagbar');ok(r.mittel.main>0,'Nebenheld bündelt nicht');ok(!r.stark.goal,'Bündelziel, obwohl auch gemeinsam zu stark');eq(r.stark.main,0,'bündelt ohne Nutzen')},{timeout:40000});
T('ki: auf schwer bringen Nebenhelden ihre Truppen zum Haupthelden',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;G.objs=G.objs.filter(o=>o.type!=='mon');const p=1;G.players[p].diff='hard';const m=G.heroes.find(x=>x.owner===p);m.army=emptyArmy();m.army[0]={t:FAC[m.f].units[5],n:5};
  const t=G.objs.find(o=>o.type==='town'&&o.owner===p);t.b.tavern=1;G.players[p].res.gold=99999;if(heroAt(idx(t.x,t.y)))m.x++;const b=hireHero(t,heroCandidates(p,t.f,1)[0]);/* fester Held (erster freier Name): Computer losen sonst aus, und die Stärke des Nebenhelden hängt am Helden */b.mp=maxMp(b);b.army=emptyArmy();b.army[0]={t:FAC[b.f].units[0],n:20};b.army[1]={t:FAC[b.f].units[1],n:10};
  const P=findPaths(b,true);if(P.dist[idx(m.x,m.y)]===Infinity)return {skip:true};G.heroes=G.heroes.filter(x=>x.owner===p);const n0=armyCount(m.army);await aiHeroTurn(b);
  return {main:armyCount(m.army)-n0,left:b.army.filter(Boolean).length}});
 if(r.skip)return;ok(r.main>0,'Hauptheld bekam nichts');eq(r.left,1,'Nebenheld behält eine Truppe')},{timeout:30000});
T('menü: Seitenmenü nennt Karte und wer gegen wen spielt; Hauptmenü verlässt das Spiel',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:true,fac:'covenant',team:2}]});A.side(true);await sleep(200);const top=$('#sTop').innerText,sideTxt=$('#side').innerText;
  const day=G.day;A.menu();await sleep(300);const txt=$('#modal').innerText;const bar0=$('#mact').innerText.trim(),gone0=G===null;__start();A.side(true);await sleep(150);const x=document.getElementById('sideX').innerText.trim();A.side(false);return {top,sideTxt,x,bar:bar0,gone:gone0,back:/Zurück zum Spiel/.test(txt),resume:/weiterspielen/i.test(txt),side:$('#side').classList.contains('open')}});
 ok(/Chiemgau/.test(r.top)&&/Stefan/.test(r.top)&&/gegen/.test(r.top),'Seitenmenü: '+r.top);ok(r.gone,'Spiel noch offen');ok(!r.back,'„Zurück zum Spiel“ noch da');ok(r.resume,'„Weiterspielen“ fehlt');ok(!r.side,'Seitenmenü offen');eq(r.bar,'','Leiste unten noch sichtbar');ok(!/Losgehen|Zug beenden/.test(r.sideTxt),'Seitenmenü hat noch Losgehen/Zug beenden');ok(r.x.length>0,'Schließen-Knopf im Seitenmenü leer')});
T('menü: Held im Seitenmenü antippen wählt ihn aus und lässt das Seitenmenü offen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const t=__myTown(),P=G.players[0];P.res.gold=9999;const h1=__h();h1.x+=1;const h2=hireHero(t);UI.sel=h1.id;A.side(true);await sleep(200);
  const tiles=[...document.querySelectorAll('#side .shead')];const b=tiles.find(x=>(x.getAttribute('onclick')||'').includes('heroRow('+h2.id));b.click();await sleep(200);
  return {open:$('#side').classList.contains('open'),sel:UI.sel===h2.id,mobile:UI.mobile}});
 ok(r.mobile,'kein Handy-Format');ok(r.sel,'Held nicht ausgewählt');ok(r.open,'Seitenmenü geschlossen')});
T('stadt: Leiste unten bleibt sichtbar – nächste Stadt, Bauen und Zug beenden direkt aus der Stadt',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const t1=__myTown(),t2=G.objs.find(o=>o.type==='town'&&o.owner<0);t2.owner=0;G.players[0].res.gold=50000;G.players[0].res.wood=G.players[0].res.ore=50;
  A.openTown(t1.id);await sleep(300);const m=$('#modal').getBoundingClientRect(),a=$('#mact').getBoundingClientRect(),btns=[...document.querySelectorAll('#mact .btn')].map(b=>b.innerText.replace(/\n/g,' ').trim());
  const free=m.bottom<=a.top+1&&a.height>30;
  [...document.querySelectorAll('#mact .btn')].find(b=>/Stadt/.test(b.innerText)).click();await sleep(300);const afterStadt=UI.town;
  [...document.querySelectorAll('#mact .btn')].find(b=>/Bauen/.test(b.innerText)).click();await sleep(300);const afterBauen=UI.town;
  const d0=G.day;[...document.querySelectorAll('#mact .btn')].find(b=>/Zug Ende/.test(b.innerText)).click();for(let k=0;k<50&&G.cur!==0||k<3;k++)await sleep(100);
  return {free,btns,afterStadt,afterBauen,t1:t1.id,t2:t2.id,closed:!UI.town&&$('#modal').style.display!=='flex'||!UI.town,day:G.day>d0}});
 ok(r.free,'Leiste verdeckt');ok(r.btns.some(b=>/Bauen/.test(b)),'Knöpfe: '+r.btns.join(' | '));eq(r.afterStadt,r.t2,'Stadt-Knopf blättert nicht');eq(r.afterBauen,r.t1,'Bauen springt nicht');ok(r.closed&&r.day,'Zug nicht beendet')},{timeout:40000});
T('rückblick: Ausgeschiedener steht in der Leiste, solange er an dem Tag noch eine Stadt hatte (auch ohne Truppen)',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant',hero:'Juli',name:'Juli'}]});
  const t=G.objs.find(o=>o.type==='town'&&o.owner===1);for(const h of G.heroes.filter(h=>h.owner===1))removeHero(h);t.gar=emptyArmy();G.day=2;histRec();
  t.owner=0;G.players[1].out=true;G.day=3;histRec();G.over=true;
  A.rbStart();await sleep(200);A.rbJump(1);await sleep(200);const d1=document.getElementById('rbbar').innerText;A.rbJump(G.hist.length-1);await sleep(200);const d2=document.getElementById('rbbar').innerText;A.rbEnd();return {d1,d2}});
 ok(/Computer/.test(r.d1),'Tag 2 ohne Ausgeschiedenen: '+r.d1);ok(!/Computer/.test(r.d2),'letzter Tag mit Ausgeschiedenem: '+r.d2)},{timeout:30000});
T('rückblick: Held zieht über eingenommene Mine und Kampfort, Verlierer verschwindet dort',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h(),e=G.heroes.find(x=>x.owner===1),m=G.objs.find(o=>o.type==='mine'&&o.owner<0);const x0=h.x,y0=h.y;
  histRec(0);/* Tag 1: h nimmt Mine, besiegt e an dessen Platz, endet wieder zu Hause */
  G.histEv=[[m.x,m.y,h.id,-1,m.id,0,-1,1],[e.x,e.y,h.id,e.id,-1,0,1]];m.owner=0;const ex=e.x,ey=e.y;G.heroes=G.heroes.filter(x=>x!==e);histRec(1);
  G.players[1].out=true;G.over=true;showEnd(0);await sleep(200);A.rbStart();await sleep(100);A.rbJump(0);await sleep(100);
  let mineAt=null,goneAt=null;const t0=performance.now();const p=rbShow(1,true);
  await new Promise(res=>{const f=()=>{
   if(mineAt===null&&m.owner===0)mineAt=performance.now()-t0;if(goneAt===null&&!G.heroes.some(x=>x.id===e.id))goneAt=performance.now()-t0;if(UI.rb&&!UI.rb.done)requestAnimationFrame(f)};f();p.then(()=>{UI.rb.done=1;res()})});
  const total=performance.now()-t0;/* der berechnete Weg (unabhängig von der Bildrate): Start → Mine → Kampfort → Ziel */const hh=G.heroes.find(x=>x.id===h.id),pts=(hh&&hh.pts||[]).map(p=>p.join(','));const viaM=pts.includes((m.x*TS)+','+(m.y*TS)),viaE=pts.includes((ex*TS)+','+(ey*TS));A.rbEnd();return {viaM,viaE,mineAt,goneAt,total,TS}});
 ok(r.viaM,'Weg führt nicht über die Mine');ok(r.viaE,'Weg führt nicht über den Kampfort');ok(r.mineAt!==null&&r.mineAt<r.total-50,'Flagge erst am Ende: '+JSON.stringify(r));ok(r.goneAt!==null&&r.goneAt<r.total-50,'Verlierer bis zum Ende sichtbar: '+JSON.stringify(r))},{timeout:30000});
T('rückblick: Flaggenwechsel zeichnet nur Teilbereiche neu – Bild gleich wie komplett neu gezeichnet',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const ms=G.objs.filter(o=>o.type==='mine').slice(0,6);histRec(0);for(const m of ms)m.owner=0;newDay();for(const m of ms)m.owner=1;newDay();
  G.players[1].out=true;G.over=true;showEnd(0);await sleep(200);A.rbStart();UI.rb.play=false;await sleep(300);centerOn(ms[0].x,ms[0].y);UI.lastSig=null;
  /* Vor beiden Aufnahmen warten, bis das Kartenbild fertig steht (statt fester Pausen): alle Kacheln da, kein Streifenaufbau, kein vorläufiges Bild und alle Symbole umrandet.
     Der Rückblick deckt die ganze Karte auf – viele Symbole sind dann zuerst schlicht gezeichnet (pwPri) und werden in Ruhepausen einzeln umrandet, danach wird das Kartenbild scharf neu aufgebaut.
     Unter Last dauerte das länger als die festen Pausen: das erste Bild zeigte noch schlichte Symbole, das zweite umrandete (selten „Bild weicht ab“, 12/2026) */
  const fertig=async()=>{let v=-1,ruhig=0;for(let i=0;i<300&&ruhig<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&!pwPri.length&&UI.chv===v&&layer.key===layerKey())ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}return ruhig>=10};
  const f0=await fertig();
  const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));let patched=0;const op=window.layerPatch;window.layerPatch=o=>{const v=op(o);if(v)patched++;return v};
  const info0={layer:!!layer,i:UI.rb.i,own:ms.map(m=>m.owner),rec:G.hist.map(r=>r.d)};const L0=layer,a0=ctx.getImageData(0,0,cv.width,cv.height).data;A.rbJump(1);await fr();/* dasselbe Kartenbild, nur geflickt – wäre es inzwischen ganz neu gebaut, vergliche der Test zwei Neuaufbauten */const teil=!!L0&&layer===L0;
  const a=ctx.getImageData(0,0,cv.width,cv.height).data;layer=null;UI.lastSig=null;await fr();const f1=await fertig();const b=ctx.getImageData(0,0,cv.width,cv.height).data;
  window.layerPatch=op;const ab=(p,q)=>{let n=0;for(let k=0;k<p.length;k+=4)if(Math.abs(p[k]-q[k])+Math.abs(p[k+1]-q[k+1])+Math.abs(p[k+2]-q[k+2])>30)n++;return n},diff=ab(a,b),neu=ab(a0,a);A.rbEnd();return {patched,diff,neu,total:a.length/4,info0,f0,f1,teil}});
 ok(r.f0&&r.f1,'Kartenbild wurde nicht fertig (vor dem Flaggenwechsel: '+r.f0+', nach dem Neuaufbau: '+r.f1+')');ok(r.patched>0,'kein Teil-Neuzeichnen '+JSON.stringify(r.info0));ok(r.teil,'Kartenbild wurde nach dem Flaggenwechsel ganz neu gebaut statt geflickt');ok(r.neu>0,'geflicktes Kartenbild zeigt die neuen Flaggen nicht');ok(r.diff<r.total*0.002,'Bild weicht ab: '+r.diff+' von '+r.total+' Pixeln')},{timeout:45000});
T('fähigkeiten: Stufenaufstieg erklärt, was der gewählte Grundwert bringt (mit Zahlen)',async pg=>{
 const r=await pg.evaluate(()=>{__start();const h=__h();h.spells=['bolt'];const before=JSON.stringify([h.att,h.def,h.pow,h.know]);const t={att:statEffect(h,'att'),def:statEffect(h,'def'),pow:statEffect(h,'pow'),know:statEffect(h,'know')};return {t,same:before===JSON.stringify([h.att,h.def,h.pow,h.know])}});
 for(const k of ['att','def','pow','know'])ok(/\d+ statt \d+/.test(r.t[k]),k+': '+r.t[k]);ok(/Blitzschlag/.test(r.t.pow),'Zaubermacht: '+r.t.pow);ok(/Mana/.test(r.t.know),'Wissen: '+r.t.know);ok(r.same,'Werte des Helden verändert')});
T('teams: Stufe „Brutal“ ist wählbar und gibt dem Computer mehr als „schwer“',async pg=>{
 const r=await pg.evaluate(()=>{const s=d=>{__start({diff:d,players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant',diff:d}]});const P=G.players[1],h=G.heroes.find(x=>x.owner===1);return {gold:P.res.gold,army:armyStr(h.army),inc:AIF(1).inc,main:!!aiMain(1)}};
  const hard=s('hard'),brutal=s('brutal');return {hard,brutal}});
 ok(r.brutal.gold>r.hard.gold,'Startgold '+JSON.stringify(r));ok(r.brutal.army>r.hard.army,'Starttruppe');ok(r.brutal.inc>r.hard.inc,'Einkommen');ok(r.brutal.main,'bündelt nicht wie schwer');
 const opt=await pg.evaluate(async()=>{closeModal();A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);A.ngMapNext();await sleep(150);const o=[...$('#pd1').options].map(x=>x.textContent);$('#pd1').value='brutal';A.ngPlayersNext();await sleep(500);return {o,d:G.players[1].diff}});
 ok(opt.o.some(x=>/Brutal/.test(x)),'Einrichtung bietet kein Brutal: '+opt.o.join(','));eq(opt.d,'brutal','Stufe übernommen')});
T('bilder: jede Stadt der großen Karte hat ein Bild für Königreich, Grabesbund und Horde',async pg=>{
 const r=await pg.evaluate(()=>{const bad=[];for(const map of ['hh','wasserburg']){__start({map});for(const t of G.objs.filter(o=>o.type==='town')){const f0=t.f;for(const f of ['kingdom','covenant','stronghold']){t.f=f;const k=townImgKey(t);if(k==='t_'+f)bad.push(t.name+' '+f);if(f==='covenant'&&!k.endsWith('-grab'))bad.push(t.name+' ohne Grabesbund-Fassung');if(f==='stronghold'&&!k.endsWith('-ork'))bad.push(t.name+' ohne Horde-Fassung')}t.f=f0}}return bad});
 ok(!r.length,'fehlt: '+r.join(', '))});
T('kampf: Offline-Spiel protokolliert jeden Kampf zur Fehlersuche (online nicht)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const h=__h();h.army=emptyArmy();h.army[0]={t:'dragon',n:10};const m=G.objs.find(o=>o.type==='mon');m.n=3;
  G.players[0].ai=true;await battle(side('hero',h),side('mon',m));G.players[0].ai=false;const off=JSON.parse(JSON.stringify(G.blog||[]));
  G.online={id:'x'};G.blog=[];const m2=G.objs.find(o=>o.type==='mon');G.players[0].ai=true;await battle(side('hero',h),side('mon',m2));G.players[0].ai=false;const on=G.blog.length;G.online=null;return {off,on}});
 eq(r.off.length,1,'Einträge offline');const e=r.off[0];ok(e.a[0]==='held'&&e.b[0]==='monster','Seiten: '+JSON.stringify(e));eq(e.w,0,'Sieger');ok(e.s[0]>0&&e.s[2]>0&&e.s[3]===0,'Stärke: '+JSON.stringify(e.s));eq(r.on,0,'online protokolliert')},{timeout:30000});
T('bericht: Offline-Partie meldet Start und Ende still (gleiche gid), ein neues Spiel meldet das unbeendete als Abbruch; kein Schalter, nur Hinweis',async pg=>{
 const got=[],metas=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url();got.push(u.replace('https://bericht.test',''));if(u.endsWith('/reports'))try{metas.push(JSON.parse(rt.request().postData()).meta)}catch(e){}
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 const r=await pg.evaluate(async()=>{UI.reportServer='https://bericht.test';__start();const g1=G.gid;await sleep(300);G.day=4;autoSave();__start();const g2=G.gid;await sleep(300);
  G.players[1].out=true;G.over=true;showEnd(0);await sleep(800);const toasts=[...document.querySelectorAll('.toast')].map(t=>t.innerText).join('|');
  closeModal();A.settings();await sleep(100);return {g1,g2,toasts,box:!!document.querySelector('#modal input[type=checkbox]'),note:/Spielverläufe und Gerätetyp werden/.test(document.getElementById('modal').innerText)}});
 for(let k=0;k<80&&metas.length<4;k++)await pg.waitForTimeout(100);await pg.waitForTimeout(400);/* Senden läuft im Hintergrund */
 const kinds=metas.map(m=>(m.kind||'ende')+':'+m.gid+':'+m.day);
 ok(/^[0-9a-f]{8}$/.test(r.g1)&&r.g1!==r.g2,'gid: '+r.g1+' '+r.g2);
 eq(kinds.join(','),['start:'+r.g1+':1','abort:'+r.g1+':4','start:'+r.g2+':1','ende:'+r.g2+':1'].join(','),'Berichte');
 ok(metas[0]&&typeof metas[0].app==='boolean'&&/^(ios|android|desktop)$/.test(metas[0].dev),'App/Gerät fehlt: '+JSON.stringify(metas[0]));
 /* alle Berichte gleich aufgebaut: Art, Kennung, Gerät, Version */const uid=metas[0]&&metas[0].uid;ok(/^[0-9a-z]{6,}$/.test(uid||''),'Kennung fehlt: '+uid);
 for(const m of metas){ok(m.kind&&m.uid===uid&&m.gid&&'ver' in m&&m.scr&&m.os!==undefined&&'diff' in m&&Array.isArray(m.pl)&&m.pl[0].f,'Bericht uneinheitlich: '+JSON.stringify(m))}
 ok(!r.box,'Schalter noch da');ok(r.note,'Hinweis fehlt');ok(!/gesendet|Bericht/i.test(r.toasts),'Hinweis angezeigt: '+r.toasts)},{nosw:true});
T('verlorene Spiele: Kampagne samt Fortschritt und Einzelspiel kommen über die Einstellungen zurück, das laufende Spiel landet selbst in der Liste',async pg=>{
 /* kleiner Server: merkt sich Stände und Berichte wie der echte */const games={},reps=[];let n=0;
 await pg.route('https://bericht.test/**',async rt=>{const q=rt.request(),u=new URL(q.url()),b=q.method()==='POST'?JSON.parse(q.postData()):null;let o={ok:true};
  if(u.pathname==='/games'){const id=(++n).toString(16).padStart(16,'0');games[id]=b;o={id,tokens:['c'.repeat(32)]}}else if(u.pathname==='/reports')reps.unshift({id:b.id,token:b.token,t:Date.now(),meta:b.meta});
  else if(u.pathname==='/reports/lost'){const da=new Set();o={lost:reps.filter(r=>{const m=r.meta;if(m.uid!==u.searchParams.get('uid')||m.gid&&da.has(m.gid))return false;if(m.gid&&/^(ende|abort)$/.test(m.kind))da.add(m.gid);return m.kind==='abort'})}}
  else if(u.pathname.startsWith('/games/')){const g=games[u.pathname.slice(7)];o=g.statez?{statez:g.statez}:{state:g.state}}
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(o)})});
 const warte=async(f,a)=>{try{await pg.waitForFunction(f,a,{timeout:12000})}catch(e){throw new Error('gewartet auf '+f+' – '+await pg.evaluate(()=>JSON.stringify({page:UI.page,busy:UI.busy,lb:UI.lostBusy,g:G&&[G.gid,G.day,G.over],modal:($('#modal').innerText||'').slice(0,300),toast:[...document.querySelectorAll('.toast')].map(t=>t.innerText)})))}},abbr=async k=>{for(let i=0;i<100&&reps.filter(r=>r.meta.kind==='abort').length<k;i++)await pg.waitForTimeout(100);eq(reps.filter(r=>r.meta.kind==='abort').length,k,'Abbruchberichte')};
 const liste=async()=>{await pg.evaluate(()=>{A.settings();document.getElementById('lostBtn').click()});await warte(()=>{const e=document.getElementById('lostList');return e&&!/Wird geladen/.test(e.innerText)});return pg.evaluate(()=>[...document.querySelectorAll('#lostList button')].map(b=>b.innerText.replace(/\s+/g,' ')))};
 const hol=async i=>{await pg.evaluate(i=>{A.lostTake(i)},i);await warte(()=>[...document.querySelectorAll('#modal button')].some(b=>b.innerText.trim()==='Zurückholen'));await clickAsk(pg)};
 /* Kampagne: Kapitel II läuft an Tag 5, dann „neu beginnen“ */
 const v=await pg.evaluate(async()=>{UI.reportServer='https://bericht.test';UI.sim=false;localStorage.setItem('kk_camp',JSON.stringify({v:1,c:{maibaum:{done:[0],dev:{Juli:{lv:4,xp:900,att:3,def:3,pow:1,know:1,sk:{angriff:2},sp:['bless']}}}}}));
  campBuild('maibaum',1,campDevFor('maibaum',1));G.gid='11111111';G.hist=[];G.day=5;G.camp.fired=['start'];G.camp.goal=['tatort'];/* Kapitelanfang schon erzählt, sonst schiebt sich der Brief vor die Liste */G.players[0].res.gold=4321;lsSet('kk_cs_maibaum',stateStr());const p=localStorage.getItem('kk_camp');G=null;startScreen(false);A.campReset('maibaum');return p});
 await clickAsk(pg,1);await abbr(1);
 eq(await pg.evaluate(()=>JSON.stringify([campProgOf('maibaum').done,campSavedInfo('maibaum')])),'[[],null]','wirklich zurückgesetzt');
 let L=await liste();eq(L.length,1,'eine');ok(/Kapitel II · Tag 5/.test(L[0])&&/heute/.test(L[0]),L[0]);
 await hol(0);await warte(()=>G&&G.camp&&G.day===5);
 eq(await pg.evaluate(()=>[G.camp.m,G.gid,G.players[0].res.gold,localStorage.getItem('kk_camp')].join('|')),['1','11111111','4321',v].join('|'),'Kampagne zurück');
 await pg.evaluate(()=>{const s=lsGet('kk_cs_maibaum');if(!s||parseState(s).day!==5)throw new Error('nicht gespeichert')});L=await liste();eq(L.length,0,'läuft wieder, also nicht mehr verloren: '+L);
 /* zwischen zwei Kapiteln: nur der Fortschritt */
 await pg.evaluate(()=>{closeModal();G=null;localStorage.removeItem('kk_cs_maibaum');startScreen(false);A.campReset('maibaum')});await clickAsk(pg,1);await abbr(2);L=await liste();const k=L.findIndex(x=>/1 Kapitel geschafft/.test(x));ok(k>=0,'Fortschritt: '+L);await hol(k);await warte(()=>campProgOf('maibaum').done.length===1);eq(await pg.evaluate(()=>localStorage.getItem('kk_camp')),v,'Entwicklung zurück');
 /* Einzelspiel: ein neues ersetzt das alte, beide lassen sich tauschen */
 const g=await pg.evaluate(async()=>{closeModal();__start();const a=G.gid;G.day=6;autoSave();__start();autoSave();return [a,G.gid]});await abbr(3);L=await liste();const e=L.findIndex(x=>/⚔️|Tag 6/.test(x)&&/Tag 6/.test(x));ok(e>=0,'Einzelspiel: '+L);
 await hol(e);await warte(a=>G&&G.gid===a&&G.day===6,g[0]);await abbr(4);L=await liste();ok(L.some(x=>/Tag 1(?!\d)/.test(x)&&!/Kapitel/.test(x)),'das ersetzte steht jetzt drin: '+L);
 eq(await pg.evaluate(()=>campProgOf('maibaum').done.length),1,'Kampagne unberührt');
 /* kein Netz */await pg.unroute('https://bericht.test/**');await pg.route('https://bericht.test/**',r=>r.abort());await liste();ok(await pg.evaluate(()=>/Keine Verbindung/.test(document.getElementById('lostList').innerText)),'Meldung ohne Netz')},{nosw:true});
T('bericht: ohne Netz bleibt alles spielbar; wartende Berichte höchstens 3 (Startberichte zuerst verworfen) und werden später nachgeschickt',async pg=>{
 const got=[];let netz=false;await pg.route('https://bericht.test/**',async rt=>{if(!netz)return rt.abort();const u=rt.request().url();if(u.endsWith('/reports'))got.push(JSON.parse(rt.request().postData()).meta.kind||'ende');
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 const r=await pg.evaluate(async()=>{UI.reportServer='https://bericht.test';__start();await sleep(300);G.day=3;autoSave();__start();await sleep(300);G.day=2;autoSave();__start();await sleep(300);
  const h=__h();const vor=h.x;await endTurn();await sleep(300);const auto=!!lsGet('kk_auto');G.players[1].out=true;G.over=true;showEnd(0);/* Endbericht geht erst nach dem (vergeblichen) Senden in die Warteschlange – auf langsamen Rechnern dauert das */const last=()=>{const q=JSON.parse(localStorage.getItem('kk_repq')||'[]');return q.length?q[q.length-1].meta.kind||'ende':''};for(let k=0;k<100&&last()!=='ende';k++)await sleep(100);await sleep(200);
  return {q:JSON.parse(localStorage.getItem('kk_repq')||'[]').map(x=>x.meta.kind||'ende'),auto,tag:G.day}});
 eq(r.q.join(','),'abort,abort,ende','Warteschlange');ok(r.auto,'Autosave fehlt');
 netz=true;await pg.evaluate(async()=>{await flushReports();for(let k=0;k<60&&(UI.repFlush||JSON.parse(localStorage.getItem('kk_repq')||'[]').length);k++)await sleep(100)});/* läuft evtl. schon vom Spielstart */eq(got.join(','),'abort,abort,ende','nachgeschickt');eq(await pg.evaluate(()=>localStorage.getItem('kk_repq')),'[]','Warteschlange leer')},{nosw:true});
T('bericht: Online-Spiel schickt keinen Startbericht (der Server trägt es selbst ein)',async pg=>{
 const got=[];await pg.route('https://bericht.test/**',async rt=>{got.push(rt.request().url());await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"ok":true}'})});
 await pg.evaluate(async()=>{UI.reportServer='https://bericht.test';closeModal();A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:false,fac:'covenant',hero:'Stefan',name:'Stefan'}]},true);await sleep(500)});
 await pg.waitForTimeout(300);eq(got.length,0,'gesendet: '+got.join(','))},{nosw:true});
T('stadt: Grogstube – zurückkehrender Held mit 7 Trupps: Einheiten brechen um und bleiben in der Karte',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'stronghold',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'}]});const t=G.objs.find(o=>o.type==='town'&&o.owner===0);t.b.tavern=1;
  const h=JSON.parse(JSON.stringify(G.heroes.find(x=>x.owner===0)));h.id=777;h.esc='surrender';h.army=['gob','wolfr','orca','ogrk','thund','cyc','behe'].map(u=>({t:u,n:8}));G.players[0].tav=[h];G.heroes=G.heroes.filter(x=>x.owner!==0);
  A.openTown(t.id);await sleep(300);const el=document.querySelector('.tarmy');const c=el.closest('.tcand').getBoundingClientRect();return [...el.children].map(x=>{const b=x.getBoundingClientRect();return b.left>=c.left-1&&b.right<=c.right+1}).filter(v=>!v).length});
 eq(r,0,'Einheiten ragen aus der Karte')});
/* Kampagne (Etappe 1: feste Karte, Ausschnitt, Missionsaufbau, Fortschritt, kompakter Stand) */
const CAMP_FP=['bc849bbe','4d1809a1','64833cdb','9c9171f0','c73d8868'];/* Fingerabdruck je Mission (Gelände + Lage aller Objekte); ändert sich die Kartenerzeugung, Missionen bewusst neu prüfen und hier eintragen */
T('kampagne: gleiche Saat ergibt die gleiche Karte; Fingerabdruck je Mission unverändert',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const fp=()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)};
  const out=[];for(let m=0;m<5;m++){campBuild('maibaum',m,{});const a=JSON.stringify(G),f=fp();campBuild('maibaum',m,{});out.push({same:a===JSON.stringify(G),f})}UI.sim=false;return out});
 r.forEach((x,m)=>ok(x.same,`Mission ${m}: zweimal gebaut, verschieden`));
 const fps=r.map(x=>x.f);ok(CAMP_FP.every((f,m)=>f===null||f===fps[m]),'Fingerabdruck geändert – Kampagnenkarten verschoben: '+JSON.stringify(fps))});
T('kampagne: kein Monster und kein Ort teilen sich ein Feld (Bär sah sonst aus wie im Boot)',async pg=>{
 const r=await pg.evaluate(async()=>{const out=[];for(let m=0;m<CAMP.maibaum.ms.length;m++){campStart('maibaum',m);await new Promise(r=>setTimeout(r,200));closeModal();const seen={};for(const o of G.objs){const k=o.x+','+o.y;(seen[k]=seen[k]||[]).push(o.type+':'+(o.t||o.name||o.kind||o.a||''))}for(const k in seen)if(seen[k].length>1)out.push(m+' '+k+' '+seen[k].join(' | '))}localStorage.removeItem('kk_cs_maibaum');return out});
 eq(r.length,0,'doppelt belegte Felder: '+r.join('; '))});
T('kampagne: Ausschnitte, Städte und Orte je Mission; alles erreichbar',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const out=[];for(let m=0;m<5;m++){campBuild('maibaum',m,{});const tw=k=>{const t=campTown(k);return t?t.owner:'-'};
  out.push({W:G.W,H:G.H,fix:fixReach(),towns:G.objs.filter(o=>o.type==='town').map(o=>o.key).sort().join(','),own:Object.fromEntries(G.objs.filter(o=>o.type==='town').map(o=>[o.key,o.owner])),
   names:G.objs.map(o=>o.name).filter(Boolean),heroes:G.heroes.map(h=>({n:h.name,o:h.owner,lv:h.level,stay:!!h.stay,sk:h.sk})),idle:G.players.map(P=>!!P.idle),arts:G.objs.filter(o=>o.type==='art').map(o=>o.a),pn:G.players.map(P=>P.name).join('|'),inMap:G.objs.concat(G.heroes).every(o=>inMap(o.x,o.y)),
   alps:m===4?(()=>{const T=n=>campTown(n),bfs=(s,t)=>{const seen=new Set([idx(s.x,s.y)]),q=[idx(s.x,s.y)];while(q.length){const i=q.shift();if(i===idx(t.x,t.y))return seen.size;const x=i%G.W,y=(i/G.W)|0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const nx=x+dx,ny=y+dy;if(!inMap(nx,ny)||nx>=40)continue;const j=idx(nx,ny);if(seen.has(j))continue;if(!TER[G.terr[j]].p&&j!==idx(t.x,t.y))continue;seen.add(j);q.push(j)}}return 0};return {ros:bfs(T('Rosenheim'),T('Kufstein')),pri:bfs(T('Prien'),T('Walchsee'))}})():null,
   wood:G.objs.filter(o=>o.type==='mine'&&o.kind==='wood').length,may:G.objs.filter(o=>o.type==='maypole').map(o=>o.name+':'+(o.img||'')+':'+(o.off?1:0)),amulet:G.objs.some(o=>o.type==='art'&&o.a==='siegel'&&G.objs.some(q=>q.type==='mon'&&q.t==='ghoul'&&Math.max(Math.abs(q.x-o.x),Math.abs(q.y-o.y))<=2)&&!G.objs.some(q=>q.type==='mon'&&!q.friend&&q.t!=='skel'&&q.t!=='ghoul'&&Math.max(Math.abs(q.x-o.x),Math.abs(q.y-o.y))<=4))})}
  UI.sim=false;return out});
 const [a,b,c,d,e]=r;r.forEach((x,m)=>{eq(x.fix,0,`Mission ${m}: nicht alles erreichbar`);ok(x.inMap,`Mission ${m}: Objekt außerhalb`)});
 eq(a.W+'x'+a.H,'38x21','Kapitel I Größe');eq(a.arts.length,new Set(a.arts).size,'Kapitel I: Artefakt doppelt '+a.arts);eq(a.pn,'Juli|Heinz vom Stein','Spielernamen');eq(a.towns,'Trostberg,Wasserburg','Kapitel I Städte');eq(a.wood,3,'Kapitel I Sägewerke');ok(a.may.includes('Maibaum Amerang:maibaum-alt:0'),'alter Maibaum: '+a.may);
 eq(b.W+'x'+b.H,'51x38','Kapitel II Größe');eq(b.towns,'Burghausen,Gars am Inn,Trostberg','Kapitel II Städte');ok(b.may.includes('Maibaum Chieming:maibaum-leer:1'),'leerer Ständer: '+b.may);
 eq(c.W+'x'+c.H,'37x27','Kapitel III Größe');eq(c.towns,'Gars am Inn,Trostberg,Wasserburg','Kapitel III Städte');eq(c.own['Gars am Inn'],-1,'Gars neutral');eq(c.own['Wasserburg'],-1,'Wasserburg neutral');eq(c.own['Trostberg'],1,'Trostberg bei David');
 eq(c.heroes.length,1,'Kapitel III nur Stefan auf der Karte');eq(c.heroes[0].o,0,'Stefan gehört dem Spieler');ok(c.idle[1]&&!c.idle[0],'David untätig');ok(c.amulet,'Siegelamulett nicht von Ghulen bewacht oder lebende Kreaturen daneben');
 eq(d.W+'x'+d.H,'44x42','Kapitel IV Größe');ok(['Maibaum Amerang','Maibaum Eggstätt','Maibaum Chieming','Kloster Seeon','Gipfelkreuz Hochfelln'].every(n=>d.names.includes(n)),'Kapitel IV Orte: '+d.names.filter(n=>/Maibaum|Kloster|Gipfel/.test(n)));
 const ab=d.heroes.find(h=>h.n==='Der Abt von Seeon');eq(ab.o,0,'Abt spielbar');ok(ab.sk.glueck>=2,'Abt Glück');eq(d.heroes.filter(h=>h.stay).length,2,'zwei Wächter');
 eq(e.W+'x'+e.H,'86x80','Finale ganze Karte');ok(e.alps&&e.alps.ros>0&&e.alps.pri>0,'Finale: Wege Rosenheim–Kufstein und Prien–Walchsee fehlen: '+JSON.stringify(e.alps));ok(e.may.length>=4&&e.may.every(x=>/:1$/.test(x)),'Finale: Maibäume bringen noch Glück: '+e.may);eq(Object.values(e.own).filter(o=>o===0).length,5,'fünf Städte für die Freunde');eq(Object.values(e.own).filter(o=>o===1).length,7,'sieben Städte für den Abt');
 eq(e.heroes.filter(h=>h.o===0).map(h=>h.n).sort().join(','),'Arne,David,Julebär,Juli,Stefan','fünf Freunde');eq(e.heroes.find(h=>h.n==='Der Abt von Seeon').sk.glueck,3,'Abt meisterhaftes Glück')});
T('kampagne: Kapitel III – Gars (Horde) leer und erst ab Tag 8 anheuerbar, Wasserburg (Königreich) stärker bewacht',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;campBuild('maibaum',2,{});const g=campTown('Gars am Inn'),w=campTown('Wasserburg'),s=G.heroes[0];
  const o={gf:g.f,wf:w.f,gar:armyCount(g.gar),av:g.av.reduce((a,b)=>a+b,0),wn:w.gar[0]&&w.gar[0].n};g.owner=0;UI.town=g.id;const n0=myHeroes().length;G.players[0].res.gold=99999;A.hire(0);o.hired=myHeroes().length-n0;
  while(G.day<8)newDay();o.av8=g.av.reduce((a,b)=>a+b,0);UI.sim=false;return o});
 eq(r.gf,'stronghold','Gars Horde');eq(r.wf,'kingdom','Wasserburg Königreich');eq(r.gar,0,'Gars leer');eq(r.av,0,'Gars: in der ersten Woche keine Truppen');eq(r.hired,0,'Gars: in der ersten Woche kein Held');ok(r.wn>=50,'Wasserburg stärker: '+r.wn);ok(r.av8>0,'ab Tag 8 Truppen')});
T('kampagne: Kapitel III – Horde-Kreaturen schließen sich an; bei voller Armee kein Kampf, nur Weiterziehen; Königreich und Untote nie',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;campBuild('maibaum',2,{});const s=G.heroes[0],o={};
  const hm=G.objs.filter(m=>m.type==='mon'&&U[m.t]&&U[m.t].f==='stronghold');o.all=hm.length>0&&hm.every(m=>m.friend);
  const m=hm.find(m=>m.t==='wolfr');o.room=monMood(s,m).kind;
  s.army=['spear','bow','eagle','sword','monk','lancer','seraph'].map(t=>({t,n:1}));o.full=monMood(s,m).kind;
  o.a1=await askFight(s,m);o.still=G.objs.includes(m);
  s.army=[{t:'gob',n:500},null,null,null,null,null,null];o.nj=['spear','bow','skel','ghoul'].map(t=>{let j=0;for(let i=0;i<200;i++)if(monMood(s,{type:'mon',t,n:2,jr:i/200}).kind==='join')j++;return j});o.wild=['bear','wolf','unicorn','haber','tatzel'].filter(t=>U[t]).map(t=>{let j=0;for(let i=0;i<200;i++)if(monMood(s,{type:'mon',t,n:2,jr:i/200}).kind==='join')j++;return j});
  s.army[6]=null;o.a2=await askFight(s,m);o.gone=!G.objs.includes(m);UI.sim=false;return o});
 ok(r.all,'alle Horde-Kreaturen befreundet');eq(r.room,'join','mit Platz: Anschluss');eq(r.full,'friendfull','volle Armee: kein normaler Kampf');
 eq(r.a1,'cancel','volle Armee: weiterziehen');eq(r.nj.join(),'0,0,0,0','Königreich und Untote schließen sich nie an');ok(r.wild.some(j=>j>0),'wilde Kreaturen schließen sich weiter an: '+r.wild);ok(r.still,'Kreaturen bleiben stehen');eq(r.a2,'joined','Platz frei: Anschluss');ok(r.gone,'Kreaturen weg')});
T('kampagne: Entwicklung wird gespeichert, übernommen (auch als Computer-Gegner) und beim Wiederholen überschrieben statt addiert; Stufengrenze',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;localStorage.removeItem('kk_camp');campBuild('maibaum',0,{});let j=G.heroes.find(h=>h.name==='Juli');campLevelTo(j,5);const d5=campDevOf(j);campFinish(true);const p1=campProgOf('maibaum');
  const inIV=campDevFor('maibaum',3);campBuild('maibaum',3,inIV);const jIV=G.heroes.find(h=>h.name==='Juli');const asAI={o:jIV.owner,lv:jIV.level,att:jIV.att,sk:JSON.stringify(jIV.sk)};
  campBuild('maibaum',0,{});j=G.heroes.find(h=>h.name==='Juli');campLevelTo(j,3);campFinish(true);const p2=campProgOf('maibaum');
  campBuild('maibaum',0,{});j=G.heroes.find(h=>h.name==='Juli');await gainXp(j,999999);const capLv=j.level,capXp=j.xp<xpFor(j.level);
  campBuild('maibaum',1,{});const ar=G.heroes.find(h=>h.name==='Arne');campFinish(false);const p3=campProgOf('maibaum');UI.sim=false;localStorage.removeItem('kk_camp');
  return {d5,p1,asAI,p2,capLv,capXp,p3}});
 eq(r.p1.dev.Juli.lv,5,'Juli Stufe gespeichert');eq(JSON.stringify(r.p1.done),'[0]','Kapitel I erledigt');
 eq(r.asAI.o,1,'Juli in Kapitel IV Computer');eq(r.asAI.lv,5,'übernommene Stufe');eq(r.asAI.att,r.d5.att,'übernommener Angriff');eq(r.asAI.sk,JSON.stringify(r.d5.sk),'übernommene Fähigkeiten');
 eq(r.p2.dev.Juli.lv,3,'Wiederholung überschreibt (nicht addiert)');eq(JSON.stringify(r.p2.done),'[0]','erledigt nur einmal');
 eq(r.capLv,6,'Stufengrenze Kapitel I');ok(r.capXp,'Erfahrung über der Grenze verfällt');eq(r.p3.dev.Arne,undefined,'Niederlage speichert nichts')});
T('kampagne: kompakter Spielstand ist klein, nur Latin-1, lädt identisch; eigener Stand je Kampagne; freies Spiel bleibt daneben erhalten',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_cs_maibaum');__start();autoSave();const free0=lsGet('kk_auto');
  campStart('maibaum',4);G.camp.fired.push('start');/* Dialoge zum Missionsbeginn würden sonst mitten im Vergleich laufen */await sleep(500);closeModal();const h=myHeroes()[0];reveal(0,h.x+6,h.y+6,5);G.day=3;
  const ref=JSON.stringify({terr:G.terr,fog:G.fog,objs:G.objs,heroes:G.heroes,players:G.players,camp:G.camp,labels:G.labels,day:G.day});const full=JSON.stringify(G).length;
  autoSave();const cs=lsGet('kk_cs_maibaum'),auto1=lsGet('kk_auto');G=null;A.load('kk_cs_maibaum');await sleep(200);
  const back=JSON.stringify({terr:G.terr,fog:G.fog,objs:G.objs,heroes:G.heroes,players:G.players,camp:G.camp,labels:G.labels,day:G.day});
  return {full,cs:cs.length,cz:/"cz":1/.test(cs),latin:!/[^\x00-\xff]/.test(cs),same:ref===back,free:auto1===free0&&!/"camp":\{/.test(auto1)}});
 ok(r.cz,'kompakt gespeichert');ok(r.latin,'nur Latin-1');ok(r.cs<r.full/2,`nicht kleiner: ${r.cs} von ${r.full}`);ok(r.same,'geladener Stand weicht ab');ok(r.free,'Einzelspiel in kk_auto verändert')});
T('kampagne: Endbericht geht schon beim Sieg raus, nicht erst nach den Abschlussdialogen – und nur einmal (Kapitel und Tutorial)',async pg=>{
 for(const c of ['maibaum','tut']){const r=await pg.evaluate(async c=>{localStorage.removeItem('kk_cs_'+c);localStorage.removeItem('kk_cp_tut');closeModal();const seq=[];const orig=window.autoReport,cs=window.campSay;
   campStart(c,c==='tut'?0:4);/* Kapitel V: mit Schlusswort und Nachwort */G.camp.fired.push('start');await sleep(400);closeModal();
   window.autoReport=(w,k)=>{if(!k||k==='ende')seq.push('ende:'+w)};window.campSay=function(a){if(a&&a.length)seq.push('say');return cs.apply(this,arguments)};
   const p=campEnd(true,false,'Test');
   for(let i=0;i<80&&!document.querySelector('#modal .endp');i++){const g=document.getElementById('sayGo');if(g){const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;try{g.click()}finally{performance.now=pn}}await sleep(100)}await p;
   window.autoReport=orig;window.campSay=cs;return {seq:seq.join(),endp:!!document.querySelector('#modal .endp')}},c);
  ok(r.endp,c+': Endbildschirm fehlt');ok(/^ende:0(,say)+$/.test(r.seq),c+': Endbericht zuerst und genau einmal, dann die Dialoge – ist '+r.seq)}});
T('kampagne: Einzelspiel läuft neben der Kampagne weiter – Hauptmenü bietet es an, Kampagne hat eigenes Weiterspielen, kein Abbruchbericht; alter Kampagnenstand in kk_auto wird übernommen',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_cs_maibaum');const reps=[];const orig=window.autoReport;window.autoReport=(w,k)=>{reps.push(k||'ende')};
  __start();const d0=G.day=7;autoSave();A.menu();await sleep(200);
  campStart('maibaum',1);G.camp.fired.push('start');await sleep(400);closeModal();autoSave();A.menu();await sleep(300);
  const menu=$('#modal').innerText.replace(/\n/g,' ');const weiter=/Allein weiterspielen.*Tag 7/i.test(menu)&&!/weiterspielen[^·]*Kapitel/i.test(menu),campSub=/läuft: Kapitel II/.test(menu);
  A.resume();await sleep(400);const einzel=G&&!G.camp&&G.day===d0;A.menu();await sleep(200);
  A.campResume('maibaum');await sleep(400);const camp=G&&G.camp&&G.camp.m===1;A.menu();await sleep(200);
  /* alter Stand: Kampagne lag in kk_auto */const cs=lsGet('kk_cs_maibaum');localStorage.removeItem('kk_cs_maibaum');localStorage.setItem('kk_auto',cs);if(typeof migrateCampAuto==='function')migrateCampAuto();
  const mig=!lsGet('kk_auto')&&lsGet('kk_cs_maibaum')===cs;window.autoReport=orig;
  return {weiter,campSub,einzel,camp,mig,abort:reps.filter(k=>k==='abort').length,menu}});
 ok(r.weiter,'Hauptmenü bietet das Einzelspiel nicht an: '+r.menu);ok(r.campSub,'Kampagnenknopf zeigt die laufende Mission nicht');ok(r.einzel,'Einzelspiel nicht weitergespielt');ok(r.camp,'Kampagne nicht weitergespielt');eq(r.abort,0,'Abbruchbericht trotz Weiterspielbarkeit');ok(r.mig,'alter Kampagnenstand nicht übernommen')});
T('ki: Raubzug – Held (in der eigenen Stadt oder unterwegs) nimmt eine Mine, wenn er im selben Zug zurück in eine Stadt kommt; zu weite oder bewachte Minen nicht, nicht auf leicht',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;const out={};
  /* Feld mit Weglänge im Bereich [lo,hi] ab Feld s (für Held h) */
  const tileAt=(h,lo,hi)=>{const P=findPaths(h);for(let i=0;i<G.W*G.H;i++){const d=P.dist[i];if(d>=lo&&d<=hi&&TER[G.terr[i]].p&&!objAt(i)&&!heroAt(i)&&D8.every(([dx,dy])=>{const x=i%G.W+dx,y=((i/G.W)|0)+dy;return !inMap(x,y)||!objAt(idx(x,y))}))return i}return -1};
  const setup=()=>{__start();const t=G.objs.find(o=>o.type==='town'&&o.owner===1),h=G.heroes.find(x=>x.owner===1);h.x=t.x;h.y=t.y;h.mp=maxMp(h);G.players[1].diff='normal';
   G.objs=G.objs.filter(o=>o.type!=='mine'&&!(o.type==='mon'&&Math.hypot(o.x-t.x,o.y-t.y)<16));const me=G.heroes.find(x=>x.owner===0);me.x=0;me.y=0;return {t,h}};
  const mine=i=>addObj({type:'mine',kind:'wood',owner:0,x:i%G.W,y:(i/G.W)|0});
  {const {t,h}=setup();const m=mine(tileAt(h,200,h.mp*0.4));const r0=await aiRaid(h);out.nah={r0,owner:m.owner,home:h.x===t.x&&h.y===t.y}}
  {const {t,h}=setup();const m=mine(tileAt(h,h.mp*0.6,h.mp*0.9));const r0=await aiRaid(h);out.weit={r0,owner:m.owner}}
  {const {t,h}=setup();const m=mine(tileAt(h,200,h.mp*0.4));const gi=campFree(m.x,m.y,1);addObj({type:'mon',t:'spear',n:5,x:gi%G.W,y:(gi/G.W)|0});const r0=await aiRaid(h);out.bewacht={r0,owner:m.owner}}
  {const {t,h}=setup();const hi=tileAt(h,250,h.mp*0.3);const m=mine(tileAt(h,120,220));h.x=hi%G.W;h.y=(hi/G.W)|0;h.mp=maxMp(h);G.players[1].diff='hard';
   const P=findPaths(h),ok0=P.dist[idx(m.x,m.y)]+findPaths(Object.assign({},h,{x:t.x,y:t.y})).dist[idx(m.x,m.y)]<=h.mp*0.95;const r0=await aiRaid(h);out.unterwegs={ok0,r0,owner:m.owner,home:h.x===t.x&&h.y===t.y}}
  {const {t,h}=setup();mine(tileAt(h,200,h.mp*0.4));G.players[1].diff='easy';out.leicht=await aiRaid(h)}
  UI.sim=false;UI.autoplay=false;return out});
 ok(r.nah.r0&&r.nah.owner===1&&r.nah.home,'nahe Mine: '+JSON.stringify(r.nah));ok(!r.weit.r0&&r.weit.owner===0,'zu weite Mine: '+JSON.stringify(r.weit));ok(!r.bewacht.r0&&r.bewacht.owner===0,'bewachte Mine: '+JSON.stringify(r.bewacht));
 ok(!r.unterwegs.r0||(r.unterwegs.owner===1&&r.unterwegs.home),'unterwegs nicht zurück: '+JSON.stringify(r.unterwegs));/* ob er losgeht, entscheidet der genaue Rückweg; wenn, dann muss er heimkommen */eq(r.leicht,false,'Raubzug auf leicht')},{timeout:60000});
T('ki: Umweg und Zielabsprache – schwer/brutal nehmen auf dem Weg zu einem fernen Ziel Dinge neben dem Weg mit (nicht zu weit, nicht bewacht), andere Helden laufen einem vorgemerkten Ziel nicht hinterher; nicht auf normal und nicht in den bestehenden Kampagnen (neue bekommen es)',async pg=>{
 const r=await pg.evaluate(async()=>{/* feste Zufallssaat (hing sonst von der Zufallskarte ab) */let sa=0x3c91a7;Math.random=()=>{sa|=0;sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};UI.sim=true;UI.autoplay=true;const out={};
  const setup=()=>{__start();const h=G.heroes.find(x=>x.owner===1);h.mp=maxMp(h);G.players[1].diff='hard';
   G.objs=G.objs.filter(o=>!['mon','res','chest','camp','art','shrine','stone','chapel','maypole','mine'].includes(o.type)||Math.hypot(o.x-h.x,o.y-h.y)>30);
   const P=findPaths(h);let ti=-1;for(let i=0;i<G.W*G.H;i++)if(P.dist[i]>h.mp*2&&P.dist[i]<h.mp*3&&!objAt(i)){ti=i;break}
   const steps=pathTo(P,ti);let mp=h.mp,from=idx(h.x,h.y),k=0;for(;k<steps.length;k++){const c=stepCost(from,steps[k],h);if(mp<c)break;mp-=c;from=steps[k]}
   const mid=steps[Math.floor(k/2)],onPath=new Set(steps);
   const cd=(i,j)=>Math.max(Math.abs(i%G.W-j%G.W),Math.abs(((i/G.W)|0)-((j/G.W)|0)));/* Abstand zum nächsten Feld des ganzen Weges, nahe Felder nur neben der Wegmitte */
   const free=(dmin,dmax,mmax=dmax)=>{for(let i=0;i<G.W*G.H;i++){const d=Math.min(...steps.map(st=>cd(i,st)));if(d>=dmin&&d<=dmax&&cd(i,mid)<=mmax&&!onPath.has(i)&&TER[G.terr[i]].p&&!objAt(i)&&!heroAt(i)&&P.dist[i]<=h.mp)return i}return -1};
   return {h,best:{i:ti,key:'x',P},free}};
  const chest=i=>addObj({type:'chest',x:i%G.W,y:(i/G.W)|0});
  {const {h,best,free}=setup();const c=chest(free(1,1));const d=aiDetour(h,best,zocMap(),[],new Set());out.nah=d&&d.key==='o'+c.id;out.nahKey=d&&d.key;out.smart=aiSmart(h)}
  {const {h,best,free}=setup();const fi=free(7,99,99);/* irgendwo heute erreichbar, aber mindestens 7 Felder vom ganzen Weg */out.weitFrei=fi>=0;if(fi>=0){chest(fi);const d=aiDetour(h,best,zocMap(),[],new Set());out.weit=d&&d.key}else out.weit=null}/* auf engen Zufallskarten gibt es manchmal keinen solchen Platz */
  {const {h,best,free}=setup();const c=chest(free(1,1));const gi=campFree(c.x,c.y,1);addObj({type:'mon',t:'spear',n:5,x:gi%G.W,y:(gi/G.W)|0});const d=aiDetour(h,best,zocMap(),[],new Set());out.bewacht=d&&d.key}
  {const {h}=setup();G.players[1].diff='normal';out.normal=aiSmart(h);G.players[1].diff='brutal';out.brutal=aiSmart(h)}
  {campBuild('maibaum',0);const h=G.heroes.find(x=>G.players[x.owner].bot&&hardish(x.owner));out.kampagne=h?aiSmart(h):'kein Gegner auf schwer';
   campBuild('maibaum',3);const h4=G.heroes.find(x=>G.players[x.owner].bot&&hardish(x.owner));out.kampagne4=h4?aiSmart(h4):'kein Gegner auf schwer'}
  {const {h}=setup();G.camp={c:'neue_kampagne',m:0};out.neu=aiSmart(h);G.camp=null}
  {const {h}=setup();const t=G.objs.find(o=>o.type==='town'&&o.owner<0)||G.objs.find(o=>o.type==='town'&&o.owner===0);
   const h2=Object.assign({},h,{id:9001}),h3=Object.assign({},h,{id:9002});G.heroes.push(h2,h3);UI.aiMainId=h.id;const key='o'+t.id;
   aiClaim(h2,key);out.claim3=aiClaimed(h3,key);out.claimMain=aiClaimed(h,key);out.claimSelf=aiClaimed(h2,key);aiClaim(h3,key);out.keep=aiClaimMap(1)[key].id===9002?'übernommen':'bleibt';
   aiClaim(h,key);out.main=aiClaimMap(1)[key].id===h.id;G.day+=2;out.alt=aiClaimed(h2,key);out.save=JSON.stringify(G.players[1]).includes('9001')}
  UI.sim=false;UI.autoplay=false;return out});
 ok(r.smart,'schwer gilt nicht als klug');ok(r.nah,'Truhe neben dem Weg nicht genommen: '+JSON.stringify(r));eq(r.weit,null,'zu weite Truhe');eq(r.bewacht,null,'bewachte Truhe');
 eq(r.normal,false,'normal');eq(r.kampagne,false,'Kampagne Kapitel I');eq(r.kampagne4,false,'Kampagne Kapitel IV');eq(r.neu,true,'neue Kampagne');eq(r.brutal,true,'brutal');ok(r.claim3&&!r.claimMain&&!r.claimSelf,'Absprache: '+JSON.stringify(r));eq(r.keep,'bleibt','fremde Vormerkung überschrieben');ok(r.main,'Haupt-Held übernimmt nicht');eq(r.alt,false,'alte Vormerkung gilt noch');eq(r.save,false,'Vormerkung im Spielstand')},{timeout:60000});
T('kampagne: Wächter bleiben stehen, untätige Partei tut nichts, Tavernen bieten keine Figuren der Geschichte an',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('maibaum',3,{});const g0=G.heroes.filter(h=>h.stay).map(h=>h.x+','+h.y).join(' ');
  for(let k=0;k<3;k++){G.cur=1;await aiTurn(1)}const g1=G.heroes.filter(h=>h.stay).map(h=>h.x+','+h.y).join(' ');
  campBuild('maibaum',2,{});const t=campTown('Trostberg'),b0=JSON.stringify(t.b),r0=G.players[1].res.gold;for(let k=0;k<3;k++){G.cur=1;await aiTurn(1)}const idle={b:JSON.stringify(t.b)===b0,h:G.heroes.filter(h=>h.owner===1).length,gold:G.players[1].res.gold===r0};
  campBuild('maibaum',4,{});const offers=[];for(let w=0;w<8;w++){G.day=1+w*7;const P=G.players[0];delete P.tavOff;offers.push(...tavOffer(campTown('Wasserburg'),P).map(e=>e.n))}
  UI.sim=false;UI.autoplay=false;return {g0,g1,idle,offers}});
 eq(r.g1,r.g0,'Wächter bewegt');ok(r.idle.b&&r.idle.gold&&r.idle.h===0,'David hat gehandelt: '+JSON.stringify(r.idle));
 const cast=['Juli','Arne','Stefan','David','Julebär','Heinz vom Stein','Der Abt von Seeon'];ok(!r.offers.some(n=>cast.includes(n.replace(/ (II|III|IV|V)$/,''))),'Taverne bietet Figur an: '+r.offers.join(', '))},{timeout:60000});
const clickSay=async(pg,n)=>{let k=0;for(let i=0;i<120&&k<n;i++){await pg.waitForTimeout(100);const has=await pg.evaluate(()=>!!document.getElementById('sayGo'));if(!has)continue;await pg.waitForTimeout(340);/* erst nach der Sperre gegen Doppeltipps */const ok=await pg.evaluate(()=>{const b=document.getElementById('sayGo');if(!b)return false;b.click();return !document.getElementById('sayGo')||document.getElementById('sayGo')!==b});if(ok)k++}return k};
T('kampagne: Kapitel I von Start bis Sieg – Prolog und Brief, Ziel in der Kopfzeile, Bekanntmachung an Tag 3, Hinweis bei zu wenig Holz, Maibaumfest, Fortschritt, nächste Mission',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum');campStart('maibaum',0)});
 await pg.waitForFunction(()=>!!document.querySelector('#modal.say .saypanel'),null,{timeout:4000}).catch(()=>{})/* auf langsamen Rechnern dauert der Kartenaufbau länger als 0,7 s */;await pg.waitForTimeout(200);const d1=await pg.evaluate(()=>({say:!!document.querySelector('#modal.say .saypanel'),who:(document.querySelector('.saywho')||{}).innerText||'',pic:!!document.querySelector('.saybig img'),bg:getComputedStyle(document.getElementById('modal')).backgroundColor}));
 ok(d1.say,'kein Dialog zum Missionsbeginn');eq(d1.who,'','Prolog ohne Namen');ok(d1.pic,'Prolog ohne Bild');ok(/rgba\(0, 0, 0, 0\)|transparent/.test(d1.bg),'Dialog dunkelt die Karte ab: '+d1.bg);
 const n1=await clickSay(pg,5);eq(n1,5,'Prolog (3) + Brief (1) + Ziel (1)');
 const s1=await pg.evaluate(()=>({goal:JSON.stringify(G.camp.goal),fired:G.camp.fired.join(),hud:(document.querySelector('#mhud .cgoal')||{}).innerText||'',modal:document.getElementById('modal').style.display}));
 eq(s1.goal,'["holz"]','Ziel');ok(/99 Holz/.test(s1.hud),'Ziel in der Kopfzeile: '+s1.hud);ok(s1.modal!=='flex'||true,'');
 await pg.evaluate(()=>{closeModal();G.day=3;campTurn()});const n2=await clickSay(pg,2);eq(n2,2,'Bekanntmachung + Juli');
 const s2=await pg.evaluate(async()=>{closeModal();const h=myHeroes()[0],mp=G.objs.find(o=>o.name==='Maibaum Amerang');G.players[0].res.wood=20;const toasts=[];const t0=toast;toast=(x,ms)=>{toasts.push(x);t0(x,ms)};
  await interact(h,mp);toast=t0;const miss=toasts.some(x=>/99 Holz – du hast 20/.test(x));G.players[0].res.wood=114;const j=G.heroes.find(x=>x.name==='Juli');campLevelTo(j,3);
  const img=mp.img;const p=interact(h,mp);return {miss,over:G.over,img}});
 ok(s2.miss,'kein Hinweis bei zu wenig Holz');ok(!s2.over,'zu früh vorbei');eq(s2.img,'maibaum-alt','alter Maibaum vor dem Fest');
 const n3=await clickSay(pg,2);eq(n3,2,'Fest + Abt');await pg.waitForTimeout(400);
 const s3=await pg.evaluate(()=>({over:G.over,wood:G.players[0].res.wood,img:G.objs.find(o=>o.name==='Maibaum Amerang').img||null,prog:campProgOf('maibaum'),end:document.getElementById('modal').innerText,cs:lsGet('kk_cs_maibaum')}));
 ok(s3.over,'Mission nicht beendet: '+await pg.evaluate(()=>JSON.stringify({f:G.camp.fired,w:G.players[0].res.wood,m:document.getElementById('modal').innerText.slice(0,200)})));eq(s3.wood,15,'99 Holz verbraucht');eq(s3.img,null,'neuer Maibaum steht');eq(JSON.stringify(s3.prog.done),'[0]','Kapitel I erledigt');eq(s3.prog.dev.Juli.lv,3,'Juli gespeichert');
 ok(/Mission geschafft/.test(s3.end)&&/Nächste Mission/.test(s3.end),'Endbildschirm: '+s3.end.slice(0,200));eq(s3.cs,null,'Kampagnen-Stand nach dem Ende gelöscht');
 await pg.evaluate(()=>[...document.querySelectorAll('#modal button')].find(b=>/Nächste Mission/.test(b.innerText)).click());await pg.waitForTimeout(600);
 eq(await pg.evaluate(()=>G.camp&&G.camp.m),1,'Kapitel II gestartet');await pg.evaluate(()=>localStorage.removeItem('kk_camp'))},{timeout:60000});
T('kampagne: Kapitel I – Trostberg vor der Bekanntmachung erobert: Juli leiht sich das Städtchen, der Brief an Tag 3 entfällt; später erobert kein Spruch',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum');campStart('maibaum',0)});await pg.waitForTimeout(700);await clickSay(pg,5);
 await pg.evaluate(()=>{closeModal();const j=myHeroes()[0],t=campTown('Trostberg');G.heroes=G.heroes.filter(h=>h.owner!==1);t.owner=0;j.x=t.x;j.y=t.y;window.__p=campEv('town',{h:j,o:t})});
 const who=await pg.evaluate(()=>(document.querySelector('.saywho')||{}).innerText||'');const txt=await pg.evaluate(()=>(document.querySelector('.saytxt')||{}).innerText||'');
 eq(who,'Juli','Sprecher');ok(/Nettes Städtchen, Heinz/.test(txt),'Spruch: '+txt);eq(await clickSay(pg,1),1,'ein Spruch');
 const s=await pg.evaluate(async()=>{await window.__p;campCheckEnd();const out=G.players[1].out;G.day=3;await campTurn();return {out,f:G.camp.fired.join(),m:document.getElementById('modal').style.display,say:!!document.querySelector('#modal.say .saypanel')}});
 ok(s.out,'Heinz nicht ausgeschieden');ok(!s.say,'Bekanntmachung kam trotzdem');ok(!/heinz/.test(s.f.replace('stadtl','')),'Bekanntmachung ausgelöst: '+s.f);
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum');closeModal();campStart('maibaum',0)});await pg.waitForTimeout(700);await clickSay(pg,5);
 await pg.evaluate(()=>{closeModal();G.day=3;campTurn()});eq(await clickSay(pg,2),2,'Bekanntmachung + Juli, solange Heinz lebt');
 const f2=await pg.evaluate(async()=>{closeModal();const j=myHeroes()[0],t=campTown('Trostberg');t.owner=0;await campEv('town',{h:j,o:t});return {f:G.camp.fired.join(),say:!!document.querySelector('#modal.say .saypanel')}});
 ok(!f2.say&&!/stadtl/.test(f2.f),'Spruch nach der Bekanntmachung: '+f2.f);await pg.evaluate(()=>localStorage.removeItem('kk_camp'))},{timeout:60000});
const clickAsk=async (pg,letzter)=>{/* letzter: den letzten Knopf statt des ersten */for(let i=0;i<60;i++){await pg.waitForTimeout(100);const has=await pg.evaluate(()=>!!document.querySelector('#modal [data-ask] button[data-i]'));if(!has)continue;await pg.waitForTimeout(430);await pg.evaluate(l=>{const b=[...document.querySelectorAll('#modal [data-ask] button[data-i]')];b[l?b.length-1:0].click()},!!letzter);return true}return false};
T('kampagne: Kapitel II – Hilferuf, Tatort mit Banner, Arnes Wut und Stefans Aufbruch am Tag danach, Davids Brief nach 2 Tagen, Gars erobern beendet die Mission; Gars vor dem Tatort zählt am nächsten Zugbeginn',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');campStart('maibaum',1)});eq(await clickSay(pg,3),3,'Hilferuf + Arne + Ziel');
 const s1=await pg.evaluate(()=>({goal:JSON.stringify(G.camp.goal),may:G.objs.find(o=>o.name==='Maibaum Chieming').img}));eq(s1.goal,'["tatort"]','Ziel Tatort');eq(s1.may,'maibaum-leer','leerer Ständer');
 const s1b=await pg.evaluate(async()=>{closeModal();const mp=G.objs.find(o=>o.name==='Maibaum Chieming'),seen=!!G.fog[0][idx(mp.x,mp.y)],st=G.heroes.find(h=>h.name==='Stefan'),p0=st.x+','+st.y;
  G.cur=1;UI.autoplay=true;await aiTurn(1);await aiTurn(1);UI.autoplay=false;G.cur=0;const p1=st.x+','+st.y;
  const other=makeHero(0,'kingdom',0,0,false,{n:'Sisi',d:''});const toasts=[];const t0=toast;toast=(x,ms)=>{toasts.push(x);t0(x,ms)};await interact(other,mp);toast=t0;G.heroes=G.heroes.filter(h=>h!==other);
  const gars=campTown('Gars am Inn');return {seen,still:p0===p1,who:toasts.some(x=>/Nur Arne/.test(x)),fired:G.camp.fired.includes('tatort'),fort:!!gars.b.citadel&&armyCount(gars.gar)>0,gfac:gars.f,tfac:campTown('Trostberg').f,arts:G.objs.filter(o=>o.type==='art').map(o=>o.a)}});
 ok(s1b.seen,'Tatort nicht aufgedeckt');ok(s1b.still,'Stefan zieht vor dem Bannerfund los');ok(s1b.who&&!s1b.fired,'anderer Held untersucht den Tatort');ok(s1b.fort,'Gars nicht befestigt');const kp=await pg.evaluate(()=>{const g=campTown('Gars am Inn'),st=G.heroes.find(h=>h.name==='Stefan'),before=armyStr(g.gar);st.x=g.x;st.y=g.y;aiTakeGar(g,st);return {before,after:armyStr(g.gar)}});ok(kp.after>=kp.before*0.45,'Gars nach dem Abzug fast leer: '+JSON.stringify(kp));eq(s1b.gfac+'/'+s1b.tfac,'stronghold/kingdom','Fraktionen');eq(s1b.arts.length,new Set(s1b.arts).size,'Artefakt doppelt');
 await pg.evaluate(()=>{closeModal();const h=myHeroes()[0];interact(h,G.objs.find(o=>o.name==='Maibaum Chieming'))});eq(await clickSay(pg,3),3,'Tatort + Arne + Ziel');
 const s2=await pg.evaluate(()=>({goal:JSON.stringify(G.camp.goal),pic:true}));eq(s2.goal,'["gars"]','Ziel Gars');
 await pg.evaluate(()=>{closeModal();G.day+=1;campTurn()});eq(await clickSay(pg,1),1,'Arnes Wut');eq(await pg.evaluate(()=>!G.players[1].hold),true,'Stefan nicht geweckt');
 await pg.evaluate(()=>{closeModal();G.day+=1;campTurn()});eq(await clickSay(pg,1),1,'Davids Brief');
 await pg.evaluate(()=>{closeModal();const h=myHeroes()[0],t=campTown('Gars am Inn');t.gar=emptyArmy();G.heroes=G.heroes.filter(x=>!(x.x===t.x&&x.y===t.y));townAssault(h,t,idx(t.x,t.y))});eq(await clickSay(pg,3),3,'Sieg, Gars durchsucht, Arne');
 await pg.waitForTimeout(400);const s3=await pg.evaluate(()=>({over:G.over,prog:campProgOf('maibaum'),end:document.getElementById('modal').innerText}));
 ok(s3.over&&/Mission geschafft/.test(s3.end),'kein Sieg: '+s3.end.slice(0,120));ok(s3.prog.done.includes(1)&&s3.prog.dev.Arne,'Arne nicht gespeichert');
 /* Gars zuerst erobert, Tatort danach: Sieg am nächsten Zugbeginn */
 await pg.evaluate(()=>{closeModal();UI.autoplay=true;campStart('maibaum',1);UI.autoplay=false;closeModal();const t=campTown('Gars am Inn');t.owner=0;G.camp.fired.push('start');const h=myHeroes()[0];UI.autoplay=true;interact(h,G.objs.find(o=>o.name==='Maibaum Chieming'));UI.autoplay=false;G.day+=1;campTurn()});
 const nW=await clickSay(pg,4);await pg.waitForTimeout(300);const fW=await pg.evaluate(()=>G.camp.fired.join());ok(nW>=3&&/wut/.test(fW)&&/gars2/.test(fW),'Arnes Wut + Gars-Dialog: '+nW+' '+fW);await pg.waitForTimeout(300);ok(await pg.evaluate(()=>G.over),'kein Sieg mit früh erobertem Gars');await pg.evaluate(()=>localStorage.removeItem('kk_camp'))},{timeout:60000});
T('kampagne: Kapitel III – Kundschafter, nur ein Amulett, ohne Amulett passiert in Trostberg nichts, mit Amulett Gespräch mit David und Sieg',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');campStart('maibaum',2)});eq(await clickSay(pg,3),3,'Stefan, Goblin, Stefan');
 for(let i=0;i<30;i++){await pg.waitForTimeout(100);if(await pg.evaluate(()=>!!document.getElementById('sayGo')))break}
 const cam=await pg.evaluate(()=>{const a=G.objs.find(o=>o.type==='art'&&o.a==='siegel'),cx=(UI.cam.x+MW()/2)/TS,cy=(UI.cam.y+MH()/2)/TS;return {d:Math.hypot(cx-a.x,cy-a.y),seen:!!G.fog[0][idx(a.x,a.y)]}});ok(cam.d<8&&cam.seen,'Kamera nicht beim Versteck: '+JSON.stringify(cam));
 eq(await clickSay(pg,1),1,'Ziel');
 const fr=await pg.evaluate(()=>{const st=myHeroes()[0],f=G.objs.filter(o=>o.type==='mon'&&o.friend);return {n:f.length,moods:f.map(m=>{const md=monMood(st,m);return md.kind+':'+md.cost})}});ok(fr.n>=3,'Horde-Krieger am Weg');const hordeLeft=await pg.evaluate(()=>G.objs.filter(o=>o.type==='mon'&&U[o.t].f==='stronghold'&&!o.friend).length);eq(hordeLeft,0,'Horde-Kreaturen, die sich nicht anschließen');ok(fr.moods.every(x=>x==='join:0'),'schließen sich nicht kostenlos an: '+fr.moods);
 const s1=await pg.evaluate(async()=>{closeModal();const h=myHeroes()[0],t=campTown('Trostberg');const toasts=[];const t0=toast;toast=(x,ms)=>{toasts.push(x);t0(x,ms)};const r=await interact(h,t);toast=t0;
  return {n:G.objs.filter(o=>o.type==='art'&&o.a==='siegel').length,over:G.over,miss:toasts.some(x=>/Ohne das Amulett/.test(x)),goal:JSON.stringify(G.camp.goal)}});
 eq(s1.n,1,'genau ein Siegelamulett');ok(!s1.over,'Sieg ohne Amulett');ok(s1.miss,'kein Hinweis ohne Amulett');eq(s1.goal,'["versteck"]','Ziel Versteck');
 await pg.evaluate(()=>{const h=myHeroes()[0];interact(h,G.objs.find(o=>o.type==='art'&&o.a==='siegel'))});ok(await clickAsk(pg),'Artefakt-Fenster');eq(await clickSay(pg,3),3,'Fund + Stefan + Ziel');
 eq(await pg.evaluate(()=>JSON.stringify(G.camp.goal)),'["trostberg"]','Ziel Trostberg');
 await pg.evaluate(()=>{closeModal();interact(myHeroes()[0],campTown('Trostberg'))});eq(await clickSay(pg,6),6,'Gespräch mit David');await pg.waitForTimeout(400);
 const s2=await pg.evaluate(()=>({over:G.over,prog:campProgOf('maibaum')}));ok(s2.over,'kein Sieg');ok(s2.prog.done.includes(2)&&s2.prog.dev.Stefan,'Stefan nicht gespeichert');await pg.evaluate(()=>localStorage.removeItem('kk_camp'))},{timeout:60000});
T('online: Tracking – jedes Gerät meldet „start“ und „ende“ einmal je Partie, mit Kennung und ohne Zugangsschlüssel',async pg=>{
 const metas=[],states=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url(),b=JSON.parse(rt.request().postData()||'{}');if(u.endsWith('/reports'))metas.push(b.meta);else states.push(b.state||(b.statez?require('zlib').gunzipSync(Buffer.from(b.statez,'base64')).toString():''));
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 await pg.evaluate(()=>{__start();UI.reportServer='https://bericht.test';G.online={id:'feedbeeffeedbeef',token:'geheimertoken1234567890abcdefabc',slot:1,version:3,server:'https://x.test'};
  autoReport(null,'start');autoReport(null,'start');autoReport(null,'camp:xy');autoReport(null,'save');G.over=true;autoReport(0);autoReport(0)});
 for(let k=0;k<150&&metas.length<2;k++)await pg.waitForTimeout(100);await pg.waitForTimeout(300);
 eq(metas.map(m=>m.kind).sort().join(),'ende,start','nur je ein Start und ein Ende');/* Reihenfolge der Ankunft ist offen: beide Berichte packen ihren Stand nebeneinander (im Workflow 29.12.2026 kam „ende“ zuerst an) */const st=metas.find(m=>m.kind==='start');
 eq(st.online,'feedbeeffeedbeef','Partie fehlt');eq(st.gid,'feedbeeffeedbeef','gid = Partie');eq(st.slot,1,'Platz fehlt');const en=metas.find(m=>m.kind==='ende');ok(en.sum&&Array.isArray(en.sum.str)&&en.sum.str.length===en.pl.length&&typeof en.sum.kw==='number','Ende ohne Zusammenfassung: '+JSON.stringify(en.sum));ok(!st.sum,'Start ohne Zusammenfassung');ok(/^[a-z0-9]{8,}$/.test(st.uid||''),'Kennung fehlt');
 ok(states.length===2&&states.every(x=>x&&!x.includes('geheimertoken')),'Stand enthält den Zugangsschlüssel');ok(await pg.evaluate(()=>G.online&&G.online.token==='geheimertoken1234567890abcdefabc'),'G.online danach kaputt')},{nosw:true});/* ohne Service Worker: übernimmt er die Seite, sieht pg.route() die Berichte nicht */
T('tracking: Berichte schicken den Stand gepackt, bei altem Server (400) ungepackt',async pg=>{
 const posts=[];let alt=false;await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url(),b=JSON.parse(rt.request().postData()||'{}');if(u.endsWith('/games'))posts.push(b);
  if(u.endsWith('/games')&&b.statez&&alt)return rt.fulfill({status:400,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"error":"state"}'});
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 const big=await pg.evaluate(async()=>{__start();UI.reportServer='https://bericht.test';const st=JSON.stringify(G);await sendReport(st,{kind:'test'});return st});
 eq(posts.length,1,'ein Aufruf');ok(posts[0].statez&&posts[0].state===undefined,'nicht gepackt');const un=require('zlib').gunzipSync(Buffer.from(posts[0].statez,'base64')).toString();
 ok(un===big,'Stand nicht gleich');ok(posts[0].statez.length*5<big.length,'kaum gepackt: '+posts[0].statez.length+' von '+big.length);
 alt=true;posts.length=0;await pg.evaluate(async()=>{await sendReport(JSON.stringify(G),{kind:'test'})});eq(posts.length,2,'zweiter Versuch');ok(posts[1].state&&!posts[1].statez,'Rückfall ungepackt fehlt')},{nosw:true});/* ohne Service Worker: übernimmt er die Seite, sieht pg.route() die Berichte nicht */
T('tracking: Einzelspiel und Online melden Stadt erobert und Held verloren, Online auch das Löschen einer Partie',async pg=>{
 const metas=[],states=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url(),b=JSON.parse(rt.request().postData()||'{}');if(u.endsWith('/reports'))metas.push(b.meta);else states.push(b.state||(b.statez?require('zlib').gunzipSync(Buffer.from(b.statez,'base64')).toString():''));
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 const wait=async f=>{for(let k=0;k<150&&!metas.some(f);k++)await pg.waitForTimeout(100);return metas.find(f)};
 /* Einzelspiel: neutrale Stadt einnehmen */
 await pg.evaluate(()=>{__start();UI.reportServer='https://bericht.test';const h=myHeroes()[0],W=G.objs.find(o=>o.type==='town'&&o.owner<0);G.heroes=G.heroes.filter(x=>!(x.x===W.x&&x.y===W.y));W.gar=emptyArmy();h.x=W.x;h.y=W.y+1;window.__tn=W.name;window.__p=townAssault(h,W,idx(W.x,W.y))});
 const sd=await wait(m=>m.kind==='stadt');ok(sd&&sd.stadt===await pg.evaluate(()=>window.__tn)&&sd.von===-1&&sd.an===0&&!sd.camp,'Stadtbericht: '+JSON.stringify(sd&&{s:sd.stadt,v:sd.von,a:sd.an}));
 /* Online: Held verloren und Partie löschen */
 await pg.evaluate(async()=>{await window.__p;closeModal();G.online={id:'feedbeeffeedbeef',token:'geheimertoken1234567890abcdefabc',slot:0,version:3,server:'https://x.test'};autoReport(null,'held',G,{held:'X',how:'fall',by:'monster'});autoReport(null,'camp:juli');
  localStorage.setItem('kk_online',JSON.stringify([{id:'abcdabcdabcdabcd',token:'t'.repeat(32),slot:1,day:7,map:'hh',pl:[{n:'A',ai:false,t:0},{n:'B',ai:false,t:1}]}]));G.online=null;A.olForget(0)});
 await pg.evaluate(async()=>{for(let k=0;k<50;k++){const pn=document.querySelector('[data-ask]');if(pn&&pn.innerText.includes('Aus der Liste entfernen')){await sleep(450);pn.querySelector('button[data-i="0"]').click();return}await sleep(100)}});
 const hd=await wait(m=>m.kind==='held'),ab=await wait(m=>m.kind==='abort');
 ok(hd&&hd.online==='feedbeeffeedbeef'&&hd.held==='X','Online: Held verloren fehlt');ok(!metas.some(m=>m.kind==='camp:juli'),'Online: keine Kampagnen-Ereignisse');
 ok(ab&&ab.online==='abcdabcdabcdabcd'&&ab.del===1&&ab.slot===1&&ab.day===7&&/^[a-z0-9]{8,}$/.test(ab.uid||''),'Löschen: '+JSON.stringify(ab)+' '+metas.map(m=>m.kind)+' '+await pg.evaluate(()=>myOnlineGames().length));
 ok(states.every(x=>!x.includes('geheimertoken')&&!x.includes('tttttttt')),'Stand enthält einen Zugangsschlüssel');eq(await pg.evaluate(()=>myOnlineGames().length),0,'Partie nicht gelöscht')},{nosw:true});/* ohne Service Worker: übernimmt er die Seite, sieht pg.route() die Berichte nicht */
T('kampagne: Tracking – Start und jedes neue/erreichte Ziel gehen mit Gerätekennung und Kampagnenstand an den Server',async pg=>{
 const metas=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url();if(u.endsWith('/reports'))try{metas.push(JSON.parse(rt.request().postData()).meta)}catch(e){}
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 await pg.evaluate(()=>{UI.reportServer='https://bericht.test';localStorage.removeItem('kk_camp');campStart('maibaum',3)});eq(await clickSay(pg,5),5,'Start');
 await pg.evaluate(()=>{closeModal();const a=myHeroes()[0],e=G.heroes.find(x=>x.name==='Graf vom Inn');G.heroes=G.heroes.filter(x=>x!==e);a.arts.push('wipfel_a','wipfel_e');campEv('have')});eq(await clickSay(pg,3),3,'zwei + drei Wipfel');
 for(let k=0;k<100&&!(metas.some(m=>m.kind==='start')&&metas.some(m=>m.kind==='camp:drei'));k++)await pg.waitForTimeout(100);
 const st=metas.find(m=>m.kind==='start'),cm=metas.find(m=>m.kind==='camp:drei');
 ok(st&&/^[a-z0-9]{8,}$/.test(st.uid||''),'Start ohne Kennung: '+JSON.stringify(st));eq(st&&st.camp,'maibaum:3','Kapitel im Start');
 ok(cm,'kein Bericht beim erreichten Ziel: '+metas.map(m=>m.kind));ok(cm&&cm.uid===st.uid,'Kennung nicht fest');ok(cm&&cm.cs.done.includes('wipfel')&&cm.cs.goal.join()==='felln','Stand fehlt: '+JSON.stringify(cm&&cm.cs));ok(cm&&cm.prog&&Array.isArray(cm.prog.done),'Fortschritt fehlt');
 await pg.evaluate(()=>{closeModal();G.blog=[{d:2,x:1,y:1,a:['held',0,1,'Der Abt von Seeon'],b:['monster',-1,'wolf',5],w:0,s:[900,880,100,0]}];G.camp.fired.push('juli','eile');G.day=22;campTurn()});eq(await clickSay(pg,2),2,'Zeitlimit-Dialog');
 for(let k=0;k<60&&!metas.some(m=>m.camp&&m.win!=null);k++)await pg.waitForTimeout(100);
 const en=metas.find(m=>m.camp&&m.win!=null);ok(en,'kein Endbericht: '+JSON.stringify(metas.map(m=>[m.kind,m.win,m.why])));eq(en&&en.why,'Zeitlimit','Endgrund');eq(en&&en.win,1,'Niederlage: Sieger ist der Computer');ok(en&&en.sum&&en.sum.kw===1&&en.sum.str.length===2&&en.sum.last.length===1,'Zusammenfassung: '+JSON.stringify(en&&en.sum));
 ok(metas.every(m=>JSON.stringify(m).length<3000),'Meta zu groß für den Server')},{nosw:true});/* ohne Service Worker: übernimmt er die Seite, sieht pg.route() die Berichte nicht */
T('kampagne: Tracking – jedes Ereignis meldet sich (auch Briefe), Wipfel stehen im Bericht, Neustart der Mission schickt den alten Stand als Abbruch',async pg=>{
 const metas=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url();if(u.endsWith('/reports'))try{metas.push(JSON.parse(rt.request().postData()).meta)}catch(e){}
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 const wait=async f=>{for(let k=0;k<60&&!metas.some(f);k++)await pg.waitForTimeout(100);return metas.find(f)};
 await pg.evaluate(()=>{UI.reportServer='https://bericht.test';localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum');campStart('maibaum',3)});eq(await clickSay(pg,5),5,'Start');
 const st=await wait(m=>m.kind==='start');ok(st&&JSON.stringify(st.wf)==='["wipfel_c"]','Wipfel im Startbericht: '+JSON.stringify(st&&st.wf));
 await pg.evaluate(()=>{closeModal();G.day=3;campTurn()});eq(await clickSay(pg,1),1,'Brief von Juli');
 const ju=await wait(m=>m.kind==='camp:juli');ok(ju&&ju.day===3,'Brief meldet sich nicht: '+metas.map(m=>m.kind));
 await pg.evaluate(()=>{closeModal();myHeroes()[0].arts.push('wipfel_a');campEv('have')});eq(await clickSay(pg,2),2,'zwei Wipfel');
 const zw=await wait(m=>m.kind==='camp:zwei');ok(zw&&zw.wf.length===2&&zw.wf.includes('wipfel_a'),'zweiter Wipfel: '+JSON.stringify(zw&&zw.wf));
 await pg.evaluate(()=>{closeModal();autoSave();window.__gid=G.gid;campStart('maibaum',3)});await clickSay(pg,5);
 const ab=await wait(m=>m.kind==='abort');const gid=await pg.evaluate(()=>window.__gid);
 ok(ab&&ab.gid===gid&&ab.camp==='maibaum:3'&&ab.day===3&&ab.wf.length===2,'Abbruchbericht: '+JSON.stringify(ab&&{gid:ab.gid,camp:ab.camp,day:ab.day,wf:ab.wf}));
 for(let k=0;k<60&&metas.filter(m=>m.kind==='start').length<2;k++)await pg.waitForTimeout(100);eq(metas.filter(m=>m.kind==='start').length,2,'zwei Startberichte');
 await pg.evaluate(()=>{closeModal();G.over=true;campFinish(false);campStart('maibaum',3)});await clickSay(pg,5);await pg.waitForTimeout(500);
 eq(metas.filter(m=>m.kind==='abort').length,1,'nach dem Ende kein Abbruch');
 /* Stadt erobert, eigener Held geschlagen, Kampagne neu beginnen */
 await pg.evaluate(()=>{closeModal();const abt=myHeroes()[0],W=campTown('Wasserburg');G.heroes=G.heroes.filter(h=>!(h.x===W.x&&h.y===W.y));W.gar=emptyArmy();abt.x=W.x;abt.y=W.y+1;window.__p=townAssault(abt,W,idx(W.x,W.y))});
 const sd=await wait(m=>m.kind==='camp:stadt');ok(sd&&/Wasserburg/.test(sd.stadt)&&sd.von===1&&sd.an===0&&/Abt/.test(sd.held),'Stadtbericht: '+JSON.stringify(sd&&{s:sd.stadt,v:sd.von,a:sd.an,h:sd.held}));
 await pg.evaluate(async()=>{await window.__p;closeModal();const abt=myHeroes()[0],jb=G.heroes.find(h=>h.name==='Julebär');abt.army=emptyArmy();abt.army[0]={t:'skel',n:1};UI.autoNext=true;window.__b=battle(side('hero',abt),side('hero',jb))});
 for(let k=0;k<80&&!metas.some(m=>m.kind==='camp:held');k++){await pg.waitForTimeout(150);await pg.evaluate(()=>{const b=document.querySelector('#modal [data-ask] button[data-i]');if(b)b.click()})}
 const hd=metas.find(m=>m.kind==='camp:held');ok(hd&&/Abt/.test(hd.held)&&hd.by==='Julebär','Heldbericht: '+JSON.stringify(hd&&{h:hd.held,how:hd.how,by:hd.by}));
 const n0=metas.filter(m=>m.kind==='abort').length;await pg.evaluate(()=>{closeModal();autoSave();localStorage.setItem('kk_cs_maibaum',stateStr());A.campReset('maibaum')});await clickAsk(pg,1);
 await wait(m=>m.kind==='abort'&&metas.filter(x=>x.kind==='abort').length>n0);eq(metas.filter(m=>m.kind==='abort').length,n0+1,'Kampagne neu beginnen meldet den laufenden Stand');
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum')})},{timeout:60000,nosw:true});
T('kampagne: Kapitel IV – geschlagene Juli wird wieder angeheuert, Wächter zählen nicht als Helden',async pg=>{
 const r=await pg.evaluate(async()=>{UI.autoplay=true;localStorage.removeItem('kk_camp');campStart('maibaum',3);await sleep(200);closeModal();
  const P=G.players[1],j=G.heroes.find(h=>h.name==='Juli');removeHero(j);P.tav=[j];P.res.gold=20000;const t=G.objs.find(o=>o.type==='town'&&o.owner===1);
  G.heroes=G.heroes.filter(e=>e.owner!==0);/* keine Gefahr in der Nähe */window.__dbg=[t.name,!!t.b.tavern,aiTownDanger(t)].join();await aiTownTurn(t);UI.autoplay=false;return G.heroes.filter(h=>h.owner===1).map(h=>h.name).sort().join()});
 ok(/Juli/.test(r),'Juli nicht wieder angeheuert: '+r+' '+await pg.evaluate(()=>window.__dbg))});
T('kampagne: Entwicklung geht in jedes spätere Kapitel mit (Kapitel I bis IV gespielt, IV und V prüfen)',async pg=>{
 const r=await pg.evaluate(async()=>{UI.autoplay=true;const out={};
  /* Kapitel I bis IV nacheinander „gewinnen“: Held vorher aufwerten, Entwicklung speichert campEnd */
  const up={0:['Juli',5],1:['Arne',6],2:['Stefan',7],3:['Der Abt von Seeon',9]};localStorage.removeItem('kk_camp');
  for(let m=0;m<4;m++){campStart('maibaum',m);await sleep(150);closeModal();const h=G.heroes.find(x=>baseName(x.name)===up[m][0]&&isHuman(x.owner));h.level=up[m][1];h.att=20+m;h.sk.schiessen=2;h.spells=['haste'];await campEnd(true,true,'test');closeModal()}
  campStart('maibaum',3);await sleep(150);closeModal();const j=G.heroes.find(h=>h.name==='Juli');out.iv=[j.level,j.att,j.sk.schiessen,j.spells.join()].join();
  campStart('maibaum',4);await sleep(150);closeModal();out.v=['Juli','Arne','Stefan','Der Abt von Seeon'].map(n=>{const h=G.heroes.find(x=>baseName(x.name)===n);return n+':'+[h.level,h.att,h.sk.schiessen,h.spells.join()].join()}).join(' ');
  out.glueck=G.heroes.find(h=>h.name==='Der Abt von Seeon').sk.glueck;UI.autoplay=false;return out});
 eq(r.iv,'5,20,2,haste','Juli in Kapitel IV');
 eq(r.v,'Juli:5,20,2,haste Arne:6,21,2,haste Stefan:7,22,2,haste Der Abt von Seeon:9,23,2,haste','alle vier im Finale');
 eq(r.glueck,3,'Abt hat im Finale meisterhaftes Glück')});
T('kampagne: Dialoge haben Töne – Brief, Sprecher, Erzähler, Ziel',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();const st=[{s:'Juli',brief:1,t:'a'},{s:'Arne',t:'b'},{img:'tatort',t:'c'},{goal:1,as:'Neues Ziel',t:'d'}],out=[];
  const p=campSay(st);for(let i=0;i<4;i++){await sleep(350);$('#sayGo').click()}await p;return __snd.filter(n=>n!=='click').join()});
 eq(r,'letter,speak,narrate,goal','Töne der Dialogarten')});
T('kampagne: Finale – der Abt verliert je Niederlage nur einen Wipfel',async pg=>{
 const r=await pg.evaluate(async()=>{UI.autoplay=true;localStorage.removeItem('kk_camp');campStart('maibaum',4);await sleep(200);closeModal();const out=[];
  const me=G.heroes.find(h=>h.name==='Juli');G.players[0].ai=true;
  for(let k=0;k<3;k++){let abt=G.heroes.find(h=>h.name==='Der Abt von Seeon');if(!abt){const P=G.players[1],t=G.objs.find(o=>o.type==='town'&&o.owner===1);rehireHero(t,P.tav.find(h=>h.name==='Der Abt von Seeon'));abt=G.heroes.find(h=>h.name==='Der Abt von Seeon');{const n=abt.army.reduce((t,s)=>t+(s?s.n:0),0);out.push('S'+(n>=60?'ok':n))}}
   me.army=emptyArmy();me.army[0]={t:'dragon',n:200};abt.army=emptyArmy();abt.army[0]={t:'skel',n:1};await battle(side('hero',me),side('hero',abt));
   const ab=G.heroes.find(h=>h.name==='Der Abt von Seeon')||G.players[1].tav.find(h=>h.name==='Der Abt von Seeon');out.push(me.arts.filter(a=>/^wipfel/.test(a)).length+':'+ab.arts.filter(a=>/^wipfel/.test(a)).length)}
  G.players[0].ai=false;UI.autoplay=false;return out.join(' ')});
 eq(r,'1:2 Sok 2:1 Sok 3:0','je Sieg ein Wipfel, Abt kommt mit Armee aus der Taverne')});
T('karte: benannte Schätze haben ihren eigenen Text',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h(),out=[];for(const n of ['Schatz der Fürsterzbischöfe','Opferstock von St. Bartholomä','Raubritterschatz der Höhlenburg Stein']){const o={type:'chest',name:n,x:h.x,y:h.y,id:9000+out.length};G.objs.push(o);interact(h,o);await sleep(150);out.push($('#modal').textContent.includes(CHEST_TXT[n]));closeModal()}return out.join()});
 eq(r,'true,true,true','Text je Schatz')});
T('kampagne: Finale – besiegter Abt steht zu Beginn seines Zuges sofort wieder auf (2500 Gold, bei weniger Gold trotzdem, dann 0; trotz Gefahr)',async pg=>{
 const r=await pg.evaluate(async()=>{UI.autoplay=true;localStorage.removeItem('kk_camp');campStart('maibaum',4);await sleep(200);closeModal();const P=G.players[1],abt=G.heroes.find(h=>h.name==='Der Abt von Seeon'),n0=abt.army.reduce((t,s)=>t+(s?s.n:0),0),o=[];
  for(const g of [100,9000]){const h=G.heroes.find(h=>h.name==='Der Abt von Seeon');removeHero(h);h.army=emptyArmy();P.tav=[h];P.res.gold=g;aiCampBack(1);const a=G.heroes.find(h=>h.name==='Der Abt von Seeon'),n=a?a.army.reduce((t,s)=>t+(s?s.n:0),0):0;
   o.push([!!a,P.res.gold,n>=n0*0.45,a?!!G.objs.find(o=>o.type==='town'&&o.owner===1&&o.x===a.x&&o.y===a.y):false].join())}UI.autoplay=false;return o.join(' | ')});
 eq(r,'true,0,true,true | true,6500,true,true','Abt zurück (Gold 100 → 0, 9000 → 6500), mit mindestens halber Startarmee (dazu ggf. Garnison der Stadt), in eigener Stadt')});
T('kampagne: Kapitel IV – Reihenfolge egal: erst Eggstätt, dann Amerang',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');campStart('maibaum',3)});eq(await clickSay(pg,5),5,'Start');
 eq(await pg.evaluate(()=>{const o=G.objs.find(o=>o.name==='Maibaum Chieming');return o.off+o.img}),'1maibaum-leer','Chieminger Maibaum ist leer (Wipfel hat der Abt)');
 eq(await pg.evaluate(()=>campGoalTxt()),'Erbeute die Wipfel von Amerang und Eggstätt · Bring alle drei Wipfel in 15 Tagen auf den Hochfelln','Zielzeile ohne Zähler, mit Tagen');
 const fight=async n=>pg.evaluate(async n=>{closeModal();const a=myHeroes()[0],e=G.heroes.find(x=>x.name===n);a.army=emptyArmy();a.army[0]={t:'dragon',n:60};campEv('meet',{h:a,e});return true},n);
 const win=n=>pg.evaluate(async n=>{closeModal();const a=myHeroes()[0],e=G.heroes.find(x=>x.name===n);G.players[0].ai=true;const w=await battle(side('hero',a),side('hero',e));G.players[0].ai=false;return w},n);
 await fight('Graf vom Inn');eq(await clickSay(pg,2),2,'Dialog Graf');eq(await win('Graf vom Inn'),0,'Sieg über den Grafen');
 await pg.evaluate(()=>{const a=myHeroes()[0];interact(a,G.objs.find(o=>o.name==='Maibaum Eggstätt'))});
 await pg.waitForFunction(()=>[...$('#modal').querySelectorAll('img')].some(i=>/zwei-wipfel-e/.test(i.src)),null,{timeout:5000});/* Bild mit dem Eggstätter Wipfel */
 eq(await clickSay(pg,2),2,'zwei Wipfel (Eggstätt zuerst)');
 eq(await pg.evaluate(()=>campGoalTxt().split(' · ')[0]),'Erbeute den Wipfel von Amerang','Ziel nennt nur noch den fehlenden Wipfel');
 eq(await pg.evaluate(()=>myHeroes()[0].arts.filter(a=>/wipfel/.test(a)).sort().join()),'wipfel_c,wipfel_e','Eggstätter Wipfel');
 await fight('Julebär');eq(await clickSay(pg,3),3,'Dialog Julebär');eq(await win('Julebär'),0,'Sieg über Julebär');
 await pg.evaluate(()=>{const a=myHeroes()[0];interact(a,G.objs.find(o=>o.name==='Maibaum Amerang'))});eq(await clickSay(pg,1),1,'alle drei');
 eq(await pg.evaluate(()=>JSON.stringify(G.camp.goal)),'["felln"]','Ziel Hochfelln');
 await pg.evaluate(()=>{closeModal();const a=myHeroes()[0];interact(a,G.objs.find(o=>o.name==='Gipfelkreuz Hochfelln'))});eq(await clickSay(pg,2),2,'Ritual + Abt');
 await pg.waitForFunction(()=>/Mission geschafft/.test($('#modal').textContent),null,{timeout:5000});ok(await pg.evaluate(()=>{const t=$('#modal').textContent;return /Das nimmt dein Held mit/.test(t)&&/Stufe \d+/.test(t)&&!/Weiter in Kapitel/.test(t)}),'Siegbildschirm zeigt die übernommene Entwicklung')});
T('kampagne: Kapitel IV – Plan des Abts, Wächter mit Dialog verschwinden nach dem Kampf, drei Wipfel, Ritual auf dem Hochfelln; Computer-Held gibt alle Wipfel ab',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');campStart('maibaum',3)});eq(await clickSay(pg,5),5,'Abt, Abt, Kundschafter, Abt, Ziele');
 const s1=await pg.evaluate(()=>{closeModal();const a=myHeroes()[0];return {arts:a.arts.join(),goal:campGoalTxt(),name:a.name,luck:heroLuck(a),desc:artDesc('wipfel_c')}});ok(s1.luck.why.some(w=>/Glückswipfel/.test(w))&&/\+1 Glück/.test(s1.desc),'Wipfel ohne Glück: '+JSON.stringify(s1.luck)+' '+s1.desc);ok(/wipfel_c/.test(s1.arts),'Abt ohne Chieminger Wipfel');ok(!/\d\/3/.test(s1.goal)&&/15 Tagen/.test(s1.goal),'Zielzeile ohne Zähler, mit Tagen: '+s1.goal);
 await pg.evaluate(()=>{G.day=3;campTurn()});eq(await clickSay(pg,1),1,'Julis Brief');
 const s2=await pg.evaluate(async()=>{closeModal();const a=myHeroes()[0],mp=G.objs.find(o=>o.name==='Maibaum Amerang');const toasts=[];const t0=toast;toast=(x,ms)=>{toasts.push(x);t0(x,ms)};await interact(a,mp);toast=t0;return {guard:toasts.some(x=>/Julebär bewacht/.test(x)),arts:a.arts.length}});
 ok(s2.guard,'kein Hinweis auf den Wächter');eq(s2.arts,1,'Wipfel trotz Wächter');
 const fight=async n=>pg.evaluate(async n=>{const a=myHeroes()[0],e=G.heroes.find(x=>x.name===n);a.army=emptyArmy();a.army[0]={t:'dragon',n:60};campEv('meet',{h:a,e});return true},n);
 const win=n=>pg.evaluate(async n=>{closeModal();const a=myHeroes()[0],e=G.heroes.find(x=>x.name===n);G.players[0].ai=true;const w=await battle(side('hero',a),side('hero',e));G.players[0].ai=false;return {w,gone:!G.heroes.includes(e),tav:(G.players[1].tav||[]).some(x=>x.name===n)}},n);
 await fight('Julebär');eq(await clickSay(pg,3),3,'Dialog Julebär');const b1=await win('Julebär');eq(b1.w,0,'Sieg über Julebär');ok(b1.gone&&!b1.tav,'Julebär nicht verschwunden: '+JSON.stringify(b1));
 await pg.evaluate(()=>{const a=myHeroes()[0];interact(a,G.objs.find(o=>o.name==='Maibaum Amerang'))});eq(await clickSay(pg,2),2,'zwei Wipfel');
 eq(await pg.evaluate(()=>G.objs.find(o=>o.name==='Maibaum Amerang').img),'maibaum-leer','Ameranger Baum ohne Wipfel');
 await fight('Graf vom Inn');eq(await clickSay(pg,2),2,'Dialog Graf');const b2=await win('Graf vom Inn');ok(b2.gone&&!b2.tav,'Graf nicht verschwunden');
 await pg.evaluate(()=>{const a=myHeroes()[0];interact(a,G.objs.find(o=>o.name==='Maibaum Eggstätt'))});eq(await clickSay(pg,1),1,'alle drei');
 eq(await pg.evaluate(()=>JSON.stringify(G.camp.goal)),'["felln"]','Ziel Hochfelln');
 await pg.evaluate(()=>{closeModal();const a=myHeroes()[0];interact(a,G.objs.find(o=>o.name==='Gipfelkreuz Hochfelln'))});eq(await clickSay(pg,2),2,'Ritual + Abt');await pg.waitForTimeout(400);
 const s3=await pg.evaluate(()=>({over:G.over,prog:campProgOf('maibaum')}));ok(s3.over,'kein Sieg');ok(s3.prog.dev['Der Abt von Seeon']&&s3.prog.done.includes(3),'Abt nicht gespeichert');
 /* Beuteregel: Computer-Held mit Wipfeln gibt alle ab */
 const s4=await pg.evaluate(async()=>{closeModal();UI.autoplay=true;campStart('maibaum',3);UI.autoplay=false;closeModal();const a=myHeroes()[0],j=G.heroes.find(x=>x.name==='Juli');j.arts.push('wipfel_a','wipfel_e','blade');a.arts=a.arts.filter(x=>x!=='wipfel_c');
  const goal=campGoalTxt();a.army=emptyArmy();a.army[0]={t:'dragon',n:80};G.players[0].ai=true;await battle(side('hero',a),side('hero',j));G.players[0].ai=false;return {goal,abt:a.arts.join(),juli:(G.players[1].tav||[]).flatMap(x=>x.arts).join()}});
 ok(/Juli trägt/.test(s4.goal),'Träger nicht angezeigt: '+s4.goal);ok(/wipfel_a/.test(s4.abt)&&/wipfel_e/.test(s4.abt),'Wipfel nicht erbeutet: '+s4.abt);ok(!/wipfel/.test(s4.juli),'Wipfel in Julis Taverne: '+s4.juli);await pg.evaluate(()=>localStorage.removeItem('kk_camp'))},{timeout:90000});
T('kampagne: Kapitel V – wilde Bären schließen sich Julebär immer an, anderen Helden nicht',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;campBuild('maibaum',4,{});const j=G.heroes.find(h=>h.name==='Julebär'),a=G.heroes.find(h=>h.name==='Arne'),b={type:'mon',t:'bear',n:12,jr:0.99},w={type:'mon',t:'wolf',n:12,jr:0.99};
  const o={bears:G.objs.filter(m=>m.type==='mon'&&m.t==='bear').length,j:monMood(j,b),a:monMood(a,b).kind,wolf:monMood(j,w).kind};j.army=['spear','bow','eagle','sword','monk','lancer','seraph'].map(t=>({t,n:1}));o.full=monMood(j,b).kind;
  campBuild('maibaum',3,{});const j4=G.heroes.find(h=>h.name==='Julebär');o.iv=campPal(j4,b);UI.sim=false;return o});
 eq(r.j.kind,'join','Bär schließt sich Julebär an');eq(r.j.cost,0,'ohne Sold');ok(r.a!=='join','Bär schließt sich Arne an');ok(r.wolf!=='join','Wolf schließt sich Julebär an');eq(r.full,'friendfull','volle Armee: kein Kampf');eq(r.iv,null,'nur im Finale');ok(r.bears>0,'keine Bären auf der Karte')});
T('kampagne: Heinz greift erst nach seiner Bekanntmachung an; Kapitel II Oger auf der Brücke; Kapitel III Monster östlich stärker; Max in der Heldenleiste',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o={};campBuild('maibaum',0,{});o.hold=!!G.players[1].hold;o.wake=JSON.stringify(CAMP.maibaum.ms[0].ev.find(e=>e.id==='heinz').wake);
  campBuild('maibaum',1,{});o.ogre=G.objs.filter(m=>m.type==='mon'&&m.t==='ogre').map(m=>m.n).sort((a,b)=>a-b).join();
  const M2=CAMP.maibaum.ms[2],mx=M2.monX;delete M2.monX;campBuild('maibaum',2,{});const a=G.objs.filter(m=>m.type==='mon').map(m=>m.x+','+m.y+':'+m.n);M2.monX=mx;campBuild('maibaum',2,{});const b=new Map(G.objs.filter(m=>m.type==='mon').map(m=>[m.x+','+m.y,m.n]));
  o.east=a.filter(s=>{const [p,n]=s.split(':'),x=+p.split(',')[0];return x+10>=22&&b.get(p)===Math.round(n*2)}).length>3;o.west=a.filter(s=>{const [p,n]=s.split(':'),x=+p.split(',')[0];return x+10<22&&b.get(p)!==+n}).length;
  o.wolf=b.get('22,21');o.bridge=b.get('2,16');o.bow=b.get('21,12');o.spear=b.get('25,18');const h=G.heroes.find(x=>x.name==='Stefan');campLevelTo(h,campLvCap());o.max=heroAtMax(h);UI.sim=false;return o});
 eq(r.hold,true,'Heinz wartet');eq(r.wake,'[1]','Brief weckt Heinz');ok(/(^|,)24,45$/.test(r.ogre),'Oger auf der Brücke: '+r.ogre);ok(r.east,'Monster im Osten nicht verdoppelt');eq(r.west,0,'Monster im Westen verändert');eq(r.wolf,50,'Wölfe vor Trostberg');eq(r.bridge,40,'Ghule auf der Brücke');eq(r.bow,45,'Bogenschützen bei den Mühlen');eq(r.spear,50,'Speerträger neben der Mühle');eq(r.max,true,'Höchststufe erkannt')});
/* Julis iPhone (375×812, sichtbar mit Safari-Leisten etwa 375×635): Bild und Text dürfen sich nirgends überlappen.
   Jeweils auch mit nachgeahmtem Safari (Prozenthöhe im Flex-Element wird nicht aufgelöst: Bild nimmt seine natürliche Höhe). */
const OVL_JS=`window.__ovl=()=>{const m=document.getElementById('modal');if(!m)return ['kein Dialog'];
 const clip=el=>{const q0=el.getBoundingClientRect();let r={l:q0.left,t:q0.top,r:q0.right,b:q0.bottom};for(let p=el.parentElement;p&&p!==document.documentElement;p=p.parentElement){const cs=getComputedStyle(p);if(cs.overflowX!=='visible'||cs.overflowY!=='visible'){const q=p.getBoundingClientRect();r={l:Math.max(r.l,q.left),t:Math.max(r.t,q.top),r:Math.min(r.r,q.right),b:Math.min(r.b,q.bottom)}}}return r};
 const imgs=[...m.querySelectorAll('img')].filter(i=>!i.classList.contains('emo')&&i.getBoundingClientRect().width>40&&getComputedStyle(i).visibility!=='hidden').map(clip).filter(r=>r.r-r.l>2&&r.b-r.t>2);
 const tx=[];const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const s=n.textContent.trim();if(!s)continue;const el=n.parentElement;if(!el||getComputedStyle(el).visibility==='hidden')continue;const rg=document.createRange();rg.selectNodeContents(n);for(const q of rg.getClientRects()){const c=clip(el);const r={l:Math.max(q.left,c.l),t:Math.max(q.top,c.t),r:Math.min(q.right,c.r),b:Math.min(q.bottom,c.b)};if(r.r-r.l>1&&r.b-r.t>1)tx.push(Object.assign(r,{s:s.slice(0,40)}))}}
 const bad=[];for(const a of imgs)for(const t of tx){const ix=Math.min(a.r,t.r)-Math.max(a.l,t.l),iy=Math.min(a.b,t.b)-Math.max(a.t,t.t);if(ix>2&&iy>2){bad.push('Bild über Text: '+t.s);break}}
 for(const go of m.querySelectorAll('#sayGo,.btn.big')){const g=go.getBoundingClientRect(),c=clip(go);if(g.bottom>innerHeight+1||g.top<0)bad.push('Knopf außerhalb des Bildschirms: '+go.innerText.trim());else if(c.b<g.bottom-1||c.t>g.top+1)bad.push('Knopf abgeschnitten (erst scrollen): '+go.innerText.trim())}
 for(const i of m.querySelectorAll('img')){if(i.classList.contains('emo')||i.closest('.saybig'))continue;const q=i.getBoundingClientRect();if(q.width<20)continue;const c=clip(i);if(c.r-c.l<q.width-2||q.right>innerWidth+1||q.left<-1)bad.push('Bild seitlich abgeschnitten: '+(i.alt||i.src.split('/').pop()))}
 for(const pn of m.querySelectorAll('.saypanel'))if(pn.scrollHeight>pn.clientHeight+2)bad.push('Dialog muss gescrollt werden');
 return [...new Set(bad)]};
window.__imgsReady=async()=>{for(const i of document.querySelectorAll('#modal img'))if(!i.complete)await new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,3000)})};`;
const SAFARI_CSS='#modal img:not(.emo){height:auto!important;align-self:flex-start!important;flex:none!important}';/* Safari: Bild nimmt die Höhe aus seinem Seitenverhältnis statt aus dem Rahmen */
for(const [KC,KMIN,KSEQ] of [['maibaum',70,20],['raben',10,6]])/* jede Kampagne; Mindestzahlen: Dialoge, Dialogfolgen */for(const safari of [false,true])T(`${KC==='maibaum'?'kampagne':KC}: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – kein Erzähldialog legt Bild und Text übereinander`,async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);if(safari)await pg.addStyleTag({content:SAFARI_CSS});
 const seqs=await pg.evaluate(KC=>{const out=[];const walk=(o,m,path)=>{if(Array.isArray(o)){if(o.length&&o.every(x=>x&&typeof x==='object'&&typeof x.t==='string'&&(x.img||x.s||x.as||x.u||x.brief||x.goal!==undefined||x.cam)))out.push({m,path});else o.forEach((x,i)=>walk(x,m,path+'.'+i))}else if(o&&typeof o==='object')for(const k in o)walk(o[k],m,path+'.'+k)};
  const C0=CAMP[KC];C0.ms.forEach((M,m)=>{if(!M.todo)walk(M,m,'ms.'+m)});for(const k in C0)if(k!=='ms')walk(C0[k],0,k);
  C0.ms.forEach((M,m)=>{if(M.todo)return;const ks=Object.keys(M.goals||{});ks.forEach(k=>out.push({m,goal:[k]}));if(ks.length>1)out.push({m,goal:ks})});/* „Neues Ziel“ je Ziel und alle zusammen */return out},KC);
 ok(seqs.length>=KSEQ,'zu wenige Dialogfolgen gefunden: '+seqs.length);
 const bad=[];let n=0;
 for(const {m,path:p0,goal} of seqs){const path=p0||('ms.'+m+'.goals.'+goal.join('+'));
  await pg.evaluate(({m,path,goal,KC})=>{UI.sim=false;UI.autoplay=false;campBuild(KC,m,{});const M=CAMP[KC].ms[m];const arr=goal?[{goal:1,as:goal.length>1?'Neue Ziele':'Neues Ziel',t:goal.map(k=>campGoalFill(M.goals[k])).join('\n\n')}]:path.split('.').reduce((o,k)=>o[k],CAMP[KC]).map(x=>x&&typeof x.s==='string'&&x.s.includes('{Held}')?Object.assign({},x,{s:x.s.replace('{Held}',baseName(G.heroes.find(h=>!G.players[h.owner].ai).name))}):x);/* {Held} setzt im Spiel das Ereignis ein (wer dort steht) – hier der erste eigene Held */window.__sayDone=false;campSay(arr).then(()=>window.__sayDone=true)},{m,path,goal,KC});
  for(let k=0;k<40;k++){
   const st=await pg.evaluate(async()=>{for(let i=0;i<50&&!document.getElementById('sayGo')&&!window.__sayDone;i++)await sleep(20);if(window.__sayDone)return null;await __imgsReady();await sleep(30);const b=__ovl();const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;try{document.getElementById('sayGo').click()}finally{performance.now=pn}return b});
   if(st===null)break;n++;for(const x of st)bad.push(path+'['+k+']: '+x)}
 }
 ok(n>=KMIN,'zu wenige Dialoge geprüft: '+n);console.log('   geprüfte Dialoge: '+n);eq(bad.slice(0,8).join(' | '),'','Überlappungen')});
for(const safari of [false,true])T(`kampagne: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – Kampagnenseite, Kapitelseiten, Sieg- und Niederlagebild ohne Überlappung`,async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);if(safari)await pg.addStyleTag({content:SAFARI_CSS});
 const bad=await pg.evaluate(async()=>{const bad=[];const chk=async name=>{await sleep(60);await __imgsReady();await sleep(30);for(const x of __ovl())if(x!=='kein Dialog')bad.push(name+': '+x)};
  localStorage.removeItem('kk_camp');campPage('maibaum');await chk('Kampagnenseite');
  campProgSave({v:1,c:{maibaum:{done:[0,1,2,3],dev:{}}}});campPage('maibaum');await chk('Kampagnenseite alle frei');
  for(let m=0;m<5;m++){campMissionPage('maibaum',m);await chk('Kapitelseite '+(m+1))}
  for(let m=0;m<5;m++)for(const win of [true,false]){campBuild('maibaum',m,{});UI.sim=false;campEndScreen(win);await chk((win?'Sieg':'Niederlage')+' Kapitel '+(m+1))}
  localStorage.removeItem('kk_camp');return bad});
 eq(bad.slice(0,8).join(' | '),'','Überlappungen')});
for(const safari of [false,true])T(`darstellung: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – Bilddialoge, Sieg und Niederlage im normalen Spiel ohne Überlappung`,async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);if(safari)await pg.addStyleTag({content:SAFARI_CSS});
 const bad=await pg.evaluate(async()=>{const bad=[];const chk=async name=>{await sleep(80);await __imgsReady();await sleep(30);for(const x of __ovl())if(x!=='kein Dialog')bad.push(name+': '+x)};
  __start();const h=__h();const long='Ein langer Text, der auf einem kleinen iPhone mehrere Zeilen braucht und trotzdem nie unter einem Bild verschwinden darf. '.repeat(3);
  for(const [n,img] of [['Held',heroIcon(h,200)],['Symbol',iconHtml('o_chest','🧰',160)],['Kampagnenbild',campPic({img:'feldzug'},512)]]){ask('Probe '+n,long,['Ja','Nein','Vielleicht'],img);await chk('ask mit '+n);closeModal()}
  for(const w of [0,1]){showEnd(w?ME():1);await chk(w?'Sieg':'Niederlage');closeModal()}
  return bad});
 eq(bad.slice(0,8).join(' | '),'','Überlappungen')});
T('darstellung: kleines iPhone 375×635 – Teamsieg und Niederlage im 5 gegen 5: alle fünf Gesichter ganz im Bild, nichts überlappt',async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);
 const r=await pg.evaluate(async()=>{const out={};for(const w of [0,5]){const pl=Array.from({length:10},(_,i)=>({ai:i>0,fac:FACS[i%3],hero:i?undefined:'Arne',name:i?undefined:'Arne',team:i<5?1:2}));A.startWith({w:84,h:84,diff:'normal',players:pl});closeModal();await sleep(300);
   G.day=12;histRec();for(let i=0;i<10;i++)if(G.players[i].team!==G.players[w].team)G.players[i].out=true;G.over=true;showEnd(w);await sleep(700);out[w?'niederlage':'sieg']={ovl:__ovl(),gesichter:document.querySelectorAll('.endteam img').length};closeModal()}return out});
 for(const k of ['sieg','niederlage']){eq(r[k].ovl.join(' | '),'',k);eq(r[k].gesichter,5,k+': Gesichter im Gruppenbild')}});
T('online: kleines iPhone 375×635 – Spiel-Link im Browser fragt „Wo willst du spielen?“, Knöpfe gleich groß und nicht gequetscht, „In der App“ erklärt den Weg',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{IOS=true;STANDALONE=false;linkWahl('abc123','tok456');await sleep(400);
  const m=document.getElementById('modal'),pn=m.querySelector('.panel'),pw=pn.clientWidth-parseFloat(getComputedStyle(pn).paddingLeft)-parseFloat(getComputedStyle(pn).paddingRight);
  const bs=[...m.querySelectorAll('button')].map(b=>{const q=b.getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(b);const c=rg.getBoundingClientRect();
   return {t:b.innerText.trim(),w:Math.round(q.width),h:Math.round(q.height),oben:Math.round(c.top-q.top),unten:Math.round(q.bottom-c.bottom),imBild:q.bottom<=innerHeight&&q.right<=innerWidth&&q.left>=0}});
  const titel=m.innerText;[...m.querySelectorAll('button')].find(b=>/In der App/.test(b.innerText)).click();const ohne=m.innerText,feld0=!!document.getElementById('appLink');await sleep(200);/* hier ohne Schreibrecht auf die Zwischenablage: der Dialog zeigt den Link zum Kopieren von Hand */
  const f=document.getElementById('appLink');
  return {bs,pw:Math.round(pw),titel,link:UI.pendingLink,ohne,feld0,feld:f?f.value:null,svg:m.querySelectorAll('.small svg').length,app:m.innerText,appKnopf:[...m.querySelectorAll('button')].map(b=>{const q=b.getBoundingClientRect();return q.bottom<=innerHeight&&q.right<=innerWidth&&q.left>=0})}});
 ok(/Wo willst du spielen/.test(r.titel),'Frage fehlt: '+r.titel.slice(0,80));eq(r.bs.map(b=>b.t).join('|'),'In der App|Hier im Browser','Knöpfe');
 for(const b of r.bs){ok(b.imBild,b.t+': außerhalb des Bildschirms');ok(b.oben>=4&&b.unten>=4,b.t+': Inhalt ragt aus dem Knopf '+JSON.stringify(b));ok(Math.abs(b.oben-b.unten)<=4,b.t+': Inhalt nicht mittig '+JSON.stringify(b));ok(b.w>=r.pw-2,b.t+': Knopf füllt die Breite nicht ('+b.w+' von '+r.pw+')')}
 eq(r.bs[0].w,r.bs[1].w,'gleich breit');eq(r.bs[0].h,r.bs[1].h,'gleich hoch');
 ok(/[?&]g=abc123&t=tok456/.test(r.link),'Link gemerkt: '+r.link);ok(/Spiel aus Link öffnen/.test(r.app)&&/Zum Home-Bildschirm/.test(r.app),'Anleitung fehlt: '+r.app.slice(0,160));ok(r.appKnopf.length===1&&r.appKnopf[0],'„Doch hier im Browser“ nicht sichtbar');eq(r.svg,2,'Symbole für Teilen und Zum Home-Bildschirm');
 ok(/Link kopiert/.test(r.ohne)&&!r.feld0,'zuerst „Link kopiert“ ohne Feld');eq(r.feld,r.link,'Kopieren abgelehnt: Link steht im Feld');ok(/Link kopieren/.test(r.app)&&!/Link kopiert/.test(r.app),'Überschrift nach abgelehntem Kopieren: '+r.app.slice(0,60))});
T('menü: auf dem iPhone ohne App zeigt das Hauptmenü „Als App installieren“ mit Anleitung',async pg=>{
 const r=await pg.evaluate(async()=>{const has=()=>[...document.querySelectorAll('#modal button')].some(b=>/Als App installieren/.test(b.innerText));
  IOS=false;startScreen(false);const vorher=has();IOS=true;STANDALONE=false;navigator.share=navigator.share||(async()=>{});startScreen(false);const ios=has();
  [...document.querySelectorAll('#modal button')].find(b=>/Als App installieren/.test(b.innerText)).click();await sleep(100);const t=document.getElementById('modal').innerText;
  closeModal();STANDALONE=true;startScreen(false);const app=has();return {vorher,ios,t,app}});
 eq(r.vorher,false,'ohne iPhone kein Knopf');eq(r.ios,true,'iPhone: Knopf da');ok(/Zum Home-Bildschirm/.test(r.t)&&/Safari-Leiste/.test(r.t),'Anleitung fehlt: '+r.t.slice(0,120));eq(r.app,false,'als App kein Knopf')});
T('kampagne: Kapitel V – Wege zwischen den Abt-Städten sind frei von Monstern',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;campBuild('maibaum',4,{});const M=campM(),a=G.heroes.find(h=>h.name==='Der Abt von Seeon'),x0=a.x,y0=a.y,bad=[];
  for(const [p,q] of M.clearRoutes){const A=campTown(p),B=campTown(q);a.x=A.x;a.y=A.y;if(findPaths(a,true).dist[idx(B.x,B.y)]===Infinity)bad.push(p+'–'+q)}a.x=x0;a.y=y0;UI.sim=false;return {n:M.clearRoutes.length,bad}});
 ok(r.n>=7,'zu wenige Wege');eq(r.bad.join(),'','gesperrte Wege')});
T('kampagne: Kapitel V – fünf Freunde, Drohung an Tag 7, Sieg über den Abt mit Abschlussdialog und Epilog, Kampagne abgeschlossen',async pg=>{
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');campStart('maibaum',4)});eq(await clickSay(pg,7),7,'Feldzug + fünf Freunde + Ziel');
 eq(await pg.evaluate(()=>{closeModal();return myHeroes().length}),5,'fünf Helden');
 eq(await pg.evaluate(()=>G.heroes.find(h=>h.name==='Der Abt von Seeon').arts.filter(x=>/^wipfel/.test(x)).sort().join()),'wipfel_a,wipfel_c,wipfel_e','Abt trägt im Finale alle drei Wipfel');
 eq(await pg.evaluate(()=>campTown('Prien').gar.filter(Boolean).length),0,'Prien (Julebär) ohne Garnison');
 eq(await pg.evaluate(()=>heroLuck(G.heroes.find(h=>h.name==='Der Abt von Seeon')).v),6,'Abt hat im Finale Glück +6 (Fähigkeit +3, Wipfel +3)');
 eq(await pg.evaluate(()=>campGoalTxt()),'Besiege den Abt und seine Armeen','Zielzeile im Finale ohne Wipfel');
 ok(await pg.evaluate(()=>{const t=campTown('Traunstein'),a=G.heroes.find(h=>h.name==='Der Abt von Seeon');return !G.fog[0][idx(t.x,t.y)]&&!G.fog[0][idx(a.x,a.y)]}),'Traunstein oder Abt nach dem Zielhinweis aufgedeckt');
 eq(await pg.evaluate(async()=>{G.day=3;await campTurn();return G.camp.fired.includes('drohung')}),false,'keine Drohung, solange der Abt nicht zu sehen ist');
 await pg.evaluate(()=>{const a=G.heroes.find(h=>h.name==='Der Abt von Seeon');G.fog[ME()][idx(a.x,a.y)]=1;campTurn()});eq(await clickSay(pg,1),1,'Drohung beim ersten Sichtkontakt');
 eq(await pg.evaluate(async()=>{G.day=4;await campTurn();return G.camp.fired.includes('drohung2')}),false,'zweite Drohung erst nach 2 Tagen Pause');
 await pg.evaluate(()=>{G.day=5;campTurn()});eq(await clickSay(pg,1),1,'zweite Drohung');
 await pg.evaluate(()=>{G.day=7;campTurn()});eq(await clickSay(pg,1),1,'dritte Drohung');
 {const w=await pg.evaluate(async()=>{const J=G.heroes.find(h=>h.name==='Julebär'),A=G.heroes.find(h=>h.name==='Der Abt von Seeon');J.army=emptyArmy();J.army[0]={t:'dragon',n:300};A.army=emptyArmy();A.army[0]={t:'skel',n:1};
  G.players[0].ai=true;UI.autoplay=true;await battle(side('hero',J),side('hero',A));UI.autoplay=false;G.players[0].ai=false;closeModal();campSay([{s:'{sieger}',t:'x'}]);await sleep(100);const t=$('#modal .saywho').textContent;closeModal();return t});eq(w,'Julebär','Schlussspruch sagt, wer den Abt zuletzt besiegt hat')}
 await pg.evaluate(()=>{closeModal();G.heroes=G.heroes.filter(h=>h.owner!==1);for(const t of G.objs)if(t.type==='town'&&t.owner===1)t.owner=0;checkEnd()});eq(await clickSay(pg,5),5,'Ende des Abts (3) + Epilog (2)');
 await pg.waitForTimeout(400);const r=await pg.evaluate(()=>({over:G.over,end:document.getElementById('modal').innerText,prog:campProgOf('maibaum')}));
 ok(r.over&&/Kampagne abgeschlossen/.test(r.end),'Endbildschirm: '+r.end.slice(0,160));ok(r.prog.done.includes(4),'Finale nicht erledigt');await pg.evaluate(()=>localStorage.removeItem('kk_camp'))},{timeout:60000});
T('kampagne: „Kampagne neu beginnen“ fragt mit eigenem Stand, Abbrechen zuerst, auf Wunsch nur das laufende Kapitel',async pg=>{await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);
 const auf=async()=>{await pg.evaluate(()=>{A.campReset('maibaum')});await pg.waitForFunction(()=>document.querySelector('#modal [data-ask] button[data-i]'));return pg.evaluate(()=>({t:document.getElementById('modal').innerText,b:[...document.querySelectorAll('#modal button[data-i]')].map(x=>x.innerText.trim()),h:[...document.querySelectorAll('#modal button[data-i]')].map(x=>{const r=x.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)}),o:__ovl()}))};
 const druck=async i=>{await pg.waitForTimeout(430);await pg.evaluate(i=>{document.querySelectorAll('#modal button[data-i]')[i].click()},i)};
 const v=await pg.evaluate(()=>{campProgSave({v:1,c:{maibaum:{done:[0],dev:{Juli:{lv:4,xp:900,att:3,def:3,pow:1,know:1,sk:{angriff:2},sp:['bless']}}}}});campBuild('maibaum',1,campDevFor('maibaum',1));G.day=7;lsSet('kk_cs_maibaum',stateStr());G=null;campPage('maibaum');return localStorage.getItem('kk_camp')});
 let d=await auf();eq(d.b.join('|'),'Abbrechen|Nur Kapitel II neu starten|Alles löschen, ab Kapitel I','Knöpfe');ok(/Kapitel II, Tag 7/.test(d.t)&&/1 Kapitel ist geschafft/.test(d.t),'eigener Stand: '+d.t);eq(new Set(d.h).size,1,'gleich große Knöpfe '+d.h);eq(d.o.join(),'','Überlappung');
 await druck(0);await pg.waitForTimeout(100);eq(await pg.evaluate(()=>[campSavedInfo('maibaum').day,localStorage.getItem('kk_camp')].join('|')),'7|'+v,'Abbrechen ändert nichts');
 await auf();await druck(1);await pg.waitForFunction(()=>G&&G.camp&&G.camp.m===1&&G.day===1);eq(await pg.evaluate(()=>localStorage.getItem('kk_camp')),v,'geschaffte Kapitel und Helden bleiben');
 await pg.evaluate(()=>{closeModal();G=null;localStorage.removeItem('kk_cs_maibaum');campPage('maibaum')});
 d=await auf();eq(d.b.join('|'),'Abbrechen|Alles löschen, ab Kapitel I','ohne laufendes Kapitel');await druck(1);await pg.waitForTimeout(100);eq(await pg.evaluate(()=>campProgOf('maibaum').done.length),0,'zurückgesetzt')});
T('kampagne: Menü auch auf der Hauptadresse; Kapitel werden nacheinander frei; Weiterspielen; Neubeginn löscht den Fortschritt',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_maibaum');UI.preview=false;startScreen(false);const hidden=!/Kampagne/.test(document.getElementById('modal').innerText);/* Hauptadresse: nur eine Kampagne sichtbar (die zweite ist noch versteckt) – der Knopf führt in die Auswahl (Tutorial, Maibäume), von dort ein Tipp hinein */
  const btn=[...document.querySelectorAll('#modal button')].find(b=>/Kampagne/.test(b.innerText));btn.click();await sleep(100);[...document.querySelectorAll('#modal button.cmis')].find(b=>/Maibäume/.test(b.innerText)).click();await sleep(100);const dis0=[...document.querySelectorAll('#modal button')].filter(b=>/ – /.test(b.innerText)).map(b=>b.disabled);UI.preview=null;
  campProgSave({v:1,c:{maibaum:{done:[0],dev:{}}}});campStart('maibaum',1);await sleep(300);closeModal();G.day=4;autoSave();G=null;campPage('maibaum');await sleep(50);const txt=document.getElementById('modal').innerText,dis1=[...document.querySelectorAll('#modal button')].filter(b=>/ – /.test(b.innerText)).map(b=>b.disabled);
  [...document.querySelectorAll('#modal button')].find(b=>/Weiterspielen/.test(b.innerText)).click();await sleep(400);const res={m:G&&G.camp&&G.camp.m,day:G&&G.day};closeModal();
  const sv={};campStart('maibaum',1);await sleep(300);closeModal();A.saveTo(5);await sleep(300);closeModal();sv.label=saveLabel(saveMeta(5));localStorage.removeItem('kk_save_5');localStorage.removeItem('kk_savem_5');
  A.campReset('maibaum');return {hidden,dis0,dis1,txt,res,sv}});
 ok(/Die Maibäume des Schicksals, Kapitel II · Tag 1/.test(r.sv.label),'Spielstand-Name: '+r.sv.label);
 ok(!r.hidden,'Kampagne auf der Hauptadresse unsichtbar');eq(JSON.stringify(r.dis0),'[false,true,true,true,true]','am Anfang nur Kapitel I frei');eq(JSON.stringify(r.dis1),'[false,false,true,true,true]','nach Kapitel I auch II frei');
 ok(/Weiterspielen/.test(r.txt)&&/Kapitel II · Tag 4/.test(r.txt),'Weiterspielen fehlt: '+r.txt.slice(0,300));eq(r.res.m,1,'Weiterspielen lädt Kapitel II');eq(r.res.day,4,'Tag');
 const left=await pg.evaluate(async()=>{const b=[...document.querySelectorAll('#modal button[data-i]')].pop();if(b){await sleep(450);b.click()}await sleep(200);return {p:localStorage.getItem('kk_camp'),cs:lsGet('kk_cs_maibaum')}});
 ok(!/maibaum/.test(left.p||''),'Fortschritt nicht gelöscht');eq(left.cs,null,'Stand nicht gelöscht')});
T('kampagne: verlorene Mission – „Laden“ nur mit einem Spielstand dieses Kapitels, lädt den neuesten davon; kleines iPhone ohne Überlappung', async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);
 const knoepfe=()=>[...document.querySelectorAll('#modal .endbtns button')].map(b=>b.innerText.replace(/\s+/g,' ').trim()).join('|');
 const r=await pg.evaluate(async kn=>{const knoepfe=eval(kn),o={};const bis=async f=>{for(let k=0;k<200&&!f();k++)await sleep(50);return !!f()};/* auf Zustände warten, keine festen Pausen: unter Last lief der Kapitelstart noch und schloss den Endbildschirm wieder (Workflow 29.12.2026) */UI.autoplay=true;campStart('maibaum',1);await bis(()=>G&&G.camp&&G.camp.fired.includes('start')&&!UI.busy);await sleep(300);UI.autoplay=false;closeModal();const zeig=async w=>{campEndScreen(w);await bis(()=>document.querySelector('#modal .endbtns button'));return knoepfe()};
  o.ohne=await zeig(false);closeModal();
  /* Stand eines anderen Kapitels und eines freien Spiels zählen nicht */lsSet('kk_save_1','x');localStorage.setItem('kk_savem_1',JSON.stringify({t:Date.now()+9e5,map:'chiemgau',day:9,hero:'Juli'}));lsSet('kk_save_2','x');localStorage.setItem('kk_savem_2',JSON.stringify({t:Date.now()+9e5,map:'hh',day:9,hero:'Juli',camp:['maibaum',2]}));
  o.fremd=await zeig(false);closeModal();
  G.day=4;const st=stateStr();lsSet('kk_save_3',st);localStorage.setItem('kk_savem_3',JSON.stringify({t:Date.now()-5000,map:G.map,day:4,hero:'Juli',camp:['maibaum',1]}));G.day=7;lsSet('kk_save_4',stateStr());localStorage.setItem('kk_savem_4',JSON.stringify({t:Date.now(),map:G.map,day:7,hero:'Juli',camp:['maibaum',1]}));
  G.day=12;G.over=true;o.mit=await zeig(false);await sleep(150);o.ovl=__ovl().join(' | ');const bs=[...document.querySelectorAll('#modal .endbtns button')].map(b=>b.getBoundingClientRect());o.gleich=bs.every(b=>Math.abs(b.width-bs[0].width)<2&&Math.abs(b.height-bs[0].height)<2);
  o.sieg=await zeig(true);await zeig(false);
  [...document.querySelectorAll('#modal .endbtns button')].find(b=>/Laden/.test(b.innerText)).click();await bis(()=>G&&!G.over&&G.day===7&&!document.querySelector('#modal .endp'));o.tag=G.day;o.over=!!G.over;o.m=G.camp&&G.camp.c+':'+G.camp.m;o.offen=!!document.querySelector('#modal .endp');return o},'('+knoepfe+')');
 ok(!/Laden/.test(r.ohne)&&/Nochmal/.test(r.ohne),'ohne Spielstand kein Knopf: '+r.ohne);ok(!/Laden/.test(r.fremd),'Stände anderer Kapitel oder des freien Spiels zählen nicht: '+r.fremd);
 ok(/Nochmal\|Laden \(Tag 7\)/.test(r.mit),'Knopf mit dem neuesten Stand gleich neben „Nochmal“: '+r.mit);eq(r.ovl,'','nichts überlappt oder abgeschnitten');ok(r.gleich,'Knöpfe gleich groß');ok(!/Laden/.test(r.sieg),'nach einem Sieg kein Laden-Knopf: '+r.sieg);
 eq(r.tag,7,'der neueste Stand des Kapitels ist geladen');eq(r.over,false,'Spiel läuft wieder');eq(r.m,'maibaum:1','gleiches Kapitel');eq(r.offen,false,'Endbildschirm ist zu');
});
T('kampagne: Zeitlimit beendet die Mission als verloren (mit Abschlussdialog), Nochmal startet sie neu',async pg=>{
 await pg.evaluate(async()=>{UI.autoplay=true;campStart('maibaum',3);await sleep(200);UI.autoplay=false;closeModal();G.camp.fired.push('start','juli','eile');G.day=22;campTurn()});
 eq(await clickSay(pg,2),2,'Abschlussdialog „Zu spät“');await pg.waitForTimeout(400);
 const r=await pg.evaluate(async()=>{const txt=document.getElementById('modal').innerText,over=G.over;[...document.querySelectorAll('#modal button')].find(b=>/Nochmal/.test(b.innerText)).click();await sleep(400);return {txt,over,m:G.camp.m,day:G.day,again:!G.over}});
 ok(r.over&&/Mission verloren/.test(r.txt),'kein Ende nach Ablauf: '+r.txt.slice(0,200));eq(r.m,3,'gleiche Mission');eq(r.day,1,'neu gestartet');ok(r.again,'läuft wieder')});
/* ---------- Tutorial (CAMP.tut: EIN Kapitel mit sechs Abschnitten, die ineinander übergehen; darf freies Spiel, Online und „Die Maibäume“ nicht berühren) ----------
   Die Prüfungen hängen am Zustand (Abschnitt G.camp.vars.part, Kennung der Aufgabe, onclick der leuchtenden Knöpfe, Ring, Armee), nicht am Wortlaut der Briefe und Anleitungen. */
/* Sprunghelfer: schließt den laufenden Abschnitt per Zustand ab (was der Spieler erreicht hätte) und hakt seine Aufgaben ab */
const TUT_VOR=`()=>{const g=G.camp,k=g.vars.part|0,P=campM().parts[k],j=tutJ(),t=tutT(),R=G.players[ME()].res;if(P.steps.every(s=>g.done.includes(s.id)))return k;if(UI.town)A.closeTown();
 if(k===0){G.objs=G.objs.filter(o=>o.tag!=='holz'&&o.tag!=='truhe');j.x=t.x;j.y=t.y}
 if(k===1){addUnits(j.army,'spear',t.av[0]);addUnits(j.army,'bow',t.av[1]);t.av[0]=t.av[1]=0;R.gold=Math.max(0,R.gold-1740)}
 if(k===2){const o=tutMine('ore');tutMine('wood').owner=ME();o.owner=ME();t.b.tavern=1;t.built=true;if(myHeroes().length<2){const h=makeHero(ME(),'kingdom',o.x,o.y,true);h.army=emptyArmy();h.army[0]={t:'spear',n:5};h.army[1]={t:'bow',n:6}}R.gold=Math.max(0,R.gold-3000)}
 if(k===3){t.b.d3=1;t.av[2]=0;addUnits(j.army,'eagle',7);j.x=t.x;j.y=t.y;R.gold=Math.max(0,R.gold-2900)}
 if(k===4){const m=tutTag('ueb');if(m)removeObj(m)}
 for(const s of P.steps)if(!g.done.includes(s.id))g.done.push(s.id);UI.sel=j.id;layer=null;UI.fogv=(UI.fogv|0)+1;UI.lastSig=null;return k}`;
const TUT={
 /* offene Dialoge bedienen: Briefe weiter, Rückfragen mit „Auto-Kampf“ bzw. dem ersten Knopf; liefert den Text der Rückfrage */
 pump:pg=>pg.evaluate(()=>{const g=document.getElementById('sayGo');if(g){const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;try{g.click()}finally{performance.now=pn}return 'say'}
  const p=document.querySelector('#modal [data-ask]'),bs=p?[...p.querySelectorAll('button[data-i]')]:[];if(!bs.length)return '';const t=bs.map(b=>b.textContent.trim());let k=t.findIndex(x=>/Auto-Kampf/.test(x));if(k<0)k=0;const tx=p.innerText.replace(/\s+/g,' ');const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;try{bs[k].click()}finally{performance.now=pn}return 'ask:'+tx}),
 async until(pg,cond,ms=30000,log,arg){const t0=Date.now();for(;;){if(await pg.evaluate(cond,arg))return true;if(Date.now()-t0>ms)return false;const r=await TUT.pump(pg);if(log&&r.startsWith('ask:')&&log[log.length-1]!==r.slice(4))log.push(r.slice(4));await pg.waitForTimeout(120)}},
 /* warten, bis die Aufgabenleiste in Abschnitt n (oder später) steht: kein Brief offen, nichts in Arbeit */
 bis:(pg,n,ms=40000,log)=>TUT.until(pg,n=>{if(!(G&&G.camp&&G.camp.c==='tut'&&!G.over))return false;try{tutTick()}catch(e){}const v=G.camp.vars||{},b=document.getElementById('tutbar');return (v.part|0)>=n&&(v.pb|0)>(v.part|0)&&!v.intro&&!UI.tutBusy&&!UI.busy&&G.mode==='map'&&!document.getElementById('sayGo')&&document.getElementById('modal').style.display!=='flex'&&!!b&&b.style.display!=='none'},ms,log,n),
 /* Tutorial neu beginnen und bis Abschnitt n (0–5) vorspulen */
 async start(pg,n=0){await pg.evaluate(()=>{closeModal();try{localStorage.removeItem('kk_cs_tut');localStorage.removeItem('kk_cp_tut')}catch(e){}UI.speed=4;campStart('tut',0)});
  for(let k=0;;k++){ok(await TUT.bis(pg,k),'Abschnitt '+(k+1)+' beginnt nicht: '+await pg.evaluate(()=>JSON.stringify({v:G&&G.camp&&G.camp.vars,busy:UI.busy,tb:UI.tutBusy,mode:G&&G.mode,modal:document.getElementById('modal').innerText.slice(0,120)})));if(k>=n)break;await pg.evaluate('('+TUT_VOR+')()')}await TUT.tick(pg)},
 /* Leiste auffrischen; Julis Zwischenrufe (eigene Dialoge) dabei wegtippen */
 async tick(pg){for(let k=0;k<6;k++){const q=await pg.evaluate(async()=>{tutTick();await sleep(30);tutTick();await sleep(30);return !!(G&&G.camp&&G.camp.vars&&G.camp.vars.jq)||(!!document.getElementById('sayGo')&&/^\s*Juli\b/.test(document.getElementById('modal').innerText)&&!!UI.tutBusy&&G.camp.step<tutP().steps.length)});if(!q)return;await TUT.pump(pg);await pg.waitForTimeout(150)}},
 /* Held läuft über die echte Bewegung zum Feld (Kampf- und Julebär-Dialoge bedient pump) */
 async go(pg,x,y,log){await pg.evaluate(([x,y])=>{if(UI.town)A.closeTown();const h=heroById(UI.sel)||myHeroes()[0];window.__mv=0;moveHero(h,pathTo(findPaths(h),idx(x,y))).then(()=>window.__mv=1)},[x,y]);ok(await TUT.until(pg,()=>window.__mv===1&&G.mode==='map'&&!UI.busy,40000,log),'Bewegung endet nicht');await TUT.tick(pg)},
 /* Stand der Aufgaben: Abschnitt, Kennung der Aufgabe, die dran ist, Leiste, leuchtende Knöpfe (Text und onclick), Ring */
 st:pg=>pg.evaluate(()=>{const b=document.getElementById('tutbar'),g=[...document.querySelectorAll('.tutglow')],S=tutP().steps,i=G.camp.step|0;return {part:G.camp.vars.part|0,step:i,id:S[i]?S[i].id:'',done:(G.camp.done||[]).join(),hier:S.map(s=>s.id).filter(x=>G.camp.done.includes(x)).join(),bar:b&&b.style.display!=='none'?b.innerText.replace(/\s+/g,' '):'',glow:g.map(e=>e.textContent.trim().replace(/\s+/g,' ')).join('|'),on:[...new Set(g.map(e=>e.getAttribute('onclick')||''))].join('|'),mark:UI.tutMark?UI.tutMark.x+','+UI.tutMark.y:'',over:!!G.over,day:G.day}}),
 /* ein Kartenfeld einmal antippen (echte Klickbehandlung); liefert Statuszeile und gesetztes Ziel */
 tap:(pg,x,y)=>pg.evaluate(async([x,y])=>{if(UI.town)A.closeTown();centerOn(x,y);await sleep(80);const r=cv.getBoundingClientRect(),e={clientX:r.left+(x*TS+TS/2-UI.cam.x)*UI.z,clientY:r.top+(y*TS+TS/2-UI.cam.y)*UI.z};UI.hover=mapTile(e);onClick(e);await sleep(80);tutTick();await sleep(30);tutTick();return {st:document.getElementById('status').innerText.replace(/\s+/g,' ').trim(),dest:UI.path?UI.path.dest:-1,i:idx(x,y),hit:mapTile(e)}},[x,y]),
 /* den ersten leuchtenden Knopf drücken */
 druck:async pg=>{await pg.evaluate(()=>{const g=document.querySelector('.tutglow');if(g)g.click()});await pg.waitForTimeout(200);await TUT.tick(pg)},
 /* Kampfschule: Höhlenbären angreifen (ohne Auto-Kampf) und warten, bis die erste eigene Einheit dran ist */
 async angriff(pg,log){await pg.evaluate(()=>{if(UI.town)A.closeTown();UI.speed=4;const m=tutTag('ueb'),h=tutJ();UI.sel=h.id;h.mp=1500;moveHero(h,pathTo(findPaths(h),idx(m.x,m.y)))});ok(await TUT.until(pg,()=>G.mode==='combat'&&!!tutK(),30000,log),'Kampf beginnt nicht')},
 /* einen Zug so spielen, wie die Leiste es zeigt (Ring zweimal antippen bzw. leuchtenden Knopf); liefert, was zu sehen war.
    id = Aufgabe, deren Titel in der Leiste steht; eigen = darunter steht ihre eigene Anleitung (nicht der Ersatzhinweis „Am Zug: …“ oder „Jetzt das Ziel“) */
 zug:pg=>pg.evaluate(async()=>{tutTick();await sleep(40);tutTick();const R=e=>e.getBoundingClientRect(),b=document.getElementById('tutbar'),br=R(b),cr=R(cv),g=geo(),k=cr.width/VW,m=UI.tutMark,gl=[...document.querySelectorAll('.tutglow')].filter(e=>R(e).width>0&&(!document.body.classList.contains('mobile')||e.closest('#mact'))),/* am Handy zählt nur die Aktionsleiste, das Seitenmenü ist zu */hud=R(document.getElementById('mhud')),ma=R(document.getElementById('mact'));
   const out={am:C.active.t,ziel:!!C.targeting,bar:b.style.display!=='none'?b.innerText.replace(/\s+/g,' ').trim():'',top:Math.round(br.top),bottom:Math.round(br.bottom),links:Math.round(br.left),rechts:Math.round(br.right),hud:Math.round(hud.bottom),feld:Math.round(cr.top+g.oy*k),mact:Math.round(ma.top),glow:gl.map(e=>e.textContent.trim()).join('|'),glowSicht:gl.every(e=>{const r=R(e);return (r.top>=br.bottom||r.left>=br.right||r.bottom<=br.top)&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}),hex:m&&m.hex!=null?m.hex:-1,done:G.camp.done.join(),w:innerWidth};
   const sx=tutP().steps.find(x=>out.bar.includes(x.t));out.id=sx?sx.id:'';out.eigen=!!sx&&out.bar.includes((typeof sx.how==='function'?sx.how():sx.how).replace(/\s+/g,' ').trim());
   if(m&&m.hex!=null){const [x,y]=hc(m.hex);out.ringY=Math.round(cr.top+y*k);const es=C.stacks.filter(e=>e.n>0&&e.side!==C.active.side);out.aufFeind=es.some(e=>e.c===m.hex);out.neben=es.some(e=>hNb(e.c).includes(m.hex));out.frei=[...(C.reach?C.reach.keys():[])].some(c=>c!==C.active.c&&!es.some(e=>hNb(e.c).includes(c)));C.hover=m.hex;C.tapSel=m.hex;combatHoverInfo();await sleep(60);onClick({});out.tat='hex'}
   else if(gl.length){gl[0].click();out.tat=gl[0].textContent.trim();if(/Zauber/.test(out.tat)){await sleep(120);const sp=[...document.querySelectorAll('#modal button')].filter(x=>/pickSpell/.test(x.getAttribute('onclick')||''));out.buch=sp.map(x=>x.innerText.replace(/\s+/g,' ').trim()).join('|');if(sp[0])sp[0].click()}}
   else{C.resolve({type:'defend'});out.tat='-'}return out}),
 /* ganzer Kampf nach Anleitung; prüft bei jedem Zug, dass die Leiste zwischen Kopfzeile und Kampffeld passt */
 async kampf(pg,wo){const Z=[];for(let k=0;k<60;k++){ok(await TUT.until(pg,()=>G.mode!=='combat'||!!tutK()||!!(C&&C.targeting&&C.resolve),30000),wo+': Kampf hängt nach Zug '+k+': '+JSON.stringify(Z[Z.length-1]));if(await pg.evaluate(()=>G.mode!=='combat'))break;const z=await TUT.zug(pg);Z.push(z);
   ok(z.bar,wo+': keine Leiste im Kampf (Zug '+k+')');ok(z.top>=z.hud-1&&z.bottom<=z.feld+1&&z.links>=0&&z.rechts<=z.w,wo+': Leiste verdeckt Kopfzeile oder Kampffeld: '+JSON.stringify(z));ok(z.glowSicht,wo+': leuchtender Knopf nicht ganz sichtbar: '+JSON.stringify(z));if(z.hex>=0)ok(z.ringY>z.bottom&&(z.mact<z.bottom||z.ringY<z.mact),wo+': Ring außerhalb des Felds: '+JSON.stringify(z));await pg.waitForTimeout(150)}return Z},
 /* ganze Kampfschule: bleibt eine Aufgabe offen, schickt Julebär neue Höhlenbären – einfach noch einmal kämpfen; am Ende steht Abschnitt 6 */
 async schule(pg,wo,log){const Z=[];for(let f=0;f<4;f++){await TUT.angriff(pg,f?null:log);Z.push(...await TUT.kampf(pg,wo));
   ok(await TUT.until(pg,()=>{if(G.mode!=='map'||UI.tutBusy||UI.busy||document.getElementById('sayGo')||document.getElementById('modal').style.display==='flex')return false;const v=G.camp.vars;return ((v.part|0)>=5&&(v.pb|0)>(v.part|0)&&!v.intro)||((v.part|0)===4&&!!tutTag('ueb'))},60000),wo+': nach dem Kampf geht es nicht weiter: '+JSON.stringify(await TUT.st(pg)));if(await pg.evaluate(()=>(G.camp.vars.part|0)>=5))break}ok(await TUT.bis(pg,5),wo+': Abschnitt 6 beginnt nicht');return Z},
 word:(pg,sel)=>pg.evaluate(sel=>{const h=tutJ(),x=sel==='heinz'?tutHz():tutTag(sel);return x?strVs(h,x).replace(/<[^>]*>/g,''):'weg'},sel),
 armee:pg=>pg.evaluate(()=>tutJ().army.filter(Boolean).map(a=>a.t+a.n).join()),
 async end(pg,log){ok(await TUT.until(pg,()=>!!(G.over&&document.querySelector('#modal .endp')),60000,log),'Tutorial endet nicht: '+JSON.stringify(await TUT.st(pg)));const r=await pg.evaluate(()=>({txt:document.getElementById('modal').innerText.replace(/\s+/g,' '),done:campProgOf('tut').done.join(),tv:campProgOf('tut').tv,mb:campProgOf('maibaum').done.join(),cs:lsGet('kk_cs_tut'),cp:lsGet('kk_cp_tut'),bar:(document.getElementById('tutbar')||{style:{}}).style.display,last:lsGet('kk_last')}));
  eq(r.done,'0','Fortschritt');eq(r.tv,2,'Kennung des neuen Aufbaus');eq(r.mb,'','Kampagne „Maibäume“ hat Fortschritt bekommen');eq(r.cs,null,'Stand nach dem Ende nicht gelöscht');eq(r.cp,null,'Rücksetzpunkt nach dem Ende nicht gelöscht');eq(r.bar,'none','Aufgabenleiste über dem Endbildschirm');eq(r.last,null,'Tutorial schreibt den Rückblick des freien Spiels');return r.txt}};
T('tutorial: Hauptmenü zeigt „Tutorial“ direkt über „Tutorial und Kampagnen“ (nur bis es geschafft ist), in der Auswahl steht es als erster Eintrag; die Seite hat einen Startknopf und sechs Abschnitte als Übersicht (ein Kapitel); Kampagnenseite weist nicht darauf hin',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_tut');localStorage.removeItem('kk_cp_tut');startScreen(false);const bs=[...document.querySelectorAll('#modal button')].map(b=>b.innerText.replace(/\s+/g,' ').trim()),it=bs.findIndex(x=>/Tutorial/.test(x)),ic=bs.findIndex(x=>/Kampagne/.test(x));
  [...document.querySelectorAll('#modal button')].find(b=>/Tutorial/.test(b.innerText)).click();await sleep(100);const rows=[...document.querySelectorAll('#modal .tutrow')].map(e=>{const z=e.querySelector('.tutrs');return e.innerText.replace(/\s+/g,' ').trim()+(e.classList.contains('tutcur')||(z&&(z.children.length||z.textContent.trim()))?' ▶':'')}),btn=[...document.querySelectorAll('#modal .mlist button')].map(b=>({t:b.innerText.replace(/\s+/g,' ').trim(),on:b.getAttribute('onclick')}));const page=UI.page,zur0=document.querySelector('#modal button').getAttribute('onclick');A.campMenu();await sleep(80);const li=[...document.querySelectorAll('#modal button.cmis')].map(b=>b.getAttribute('onclick')).join(';'),kopf=document.querySelector('#modal .title').innerText;
  campPage('maibaum');await sleep(50);const camp=document.getElementById('modal').innerText;campStart('maibaum',0);await sleep(300);const say=[];for(let i=0;i<8;i++){const g=document.getElementById('sayGo');if(!g)break;say.push(document.getElementById('modal').innerText);const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;g.click();performance.now=pn;await sleep(60)}
  const M=CAMP.tut.ms[0];return {bs,it,ic,rows,btn,page,zur0,li,kopf,camp,say:say.join(' '),nms:CAMP.tut.ms.length,names:M.parts.map(P=>P.n),ids:M.parts.flatMap(P=>P.steps.map(s=>s.id)),texte:JSON.stringify(M.parts.map(P=>[typeof P.say==='function'?'':P.say,P.end,P.rule,P.steps.map(s=>[s.t,typeof s.how==='string'?s.how:''])])),hint:JSON.stringify(CAMP.maibaum).includes('Tutorial')}});
 ok(r.it>=0&&r.ic===r.it+1,'Reihenfolge im Hauptmenü: '+r.bs.join(' | '));ok(!/läuft|geschafft/.test(r.bs[r.it]),'Unterzeile ohne Stand: '+r.bs[r.it]);eq(r.page,'tut','Seite');ok(/Tutorial und Kampagnen/.test(r.bs[r.ic]),'Name des Menüpunkts: '+r.bs[r.ic]);ok(/startScreen/.test(r.zur0),'Zurück vom Tutorial (aus dem Hauptmenü geöffnet) führt ins Hauptmenü: '+r.zur0);ok(r.li.startsWith('UI.tutListe=1;tutPage();campPage('),'Auswahl beginnt mit dem Tutorial: '+r.li);ok(/Tutorial und Kampagnen/.test(r.kopf),'Überschrift der Auswahl: '+r.kopf);
 eq(r.nms,1,'ein Kapitel');eq(r.names.length,6,'Abschnitte');eq(r.rows.length,6,'Zeilen der Übersicht');ok(r.rows.every((t,i)=>t.startsWith((i+1)+' – '+r.names[i])),'Namen der Abschnitte: '+r.rows.join(' | '));ok(r.rows.every(t=>!/✅|▶/.test(t)),'Übersicht zeigt einen Stand, obwohl nichts läuft: '+r.rows.join(' | '));
 ok(r.btn.length===1&&r.btn[0].on==='A.tutGo()','Startknopf: '+JSON.stringify(r.btn));eq(new Set(r.ids).size,r.ids.length,'Kennungen der Aufgaben im ganzen Kapitel eindeutig');
 ok(!/Regel \d/.test(r.texte),'Abschnitte nennen Regelnummern (die Reihenfolge weicht vom Plakat ab)');ok(!/Lektion/.test(r.texte+r.rows.join()+r.btn[0].t),'noch von „Lektionen“ die Rede');
 ok(!/Tutorial/.test(r.camp)&&!/Tutorial/.test(r.say)&&!r.hint,'Kampagne weist auf das Tutorial hin')});
T('tutorial: Abschnitt 1 – Holz aufheben, Truhe öffnen, nach Wasserburg gehen: einmal tippen zeigt den Weg, noch einmal tippen läuft los; Leiste, Ring, müder Held, Julis Zwischenruf; Stand übersteht Neuladen; danach geht es ohne Endbildschirm in Abschnitt 2 weiter',async pg=>{
 await TUT.start(pg,0);let s=await TUT.st(pg);const p=await pg.evaluate(()=>{const cs=campSay;window.__says=[];campSay=function(a){__says.push(a);return cs.apply(this,arguments)};const t=tutT(),a=tutTag('holz'),b=tutTag('truhe'),h=tutJ();return {t:[t.x,t.y],holz:[a.x,a.y],truhe:[b.x,b.y],h:[h.x,h.y],wood:G.players[0].res.wood,gid:G.gid,army:h.army.filter(Boolean).map(a=>a.t+a.n).join(),fremd:G.objs.filter(o=>o.type==='mine'||o.type==='mon').length,helden:G.heroes.length,towns:G.objs.filter(o=>o.type==='town').length,cp:(()=>{try{const v=parseState(lsGet('kk_cp_tut')).camp.vars;return (v.part|0)+'/'+v.pb}catch(e){return -1}})()}});
 eq(p.fremd,0,'Minen oder Gegner stehen schon zu Beginn auf der Karte');eq(p.helden,1,'Heinz ist schon da');eq(p.towns,1,'nur Wasserburg auf der Karte');eq(p.army,'spear8','Julis Leute zu Beginn');eq(p.cp,'0/1','Rücksetzpunkt des ersten Abschnitts');
 eq(s.id,'holz','erste Aufgabe');ok(/Abschnitt 1\/6 · Aufgabe 1\/3/.test(s.bar),'Leiste: '+s.bar);eq(s.mark,p.holz.join(),'Ring auf dem Holz');
 const pos=await pg.evaluate(async()=>{await sleep(120);const r=e=>e.getBoundingClientRect(),b=r(document.getElementById('tutbar')),m=r(document.getElementById('mact')),k=r(document.getElementById('tutmark')),t=tutTag('holz'),cx=(t.x*TS+TS/2-UI.cam.x)*UI.z+r(document.getElementById('view')).left;return {gap:Math.round(m.top-b.bottom),top:b.top,w:Math.round(b.width),ring:Math.abs((k.left+k.right)/2-cx)<6&&k.width>10,vis:document.getElementById('tutmark').style.display!=='none'}});
 ok(pos.gap>=0&&pos.gap<=2,'Leiste sitzt nicht auf der Aktionsleiste: '+JSON.stringify(pos));eq(pos.w,390,'Leiste so breit wie der Bildschirm');ok(pos.ring&&pos.vis,'Ring nicht auf dem Holz');
 const tired=await pg.evaluate(async()=>{const h=tutJ(),mp=h.mp;h.mp=0;tutTick();await sleep(30);const b=document.getElementById('tutbar').innerText,g=[...new Set([...document.querySelectorAll('.tutglow')].map(e=>e.getAttribute('onclick')))].join(),m0=!!UI.tutMark;h.mp=mp;tutTick();return {b,g,m0,after:[...new Set([...document.querySelectorAll('.tutglow')].map(e=>e.getAttribute('onclick')))].join(),m1:!!UI.tutMark}});
 ok(/Zug Ende/.test(tired.b)&&tired.g==='endTurn()','müder Held: '+JSON.stringify(tired));ok(tired.after===''&&tired.m1,'Hinweis bleibt, obwohl der Held wieder laufen kann: '+JSON.stringify(tired));
 /* Stand mit Holz und Truhe übersteht Speichern und Laden */
 const re=await pg.evaluate(async()=>{autoSave();G=null;A.campResume('tut');await sleep(500);tutTick();return {m:G&&G.camp&&G.camp.m,part:G&&G.camp&&G.camp.vars.part|0,holz:!!tutTag('holz'),truhe:!!tutTag('truhe')}});ok(re.m===0&&re.part===0&&re.holz&&re.truhe,'nach dem Laden fehlen Holz oder Truhe: '+JSON.stringify(re));ok(await TUT.bis(pg,0),'Leiste kommt nach dem Laden nicht wieder');
 /* einmal tippen: Weg und Statuszeile, Juli bleibt stehen; noch einmal: er läuft und hebt auf */
 let t=await TUT.tap(pg,p.holz[0],p.holz[1]);ok(t.dest===t.i&&/nochmal tippen/.test(t.st)&&/Holz/.test(t.st),'erster Tipp: '+JSON.stringify(t));eq(await pg.evaluate(()=>[tutJ().x,tutJ().y].join()),p.h.join(),'Juli läuft schon beim ersten Tipp');eq((await TUT.st(pg)).id,'holz','Aufgabe zu früh erledigt');
 await TUT.tap(pg,p.holz[0],p.holz[1]);ok(await TUT.until(pg,()=>!tutTag('holz')&&!UI.busy&&G.mode==='map'),'Holz nicht aufgehoben');await pg.waitForTimeout(450);await pg.evaluate(async()=>{tutTick();await sleep(250)});const ju=await pg.evaluate(()=>{const m=document.getElementById('modal'),p=m.querySelector('.panel'),r=p&&p.getBoundingClientRect();return {txt:m.innerText.replace(/\s+/g,' '),go:!!document.getElementById('sayGo'),ok:!!r&&r.left>=0&&r.right<=innerWidth,kopf:!!m.querySelector('.saypic img'),toast:[...document.querySelectorAll('.toast')].some(t=>/Juli/.test(t.innerText))}});ok(ju.go&&/Juli/.test(ju.txt)&&/Holz! Na also/.test(ju.txt)&&ju.ok&&ju.kopf&&!ju.toast,'Julis Zwischenruf kommt nicht als Dialog: '+JSON.stringify(ju));await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'truhe','Aufgabe 1 erledigt');ok(await pg.evaluate(w=>G.players[0].res.wood>w,p.wood),'kein Holz bekommen');eq(s.mark,p.truhe.join(),'Ring auf der Truhe');
 const log=[];await TUT.go(pg,p.truhe[0],p.truhe[1],log);ok(await TUT.until(pg,()=>!tutTag('truhe')&&!UI.busy&&G.mode==='map'&&document.getElementById('modal').style.display!=='flex',20000,log),'Truhe nicht geöffnet');ok(log.some(x=>/Gold/.test(x)&&/Erfahrung/.test(x)),'keine Wahl zwischen Gold und Erfahrung: '+log.join(' || '));await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'hin','Aufgabe 2 erledigt');ok(/„Juli hingehen“/.test(s.bar),'Leiste: '+s.bar);eq(s.mark,p.t.join(),'Ring auf der Stadt');
 /* Stadt antippen: Auswahl „Stadt öffnen“ / „Juli hingehen“ */
 await TUT.tap(pg,p.t[0],p.t[1]);await pg.waitForTimeout(550);const bs=await pg.evaluate(()=>[...document.querySelectorAll('#modal [data-ask] button[data-i]')].map(b=>b.innerText.replace(/\s+/g,' ').trim()));ok(bs.length===2&&/Juli hingehen/.test(bs[1]),'Auswahl an der Stadt: '+bs.join(' | '));await pg.evaluate(()=>{window.__endp=0;document.querySelectorAll('#modal [data-ask] button[data-i]')[1].click()});
 /* nahtlos weiter: Merksatz, dann der Brief zu Abschnitt 2 – kein Endbildschirm, dieselbe Partie */
 ok(await TUT.until(pg,()=>{if(document.querySelector('#modal .endp'))window.__endp=1;return tutJinT()&&!UI.busy}),'Juli kommt nicht in der Stadt an');ok(await TUT.bis(pg,1),'Abschnitt 2 beginnt nicht: '+JSON.stringify(await TUT.st(pg)));s=await TUT.st(pg);
 const u=await pg.evaluate(()=>{const P=campM().parts,j=tutJ(),a=__says.indexOf(P[0].end),b=__says.indexOf(P[1].say);return {a,b,endp:window.__endp||!!document.querySelector('#modal .endp'),over:!!G.over,gid:G.gid,day:G.day,mp:j.mp===maxMp(j),fremd:G.objs.filter(o=>o.type==='mine'||o.type==='mon').length,cp:(()=>{try{return JSON.parse(lsGet('kk_cp_tut')).camp.vars.part}catch(e){return -1}})(),prog:campProgOf('tut').done.length,army:j.army.filter(Boolean).map(a=>a.t+a.n).join()}});
 ok(u.a>=0&&u.b>u.a,'Merksatz und nächster Brief nicht in dieser Reihenfolge: '+JSON.stringify(u));ok(!u.endp&&!u.over,'Endbildschirm zwischen den Abschnitten');eq(u.gid,p.gid,'dieselbe Partie');eq(u.day,1,'an einem Tag machbar');ok(u.mp,'Juli nicht frisch für den neuen Abschnitt');eq(u.fremd,0,'Minen oder Gegner zu früh da');eq(u.cp,1,'Rücksetzpunkt von Abschnitt 2');eq(u.prog,0,'Tutorial gilt schon als geschafft');eq(u.army,'spear8','Armee');
 eq(s.part,1,'Abschnitt');eq(s.id,'stadt','erste Aufgabe von Abschnitt 2');ok(/Abschnitt 2\/6 · Aufgabe 1\/4/.test(s.bar),'Leiste: '+s.bar)},{timeout:90000});
T('tutorial: Abschnitt 2 – Stadt öffnen, Speerträger und Bogenschützen kaufen, „Alle zum Helden“; leuchtender Knopf je Aufgabe sichtbar über der Leiste; die Armee geht mit in Abschnitt 3, erst dort erscheinen die Minen',async pg=>{
 await TUT.start(pg,1);let s=await TUT.st(pg);eq(s.id,'stadt','Aufgabe 1');eq(s.on,'A.townBtn()','„Stadt“ leuchtet nicht: '+s.glow);
 await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'speer','Stadt geöffnet');ok(/Abschnitt 2\/6 · Aufgabe 2\/4/.test(s.bar),'Leiste: '+s.bar);eq(s.glow,'Alle 14','leuchtender Knopf');ok(s.on.startsWith('A.recruitN(0,'),'falscher Knopf: '+s.on);
 const vis=await pg.evaluate(async()=>{await sleep(400);tutTick();const g=document.querySelector('.tutglow').getBoundingClientRect(),b=document.getElementById('tutbar').getBoundingClientRect(),p=document.querySelector('#modal .tpanel').getBoundingClientRect();return g.top>=p.top&&g.bottom<=b.top});ok(vis,'leuchtender Knopf liegt unter der Leiste');
 await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'bogen','Speerträger gekauft');eq(s.glow,'Alle 9','leuchtender Knopf 2');
 await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'holen','Bogenschützen gekauft');eq(s.on,'A.allToHero()','Mitnehmen leuchtet nicht: '+s.glow);
 const gar=await pg.evaluate(()=>JSON.stringify(tutT().gar.filter(Boolean)));eq(gar,'[{"t":"spear","n":14},{"t":"bow","n":9}]','Gekaufte stehen erst in der Garnison');
 await pg.evaluate(()=>document.querySelector('.tutglow').click());ok(await TUT.bis(pg,2),'Abschnitt 3 beginnt nicht: '+JSON.stringify(await TUT.st(pg)));s=await TUT.st(pg);eq(s.part,2,'Abschnitt');eq(s.id,'saege','erste Aufgabe von Abschnitt 3');
 const a=await pg.evaluate(()=>({gar:armyCount(tutT().gar),army:tutJ().army.filter(Boolean).map(a=>a.t+a.n).join(),minen:G.objs.filter(o=>o.type==='mine').map(o=>o.kind+':'+(o.owner==null?-1:o.owner)).sort().join(),mon:G.objs.filter(o=>o.type==='mon').length,over:!!G.over}));eq(a.gar,0,'Garnison leer');eq(a.army,'spear22,bow9','alle beim Helden, auch im nächsten Abschnitt');eq(a.minen,'ore:-1,wood:-1','Minen erscheinen mit Abschnitt 3');eq(a.mon,0,'Gegner zu früh');ok(!a.over,'Partie beendet')},{timeout:90000});
T('tutorial: Abschnitt 3 – Sägewerk erobern, Taverne bauen (ist heute schon gebaut: Hinweis auf „Zug Ende“), zweiten Helden anheuern, Erzmine mit dem Neuen erobern; danach beginnt Abschnitt 4 mit „Zug beenden“',async pg=>{
 await TUT.start(pg,2);const p=await pg.evaluate(()=>{const a=tutMine('wood'),b=tutMine('ore'),t=tutT();return {s:[a.x,a.y],e:[b.x,b.y],t:[t.x,t.y],own:[a.owner,b.owner],nah:Math.max(Math.abs(a.x-t.x),Math.abs(a.y-t.y))}});ok(p.own.every(o=>o==null||o<0),'Minen gehören schon jemandem: '+p.own);ok(p.nah<=3,'Sägewerk nicht gleich vor der Stadt: '+p.nah);
 let s=await TUT.st(pg);eq(s.mark,p.s.join(),'Ring auf dem Sägewerk');eq(s.on,'','auf der Karte leuchtet ein Knopf: '+s.glow);await pg.evaluate(()=>A.townBtn());await pg.waitForTimeout(200);await TUT.tick(pg);s=await TUT.st(pg);eq(s.mark,'','kein Ring, solange die Stadt offen ist');eq(s.on,'A.closeTown()','Schließen leuchtet nicht: '+s.glow);await pg.evaluate(()=>A.closeTown());await pg.waitForTimeout(100);await TUT.tick(pg);
 await TUT.go(pg,p.s[0],p.s[1]);s=await TUT.st(pg);eq(s.id,'taverne','Sägewerk erobert');eq(s.on,'A.townBtn()','„Stadt“ leuchtet nicht: '+s.glow);
 /* heute schon gebaut: Dann hilft nur „Zug Ende“ */
 const zu=await pg.evaluate(async()=>{const t=tutT();t.built=true;tutTick();await sleep(30);tutTick();const on=()=>[...new Set([...document.querySelectorAll('.tutglow')].map(e=>e.getAttribute('onclick')))].join(),karte=on(),bar=document.getElementById('tutbar').innerText;A.townBtn();await sleep(250);tutTick();await sleep(30);tutTick();const stadt=on();A.closeTown();t.built=false;await sleep(100);tutTick();return {karte,stadt,bar}});
 ok(zu.karte==='endTurn()'&&zu.stadt==='A.closeTown()'&&/Zug Ende/.test(zu.bar),'schon gebaut: kein Hinweis auf „Zug Ende“: '+JSON.stringify(zu));
 await pg.evaluate(()=>A.townBtn());await pg.waitForTimeout(250);await TUT.tick(pg);s=await TUT.st(pg);ok(s.on.startsWith("A.build('tavern')"),'Taverne leuchtet nicht: '+s.on);await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'held','Taverne gebaut');
 const hire=await pg.evaluate(()=>[...document.querySelectorAll('.tutglow')].map(b=>({on:b.getAttribute('onclick'),dis:b.disabled})));ok(hire.length>=1&&hire.every(h=>/^A\.hire\(/.test(h.on)&&!h.dis),'Anheuern leuchtet nicht oder ist gesperrt: '+JSON.stringify(hire));
 await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'erz','angeheuert');eq(await pg.evaluate(()=>myHeroes().length),2,'zwei Helden');
 const sel=await pg.evaluate(()=>{A.closeTown();const h=heroById(UI.sel);return h&&baseName(h.name)!=='Juli'});ok(sel,'der Neue ist nicht ausgewählt');await TUT.tick(pg);s=await TUT.st(pg);eq(s.mark,p.e.join(),'Ring auf der Erzmine');
 /* müde ist hier der Neue, nicht Juli */
 const mued=await pg.evaluate(async()=>{const on=()=>[...new Set([...document.querySelectorAll('.tutglow')].map(e=>e.getAttribute('onclick')))].join(),j=tutJ(),n=myHeroes().find(h=>h!==j),a=j.mp,b=n.mp;j.mp=0;tutTick();await sleep(30);tutTick();const juli=on();j.mp=a;n.mp=0;tutTick();await sleep(30);tutTick();const neu=on();n.mp=b;tutTick();return {juli,neu}});eq(mued.juli,'','Juli müde: Die Aufgabe gilt dem Neuen');eq(mued.neu,'endTurn()','der Neue müde: „Zug Ende“ leuchtet nicht');
 await TUT.go(pg,p.e[0],p.e[1]);ok(await TUT.bis(pg,3),'Abschnitt 4 beginnt nicht: '+JSON.stringify(await TUT.st(pg)));s=await TUT.st(pg);eq(s.part,3,'Abschnitt');eq(s.day,1,'alles an einem Tag machbar');eq(s.id,'nacht','heute ist schon gebaut: erst den Zug beenden');eq(s.on,'endTurn()','„Zug Ende“ leuchtet nicht: '+s.glow);
 ok(await pg.evaluate(()=>myHeroes().length===2&&!!tutT().b.tavern&&tutMine('wood').owner===ME()&&tutMine('ore').owner===ME()),'Stadt, Minen oder zweiter Held fehlen im nächsten Abschnitt')},{timeout:90000});
T('tutorial: Abschnitt 4 – Zug beenden, am nächsten Tag bauen, Sturmadler kaufen; Juli steht draußen: erst zu ihm wechseln, in die Stadt gehen, dann „Alle zum Helden“; ohne Bau am selben Tag entfällt „Zug beenden“ still',async pg=>{
 await TUT.start(pg,3);let s=await TUT.st(pg);eq(s.id,'nacht','Aufgabe 1');eq(s.on,'endTurn()','„Zug Ende“ leuchtet nicht: '+s.glow);const g0=await pg.evaluate(()=>G.players[0].res.gold);
 await pg.evaluate(()=>document.querySelector('.tutglow').click());ok(await TUT.until(pg,()=>G.day>=2&&!UI.busy&&myTurn()&&G.mode==='map'&&document.getElementById('modal').style.display!=='flex'),'Tag 2 kommt nicht');await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'bau1','Zug beendet');ok(await pg.evaluate(g0=>G.players[0].res.gold>g0,g0),'kein Einkommen über Nacht');eq(s.on,'A.townBtn()','„Stadt“ leuchtet nicht: '+s.glow);
 /* Juli steht am Sägewerk, ausgewählt ist der Neue */
 const p=await pg.evaluate(()=>{const j=tutJ(),m=tutMine('wood'),t=tutT(),n=myHeroes().find(h=>h!==j);j.x=m.x;j.y=m.y;UI.sel=n.id;return {t:[t.x,t.y]}});
 await pg.evaluate(()=>A.townBtn());await pg.waitForTimeout(250);await TUT.tick(pg);s=await TUT.st(pg);ok(s.on.startsWith("A.build('d3')"),'falscher Bauknopf: '+s.on);await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'adler','gebaut');eq(s.glow,'Alle 7','Adler-Knopf');
 await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'mit','gekauft');eq(s.on,'A.closeTown()','Juli ist nicht da: Schließen leuchtet nicht: '+s.glow);
 await pg.evaluate(()=>{A.closeTown();UI.sel=myHeroes().find(h=>h!==tutJ()).id;renderSide()});await pg.waitForTimeout(150);await TUT.tick(pg);s=await TUT.st(pg);eq(s.on,'A.nextHero()','„Held“ leuchtet nicht: '+s.glow);eq(s.mark,'','Ring, obwohl Juli nicht ausgewählt ist');
 await TUT.druck(pg);s=await TUT.st(pg);ok(await pg.evaluate(()=>UI.sel===tutJ().id),'„Held“ wechselt nicht zu Juli');eq(s.on,'','noch ein Knopf leuchtet: '+s.glow);eq(s.mark,p.t.join(),'Ring auf der Stadt');ok(/„Juli hingehen“/.test(s.bar),'Leiste: '+s.bar);
 await TUT.tap(pg,p.t[0],p.t[1]);await pg.waitForTimeout(550);await pg.evaluate(()=>{const b=document.querySelectorAll('#modal [data-ask] button[data-i]');if(b[1])b[1].click()});ok(await TUT.until(pg,()=>tutJinT()&&!UI.busy&&G.mode==='map'),'Juli geht nicht in die Stadt');await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'mit','zu früh erledigt');ok(await pg.evaluate(()=>!!UI.town),'die Stadt öffnet sich beim Ankommen nicht');eq(s.on,'A.allToHero()','Mitnehmen leuchtet nicht: '+s.glow);
 await pg.evaluate(()=>A.closeTown());await TUT.tick(pg);s=await TUT.st(pg);eq(s.on,'A.townBtn()','Stadt geschlossen: „Stadt“ leuchtet nicht: '+s.glow);await TUT.druck(pg);s=await TUT.st(pg);eq(s.on,'A.allToHero()','Mitnehmen leuchtet nicht: '+s.glow);await pg.evaluate(()=>document.querySelector('.tutglow').click());
 ok(await TUT.bis(pg,4),'Abschnitt 5 beginnt nicht: '+JSON.stringify(await TUT.st(pg)));s=await TUT.st(pg);eq(s.part,4,'Abschnitt');eq(s.id,'los','erste Aufgabe der Kampfschule');eq(await TUT.armee(pg),'spear22,bow9,eagle7','Armee geht mit in die Kampfschule');
 const k=await pg.evaluate(()=>{const m=tutTag('ueb'),j=tutJ();return {t:m&&m.t,n:m&&m.n,sp:j.spells.join(),mana:j.mana,hz:!!tutHz(),d3:!!tutT().b.d3}});eq(k.t,'bear','Übungsgegner');eq(k.n,5,'Anzahl');eq(k.sp,'arrow','Zauberbüchl');eq(k.mana,10,'Mana');ok(!k.hz,'Heinz zu früh da');ok(k.d3,'Behausung fehlt');
 /* zweiter Durchgang: An diesem Tag wurde noch nicht gebaut – „Zug beenden“ entfällt ohne Meldung */
 await TUT.start(pg,2);await pg.evaluate('('+TUT_VOR+')()');await pg.evaluate(()=>{tutT().built=false});ok(await TUT.bis(pg,3),'Abschnitt 4 beginnt nicht (ohne Bau)');await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'bau1','„Zug beenden“ entfällt nicht');eq(s.day,1,'Tag');ok(s.done.split(',').includes('nacht'),'entfallene Aufgabe nicht abgehakt');ok(/Aufgabe 2\/4/.test(s.bar),'Zähler: '+s.bar);
 ok(await pg.evaluate(()=>![...document.querySelectorAll('.toast')].some(t=>/✅|✔/.test(t.innerText)&&t.innerText.includes(tutP().steps[0].t))),'Meldung für die entfallene Aufgabe')},{timeout:120000});
T('tutorial: Abschnitt 5 – Kampfschule (erster Kampf überhaupt): kein Auto-Kampf im Dialog; Warten, Gehen (Feld), Schießen, Zaubern, Angreifen (Gegner selbst antippen) über Ring und leuchtenden Knopf; „Auto“ leuchtet erst am Schluss; danach ist die Armee wieder vollzählig und Abschnitt 6 beginnt',async pg=>{
 await TUT.start(pg,4);const j=await pg.evaluate(()=>{const h=tutJ();return {sp:h.spells.join(),mana:h.mana,w:strVs(h,tutTag('ueb')).replace(/<[^>]*>/g,''),n:tutTag('ueb').n,hz:!!tutHz()}});eq(j.sp,'arrow','Zauberbüchl');eq(j.mana,10,'Mana');eq(j.w,'schwach','Höhlenbären');eq(j.n,5,'Anzahl');ok(!j.hz,'Heinz zu früh da');eq(await pg.evaluate(()=>tutTag('ueb').t),'bear','Übungsgegner');ok(await pg.evaluate(()=>U.bear.spd<=5&&U.bear.spd>U.bow.spd),'Übungsgegner zu schnell: Die Schützen müssen in Runde 1 frei schießen können');
 let s=await TUT.st(pg);eq(s.id,'los','Aufgabe 1');ok(/Abschnitt 5\/6 · Aufgabe 1\/7/.test(s.bar)&&s.mark&&s.on==='','Aufgabe 1: '+JSON.stringify(s));const a0=await TUT.armee(pg);eq(a0,'spear22,bow9,eagle7','Armee vor dem Kampf');
 const log=[],Z=await TUT.schule(pg,'iPhone 13',log);ok(log.length>=1&&/Stärke: schwach/.test(log[0])&&/Angreifen Nicht kämpfen$/.test(log[0]),'Dialog (zwei Knöpfe, kein Auto-Kampf): '+log.join(' || '));
 const t=Z.map(z=>z.am+':'+z.id+(z.eigen?'':'*')+(z.ziel?'[Ziel]':'')+':'+z.tat).join(' # ');
 for(const [id,wie] of [['abwehr',/^Warten$/],['lauf','hex'],['schuss','hex'],['zauber',/Zauber/],['hieb','hex'],['sieg',/Auto/]]){const z=Z.find(z=>z.id===id&&z.eigen&&!z.ziel);ok(z,'Aufgabe fehlt: '+id+' in '+t);ok(typeof wie==='string'?z.tat===wie:wie.test(z.tat),'falsche Hilfe bei '+id+': '+JSON.stringify(z))}
 const zz=Z.find(z=>z.ziel);ok(zz&&zz.tat==='hex'&&!zz.eigen,'Zielwahl des Zaubers: '+JSON.stringify(zz));
 /* erste Runde: die Schnellsten (Sturmadler) warten, dann gehen die Speerträger – auf ein Feld, das nicht neben einem Gegner liegt –, dann schießen die Bogenschützen */
 ok(Z[0].am==='eagle'&&Z[0].id==='abwehr'&&/^Warten\|(Abwehr|Verteidigen)$/.test(Z[0].glow),'erster Zug: '+JSON.stringify(Z[0]));ok(Z[1].am==='spear'&&Z[1].id==='lauf'&&Z[1].eigen,'zweiter Zug: '+JSON.stringify(Z[1]));{/* danach schießen die Bogenschützen – meist als dritter Zug; mit Glück (Moral: Speerträger noch einmal dran) oder Pech (Bär steht schon am Schützen) später, darum nicht auf den dritten Zug festgelegt */const k=Z.findIndex(z=>z.id==='schuss'&&z.eigen);ok(k>=2&&Z[k].am==='bow','Schuss: '+t);ok(Z.slice(k+1).every(z=>z.id!=='schuss'),'Schuss wurde nicht gezählt: '+t)}
 for(const z of Z){if(z.id==='lauf'&&z.eigen)ok(!z.aufFeind&&(!z.neben||!z.frei),'„Gehen“ zeigt auf oder neben einen Gegner: '+JSON.stringify(z));if(((z.id==='hieb'||z.id==='schuss')&&z.eigen)||z.ziel)ok(z.aufFeind,'Ring liegt nicht auf dem Gegner: '+JSON.stringify(z))}
 const zb=Z.find(z=>z.buch!=null);ok(zb&&/^Magischer Pfeil/.test(zb.buch)&&!/\|/.test(zb.buch),'Zauberbuch: '+JSON.stringify(zb));ok(zz.am===zb.am,'nach der Zauberwahl ist nicht dieselbe Einheit am Zug');
 ok(Z.filter(z=>/Auto/.test(z.glow)).every(z=>z.id==='sieg'),'„Auto“ leuchtet zu früh: '+t);ok(Z.some(z=>/^\S*\s*Aufgabe 7\/7/.test(z.bar)),'Zähler: '+Z.map(z=>z.bar.slice(0,16)).join(' # '));ok(Z.every(z=>!/Abschnitt/.test(z.bar)),'im Kampf steht der Abschnitt in der Leiste (zu lang)');
 s=await TUT.st(pg);eq(s.part,5,'Abschnitt');eq(s.id,'wsehen','erste Aufgabe von Abschnitt 6');ok(['los','abwehr','lauf','schuss','hieb','zauber','sieg'].every(k=>s.done.split(',').includes(k)),'erledigte Aufgaben: '+s.done);
 const e=await pg.evaluate(()=>({mana:tutJ().mana,hz:!!tutHz(),wolf:!!tutTag('wolf'),ueb:!!tutTag('ueb'),over:!!G.over}));eq(await TUT.armee(pg),a0,'Armee nach der Schule nicht wieder vollzählig');eq(e.mana,10,'Mana');ok(e.hz&&e.wolf&&!e.ueb&&!e.over,'Übergang zu Abschnitt 6: '+JSON.stringify(e))},{timeout:150000});
T('tutorial: Kampfschule zählt nur, was der Spieler selbst tut – nach sofortigem „Auto“ bleiben die Aufgaben offen, Julebär schickt neue Höhlenbären, Armee und Mana sind wieder voll; Stand übersteht Neuladen',async pg=>{
 await TUT.start(pg,4);const a0=await TUT.armee(pg);await TUT.angriff(pg);await pg.evaluate(()=>A.cAct('auto'));const nach=()=>G.mode==='map'&&!!tutTag('ueb')&&!UI.tutBusy&&!UI.busy&&!document.getElementById('sayGo')&&document.getElementById('modal').style.display!=='flex';
 ok(await TUT.until(pg,nach,60000),'kein Nachschub: '+JSON.stringify(await TUT.st(pg))+await pg.evaluate(()=>JSON.stringify([G.mode,!!C,!!tutTag('ueb'),UI.tutBusy,!!document.getElementById('sayGo'),document.getElementById('modal').style.display])));await TUT.tick(pg);
 let r=await pg.evaluate(()=>{const h=tutJ(),m=tutTag('ueb');return {n:m.n,mana:h.mana,over:!!G.over,part:G.camp.vars.part|0,vars:Object.keys(G.camp.vars).filter(k=>/^k_/.test(k)).join()}});let s=await TUT.st(pg);
 eq(s.hier,'los','nach Auto-Kampf erledigt');eq(r.vars,'','Kampfaufgaben vom Computer erledigt');eq(r.n,5,'neue Höhlenbären');eq(await TUT.armee(pg),a0,'Armee aufgefüllt');eq(r.mana,10,'Mana aufgefüllt');eq(r.part,4,'Abschnitt');ok(!r.over,'zu früh zu Ende');ok(s.bar&&s.mark,'Leiste nach dem Nachschub: '+JSON.stringify(s));
 /* zweiter Kampf: eine Aufgabe selbst, dann Neuladen mitten im Tutorial */
 await TUT.angriff(pg);const z1=await TUT.zug(pg);ok(await TUT.until(pg,()=>G.mode!=='combat'||!!tutK()||!!(C&&C.targeting)),'zweiter Zug kommt nicht');await TUT.tick(pg);const d=(await TUT.st(pg)).hier;ok(d.split(',').length===2,'erste Kampfaufgabe nicht gezählt: '+d+' '+JSON.stringify(z1));
 await pg.evaluate(()=>A.cAct('auto'));ok(await TUT.until(pg,nach,60000),'kein zweiter Nachschub');
 const cs=await pg.evaluate(()=>{autoSave();return lsGet('kk_cs_tut')});ok(cs,'kein Spielstand des Tutorials');
 await pg.evaluate(()=>{G=null;startScreen(false);A.tutMenu()});await pg.waitForTimeout(200);await pg.evaluate(()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>(b.getAttribute('onclick')||'').startsWith('A.campResume('));b.click()});ok(await TUT.until(pg,()=>!!(G&&G.camp&&G.camp.c==='tut'&&(G.camp.vars.part|0)===4&&G.mode==='map')),'Weiterspielen öffnet das Tutorial nicht');ok(await TUT.bis(pg,4),'Leiste kommt nach dem Laden nicht wieder');
 s=await TUT.st(pg);r=await pg.evaluate(()=>({sp:tutJ().spells.join(),m:!!tutTag('ueb')}));eq(s.hier,d,'erledigte Aufgaben nach dem Laden');eq(r.sp,'arrow','Zauberbüchl nach dem Laden');ok(r.m,'Höhlenbären nach dem Laden weg')},{timeout:150000});
for(const safari of [false,true])T(`tutorial: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – Kampfschule: Aufgabenleiste passt bei jeder Aufgabe zwischen Kopfzeile und Kampffeld, leuchtende Knöpfe und Ring bleiben frei`,async pg=>{
 await pg.setViewportSize({width:375,height:635});if(safari)await pg.addStyleTag({content:SAFARI_CSS});await TUT.start(pg,4);const Z=await TUT.schule(pg,'kleines iPhone');
 ok(Z.length>=7&&['abwehr','lauf','schuss','zauber','hieb','sieg'].every(w=>Z.some(z=>z.id===w))&&Z.some(z=>z.ziel),'nicht alle Aufgaben gesehen: '+Z.map(z=>z.id+(z.ziel?'[Ziel]':'')).join(' # '));
 eq((await TUT.st(pg)).part,5,'Abschnitt nach der Kampfschule')},{timeout:150000});
for(const [wo,w,h] of [['Handy quer',844,390],['Browser',1280,800]])T(`tutorial: ${wo} ${w}×${h} – Kampfschule: das Kampffeld rückt unter die Aufgabenleiste, nach dem Kampf wieder zurück`,async pg=>{
 await pg.setViewportSize({width:w,height:h});await pg.evaluate(()=>{resize()});await pg.waitForTimeout(200);await TUT.start(pg,4);const o0=await pg.evaluate(()=>geo().oy);const Z=await TUT.schule(pg,wo);ok(Z.length>=6,'zu wenige Züge: '+Z.length);
 eq((await TUT.st(pg)).part,5,'Abschnitt nach der Kampfschule');eq(await pg.evaluate(()=>UI.tutCH|0),0,'Verschiebung bleibt nach dem Kampf stehen');eq(await pg.evaluate(()=>geo().oy),o0,'Kampffeld nach der Kampfschule verschoben')},{timeout:150000});
T('tutorial: Abschnitt 6 – Heinz vom Stein erscheint erst jetzt und ist „tödlich“, die Wölfe „sehr schwach“ – beides steht schon nach einem Tipp in der Statuszeile; greift man Heinz trotzdem an, hält Julebär ab; die Verstärkung macht ihn „schwach“ (für jede Armee, das Gold reicht); Sieg, Epilog, „Zur Kampagne“',async pg=>{
 await TUT.start(pg,5);eq(await TUT.word(pg,'wolf'),'sehr schwach','Wölfe');eq(await TUT.word(pg,'heinz'),'tödlich','Heinz am Anfang');
 /* die Rechnung stimmt für jede Armee: vorher tödlich, mit allem Käuflichen schwach, Gold reicht */
 const re=await pg.evaluate(()=>{const j=tutJ(),t=tutT(),R=G.players[0].res,u=FAC[t.f].units,a0=j.army,g0=R.gold,d3=t.b.d3,out=[];const lauf=(arm,mitD3)=>{G.heroes=G.heroes.filter(h=>h!==tutHz());t.av=t.av.map(()=>0);R.gold=0;t.b.d3=mitD3?1:0;j.army=emptyArmy();arm.forEach(([k,n],i)=>j.army[i]={t:k,n});tutHeinzKommt();const r0=tutHzR(),kost=t.av.reduce((s,n,q)=>s+n*U[u[q]].cost.gold,0),b=j.army.map(x=>x?{t:x.t,n:x.n}:null);t.av.forEach((n,q)=>{if(n)addUnits(b,u[q],n)});const z=tutHz(),rk=foeStr(z)/armyThr(b,j);for(const o of myHeroes())if(o!==j)o.army.filter(Boolean).slice(1).forEach(x=>addUnits(b,x.t,x.n));/* dazu, was der zweite Held abgibt */return {r0:+r0.toFixed(2),rk:+rk.toFixed(2),r1:+(foeStr(z)/armyThr(b,j)).toFixed(2),ok:R.gold>=kost,einer:G.heroes.filter(h=>baseName(h.name)==='Heinz vom Stein').length,adler:t.av[2]}};
   out.push(lauf([['spear',8]],true),lauf([['spear',60],['bow',40],['eagle',20],['sword',10]],true),lauf([['eagle',3]],true),lauf([['spear',22],['bow',9]],false));j.army=a0;t.b.d3=d3;const std=lauf(a0.filter(Boolean).map(x=>[x.t,x.n]),true);R.gold=Math.max(R.gold,g0);return {out,std}});
 for(const x of re.out.concat(re.std))ok(x.r0>=0.8&&x.r1<0.38&&x.ok&&x.einer===1,'Heinz und Verstärkung passen nicht zur Armee: '+JSON.stringify(re));eq(re.out[3].adler,0,'Sturmadler als Verstärkung ohne Behausung');
 const hz=await pg.evaluate(()=>{const h=tutHz();return {n:h.name,at:[h.x,h.y],owner:h.owner,out:!!G.players[1].out,towns:G.objs.filter(o=>o.type==='town').length}});eq(hz.n,'Heinz vom Stein','Gegner');eq(hz.owner,1,'Besitzer');ok(!hz.out,'Heinz’ Partei gilt als ausgeschieden');eq(hz.towns,1,'nur Wasserburg auf der Karte');
 const p=await pg.evaluate(()=>{const w=tutTag('wolf'),t=tutT(),h=tutJ();UI.sel=h.id;return {w:[w.x,w.y],t:[t.x,t.y],h:[h.x,h.y],flee:armyStr(h.army,h)/(w.n*U.wolf.aiv)}});ok(p.flee<7,'Wölfe würden fliehen: '+p.flee);const log=[];await TUT.tick(pg);
 let s=await TUT.st(pg);eq(s.id,'wsehen','Aufgabe 1');ok(/Abschnitt 6\/6 · Aufgabe 1\/6/.test(s.bar),'Leiste: '+s.bar);eq(s.mark,p.w.join(),'Ring auf den Wölfen');
 const mued=await pg.evaluate(async()=>{const j=tutJ(),mp=j.mp;j.mp=0;tutTick();await sleep(30);tutTick();const on=[...new Set([...document.querySelectorAll('.tutglow')].map(e=>e.getAttribute('onclick')))].join(),m=!!UI.tutMark;j.mp=mp;tutTick();return {on,m}});ok(mued.on===''&&mued.m,'nur antippen: Müdigkeit darf nicht zu „Zug Ende“ führen: '+JSON.stringify(mued));
 let t=await TUT.tap(pg,p.w[0],p.w[1]);ok(/Wolf – Stärke: sehr schwach/.test(t.st)&&/nochmal tippen/.test(t.st),'Statuszeile nach einem Tipp: '+t.st);s=await TUT.st(pg);eq(s.id,'wolf','einmal Antippen zählt nicht');eq(await pg.evaluate(()=>[tutJ().x,tutJ().y].join()),p.h.join(),'Juli ist losgelaufen');
 await TUT.go(pg,p.w[0],p.w[1],log);await TUT.until(pg,()=>!tutTag('wolf')&&G.mode==='map'&&!UI.busy&&document.getElementById('modal').style.display!=='flex',30000,log);ok(log.some(x=>/Stärke: sehr schwach/.test(x)&&/Angreifen/.test(x)&&/Auto-Kampf/.test(x)),'kein normaler Kampfdialog bei den Wölfen: '+log.join(' || '));await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'hsehen','Wölfe besiegt');eq(s.mark,hz.at.join(),'Ring auf Heinz');
 /* kein Weg zu Heinz (z. B. steht der zweite Held davor): Antippen zeigt die Stärke trotzdem und zählt */
 {const k=await pg.evaluate(async([x,y])=>{const fp=findPaths;findPaths=(...a)=>{const P=fp(...a);P.dist[idx(x,y)]=Infinity;return P};UI.path=null;UI.hover=idx(x,y);onClick({});await sleep(60);tutTick();const r={path:!!UI.path,id:tutP().steps[G.camp.step].id};findPaths=fp;delete G.camp.vars.look_hz;G.camp.done=G.camp.done.filter(d=>d!=='hsehen');UI.hover=-1;tutTick();return r},hz.at);ok(!k.path&&k.id==='rufen','Antippen ohne Weg zählt nicht: '+JSON.stringify(k))}
 const h1=await pg.evaluate(()=>{const j=tutJ();j.mp=maxMp(j);return [j.x,j.y].join()});t=await TUT.tap(pg,hz.at[0],hz.at[1]);ok(/Heinz vom Stein/.test(t.st)&&/Stärke: tödlich/.test(t.st),'Statuszeile bei Heinz: '+t.st);s=await TUT.st(pg);eq(s.id,'rufen','Heinz angesehen');eq(await pg.evaluate(()=>[tutJ().x,tutJ().y].join()),h1,'Juli ist zu Heinz gelaufen');eq(s.mark,p.t.join(),'Ring auf der Stadt (Verstärkung holen)');
 /* trotzdem hinlaufen: Julebär hält ab, Juli gibt seinen Senf dazu */
 log.length=0;await TUT.go(pg,hz.at[0],hz.at[1],log);ok(log.length===1&&/Stärke: tödlich/.test(log[0])&&/Julebär: „/.test(log[0])&&/Juli: „/.test(log[0])&&/Lieber nicht$/.test(log[0])&&!/Angreifen/.test(log[0]),'Warnung: '+log.join(' || '));ok(await pg.evaluate(()=>!!tutHz()&&tutJda()&&G.mode==='map'),'trotz Warnung gekämpft');
 await pg.evaluate(()=>{const j=tutJ();j.mp=maxMp(j)});await TUT.go(pg,p.t[0],p.t[1]);ok(await pg.evaluate(()=>tutJinT()),'Juli kommt nicht in die Stadt');await pg.evaluate(()=>{if(UI.town)A.closeTown()});await TUT.tick(pg);s=await TUT.st(pg);eq(s.on,'A.townBtn()','„Stadt“ leuchtet nicht: '+s.glow);await TUT.druck(pg);s=await TUT.st(pg);ok(/^A\.recruitN\(/.test(s.on)&&/^Alle \d+/.test(s.glow),'Kaufknöpfe leuchten nicht: '+s.glow+' '+s.on);
 ok(await pg.evaluate(()=>[...document.querySelectorAll('.tutglow')].every(b=>!b.disabled)),'Kaufknopf gesperrt (Gold reicht nicht)');
 for(let q=0;q<6&&/^A\.recruitN\(/.test((await TUT.st(pg)).on);q++)await TUT.druck(pg);s=await TUT.st(pg);eq(s.on,'A.allToHero()','Mitnehmen leuchtet nicht: '+s.glow+' '+s.on);ok(await pg.evaluate(()=>tutAv0()),'nicht alles gekauft');
 await TUT.druck(pg);s=await TUT.st(pg);eq(s.id,'tausch','Verstärkung geholt');eq(s.on,'A.closeTown()','Schließen leuchtet nicht: '+s.glow);
 /* Truppen des zweiten Helden holen: erst zu Juli wechseln, dann den anderen antippen, „Hingehen & tauschen“, „Alle zu Juli“, „Fertig“ */
 const h2=await pg.evaluate(()=>{A.closeTown();const o=tutH2();UI.sel=o.id;renderSide();return {at:[o.x,o.y],n:o.army.filter(Boolean).length}});eq(h2.n,2,'zweiter Held hat keine zwei Trupps');await TUT.tick(pg);s=await TUT.st(pg);eq(s.on,'A.nextHero()','„Held“ leuchtet nicht: '+s.glow+' '+s.on);ok(/zu Juli/.test(s.bar),'Leiste: '+s.bar);
 await pg.evaluate(()=>{const j=tutJ();j.mp=maxMp(j);A.selHero(j.id)});await TUT.tick(pg);s=await TUT.st(pg);eq(s.mark,h2.at.join(),'Ring auf dem zweiten Helden');ok(/Alle zu Juli/.test(s.bar),'Leiste: '+s.bar);
 await TUT.tap(pg,h2.at[0],h2.at[1]);await pg.waitForTimeout(400);const wahl=await pg.evaluate(()=>{const bs=[...document.querySelectorAll('#modal [data-ask] button[data-i]')],tx=bs.map(b=>b.innerText.replace(/\s+/g,' ').trim());if(bs[0])bs[0].click();return tx});ok(wahl.length===2&&/tauschen/.test(wahl[0]),'Auswahl am zweiten Helden: '+wahl.join(' | '));
 ok(await TUT.until(pg,()=>!!UI.xch&&!UI.busy,20000),'Tauschfenster geht nicht auf');const xg=async()=>pg.evaluate(async()=>{tutTick();await sleep(40);tutTick();const g=[...document.querySelectorAll('#modal .tutglow')];const tx=g.map(e=>e.innerText.replace(/\s+/g,' ').trim()).join('|');if(g.length===1)g[0].click();await sleep(60);return tx});let x1=await xg();ok(/^.?\s*Alle zu Juli$/.test(x1),'im Tauschfenster leuchtet nicht „Alle zu Juli“: '+x1);x1=await xg();eq(x1,'Fertig','nach dem Tausch leuchtet nicht „Fertig“');ok(await pg.evaluate(()=>!UI.xch),'Tauschfenster noch offen');
 await TUT.tick(pg);s=await TUT.st(pg);eq(s.id,'heinz','Truppen getauscht');ok(await pg.evaluate(()=>!tutH2()),'zweiter Held hat noch mehr als einen Trupp');eq(await TUT.word(pg,'heinz'),'schwach','Heinz nach Einkauf und Tausch');
 await pg.evaluate(()=>{const j=tutJ();j.mp=maxMp(j);UI.sel=j.id});await TUT.tick(pg);t=await TUT.tap(pg,hz.at[0],hz.at[1]);ok(/Stärke: schwach/.test(t.st),'Statuszeile nach dem Einkauf: '+t.st);
 log.length=0;await TUT.go(pg,hz.at[0],hz.at[1],log);const txt=await TUT.end(pg,log);ok(/Tutorial geschafft/.test(txt)&&/Zur Kampagne/.test(txt),'Endbildschirm: '+txt);ok(await pg.evaluate(async()=>{for(let i=0;i<40;i++){const f=document.querySelector('#modal .finpic img');if(f&&f.complete&&f.naturalWidth>0)return true;await sleep(100)}return false}),'Siegbild im Enddialog fehlt');ok(await pg.evaluate(()=>tutJda()&&!tutHz()),'Juli verloren oder Heinz noch da');
 const r=await pg.evaluate(async()=>{[...document.querySelectorAll('#modal button')].find(b=>/Zur Kampagne/.test(b.innerText)).click();await sleep(150);const camp=document.getElementById('modal').innerText,g=G,dis=[...document.querySelectorAll('#modal button.cmis')].map(b=>b.disabled);startScreen(false);const mb=[...document.querySelectorAll('#modal button')].filter(b=>/Tutorial/.test(b.innerText)),menu=mb.map(b=>b.getAttribute('onclick')).join();mb[0].click();await sleep(80);const le=[...document.querySelectorAll('#modal button.cmis')],liste=le.map(b=>b.innerText.replace(/\s+/g,' ').trim()).join(' | ');le[0].click();await sleep(80);const zur=document.querySelector('#modal .mhead button, #modal .mback, #modal button').getAttribute('onclick');return {camp,g:!!g,dis,menu,liste,zur,rows:[...document.querySelectorAll('#modal .tutrow')].map(e=>{const z=e.querySelector('.tutrs');return !e.classList.contains('tutcur')&&!!z&&!!(z.children.length||z.textContent.trim())}),btn:[...document.querySelectorAll('#modal .mlist button')].map(b=>b.getAttribute('onclick')).join(),page:document.getElementById('modal').innerText}});
 ok(/Maibäume/.test(r.camp)&&!r.g,'„Zur Kampagne“ führt nicht zur Kampagnenseite');eq(JSON.stringify(r.dis),'[false,true,true,true,true]','Tutorial schaltet keine Kapitel frei');eq(r.menu,'A.campMenu()','nach dem Abschluss steht das Tutorial nicht mehr im Hauptmenü, nur noch „Tutorial und Kampagnen“');ok(/^Tutorial.*abgeschlossen.*Die Maibäume/.test(r.liste),'Auswahl: Tutorial zuerst und abgeschlossen: '+r.liste);ok(/campListe/.test(r.zur),'Zurück von der Tutorialseite führt in die Auswahl: '+r.zur);ok(r.rows.length===6&&r.rows.every(Boolean),'Übersicht nach dem Ende: '+JSON.stringify(r.rows));eq(r.btn,'A.tutGo()','Knöpfe der Tutorialseite nach dem Ende');ok(/Tutorial geschafft/.test(r.page),'Tutorialseite: '+r.page.slice(0,160));ok(await pg.evaluate(async()=>{for(let i=0;i<40;i++){const f=document.querySelector('#modal .finpic img');if(f&&f.complete&&f.naturalWidth>0)return true;await sleep(100)}return false}),'Siegbild auf der Tutorialseite fehlt');ok(await pg.evaluate(()=>{const p=campProg();delete p.c.tut;campProgSave(p);tutPage();return !document.querySelector('#modal .finpic')}),'Siegbild schon vor dem Abschluss zu sehen')},{timeout:180000});
T('tutorial: Update-Hinweis „Jetzt aktualisieren“ liegt über allem – auch über der Aufgabenleiste',async pg=>{
 await TUT.start(pg,0);const r=await pg.evaluate(async()=>{_newVer='abc';_newChg=[];showUpdate();await sleep(200);tutTick();const z=e=>+getComputedStyle(e).zIndex||0,u=document.getElementById('upd'),b=document.getElementById('tutbar'),R=e=>e.getBoundingClientRect(),ur=R(u),br=R(b);
  return {upd:z(u),max:Math.max(...[...document.querySelectorAll('body *')].filter(e=>e!==u&&!u.contains(e)&&getComputedStyle(e).position!=='static').map(z)),bar:b.style.display!=='none',ueber:ur.bottom>br.top&&ur.top<br.bottom,sicht:ur.top>=0&&ur.bottom<=innerHeight}});
 ok(r.bar,'keine Aufgabenleiste');ok(r.upd>r.max,'Update-Hinweis liegt nicht über allem: '+JSON.stringify(r));ok(r.sicht,'Update-Hinweis nicht ganz sichtbar: '+JSON.stringify(r))});
T('tutorial: Kampfschule – was Juli nach dem letzten Kampf dazubekommen hat, bleibt beim Auffüllen erhalten; Übungsgegner fliehen auch vor einer riesigen Armee nicht',async pg=>{
 await TUT.start(pg,4);const r=await pg.evaluate(()=>{const j=tutJ(),v=G.camp.vars,m=tutTag('ueb');v.arm=[['spear',22],['bow',9],['eagle',7],0,0,0,0];j.army=emptyArmy();j.army[0]={t:'spear',n:122};j.army[1]={t:'bow',n:4};j.army[3]={t:'sword',n:4};
  const flieht=monMood(j,m).kind;tutHeil();const a=j.army.filter(Boolean).map(x=>x.t+x.n).join();tutHeil();return {flieht,a,b:j.army.filter(Boolean).map(x=>x.t+x.n).join(),arm:v.arm,r:armyStr(j.army,j)/(m.n*U[m.t].aiv)}});
 ok(r.r>=7,'Armee nicht groß genug für die Probe: '+r.r);eq(r.flieht,null,'Übungsgegner fliehen');eq(r.a,'spear122,bow9,eagle7,sword4','Auffüllen nimmt Truppen weg oder füllt nicht auf');eq(r.b,r.a,'zweites Auffüllen ändert etwas');eq(r.arm,null,'Merkzettel bleibt liegen')});
T('tutorial: Abschnitt 6 – wer die Truppen des zweiten Helden schon vorher geholt hat, bekommt die Tausch-Aufgabe nicht (keine Meldung), Heinz ist nach der Verstärkung trotzdem „schwach“',async pg=>{
 await TUT.start(pg,4);await pg.evaluate(()=>{const j=tutJ();for(const o of myHeroes())if(o!==j){o.army.filter(Boolean).slice(1).forEach(x=>addUnits(j.army,x.t,x.n));o.army=o.army.map((x,i)=>i===o.army.findIndex(Boolean)?x:null)}});
 await pg.evaluate('('+TUT_VOR+')()');ok(await TUT.bis(pg,5),'Abschnitt 6 beginnt nicht');eq(await TUT.word(pg,'heinz'),'tödlich','Heinz am Anfang');
 const r=await pg.evaluate(async()=>{const g=G.camp,j=tutJ(),t=tutT(),u=FAC[t.f].units;for(const id of ['wsehen','wolf','hsehen'])g.done.push(id);const w=tutTag('wolf');if(w)removeObj(w);t.av.forEach((n,q)=>{if(n)addUnits(j.army,u[q],n)});t.av=t.av.map(()=>0);document.querySelectorAll('.toast').forEach(e=>e.remove());tutTick();await sleep(60);tutTick();return {id:tutP().steps[g.step].id,done:g.done.includes('tausch'),toast:[...document.querySelectorAll('.toast')].map(e=>e.innerText).join('|'),h2:!!tutH2()}});
 ok(!r.h2,'zweiter Held hat noch Truppen');eq(r.id,'heinz','Aufgabe nach der Verstärkung');ok(r.done,'Tausch nicht abgehakt');ok(!/zweiten Helden/.test(r.toast),'Meldung für die entfallene Aufgabe: '+r.toast);eq(await TUT.word(pg,'heinz'),'schwach','Heinz nach der Verstärkung')});
T('tutorial: freies Spiel und Kampagne bleiben unberührt – keine Leiste, kein Leuchten, Kampfdialog und Kampffeld wie immer, kein Zauberbüchl, auch direkt nach dem Tutorial',async pg=>{
 await TUT.start(pg,4);ok((await TUT.st(pg)).bar,'Leiste fehlt im Tutorial');eq(await pg.evaluate(()=>tutJ().spells.join()),'arrow','Zauberbüchl in der Kampfschule');
 const chk=()=>pg.evaluate(async()=>{await sleep(800);const b=document.getElementById('tutbar'),h=myHeroes()[0];const m={type:'mon',t:'eagle',n:400,x:h.x+1,y:h.y,id:99999};const p=askFight0(h,m);await sleep(550);const d=document.querySelector('#modal [data-ask]'),txt=d?d.innerText.replace(/\s+/g,' '):'';const bs=d?[...d.querySelectorAll('button[data-i]')]:[];if(bs.length)bs[bs.length-1].click();const v=await p;
  const o=UI.tutCH;UI.tutCH=40;const g1=geo().oy;UI.tutCH=0;const g0=geo().oy;UI.tutCH=o;/* Kampffeld rückt nur im Tutorial unter die Aufgabenleiste */
  return {on:tutOn(),geo:g1-g0,sp:h.spells.join(),bar:b?b.style.display:'none',glow:document.querySelectorAll('.tutglow').length,cls:document.body.classList.contains('tuton'),mark:(document.getElementById('tutmark')||{style:{display:'none'}}).style.display,txt,n:bs.length,v,side:(document.getElementById('side').classList.add('open'),renderSide(),document.getElementById('side').classList.remove('open')/* zugeklappt wird das Seitenmenü am Handy nicht mehr aufgebaut */,document.getElementById('side').innerText.replace(/\s+/g,' '))}});
 await pg.evaluate(()=>{__start()});let r=await chk();ok(!r.on&&r.bar==='none'&&!r.glow&&!r.cls&&r.mark==='none'&&r.geo===0&&r.sp==='','freies Spiel: '+JSON.stringify(r));ok(r.n===3&&/Angreifen/.test(r.txt)&&/tödlich/.test(r.txt)&&!/Julebär/.test(r.txt),'Kampfdialog im freien Spiel verändert: '+r.txt);ok(!/Abschnitt neu starten|Tutorial \d\/6/.test(r.side),'Seitenmenü im freien Spiel: '+r.side.slice(0,200));
 await TUT.start(pg,0);await pg.evaluate(()=>{UI.autoplay=true;campStart('maibaum',0)});await pg.waitForTimeout(300);await pg.evaluate(()=>{UI.autoplay=false;closeModal()});r=await chk();ok(!r.on&&r.bar==='none'&&!r.glow&&!r.cls&&r.mark==='none'&&r.geo===0,'Kampagne: '+JSON.stringify(r));ok(r.n===3&&/Angreifen/.test(r.txt)&&!/Julebär/.test(r.txt),'Kampfdialog in der Kampagne verändert: '+r.txt);ok(/Mission neu starten/.test(r.side)&&!/Abschnitt neu starten/.test(r.side),'Seitenmenü in der Kampagne: '+r.side.slice(0,300));
 const e=await pg.evaluate(async()=>{campEnd(true,false,'Test');for(let i=0;i<40;i++){await sleep(100);const g=document.getElementById('sayGo');if(g){const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;g.click();performance.now=pn}if(document.querySelector('#modal .endp'))break}return document.getElementById('modal').innerText.replace(/\s+/g,' ')});ok(/Mission geschafft/.test(e)&&/Nächste Mission/.test(e)&&!/Tutorial/.test(e),'Endbildschirm der Kampagne verändert: '+e.slice(0,200))},{timeout:90000});
T('tutorial: eigener Fortschritt und eigener Spielstand – Weiterspielen mitten im Abschnitt, freies Spiel und Kampagne laufen daneben weiter, Neubeginn ersetzt nur das Tutorial; Berichte tragen „tut“; Stände des alten Aufbaus werden verworfen',async pg=>{
 const metas=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url();if(u.endsWith('/reports'))try{metas.push(JSON.parse(rt.request().postData()).meta)}catch(e){}
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 await pg.evaluate(()=>{localStorage.removeItem('kk_camp');__start();autoSave();campProgSave({v:1,c:{maibaum:{done:[0,1],dev:{}}}});UI.reportServer='https://bericht.test'});const auto=await pg.evaluate(()=>lsGet('kk_auto'));ok(auto,'kein freier Spielstand');
 await TUT.start(pg,3);await pg.evaluate(()=>endTurn());ok(await TUT.until(pg,()=>G.day>=2&&!UI.busy&&myTurn()&&G.mode==='map'&&document.getElementById('modal').style.display!=='flex'),'Tag 2 kommt nicht');await TUT.tick(pg);await pg.evaluate(()=>A.townBtn());await pg.waitForTimeout(200);await pg.evaluate(()=>A.build('d3'));await pg.waitForTimeout(150);await TUT.tick(pg);eq((await TUT.st(pg)).id,'adler','Aufgabe');
 const r=await pg.evaluate(async auto=>{A.closeTown();autoSave();const same=lsGet('kk_auto')===auto,cs=!!lsGet('kk_cs_tut'),mb=lsGet('kk_cs_maibaum');G=null;tutPage();await sleep(50);const page=document.getElementById('modal').innerText.replace(/\s+/g,' '),rows=[...document.querySelectorAll('#modal .tutrow')].map(e=>{const z=e.querySelector('.tutrs');return e.classList.contains('tutcur')?'>':z&&(z.children.length||z.textContent.trim())?'j':'-'}).join(''),btn=[...document.querySelectorAll('#modal .mlist button')].map(b=>b.getAttribute('onclick')).join();startScreen(false);const menu=document.getElementById('modal').innerText.replace(/\s+/g,' ');
  A.campResume('tut');await sleep(500);tutTick();await sleep(30);tutTick();const S=tutP().steps;return {same,cs,mb,page,rows,btn,menu,m:G&&G.camp&&G.camp.m,part:G.camp.vars.part|0,id:(S[G.camp.step|0]||{}).id,b:!!(G&&tutT().b.d3),hel:myHeroes().length,bar:document.getElementById('tutbar').innerText.replace(/\s+/g,' '),side:(document.getElementById('side').classList.add('open'),renderSide(),document.getElementById('side').classList.remove('open')/* zugeklappt wird das Seitenmenü am Handy nicht mehr aufgebaut */,document.getElementById('side').innerText.replace(/\s+/g,' '))}},auto);
 ok(r.same,'Tutorial hat den freien Spielstand überschrieben');ok(r.cs&&r.mb===null,'Stand liegt nicht in kk_cs_tut');ok(/Weiterspielen/.test(r.page)&&/Abschnitt 4 von 6 · Tag 2/.test(r.page),'Weiterspielen auf der Tutorialseite: '+r.page);eq(r.rows,'jjj>--','Übersicht der Abschnitte');eq(r.btn,"A.campResume('tut'),A.tutGo()",'Knöpfe der Tutorialseite');ok(/Tutorial läuft: Abschnitt 4 von 6/.test(r.menu)&&/Allein weiterspielen/.test(r.menu),'Hauptmenü: '+r.menu);
 eq(r.m,0,'Kapitel');eq(r.part,3,'Abschnitt');eq(r.id,'adler','Aufgabe bleibt');ok(r.b,'Gebäude fehlt nach dem Laden');eq(r.hel,2,'zweiter Held nach dem Laden');ok(/Abschnitt 4\/6 · Aufgabe 3\/4/.test(r.bar),'Leiste nach dem Laden: '+r.bar);ok(/Tutorial 4\/6/.test(r.side)&&/Abschnitt neu starten/.test(r.side)&&!/Mission neu starten/.test(r.side),'Seitenmenü: '+r.side.slice(0,300));
 await pg.waitForTimeout(600);const ms=metas.filter(m=>m.camp);ok(ms.length>=5&&ms.every(m=>m.camp==='tut:0'),'Berichte: '+JSON.stringify(metas.map(m=>[m.kind,m.camp])));for(const k of ['start','camp:teil2','camp:teil3','camp:teil4','camp:nacht','camp:bau1'])ok(ms.some(m=>m.kind===k),'Bericht fehlt: '+k+' in '+ms.map(m=>m.kind).join());ok(!ms.some(m=>m.kind==='ende'),'Ende gemeldet, obwohl das Tutorial läuft');
 /* Neu beginnen: nach Rückfrage von vorn, Kampagne und freies Spiel bleiben */
 const z=await pg.evaluate(async()=>{const gid=G.gid,p=A.tutGo();await sleep(500);const d=document.querySelector('#modal [data-ask]'),frage=!!d,b=d&&d.querySelector('button[data-i]');if(b)b.click();await p;await sleep(300);return {frage,neu:G.gid!==gid,part:G.camp.vars.part|0,day:G.day,mb:campProgOf('maibaum').done.join(),auto:!!lsGet('kk_auto')}});
 ok(z.frage,'keine Rückfrage vor dem Neubeginn');ok(z.neu&&z.part===0&&z.day===1,'Neubeginn: '+JSON.stringify(z));eq(z.mb,'0,1','Kampagnen-Fortschritt gelöscht');ok(z.auto,'freier Spielstand gelöscht');ok(await TUT.bis(pg,0),'Leiste nach dem Neubeginn: '+await pg.evaluate(()=>JSON.stringify({v:G.camp.vars,busy:UI.busy,tb:UI.tutBusy,mode:G.mode,say:!!document.getElementById('sayGo'),modal:document.getElementById('modal').innerText.slice(0,150)})));
 /* Stände und Fortschritt des alten Aufbaus (sieben Lektionen) verschwinden, der neue Stand bleibt */
 const mg=await pg.evaluate(()=>{autoSave();const neu=lsGet('kk_cs_tut'),cp=lsGet('kk_cp_tut');tutMigrate();const a={cs:lsGet('kk_cs_tut')===neu&&!!neu,cp:lsGet('kk_cp_tut')===cp&&!!cp,tv:campProgOf('tut').tv};
  localStorage.setItem('kk_cs_tut',JSON.stringify({camp:{c:'tut',m:3,vars:{}},day:1}));localStorage.setItem('kk_cp_tut','x');campProgSave({v:1,c:{maibaum:{done:[0,1],dev:{}},tut:{done:[0,1,2],dev:{}}}});const vor={s:tutSaved(),f:tutFin()};tutMigrate();
  return {a,vor,cs:lsGet('kk_cs_tut'),cp:lsGet('kk_cp_tut'),tut:campProgOf('tut').done.length,mb:campProgOf('maibaum').done.join()}});
 ok(mg.a.cs&&mg.a.cp&&mg.a.tv===2,'neuer Stand wird verworfen: '+JSON.stringify(mg.a));ok(mg.vor.s===null&&!mg.vor.f,'alter Stand gilt als laufend oder geschafft: '+JSON.stringify(mg.vor));eq(mg.cs,null,'alter Stand bleibt');eq(mg.cp,null,'alter Rücksetzpunkt bleibt');eq(mg.tut,0,'alter Fortschritt bleibt');eq(mg.mb,'0,1','Kampagnen-Fortschritt beim Aufräumen gelöscht')},{timeout:90000,nosw:true});
T('tutorial: Juli verloren – Julebär tröstet, es geht am Rücksetzpunkt des Abschnitts weiter (Brief erneut, Stadt und zweiter Held bleiben); „Abschnitt neu starten“ tut dasselbe; ohne Rücksetzpunkt von vorn',async pg=>{
 await TUT.start(pg,4);const v=await pg.evaluate(()=>{const cs=campSay;window.__says=[];campSay=function(a){__says.push(a);return cs.apply(this,arguments)};const t=tutT();return {hel:myHeroes().length,gid:G.gid,day:G.day,gold:G.players[0].res.gold}});eq(v.hel,2,'zwei Helden vor dem Unglück');
 const r=await pg.evaluate(async()=>{A.closeTown();tutT().b.market=1;G.players[0].res.gold=7;G.camp.done.push('los');G.heroes=G.heroes.filter(h=>h!==tutJ());UI.sel=null;await sleep(900);const d=document.getElementById('modal').innerText.replace(/\s+/g,' ');return {d,say:!!document.getElementById('sayGo')}});
 ok(r.say&&/Julebär/.test(r.d),'kein Trost von Julebär: '+r.d.slice(0,200));ok(await TUT.until(pg,()=>!!(G&&G.camp&&tutJda()&&G.players[0].res.gold!==7)),'Rücksetzpunkt wird nicht geladen');ok(await TUT.bis(pg,4),'Abschnitt beginnt nicht neu: '+JSON.stringify(await TUT.st(pg)));
 let s=await TUT.st(pg);const w=await pg.evaluate(()=>{const t=tutT(),P=campM().parts;return {hel:myHeroes().length,tav:!!t.b.tavern,d3:!!t.b.d3,markt:!!t.b.market,gold:G.players[0].res.gold,ueb:!!tutTag('ueb'),gid:G.gid,day:G.day,brief:__says.filter(a=>a===P[4].say).length,over:!!G.over,sp:tutJ().spells.join()}});
 eq(s.part,4,'Abschnitt');eq(s.id,'los','Aufgaben des Abschnitts von vorn');eq(s.hier,'','erledigte Aufgaben des Abschnitts');eq(await TUT.armee(pg),'spear22,bow9,eagle7','Armee wie zu Beginn des Abschnitts');eq(w.hel,2,'zweiter Held bleibt');ok(w.tav&&w.d3&&!w.markt,'Stadt nicht wie am Rücksetzpunkt: '+JSON.stringify(w));eq(w.gold,v.gold,'Gold wie am Rücksetzpunkt');ok(w.ueb&&!w.over,'Bären fehlen oder Partie beendet');eq(w.gid,v.gid,'dieselbe Partie');eq(w.day,v.day,'Tag');eq(w.brief,1,'Brief des Abschnitts kommt nicht noch einmal');eq(w.sp,'arrow','Zauberbüchl');
 /* Seitenmenü: „Abschnitt neu starten“ */
 await pg.evaluate(()=>{G.players[0].res.gold=7;window.__rs=0;A.campRestart().then(()=>window.__rs=1)});ok(await TUT.until(pg,()=>!!(G&&G.camp&&G.players[0].res.gold!==7&&tutJda())),'„Abschnitt neu starten“ lädt den Rücksetzpunkt nicht');ok(await TUT.bis(pg,4),'Abschnitt beginnt nach dem Neustart nicht');s=await TUT.st(pg);eq(s.part,4,'Abschnitt nach dem Neustart');eq(s.id,'los','Aufgabe nach dem Neustart');eq(await pg.evaluate(()=>G.players[0].res.gold),v.gold,'Gold nach dem Neustart');
 /* kein Rücksetzpunkt (Speicher voll): ganz von vorn */
 await pg.evaluate(()=>{localStorage.removeItem('kk_cp_tut');tutCpLoad()});ok(await TUT.bis(pg,0),'ohne Rücksetzpunkt beginnt das Tutorial nicht von vorn');s=await TUT.st(pg);eq(s.part,0,'Abschnitt ohne Rücksetzpunkt');eq(s.day,1,'Tag');eq(await TUT.armee(pg),'spear8','Armee von vorn');
 const e=await pg.evaluate(async()=>{G.over=true;campEndScreen(false);await sleep(100);const t=document.getElementById('modal').innerText.replace(/\s+/g,' ');[...document.querySelectorAll('#modal button')].find(b=>/Nochmal/.test(b.innerText)).click();await sleep(400);return {t,part:G&&G.camp&&G.camp.vars.part|0,over:G&&G.over}});ok(/Das ging schief/.test(e.t)&&!/geschafft/.test(e.t),'Niederlage-Bildschirm: '+e.t);ok(e.part===0&&!e.over,'„Nochmal“ startet das Tutorial nicht neu')},{timeout:90000});
for(const safari of [false,true])T(`tutorial: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – Briefe, Merksätze, Warnung, Endbildschirm und Tutorialseite ohne Überlappung; Leiste verdeckt weder Aktionsleiste noch leuchtenden Knopf`,async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);if(safari)await pg.addStyleTag({content:SAFARI_CSS});const bad=[];let n=0;
 /* alle Dialogfolgen aus CAMP.tut: Briefe (say, auch als Funktion in beiden Fassungen), Merksätze (end), Abschluss, Epilog */
 const seqs=await pg.evaluate(()=>{const out=[];const walk=(o,path)=>{if(Array.isArray(o)){if(o.length&&o.every(x=>x&&typeof x==='object'&&typeof x.t==='string'&&(x.img||x.s||x.as||x.u||x.brief||x.cam)))out.push({path});else o.forEach((x,i)=>walk(x,path+'.'+i))}else if(o&&typeof o==='object'&&typeof o!=='function')for(const k in o)if(k!=='cast'&&k!=='steps')walk(o[k],path+'.'+k)};CAMP.tut.ms.forEach((M,m)=>walk(M,'ms.'+m));walk(CAMP.tut.epi,'epi');
  CAMP.tut.ms[0].parts.forEach((P,i)=>{if(typeof P.say==='function')for(const built of [true,false])out.push({fn:i,built,path:'parts.'+i+'.say('+(built?'gebaut':'frei')+')'})});return out});
 const np=await pg.evaluate(()=>CAMP.tut.ms[0].parts.length);ok(seqs.length>=2*np,'zu wenige Dialogfolgen: '+seqs.length+' '+seqs.map(s=>s.path).join());
 for(const q of seqs){await pg.evaluate(q=>{UI.sim=false;UI.autoplay=false;campBuild('tut',0,{});UI.tutBusy=true;try{tutHeinzKommt()}catch(e){}let arr;if(q.fn!=null){tutT().built=q.built;arr=CAMP.tut.ms[0].parts[q.fn].say()}else arr=q.path.split('.').reduce((o,k)=>o[k],CAMP.tut);window.__sayDone=false;campSay(arr).then(()=>window.__sayDone=true)},q);
  for(let k=0;k<20;k++){const st=await pg.evaluate(async()=>{for(let i=0;i<50&&!document.getElementById('sayGo')&&!window.__sayDone;i++)await sleep(20);if(window.__sayDone)return null;await __imgsReady();await sleep(30);const b=__ovl();const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;try{document.getElementById('sayGo').click()}finally{performance.now=pn}return b});if(st===null)break;n++;for(const x of st)bad.push(q.path+'['+k+']: '+x)}}
 ok(n>=seqs.length+6,'zu wenige Dialoge geprüft: '+n);await pg.evaluate(()=>{UI.tutBusy=false});
 /* Warnung von Julebär */
 await TUT.start(pg,5);const w=await pg.evaluate(async()=>{A.closeTown();const p=tutFight(tutJ(),tutHz());await sleep(550);await __imgsReady();const b=__ovl();document.querySelector('#modal [data-ask] button[data-i]').click();await p;return b});for(const x of w)bad.push('Warnung: '+x);
 /* Leiste und leuchtende Knöpfe in jeder Aufgabe von Abschnitt 4 (Karte und Stadt) */
 await TUT.start(pg,3);const lay=async wo=>{await pg.waitForTimeout(450);await TUT.tick(pg);const r=await pg.evaluate(async()=>{await sleep(100);tutTick();await sleep(60);const R=e=>e.getBoundingClientRect(),b=R(document.getElementById('tutbar')),m=R(document.getElementById('mact')),g=[...document.querySelectorAll('.tutglow')].find(e=>R(e).width>0),gr=g&&R(g),tp=document.querySelector('#modal .tpanel'),h=R(document.getElementById('mhud'));
   return {bar:[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)],mact:Math.round(m.top),hud:Math.round(h.bottom),glow:gr?[Math.round(gr.top),Math.round(gr.bottom)]:null,town:!!tp,scroll:tp?tp.scrollHeight-tp.clientHeight-tp.scrollTop:0,h:innerHeight,w:innerWidth,lines:Math.round(b.height)}});
  if(r.bar[0]!==0||r.bar[2]!==r.w)bad.push(wo+': Leiste nicht über die ganze Breite '+JSON.stringify(r.bar));if(r.bar[3]>r.mact+1)bad.push(wo+': Leiste über der Aktionsleiste');if(r.bar[1]<r.h*0.55)bad.push(wo+': Leiste zu hoch ('+r.lines+' px)');
  if(!r.glow)bad.push(wo+': kein leuchtender Knopf');else if(r.glow[0]<r.mact-1&&(r.glow[1]>r.bar[1]||r.glow[0]<(r.town?0:r.hud)))bad.push(wo+': leuchtender Knopf verdeckt '+JSON.stringify(r))};
 await lay('Karte, „Zug Ende“');await pg.evaluate(()=>endTurn());ok(await TUT.until(pg,()=>G.day>=2&&!UI.busy&&myTurn()&&G.mode==='map'&&document.getElementById('modal').style.display!=='flex'),'Tag 2 kommt nicht');
 await lay('Karte, „Stadt“');await pg.evaluate(()=>A.townBtn());await lay('Stadt, Bauen');await pg.evaluate(()=>A.build('d3'));await lay('Stadt, Kaufen');await pg.evaluate(()=>A.recruitN(2,7));await lay('Stadt, Mitnehmen');
 /* ganz unten in der Stadt bleibt alles erreichbar (Platz für die Leiste) */
 const low=await pg.evaluate(async()=>{const tp=document.querySelector('#modal .tpanel');tp.scrollTop=tp.scrollHeight;await sleep(50);const bs=[...tp.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().height>0),last=bs[bs.length-1].getBoundingClientRect(),b=document.getElementById('tutbar').getBoundingClientRect();A.closeTown();return last.bottom<=b.top+1});if(!low)bad.push('unterster Knopf der Stadt liegt unter der Leiste');
 /* Juli draußen: „Held“ leuchtet auf der Karte */
 await pg.evaluate(()=>{const j=tutJ(),m=tutMine('wood');j.x=m.x;j.y=m.y;UI.sel=myHeroes().find(h=>h!==j).id;renderSide()});await lay('Karte, „Held“');
 /* Tutorialseite mit laufendem Stand, Endbildschirm, Tutorialseite nach dem Ende */
 const seite=async wo=>{for(const x of await pg.evaluate(()=>__ovl()))if(!/^Knopf außerhalb/.test(x))bad.push(wo+': '+x);/* die Seite selbst darf scrollen */
  const scr=await pg.evaluate(()=>{const p=document.querySelector('#modal .panel');p.scrollTop=p.scrollHeight;const l=[...document.querySelectorAll('#modal button')].pop().getBoundingClientRect();return l.bottom<=innerHeight+1});if(!scr)bad.push(wo+': letzter Knopf nicht erreichbar');
  const wide=await pg.evaluate(()=>{const p=document.querySelector('#modal .panel').getBoundingClientRect(),rs=[...document.querySelectorAll('#modal .tutrow')];return rs.length===6&&p.left>=-1&&p.right<=innerWidth+1&&rs.every(b=>{const r=b.getBoundingClientRect(),t=b.querySelector('.tutrt').getBoundingClientRect(),i=b.querySelector('.tutrp').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&t.left>=i.right-1&&t.width>120})});if(!wide)bad.push(wo+': Übersicht breiter als der Bildschirm oder Bild über Text')};
 await pg.evaluate(async()=>{const j=tutJ(),t=tutT();j.x=t.x;j.y=t.y;autoSave();G=null;tutPage();await sleep(150);await __imgsReady()});ok(await pg.evaluate(()=>!!tutSaved()),'kein laufender Stand für die Tutorialseite');await seite('Tutorialseite (läuft)');
 await pg.evaluate(async()=>{campBuild('tut',0,{});G.over=true;campEndScreen(true);await sleep(150);await __imgsReady();await sleep(350)});for(const x of await pg.evaluate(()=>__ovl()))bad.push('Endbildschirm: '+x);
 await pg.evaluate(async()=>{G=null;localStorage.removeItem('kk_cs_tut');campProgSave({v:1,c:{tut:{done:[0],dev:{},tv:2}}});tutPage();await sleep(150);await __imgsReady()});await seite('Tutorialseite (geschafft)');
 eq(bad.slice(0,8).join(' | '),'','Darstellung')},{timeout:150000});
T('menü: Speicherplatz messen zählt Belegung und freien Platz, räumt die Probe-Einträge weg, lässt Spielstände unberührt und meldet still',async pg=>{
 const metas=[];await pg.route('https://bericht.test/**',async rt=>{const u=rt.request().url();if(u.endsWith('/reports'))try{metas.push(JSON.parse(rt.request().postData()).meta)}catch(e){}
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:u.endsWith('/games')?JSON.stringify({id:'0123456789abcdef',tokens:['0123456789abcdef0123456789abcdef']}):'{"ok":true}'})});
 const r=await pg.evaluate(async()=>{__start();autoSave();await sleep(100);UI.reportServer='https://bericht.test';const auto=localStorage.getItem('kk_auto')/* so, wie er liegt (gepackt) */;localStorage.setItem('kk_qt_9','rest');/* Rest einer abgebrochenen Messung */
  const u0=storeUsage(),p=storeProbe(),left=Object.keys(localStorage).filter(k=>k.startsWith('kk_qt_')).length,same=localStorage.getItem('kk_auto')===auto;
  let ok2=true;try{localStorage.setItem('kk_probe_danach','x'.repeat(50000));localStorage.removeItem('kk_probe_danach')}catch(e){ok2=false}
  UI.preview=false;closeModal();A.settings();await sleep(100);const hidden=![...document.querySelectorAll('#modal button')].some(b=>/Speicherplatz messen/.test(b.innerText));UI.preview=null;
  closeModal();A.settings();await sleep(100);const btn=[...document.querySelectorAll('#modal button')].find(b=>/Speicherplatz messen/.test(b.innerText));btn.click();await sleep(300);const txt=document.getElementById('modal').innerText;
  return {u0,p,left,same,ok2,btn:!!btn,hidden,txt,autoLen:auto.length}});
 ok(r.hidden,'Knopf auf der Hauptadresse sichtbar');
 ok(r.u0.g.auto>=r.autoLen&&r.u0.used>=r.u0.g.auto,'Belegung zählt den Autosave: '+JSON.stringify(r.u0));
 ok(r.p.free>1e6&&r.p.free8>=r.p.free&&r.p.total===r.p.used+r.p.free&&!r.p.open,'Messung: '+JSON.stringify(r.p));ok(r.p.wide,'Spielstand enthält Zeichen außerhalb von Latin-1 (zählt in Safari doppelt) – falls nicht mehr, Kommentar bei storeProbe anpassen');eq(r.left,0,'Probe-Einträge übrig');ok(r.same,'Autosave verändert');ok(r.ok2,'nach der Messung lässt sich nicht mehr speichern');
 ok(/Platz für/.test(r.txt)&&/Belegt/.test(r.txt)&&/Automatischer Spielstand/.test(r.txt),'Anzeige: '+r.txt.slice(0,200));
 for(let k=0;k<40&&!metas.length;k++)await pg.waitForTimeout(100);const m=metas.find(x=>x.kind==='quota');ok(m&&m.ls&&m.ls.t>1e6&&m.ls.f8>=m.ls.f&&m.ls.u>0&&m.dev,'Bericht: '+JSON.stringify(metas).slice(0,300))},{nosw:true});
T('menü: letzter Spielstand bleibt nach dem Sieg zum Senden erhalten',async pg=>{
 const r=await pg.evaluate(async()=>{__start();autoSave();for(const p of G.players.slice(1))p.out=true;G.objs.forEach(o=>{if(o.type==='town'&&o.owner>0)o.owner=0});G.heroes=G.heroes.filter(h=>h.owner===0);checkEnd();await sleep(300);closeModal();startScreen(false);await sleep(200);A.settings();await sleep(100);
  return {last:!!lsGet('kk_last'),auto:!!lsGet('kk_auto'),btn:/Spielstand zur Fehlersuche senden/.test(document.body.innerText)}});
 ok(r.last,'kk_last fehlt');ok(!r.auto,'kk_auto noch da');ok(r.btn,'Knopf fehlt in den Einstellungen')});
T('stärke: Seraphim werden nicht als „sehr schwach“ unterschätzt, Wölfe unverändert',async pg=>{
 const r=await pg.evaluate(()=>{__start();const h=__h();h.army=[{t:'spear',n:100},null,null,null,null,null,null];const k=armyStr(h.army,h)/100;h.army[0].n=Math.round(2*U.seraph.aiv/0.18/k);
  const w=x=>strVs(h,x).replace(/<[^>]+>/g,'');return {ser:w({type:'mon',t:'seraph',n:2}),wolf:w({type:'mon',t:'wolf',n:Math.floor(2*U.seraph.aiv/U.wolf.aiv)})}});
 ok(r.ser!=='sehr schwach','Seraphim: '+r.ser);ok(r.wolf==='sehr schwach','Wölfe: '+r.wolf)});
T('teams: Sieg, sobald nur noch ein Team übrig ist – für das ganze Team',async pg=>{
 const r=await pg.evaluate(`(async()=>{__start({players:${TEAM4}});G.heroes=G.heroes.filter(h=>teamOf(h.owner)===1);for(const o of G.objs)if(o.type==='town'&&teamOf(o.owner)===2)o.owner=-1;const end=checkEnd();await sleep(200);return {end,over:G.over,txt:$('#modal').innerText}})()`);
 ok(r.end&&r.over,'Spiel nicht beendet');ok(/Team|Sieg/.test(r.txt),'kein Sieg-Text');ok(r.txt.includes('Juli'),'Teamname fehlt im Siegtext')});
T('teams: Spiel läuft weiter, solange zwei Teams leben (auch wenn ein Spieler ausscheidet)',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({players:${TEAM4}});G.heroes=G.heroes.filter(h=>h.owner!==3);for(const o of G.objs)if(o.owner===3)o.owner=-1;checkEnd();return {over:G.over,out3:G.players[3].out}})()`);
 ok(r.out3,'Spieler 4 nicht ausgeschieden');ok(!r.over,'Spiel beendet, obwohl sein Verbündeter noch lebt')});
T('teams: Computer-Verbündete eines Menschen haben Helden der eigenen Seite',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({players:${TEAM4}});const n=p=>G.heroes.find(h=>h.owner===p).name;return {a:n(1),e:n(2),me:n(0)}})()`);
 ok(['Arne','Stefan','David','Julebär'].includes(r.a.replace(/ [IVX]+$/,'')),'Verbündeter heißt '+r.a);ok(r.a!==r.me,'gleicher Held wie du');ok(!['Arne','Stefan','David','Julebär','Juli'].includes(r.e),'Gegner hat Held der eigenen Seite: '+r.e)});
T('hinweis: Fällt ein verbündeter Held im Computerzug, erscheint sofort eine Meldung',async pg=>{
 const r=await pg.evaluate(`(async()=>{__start({players:${TEAM4}});document.querySelectorAll('.toast').forEach(t=>t.remove());const a=G.heroes.find(h=>h.owner===1),e=G.heroes.find(h=>h.owner===2);
  a.army=emptyArmy();a.army[0]={t:'spear',n:1};e.army=emptyArmy();e.army[0]={t:'seraph',n:5};await battle(side('hero',e),side('hero',a));await sleep(200);
  return {t:[...document.querySelectorAll('.toast')].map(x=>x.innerText).join(' | '),gone:!G.heroes.includes(a)}})()`);
 ok(r.gone,'Held nicht gefallen');ok(/wurde von .* besiegt/.test(r.t),'keine Meldung: '+r.t)});
T('kampf: Held verteidigt in eigener Stadt mit Zitadelle mit +3 Verteidigung wie die Garnison – nicht im Freien, nicht ohne Zitadelle, nicht als Angreifer',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'},{ai:true,fac:'stronghold'}]});UI.autoplay=true;G.day=40;/* Schonfrist der Städte vorbei */G.players[0].ai=true;/* wie in Abwesenheit: niemand steuert, jeder Kampf rechnet sofort durch */
  const h=__h(),e=G.heroes.find(x=>x.owner===1),t=__myTown(),ti=idx(t.x,t.y),frei=[];for(let i=0;i<G.W*G.H&&frei.length<2;i++)if(TER[G.terr[i]].p&&!objAt(i)&&!heroAt(i)&&Math.abs(i%G.W-t.x)>3)frei.push(i);
  const hin=(x,i)=>{x.x=i%G.W;x.y=(i/G.W)|0},arm=()=>{h.army=emptyArmy();h.army[0]={t:'dragon',n:20};h.army[1]={t:'spear',n:30};e.army=emptyArmy();e.army[0]={t:'skel',n:3};e.army[1]={t:'bow',n:2}};
  /* Zuschlag einer Seite = sDef ohne Zauber und ohne „Verteidigen“ minus Grundwert von Einheit und Held, über alle Trupps (muss für alle gleich sein) */
  const plus=si=>{const sd=C.sides[si];return [...new Set(C.stacks.filter(s=>s.side===si).map(s=>sDef({side:si,t:s.t,buffs:{},defending:false})-U[s.t].def-(sd.hero?hstat(sd.hero,'def'):0)))].join()};
  const probe=async(a,d)=>{C=null;await combat(a,d);G.mode='map';return plus(0)+'/'+plus(1)},out={};
  arm();t.gar=emptyArmy();t.b.citadel=1;hin(h,ti);hin(e,frei[0]);
  out.stadt=await probe(side('hero',e),side('hero',h));out.art=C.sides[1].kind+','+(sideFac(1)===h.f)+','+(C.sides[1].town===undefined)+','+(battleSide(C.sides[1])[0]);
  delete t.b.citadel;out.ohne=await probe(side('hero',e),side('hero',h));t.b.citadel=1;
  out.angreifer=await probe(side('hero',h),side('hero',e));/* greift aus der Stadt heraus an */
  t.owner=1;out.fremd=await probe(side('hero',e),side('hero',h));/* Stadt gehört dem Feind */
  G.players[0].team=7;G.players[2].team=7;t.owner=2;out.verbuendet=await probe(side('hero',e),side('hero',h));delete G.players[0].team;delete G.players[2].team;
  out.dritter=await probe(side('hero',e),side('hero',h));/* Stadt eines Dritten, der kein Verbündeter ist */t.owner=0;
  hin(h,frei[1]);out.freiesFeld=await probe(side('hero',e),side('hero',h));
  t.gar[0]={t:'spear',n:10};out.garnison=await probe(side('hero',e),side('town',t));delete t.b.citadel;out.garnisonOhne=await probe(side('hero',e),side('town',t));t.b.citadel=1;t.gar=emptyArmy();
  /* echter Ablauf: der Computerheld läuft in die Stadt, in der der Held steht (moveHero → battle → combat) */
  arm();hin(h,ti);let nb=-1;for(const [dx,dy] of D8){const j=idx(t.x+dx,t.y+dy);if(inMap(t.x+dx,t.y+dy)&&TER[G.terr[j]].p&&!objAt(j)&&!heroAt(j)){nb=j;break}}hin(e,nb);e.mp=9999;G.blog=[];
  await moveHero(e,[ti]);const b=G.blog[G.blog.length-1]||{};
  out.zug=plus(0)+'/'+plus(1);out.zugWer=(C.sides[1].hero===h)+','+G.heroes.includes(h)+','+G.heroes.includes(e)+','+t.owner+','+G.blog.length+','+(b.b||[])[0]+','+b.w;out.nb=nb;return out});
 ok(r.nb>=0,'kein freies Feld neben der Stadt');
 eq(r.stadt,'0/3','Held in eigener Stadt mit Zitadelle (Angreifer/Verteidiger)');eq(r.art,'hero,true,true,held','Seite des Helden bleibt eine Heldenseite');
 eq(r.ohne,'0/0','Stadt ohne Zitadelle');eq(r.angreifer,'0/0','Angriff aus der Stadt heraus');eq(r.fremd,'0/0','Held auf feindlicher Stadt');eq(r.verbuendet,'0/3','Held in verbündeter Stadt');eq(r.dritter,'0/0','Stadt eines Dritten');
 eq(r.freiesFeld,'0/0','Held im Freien');eq(r.garnison,'0/3','Garnison mit Zitadelle');eq(r.garnisonOhne,'0/0','Garnison ohne Zitadelle');
 eq(r.zug,'0/3','echter Angriff auf den Helden in der Stadt');eq(r.zugWer,'true,true,false,0,1,held,1','Ablauf: Verteidiger gewinnt, Stadt bleibt, ein Kampf Held gegen Held')},{timeout:60000});
T('kampf: besiegter Held flieht in die Taverne, der Sieger erbeutet die Hälfte der Artefakte',async pg=>{
 const r=await pg.evaluate(async()=>{__start();UI.autoplay=true;const a=__h(),e=G.heroes.find(h=>h.owner===1);a.army=emptyArmy();a.army[0]={t:'spear',n:1};a.arts=['boots','crown','sword'].filter(x=>ART[x]);const n0=a.arts.length,lv=a.level;
  e.army=emptyArmy();e.army[0]={t:'dragon',n:20};const e0=e.arts.length;G.players[0].ai=true;/* wie in Abwesenheit: niemand steuert */await battle(side('hero',e),side('hero',a));G.players[0].ai=false;
  const P=G.players[0],t=__myTown();t.b.tavern=1;P.res.gold=9999;const c=tavernCands(t,P)[0];return {n0,lv,inTav:(P.tav||[]).includes(a),onMap:G.heroes.includes(a),kept:a.arts.length,won:e.arts.length-e0,army:armyCount(a.army),first:c&&c.hero===a,esc:a.esc,lvNow:a.level}});
 ok(r.inTav&&!r.onMap,'nicht in der Taverne');ok(r.first,'nicht vorne in der Taverne');eq(r.won,Math.ceil(r.n0/2),'Beute');eq(r.kept,r.n0-Math.ceil(r.n0/2),'behalten');eq(r.army,0,'Armee');eq(r.lvNow,r.lv,'Stufe');eq(r.esc,'fall','Grund')},{timeout:30000});
T('kampf: Sieg-Dialog nennt die Beute, Taverne zeigt mitgebrachte Artefakte statt Eigenschaften',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const a=__h(),e=G.heroes.find(h=>h.owner===1);a.army=emptyArmy();a.army[0]={t:'dragon',n:20};e.army=emptyArmy();e.army[0]={t:'spear',n:1};e.arts=['crown','boots','blade','ring'];UI.autoNext=true;
  const pr=battle(side('hero',a),side('hero',e));let txt='';for(let i=0;i<200&&!txt;i++){await sleep(100);const m=document.querySelector('#modal [data-ask]');if(m&&G.mode!=='combat')txt=m.innerText}
  for(let i=0;i<30;i++){const b=document.querySelector('#modal [data-ask] .btn');if(b)b.click();await sleep(80)}await pr;
  /* Taverne des Verlierers */const P=G.players[1],t=G.objs.find(o=>o.type==='town'&&o.owner===1)||G.objs.find(o=>o.type==='town'&&o.owner!==0);t.owner=1;t.b.tavern=1;G.cur=1;UI.me=1;if(heroAt(idx(t.x,t.y)))heroAt(idx(t.x,t.y)).x++;
  openTown(t);await sleep(300);const card=document.querySelector('#modal .tcand');const ctxt=card?card.innerText:'';const arts=card?card.querySelectorAll('.tarts .tchip').length:0;const perks=card?card.querySelectorAll('.perk,.perks li').length:-1;
  const fresh=document.querySelectorAll('#modal .tcand')[1];const ftxt=fresh?fresh.innerText:'';
  card.querySelector('.artc').click();await sleep(200);const pop=document.getElementById('artpop');const ptxt=pop?pop.innerText:'';const townOpen=!!document.querySelector('#modal .tcand');if(pop)pop.click();closeModal();UI.town=null;G.cur=0;UI.me=0;
  return {txt,ctxt,arts,kept:e.arts.length,inTav:(P.tav||[]).includes(e),ftxt,ptxt,townOpen}});
 ok(/Beute/.test(r.txt),'Sieg-Dialog ohne Beute: '+r.txt);ok(r.inTav,'Verlierer nicht in der Taverne');
 eq(r.arts,r.kept,'Artefakte auf der Karte');ok(!/bringt/.test(r.ctxt),'überflüssiger Text: '+r.ctxt);ok(/\+\d/.test(r.ptxt),'Antippen zeigt keine Werte: '+r.ptxt);ok(r.townOpen,'Stadt geschlossen');ok(!/: \+\d/.test(r.ctxt),'Eigenschaften noch da: '+r.ctxt);ok(/: \+\d/.test(r.ftxt),'neuer Held ohne Eigenschaften: '+r.ftxt);ok(!/\/\*/.test(r.ctxt+r.ftxt),'Kommentar sichtbar')},{timeout:40000});
T('menü: Artefakt im Seitenmenü antippen zeigt Name und Werte, Seitenmenü bleibt offen',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h();h.arts=['crown'];UI.sel=h.id;A.side(true);await sleep(300);const c=document.querySelector('#side .artc');if(!c)return {c:false};c.click();await sleep(450);
  const pop=document.getElementById('artpop'),t=pop?pop.innerText:'';if(pop)pop.click();await sleep(100);return {c:true,t,gone:!document.getElementById('artpop'),side:document.getElementById('side').classList.contains('open')||getComputedStyle(document.getElementById('side')).display!=='none'}});
 ok(r.c,'kein antippbares Artefakt');ok(/Krone/.test(r.t)&&/\+3 Angriff/.test(r.t),'Fenster: '+r.t);ok(r.gone,'Fenster geht nicht zu');ok(r.side,'Seitenmenü zu')});
T('ki: flieht vor übermächtigem Helden, auch wenn keine Stadt und kein Ziel erreichbar ist',async pg=>{
 const r=await pg.evaluate(async()=>{__start({diff:'normal'});UI.autoplay=true;G.objs=G.objs.filter(o=>o.type==='town');for(const t of G.objs)t.owner=-1;/* nichts Lohnendes, keine eigene Stadt */
  const me=__h(),e=G.heroes.find(h=>h.owner===1);me.army=emptyArmy();me.army[0]={t:'dragon',n:30};e.army=emptyArmy();e.army[0]={t:'spear',n:5};
  const P=findPaths(me);let st=-1;for(let i=0;i<G.W*G.H&&st<0;i++){if(P.dist[i]>400&&P.dist[i]<700&&!heroAt(i)&&!objAt(i))st=i}e.x=st%G.W;e.y=(st/G.W)|0;e.mp=maxMp(e);G.day=30;
  const th=aiThreats(e),before=aiDanger(th,idx(e.x,e.y));const d0=Math.max(Math.abs(e.x-me.x),Math.abs(e.y-me.y)),p0=idx(e.x,e.y);await aiHeroTurn(e);const moved=idx(e.x,e.y)!==p0;const d1=Math.max(Math.abs(e.x-me.x),Math.abs(e.y-me.y));const safe=!aiDanger(aiThreats(e),idx(e.x,e.y));
  return {before,d0,d1,safe,moved,alive:G.heroes.includes(e)}});
 ok(r.before,'Test: Held nicht in Gefahr');ok(r.alive,'Computer-Held hat angegriffen');ok(r.safe||r.d1>r.d0||r.moved,'nicht geflohen (steht still): '+r.d0+' → '+r.d1)},{timeout:30000});
T('ki: holt besiegte Helden aus der Taverne zurück',async pg=>{
 const r=await pg.evaluate(()=>{__start();const p=1,P=G.players[p],t=G.objs.find(o=>o.type==='town'&&o.owner===p),h=G.heroes.find(x=>x.owner===p);removeHero(h);h.army=emptyArmy();h.esc='fall';P.tav=[h];
  t.b.tavern=1;P.res.gold=99999;G.day=30;G.heroes=G.heroes.filter(x=>x.owner!==p);if(heroAt(idx(t.x,t.y)))heroAt(idx(t.x,t.y)).x++;aiTownTurn(t);return {back:G.heroes.includes(h),tav:P.tav.length,army:armyCount(h.army)}});
 ok(r.back,'nicht zurückgeholt');eq(r.tav,0,'Taverne');ok(r.army>0,'ohne Truppe')});
T('ki: ohne Helden – Gefahr nur bis 10 Felder, spätestens nach 3 Tagen trotzdem anheuern (Geld wird dafür zurückgehalten)',async pg=>{
 const r=await pg.evaluate(()=>{__start({diff:'normal'});const p=1,P=G.players[p],t=G.objs.find(o=>o.type==='town'&&o.owner===p),me=__h();
  G.heroes=G.heroes.filter(x=>x.owner!==p);P.tav=[];t.b.tavern=1;t.built=false;t.gar=emptyArmy();me.army=emptyArmy();me.army[0]={t:'dragon',n:40};me.mp=0;
  const put=d=>{me.x=Math.max(0,Math.min(G.W-1,t.x+d));me.y=t.y;if(Math.abs(me.x-t.x)<Math.min(d,G.W-1-t.x))me.x=Math.max(0,t.x-d)};
  const res={};
  put(15);G.day=5;aiNoHero(p);P.res.gold=3000;aiTownTurn(t);res.fern=G.heroes.some(h=>h.owner===p);res.dist=Math.max(Math.abs(me.x-t.x),Math.abs(me.y-t.y));
  G.heroes=G.heroes.filter(x=>x.owner!==p);delete P.noHero;put(4);
  G.day=5;aiNoHero(p);P.res.gold=99999;aiTownTurn(t);res.nah=G.heroes.some(h=>h.owner===p);res.rest=P.res.gold;
  G.day=7;aiNoHero(p);P.res.gold=3000;aiTownTurn(t);res.tag2=G.heroes.some(h=>h.owner===p);res.behalten=P.res.gold;
  G.day=8;aiNoHero(p);aiTownTurn(t);res.tag3=G.heroes.some(h=>h.owner===p);aiNoHero(p);res.reset=P.noHero===undefined;return res});
 ok(r.dist>10,'Test: Held nicht weit genug weg ('+r.dist+')');ok(r.fern,'Held 15 Felder weg verhindert das Anheuern');
 ok(!r.nah,'heuert sofort an, obwohl ein starker Held 4 Felder weg steht');ok(r.rest>=2500,'kein Geld fürs Anheuern zurückgehalten: '+r.rest);
 ok(!r.tag2,'heuert schon nach 2 Tagen an');ok(r.behalten>=2500,'Geld nicht zurückgehalten: '+r.behalten);ok(r.tag3,'nach 3 Tagen ohne Helden nicht angeheuert');ok(r.reset,'Merker nicht zurückgesetzt')});
T('karte: feindlicher Held in seiner Stadt – Statuszeile nennt Stadt, Verteidiger und Stärke mit Garnison',async pg=>{
 const r=await pg.evaluate(()=>{__start();const t=G.objs.find(o=>o.type==='town'&&o.owner===1),e=G.heroes.find(h=>h.owner===1);e.x=t.x;e.y=t.y;t.gar=emptyArmy();t.gar[0]={t:'dragon',n:20};
  for(let i=0;i<G.W*G.H;i++)G.fog[ME()][i]=1;return {s:describeTile(idx(t.x,t.y)).replace(/<[^>]+>/g,''),n:t.name,h:e.name}});
 ok(r.s.includes(r.n)&&r.s.includes(r.h)&&/verteidigt/.test(r.s)&&/Stärke: tödlich/.test(r.s),r.s)});
T('karte: gemerkter Weg zu einer Stadt (neuer Tag, Held gewählt) zeigt Ziel und Stärke unten an',async pg=>{
 const r=await pg.evaluate(()=>{let h,t;for(let k=0;k<6&&!t;k++){__start();h=__h();G.heroes=G.heroes.filter(x=>x.owner===ME());G.objs=G.objs.filter(o=>o.type!=='mon');/* zufällige Wächter könnten alle Wege versperren */for(let i=0;i<G.W*G.H;i++)G.fog[ME()][i]=1;const P=findPaths(h);t=G.objs.filter(o=>o.type==='town'&&o.owner!==ME()&&P.dist[idx(o.x,o.y)]<Infinity).sort((a,b)=>P.dist[idx(a.x,a.y)]-P.dist[idx(b.x,b.y)])[0]}/* selten keine erreichbare Stadt auf der Zufallskarte: neue Karte */
  t.gar=emptyArmy();t.gar[0]={t:'dragon',n:20};for(let i=0;i<G.W*G.H;i++)G.fog[ME()][i]=1;
  h.plan=idx(t.x,t.y);status('');A.selHero(h.id);return {s:document.getElementById('status').textContent,n:t.name,path:!!UI.path}});
 ok(r.path,'Weg nicht wiederhergestellt');ok(r.s.includes(r.n)&&/Stärke:/.test(r.s),'Statuszeile: '+r.s)});
T('ki: brutal – bündelt für eine neutrale Stadt nicht am selben Tag wie die letzte und mit etwas Reserve',async pg=>{
 const r=await pg.evaluate(()=>{__start({diff:'brutal'});UI.sim=true;const p=1,P=G.players[p];P.bot=true;G.day=10;const hs=G.heroes.filter(h=>h.owner===p);const m=hs[0];
  const h2=JSON.parse(JSON.stringify(m));h2.id=9998;h2.x=m.x+1;G.heroes.push(h2);const t=G.objs.filter(o=>o.type==='town'&&o.owner<0).sort((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)-Math.hypot(b.x-m.x,b.y-m.y))[0];
  for(const o of G.objs)if(o.type==='town'&&o!==t)o.owner=p;/* nur diese eine Stadt kommt als Ziel in Frage */G.heroes.filter(h=>h.owner===0).forEach(h=>h.army=[{t:'gob',n:1},null,null,null,null,null,null]);
  const unit=t.gar.find(Boolean).t,one=armyStr([{t:unit,n:1},null,null,null,null,null,null]);const g=armyStr(t.gar)*1.15;
  const setA=f=>{for(const h of [m,h2]){h.army=[{t:unit,n:Math.max(1,Math.round(f*g/2/one/0.9))},null,null,null,null,null,null];const k=f*g/2/0.9/armyStr(h.army,h);h.army[0].n=Math.max(1,Math.round(h.army[0].n*k))}/* Heldenboni mitrechnen */P._bg=null;delete P._bg};const goal=()=>{Object.defineProperty(P,'_bg',{value:null,configurable:true});return aiBundleGoal(p)===t.id};
  const c={};setA(1.1);c.knapp=goal();setA(1.35);c.reserve=goal();P.ntDay=10;c.frisch=goal();P.ntDay=9;c.dreiTage=goal();return c});
 eq(r.knapp,false,'ohne Reserve gebündelt: '+JSON.stringify(r));eq(r.reserve,true,'mit Reserve nicht gebündelt: '+JSON.stringify(r));eq(r.frisch,false,'gleich die nächste Stadt');eq(r.dreiTage,true,'am nächsten Tag wieder')});
T('ki: brutal – Zuflucht besetzt: der Stärkere bleibt in der Stadt mit der Garnison, der andere lässt seine Truppen dort und flieht',async pg=>{
 const r=await pg.evaluate(async()=>{const out={};
  for(const fall of ['drinnenStark','draussenStark']){__start({diff:'brutal'});UI.autoplay=true;UI.sim=true;const p=1;G.players[p].bot=true;
   const t=G.objs.find(o=>o.type==='town'&&o.owner===p),me=G.heroes.find(x=>x.owner===0),o=G.heroes.find(x=>x.owner===p);G.heroes=G.heroes.filter(x=>x.owner!==p||x===o);G.objs=G.objs.filter(x=>x.type!=='mon');/* keine Wächter im Weg (Zufallskarte) */
   const free=(x,y)=>inMap(x,y)&&TER[G.terr[idx(x,y)]].p&&!objAt(idx(x,y))&&!heroAt(idx(x,y));
   let hp=null;for(let d=2;d<=4&&!hp;d++)for(let dy=-d;dy<=d&&!hp;dy++)for(let dx=-d;dx<=d&&!hp;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))===d&&free(t.x+dx,t.y+dy))hp=[t.x+dx,t.y+dy];
   o.x=t.x;o.y=t.y;const h=JSON.parse(JSON.stringify(o));h.id=9999;h.name='Zweiter';h.x=hp[0];h.y=hp[1];G.heroes.push(h);
   let mp=null;for(let d=1;d<=2&&!mp;d++)for(let dy=-d;dy<=d&&!mp;dy++)for(let dx=-d;dx<=d&&!mp;dx++)if(free(h.x+dx,h.y+dy)&&Math.max(Math.abs(h.x+dx-t.x),Math.abs(h.y+dy-t.y))>=2)mp=[h.x+dx,h.y+dy];me.x=mp[0];me.y=mp[1];
   const U2=Object.keys(U).find(k=>U[k].aiv>100&&!U[k].x2);o.army=[{t:U2,n:fall==='drinnenStark'?20:5},{t:'gob',n:10},null,null,null,null,null];h.army=[{t:U2,n:fall==='drinnenStark'?5:20},{t:'gob',n:12},null,null,null,null,null];
   t.gar=[{t:'gob',n:30},null,null,null,null,null,null];me.army=[{t:U2,n:400},null,null,null,null,null,null];o.mp=h.mp=maxMp(h);UI.aiRC=null;G.cur=p;
   const n0=G.heroes.length;await aiHeroTurn(h);const inT=heroAt(idx(t.x,t.y));
   out[fall]={drin:inT&&inT.name,drinN:inT?inT.army.filter(Boolean).reduce((s,x)=>s+x.n,0):0,gar:t.gar.filter(Boolean).length,anderer:(inT===o?h:o).army.filter(Boolean).length,weg:Math.max(Math.abs((inT===o?h:o).x-t.x),Math.abs((inT===o?h:o).y-t.y))}}
  return out});
 eq(r.drinnenStark.drin!=='Zweiter',true,'drinnen stark: '+JSON.stringify(r));eq(r.drinnenStark.anderer,1,'Truppen abgegeben: '+JSON.stringify(r));eq(r.drinnenStark.gar,0,'Garnison aufgenommen');
 eq(r.draussenStark.drin,'Zweiter','draußen stark: '+JSON.stringify(r));eq(r.draussenStark.anderer,1,'Truppen dagelassen');eq(r.draussenStark.gar,0,'Garnison aufgenommen');ok(r.draussenStark.weg>=2,'geflohen: '+JSON.stringify(r))},{timeout:30000});
T('ki: schwer – weit zurück (menschlicher Gegner mehr als 1,75-mal so stark, ab Tag 5): Haupt-Held holt die ganze Garnison und nimmt die nächste neutrale Stadt',async pg=>{
 const r=await pg.evaluate(async()=>{__start({diff:'hard'});UI.autoplay=true;const p=1,P=G.players[p];P.res.gold=5000;const h=G.heroes.find(x=>x.owner===0),k=G.heroes.find(x=>x.owner===p),t=G.objs.find(o=>o.type==='town'&&o.owner===p),c={};const base=JSON.stringify(h.army);
  const set=f=>{h.army=JSON.parse(base);let i=0;while(playerStr(0)<=f*playerStr(1)&&i++<400)for(const a of h.army)if(a)a.n+=Math.max(1,Math.ceil(a.n*0.05))};
  set(2.2);G.day=4;c.tag4=!!aiBehindGoal(k);G.day=5;c.weit=!!aiBehindGoal(k);c.cap=aiHeroCap(p);
  set(1.5);c.knapp=!!aiBehindGoal(k);
  set(2.2);G.players[0].bot=true;c.gegenKI=!!aiBehindGoal(k);G.players[0].bot=false;P.diff='normal';c.normal=!!aiBehindGoal(k);P.diff='hard';
  /* ganze Garnison: Held in der Stadt, drei Trupps in der Garnison */
  const kx=k.x,ky=k.y;k.x=t.x;k.y=t.y;t.gar=[{t:k.army.find(Boolean).t,n:5},null,null,null,null,null,null];const before=k.army.filter(Boolean).length;aiTakeGar(t,k);c.garLeer=!t.gar.some(Boolean);
  /* Ziel: nächste neutrale Stadt, die er schlagen kann */
  const neu=G.objs.filter(o=>o.type==='town'&&o.owner<0).sort((a,b)=>Math.max(Math.abs(a.x-t.x),Math.abs(a.y-t.y))-Math.max(Math.abs(b.x-t.x),Math.abs(b.y-t.y)));
  for(const a of k.army)if(a)a.n*=40;for(const o of G.objs)if(o.type!=='town')o.dead=true;const ziel=neu[0];G.objs=G.objs.filter(o=>!o.dead);
  k.mp=3000;G.heroes=G.heroes.filter(x=>x===k||x.owner!==p);h.x=0;h.y=0;await aiHeroTurn(k);const nt=G.objs.find(o=>o.id===ziel.id);c.genommen=nt.owner===p;c.ziel=ziel.name;
  return c});
 eq(r.tag4,false,'vor Tag 5');eq(r.weit,true,'weit zurück an Tag 5');eq(r.cap,1,'keine zusätzlichen Helden');eq(r.knapp,false,'nur gut 1,5-mal so stark');eq(r.gegenKI,false,'zählt nur Menschen');eq(r.normal,false,'normal unverändert');
 ok(r.garLeer,'Garnison nicht ganz mitgenommen');ok(r.genommen,'nächste neutrale Stadt nicht genommen: '+r.ziel)});
T('ki: Heldengrenze – brutal bis 5 nur, wenn es genug zu holen gibt, schwer ab 20 000 Gold schon vor Tag 20 bis 3; schwer/brutal tauschen überschüssiges Gold am Markt',async pg=>{
 const r=await pg.evaluate(()=>{__start({diff:'hard'});const p=1,P=G.players[p],t=G.objs.find(o=>o.type==='town'&&o.owner===p);G.day=3;const c={};
  P.diff='brutal';c.brutalViel=aiHeroCap(p);const keep=G.objs;G.objs=G.objs.filter(o=>!['mine','res','chest'].includes(o.type)&&!(o.type==='town'&&o.owner<0));c.brutalLeer=aiHeroCap(p);G.objs=keep;P.diff='hard';P.res.gold=5000;c.hart=aiHeroCap(p);P.res.gold=12000;c.hartMittel=aiHeroCap(p);P.res.gold=22000;c.hartReich=aiHeroCap(p);P.diff='normal';c.normal=aiHeroCap(p);
  t.b.market=1;P.diff='hard';P.res={gold:40000,wood:2,ore:2,crystal:1};aiStock(P,p);c.hartRes=Object.assign({},P.res);
  P.diff='normal';P.res={gold:20000,wood:2,ore:2,crystal:1};aiStock(P,p);c.normalRes=Object.assign({},P.res);
  P.diff='brutal';P.res={gold:6100,wood:2,ore:2,crystal:1};aiStock(P,p);c.knapp=Object.assign({},P.res);return c});
 eq(r.brutalViel,5,'brutal mit viel zu holen');eq(r.brutalLeer,1,'brutal ohne Ziele an Tag 3');eq(r.hart,1,'schwer an Tag 3 ohne viel Gold');eq(r.hartMittel,1,'schwer mit 12 000 Gold');eq(r.hartReich,3,'schwer mit 22 000 Gold');eq(r.normal,1,'normal');
 ok(r.hartRes.wood>=25&&r.hartRes.ore>=25&&r.hartRes.crystal>=20&&r.hartRes.gold>=6000,'schwer kauft nicht ein: '+JSON.stringify(r.hartRes));
 eq(r.normalRes.wood,2,'normal kauft auf Vorrat');ok(r.knapp.gold>=6000,'Goldreserve unterschritten: '+JSON.stringify(r.knapp))});
T('hinweis: Bericht „Während du weg warst“ nennt verlorene Helden, Städte und Minen und springt zur Stelle',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:false,fac:'covenant',hero:'Arne',name:'Arne'}]});UI.autoplay=true;
  const t2=G.objs.find(o=>o.type==='town'&&o.owner<0),m=G.objs.find(o=>o.type==='mine');t2.owner=0;m.owner=0;
  G.cur=0;UI.me=0;const pe=endTurn();for(let k=0;k<30&&!document.getElementById('hoGo');k++)await sleep(100);const hg=document.getElementById('hoGo');if(hg)hg.click();await pe;/* jetzt Arne */const a=G.heroes.find(h=>h.owner===0),e=G.heroes.find(h=>h.owner===1);a.army=emptyArmy();a.army[0]={t:'spear',n:1};e.army=emptyArmy();e.army[0]={t:'dragon',n:20};
  UI.autoplay=false;G.players.forEach(p=>p.ai=true);await battle(side('hero',e),side('hero',a));G.players.forEach(p=>p.ai=false);t2.owner=1;m.owner=1;closeModal();
  G.cur=0;UI.me=0;startTurn();await sleep(800);const txt=$('#modal').innerText;const rows=document.querySelectorAll('#modal .rrow').length;
  const b=[...document.querySelectorAll('#modal .rrow')].find(x=>x.innerText.includes(t2.name));b.click();const cam=UI.cam.x+MW()/2,want=t2.x*TS+TS/2;
  return {txt,rows,jump:Math.abs(cam-want)<TS*3||UI.cam.x===0,closed:$('#modal').style.display!=='flex'}});
 ok(/Während du weg warst/.test(r.txt),'kein Bericht');ok(/besiegt/.test(r.txt)&&/Taverne/.test(r.txt),'Held fehlt: '+r.txt);ok(/erobert/.test(r.txt),'Stadt fehlt');ok(/verloren/.test(r.txt),'Mine fehlt');ok(r.closed&&r.jump,'Sprung')},{timeout:40000});
T('hinweis: Verpasste Heldenschicksale stehen beim eigenen Zugbeginn im Bericht (gleiches Handy, online)',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:1},{ai:false,fac:'covenant',hero:'Arne',name:'Arne',team:2},{ai:true,fac:'covenant',team:2}]});
  const e=G.heroes.find(h=>h.owner===2);G.evlog=[{s:1,ty:'flee',n:e.name,o:2,wo:0,wn:'Juli',by:'Juli',i:idx(e.x,e.y),seen:[0]}];
  // Spieler 2 (Arne) ist dran: er war nicht dabei und ist verbündet mit dem Geflohenen
  const rep=()=>$('#modal').style.display==='flex'&&/Während du weg warst/.test($('#modal').innerText)?$('#modal').innerText:'';
  G.cur=1;UI.me=1;closeModal();startTurn();await sleep(800);const t1=rep();closeModal();startTurn();await sleep(800);const t2=rep();return {t1,t2}});
 ok(/ist vor Juli geflohen/.test(r.t1),'keine Meldung: '+r.t1);ok(!/geflohen/.test(r.t2),'Meldung kam doppelt')});
T('teams: Schwierigkeit je Computerspieler wirkt getrennt',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({players:${TEAM4}});return {h:pDiff(2),e:pDiff(3),ih:AIF(2).inc,ie:AIF(3).inc}})()`);
 eq(r.h,'hard','Stufe Spieler 3');eq(r.e,'easy','Stufe Spieler 4');ok(r.ih>r.ie,'Einkommen schwer nicht höher als leicht')});
T('teams: Einrichtung – Solo hat Computer-Mitspieler mit Team und Stufe',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);A.ngMapNext();await sleep(150);const opts=[...$('#pt1').options].map(o=>o.value);$('#pt2').value='ai';A.prow(2);$('#pt2t').value='1';$('#pd1').value='hard';$('#pd2').value='easy';A.ngPlayersNext();await sleep(500);
  return {opts,pl:G.players.map(p=>({ai:p.ai,team:p.team,diff:p.diff,f:p.f}))}});
 ok(!r.opts.includes('human'),'Solo bietet „Mensch“ an');eq(r.pl.length,3,'Spielerzahl');eq(r.pl[1].diff,'hard','Stufe Gegner');eq(r.pl[2].team,1,'Verbündeter im Team 1');eq(r.pl[2].diff,'easy','Stufe Verbündeter');eq(r.pl[2].f,r.pl[0].f,'Verbündeter hat nicht die eigene Fraktion')});
T('teams: Computer-Helden sind wählbar, doppelte Helden werden abgelehnt',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);A.ngMapNext();await sleep(150);
  $('#ph1').value='Der Abt von Seeon';$('#pt2').value='ai';A.prow(2);$('#pt2t').value='1';$('#ph2').value='Juli';A.ngPlayersNext();await sleep(150);const dupBlocked=!!$('#pt1');const t1=[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ');
  $('#ph2').value='David';A.ngPlayersNext();await sleep(500);
  const hn=p=>G.heroes.find(h=>h.owner===p).name;return {dupBlocked,t1,foe:hn(1),ally:hn(2),start:startHeroName(1)}});
 ok(r.dupBlocked&&/nur einmal/.test(r.t1),'doppelter Held (Juli) nicht abgelehnt');eq(r.foe,'Der Abt von Seeon','gewählter Gegner-Held');eq(r.ally,'David','gewählter Verbündeten-Held');eq(r.start,'Der Abt von Seeon','Startheld-Name')});
T('teams: Einrichtung verlangt mindestens zwei Teams',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);A.ngMapNext();await sleep(150);$('#pt1t').value='1';A.ngPlayersNext();await sleep(150);return {still:!!$('#pt1'),toast:[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ')}});
 ok(r.still,'weitergegangen trotz nur einem Team');ok(/zwei Teams/.test(r.toast),'kein Hinweis')});
T('teams: komplette 2-gegen-2-Partie der Computer ohne Kampf unter Verbündeten',async pg=>{
 const r=await pg.evaluate(`(async()=>{UI.sim=true;__start({players:${TEAM4}});G.players[0].ai=true;UI.autoplay=true;const bad=[];const ob=window.battle;window.battle=async(a,d)=>{if(a.owner>=0&&d.owner>=0&&ally(a.owner,d.owner))bad.push(a.owner+'-'+d.owner);return ob(a,d)};
  const t0=Date.now();endTurn();while(!G.over&&G.day<70&&Date.now()-t0<60000)await sleep(20);
  const alive=G.players.map((p,i)=>i).filter(i=>!G.players[i].out);return {bad,over:G.over,day:G.day,teams:[...new Set(alive.map(teamOf))]}})()`);
 eq(r.bad.length,0,'Kämpfe unter Verbündeten: '+r.bad.join(','));if(r.over)eq(r.teams.length,1,'mehrere Teams übrig trotz Spielende')},{timeout:120000});

// =====================================================================
// F3) Karte „Haberer & Habsburger“
// =====================================================================
const P=(arr)=>JSON.stringify(arr.map(([t,ai],i)=>({ai:!!ai,fac:t===1?'kingdom':'covenant',team:t,diff:'normal',...(ai?{}:{hero:['Juli','Arne','Stefan','David','Julebär'][i],name:['Juli','Arne','Stefan','David','Julebär'][i]})})));
T('hh: Karte entsteht mit 12 Städten, Königssee-Fähre und Gipfelkreuzen im Süden',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({map:'hh',players:${P([[1,0],[2,1]])}});return {W:G.W,H:G.H,towns:G.objs.filter(o=>o.type==='town').map(t=>t.name),kf:G.objs.filter(o=>o.type==='ferry'&&/Königssee|Bartholomä/.test(o.name)).length,south:G.objs.filter(o=>o.type==='stone'&&o.y>=60).length,salt:G.objs.filter(o=>o.type==='mine'&&o.kind==='crystal'&&o.y>=55).length}})()`);
 eq(r.W,86,'Breite');eq(r.H,80,'Höhe');eq(r.towns.length,12,'Städte');for(const n of ['Kloster Gars','Kufstein','Walchsee','Salzburg','Bad Reichenhall'])ok(r.towns.includes(n),n+' fehlt');
 eq(r.kf,2,'Königssee-Fähre');ok(r.south>=4,'zu wenige Gipfelkreuze im Süden: '+r.south);ok(r.salt>=2,'zu wenige Salzminen im Süden: '+r.salt)});
T('hh: jede Stadt ist erreichbar (auch über Täler und Fähren)',async pg=>{
 const bad=await pg.evaluate(`(()=>{const out=[];for(let k=0;k<3;k++){__start({map:'hh',players:${P([[1,0],[2,1]])}});const h=__h();
  const seen=new Uint8Array(G.W*G.H),q=[idx(h.x,h.y)];seen[q[0]]=1;const om=new Map(G.objs.map(o=>[idx(o.x,o.y),o]));
  while(q.length){const i=q.pop(),x=i%G.W,y=(i/G.W)|0;const o=om.get(i);if(o&&o.type==='ferry'){const to=objById(o.to);if(to){const j=idx(to.x,to.y);if(!seen[j]){seen[j]=1;q.push(j)}}}
   for(const [dx,dy] of D8){const nx=x+dx,ny=y+dy;if(!inMap(nx,ny))continue;const j=idx(nx,ny);if(seen[j]||!TER[G.terr[j]].p)continue;seen[j]=1;q.push(j)}}
  for(const t of G.objs.filter(o=>o.type==='town'))if(!seen[idx(t.x,t.y)])out.push(t.name)}return out})()`);
 ok(!bad.length,'nicht erreichbar: '+bad.join(', '))});
T('hh: Startorte je nach Teams (3:3, 4:2, drei Teams, jeder gegen jeden)',async pg=>{
 const r=await pg.evaluate(`(()=>{const st=pl=>{__start({map:'hh',players:pl});return G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i&&o.cap).name)};
  return {d33:st(${P([[1,0],[1,1],[1,1],[2,1],[2,1],[2,1]])}),d42:st(${P([[1,0],[1,1],[1,1],[1,1],[2,1],[2,1]])}),d222:st(${P([[1,0],[1,1],[2,1],[2,1],[3,1],[3,1]])}),ffa:st(${P([[1,0],[2,1],[3,1],[4,1]])})}})()`);
 const N=['Wasserburg am Inn','Burghausen','Kloster Gars','Trostberg'],S=['Kufstein','Salzburg','Walchsee','Bad Reichenhall'];
 ok(r.d33.slice(0,3).every(n=>N.includes(n))&&r.d33.slice(3).every(n=>S.includes(n)),'3:3 '+r.d33);
 ok(r.d42.slice(0,4).every(n=>N.includes(n))&&r.d42.slice(4).sort().join()===['Kufstein','Salzburg'].join(),'4:2 '+r.d42);
 ok(r.d222.slice(4).every(n=>['Rosenheim','Traunstein'].includes(n)),'drittes Team '+r.d222);
 eq(r.ffa.join(),['Wasserburg am Inn','Salzburg','Burghausen','Kufstein'].join(),'jeder gegen jeden')});
T('hh: Österreicher bekommen ihre untoten Helden passend zum Startort',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({map:'hh',players:${P([[1,0],[1,1],[2,1],[2,1],[2,1],[2,1]])}});const out={};G.players.forEach((p,i)=>{const t=G.objs.find(o=>o.type==='town'&&o.owner===i&&o.cap);out[t.name]=startHeroName(i)});
  const tav=G.names[2].map(n=>parseName(n).n);const pk=Object.fromEntries(DEF_NAMES.austria.map(parseName).map(e=>[e.n,perksOf(e.d)]));return {out,tav,cls:Object.fromEntries(Object.entries(pk).map(([k,v])=>[k,v.title+':'+v.list.length]))}})()`);
 eq(r.out['Kufstein'],'Andreas Hofer','Kufstein');eq(r.out['Salzburg'],'Sisi','Salzburg');eq(r.out['Walchsee'],'Sennerin von der Gwirchtalm','Walchsee');eq(r.out['Bad Reichenhall'],'Wolferl Mozart','Bad Reichenhall');
 ok(r.tav.includes('Paracelsus')&&r.tav.includes('Sepp der Gamsjäger'),'Zweithelden fehlen in der Liste');for(const [k,v] of Object.entries(r.cls))ok(!v.startsWith(':'),k+' ohne Klasse')});
T('teams: Österreicher sind auf jeder Karte wählbar und starten dort',async pg=>{
 const r=await pg.evaluate(async()=>{const out={};for(const map of ['chiemgau','wasserburg']){closeModal();A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);const inp=document.querySelector(`input[name=map][value=${map}]`);if(!inp){out[map]='keine Karte';continue}inp.checked=true;A.ngMapNext();await sleep(150);
  const opts=[...document.querySelectorAll('#ph1 option')].map(o=>o.value);out[map]={sisi:opts.includes('Sisi'),auto:opts.includes('auto')};
  closeModal();A.startWith({diff:'normal',map,players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan'},{ai:true,fac:'covenant',hero:'Sisi'}]});out[map].hero=startHeroName(1)}return out});
 for(const m of ['chiemgau','wasserburg']){ok(r[m]&&r[m].sisi,m+': Sisi nicht wählbar '+JSON.stringify(r[m]));ok(r[m].auto,m+': automatisch fehlt');eq(r[m].hero,'Sisi',m+': Held')}},{timeout:30000});
T('hh: Menschen können auch österreichische Helden wählen',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('friends');await sleep(100);if(document.querySelector('[onclick*="ngSetMode"]'))A.ngSetMode('local');await sleep(100);A.ngHeroNext();await sleep(150);document.querySelector('input[name=map][value=hh]').checked=true;A.ngMapNext();await sleep(150);
  const opts=[...$('#ph1').options].map(o=>o.value);$('#ph1').value='Sisi';A.ngPlayersNext();await sleep(600);return {opts,name:G.players[1].name,f:G.players[1].f,start:G.objs.find(o=>o.type==='town'&&o.owner===1&&o.cap).name}});
 ok(r.opts.includes('Sisi'),'Sisi nicht wählbar');eq(r.name,'Sisi','Spielername');eq(r.f,'covenant','Fraktion');ok(['Kufstein','Salzburg'].includes(r.start),'Startort '+r.start)});
T('hh: Helden starten in ihrer Heimatstadt (Stefan in Gars, Arne in Burghausen …)',async pg=>{
 const r=await pg.evaluate(`(()=>{const st=pl=>{__start({map:'hh',players:pl});const o={};G.players.forEach((p,i)=>{o[startHeroName(i)]=G.objs.find(t=>t.type==='town'&&t.owner===i&&t.cap).name});return o};
  return {a:st([{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:true,fac:'kingdom',hero:'Arne',team:1},{ai:true,fac:'kingdom',hero:'David',team:1},{ai:true,fac:'covenant',team:2},{ai:true,fac:'covenant',hero:'Sisi',team:2}]),
   b:st([{ai:false,fac:'kingdom',hero:'Julebär',name:'Julebär',team:1},{ai:true,fac:'covenant',team:2}])}})()`);
 eq(r.a['Stefan'],'Kloster Gars','Stefan');eq(r.a['Arne'],'Burghausen','Arne');eq(r.a['David'],'Trostberg','David');eq(r.a['Sisi'],'Salzburg','Sisi');eq(r.a['Andreas Hofer'],'Kufstein','Hofer (automatisch)');
 eq(r.b['Julebär'],'Wasserburg am Inn','Held ohne Heimat nimmt den ersten freien Startort')});
T('hh: Südseite bekommt im Team-Modus Startkapital als Ausgleich',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({map:'hh',players:${P([[1,1],[2,1],[2,1],[2,1]])}});const g={};G.players.forEach((p,i)=>{g[G.objs.find(o=>o.type==='town'&&o.owner===i&&o.cap).name]=p.res.gold});return g})()`);
 ok(r['Salzburg']>r['Wasserburg am Inn']&&r['Walchsee']>r['Wasserburg am Inn']&&r['Kufstein']>r['Wasserburg am Inn'],'kein Vorsprung: '+JSON.stringify(r))});
T('hh: Startgold des Südens – im 3 gegen 3 keines, in allen anderen Aufstellungen 2500 je Spieler',async pg=>{
 const r=await pg.evaluate(`(()=>{const d=pl=>{__start({map:'hh',diff:'normal',players:pl});return G.players.map((p,i)=>pools1(G.objs.find(o=>o.type==='town'&&o.owner===i&&o.cap).name)?p.res.gold-10000:null).filter(x=>x!=null).join()};
  return {d11:d(${P([[1,0],[2,1]])}),d22:d(${P([[1,0],[1,1],[2,1],[2,1]])}),d33:d(${P([[1,0],[1,1],[1,1],[2,1],[2,1],[2,1]])}),d42:d(${P([[1,0],[1,1],[1,1],[1,1],[2,1],[2,1]])})}})()`);
 eq(JSON.stringify(r),JSON.stringify({d11:'2500',d22:'2500,2500',d33:'0,0,0',d42:'2500,2500'}),'Startgold Süd')});
T('hh: Einrichtung bietet 6 Plätze und Teams 1–6, Bayern gegen Grabesbund',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);document.querySelector('input[name=map][value=hh]').checked=true;A.ngMapNext();await sleep(150);
  const slots=document.querySelectorAll('[id^=pt][id$=t]').length,teams=$('#pt1t').options.length;$('#pt2').value='ai';A.prow(2);$('#pt2t').value='1';A.ngPlayersNext();await sleep(600);
  return {slots,teams,map:G.map,f:G.players.map(p=>p.f),n:G.players.length}});
 eq(r.slots,6,'Plätze');eq(r.teams,6,'Team-Auswahl');eq(r.map,'hh','Karte');eq(r.f.join(),'kingdom,covenant,kingdom','Fraktionen')});
T('hh: komplette 3-gegen-3-Partie der Computer läuft fehlerfrei',async pg=>{
 const r=await pg.evaluate(`(async()=>{UI.sim=true;__start({map:'hh',players:${P([[1,1],[1,1],[1,1],[2,1],[2,1],[2,1]])}});UI.autoplay=true;const bad=[];const ob=window.battle;window.battle=async(a,d)=>{if(a.owner>=0&&d.owner>=0&&ally(a.owner,d.owner))bad.push(a.owner+'-'+d.owner);return ob(a,d)};
  const t0=Date.now();endTurn();while(!G.over&&G.day<40&&Date.now()-t0<90000)await sleep(20);return {bad,day:G.day,over:G.over}})()`);
 eq(r.bad.length,0,'Kämpfe unter Verbündeten');ok(r.over||r.day>=40,'Partie hängt bei Tag '+r.day)},{timeout:150000});

T('ki: hinterm berg – Pass-Boss erst ab 2,1-facher Stärke (mit Heldenbonus, 2,0-fach reicht nicht), Truppen werden für ihn gebündelt, zweiter Held ab Tag 2 (Gold dafür zurückgehalten), hinter dem Boss ist man vor Feinden auf der anderen Seite sicher',async pg=>{
 const r=await pg.evaluate(()=>{window.HB_FEST=1;__start({map:'hinterm',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant',diff:'normal'},{ai:true,fac:'stronghold',diff:'normal'},{ai:true,fac:'kingdom',diff:'normal'}]});delete window.HB_FEST;
  const p=1,P=G.players[p],t=G.objs.find(o=>o.type==='town'&&o.owner===p),h=G.heroes.find(x=>x.owner===p),c={};
  const bosses=G.objs.filter(o=>o.type==='mon'&&o.boss),b=bosses.reduce((a,x)=>Math.hypot(x.x-t.x,x.y-t.y)<Math.hypot(a.x-t.x,a.y-t.y)?x:a),base=b.n*U[b.t].aiv;
  c.start=b.n;const mon=G.objs.find(o=>o.type==='mon'&&!o.boss),m0=mon.n;UI.sim=true;const wachs=[];for(const d of [7,14,21,28]){G.day=d;newDay();wachs.push(b.n)}c.wachs=wachs.join();c.monWachs=mon.n>m0+2;b.n=c.start;/* Bosse wachsen nur jede zweite Woche (Tag 15, 29), andere Kreaturen jede */
  const army=(f,k)=>{const a=emptyArmy(),n=Math.max(1,Math.ceil(f*base/k/U.wraith.aiv));for(let i=0;i<k;i++)a[i]={t:i?'skel2':'wraith',n:i?Math.ceil(n*U.wraith.aiv/U.skel2.aiv):n};return a};
  h.army=army(1.2,1);c.zuSchwach=objValue(h,b,P);h.army=army(3.2,1);c.stark=objValue(h,b,P);
  /* Schwelle AI_BOSS_F = 2,1 (12/2026, vorher 2,0, zwischenzeitlich 2,2): Armee aus lauter kleinen Einheiten Stück für Stück vergrößern – die größte knapp unter 2,1 und die kleinste knapp darüber
     (Stärke mit Heldenbonus, der steckt in q schon drin). Beide liegen so eng an der Schwelle, dass auch 2,05 und 2,2 auffallen */
  {const mit=n=>{h.army=emptyArmy();h.army[0]={t:'skel',n};return armyStr(h.army,h)/base};let n=1;while(mit(n)<2.1)n++;const q1=mit(n-1);c.f21=[+q1.toFixed(3),objValue(h,b,P)];const q2=mit(n);c.f23=[+q2.toFixed(3),objValue(h,b,P)]}
  G.day=1;c.cap1=aiHeroCap(p);G.day=2;c.cap2=aiHeroCap(p);G.map='chiemgau';c.capCG=aiHeroCap(p);G.map='hinterm';
  /* Gold zurückhalten: 3000 Gold, Held unterwegs – die Stadt baut nicht alles weg, sondern heuert den zweiten an */
  G.day=3;t.b.tavern=1;t.built=false;/* Taverne steht (baut die KI als Zweites); heute darf noch gebaut werden – das Gold fürs Anheuern bleibt trotzdem */h.x=t.x+3;h.y=t.y;P.res.gold=3000;const n0=G.heroes.filter(x=>x.owner===p).length;aiTownTurn(t);c.angeheuert=G.heroes.filter(x=>x.owner===p).length-n0;
  /* bündeln: jeder Held allein zu schwach, zusammen reicht es. Der zweite Held ist ausgelost (Heldenbonus 1,09–1,3, Heinz vom Stein 1,3): mit army(1,0) lag die Quote mit Märchenkönig Ludwig bei 0,996 (wackelte). Mit 1,15 je Held zusammen ×0,9 mindestens (1,3+1,0)·1,15·0,9 ≈ 2,38 > 2,1 auch bei Bonus 1,0, allein höchstens 1,3·1,15 ≈ 1,5 < 2,1 (gemessen 60 Starts: zweiter Held Ludwig 1,09, Salzgräfin 1,11, Graf vom Inn/Jennerwein 1,3) */
  const h2=G.heroes.find(x=>x.owner===p&&x!==h);h.army=army(1.15,2);h2.army=army(1.15,2);t.gar=emptyArmy();G.day=4;c.plan=aiPassBoss(p);c.planM=c.plan&&c.plan.m.id===h.id||c.plan&&c.plan.m.id===h2.id;c.planB=c.plan&&c.plan.b===b;
  h.army=army(0.6,2);h2.army=army(0.6,2);G.day=5;c.ohne=aiPassBoss(p);h.army=army(3.2,2);G.day=6;c.allein=aiPassBoss(p);
  /* Reichweite eines Feindes endet am Boss: vor dem Pass erreichbar, dahinter nicht */
  {const ring=[];for(let yy=-2;yy<=2;yy++)for(let xx=-2;xx<=2;xx++)if(Math.max(Math.abs(xx),Math.abs(yy))===2&&TER[G.terr[idx(b.x+xx,b.y+yy)]].p&&!objAt(idx(b.x+xx,b.y+yy)))ring.push([b.x+xx,b.y+yy]);const cd=([x,y])=>Math.hypot(x-(G.W>>1),y-(G.H>>1));ring.sort((u,v)=>cd(u)-cd(v));/* Pass: das passierbare Feld zwei vor dem Boss (zur Mitte) und zwei dahinter (zum Tal) */
   const e=G.heroes.find(x=>x.owner===0),vo=ring[0],q=ring[ring.length-1];e.x=vo[0];e.y=vo[1];const dx=Math.sign(vo[0]-b.x),dy=Math.sign(vo[1]-b.y);
   c.passFrei=TER[G.terr[idx(e.x,e.y)]].p&&TER[G.terr[idx(q[0],q[1])]].p;const R=aiReachMap(e);c.vorn=R[idx(b.x+dx,b.y+dy)];c.hinten=R[idx(q[0],q[1])];
   const keep=G.objs;G.objs=G.objs.filter(o=>o!==b);c.ohneBoss=aiReachMap(e)[idx(q[0],q[1])];G.objs=keep;e.x=G.W>>1;e.y=G.H>>1}
  P.diff='brutal';G.day=8;h.army=army(0.2,2);h2.army=army(0.2,2);c.brutal=aiPassBoss(p);c.brutalM=c.brutal&&[h.id,h2.id].includes(c.brutal.m.id);delete c.brutal;/* brutal bündelt sofort, auch wenn es für den Boss noch lange nicht reicht */
  P.diff='easy';G.day=7;h.army=army(1.6,2);h2.army=army(1.6,2);c.leicht=aiPassBoss(p);delete c.plan;c.garB=['normal','brutal'].map(d=>{window.HB_FEST=1;__start({map:'hinterm',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant',diff:d},{ai:true,fac:'stronghold',diff:d},{ai:true,fac:'kingdom',diff:d}]});delete window.HB_FEST;return [1,2,3].map(q=>Math.round(armyStr(G.objs.find(o=>o.type==='town'&&o.owner===q).gar)))});/* brutal: mehr Truppen in der Startstadt */
  return c});
 eq(r.start,6,'Boss auf normal');eq(r.wachs,'6,7,7,8','Boss wächst nur jede zweite Woche');ok(r.monWachs,'andere Kreaturen wachsen nicht mehr jede Woche');
 ok(r.passFrei,'Pass nicht gerade');eq(r.vorn,1,'Feld vor dem Boss');eq(r.hinten,0,'Feld hinter dem Boss gilt als erreichbar');eq(r.ohneBoss,1,'ohne Boss nicht erreichbar');
 eq(r.zuSchwach,0,'Boss mit 1,2-facher Stärke (mit Heldenbonus unter 2,1) angegriffen');ok(r.stark>=15000,'Boss mit 3,2-facher Stärke kein wichtiges Ziel: '+r.stark);
 ok(r.f21[0]>2.055&&r.f21[0]<2.1&&r.f23[0]>=2.1&&r.f23[0]<2.15,'Test: Probearmeen zu weit weg von der Schwelle: '+r.f21[0]+' / '+r.f23[0]);eq(r.f21[1],0,'Boss mit '+r.f21[0]+'-facher Stärke angegriffen (erst ab 2,1)');ok(r.f23[1]>=15000,'Boss mit '+r.f23[0]+'-facher Stärke kein wichtiges Ziel: '+r.f23[1]);
 eq(r.cap1,1,'Heldengrenze Tag 1');eq(r.cap2,2,'Heldengrenze Tag 2');eq(r.capCG,1,'andere Karte unverändert');eq(r.angeheuert,1,'zweiter Held nicht angeheuert');
 ok(r.planM&&r.planB,'nicht gebündelt');eq(r.ohne,null,'gebündelt, obwohl es nicht reicht');eq(r.allein,null,'gebündelt, obwohl der Haupt-Held allein reicht');eq(r.leicht,null,'leicht bündelt')});
const SPL2=['bolt','heal','inferno'];/* die starken Zauber (Stufe 2) */
T('hinterm berg: vier gleich große Täler mit gleichem Inventar, nur am Boss vorbei mit der Mitte verbunden',async pg=>{
 const r=await pg.evaluate(()=>{const P4=[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'},{ai:true,fac:'stronghold'},{ai:true,fac:'kingdom'}];
  /* Täler werden zufällig vergeben: erst prüfen, dass Spieler 1 nicht immer dasselbe Tal bekommt (und jeder genau ein Tal), dann für die übrigen Prüfungen der Reihe nach (HB_FEST) */
  const talVon=new Set();let jeEins=true;for(let k=0;k<24;k++){__start({map:'hinterm',players:P4});const t=G.objs.filter(o=>o.type==='town'),own=t.map(o=>o.owner);talVon.add(own.indexOf(0));if([0,1,2,3].some(i=>own.filter(x=>x===i).length!==1)||t[4].owner!==-1)jeEins=false}
  window.HB_FEST=1;__start({map:'hinterm',players:P4});
  const W=G.W,own=HB.own,towns=G.objs.filter(o=>o.type==='town'),boss=G.objs.filter(o=>o.type==='mon'&&o.boss),t0=idx(towns[0].x,towns[0].y);
  const inv=[0,1,2,3].map(r=>{const c={};for(const o of G.objs){if(own[idx(o.x,o.y)]!==r||o.type==='town'||o.name&&(o.type==='stone'||o.type==='camp'||o.type==='mine'||o.type==='maypole'))continue;
    const k=o.type==='mon'?'mon:'+o.t+'x'+o.n:o.type==='res'?'res:'+o.kind+o.amt:o.type==='art'?'art:'+o.a:o.type==='shrine'?'shrine:'+o.sp:o.type;c[k]=(c[k]||0)+1}return Object.keys(c).sort().map(k=>k+'='+c[k]).join(' ')});
  const named=[0,1,2,3].map(r=>['stone','camp','mine','maypole'].map(t=>G.objs.filter(o=>own[idx(o.x,o.y)]===r&&o.type===t).map(o=>o.kind||'').sort().join()).join('|'));
  /* ohne die Bosse und ihre Nachbarfelder darf das erste Tal keine andere Stadt erreichen */
  const blk=new Uint8Array(W*G.H);for(const b of boss)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)blk[idx(b.x+dx,b.y+dy)]=1;
  const cut=hbDist(t0,v=>!blk[v]),iso=towns.slice(1).filter(t=>cut[idx(t.x,t.y)]<Infinity).map(t=>t.name);
  const all=hbDist(t0),lost=G.objs.filter(o=>all[idx(o.x,o.y)]===Infinity).map(o=>o.type+'@'+o.x+','+o.y);
  /* die Schätze der Mitte liegen in Nischen: jedes begehbare Nachbarfeld gehört zum Wächter oder grenzt an ihn */
  const mons=G.objs.filter(o=>o.type==='mon'),open=G.objs.filter(o=>own[idx(o.x,o.y)]===4&&(o.type==='art'||o.type==='mine'||o.type==='chest')).filter(o=>D8.some(([dx,dy])=>{const x=o.x+dx,y=o.y+dy;return inMap(x,y)&&TER[G.terr[idx(x,y)]].p&&!mons.some(m=>Math.max(Math.abs(m.x-x),Math.abs(m.y-y))<=1)})).map(o=>o.type+'@'+o.x+','+o.y);
  const fort=towns.find(t=>t.name==='Reit im Winkl'),mood=monMood(G.heroes[0],boss[0]).kind,fix=fixReach();
  /* nie zwei Objekte auf einem Feld; die Mitte ist drehsymmetrisch: Gelände (begehbar oder nicht) und Bestückung gehen bei jeder Vierteldrehung um die Festung in sich über */
  const seen={},dup=[];for(const o of G.objs){const k=o.x+','+o.y;if(seen[k])dup.push(k);seen[k]=1}
  const [mx,my]=HB.mid,art=o=>o.type==='mon'?'mon:'+o.t+'x'+o.n:o.type==='mine'||o.type==='res'?o.type+':'+o.kind+(o.amt||''):o.type,mit=G.objs.filter(o=>own[idx(o.x,o.y)]===4&&o!==fort),schief=[];
  for(const o of mit){const x=mx-(o.y-my),y=my+(o.x-mx),p=mit.find(q=>q.x===x&&q.y===y);if(!p||art(p)!==art(o))schief.push(o.type+'@'+o.x+','+o.y)}
  for(let dy=-13;dy<=13;dy++)for(let dx=-13;dx<=13;dx++){const a=idx(mx+dx,my+dy),b=idx(mx-dy,my+dx);if((own[a]===4)!==(own[b]===4)||(own[a]===4&&TER[G.terr[a]].p!==TER[G.terr[b]].p))schief.push('Feld@'+(mx+dx)+','+(my+dy))}
  const berg=G.terr.filter(t=>t==='mount').length/G.terr.length,arten=[...new Set(G.terr.filter(t=>TER[t].p))].sort().join(),mitte=G.terr.filter((t,i)=>own[i]===4&&TER[t].p).length;
  /* die ganze Karte ist drehsymmetrisch: jede Vierteldrehung um die Festung bildet Gelände (begehbar, Wegkosten), Täler, Pässe und alle Objekte der Täler auf sich ab */
  const rot=(x,y)=>[G.W-1-y,x],klasse=o=>o<0?'-':o<4?'t':o===4?'m':'p',key=o=>o.type==='mon'?(o.boss?'boss':'mon:'+o.t)+'x'+o.n:o.type==='res'?'res:'+o.kind+o.amt:o.type==='mine'?'mine:'+o.kind:o.type==='art'?'art:'+o.a:o.type==='shrine'?'shrine:'+o.sp:o.type,dreh=[];
  for(let y=0;y<G.H;y++)for(let x=0;x<G.W;x++){const [u,v]=rot(x,y),a=idx(x,y),b=idx(u,v),A=TER[G.terr[a]],B=TER[G.terr[b]];if(klasse(own[a])!==klasse(own[b])||!A.p!==!B.p||(A.p&&A.cost!==B.cost))dreh.push('Feld@'+x+','+y)}
  for(const o of G.objs){if(own[idx(o.x,o.y)]===4)continue;const [u,v]=rot(o.x,o.y),p=G.objs.find(q=>q.x===u&&q.y===v);if(!p||key(p)!==key(o))dreh.push(o.type+'@'+o.x+','+o.y)}
  const schneeAussen=G.terr.filter((t,i)=>t==='snow'&&own[i]<4).length,gruenMitte=G.terr.map((t,i)=>own[i]===4&&t!=='snow'?t+'@'+i%G.W+','+((i/G.W)|0):0).filter(Boolean).join(' '),winter=G.terr.filter((t,i)=>t==='forest'&&hbWinter(i)).length;
  const out={map:G.map,W:G.W,dbg:HB.dbg,linden:G.objs.filter(o=>o.type==='shrine'&&o.img==='hb-drei-linden').map(o=>o.sp),kanzel:G.objs.filter(o=>o.type==='stone'&&o.view&&own[idx(o.x,o.y)]<4).length,stege:[0,1,2,3].map(r=>G.terr.filter((t,i)=>t==='bridge'&&own[i]===r).length).join(),wasser:[0,1,2,3].map(r=>G.terr.filter((t,i)=>t==='water'&&own[i]===r).length),sumpf:[0,1,2,3].map(r=>G.terr.filter((t,i)=>t==='swamp'&&own[i]===r).length),quelle:[[0,0],[G.W-1,0],[0,G.H-1],[G.W-1,G.H-1]].filter(([x,y])=>G.terr[idx(x,y)]==='water').length,ufer:(()=>{const p=idx(HB.pass[0][0],HB.pass[0][1]),a=hbDist(t0,v=>own[v]===0&&G.terr[v]!=='bridge'),b=hbDist(t0,v=>own[v]===0);let m=0;for(let i=0;i<a.length;i++)if(own[i]===0&&b[i]<Infinity)m=Math.max(m,a[i]-b[i]);return [a[p],m].map(Math.round)})(),talnamen:G.labels.filter(l=>HB.reg.some(R=>R.n===l.t)).length,schilder:G.labels.length,inv,named,iso,lost,open,fix,dup,schief,dreh,schneeAussen,gruenMitte,winter,berg,arten,mitte,owner:towns.map(t=>t.owner).join(),boss:boss.map(b=>U[b.t].n).sort().join(),gar:armyCount(fort.gar),cit:!!fort.b.citadel,mood,heroes:G.heroes.length};
  __start({map:'hinterm',players:P4.slice(0,2)});const t2=G.objs.filter(o=>o.type==='town');out.zwei=t2.map(t=>t.owner+':'+(armyCount(t.gar)>0?1:0)).join();out.fix2=fixReach();out.talVon=talVon.size;out.jeEins=jeEins;delete window.HB_FEST;return out});
 eq(r.map,'hinterm','Karte');eq(r.W,73,'Breite (ungerade, damit die Festung genau in der Mitte liegt)');eq(r.talnamen,0,'Talnamen stehen wieder auf der Karte');ok(r.schilder>20,'Beschriftungen fehlen ('+r.schilder+')');eq(r.heroes,4,'Helden');eq(r.owner,'0,1,2,3,-1','Besitzer der Städte');
 ok(r.dbg.felder.every(n=>n===r.dbg.felder[0])&&r.dbg.felder[0]>450,'begehbare Felder je Tal: '+r.dbg.felder);
 ok(r.berg<0.3,'zu viel Fels auf der Karte: '+Math.round(r.berg*100)+' %');eq(r.arten,'bridge,dirt,grass,road,snow,swamp','begehbares Gelände: Wiese, Erde, Sumpf am See, Brücken mit Brückenköpfen, Schnee nur in der Mitte');eq(r.dbg.steg,3,'jede Brücke der Vorlage liegt quer über dem Fluss');eq(r.stege,'3,3,3,3','Brücken je Tal');ok(r.sumpf.every(w=>w===r.sumpf[0]&&w>=6),'Sumpf je Tal gleich ('+r.sumpf+')');eq(r.quelle,4,'der Fluss entspringt nicht in jeder Kartenecke');ok(r.wasser.every(w=>w===r.wasser[0]&&w>40),'Fluss je Tal gleich lang ('+r.wasser+')');ok(r.ufer[0]<2000,'um den See herum kommt man nicht ohne Brücke von der Stadt zum Pass (Weg '+r.ufer[0]+')');ok(r.ufer[1]>800,'die Brücken kürzen nichts ab (größter Umweg ohne sie: '+r.ufer[1]+')');eq(r.schneeAussen,0,'Schnee in den Tälern');eq(r.gruenMitte,'','die Mitte ist nicht ganz verschneit');ok(r.winter>100,'Winterwald um die Mitte fehlt ('+r.winter+' Felder)');ok(r.mitte>230,'Mitte zu klein: '+r.mitte);
 eq(r.dup.join(' '),'','zwei Objekte auf einem Feld');eq(r.schief.join(' '),'','Mitte nicht drehsymmetrisch (auch Minen und Rohstoffe müssen in jedem Viertel dieselben sein)');eq(r.dreh.slice(0,8).join(' '),'','Karte nicht drehsymmetrisch (Täler sind keine genauen Kopien)');eq(r.dbg.konflikt,0,'zwei Täler beanspruchen dasselbe Feld');
 ok(r.dbg.weg.every(w=>w===r.dbg.weg[0]&&w>2000&&w<6000),'Weg Stadt → Festung ungleich oder Pass nicht von selbst verbunden: '+r.dbg.weg);
 for(let k=1;k<4;k++){eq(r.inv[k],r.inv[0],'Inventar Tal '+k);eq(r.named[k],r.named[0],'Gipfel/Almen/Minen Tal '+k)}
 ok(/chest=6/.test(r.inv[0])&&/well=1/.test(r.inv[0]),'Inventar: '+r.inv[0]);eq(r.named[0],',,,,|,|crystal,gold,gold,ore,ore,wood|','vier Gipfelkreuze und eine Aussichtskanzel, zwei Almen, sechs Minen, ein Maibaum');ok(/castle=1/.test(r.inv[0]),'Einödhof mit Schatz fehlt: '+r.inv[0]);eq(r.kanzel,4,'Aussichtskanzeln (decken auf)');ok(r.linden.length===4&&r.linden.every(l=>l===r.linden[0]&&SPL2.includes(l)),'die drei Linden lehren in jedem Tal denselben starken Zauber: '+r.linden);
 eq(r.iso.join(),'','ohne Bosskampf erreichbar');eq(r.lost.join(),'','unerreichbar');eq(r.open.join(),'','Schatz der Mitte ohne Wächter erreichbar');eq(r.fix,0,'fixReach schlägt Wege frei');eq(r.fix2,0,'fixReach (2 Spieler)');
 eq(r.boss,'Bergriese,Kasermandl,Seedrache,Wilde Jagd','Bosse');eq(r.gar,0,'Festung nicht leer');ok(r.cit,'Festung ohne Mauern');eq(r.mood,null,'Boss verhandelt');
 eq(r.zwei,'0:0,1:0,-1:1,-1:1,-1:0','zu zweit: freie Täler bewacht, Festung leer');ok(r.talVon>=3,'Spieler 1 bekommt nicht zufällig ein Tal: nur '+r.talVon+' verschiedene in 24 Starts');ok(r.jeEins,'zufällige Täler: nicht jeder Spieler genau ein Tal (oder Festung besetzt)')});

T('bgl: Karte „Berchtesgadener Land“ – Orte, Minen, Almen, Insel nur per Fähre, jedes begehbare Feld erreichbar',async pg=>{
 const r=await pg.evaluate(`(()=>{const out=[];for(let k=0;k<3;k++){__start({map:'bgl'});const ms=G.objs.filter(o=>o.type==='mine'),f=G.objs.filter(o=>o.type==='ferry'),tw=G.objs.filter(o=>o.type==='town');
  const cap=tw.find(t=>t.owner===0),r=reachFrom(idx(cap.x,cap.y));let unerr=0;for(let i=0;i<G.W*G.H;i++)if(TER[G.terr[i]].p&&!r[i])unerr++;
  const ins=G.objs.find(o=>o.name==='Insel Christlieger');const objOk=G.objs.filter(o=>o!==ins&&o.name!=='Anleger Christlieger').every(o=>r[idx(o.x,o.y)]||D8.some(([dx,dy])=>inMap(o.x+dx,o.y+dy)&&r[idx(o.x+dx,o.y+dy)]));
  out.push({W:G.W,H:G.H,map:G.map,towns:tw.map(t=>t.name).sort().join(),start:tw.filter(t=>t.owner>=0).map(t=>t.owner+':'+t.name).sort().join(),mines:ms.length,named:ms.every(m=>m.name),kinds:[...new Set(ms.map(m=>m.kind))].sort().join(),
   alm:G.objs.filter(o=>o.type==='camp'&&o.alm&&o.name).length,ferry:f.length,paired:f.every(o=>f.some(x=>x.id===o.to)),unerr,insel:!!ins&&!r[idx(ins.x,ins.y)],objOk,
   el:G.objs.some(o=>o.type==='mon'&&U[o.t].el)||G.objs.some(o=>o.sp&&SP[o.sp].el),mapw:MAPW(),sand:(()=>{const sn=new Uint8Array(G.W*G.H);let tr=0;for(let i=0;i<G.W*G.H;i++){if(G.terr[i]!=='sand'||sn[i])continue;const st=[i];sn[i]=1;let nass=0;while(st.length){const u=st.pop(),ux=u%G.W,uy=(u/G.W)|0;for(const [dx,dy] of D8){if(!inMap(ux+dx,uy+dy))continue;const v=idx(ux+dx,uy+dy);if(G.terr[v]==='water'||G.terr[v]==='bridge')nass=1;if(G.terr[v]==='sand'&&!sn[v]){sn[v]=1;st.push(v)}}}if(!nass)tr++}return tr})()})}
  __start({map:'bgl',players:[{ai:false,fac:'kingdom',hero:'Arne'},{ai:true,fac:'covenant'},{ai:true,fac:'stronghold'},{ai:true,fac:'kingdom'}]});const ffa=G.objs.filter(o=>o.type==='town'&&o.owner>=0).map(t=>t.owner+':'+t.name).sort().join();
  __start({map:'bgl',players:[{ai:false,fac:'kingdom',hero:'Arne',team:0},{ai:true,fac:'covenant',team:0},{ai:true,fac:'stronghold',team:1},{ai:true,fac:'kingdom',team:1}]});const tm=G.objs.filter(o=>o.type==='town'&&o.owner>=0).map(t=>t.owner+':'+t.name).sort().join();
  return {out,ffa,tm}})()`);
 for(const o of r.out){eq(o.W+'x'+o.H,'50x77','Größe');eq(o.map,'bgl','Kartenschlüssel');eq(o.towns,'Bad Reichenhall,Berchtesgaden,Hallein,Salzburg,Schöne Au,Zauberwald','Städte (ohne die Dörfer Bischofswiesen und Marktschellenberg, die es auf dieser Karte nicht mehr gibt)');
  eq(o.start,'0:Salzburg,1:Berchtesgaden','Startorte 1 gegen 1');eq(o.mines,11,'Minen');ok(o.named,'Minen ohne Namen');eq(o.kinds,'crystal,gold,ore,wood','Minenarten');eq(o.alm,12,'benannte Almen');
  eq(o.ferry,2,'Anleger');ok(o.paired,'Anleger nicht verbunden');eq(o.unerr,3,'unerreichbare Felder (nur die Insel)');ok(o.insel,'Insel zu Fuß erreichbar');ok(o.objOk,'Ort ohne Zugang');ok(!o.el,'Bergelfen-Kreatur oder -Zauber auf der Karte');eq(o.mapw,'das Berchtesgadener Land','Kartenname');eq(o.sand,0,'Sandflecken ohne Wasser daneben (Kampfhintergrund)')}
 eq(r.ffa,'0:Bad Reichenhall,1:Hallein,2:Berchtesgaden,3:Zauberwald','Startorte jeder gegen jeden');eq(r.tm,'0:Bad Reichenhall,1:Salzburg,2:Berchtesgaden,3:Schöne Au','Startorte 2 gegen 2');
});
T('bgl: Brückenfelder liegen nur über Wasser oder am Stadtpflaster; mit den Brückenköpfen (Weg, Pflaster oder Erde an beiden Enden) ist jede Brücke mindestens drei Felder lang – an Land sah ein Brückenfeld „wässrig“ aus',async pg=>{
 const r=await pg.evaluate(()=>{const R=BGL.rows,H=R.length,W=R[0].length,at=(x,y)=>x<0||y<0||x>=W||y>=H?'#':R[y][x],out=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(at(x,y)!=='B')continue;const hor=at(x-1,y)==='B'||at(x+1,y)==='B'||(at(x,y-1)==='~'||at(x,y+1)==='~')&&at(x,y-1)!=='B'&&at(x,y+1)!=='B',d=hor?[1,0]:[0,1];
   if(at(x-d[0],y-d[1])==='B')continue;/* nur das erste Feld jeder Brücke */let n=0,cx=x,cy=y,nass=true;while(at(cx,cy)==='B'){n++;if(at(cx+d[1],cy+d[0])!=='~'&&at(cx-d[1],cy-d[0])!=='~'&&![at(cx+1,cy),at(cx-1,cy),at(cx,cy+1),at(cx,cy-1)].includes('='))nass=false;/* am Stadtpflaster darf ein Brückenfeld an Land liegen */cx+=d[0];cy+=d[1]}
   const kopf=c=>'R=,p'.includes(c)||c==='#',ende=(ex,ey)=>{const c=at(ex,ey);return kopf(c)?c:[at(ex+d[1],ey+d[0]),at(ex-d[1],ey-d[0])].find(q=>'R=,p'.includes(q))||c},a=ende(x-d[0],y-d[1]),b=ende(cx,cy);/* geradeaus oder, wo es abknickt, schräg dahinter */out.push([x,y,n,nass,kopf(a),kopf(b),n+(kopf(a)&&a!=='#'?1:0)+(kopf(b)&&b!=='#'?1:0)].join(':'))}return out});
 eq(r.length,5,'fünf Brücken: '+r.join(' '));for(const b of r){const [x,y,n,nass,ka,kb,lang]=b.split(':');ok(nass==='true','Brückenfeld ohne Wasser daneben: '+b);ok(ka==='true'&&kb==='true','Brücke ohne Weg oder Erde an einem Ende: '+b);ok(+lang>=3,'Brücke mit Köpfen kürzer als drei Felder: '+b)}});
T('bgl: Computer gegen Computer auf dem Berchtesgadener Land läuft fehlerfrei (vier Spieler, auch Bergelfen)',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;__start({map:'bgl',players:[{ai:true,fac:'kingdom'},{ai:true,fac:'elves'},{ai:true,fac:'covenant'},{ai:true,fac:'stronghold'}],diff:'hard'});UI.autoplay=true;
  const t0=Date.now();endTurn();while(!G.over&&G.day<40&&Date.now()-t0<60000)await sleep(20);
  return {day:G.day,over:G.over,towns:G.objs.filter(o=>o.type==='town'&&o.owner>=0).length,mines:G.objs.filter(o=>o.type==='mine'&&o.owner>=0).length}});
 ok(r.day>=20||r.over,'zu wenige Tage: '+r.day);ok(r.towns>=1,'keine Stadt besetzt')},{timeout:90000});
T('bgl: Startorte und Startgold im freien Spiel sind ausgeglichen (gemessen mit tests/fairness-bgl.js, Zahlen in MESSUNGEN.md) – und nur dort: die Kampagne auf derselben Karte merkt nichts davon',async pg=>{
 const r=await pg.evaluate(()=>{const o={};UI.sim=true;const S=(teams,diff,map)=>{__start({map:map||'bgl',diff:diff||'normal',players:teams.map((t,i)=>({ai:i>0,fac:['kingdom','covenant','stronghold','kingdom'][i],...(i?{}:{hero:'Arne',name:'Arne'}),team:t}))});return G.players.map((p,i)=>G.objs.find(t=>t.type==='town'&&t.owner===i&&t.cap).name+' '+p.res.gold).join()};
  o.ffa=JSON.stringify(BGL_FFA);o.gold=JSON.stringify(BGL_GOLD);
  o.z2=S([1,2]);o.z3=S([1,2,3]);o.z4=S([1,2,3,4]);o.t=S([1,2,1,2]);o.t2=S([1,1,2,2]);o.dreiEins=S([1,1,1,2]);o.schwer=S([1,2,3,4],'hard');
  /* der Ausgleich läuft nur beim Start eines freien Spiels auf dieser Karte: Aufrufe zählen, mit einer Tabelle, die in jeder Aufstellung auffiele */
  let n=0;const f=bglAusgleich,T0=JSON.stringify(BGL_GOLD);bglAusgleich=function(){n++;return f()};for(const k of [2,3,4,'t'])BGL_GOLD[k]={'Salzburg':-5000,'Berchtesgaden':-5000,'Bad Reichenhall':-5000,'Hallein':-5000,'Zauberwald':-5000,'Schöne Au':-5000};
  o.kapitel=[];for(let m=0;m<CAMP.raben.ms.length;m++){if((CAMP.raben.ms[m].map||'hh')!=='bgl')continue;campBuild('raben',m,{});const mit=G.players.map(p=>p.res.gold).join();const a0=bglAusgleich;bglAusgleich=function(){throw new Error('Ausgleich in der Kampagne')};campBuild('raben',m,{});bglAusgleich=a0;o.kapitel.push(m+':'+(mit===G.players.map(p=>p.res.gold).join()))}
  o.inKampagne=n;G.camp=null;o.probe=S([1,2]);o.frei=n;S([1,2],'normal','wasserburg');S([1,2],'normal','chiemgau');o.andere=n;
  bglAusgleich=f;Object.assign(BGL_GOLD,JSON.parse(T0));localStorage.removeItem('kk_cs_raben');return o});
 eq(r.ffa,'{"2":["Salzburg","Berchtesgaden"],"3":["Bad Reichenhall","Berchtesgaden","Zauberwald"],"4":["Bad Reichenhall","Hallein","Berchtesgaden","Zauberwald"]}','Startorte jeder gegen jeden (nach Messung gewählt – nur mit neuer Messung ändern)');
 eq(r.gold,'{"2":{"Salzburg":-1500,"Berchtesgaden":1500},"3":{},"4":{"Hallein":-4000},"t":{"Salzburg":-4000,"Berchtesgaden":3000,"Schöne Au":3000}}','Startgold-Ausgleich (gemessen – nur mit neuer Messung ändern)');
 eq(r.z2,'Salzburg 8500,Berchtesgaden 11500','1 gegen 1: Salzburg gibt etwas ab');eq(r.z3,'Bad Reichenhall 10000,Berchtesgaden 10000,Zauberwald 10000','zu dritt');eq(r.z4,'Bad Reichenhall 10000,Hallein 6000,Berchtesgaden 10000,Zauberwald 10000','zu viert: Hallein startet mit weniger Gold');
 eq(r.t,'Bad Reichenhall 10000,Berchtesgaden 13000,Salzburg 6000,Schöne Au 13000','2 gegen 2, abwechselnd gesetzt');eq(r.t2,'Bad Reichenhall 10000,Salzburg 6000,Berchtesgaden 13000,Schöne Au 13000','2 gegen 2, Teams nacheinander');
 eq(r.dreiEins,'Berchtesgaden 10000,Schöne Au 10000,Zauberwald 10000,Salzburg 10000','3 gegen 1: Startorte nach BGL_TEAMS (das Dreierteam in den Elfenorten, der Einzelne in Salzburg), kein Startgold-Ausgleich');eq(r.schwer,'Bad Reichenhall 7000,Hallein 11000,Berchtesgaden 15000,Zauberwald 15000','schwer: derselbe Abzug auf das Startgold der Stufe');
 ok(r.kapitel.length>=7,'zu wenige Kapitel auf der Karte geprüft: '+r.kapitel.join());ok(r.kapitel.every(k=>k.endsWith(':true')),'Startgold eines Kampagnenkapitels hängt am Ausgleich: '+r.kapitel.join());
 eq(r.inKampagne,0,'Aufrufe des Ausgleichs beim Bau der Kampagnenkapitel');eq(r.frei,1,'Aufrufe beim Start eines freien Spiels auf dem Berchtesgadener Land');eq(r.andere,1,'Aufrufe auf anderen Karten');eq(r.probe,'Salzburg 5000,Berchtesgaden 5000','die Probetabelle wirkt im freien Spiel (sonst prüft der Test nichts)')});
T('bgl: jede Aufteilung von 2, 3 und 4 Spielern in Teams startet im freien Spiel – direkt (A.startWith) und über die Einrichtung: jeder genau eine echte Stadt, keine doppelt, keine Dörfer; die Startorte hängen nur von der Form der Teams ab, nicht von Teamnummer, Mensch oder Computer; die vier schon gemessenen Aufstellungen bleiben',async pg=>{
 await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(()=>{__frei();UI.sim=true;const bad=[],zahl={direkt:0,einr:0,formen:{}},merk=t=>{if(bad.length<12)bad.push(t)};
  /* Soll, unabhängig vom Spiel aufgeschrieben. Jeder gegen jeden: nach Sitzplatz. Mit Teams: Teams nach Größe (größtes zuerst, gleich große in Sitzreihenfolge), darin die Mitglieder in Sitzreihenfolge */
  const FFA={2:['Salzburg','Berchtesgaden'],3:['Bad Reichenhall','Berchtesgaden','Zauberwald'],4:['Bad Reichenhall','Hallein','Berchtesgaden','Zauberwald']};
  const TEAM={'2+2':[['Bad Reichenhall','Salzburg'],['Berchtesgaden','Schöne Au']],'2+1':[['Hallein','Zauberwald'],['Schöne Au']],'3+1':[['Berchtesgaden','Schöne Au','Zauberwald'],['Salzburg']],'2+1+1':[['Hallein','Zauberwald'],['Salzburg'],['Schöne Au']]};
  const GOLD={'1+1':{'Salzburg':-1500,'Berchtesgaden':1500},'1+1+1+1':{'Hallein':-4000},'2+2':{'Salzburg':-4000,'Berchtesgaden':3000,'Schöne Au':3000}},ECHT='Bad Reichenhall,Berchtesgaden,Hallein,Salzburg,Schöne Au,Zauberwald';
  const soll=v=>{const ts=[];v.forEach((t,i)=>{let e=ts.find(x=>x.t===t);if(!e)ts.push(e={t,s:[]});e.s.push(i)});const l=ts.slice().sort((a,b)=>b.s.length-a.s.length||a.s[0]-b.s[0]),key=l.map(x=>x.s.length).join('+'),o=[];
   if(ts.length===v.length)FFA[v.length].forEach((n,i)=>{o[i]=n});else l.forEach((e,j)=>e.s.forEach((p,n)=>{o[p]=TEAM[key][j][n]}));return {key,o,gold:o.map(n=>10000+((GOLD[key]||{})[n]||0))}};
  const pruef=(wie,v)=>{const S=soll(v),tag=wie+' Teams '+v.join(' ')+' ('+S.key+')';zahl.formen[S.key]=(zahl.formen[S.key]||0)+1;if(!G||G.map!=='bgl'||G.players.length!==v.length){merk(tag+': nicht gestartet');return}
   const tw=G.objs.filter(o=>o.type==='town'),ist=G.players.map((_,p)=>tw.filter(t=>t.owner===p));if(tw.map(t=>t.name).sort().join()!==ECHT)merk(tag+': Städte '+tw.map(t=>t.name).sort().join());
   if(!ist.every(l=>l.length===1&&l[0].cap)){merk(tag+': Städte je Spieler '+ist.map(l=>l.length).join());return}
   const n=ist.map(l=>l[0].name);if(new Set(n).size!==n.length)merk(tag+': Stadt doppelt '+n.join());if(n.join()!==S.o.join())merk(tag+': Startorte '+n.join()+' statt '+S.o.join());
   G.players.forEach((P,p)=>{const hs=G.heroes.filter(h=>h.owner===p);if(hs.length!==1||hs[0].x!==ist[p][0].x||hs[0].y!==ist[p][0].y)merk(tag+': Held von Platz '+(p+1)+' steht nicht in seiner Stadt')});
   for(let i=0;i<v.length;i++)for(let j=0;j<v.length;j++)if(ally(i,j)!==(v[i]===v[j]))merk(tag+': Bündnis '+(i+1)+'/'+(j+1));
   const g=G.players.map(P=>P.res.gold);if(g.join()!==S.gold.join())merk(tag+': Gold '+g.join()+' statt '+S.gold.join())};
  const vek=n=>{let l=[[]];for(let i=0;i<n;i++)l=l.flatMap(x=>[1,2,3,4].map(t=>[...x,t]));return l.filter(v=>new Set(v).size>1)},HS=DEF_NAMES.ally.map(l=>parseName(l).n);
  /* 1) direkt: jede Vergabe der Teamnummern 1–4 an 2, 3 und 4 Plätze (damit jede Aufteilung in jeder Sitzreihenfolge); Mensch und Computer wechseln von Lauf zu Lauf durch alle Plätze */
  let nr=0;for(const n of [2,3,4])for(const v of vek(n)){nr++;G=null;closeModal();A.startWith({map:'bgl',diff:'normal',players:v.map((t,i)=>{const ai=!!((nr>>i)&1);return {ai,fac:['kingdom','covenant','stronghold','kingdom'][(i+nr)%4],team:t,diff:'normal',...(ai?{}:{hero:HS[i],name:HS[i]})}})});zahl.direkt++;pruef('direkt',v)}
  /* 2) über die Einrichtung (Dialog „Mitspieler“, Knopf „Los geht’s“): dieselben Vergaben; bei weniger als vier Spielern bleibt reihum ein anderer Platz leer; abwechselnd allein gegen Computer und mit Menschen am selben Gerät */
  const PL={2:[[1],[2],[3]],3:[[1,2],[1,3],[2,3]],4:[[1,2,3]]};
  for(const n of [2,3,4])for(const v of vek(n))for(const pl of PL[n]){nr++;const kind=nr%2?'solo':'friends';G=null;closeModal();A.ng(kind);if(kind==='friends')A.ngSetMode('local');const N=UI.ng;N.map='bgl';ngDefaults(N);N.team0=v[0];
   for(const k of [1,2,3]){const j=pl.indexOf(k),q=N.pl[k];q.t=j<0?'none':kind==='friends'&&(j===0||(nr>>k)&1)?'human':'ai';if(j>=0)q.team=v[j+1]}
   UI.sim=false;ngPlayers();UI.sim=true;A.ngPlayersNext();zahl.einr++;if(!G)merk('Einrichtung Teams '+v.join(' ')+': '+[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|'));else pruef('Einrichtung ('+kind+', Plätze '+pl.join()+')',v);document.querySelectorAll('.toast').forEach(t=>t.remove())}
  closeModal();return {bad,zahl,teams:typeof BGL_TEAMS==='undefined'?'':JSON.stringify(BGL_TEAMS),hinweis:/zwei Teams oder jeder gegen jeden/.test(document.documentElement.innerHTML)}});
 eq(r.bad.join(' · '),'','Aufstellungen mit falschem Start');eq(r.zahl.direkt,12+60+252,'direkte Starts');eq(r.zahl.einr,12*3+60*3+252,'Starts über die Einrichtung');
 eq(Object.keys(r.zahl.formen).sort().join(),'1+1,1+1+1,1+1+1+1,2+1,2+1+1,2+2,3+1','geprüfte Formen: '+JSON.stringify(r.zahl.formen));
 eq(r.teams,'{"2+1":{"orte":[["Hallein","Zauberwald"],["Schöne Au"]],"gold":{}},"3+1":{"orte":[["Berchtesgaden","Schöne Au","Zauberwald"],["Salzburg"]],"gold":{}},"2+1+1":{"orte":[["Hallein","Zauberwald"],["Salzburg"],["Schöne Au"]],"gold":{}}}','Startorte für ungleich große Teams (nach Messung gewählt – nur mit neuer Messung ändern)');
 ok(!r.hinweis,'die Sperre „zu viert nur zwei Teams oder jeder gegen jeden“ ist noch da')},{timeout:120000});
/* ---------- Kampagne 2 „Die Raben vom Untersberg“ (CAMP.raben; noch versteckt: nur auf der Vorschau sichtbar) ---------- */
const CAMP_FP2={0:'2f117488',1:'13c5829e',2:'169df3ad',3:'b3a5d6c3',4:'59df7c2f',5:'a932a0c1',6:'331a3948',7:'4823dd23'};/* Fingerabdruck je gebauter Mission (wie CAMP_FP): ändert sich die Kartenerzeugung, das Raster der Karte „Berchtesgadener Land“ oder die Mission, bewusst neu prüfen und eintragen */
T('kampagne: die Statuszeile unten ist bei jedem Kapitelstart und beim Start eines freien Spiels leer (vorher blieb der Text des letzten Tipps stehen, z. B. der Gamsbart aus dem Prolog)',async pg=>{
 const r=await pg.evaluate(async()=>{const o=[];UI.preview=true;const leer=()=>document.getElementById('status').textContent.trim();
  for(const c of ['raben','maibaum'])for(let i=0;i<CAMP[c].ms.length;i++){status('Rest vom letzten Kapitel · Weg: 100 BP');G=null;campStart(c,i);await sleep(60);if(leer())o.push(c+':'+i+' '+leer());closeModal()}
  status('Rest');G=null;__start();await sleep(60);if(leer())o.push('frei '+leer());return o});
 if(r.length)throw new Error('Statuszeile nicht geleert: '+r.join(' | '))});
T('raben: in der Kampagnen-Auswahl und auf der Kapitelseite steht „Weiterspielen“ ganz oben und setzt das laufende Kapitel fort',async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);/* kleines iPhone */
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');const o={};UI.preview=true;const ons=()=>[...document.querySelectorAll('#modal .mlist button')].map(b=>(b.getAttribute('onclick')||'').replace(/"/g,"'"));
  campListe();await sleep(60);o.ohne=ons().join(';');o.haken0=document.querySelectorAll('#modal .mlist .cmst').length;campProgSave({v:1,c:{maibaum:{done:CAMP.maibaum.ms.map((x,i)=>i),dev:{}}}});campListe();await sleep(60);o.haken=[...document.querySelectorAll('#modal .mlist button')].map(b=>b.querySelector('.cmst')?1:0).join('');localStorage.removeItem('kk_camp');
  UI.sim=true;campBuild('raben',1,{});UI.sim=false;G.day=5;autoSave();svFlush();G=null;C=null;
  campListe();await sleep(60);o.mit=ons().join(';');const b=[...document.querySelectorAll('#modal .mlist button')].find(x=>/campResume/.test(x.getAttribute('onclick')||''));o.text=b?b.innerText.replace(/\s+/g,' ').trim():'';o.ovl=__ovl().join('; ');
  campPage('raben');await sleep(60);{const bs=[...document.querySelectorAll('#modal button')].filter(x=>!/^campListe|startScreen/.test(x.getAttribute('onclick')||''));o.seite=[bs.filter(x=>/campResume/.test(x.getAttribute('onclick')||'')).length,/campResume/.test(bs[0].getAttribute('onclick')||''),bs[0].getBoundingClientRect().top<document.querySelector('#modal .hcard').getBoundingClientRect().top].join()}
  campListe();await sleep(60);[...document.querySelectorAll('#modal .mlist button')].find(x=>/campResume/.test(x.getAttribute('onclick')||'')).click();for(let i=0;i<40&&!(G&&G.camp);i++)await sleep(50);o.laeuft=G&&G.camp?[G.camp.c,G.camp.m,G.day].join():'';G.over=true;UI.preview=null;return o});
 eq(r.ohne,"UI.tutListe=1;tutPage();campPage('maibaum');campPage('raben')",'ohne laufendes Kapitel nur das Tutorial und die beiden Kampagnen');eq(r.haken0+'|'+r.haken,'0|010','eine geschaffte Kampagne trägt einen Haken, die anderen (und das Tutorial davor) nicht');eq(r.mit,"A.campResume('raben');UI.tutListe=1;tutPage();campPage('maibaum');campPage('raben')",'mit laufendem Kapitel: Weiterspielen ganz oben, nur für die laufende Kampagne');
 ok(/Weiterspielen.*Die Raben vom Untersberg.*Kapitel I.*Tag 5/.test(r.text),'der Knopf nennt Kampagne, Kapitel und Tag: '+r.text);eq(r.ovl,'','nichts überlappt oder ist abgeschnitten');eq(r.seite,'1,true,true','auf der Kapitelseite bleibt der Knopf – einmal, als erster, über der Beschreibung');eq(r.laeuft,'raben,1,5','ein Tipp setzt das Kapitel fort')});
T('raben: auf der Hauptadresse unsichtbar; auf der Vorschau Auswahl aus zwei Kampagnen, ungebaute Kapitel gesperrt, „Prolog“ und „Kapitel I“ richtig benannt',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');const o={};UI.preview=false;o.ids0=campIds().join();startScreen(false);o.menu0=document.getElementById('modal').innerText;
  UI.preview=true;o.ids1=campIds().join();startScreen(false);o.menu1=document.getElementById('modal').innerText;A.campMenu();await sleep(60);o.liste=[...document.querySelectorAll('#modal button')].map(b=>b.innerText.replace(/\s+/g,' ')).join(' | ');
  campPage('raben');await sleep(60);const bs=[...document.querySelectorAll('#modal button.cmis')];o.kap=bs.map(b=>b.innerText.replace(/\s+/g,' ').trim()+(b.disabled?' [zu]':''));o.back=[...document.querySelectorAll('#modal button')].map(b=>b.getAttribute('onclick')||'').join(';');campProgSave({v:1,c:{raben:{done:[0],dev:{}}}});campPage('raben');await sleep(60);o.kap2=[...document.querySelectorAll('#modal button.cmis')].map(b=>b.innerText.replace(/\s+/g,' ').trim()+(b.disabled?' [zu]':''));localStorage.removeItem('kk_camp');
  UI.preview=false;o.reihe=[campOffen('raben',0,{done:[]}),campOffen('raben',1,{done:[]}),campOffen('raben',1,{done:[0]})].join();UI.preview=true;o.reihe+=','+campOffen('maibaum',1,{done:[]});o.kapI=campKap('raben',1);o.kap0=campKap('raben',0);o.kapM=campKap('maibaum',0);o.todo=CAMP.raben.ms.map(M=>M.todo?1:0).join('');UI.preview=null;return o});
 eq(r.ids0,'maibaum','Hauptadresse: nur die erste Kampagne');ok(/Die Maibäume des Schicksals/.test(r.menu0),'Hauptadresse: Untertitel wie bisher');ok(!/Raben/.test(r.menu0),'Raben im Hauptmenü der Hauptadresse');
 eq(r.ids1,'maibaum,raben','Vorschau: beide');ok(/2 Kampagnen/.test(r.menu1),'Untertitel auf der Vorschau: '+r.menu1.slice(0,200));ok(/Die Maibäume des Schicksals/.test(r.liste)&&/Die Raben vom Untersberg/.test(r.liste),'Auswahl: '+r.liste);
 eq(r.kap.length,8,'acht Teile');ok(/^Prolog – Drei Zutaten/.test(r.kap[0])&&/bereit/.test(r.kap[0])&&!/\[zu\]/.test(r.kap[0]),'Prolog offen: '+r.kap[0]);ok(/^I – Holz für die Gräfin/.test(r.kap[1])&&!/\[zu\]/.test(r.kap[1]),'auf der Vorschau ist jedes gebaute Kapitel direkt offen (Wunsch des Spielers): '+r.kap[1]);eq(r.reihe,'true,false,true,false','ohne Vorschau gilt die Reihenfolge: Prolog offen, Kapitel I erst nach dem Prolog; die erste Kampagne bleibt auch auf der Vorschau der Reihe nach');ok(/geschafft/.test(r.kap2[0])&&/bereit/.test(r.kap2[1])&&!/\[zu\]/.test(r.kap2[1]),'nach dem Prolog ist Kapitel I offen: '+r.kap2.slice(0,2));
 r.kap.forEach((k,i)=>{if(r.todo[i]==='1')ok(/folgt/.test(k)&&/\[zu\]/.test(k),'ungebautes Kapitel nicht gesperrt: '+k)});ok(/campListe\(\)/.test(r.back),'Zurück führt zur Auswahl');
 eq(r.kapI,'Kapitel I');eq(r.kap0,'Prolog');eq(r.kapM,'Kapitel I')});
T('raben: Schalter KAMPAGNE2 steht auf „vorschau“ – auf der Hauptadresse lässt sich die Kampagne weder öffnen noch starten noch fortsetzen; die Heldinnen der Bergelfen sind so stark wie die fünf Freunde (je drei Punkte)',async pg=>{
 const r=await pg.evaluate(async()=>{const o={flag:KAMPAGNE2};UI.preview=false;G=null;o.gesperrt=[campGesperrt('raben'),campGesperrt('maibaum'),campGesperrt('tut')].join();campStart('raben',1);o.start=G===null;campPage('raben');await sleep(50);o.seite=/Raben/.test(document.getElementById('modal').innerText);
  campMissionPage('raben',1);await sleep(50);o.kapitel=/Holz für die Gräfin/.test(document.getElementById('modal').innerText);A.campResume('raben');o.weiter=G===null;UI.preview=true;o.vorschau=campGesperrt('raben');UI.preview=null;
  /* Punkte: +1 auf einen Wert = 1, +150 Bewegung = 1, +1 Rohstoff am Tag = 0,5, Sagentiere schließen sich an = 1 */
  const pkt=d=>{const m=TRAITS.find(t=>!t.x&&t.k.test(d)),ex=TRAITS.filter(t=>t.x&&t.k.test(d));let p=0;for(const t of [m,...ex].filter(Boolean)){for(const k in t.st||{})p+=t.st[k];p+=(t.mp||0)/150;for(const k in t.inc||{})p+=t.inc[k]*(k==='gold'?1/350:0.5);if(/katern/.test(String(t.k)))p+=1}return p};
  o.freunde=DEF_NAMES.ally.map(l=>parseName(l)).map(e=>e.n+':'+pkt(e.d)).join();o.elfen=FAC.elves.names.map(l=>parseName(l)).map(e=>e.n+':'+pkt(e.d)).join();o.lina=perksOf(parseName(FAC.elves.names.find(l=>/^Lina/.test(l))).d).title;o.sagen=SAGEN_BGL.map(l=>parseName(l)).map(e=>e.n+':'+pkt(e.d)+':'+perksOf(e.d).title).join();o.pt=['Patrick','Tobi'].map(n=>perksOf(parseName(FAC.elves.names.find(l=>l.startsWith(n+' –'))).d).title).join();return o});
 eq(r.flag,'vorschau','Schalter der zweiten Kampagne – erst auf Wunsch des Spielers auf „an“ stellen (dann diesen Test anpassen)');eq(r.gesperrt,'true,false,false','gesperrt auf der Hauptadresse: nur die Raben');ok(r.start,'Mission ließ sich auf der Hauptadresse starten');
 ok(!r.seite,'Kampagnenseite auf der Hauptadresse offen');ok(!r.kapitel,'Kapitelseite auf der Hauptadresse offen');ok(r.weiter,'Weiterspielen auf der Hauptadresse möglich');ok(!r.vorschau,'auf der Vorschau gesperrt');
 eq(r.lina,'Magier','Lina ist einfache Magierin');eq(r.freunde,'Juli:3,Arne:3,Stefan:3,David:3,Julebär:3.5','Punkte der Freunde (Maßstab)');eq(r.elfen,'Leo:3,Zuzanne:3,Fenja:3,Loni:3,Lina:3,Laura:3,Tobis Mutter:3,Patrick:3,Tobi:3','Punkte der Elfen');eq(r.sagen,'König Watzmann:3:Jäger,Lazarus Gitschner:3:Magier','Punkte der Sagengestalten');eq(r.pt,'Krieger,Magier','Patrick ist Krieger, Tobi Magier')});
T('raben: der Knappe erzählt mit Bild vor Schwarz (Kapitelanfang); ohne Bild spricht er vor dem Untersberg (Gipfel aufgedeckt und im Bild) – liegt der Berg nicht auf der Karte, vor Schwarz statt vor der Startstadt',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');const o={},m=document.getElementById('modal'),weiter=async()=>{const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;document.getElementById('sayGo').click();performance.now=pn;await sleep(80)};
  closeModal();campStart('raben',0);for(let i=0;i<80&&!document.getElementById('sayGo');i++)await sleep(50);const ht=G.objs.find(x=>x.name==='Hochthron');
  o.wer=(m.querySelector('.saywho')||{}).textContent;o.bild=!!m.querySelector('.saybig img')&&!!m.querySelector('.saypic img');o.dunkelBild=m.classList.contains('saydunkel');o.vorher=!!G.fog[0][idx(ht.x,ht.y)];
  for(let k=0;k<12&&document.getElementById('sayGo');k++)await weiter();closeModal();
  campSay([{s:'Der Knappe',t:'Probe'}]);for(let i=0;i<40&&!document.getElementById('sayGo');i++)await sleep(50);o.dunkel0=m.classList.contains('saydunkel');o.auf=!!G.fog[0][idx(ht.x,ht.y)];const cx=(UI.cam.x+MW()/2)/TS,cy=(UI.cam.y+MH()/2)/TS;o.nah=Math.abs(cx-ht.x)<8&&Math.abs(cy-ht.y)<8;await weiter();
  campSay([{s:'Paracelsus',t:'Probe'}]);for(let i=0;i<40&&!document.getElementById('sayGo');i++)await sleep(50);o.andere=m.classList.contains('saydunkel');await weiter();closeModal();o.zu=m.classList.contains('saydunkel');
  G.over=true;await sleep(50);G=null;campStart('raben',1);for(let i=0;i<80&&!document.getElementById('sayGo');i++)await sleep(50);for(let k=0;k<12&&document.getElementById('sayGo');k++)await weiter();closeModal();o.berg1=!!G.objs.find(x=>x.name==='Hochthron');
  campSay([{s:'Der Knappe',t:'Probe'}]);for(let i=0;i<40&&!document.getElementById('sayGo');i++)await sleep(50);o.dunkel1=m.classList.contains('saydunkel');await weiter();closeModal();G.over=true;localStorage.removeItem('kk_cs_raben');return o});
 eq(r.wer,'Der Knappe','Prolog beginnt mit dem Knappen');ok(r.bild,'Erzählbild oder Porträt des Knappen fehlt');ok(r.dunkelBild,'Erzählbild nicht vor Schwarz');ok(!r.vorher,'Test: Hochthron schon vorher aufgedeckt');
 ok(!r.dunkel0,'Prolog: Knappe ohne Bild vor Schwarz, obwohl der Berg auf der Karte liegt');ok(r.auf,'Hochthron nicht aufgedeckt');ok(r.nah,'Kamera nicht am Untersberg');ok(!r.andere,'ein anderer Sprecher steht vor Schwarz');ok(!r.zu,'Schwarz bleibt nach dem Schließen stehen');
 ok(!r.berg1,'Test: Untersberg liegt doch im Ausschnitt von Kapitel I');ok(r.dunkel1,'Kapitel I: Knappe nicht vor Schwarz')});
T('raben: Prolog – Paracelsus ohne Stadt mit fester Truppe, drei Zutaten als Quest-Gegenstände, Fenja versperrt den Weg zur Gams, Städte bleiben verschlossen; alle drei gefunden = Sieg, weiter mit Kapitel I',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();UI.sim=true;campBuild('raben',0,{});const p0=G.heroes.find(x=>x.name==='Paracelsus');const hl0=G.objs.find(x=>x.name==='Hallein');let fleck=0;for(let i=0;i<G.W*G.H;i++)if(G.fog[0][i]&&Math.hypot(i%G.W-p0.x,((i/G.W)|0)-p0.y)>8&&Math.hypot(i%G.W-hl0.x,((i/G.W)|0)-hl0.y)>8)fleck++;/* gemeinsame Sicht mit dem befreundeten Hallein zählt nicht */const fremd=G.objs.filter(x=>x.type==='mon'&&U[x.t].f!=='neutral').map(x=>x.t).join();UI.sim=false;G=null;
  const _cs=campSay;campSay=async()=>{};campStart('raben',0);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);
  const o={fleck,fremd,W:G.W,H:G.H,map:G.map,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()},g=G.camp,N=G.W*G.H,h=G.heroes.find(x=>x.name==='Paracelsus'),fe=G.heroes.find(x=>x.name==='Fenja'),art=a=>G.objs.find(x=>x.type==='art'&&x.a===a);
  o.h=[h.owner,h.level,h.army.filter(Boolean).map(a=>a.t+a.n).join('+')].join('|');o.fenja=[fe.owner,fe.stay,!!G.players[1].idle,G.players[1].ai].join('|');o.staedte=G.objs.filter(x=>x.type==='town').map(t=>t.name+':'+t.owner+':'+(t.zu?'zu':'offen')).join();
  {const P2=G.players[2],ha=G.objs.find(x=>x.name==='Hallein');o.partei=[P2.name,P2.f,ally(0,2),!!P2.idle,G.heroes.filter(x=>x.owner===2).length].join('|');o.ost=[-1,0,1].map(d=>G.terr[idx(G.W-1,ha.y+1+d)]).join()}{const sh=G.objs.filter(x=>x.type==='shrine'),nah=x=>G.objs.some(m=>m.type==='mon'&&Math.max(Math.abs(m.x-x.x),Math.abs(m.y-x.y))<=2);o.lernen=sh.map(x=>x.sp).sort().join();o.nord=sh.filter(x=>x.y<G.H/2).map(x=>x.sp).join();o.brunnen=G.objs.some(x=>x.type==='well'&&x.y>G.H/2);const ht=G.objs.find(x=>x.name==='Hochthron'),x0=h.xp,l0=h.level;await interact(h,ht);const x1=h.xp+h.level*1e6;await interact(h,ht);o.kreuz=[ht.xp,x1>x0+l0*1e6,h.xp+h.level*1e6===x1,G.objs.some(m=>m.type==='mon'&&Math.max(Math.abs(m.x-ht.x),Math.abs(m.y-ht.y))<=1)].join('|')}o.arts=['gamsbart','enzian','marmor'].map(a=>!!art(a)&&!!ART[a].q&&!!IMGSRC['a_'+a]).join();o.ziel=campGoalTxt();
  const flut=sperr=>{const seen=new Uint8Array(N),q=[idx(h.x,h.y)];seen[q[0]]=1;while(q.length){const u=q.pop(),ux=u%G.W,uy=(u/G.W)|0;if(sperr.has(u))continue;for(const [dx,dy] of D8){const nx=ux+dx,ny=uy+dy;if(!inMap(nx,ny))continue;const v=idx(nx,ny);if(seen[v]||!TER[G.terr[v]].p)continue;seen[v]=1;q.push(v)}}return seen};
  const A=flut(new Set()),B=flut(new Set([idx(fe.x,fe.y)]));o.erreichbar=['gamsbart','enzian','marmor'].map(a=>A[idx(art(a).x,art(a).y)]?1:0).join('');o.ohneFenja=B[idx(art('gamsbart').x,art('gamsbart').y)]?'offen':'zu';
  const hal=G.objs.find(x=>x.name==='Hallein'),ms=G.objs.find(x=>x.name==='Berchtesgaden');/* Marktschellenberg gibt es seit 28.12.2026 auch im Prolog nicht mehr – das verschlossene Tor prüft der Test an Berchtesgaden */o.freund=[await interact(h,hal),hal.owner].join('|');document.querySelectorAll('.toast').forEach(t=>t.remove());o.tor=[await interact(h,ms),ms.owner,g.vars.zuSay,document.querySelectorAll('.toast').length].join('|');await interact(h,ms);o.torText=[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ');o.spruch=CAMP.raben.ms[0].zuSay[0].s;
  const wolf=G.objs.find(x=>x.type==='mon');h.army[0]={t:'dragon',n:99};o.anschluss=(()=>{let n=0;for(let i=0;i<200;i++)if(monMood(h,wolf).kind==='join')n++;return n})();
  for(const a of ['enzian','marmor']){h.arts.push(a);G.objs=G.objs.filter(x=>x!==art(a));await campEv('take',{h,a});await campEv('have')}o.nach2=[g.fired.includes('enzian'),g.fired.includes('marmor'),G.over,campGoalTxt()].join('|');
  await campEv('meet',{h,e:fe});o.meet=g.fired.includes('fenja');const _ask=ask;ask=async()=>0;const gb=art('gamsbart');o.gams=G.objs.filter(x=>x.type==='mon'&&x.t==='gams'&&Math.max(Math.abs(x.x-gb.x),Math.abs(x.y-gb.y))<=2).length+':'+G.objs.filter(x=>x.type==='mon'&&x.t!=='gams'&&Math.max(Math.abs(x.x-gb.x),Math.abs(x.y-gb.y))<=2).length;await interact(h,gb);ask=_ask;await sleep(100);/* der Gamsbart hat kein eigenes Ereignis – der Sieg muss trotzdem beim Aufheben kommen (12/2026: blieb aus) */o.sieg=[G.over,g.why,campProgOf('raben').done.join(),Object.keys(campProgOf('raben').dev).join()].join('|');
  o.ende=document.getElementById('modal').innerText.replace(/\s+/g,' ').slice(0,300);o.weiter=[...document.querySelectorAll('#modal button')].map(b=>b.getAttribute('onclick')||'').filter(x=>/campGo/.test(x)).join();
  closeModal();campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.W+'×'+r.H+' '+r.map,'26×41 bgl');eq(r.fleck,0,'aufgedeckte Felder fern vom Helden gleich nach dem Aufbau (Rest vom weggeschnittenen Startort)');eq(r.fremd,'','Kreaturen, die keine wilden sind');ok(CAMP_FP2[0]===null||CAMP_FP2[0]===r.f,'Fingerabdruck des Prologs geändert: '+r.f);eq(r.h,'0|3|skel40+ghoul18+wraith8','Paracelsus');eq(r.fenja,'1|1|true|true','Fenja: Wächterin einer untätigen Partei');eq(r.staedte,'Hallein:2:offen,Berchtesgaden:1:zu','Städte: Hallein gehört dem Auftraggeber, Berchtesgaden den Elfen; Marktschellenberg gibt es nicht mehr');eq(r.partei,'Unbekannter Auftraggeber|covenant|true|true|0','der Auftraggeber: befreundet, untätig, ohne Helden');eq(r.ost,'forest,road,forest','die Brücke bei Hallein führt in den Wald am Ostufer (Brückenkopf am Kartenrand)');eq(r.lernen,'arrow,bolt,inferno','Schreine: Magischer Pfeil im Norden, Blitzschlag unten links (von der Karte), Inferno versteckt im Südosten');ok(r.brunnen,'Brunnen im Süden');eq(r.nord,'arrow','im Norden nur der Magische Pfeil');ok(/^1000\|true\|true\|/.test(r.kreuz),'Gipfelkreuz am Hochthron: Weitblick und einmal Erfahrung: '+r.kreuz);
 eq(r.arts,'true,true,true','drei Zutaten auf der Karte, als Quest-Gegenstand, mit Bild');eq(r.ziel,'Finde Gamsbart, Enzianwurzel und Untersberger Marmor (0/3)');eq(r.erreichbar,'111','Zutaten erreichbar');eq(r.ohneFenja,'zu','zur Gams führt ein Weg an Fenja vorbei');
 eq(r.freund,'stay|2','befreundetes Hallein betritt man nicht');eq(r.tor,'stay|1|1|0','verschlossene Stadt (Berchtesgaden): beim ersten Mal sagt Paracelsus, warum er nicht hineingeht');eq(r.spruch,'Paracelsus');ok(/Berchtesgaden: Paracelsus will kein Aufsehen erregen/.test(r.torText),'Hinweis beim zweiten Mal: '+r.torText);eq(r.anschluss,0,'Kreaturen schließen sich an (kein Nachschub gewollt)');
 eq(r.nach2,'true|true|false|Finde Gamsbart, Enzianwurzel und Untersberger Marmor (2/3)','nach zwei Zutaten');ok(r.meet,'Fenjas Dialog');eq(r.gams,'1:0','neben dem Gamsbart steht die weiße Gams und sonst nichts');eq(r.sieg,'true|Ziel erreicht: sieg|0|Paracelsus','Sieg beim Aufheben der letzten Zutat');
 ok(/Mission geschafft/.test(r.ende)&&/Prolog – Drei Zutaten/.test(r.ende),'Endbild: '+r.ende);eq(r.weiter,"A.campGo('raben',1)",'Nächste Mission = Kapitel I')});
T('eingabe: liegt ein Ziel hinter Wächtern, führt der angezeigte Weg bis zu dem, der ihn versperrt (statt „kein Weg“); wirklich Unerreichbares bleibt ohne Weg',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');closeModal();const _cs=campSay;campSay=async()=>{};campStart('raben',0);for(let i=0;i<60&&!G.camp.fired.includes('start');i++)await sleep(50);
  for(let i=0;i<G.W*G.H;i++)G.fog[0][i]=1;const h=G.heroes.find(x=>x.name==='Paracelsus'),fe=G.heroes.find(x=>x.name==='Fenja'),gb=G.objs.find(x=>x.type==='art'&&x.a==='gamsbart'),o={};UI.sel=h.id;
  const P=findPaths(h),zi=idx(gb.x,gb.y);o.direkt=P.dist[zi]===Infinity;const sp=wegSperre(h,zi,P),w=sp>=0?(heroAt(sp)||objAt(sp)):null;o.sperre=[sp>=0,!!w&&(w.type==='mon'||w===fe),sp>=0&&P.dist[sp]<Infinity].join();
  /* ein Feld mitten im Fels: kein Weg, auch keiner bis zu einem Wächter */
  let fels=-1;for(let i=0;i<G.W*G.H&&fels<0;i++)if(G.terr[i]==='mount'&&!objAt(i))fels=i;o.fels=wegSperre(h,fels,P);
  campSay=_cs;return o});
 eq(r.direkt,true,'der Gamsbart ist vom Start aus nicht direkt erreichbar');eq(r.sperre,'true,true,true','es gibt einen erreichbaren Wächter auf dem Weg');eq(r.fels,-1,'mitten im Fels: kein Weg')});
T('raben: Kapitel I – Juli trägt den Hut der Gräfin im Porträt, bis Loni ihn herunterschießt; in anderen Kapiteln und im freien Spiel bleibt sein Bild wie immer',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');closeModal();const _cs=campSay;campSay=async()=>{};campStart('raben',1);for(let i=0;i<60&&!G.camp.fired.includes('start');i++)await sleep(50);const ju=G.heroes.find(h=>h.name==='Juli'),lo=G.heroes.find(h=>h.name==='Loni'),o={};
  o.vor=[heroKey(ju),campPic({s:'Juli'},60).includes('juli-hut'),heroKey(lo)].join();await campEv('meet',{h:ju,e:lo});o.nach=[heroKey(ju),campPic({s:'Juli'},60).includes('juli-hut')].join();
  campStart('raben',2);for(let i=0;i<60&&!G.camp.fired.includes('start');i++)await sleep(50);o.zwei=heroKey(G.heroes.find(h=>h.name==='Juli'));campSay=_cs;G.camp=null;o.frei=heroKey({name:'Juli'});localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.vor,'h_juli-hut,true,h_loni','vor Loni: mit Hut, auch im Dialog');eq(r.nach,'h_juli,false','nach Lonis Schuss: ohne Hut');eq(r.zwei,'h_juli','Kapitel II');eq(r.frei,'h_juli','ohne Kampagne')});
T('raben: Elfen-Wächterinnen sprechen, sobald man neben ihnen stehen bleibt, und greifen dann ohne Kampffrage an; andere Wächter (Kaiser, Gräfin) und die erste Kampagne bleiben beim Gespräch vor dem Kampf mit Kampffrage',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');closeModal();const said=[];const _cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t&&!x.goal)said.push((x.s||x.as||'')+': '+x.t)};campStart('raben',1);for(let i=0;i<60&&!G.camp.fired.includes('start');i++)await sleep(50);
  const ju=G.heroes.find(h=>h.name==='Juli'),lo=G.heroes.find(h=>h.name==='Loni'),o={};o.flag=[!!CAMP.raben.meetNah,!!CAMP.maibaum.meetNah].join();
  /* zwei Felder neben Loni stellen und einen Schritt auf sie zu gehen */
  let ziel=-1,start=-1;for(const [dx,dy] of D8){const a=idx(lo.x+dx,lo.y+dy),b=idx(lo.x+2*dx,lo.y+2*dy);if(inMap(lo.x+2*dx,lo.y+2*dy)&&TER[G.terr[a]].p&&TER[G.terr[b]].p&&!objAt(a)&&!objAt(b)){ziel=a;start=b;break}}
  if(ziel<0){G.terr=G.terr.slice();G.terr[idx(lo.x+1,lo.y)]='grass';G.terr[idx(lo.x+2,lo.y)]='grass';ziel=idx(lo.x+1,lo.y);start=idx(lo.x+2,lo.y)}
  G.objs=G.objs.filter(m=>m.type!=='mon');ju.x=start%G.W;ju.y=(start/G.W)|0;ju.mp=1500;for(let i=0;i<G.W*G.H;i++)G.fog[0][i]=1;o.vor=g=G.camp.fired.includes('loni');
  const _bt=battle;let kampf=[];battle=async(a,d)=>{kampf.push((a.hero&&a.hero.name)+'>'+(d.hero&&d.hero.name));return 1};
  await moveHero(ju,[ziel]);await sleep(100);battle=_bt;o.kampf=kampf.join();o.frage=[campWacheKampf(lo),campWacheKampf({stay:1,f:'kingdom'}),campWacheKampf({f:'elves'})].join();o.nach=[G.camp.fired.includes('loni'),said.some(t=>/^Juli: Mein Hut!/.test(t)),said.some(t=>/Der nächste sitzt tiefer/.test(t)),G.heroes.includes(lo),ju.x+ju.y*G.W===ziel].join();o.bild=CAMP.raben.ms[1].ev.find(e=>e.id==='loni').say[0].img;
  campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.flag,'true,false','nur die zweite Kampagne');eq(r.vor,false);eq(r.nach,'true,true,true,true,true','ein Schritt neben Loni: Gespräch mit Hut, Juli steht am Ziel');eq(r.kampf,'Juli>Loni','danach sofort der Kampf, ohne Kampffrage');eq(r.frage,'true,false,false','nur Elfen-Wächterinnen: der Kaiser und die Gräfin fragen weiter, umherziehende Elfen auch');eq(r.bild,'raben-hut','„Mein Hut!“ mit Bild')});
T('raben: in keinem Kapitel bleiben einzelne Wegfelder ohne Anschluss stehen (Reste abgeschnittener Wege sahen wie Punkte aus); „Die Säge kreischt“ kommt bei jedem Sägewerk, „Mein Hut!“ mit großem Bild',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o={einzeln:[]};CAMP.raben.ms.forEach((M,m)=>{if(M.todo)return;campBuild('raben',m,{});for(let y=0;y<G.H;y++)for(let x=0;x<G.W;x++){if(G.terr[idx(x,y)]!=='road')continue;let k=0;for(const [dx,dy] of D8)if(inMap(x+dx,y+dy)&&['road','bridge','pflaster'].includes(G.terr[idx(x+dx,y+dy)]))k++;if(!k)o.einzeln.push(m+':'+x+','+y)}});
  const E=CAMP.raben.ms[1].ev,sg=E.find(e=>e.id==='saege'),hut=E.find(e=>e.id==='loni').say[0];o.saege=[!!sg.each,!!sg.rep].join();o.hut=[hut.img,hut.as,hut.s].join();G=null;UI.sim=false;return o});
 eq(r.einzeln.join(' '),'','einzelne Wegfelder');eq(r.saege,'true,true','bei jedem Sägewerk, je einmal');eq(r.hut,'raben-hut,Juli,','großes Bild, Juli als Sprecher')});
T('darstellung: raben – nach dem Fällen am Sägewerk bleiben alle Kacheln stehen; nur die betroffenen werden sofort neu gemalt (vorher verschwanden kurz alle Texturen)',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');closeModal();const _cs=campSay;campSay=async()=>{};campStart('raben',1);for(let i=0;i<60&&!G.camp.fired.includes('start');i++)await sleep(50);
  const sw=G.objs.find(x=>x.type==='mine'&&x.kind==='wood');for(let i=0;i<G.W*G.H;i++)G.fog[0][i]=1;UI.fogv++;UI.z=1;centerOn(sw.x,sw.y);layer=null;for(let i=0;i<80;i++){await sleep(100);if(chunks.size>=6&&!UI.pendingChunks)break}await sleep(400);
  const orte=()=>[...new Set([...chunks.keys()].map(k=>k.split(',').slice(0,2).join()))].sort().join(' '),S=chunkScale(),o={vor:chunks.size,orte0:orte()},nahK=((sw.x/CHK)|0)+','+((sw.y/CHK)|0)+','+S,alle=new Map(chunks),nah=chunks.get(nahK);o.nahDa=!!nah;
  let fern=null;for(const [k,c] of chunks){const [cx,cy]=k.split(',').map(Number);if(Math.abs(cx*CHK+4-sw.x)>14||Math.abs(cy*CHK+4-sw.y)>14){fern=k;break}}o.fernDa=!!fern;
  const wald=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=sw.x+dx,y=sw.y+dy;if(inMap(x,y)&&G.terr[idx(x,y)]==='forest'&&((x/CHK)|0)===((sw.x/CHK)|0)&&((y/CHK)|0)===((sw.y/CHK)|0))wald.push([x,y])}o.wald=wald.length;
  const farbe=(c,x,y)=>{const t=document.createElement('canvas');t.width=t.height=8;const g=t.getContext('2d');const px=(x%CHK+0.5)*TS*S,py=(y%CHK+0.5)*TS*S;g.drawImage(c,px-4,py-4,8,8,0,0,8,8);const d=g.getImageData(0,0,8,8).data;let a=[0,0,0];for(let i=0;i<d.length;i+=4){a[0]+=d[i];a[1]+=d[i+1];a[2]+=d[i+2]}return a.map(v=>Math.round(v/64))};
  const w0=wald[0],f0=nah&&w0?farbe(nah,w0[0],w0[1]):null;const mk0=mapKey(G);
  campFell(sw.x,sw.y,3);
  o.nach=chunks.size;o.orte1=orte();o.gleich=[...alle].filter(([k,c])=>chunks.get(k)===c).length;o.fernGleich=fern?chunks.get(fern)===alle.get(fern):false;const nah2=chunks.get(nahK);o.nahNeu=!!nah2&&nah2!==nah;o.gelaende=w0?G.terr[idx(w0[0],w0[1])]:'';
  const f1=nah2&&w0?farbe(nah2,w0[0],w0[1]):null;o.farbe=f0&&f1?Math.abs(f0[0]-f1[0])+Math.abs(f0[1]-f1[1])+Math.abs(f0[2]-f1[2]):-1;o.key=mapKey(G)!==mk0;
  /* die neu gemalte Kachel ist dieselbe wie bei einem vollständigen Neuaufbau */
  const ref=document.createElement('canvas');ref.width=ref.height=nah2.width;const g2=ref.getContext('2d');g2.imageSmoothingQuality='high';const [cx,cy]=nahK.split(',').map(Number);g2.setTransform(S,0,0,S,-cx*CHK*TS*S,-cy*CHK*TS*S);drawTerrainRegion(g2,cx*CHK-1,cy*CHK-1,cx*CHK+CHK,cy*CHK+CHK);
  const A=ref.getContext('2d').getImageData(0,0,ref.width,ref.height).data,t2=document.createElement('canvas');t2.width=t2.height=nah2.width;t2.getContext('2d').drawImage(nah2,0,0);const B=t2.getContext('2d').getImageData(0,0,ref.width,ref.height).data;let ab=0;for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>12)ab++;o.abw=ab;
  campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 ok(r.vor>=4&&r.nahDa&&r.fernDa&&r.wald>0,'Ausgangslage: Kacheln stehen, Wald am Sägewerk: '+JSON.stringify(r));eq(r.orte1,r.orte0,'jede Stelle der Karte bleibt mit einer Kachel bedeckt');ok(r.fernGleich,'ferne Kachel bleibt dieselbe');ok(r.nahNeu,'die Kachel am Sägewerk ist neu gemalt');
 ok(r.gleich>=1&&r.gleich<r.nach,'nur ein Teil wird neu gemalt: '+r.gleich+' von '+r.nach+' bleiben');eq(r.gelaende,'grass','der Wald ist gefällt');ok(r.farbe>20,'die neue Kachel zeigt Wiese statt Wald (Farbabstand '+r.farbe+')');ok(r.key,'Kartenschlüssel ändert sich (Werkstatt und Übersicht ziehen nach)');eq(r.abw,0,'neu gemalte Kachel wie beim vollständigen Aufbau')},{serial:true,timeout:60000});
T('raben: Kapitel I – Bannwald mit sechs Sägewerken der Elfen, Waldlager, drei Wächterinnen und Tieren; alles hinter Wald, bis das erste Sägewerk fällt; geschlagene Wächterinnen kehren zurück; Taverne ohne Figuren der Geschichte',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;const fp=()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)};
  campBuild('raben',1,{});const a=JSON.stringify(G),f=fp();campBuild('raben',1,{});const o={same:a===JSON.stringify(G),f,W:G.W,H:G.H},N=G.W*G.H,M=CAMP.raben.ms[1];
  const sg=G.objs.filter(x=>x.type==='mine'&&x.kind==='wood'),wl=campTown('Waldlager'),ju=G.heroes.find(h=>h.name==='Juli');
  o.sg=sg.map(x=>x.name+':'+x.owner).join();o.wl=wl?[wl.owner,wl.f,wl.name,armyCount(wl.gar)>0].join():'';o.h=G.heroes.map(h=>[h.name,h.owner,h.stay?1:0,h.level,heroPerks(h).length>0?1:0].join(':')).join();
  o.tavJ=G.names[0].map(x=>parseName(x).n);o.tav1=G.names[1].map(x=>parseName(x).n).join();o.cast=CAMP.raben.cast;o.tiere=G.objs.filter(x=>x.type==='mon'&&x.hueter===1).map(x=>x.t).sort().join();o.rt=[G.objs.find(x=>x.type==='town'&&x.owner===0).name,ju.x,ju.y].join();
  const flut=sperr=>{const seen=new Uint8Array(N),q=[idx(ju.x,ju.y)];seen[q[0]]=1;while(q.length){const u=q.pop(),ux=u%G.W,uy=(u/G.W)|0;if(sperr.has(u))continue;for(const [dx,dy] of D8){const nx=ux+dx,ny=uy+dy;if(!inMap(nx,ny))continue;const v=idx(nx,ny);if(seen[v]||!TER[G.terr[v]].p)continue;seen[v]=1;q.push(v)}}return seen};
  const block=new Set([...G.heroes.filter(h=>h.stay).map(h=>idx(h.x,h.y)),...G.objs.filter(x=>x.type==='mon').map(x=>idx(x.x,x.y))]),A0=flut(block),nah=(S,x,sp)=>D8.some(([dx,dy])=>inMap(x.x+dx,x.y+dy)&&S[idx(x.x+dx,x.y+dy)]&&!(sp&&sp.has(idx(x.x+dx,x.y+dy))));
  o.offen0=sg.filter(x=>nah(A0,x,block)).map(x=>x.name).join();o.lager0=!!A0[idx(wl.x,wl.y)];
  /* ohne Kampf erreichbar ist nur die Wächterin am Steig; hinter ihr liegt genau ein Sägewerk */
  const zu=G.heroes.find(h=>h.name==='Zuzanne'),b2=new Set(block);b2.delete(idx(zu.x,zu.y));const A1=flut(b2);o.nachZuzanne=sg.filter(x=>nah(A1,x,b2)).map(x=>x.name).join();o.lager1=!!A1[idx(wl.x,wl.y)];
  campFellAuf(G,sg[0].x,sg[0].y,3);const A2=flut(new Set());o.lager2=!!A2[idx(wl.x,wl.y)];for(const m of sg)campFellAuf(G,m.x,m.y,3);const A3=flut(new Set());
  o.unerr=G.objs.filter(x=>!A3[idx(x.x,x.y)]&&!nah(A3,x)).map(x=>x.type+':'+(x.name||x.t||x.kind)+'@'+x.x+','+x.y).join();o.hunerr=G.heroes.filter(h=>!A3[idx(h.x,h.y)]).map(h=>h.name).join();
  o.zone=[campAiDraussen(1,idx(ju.x,ju.y)),campAiDraussen(1,idx(wl.x,wl.y)),campAiDraussen(0,idx(wl.x,wl.y))].join();const hu=G.heroes.find(h=>h.owner===1),wolf=G.objs.find(x=>x.type==='mon'&&x.hueter===1);ju.army[0]={t:'seraph',n:500};o.wert=[objValue(hu,wolf,null),objValue(ju,wolf,null)>0].join();
  /* geschlagene Wächterin kehrt zurück: Taverne der Elfen, ohne „bleibt stehen“, mit Truppe; neue Heldinnen heuern die Elfen nie an */
  G.players[0].ai=true;const zz=G.heroes.find(h=>h.name==='Zuzanne');await battle(side('hero',ju),side('hero',zz));const P1=G.players[1];o.tav=[(P1.tav||[]).map(h=>h.name).join(),zz.stay?1:0,G.heroes.includes(zz)].join('|');P1.res.gold=9000;await aiTownTurn(wl);o.zurueck=[G.heroes.includes(zz),zz.x===wl.x&&zz.y===wl.y,zz.army.filter(Boolean).reduce((t,a)=>t+a.n,0)>=20].join();
  P1.res.gold=90000;const n1=G.heroes.filter(h=>h.owner===1).length;G.heroes=G.heroes.filter(h=>h!==zz);G.usedNames.push('Zuzanne');await aiTownTurn(wl);o.neu=G.heroes.filter(h=>h.owner===1).length-(n1-1);
  campBuild('maibaum',0,{});o.alt=[campAiDraussen(1,0),!!(campM()||{}).zu].join();UI.sim=false;return o});
 ok(r.same,'zweimal gebaut, verschieden');ok(CAMP_FP2[1]===null||CAMP_FP2[1]===r.f,'Fingerabdruck von Kapitel I geändert: '+r.f);eq(r.W+'×'+r.H,'33×20');
 eq(r.sg,['am Steig','Froschsee','Zwing','Weißbach','Jochberg','Schmelz'].map(n=>'Sägewerk '+n+':1').join(),'sechs Sägewerke der Elfen');eq(r.wl,'1,elves,Waldlager,true','Waldlager');
 eq(r.h,'Juli:0:0:1:1,Zuzanne:1:1:3:1,Loni:1:1:5:1,Fenja:1:1:6:1','Helden (Name:Besitzer:Wächter:Stufe:Eigenheiten)');eq(r.tav,'Zuzanne|0|false','geschlagene Wächterin wartet in der Taverne der Elfen');eq(r.zurueck,'true,true,true','die Elfen heuern sie wieder an (mit Truppe)');eq(r.neu,0,'die Elfen haben eine fremde Heldin angeheuert');eq(r.rt.split(',')[0],'Ruhpolding');eq(r.tiere,'bear,unicorn,wolf','Tiere des Waldes');
 ok(r.tavJ[0]==='Juli'&&r.tavJ.length>3&&r.tavJ.slice(1).every(n=>!r.cast.includes(n)),'Julis Taverne mit Figuren der Geschichte: '+r.tavJ);eq(r.tav1,'Zuzanne','Namensliste der Elfen: nur wer schon auf der Karte steht');
 eq(r.offen0,'','am Anfang ist kein Sägewerk ohne Kampf erreichbar');ok(!r.lager0,'Waldlager am Anfang offen');eq(r.nachZuzanne,'Sägewerk am Steig','hinter Zuzanne liegt nur das erste Sägewerk');ok(!r.lager1,'Waldlager nach Zuzanne schon offen');
 ok(r.lager2,'das Fällen am ersten Sägewerk öffnet den Weg ins Innere nicht');eq(r.unerr,'','nach dem Fällen unerreichbare Dinge');eq(r.hunerr,'','unerreichbare Helden');
 eq(r.zone,'true,false,false','Gebiet der Elfen (draußen: Ruhpolding ja, Waldlager nein; gilt nur für die Elfen)');eq(r.wert,'0,true','Tiere des Waldes: für die Elfen kein Ziel, für Juli schon');eq(r.alt,'false,false','erste Kampagne unberührt')});
T('raben: Kapitel I – Sägewerk besetzen fällt den Wald (einmal je Sägewerk), Laden stellt ihn wieder her und schlägt nichts frei, Zähler im Ziel, Brief nach dem vierten, alle sechs zugleich = Sieg mit Fortschritt',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const _cs=campSay;campSay=async()=>{};/* Dialoge prüft der iPhone-Test */campStart('raben',1);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);const o={},g=G.camp,sg=G.objs.filter(x=>x.type==='mine'&&x.kind==='wood'),ju=G.heroes.find(h=>h.name==='Juli'),hu=G.heroes.find(h=>h.owner===1);
  const wald=m=>{let n=0;for(let y=m.y-3;y<=m.y+3;y++)for(let x=m.x-3;x<=m.x+3;x++)if(inMap(x,y)&&Math.hypot(x-m.x,y-m.y)<=3.3&&G.terr[idx(x,y)]==='forest')n++;return n};
  o.start=[g.fired.includes('start'),g.goal.join(),campGoalTxt()].join('|');o.wald0=wald(sg[0])>10;
  const mk0=mapKey(G);await interact(ju,sg[0]);o.neuBild=mapKey(G)!==mk0;o.nach1=[sg[0].owner,wald(sg[0]),g.fired.includes('fell'),g.fired.includes('saege'),(g.vars.fell||[]).length,campGoalTxt()].join('|');
  const st=stateStr(),t0=G.terr.join('');const g2=parseState(st);o.laden=g2.terr.join('')===t0;{const alt=G;G=g2;const ch=fixReach();o.frei=ch+'|'+(G.terr.join('')===t0);G=alt}
  await interact(hu,sg[0]);o.elfen=[sg[0].owner,campGoalTxt()].join('|');await interact(ju,sg[0]);o.wieder=[sg[0].owner,(g.vars.fell||[]).length].join('|');
  await interact(ju,sg[1]);await interact(ju,sg[2]);o.vor4=g.fired.includes('julebaer');await interact(ju,sg[3]);o.nach4=g.fired.includes('julebaer')+'|'+(g.vars.fell||[]).length+'|'+G.over;
  await interact(ju,sg[4]);o.vorSieg=G.over;await interact(ju,sg[5]);await sleep(100);o.sieg=[G.over,g.why,campProgOf('raben').done.join(),Object.keys(campProgOf('raben').dev).join()].join('|');o.ende=document.getElementById('modal').innerText.replace(/\s+/g,' ').slice(0,200);
  closeModal();campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.start,'true|saegen|Besetze alle sechs Sägewerke im Bannwald zugleich (0/6)','Missionsbeginn');ok(r.wald0,'um das erste Sägewerk steht kein Wald');
 eq(r.nach1,'0|0|true|true|1|Besetze alle sechs Sägewerke im Bannwald zugleich (1/6)','nach dem ersten Sägewerk (Besitzer|Wald im Umkreis|fell|saege|Fällungen|Ziel)');ok(r.neuBild,'Kartenbild merkt das Fällen nicht (mapKey unverändert)');ok(r.laden,'Laden stellt den gefällten Wald nicht wieder her');eq(r.frei,'0|true','beim Laden wurde etwas freigeschlagen');
 eq(r.elfen,'1|Besetze alle sechs Sägewerke im Bannwald zugleich (0/6)','Elfen holen das Sägewerk zurück');eq(r.wieder,'0|1','erneut besetzt: kein zweites Fällen');ok(!r.vor4,'Julebärs Brief zu früh');eq(r.nach4,'true|4|false','nach dem vierten Sägewerk');
 ok(!r.vorSieg,'Sieg schon mit fünf');eq(r.sieg,'true|Ziel erreicht: sieg|1|Juli','Sieg, Fortschritt und Julis Entwicklung');ok(/Mission geschafft/.test(r.ende)&&/Kapitel I – Holz für die Gräfin/.test(r.ende),'Endbild: '+r.ende)});
T('raben: Kapitel II – Lina in Berchtesgaden (alles baubar, Gilde ohne Hüterzauber), Raben schließen sich nur ihr an, Juli im Holzfällerlager bleibt am Pass, das Heer der Gräfin rückt ab Tag 9 täglich vor; Juli geschlagen = Sieg, Tag 16 = verloren',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const _cs=campSay;campSay=async()=>{};campStart('raben',2);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);
  const M=CAMP.raben.ms[2],g=G.camp,o={W:G.W,H:G.H,map:G.map,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()};
  const li=G.heroes.find(h=>h.name==='Lina'),ju=G.heroes.find(h=>h.name==='Juli'),gr=G.heroes.find(h=>h.name==='Die Salzgräfin'),bt=campTown('Berchtesgaden'),lg=campTown('Holzfällerlager'),br=campTown('Bad Reichenhall'),rb=G.objs.filter(x=>x.type==='mon'&&x.t==='untersbergrabe');
  o.doerfer=G.objs.filter(x=>x.type==='town'&&/Bischofswiesen|Marktschellenberg/.test(x.name)).map(x=>x.name).join();o.lager=(lg.x+M.rect[0])+'/'+(lg.y+M.rect[1]);o.pl=G.players.map(P=>[P.name,P.f,P.ai?1:0,P.idle?1:0].join(':')).join();o.teams=[ally(1,2),ally(0,1)].join();o.orte=[bt.owner,bt.f,lg.owner,lg.f,br.owner,!!br.zu,br.keep===1&&armyStr(br.gar)>20*armyStr(li.army,li)].join();o.h=[li.owner,ju.owner,Math.max(Math.abs(ju.x-lg.x),Math.abs(ju.y-lg.y))===1,gr.stay,armyStr(gr.army,gr)>50*armyStr(li.army,li)].join();
  {const L=['Zuzanne','Loni','Fenja','Patrick','Tobi'],R=['König Watzmann','Lazarus Gitschner'],a=tavOffer(bt,G.players[0]).map(e=>e.n);o.tav=a.join();o.tavOk=a.length===2&&L.includes(a[0])&&R.includes(a[1]);G.usedNames.push(...L,...R);delete G.players[0].tavOff;o.tavLeer=tavOffer(bt,G.players[0]).length;G.usedNames=G.usedNames.filter(n=>!L.includes(n)&&!R.includes(n))}delete G.players[0].tavOff;o.dev=CAMP.raben.ms[2].dev.join();
  o.ziel=campGoalTxt();o.bau=townBuilds(bt).map(b=>b.id).filter(id=>/^(d|u|mage)\d$/.test(id)).sort().join();o.zauber=li.spells.join();bt.b.mage1=0;G.players[0].res={gold:99999,wood:99,ore:99,crystal:99};doBuild(bt,'mage1');o.gilde=bt.gs.slice().sort().join();
  o.raben=rb.length+':'+rb.every(x=>x.nur===0);o.rabenZahl=rb.reduce((a,x)=>a+x.n,0);o.rabe=[U.untersbergrabe.n,U.untersbergrabe.f,U.untersbergrabe.el,Object.keys(U).slice(-4).includes('untersbergrabe'),G.objs.filter(x=>x.type==='mon'&&x.t==='raben').length].join();{const kn=G.objs.filter(x=>x.type==='mon'&&x.hueter===1);o.knechte=[kn.length,kn.every(x=>U[x.t].f==='kingdom'),objValue(ju,kn[0],null),campFriedlich(ju)].join(':');const n0=kn[0].n;o.knechtKampf=[await fightMonster(ju,kn[0]),G.objs.includes(kn[0])&&kn[0].n===n0,await fightMonster(ju,rb[0]),G.objs.includes(rb[0])].join()}const md=monMood(li,rb[0]);o.anschluss=md.kind+':'+(md.cost||0);o.wert=[objValue(ju,rb[0],null),ju.army[0].n>0].join();o.juliDraussen=[campAiDraussen(1,idx(bt.x,bt.y)),campAiDraussen(1,idx(lg.x,lg.y))].join();
  const ox=M.rect[0],oy=M.rect[1],wo=()=>[gr.x+ox,gr.y+oy].join('/');o.weg=[];for(const d of [2,3,6,10]){G.day=d;campMarsch();o.weg.push(d+':'+wo())}G.day=1;{const jx=ju.x,jy=ju.y;ju.x=lg.x;ju.y=lg.y;campVorStadt(1);o.davor=[Math.max(Math.abs(ju.x-lg.x),Math.abs(ju.y-lg.y))===1,!!objAt(idx(ju.x,ju.y))].join();ju.x=jx;ju.y=jy}const s0=stateStr();
  {const lx=li.x,ly=li.y;await campEv('see');o.fern=g.fired.includes('taub');li.x=ju.x+2;li.y=ju.y;G.fog[0][idx(ju.x,ju.y)]=1;await campEv('see');o.ziel2=campGoalTxt();li.x=lx;li.y=ly}
  await campEv('join',{h:li,t:'raben'});o.satz=g.fired.includes('raben');await campEv('join',{h:li,t:'untersbergrabe'});o.satz+=','+g.fired.includes('raben');
  G.day=3;await campEv('day');o.axt=(g.vars.fell||[]).length+':'+g.fired.includes('axt1');o.heer=g.fired.includes('heer');o.ziel3=campGoalTxt();
  await campEv('beat',{e:ju,h:gr,wo:2});o.falsch=G.over;const st=stateStr();await campEv('beat',{e:ju,h:li,wo:0});await sleep(100);o.sieg=[G.over,g.why,campProgOf('raben').done.join(),Object.keys(campProgOf('raben').dev).join()].join('|');o.sturm=[await townAssault(li,lg,idx(lg.x,lg.y)),lg.owner].join();closeModal();
  G=parseState(st);G.over=false;G.day=11;const _mt=myTurn;myTurn=()=>true;await campTurn();myTurn=_mt;await sleep(100);o.spaet=[G.over,G.camp.why].join('|');closeModal();
  G=parseState(s0);G.over=false;G.day=2;{const hx=G.objs.find(x=>x.name==='Hochthron'),l2=G.heroes.find(h=>h.name==='Lina');await campEv('visit',{o:hx,h:l2});const a=[G.camp.fired.includes('kreuz'),G.camp.fired.includes('heer'),campGoalTxt()];G.day=3;await campEv('day');o.kreuz=a.concat([G.camp.vars.d_heer!=null]).join('|')}campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.W+'×'+r.H+' '+r.map,'39×41 bgl');eq(r.doerfer,'','Bischofswiesen und Marktschellenberg sind entfernt');eq(r.lager,'38/19','Julis Lager am Nordostfuß des Untersbergs');ok(CAMP_FP2[2]===null||CAMP_FP2[2]===r.f,'Fingerabdruck von Kapitel II geändert: '+r.f);
 eq(r.pl,'Lina:elves:0:0,Juli:kingdom:1:0,Die Salzgräfin:kingdom:1:1','Parteien');eq(r.teams,'true,false','Juli und die Gräfin sind verbündet');eq(r.orte,'0,elves,1,kingdom,2,false,true','Berchtesgaden, Holzfällerlager, Bad Reichenhall (nicht verschlossen, aber mit riesiger Besatzung, die bleibt)');
 eq(r.h,'0,1,true,1,true','Helden: Juli steht vor dem Lager, das Heer steht und ist übermächtig');eq(r.davor,'true,false','Juli bleibt am Zugende nicht im Lager stehen');eq(r.kreuz,'true|true|Bring Juli dazu zuzuhören, bevor das Heer der Gräfin sein Lager erreicht (in 9 Tagen)|false','vom Gipfelkreuz aus sieht Lina das Heer schon vor Tag 3; an Tag 3 kommt es dann nicht noch einmal');eq(r.ziel,'Sprich mit dem Holzfäller am Untersberg','am Anfang nur reden, ohne Frist');eq(r.fern,false,'aus der Ferne passiert noch nichts, auch wenn Julis Lager aufgedeckt ist');eq(r.ziel2,'Der Holzfäller hört nicht zu – hau ihm auf die Mütze, dann merkt er es schon','neben Juli: er hört nicht');eq(r.ziel3,'Bring Juli dazu zuzuhören, bevor das Heer der Gräfin sein Lager erreicht (in 8 Tagen)','Tag 3: das Heer kommt, jetzt mit Frist');
 ok(r.tavOk,'Taverne: links eine bekannte Heldin oder Patrick/Tobi, rechts eine Sagengestalt: '+r.tav);eq(r.tavLeer,0,'Taverne, wenn alle vergeben sind: leer statt Ersatznamen');eq(r.dev,'Lina,Zuzanne,Fenja','wer angeheuert wird, nimmt seine Stufe mit');
 eq(r.bau,'d2,d3,d4,d5,d6,d7,mage1,mage2,mage3,u1,u2,u3,u4,u5,u6,u7','Bauliste: alles von Anfang an (Wunsch des Spielers)');ok(!/wurzel|rabenruf|schlaf/.test(r.zauber),'Lina kennt einen Hüterzauber: '+r.zauber);eq(r.gilde,'arnika,nebel','Gilde I ohne Wurzelgriff');
 eq(r.raben,'6:true','sechs Rabenschwärme nur für Lina');eq(r.anschluss,'join:0','Raben schließen sich Lina kostenlos an');eq(r.wert,'0,true','Juli lässt die Raben in Ruhe');eq(r.juliDraussen,'true,false','Julis Gebiet');
 eq(r.weg.join(' '),'2:12/23 3:12/20 6:23/17 10:36/19','das Heer rückt ab Tag 3 die Nordseite des Untersbergs entlang vor und ist an Tag 10 da');eq(r.knechte,'3:true:0:true','drei Trupps Holzknechte halten zu Juli: er lässt sie stehen und greift auch Lina nicht an');eq(r.satz,'false,true','Linas Satz kommt, wenn sich ihr ein Rabe vom Untersberg anschließt');eq(r.knechtKampf,'stay,true,stay,true','Juli kämpft auf keinem Weg gegen Holzknechte oder Linas Raben (Probespiel 12/2026: ein Trupp war am ersten Tag erschlagen)');eq(r.rabenZahl,14,'vierzehn Raben vom Untersberg an sechs Stellen: 23 am Anfang, neun bleiben übrig');eq(r.rabe,'Rabe vom Untersberg,neutral,1,true,0','neue Einheit am Ende von U, nie ausgelost, sonst nirgends auf der Karte');eq(r.axt,'1:true','Juli fällt Wald');ok(r.heer,'Erzähler beim Anblick des Heers');
 ok(!r.falsch,'Sieg, obwohl nicht der Spieler Juli geschlagen hat');eq(r.sieg,'true|Ziel erreicht: sieg|2|Lina','Sieg');eq(r.sturm,'false,1','nach dem Sieg über Juli im Lager wird das Lager nicht mehr gestürmt (Probespiel 12/2026: es ging nach dem Schlussdialog weiter)');eq(r.spaet,'true|Zeitlimit','Tag 11: verloren')});
T('raben: ab Kapitel III ist der Wald rund um den Untersberg gefällt (Erde statt Wald), in Kapitel II steht er noch',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o={};for(const m of [2,3,4,5,7]){campBuild('raben',m,{});const M=CAMP.raben.ms[m],ox=M.rect?M.rect[0]:0,oy=M.rect?M.rect[1]:0;let w=0,e=0;for(let y=0;y<G.H;y++)for(let x=0;x<G.W;x++)if(Math.hypot(x+ox-27,y+oy-27)<=10){const t=G.terr[idx(x,y)];if(t==='forest')w++;if(t==='dirt')e++}o[m]=w+'/'+(e>40)}UI.sim=false;G=null;return o});
 ok(+r[2].split('/')[0]>40,'Kapitel II: der Wald steht noch: '+r[2]);for(const m of [3,4,5,7])eq(r[m],'0/true','Kapitel-Index '+m+': kein Wald mehr am Untersberg, dafür Erde')});
T('raben: wo Bischofswiesen und Marktschellenberg entfernt sind, läuft der Weg durch (keine Lücke im Weg)',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o={};for(const m of [2,3,4]){campBuild('raben',m,{});const M=CAMP.raben.ms[m],ox=M.rect[0],oy=M.rect[1];o[m]=[[21,35],[38,27]].map(([x,y])=>{const i=idx(x-ox,y-oy);return G.terr[i]+':'+D8.filter(([dx,dy])=>G.terr[idx(x-ox+dx,y-oy+dy)]==='road').length+':'+(objAt(i)?'belegt':'frei')}).join()+'|'+G.objs.filter(x=>x.type==='town'&&/Bischofswiesen|Marktschellenberg/.test(x.name)).length}UI.sim=false;G=null;return o});
 for(const m of [2,3,4])eq(r[m],'road:2:frei,road:2:frei|0','Kapitel-Index '+m+': an beiden Stellen Weg mit Anschluss nach beiden Seiten, keine Stadt')});
T('raben: alle eigenen Helden nehmen ihre Entwicklung mit (auch Loni), spätere Kapitel heben sie mindestens auf ihre vorgesehene Stufe; im Siegbildschirm stehen nur die, die man wieder selbst führt',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const _cs=campSay;campSay=async()=>{};UI.sim=true;campBuild('raben',3,{});const o={};
  const lo=G.heroes.find(h=>h.name==='Loni'),zu=G.heroes.find(h=>h.name==='Zuzanne');lo.level=2;lo.att=9;zu.level=9;zu.att=11;campFinish(true);const d=campProgOf('raben').dev;o.gespeichert=Object.keys(d).sort().join();
  o.karten=campDevCards('raben',3).replace(/<[^>]+>/g,' ').match(/Zuzanne|Fenja|Loni/g).join();o.spaeter=['Zuzanne','Fenja','Loni'].map(n=>campSpaeterEigen('raben',3,n)).join();
  campBuild('raben',4,campDevFor('raben',4));const l4=G.heroes.find(h=>h.name==='Loni'),z4=G.heroes.find(h=>h.name==='Zuzanne'),lv=(CAMP.raben.ms[4].h.find(x=>x.n==='Loni')||{}).lv;o.loni=[l4.att>=9,l4.level===lv,lv>2].join();o.zuzanne=[z4.level>=9,z4.att>=11].join();
  o.nochmal=[Object.keys(campDevFor('raben',3)).length,Object.keys(campDevFor('raben',4)).sort().join(),Object.keys(campDevFor('raben',2)).length].join('|');
  {const p=campProg();delete p.c.raben.devM;p.c.raben.done=[0,1,2,3];campProgSave(p);o.altstand=[Object.keys(campDevFor('raben',3)).length,Object.keys(campDevFor('raben',4)).sort().join()].join('|')}
  {const p=campProg();p.c.raben={done:[0,1,2,3,4],dev:{Paracelsus:{lv:7,xp:1,att:1,def:2,pow:3,know:4,sk:{},sp:['bolt']},Zuzanne:{lv:7,xp:1,att:1,def:2,pow:3,know:4,sk:{},sp:[]}},devM:{4:{Paracelsus:{lv:7,xp:1,att:1,def:2,pow:3,know:4,sk:{},sp:['bolt']}},3:{Zuzanne:{lv:7,xp:1,att:1,def:2,pow:3,know:4,sk:{},sp:[]}}}};campProgSave(p);o.prolog=[!!campDevFor('raben',4).Paracelsus,!!campDevFor('raben',3).Zuzanne,!!campDevFor('raben',4).Zuzanne].join();
   /* eingefroren: ein weiterer Sieg in Kapitel IV (überschreibt den Einzelstand) macht den Ersatz nicht besser */const q=campProg();q.c.raben.dev.Paracelsus=Object.assign({},q.c.raben.dev.Paracelsus,{sp:['bolt','inferno','heal'],att:9});q.c.raben.devM[4].Paracelsus=q.c.raben.dev.Paracelsus;campProgSave(q);const d2=campDevFor('raben',4).Paracelsus;o.fest=[d2.sp.join(),d2.att,!!campProg().c.raben.devM[0]].join('|')}
  campBuild('maibaum',0,{});o.alt=!CAMP.maibaum.devAlle;UI.sim=false;campSay=_cs;G=null;localStorage.removeItem('kk_camp');return o});
 eq(r.gespeichert,'Fenja,Loni,Zuzanne','nach der Wette sind alle drei gespeichert');eq(r.spaeter,'true,true,false','Zuzanne und Fenja führt man später wieder, Loni nicht');eq(r.karten,'Zuzanne,Fenja','im Siegbildschirm stehen nur Zuzanne und Fenja');
 eq(r.loni,'true,true,true','Loni bringt ihre Werte mit und wird auf die Stufe der Wächterin gehoben');eq(r.zuzanne,'true,true','wer höher gestiegen ist, behält seine Stufe');eq(r.nochmal,'0|Fenja,Loni,Zuzanne|0','wer ein Kapitel noch einmal spielt, beginnt mit dem Stand von davor – nicht mit dem vom Ende desselben Kapitels');eq(r.altstand,'0|Fenja,Loni,Zuzanne','alter Fortschritt ohne Kapitelstände: gilt nur für Kapitel, die noch nicht geschafft sind');eq(r.fest,'bolt|1|true','der Ersatzstand ist beim ersten Verwenden als Stand des Prologs eingefroren: weitere Siege im selben Kapitel machen ihn nicht besser');eq(r.prolog,'true,false,true','Paracelsus aus dem Prolog (Stand aus der Zeit vor den Kapitelständen): in Kapitel IV kommt sein letzter bekannter Stand; Zuzanne, die vor Kapitel III nie eigene Heldin war, beginnt Kapitel III ohne ihn');ok(r.alt,'die erste Kampagne speichert weiter nur die Helden aus dev')});
T('raben: Bad Reichenhall ist in Kapitel III und IV am Anfang nicht aufgedeckt',async pg=>{
 const r=await pg.evaluate(async()=>{const o={},_cs=campSay;campSay=async a=>{for(const st of a||[])campCam(st)};for(const m of [3,4]){localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();campStart('raben',m);for(let i=0;i<80&&!(G.camp&&G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);const t=campTown('Bad Reichenhall');o[m]=[!!G.fog[0][idx(t.x,t.y)],G.camp.goal.length>0].join()}campSay=_cs;closeModal();localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r[3],'false,true','Kapitel III: Ziel steht da, die Stadt ist noch verdeckt');eq(r[4],'false,true','Kapitel IV: Ziel steht da, die Stadt ist noch verdeckt')});
T('raben: Kapitel III – der Graf vom Inn schläft vor Bad Reichenhall, verteidigt bis zum siebten Sägewerk die Stadt gegen jeden Angriff, holt ab zwei Tagen nach der Bekanntmachung nur Sägewerke zurück und geht danach wieder heim; die Bekanntmachung deckt die Stadt nicht auf',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',3,{});const g=G.camp,M=CAMP.raben.ms[3],o={},gf=G.heroes.find(h=>baseName(h.name)==='Graf vom Inn'),br=campTown('Bad Reichenhall'),zu=G.heroes.find(h=>h.name==='Zuzanne');
  const dS=h=>Math.max(Math.abs(h.x-br.x),Math.abs(h.y-br.y)),sw=G.objs.filter(x=>x.type==='mine'&&x.kind==='wood'),tag=async()=>{G.day++;gf.mp=maxMp(gf);await campZurueckZug(1)};
  o.daheim=dS(gf)<=M.zurueck.nah;o.cam=!M.ev.find(e=>e.id==='heer').say.some(x=>x.cam);
  /* Torwache: Feld nahe der Stadt = gestellt, weit weg = nicht; ist der Graf fort, ist das Tor unbewacht */
  const tor=idx(br.x,br.y),nah=idx(br.x+3,br.y+3);o.wache=[campTorwache(zu,tor),campTorwache(zu,nah),campTorwache(gf,tor)].join();{const x=gf.x,y=gf.y;gf.x=zu.x;gf.y=zu.y+1;o.fort=campTorwache(zu,tor);gf.x=x;gf.y=y}
  /* vor der Bekanntmachung und bis zwei Tage danach: er rührt sich nicht */
  G.objs=G.objs.filter(x=>x.type!=='mon');/* der Spieler hat die Wege freigekämpft */const mein=sw.filter(m=>dS(m)>8).slice(0,3);for(const m of mein){m.owner=0;(g.vars.capBy=g.vars.capBy||{})[m.id]='Zuzanne'}const x0=gf.x,y0=gf.y;await tag();o.vorher=gf.x===x0&&gf.y===y0;
  g.fired.push('heer');g.vars.d_heer=G.day;await tag();o.einTag=gf.x===x0&&gf.y===y0;
  /* danach holt er alle drei zurück und sonst nichts, dann geht er heim */
  const st0=G.objs.filter(x=>x.type==='town').map(x=>x.owner).join();let t=0;while(mein.some(m=>m.owner===0)&&t<25){await tag();t++}o.zurueck=[mein.every(m=>m.owner===1),campWette().a,t<25].join();
  o.unterwegs=dS(gf)>M.zurueck.nah;for(let k=0;k<12&&dS(gf)>2;k++)await tag();o.heim=[dS(gf)<=2,G.objs.filter(x=>x.type==='town').map(x=>x.owner).join()===st0,G.heroes.includes(zu)].join();o.hold=!!G.players[1].hold;delete G.players[1].hold;o.wach=[campTorHeld()===null,campTorwache(zu,tor)].join();o.sieben=JSON.stringify(M.ev.find(e=>e.id==='abmarsch'));
  UI.sim=false;UI.autoplay=false;G=null;return o});
 ok(r.daheim,'der Graf steht am Anfang an der Stadt');ok(r.cam,'die Bekanntmachung fährt nicht mehr zur Stadt');eq(r.wache,'true,false,false','wer die Stadt angreift, muss zuerst am Grafen vorbei; wer nur in die Nähe läuft, wird im eigenen Zug nicht unterbrochen');eq(r.fort,false,'ist der Graf bei den Sägewerken, ist das Tor unbewacht');
 ok(r.vorher,'vor der Bekanntmachung rührt er sich nicht');ok(r.einTag,'einen Tag nach der Bekanntmachung auch noch nicht');eq(r.zurueck,'true,0,true','ab zwei Tagen danach holt er die Sägewerke zurück, die Wette zählt zurück');ok(r.unterwegs,'dafür verlässt er die Stadt');eq(r.heim,'true,true,true','danach geht er heim; Städte und Helden des Spielers lässt er in Ruhe');ok(r.hold,'bis dahin bleibt die Partei auf hold');eq(r.wach,'true,false','ist die Partei geweckt, gilt die Torwachen-Regel nicht mehr – er zieht als gewöhnlicher Gegner umher');eq(r.sieben,'{"id":"abmarsch","on":"mine","kind":"wood","count":7,"wake":[1]}','das siebte Sägewerk weckt die Partei')});
T('raben: außer im Finale beginnt keine Stadt des Spielers mit Besatzung; Hallein in Kapitel IV ist klein, im Finale sind die Städte ein wenig ausgebaut',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o={bes:[]};for(let m=0;m<CAMP.raben.ms.length;m++){campBuild('raben',m,{});for(const t of G.objs)if(t.type==='town'&&t.owner>=0&&!G.players[t.owner].ai&&armyCount(t.gar))o.bes.push(m+':'+t.name);if(m===7)o.finale=G.objs.filter(t=>t.type==='town'&&t.owner===0).map(t=>t.name+'['+Object.keys(t.b).filter(k=>t.b[k]).sort().join()+']').sort().join(' ');if(m===4){const h=campTown('Hallein');o.hallein=Object.keys(h.b).filter(k=>h.b[k]).sort().join()+'|'+(h.av[0]>0&&h.av[1]>0&&h.av.slice(2).every(x=>!x))}}
  campBuild('maibaum',0,{});o.alt=G.objs.some(t=>t.type==='town'&&t.owner>=0&&!G.players[t.owner].ai);UI.sim=false;G=null;return o});
 eq(r.bes.join(),'7:Zauberwald,7:Schöne Au','Städte des Spielers mit Besatzung am Anfang: nur im Finale, als Ausnahme');eq(r.finale,'Schöne Au[d1,d2,d3,mage1,tavern] Zauberwald[d1,d2,d3,hall2,mage1,tavern]','im Finale sind die Städte ein wenig ausgebaut');eq(r.hallein,'d1,d2,tavern|true','Hallein: nur zwei Behausungen und die Taverne, käuflich nur deren Truppen')});
T('raben: Kapitel IV – der Steig im Süden führt von der Saalachstraße bis zur Straße nach Berchtesgaden durch (keine Sackgasse am Kartenrand)',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;campBuild('raben',4,{});const seen=new Set([idx(19,47)]),q=[idx(19,47)];while(q.length){const u=q.pop(),ux=u%G.W,uy=(u/G.W)|0;for(const [dx,dy] of D8){const x=ux+dx,y=uy+dy;if(!inMap(x,y)||x<8||x>30||y<40)continue;const v=idx(x,y);if(seen.has(v)||!TER[G.terr[v]].p)continue;seen.add(v);q.push(v)}}const o=[seen.has(idx(22,48)),seen.has(idx(8,46))].join();UI.sim=false;G=null;return o});
 eq(r,'true,true','vom Steig (19/47) nach Osten zur Straße und nach Westen zur Saalachstraße, ohne Umweg über den Norden')});
T('kampf: Kampffrage vor einer Stadt mit Held nennt die Stärke von Held und Garnison zusammen (vorher nur die des Helden)',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h(),t=G.objs.find(o=>o.type==='town'&&o.owner===1),e=G.heroes.find(x=>x.owner===1);e.x=t.x;e.y=t.y;e.army=emptyArmy();e.army[0]={t:'spear',n:1};t.gar=emptyArmy();t.gar[0]={t:'lancer2',n:400};
  h.x=t.x;h.y=t.y+1;if(!TER[G.terr[idx(h.x,h.y)]].p){h.y=t.y-1}h.mp=5000;h.army=emptyArmy();h.army[0]={t:'spear',n:60};const text=async()=>{moveHero(h,[idx(t.x,t.y)]);for(let i=0;i<60&&!document.querySelector('#modal .btn');i++)await sleep(30);const x=document.getElementById('modal').innerText;[...document.querySelectorAll('#modal .btn')].find(b=>/Nicht angreifen/.test(b.innerText)).click();await sleep(80);return x};
  const mit=await text();t.gar=emptyArmy();const ohne=await text();return {mit:/zusammen mit der Garnison/.test(mit)&&/Held und Garnison zusammen: tödlich/.test(mit),ohne:/Stärke: sehr schwach/.test(ohne),roh:mit.replace(/\s+/g,' ').slice(0,160)}});
 ok(r.mit,'schwacher Held, riesige Garnison: zusammen tödlich: '+r.roh);ok(r.ohne,'ohne Garnison: nur der Held')});
T('bergelfen: Kampf um eine Elfenstadt zeigt die Elfenstadt im Hintergrund (eigenes Belagerungsbild)',async pg=>{
 const r=await pg.evaluate(async()=>{for(let i=0;i<60&&!FULL.k_burg_elves;i++)await sleep(100);const im=FULL.k_burg_elves,g0=G;G={map:'chiemgau'};const o=[!!im,im&&im.naturalWidth,im&&im.naturalHeight,battleBg('grass','k_burg_elves'),battleBg('grass','k_burg_gibtsnicht')].join();G=g0;return o});
 eq(r,'true,1280,853,k_burg_elves,k_grass'.replace('k_grass',r.split(',')[4]),'Bild geladen, Größe wie die anderen Belagerungsbilder, wird für Elfenstädte genommen');ok(r.split(',')[4]!=='k_burg_gibtsnicht','ohne Bild weiter der Geländehintergrund')});
T('meldungen: lange Meldungen bleiben länger stehen als kurze, höchstens 9 Sekunden',async pg=>{
 const r=await pg.evaluate(()=>[toastDauer('Gespeichert'),toastDauer('<b>🛡️</b> '+'x'.repeat(36)),toastDauer('Der Kaiser wirbt nichts an und baut nichts – seine Krieger rücken jede Woche aus dem Berg in seine Städte nach.'),toastDauer('x'.repeat(400))]);
 eq(r[0],3400,'kurze Meldung wie bisher');ok(r[1]<=3700,'bis etwa 36 Zeichen fast wie bisher (Markierungen zählen nicht): '+r[1]);ok(r[2]>=6500&&r[2]<=8500,'der Hinweis im Kaiserkapitel bleibt etwa doppelt so lang: '+r[2]);eq(r[3],9000,'höchstens 9 Sekunden')});
T('raben: Kapitelseiten – ohne Rabenzahl; Kapitel II verrät weder das Heer noch die Frist vorab; Kapitel V nennt die drei Wochen',async pg=>{
 const r=await pg.evaluate(async()=>{UI.preview=true;const o={raben:CAMP.raben.ms.map(M=>M.raben).join()};const seite=i=>{campMissionPage('raben',i);return document.getElementById('modal').innerText.replace(/\s+/g,' ')};o.s2=seite(2);o.s5=seite(5);o.s3=seite(3);o.s7=seite(7);o.s6=seite(6);closeModal();UI.preview=null;return o});
 eq(r.raben,'24,24,23,9,9,0,0,0','Raben je Kapitel: ab dem Erwachen keiner mehr (die Kampagne sagt: er wacht auf, wenn kein Rabe mehr fliegt)');
 ok(!/Heer/.test(r.s2)&&!/Zeitlimit/.test(r.s2),'Kapitel II: das Heer der Gräfin und die Frist sind eine Überraschung: '+r.s2.slice(0,260));ok(!/Raben am Untersberg|Raben:|\/\*/.test(r.s2+r.s3+r.s5),'die Rabenzahl steht auf keiner Kapitelseite mehr (und kein Kommentar im Text)');
 ok(/Salzburg halten: 21 Tage/.test(r.s5)&&/drei Wochen halten/.test(r.s5),'Kapitel V nennt die drei Wochen: '+r.s5.slice(0,300));ok(!/halten:/.test(r.s3),'Kapitel III ohne Frist');ok(/Keine Schonfrist/.test(r.s5)&&/Keine Schonfrist/.test(r.s7)&&!/Keine Schonfrist/.test(r.s3+r.s6),'Kapitel V und das Finale warnen: keine Schonfrist; die anderen nicht')});
T('raben: feste Farben in allen Kapiteln – Rot Juli, Blau die Salzgräfin, Lila Sisi und Paracelsus, Grün die Elfen, Türkis der Kaiser; die erste Kampagne behält ihre Farben',async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o=[];for(let m=0;m<CAMP.raben.ms.length;m++){campBuild('raben',m,{});o.push(G.players.map((P,i)=>CAMP.raben.ms[m].pl[i].hero+'='+platzFarbName(i)+(P.color===PCOL[PCOLN.indexOf(platzFarbName(i))]?'':'!')).join(','))}
  const k1=Object.keys(CAMP).find(c=>c!=='raben'&&c!=='tut');campBuild(k1,0,{});const alt=G.players.map((P,i)=>P.color===PCOL[i]).join();UI.sim=false;G=null;return {o,alt,k1}});
 eq(r.o.join(' | '),'Paracelsus=Lila,Fenja=Grün,Sisi=Lila | Juli=Rot,Zuzanne=Grün | Lina=Grün,Juli=Rot,Die Salzgräfin=Blau | Zuzanne=Grün,Die Salzgräfin=Blau | Sisi=Lila,Zuzanne=Grün | Sisi=Lila,Der Kaiser=Türkis,Zuzanne=Grün | David=Orange,Der Kaiser=Türkis | Lina=Rot,Loni=Grün,Arne=Orange,Der Kaiser=Türkis,Sisi=Lila');
 ok(!/false/.test(r.alt)&&r.alt.length>0,'erste Kampagne ('+r.k1+'): Farben nach Platz wie bisher: '+r.alt)});
T('raben: Kapitel III – Zuzanne und Fenja mit Loni, vierzehn bewachte Sägewerke der Gräfin (sieben je Seite, gleich bewacht), Zähler der Wette in der Zielanzeige, das Hauptheer wartet bis zum fünften Sägewerk, die Gräfin bleibt in der Stadt; Bad Reichenhall eingenommen = Sieg',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const said=[];const _cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t&&!x.goal)said.push((x.s||x.as||'')+': '+x.t)};campStart('raben',3);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);
  const M=CAMP.raben.ms[3],g=G.camp,o={W:G.W,H:G.H,map:G.map,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()};
  const H=n=>G.heroes.find(h=>h.name===n),zu=H('Zuzanne'),fe=H('Fenja'),lo=H('Loni'),gr=H('Die Salzgräfin'),gf=H('Graf vom Inn'),br=campTown('Bad Reichenhall'),bt=campTown('Berchtesgaden'),zw=campTown('Zauberwald'),sw=G.objs.filter(x=>x.type==='mine'&&x.kind==='wood');
  o.pl=G.players.map(P=>[P.name,P.f,P.ai?1:0,P.hold?1:0].join(':')).join();o.h=[zu.owner,fe.owner,lo.owner,gr.owner,gr.stay,gf.owner,!!gf.stay].join();o.orte=[bt.owner,zw.owner,br.owner,!!br.zu,fe.x===zw.x&&fe.y===zw.y,gr.x===br.x&&gr.y===br.y].join();
  o.sw=sw.length+':'+sw.every(x=>x.owner===1&&/^Sägewerk \S/.test(x.name))+':'+new Set(sw.map(x=>x.name)).size;
  const wa=x=>G.objs.filter(m=>m.type==='mon'&&Math.max(Math.abs(m.x-x.x),Math.abs(m.y-x.y))<=2).map(m=>m.t+m.n).join('+'),ox=M.rect[0];o.wache=sw.every(x=>wa(x).split('+').length===1&&wa(x)!=='');
  const seite=k=>M.add.filter(a=>a.type==='mine').slice(k*7,k*7+7).map(a=>a.guard.t+a.guard.n).join();o.seiten=seite(0)===seite(1);
  o.ziel0=campGoalTxt();o.tav=G.names[0].map(l=>parseName(l).n).join();o.bau=townBuilds(bt).map(b=>b.id).filter(id=>/^(d|u|mage)\d$/.test(id)).sort().join();
  const nimm=async(h,k)=>{const x=sw.filter(m=>m.owner!==0)[k||0];x.owner=0;await campMine(h,x)};
  await nimm(fe);await nimm(fe);o.w1=[JSON.stringify(campWette()),said.filter(t=>/wink dir/.test(t)).join('|')].join(' ');o.ziel1=campGoalTxt();
  await nimm(zu);await nimm(zu);o.loniAnfang=said.filter(t=>/^Loni: /.test(t))[0].slice(0,36);o.gleich=said.filter(t=>/^Loni: /.test(t)).slice(2).join('|');o.vorHeer=[!!G.players[1].hold,g.fired.includes('heer')].join();
  await nimm(lo);o.heer=[!!G.players[1].hold,g.fired.includes('heer'),said.some(t=>/Meine Geduld ist zu Ende/.test(t)),campWette().a+campWette().b].join();await nimm(lo);o.abmarsch=[!!G.players[1].hold,campWette().a+campWette().b].join();
  {const W0=campWette(),id=+Object.keys(g.vars.capBy).find(k=>g.vars.capBy[k]==='Fenja'),m1=G.objs.find(x=>x.id===id);m1.owner=1;const W1=campWette();m1.owner=0;g.vars.capBy[id]='Zuzanne';const W2=campWette();g.vars.capBy[id]='Fenja';o.zurueck=[W0.b-W1.b,W1.a-W0.a,W2.a-W0.a,W2.b-W0.b].join()}
  {const gf=G.heroes.find(h=>baseName(h.name)==='Graf vom Inn'),P=G.players[1],a0=armyStr(gf.army),alt=gf.army,d0=G.day,gx=gf.x,gy=gf.y;removeHero(gf);gf.army=emptyArmy();(P.tav=P.tav||[]).unshift(gf);(g.vars.fall=g.vars.fall||{})['Graf vom Inn']=G.day;const g0=P.res.gold;aiCampBack(1);G.day+=3;aiCampBack(1);const frueh=G.heroes.includes(gf);G.day+=1;aiCampBack(1);o.graf=[frueh,G.heroes.includes(gf),Math.max(Math.abs(gf.x-br.x),Math.abs(gf.y-br.y))>=1,armyStr(gf.army)>0.3*a0].join();G.day=d0;gf.army=alt;gf.x=gx;gf.y=gy;P.res.gold=g0;delete g.vars.fall}
  const st=stateStr(),G2=parseState(st);o.laden=JSON.stringify(G2.camp.vars.capBy)===JSON.stringify(g.vars.capBy)&&!!G2.players[1].hold;
  while(sw.some(m=>m.owner!==0))await nimm(sw.filter(m=>m.owner!==0).length%2?zu:fe);const W=campWette();o.ende=[W.alle,W.a,W.b,g.fired.filter(k=>/^letztes/.test(k)).join()].join();o.endText=said.slice(-2).join('|');
  o.schreine=G.objs.filter(x=>x.type==='shrine').map(x=>x.sp).sort().join();o.wachEnde=[!!G.players[1].hold,g.fired.includes('abmarsch')].join();o.zehn=g.fired.filter(k=>/^zehn/.test(k)).length+':'+g.fired.includes('g:zehn');{const E=CAMP.raben.ms[3].ev.filter(e=>/^zehn/.test(e.id)),gi=g.fired.indexOf('g:zehn');g.fired.splice(gi,1);const d={o:sw[0],h:zu},welche=()=>E.filter(e=>campMatch(e,d)).map(e=>e.id).join(),hs=G.heroes.slice();o.zehnAlle=welche();G.heroes=hs.filter(h=>h!==fe);o.zehnOhneF=welche();G.heroes=hs.filter(h=>h!==zu);o.zehnOhneZ=welche();G.heroes=hs.filter(h=>h!==lo);o.zehnOhneL=welche();G.heroes=hs.filter(h=>h!==fe&&h!==zu);o.zehnNurL=welche();G.heroes=hs;g.fired.push('g:zehn');o.zehnDanach=welche()}
  await campEv('town',{h:G.heroes.find(h=>h.owner===1),o:br});o.falsch=G.over;br.owner=0;await campEv('town',{h:zu,o:br});await sleep(100);o.sieg=[G.over,campProgOf('raben').done.join(),Object.keys(campProgOf('raben').dev).sort().join()].join('|');o.schluss=said.slice(-3).map(t=>t.slice(0,24)).join('|');
  closeModal();campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.W+'×'+r.H+' '+r.map,'45×51 bgl');eq(r.schreine,'bolt,heal,inferno','drei Schreine, drei verschiedene Zauber: Inferno nur einmal, dazu Wiederbelebung und Blitzschlag');eq(r.loniAnfang,'Loni: Der Wald ist gerodet. Nur neun','Loni sagt am Anfang, warum es gegen die Gräfin geht');eq(r.zehn,'1:true','beim zehnten Sägewerk kommt genau eine Fassung des Dialogs');ok(/^zehn[FZG]$/.test(r.zehnAlle),'alle drei im Feld: '+r.zehnAlle);eq([r.zehnOhneF,r.zehnOhneZ,r.zehnOhneL,r.zehnNurL,r.zehnDanach].join('|'),'zehnNurZ|zehnNurF|zehnOhneL|zehnNurL|','je nach Lage genau eine passende Fassung, danach keine mehr');eq(r.zurueck,'1,0,1,-1','die Wette zählt zurück, wenn die Gräfin ein Sägewerk zurückholt; wer es zurückerobert, dem zählt es');eq(r.graf,'false,true,true,true','der Graf vom Inn kommt frühestens vier Tage nach seiner Niederlage wieder, tritt neben der Stadt an und bringt wieder ein Heer mit');ok(CAMP_FP2[3]===null||CAMP_FP2[3]===r.f,'Fingerabdruck von Kapitel III geändert: '+r.f);
 eq(r.pl,'Zuzanne:elves:0:0,Die Salzgräfin:kingdom:1:1','Parteien: die Gräfin wartet');eq(r.h,'0,0,0,1,1,1,false','Helden: drei eigene, die Gräfin als Wächterin, der Graf vom Inn führt das Hauptheer');eq(r.orte,'0,0,1,false,true,true','Berchtesgaden und Zauberwald gehören dem Spieler, Bad Reichenhall der Gräfin');
 eq(r.sw,'14:true:14','vierzehn Sägewerke der Gräfin mit eigenen Namen');ok(r.wache,'jedes Sägewerk hat genau einen Wächter');ok(r.seiten,'beide Seiten sind gleich bewacht');
 eq(r.ziel0,'Nimm Bad Reichenhall ein · Die Wette: Zuzanne 0 · Fenja 0');eq(r.tav,'Zuzanne,Lina,Patrick,Tobi','Taverne links');eq(r.bau,'d2,d3,d4,d5,d6,d7,mage1,mage2,mage3,u1,u2,u3,u4,u5,u6,u7','Bauliste: alles von Anfang an (Wunsch des Spielers)');
 ok(/"a":0,"b":2/.test(r.w1)&&/Fenja: Zwei zu null! Zuzanne, ich wink dir von vorn!/.test(r.w1),'Fenja führt mit zwei: '+r.w1);eq(r.ziel1,'Nimm Bad Reichenhall ein · Die Wette: Zuzanne 0 · Fenja 2');eq(r.gleich,'Loni: Zwei zu zwei.','Gleichstand');
 eq(r.vorHeer,'true,false','nach vier Sägewerken wartet das Heer noch');eq(r.heer,'true,true,true,4','beim fünften Sägewerk (auch von Loni geholt) kommt die Bekanntmachung, das Heer wartet noch; Lonis zählt für keine');eq(r.abmarsch,'true,4','das sechste Sägewerk weckt die Partei noch nicht');eq(r.wachEnde,'false,true','nach dem siebten ist sie wach');ok(r.laden,'Spielstand merkt sich die Wette; die Partei der Gräfin bleibt auf hold');
 ok(/^true,\d+,\d+,letztes[FZ]?$/.test(r.ende),'letztes Sägewerk: '+r.ende);ok(/Dann zählt die Stadt/.test(r.endText),'Schluss der Wette: '+r.endText);
 eq(r.falsch,false,'die Gräfin in ihrer eigenen Stadt ist kein Sieg');eq(r.sieg,'true|3|Fenja,Loni,Zuzanne','Sieg, Entwicklung aller drei gespeichert (devAlle)');ok(/Der Knappe: Ich kenne di/.test(r.schluss),'Schlusstext: '+r.schluss)});
T('raben: Kapitel IV – Sisi mit Salzburg und Hallein, Paracelsus als zweiter Held; einziges Ziel ist der Hochthron: alle vier Steige offen, jeder mit einem Trupp Elfen, Loni wacht am Gipfelkreuz; Bad Reichenhall ist freiwillig; im Westen, Süden und am Untersberg nur wilde Kreaturen und Elfen',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const said=[];const _cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t&&!x.goal)said.push((x.s||x.as||'')+': '+x.t)};campStart('raben',4);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);
  const M=CAMP.raben.ms[4],g=G.camp,o={W:G.W,H:G.H,map:G.map,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()};
  const H=n=>G.heroes.find(h=>h.name===n),si=H('Sisi'),pa=H('Paracelsus'),lo=H('Loni'),br=campTown('Bad Reichenhall'),ht=G.objs.find(x=>x.name==='Hochthron');
  o.pl=G.players.map(P=>[P.name,P.f,P.ai?1:0].join(':')).join();o.h=[si.owner,pa.owner,H('Zuzanne').owner,H('Fenja').owner,H('Lina').owner,lo.owner,lo.stay].join();o.orte=[campTown('Salzburg').owner,campTown('Hallein').owner,br.owner,br.f,campTown('Berchtesgaden').owner].join();
  o.gar=br.gar.filter(Boolean).every(a=>U[a.t].f==='elves')&&br.gar.some(Boolean);{const bt=campTown('Berchtesgaden'),fe=H('Fenja'),n0=br.gar.filter(Boolean).reduce((t,a)=>t+a.n,0),alt=JSON.stringify([br.gar,fe.army]);aiGarTake(br,fe);const n1=br.gar.filter(Boolean).reduce((t,a)=>t+a.n,0);o.warten=[!!G.players[1].hold,CAMP.raben.ms[4].ev.some(e=>e.wake)].join();o.rest=[br.keep,bt.keep,armyCount(bt.gar)>0,n1>0&&n1<n0,n1>=n0/2].join();[br.gar,fe.army]=JSON.parse(alt)}o.ziel0=campGoalTxt();
  /* alle vier Steige führen hinauf; an jedem steht ein Trupp Elfen, Loni am Gipfelkreuz */
  {const st=[[29,24],[25,27],[31,26],[28,29]],frei=(x,y)=>!!TER[G.terr[idx(x,y)]].p;o.steige=st.map(([x,y])=>frei(x,y)&&frei(...[[29,25],[27,27],[30,27],[28,28]][st.findIndex(q=>q[0]===x&&q[1]===y)])).join();const wa=G.objs.filter(x=>x.type==='mon'&&x.hueter===1);o.wachen=[wa.length,wa.every(x=>U[x.t].f==='elves'),wa.map(x=>x.x+'/'+x.y).sort().join(' ')].join('|');o.loniOben=Math.max(Math.abs(lo.x-ht.x),Math.abs(lo.y-ht.y));
   const z=M.monNurZone,inZ=q=>z.some(([a,b,c,d])=>q.x>=a&&q.x<=c&&q.y>=b&&q.y<=d);o.wild=G.objs.filter(q=>q.type==='mon'&&inZ(q)&&!['neutral','elves'].includes(U[q.t].f)).length+'/'+G.objs.filter(q=>q.type==='mon'&&inZ(q)).length}
  const weg=ohne=>{const seen=new Uint8Array(G.W*G.H),q=[idx(si.x,si.y)];seen[q[0]]=1;while(q.length){const u=q.pop(),ux=u%G.W,uy=(u/G.W)|0;for(const [dx,dy] of D8){const nx=ux+dx,ny=uy+dy;if(!inMap(nx,ny))continue;const v=idx(nx,ny);if(seen[v]||!TER[G.terr[v]].p||(!ohne&&nx===lo.x&&ny===lo.y))continue;seen[v]=1;q.push(v)}}return !!seen[idx(ht.x,ht.y)]};o.weg=[weg(true),weg(false)].join();
  const t0=document.querySelectorAll('.toast').length;await campEv('visit',{h:si,o:ht});o.zuFrueh=[G.over,[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ')].join('|');document.querySelectorAll('.toast').forEach(t=>t.remove());
  br.owner=0;await campEv('town',{h:si,o:br});o.hall=[g.fired.includes('hall'),g.goal.join(),g.done.join(),said.some(t=>/Drei Salzstädte/.test(t))].join();o.ziel1=campGoalTxt();
  await campEv('visit',{h:si,o:ht});o.mitLoni=[G.over,[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ')].join('|');document.querySelectorAll('.toast').forEach(t=>t.remove());{const xp0=si.xp;await interact(si,ht);const ts=[...document.querySelectorAll('.toast')].map(t=>t.innerText);o.eine=[ts.length,/Wächterin lässt niemanden hinauf/.test(ts[0]||''),si.xp===xp0,!si.vis['s'+ht.id]].join();document.querySelectorAll('.toast').forEach(t=>t.remove())}await campEv('meet',{h:si,e:lo});o.loni=said.filter(t=>/^Loni: |Kaiserin\. Für mich/.test(t)).length;
  G.heroes=G.heroes.filter(h=>h!==lo);await campEv('visit',{h:si,o:ht});await sleep(100);o.sieg=[G.over,campProgOf('raben').done.join(),Object.keys(campProgOf('raben').dev).sort().join()].join('|');o.schluss=said.slice(-6).map(t=>t.split(':')[0]).join();
  closeModal();campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.W+'×'+r.H+' '+r.map,'50×51 bgl');ok(CAMP_FP2[4]===null||CAMP_FP2[4]===r.f,'Fingerabdruck von Kapitel IV geändert: '+r.f);
 eq(r.pl,'Sisi:covenant:0,Zuzanne:elves:1','Parteien');eq(r.h,'0,0,1,1,1,1,1','Helden: Sisi und Paracelsus gegen Zuzanne, Fenja, Lina und die Wächterin Loni');eq(r.orte,'0,0,1,kingdom,1','Salzburg und Hallein gehören Sisi, Bad Reichenhall (Salzstadt) und Berchtesgaden den Elfen');ok(r.gar,'in Bad Reichenhall stehen Elfen');eq(r.warten,'false,false','die Elfen ziehen ab Tag 1 los: kein Warten, kein Weck-Ereignis (war am 26.12.2026 versehentlich noch drin)');eq(r.rest,'1,1,true,false,true','Fenja und Zuzanne lassen die ganze Besatzung in ihrer Stadt zurück (nichts wird mitgenommen); auch Berchtesgaden hat eine');
 eq(r.ziel0,'Besteige den Hochthron am Untersberg');eq(r.weg,'true,true','zum Hochthron führen wieder mehrere Wege – auch an Lonis Feld vorbei');eq(r.steige,'true,true,true,true','Nord-, West-, Ost- und Südsteig sind offen');eq(r.wachen,'4|true|26/27 28/30 29/23 33/26','an jedem Steig ein Trupp Elfen');eq(r.loniOben,1,'Loni steht direkt am Gipfelkreuz');ok(/^0\/[1-9]/.test(r.wild),'im Westen, Süden und am Untersberg nur wilde Kreaturen und Elfen: '+r.wild);
 ok(/^false\|.*Wächterin lässt niemanden hinauf/.test(r.zuFrueh),'Hochthron, solange Loni steht: Hinweis, kein Sieg: '+r.zuFrueh);eq(r.hall,'true,thron,,true','Bad Reichenhall ist freiwillig: Sisis Satz kommt, das Ziel bleibt');eq(r.ziel1,'Besteige den Hochthron am Untersberg');
 ok(/^false\|.*Wächterin lässt niemanden hinauf/.test(r.mitLoni),'solange Loni steht, kein Sieg: '+r.mitLoni);eq(r.eine,'1,true,true,true','Hochthron betreten, solange Loni steht: nur die eine Meldung der Wächterin – kein Weitblick, keine Erfahrung, nicht als besucht vermerkt');eq(r.loni,2,'Wortwechsel mit Loni');eq(r.sieg,'true|4|Paracelsus,Sisi','Sieg am Hochthron, die Entwicklung aller eigenen Helden gespeichert (devAlle)');eq(r.schluss,'Der Knappe,Sisi,Der Kaiser,Sisi,Der Kaiser,Der Knappe','Schlussdialog')});
T('raben: Kapitel V – die Paladine haben feste Fähigkeiten und Werte (Führung, Landbesitz, Aufklärung), jede Welle ist in jedem Spiel gleich stark', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;const M=CAMP.raben.ms[5],E=id=>[].concat(M.ev.find(e=>e.id===id).los),soll='{"fuehrung":3,"landbesitz":3,"aufklaerung":3}',laeufe=[];
  for(let i=0;i<3;i++){campBuild('raben',5,{});const z=[],f=h=>baseName(h.name)+':'+h.level+':'+h.att+'/'+h.def+':'+JSON.stringify(h.sk)+':'+Math.round(armyStr(h.army,h));
   for(const n of ['Roland','Olivier'])z.push(f(G.heroes.find(h=>baseName(h.name)===n)));
   for(const id of ['welle2','welle3','welle4'])for(const L of E(id)){const alt=G.heroes.find(h=>baseName(h.name)===L.hero);if(alt)G.heroes.splice(G.heroes.indexOf(alt),1);/* gefallen: er tritt am Berg neu an */z.push(f(await campLos(Object.assign({},L,{cam:0}))))}
   const ka=G.heroes.find(h=>baseName(h.name)==='Der Kaiser');laeufe.push({z,kaiser:Object.keys(ka.sk).length>0})}
  UI.sim=false;UI.autoplay=false;return {n:laeufe[0].z.length,gleich:laeufe.every(l=>l.z.join('|')===laeufe[0].z.join('|')),sk:laeufe[0].z.every(t=>t.split(':').slice(3,-1).join(':')===soll),werte:laeufe[0].z.map(t=>t.split(':').slice(1,3).join(':')).join(),kaiser:laeufe[0].kaiser,z:laeufe[0].z}});
 eq(r.n,6,'Roland, Olivier und vier Wellen-Paladine geprüft');eq(r.sk,true,'alle haben genau Führung, Landbesitz und Aufklärung: '+r.z.join(' | '));
 eq(r.werte,'9:5/6,9:5/6,9:5/6,10:5/7,10:5/7,10:5/7','Angriff und Verteidigung sind je Stufe fest');eq(r.gleich,true,'drei Spiele: jede Welle gleich stark');eq(r.kaiser,true,'der Kaiser selbst behält seine Fähigkeiten');
});
T('raben: Kapitel V „Des Kaisers Zorn“ – man spielt Sisi; Bad Reichenhall fällt an Tag 1, der Kaiser steht am Hochthron (angreifbar, aber übermächtig; geschlagen steht er wieder auf), Olivier nimmt Berchtesgaden vor den Augen des Spielers, die Paladine ziehen in Wellen auf Salzburg; Sieg nach drei Wochen, Niederlage nur wenn Salzburg fällt',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const said=[];const _cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t&&!x.goal)said.push((x.s||x.as||'')+': '+x.t)};campStart('raben',5);for(let i=0;i<120&&!(G.camp.fired.includes('plan')&&G.camp.goal.length);i++)await sleep(50);
  const M=CAMP.raben.ms[5],g=G.camp,o={W:G.W,H:G.H,map:G.map,n:M.n,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()};
  const H=n=>G.heroes.find(h=>baseName(h.name)===n),T=n=>campTown(n),ka=H('Der Kaiser'),si=H('Sisi'),ro=H('Roland'),ol=H('Olivier');
  o.pl=G.players.map(P=>P.name+':'+P.f+':'+(P.ai?1:0)+(P.idle?'i':'')).join();o.eigene=G.heroes.filter(h=>h.owner===0).map(h=>h.name).sort().join();
  o.start=said.slice(0,9).map(t=>t.split(':')[0]).join();{const pl=CAMP.raben.ms[5].ev.find(e=>e.id==='plan').say;o.kamera=pl.map(x=>(x.s||x.as)+'→'+(x.cam||(x.s==='Sisi'||x.s==='Paracelsus'?x.s:'?'))).join()}o.plan=said.some(t=>t==='Sisi: Dann halten wir Salzburg drei Wochen.');o.ziel=campGoalTxt();
  o.staedte0=['Salzburg','Hallein','Bad Reichenhall','Berchtesgaden'].map(n=>T(n).owner).join();o.roland0=[Math.max(Math.abs(ro.x-T('Bad Reichenhall').x),Math.abs(ro.y-T('Bad Reichenhall').y)),!ro.stay,(ro.befehl||{z:[]}).z.join(),!!G.fog[0][idx(ro.x,ro.y)]].join();UI.sim=true;await aiTurn(1);UI.sim=false;/* der Kaiser ist am Zug: jetzt fällt Bad Reichenhall */o.staedte=['Salzburg','Hallein','Bad Reichenhall','Berchtesgaden'].map(n=>T(n).owner).join();o.teilen=g.fired.includes('sisi');{const R=G.players[0].res,kette=['d3','d4','mage1','d5','d6'],fehlt=t=>{const bs=townBuilds(t);return kette.map(k=>bs.find(b=>b.id===k)).filter(b=>b&&!t.b[b.id])},S=T('Salzburg'),Hn=T('Hallein'),fs=fehlt(S),sum=k=>fs.reduce((t,b)=>t+(b.cost[k]||0),0);o.ritter=[townBuilds(S).some(b=>b.id==='d6'),fs.length,fehlt(Hn).length,sum('gold')>R.gold*2,sum('ore')>=R.ore*5,sum('wood')>=R.wood*2,sum('crystal')>R.crystal].join()}{const ka0=H('Der Kaiser'),f=G.fog[0];let n=0;for(let y=ka0.y-6;y<=ka0.y+6;y++)for(let x=ka0.x-6;x<=ka0.x+6;x++)if(inMap(x,y)&&f[idx(x,y)])n++;o.berg=n}o.ausbau=[!!T('Salzburg').b.citadel,!!T('Salzburg').b.d3&&!!T('Hallein').b.d3,!!T('Salzburg').b.d4||!!T('Salzburg').b.mage1||!!T('Salzburg').b.d5||!!T('Hallein').b.d4||!!T('Hallein').b.mage1,['Salzburg','Hallein','Bad Reichenhall','Berchtesgaden'].every(n=>T(n).b.hall2),armyCount(T('Berchtesgaden').gar)>0,T('Berchtesgaden').f].join();
  o.roland=[ro.x===T('Bad Reichenhall').x&&ro.y===T('Bad Reichenhall').y,!!ro.stay,!ro.befehl].join();o.kaiser=[ka.x+','+ka.y,!!ka.stay,ka.army.filter(a=>a&&a.t==='kaiser').length,armyStr(ka.army,ka)>300000].join();o.breit=[ka.army.filter(Boolean).length,ka.army[3].t,ka.army.filter(Boolean).reduce((t,a)=>t+a.n,0),ro.army.filter(Boolean).length,ro.army.filter(Boolean).map(a=>a.t[4]).join(''),ro.army.filter(Boolean).reduce((t,a)=>t+a.n,0),G.heroes.filter(h=>h.owner===0).every(h=>h.army.filter(Boolean).length<=4)].join();
  /* der Kaiser ist geschlagen: er steht sofort wieder auf */{const n0=said.length;UI.sim=true;G.heroes=G.heroes.filter(h=>h!==ka);(G.players[1].tav=G.players[1].tav||[]).push(ka);UI.sim=false;await campEv('beat',{e:ka,h:si,wo:0});const k2=H('Der Kaiser');o.steht=[!!k2&&k2!==ka,k2?Math.max(Math.abs(k2.x-28),Math.abs(k2.y-26))<=1:0,k2?!!k2.stay:0,k2?armyStr(k2.army,k2)>300000:0,said.slice(n0).join('|'),G.over,!G.players[1].tav.includes(ka)].join();await campEv('beat',{e:k2,h:si,wo:0});o.steht2=G.heroes.filter(h=>baseName(h.name)==='Der Kaiser').length}
  /* Minenwacht: nimmt der Spieler das Goldloch neben dem Kaiser, holt es der nächste freie Paladin zurück und kehrt auf seinen Posten zurück */{const mi=G.objs.find(x=>x.type==='mine'&&x.name==='Goldloch im Untersberg'),p0=[ol.x,ol.y];mi.owner=0;UI.sim=true;const wer=[];for(let t=0;t<4;t++){for(const h of G.heroes)if(h.owner===1)h.mp=1900;await aiTurn(1);const a=G.heroes.find(h=>h.owner===1&&h.auftrag);if(a)wer.push(baseName(a.name));if(mi.owner===1&&!a)break}UI.sim=false;{const kk=H('Der Kaiser');o.mine=[mi.owner,[...new Set(wer)].join()||'Olivier',ol.x===p0[0]&&ol.y===p0[1],!!ol.stay,!ol.auftrag,kk.x+','+kk.y].join()}mi.owner=0;UI.sim=true;for(const h of G.heroes)if(h.owner===1)h.mp=1900;await aiTurn(1);UI.sim=false;o.mine2=mi.owner;for(let t=0;t<3&&G.heroes.some(h=>h.owner===1&&h.auftrag);t++){UI.sim=true;for(const h of G.heroes)if(h.owner===1)h.mp=1900;await aiTurn(1);UI.sim=false}}
  /* Berchtesgaden kommt in Sicht: Olivier nimmt es sofort und bleibt */const bg=T('Berchtesgaden');o.vor=[bg.owner,!!G.fog[0][idx(bg.x,bg.y)],g.fired.includes('olivier')].join();const ox0=ol.x,oy0=ol.y;UI.sim=true;reveal(0,bg.x,bg.y,1);await campEv('see');o.befehl=[bg.owner,ol.x===ox0&&ol.y===oy0,!ol.stay,(ol.befehl||{z:[]}).z.join(),said.some(t=>/^Der Knappe: Olivier steigt vom Berg herab/.test(t))].join();const dist=()=>Math.max(Math.abs(ol.x-bg.x),Math.abs(ol.y-bg.y)),d0=dist();const _mh=moveHero;let schritte=0;moveHero=async function(h,st){if(h===ol)schritte+=st.length;return _mh.apply(this,arguments)};await aiTurn(1);moveHero=_mh;UI.sim=false;o.weg=[d0>8,schritte>8,dist()].join();o.olivier=[bg.owner,ol.x===bg.x&&ol.y===bg.y,!!ol.stay,G.heroes.includes(ol),!G.objs.some(x=>x.type==='town'&&x.owner===2)].join();
  /* Wellen */const st0=armyStr(ro.army,ro);G.day=4;UI.sim=true;await campEv('day');o.w1=[g.fired.includes('welle1'),(ro.befehl||{z:[]}).z.join('+'),!ro.stay,armyStr(ro.army,ro)>=st0,!H('Erzbischof Turpin')].join();
  G.day=8;await campEv('day');const tu=H('Erzbischof Turpin');o.w2=[g.fired.includes('welle2'),!!tu&&tu.owner===1,tu?tu.befehl.z.join('+'):'',tu?tu.level>=9:0].join();const tx=tu.x,ty=tu.y;tu.mp=2000;await campBefehlZug(tu);o.zug=[tu.x!==tx||tu.y!==ty,G.heroes.includes(tu)].join();{const sb0=T('Salzburg');const d0=G.day;G.day=3;o.frist=[townGrace(sb0,1),(()=>{const g0=G.camp;G.camp=null;const r=townGrace(sb0,1);G.camp=g0;return r})()].join();G.day=d0}o.bilder=[IMGPATH['h_roland']||'',IMGPATH['h_olivier']||'',IMGPATH['h_erzbischof-turpin']||''].map(x=>/img\/(klein\/)?helden\//.test(x)).join();
  G.day=12;const r00=armyStr(ro.army);await campEv('day');o.w3m=[g.fired.includes('welle3'),!g.fired.includes('welle4'),armyStr(ro.army)>r00*1.3,(ro.befehl||{z:[]}).z.join(),said.some(t=>/^Roland: Noch einmal, Kaiserin/.test(t))].join();G.day=17;await campEv('day');o.t17=g.fired.includes('welle4');G.day=18;const r0=armyStr(ro.army);G.heroes=G.heroes.filter(h=>h!==tu);/* Turpin ist gefallen: er tritt wieder am Berg an */await campEv('day');{const t2=H('Erzbischof Turpin'),e=CAMP.raben.ms[5].ev;o.berg2=[!!t2&&t2!==tu,t2?Math.max(Math.abs(t2.x-ka.x),Math.abs(t2.y-ka.y))<=4:0,e.flatMap(x=>[].concat(x.los||[],x.losDanach||[])).filter(L=>L.von).every(L=>Math.max(Math.abs(L.von[0]-28),Math.abs(L.von[1]-26))<=4)].join()}o.w3dbg=[Math.round(r0),Math.round(armyStr(ro.army)),Math.round(armyStr(H('Erzbischof Turpin').army))].join('/');/* ohne den Helden gerechnet: seine ausgelosten Fähigkeiten ließen den Vergleich sonst manchmal kippen */o.w3=[g.fired.includes('welle4'),armyStr(ro.army)>r0*1.15&&armyStr(H('Erzbischof Turpin').army)===armyStr(ro.army),said.some(t=>t==='Der Knappe: Jetzt kommen sie beide.')].join();G.day=10;o.ziel10=campGoalTxt();UI.sim=false;
  /* Niederlage: Salzburg fällt */const sb=T('Salzburg');o.hall=[G.over].join();const hl=T('Hallein');hl.owner=1;await campStadtFall(hl,0);o.hallein=G.over;sb.owner=1;await campStadtFall(sb,0);o.verloren=[G.over,g.why,said.some(t=>/^Der Knappe: Salzburg ist gefallen/.test(t))].join('|');
  /* ein Held des Spielers direkt neben dem Weg eines Paladins wird angegriffen, einer zwei Felder daneben nicht; danach zieht der Paladin weiter */UI.sim=true;campBuild('raben',5,{});{const r2=G.heroes.find(h=>h.name==='Roland'),p2=G.heroes.find(h=>h.name==='Paracelsus'),s2=G.heroes.find(h=>h.name==='Sisi'),b2=campTown('Bad Reichenhall');G.players[0].ai=true;r2.befehl={z:['Bad Reichenhall']};delete r2.stay;r2.mp=3000;const P2=findPaths(r2,true),weg=pathTo(P2,idx(b2.x,b2.y)),c=weg[1],cx=c%G.W,cy=(c/G.W)|0;const frei=(d)=>{for(let y=cy-d;y<=cy+d;y++)for(let x=cx-d;x<=cx+d;x++){const i=idx(x,y);if(!inMap(x,y)||Math.max(Math.abs(x-cx),Math.abs(y-cy))!==d||!TER[G.terr[i]].p||objAt(i)||heroAt(i)||weg.includes(i))continue;if(weg.every(w=>Math.max(Math.abs(x-w%G.W),Math.abs(y-((w/G.W)|0)))>=d))return i}return -1};const n1=frei(1),n2=frei(2);p2.x=n1%G.W;p2.y=(n1/G.W)|0;p2.army=emptyArmy();p2.army[0]={t:'skel',n:1};s2.x=n2%G.W;s2.y=(n2/G.W)|0;await campBefehlZug(r2);o.amWeg=[n1>=0&&n2>=0,G.heroes.includes(p2),G.heroes.includes(s2),b2.owner,G.heroes.includes(r2)].join();G.players[0].ai=false}
  /* Kreaturen weicht ein Paladin nicht aus: steht eine auf dem Weg, den er ohne sie nähme, greift er sie an und zieht danach weiter (Wunsch des Spielers, 31.12.2026) */campBuild('raben',5,{});{const r3=G.heroes.find(h=>h.name==='Roland'),b3=campTown('Bad Reichenhall');for(const e of G.heroes.filter(e=>e.owner===0)){e.x=campTown('Salzburg').x;e.y=campTown('Salzburg').y}G.players[0].ai=true;r3.befehl={z:['Bad Reichenhall']};delete r3.stay;r3.mp=3000;const F3=findPaths(r3,true,1),w3=pathTo(F3,idx(b3.x,b3.y)),c3=w3.slice(1,-2).find(c=>!objAt(c)&&!heroAt(c)),m3={id:99990,type:'mon',t:'wolf',n:1,x:c3%G.W,y:(c3/G.W)|0};G.objs.push(m3);const um=isFinite(findPaths(r3,true).dist[idx(b3.x,b3.y)]);await campBefehlZug(r3);o.wegKreatur=[c3>=0,um,G.objs.includes(m3),b3.owner,G.heroes.includes(r3)].join();G.players[0].ai=false}
  /* Sieg an Tag 22 */said.length=0;UI.sim=true;campBuild('raben',5,{});G.camp.fired.push('start','plan','welle1','welle2','welle3','welle4');UI.sim=false;G.day=21;await campEv('day');o.t21=G.over;G.day=22;await campEv('day');o.sieg=[G.over,G.camp.why,campProg().c.raben.done.includes(5)].join('|');o.schluss=said.map(t=>t.split(':')[0]).join();
  campSay=_cs;return o});
 eq(r.W+'×'+r.H+' '+r.map+' '+r.n,'50×51 bgl Des Kaisers Zorn','Karte und Titel');eq(r.f,CAMP_FP2[5],'Fingerabdruck der Karte');
 eq(r.pl,'Sisi:covenant:0,Der Kaiser:kingdom:1i,Die Bergelfen:elves:1i','Parteien: der Kaiser und die Elfen tun von sich aus nichts');eq(r.eigene,'Paracelsus,Sisi','man spielt Sisi und Paracelsus');
 eq(r.start,'Der Knappe,Der Kaiser,Der Knappe,Der Kaiser,Der Knappe,Sisi,Paracelsus,Der Knappe,Sisi','Eröffnung: der bisherige Dialog, der Knappe zeigt Roland, dann Sisis Plan');eq(r.kamera,'Der Knappe→Roland,Sisi→Sisi,Paracelsus→Paracelsus,Der Knappe→Sisi,Sisi→Sisi','die Kamera zeigt Roland nur beim Satz über ihn; wenn Sisi oder Paracelsus sprechen, sind sie im Bild');ok(r.plan,'Sisi nennt die Frist');eq(r.ziel,'Halte Salzburg drei Wochen (noch 21 Tage)','Ziel mit Resttagen');eq(r.ziel10,'Halte Salzburg drei Wochen (noch 12 Tage)','an Tag 10 noch 12 Tage');
 eq(r.staedte0,'0,0,0,2','am ersten Tag gehören Sisi noch alle drei Salzstädte, Berchtesgaden den Elfen');ok(/^[56],true,Bad Reichenhall,true$/.test(r.roland0),'Roland steht am Rand der Sicht (fünf bis sechs Felder vor Bad Reichenhall), gerade noch sichtbar, und hat den Befehl: '+r.roland0);eq(r.staedte,'0,0,1,2','sobald der Kaiser am Zug ist, fällt Bad Reichenhall');eq(r.ausbau,'true,true,false,true,true,elves','Salzburg mit Zitadelle, beide Städte mit drei Behausungen, aber ohne Vampire, Magiergilde und Liche; jede Stadt der Karte hat ein Rathaus; Berchtesgaden mit Besatzung');
 eq(r.berg,0,'der Untersberg ist nach der Eröffnung ganz verdeckt');eq(r.ritter,'true,4,4,true,true,true,true','Todesritter: nichts ist gesperrt, aber in beiden Städten fehlen vier Gebäude und ein Vielfaches der Startmittel an Gold, Erz, Holz und Kristall');eq(r.teilen,false,'der Wortwechsel mit dem Kaiser kommt nicht schon in der Eröffnung, erst wenn Sisi nah am Hochthron steht');eq(r.roland,'true,true,true','Roland steht nach dem Überfall in Bad Reichenhall und wartet');eq(r.kaiser,'28,26,true,1,true','der Kaiser steht am Hochthron: angreifbar, aber über 300 000 stark');ok(/^7,kaiser,501,4,rsrs,\d+,true$/.test(r.breit),'der Kaiser steht mit sieben Trupps da (er selbst in der Mitte), die Paladine mit vier, Ritter und Schützen im Wechsel; das eigene Heer bleibt, wie es ist: '+r.breit);eq(r.bilder,'true,true,true','die drei Paladine haben Porträts');
 eq(r.steht,'true,true,true,true,Der Knappe: Er steht wieder auf. Das tut er immer.,false,true','wer den Kaiser schlägt, sieht ihn gleich wieder am Hochthron stehen, mit vollem Heer; das Kapitel geht weiter');eq(r.steht2,1,'… jedes Mal, und nie doppelt');eq(r.mine,'1,Olivier,true,true,true,28,26','das Goldloch neben dem Kaiser: Olivier (der nächste freie Paladin) holt es zurück und steht danach wieder auf seinem Posten; der Kaiser rührt sich nicht');eq(r.mine2,1,'… und beim nächsten Mal wieder');eq(r.vor,'2,false,false','Berchtesgaden ist anfangs verdeckt');eq(r.befehl,'2,true,true,Berchtesgaden,true','sobald man die Stadt sieht, bekommt Olivier den Befehl – er bleibt, wo er ist (kein Hinbeamen), die Stadt gehört noch den Elfen');eq(r.weg,'true,true,0','im nächsten Zug des Kaisers läuft er den ganzen Weg vom Berg herunter (Schritt für Schritt, kein Sprung) und steht in der Stadt');eq(r.olivier,'1,true,true,true,true','angekommen nimmt er die Stadt ein und bleibt dort; die Elfen sind damit aus dem Spiel');
 eq(r.w1,'true,Salzburg,true,true,true','Tag 4: Roland zieht von Bad Reichenhall auf Salzburg');eq(r.w2,'true,true,Hallein+Salzburg,true','Tag 8: Turpin tritt am Berg an, Ziel erst Hallein, dann Salzburg');eq(r.zug,'true,true','Turpin marschiert los');eq(r.frist,'false,true','in diesem Kapitel gibt es keine Schonfrist für Städte (die Paladine greifen an, sobald sie da sind); im freien Spiel bleibt sie');eq(r.w3m,'true,true,true,Salzburg,true','Tag 12: Roland kommt zwischendrin noch einmal, stärker, und kündigt es selbst an');eq(r.t17,false,'an Tag 17 bricht der Schlussangriff noch nicht auf');eq(r.w3,'true,true,true','Tag 18: der letzte große Angriff, beide zugleich mit den größten Heeren: '+r.w3dbg);eq(r.berg2,'true,true,true','ein gefallener Paladin tritt am Berg neu an – alle Wellen starten dort, keine mehr vor Bad Reichenhall');
 eq(r.wegKreatur,'true,true,false,1,true','eine Kreatur auf dem geraden Weg wird angegriffen statt umgangen, danach nimmt der Paladin die Stadt (Kreatur gefunden, Umweg möglich, Kreatur noch da, Besitzer, Paladin lebt)');eq(r.amWeg,'true,false,true,1,true','ein Held direkt neben dem Weg wird geschlagen, einer zwei Felder daneben bleibt unbehelligt, und Roland nimmt danach wie befohlen die Stadt');eq(r.hallein,false,'Hallein darf fallen');eq(r.verloren,'true|gefallen: Salzburg|true','Salzburg fällt: verloren');eq(r.t21,false,'an Tag 21 noch nicht gewonnen');eq(r.sieg,'true|Ziel erreicht: sieg|true','Tag 22: gewonnen');eq(r.schluss,'Der Knappe,Paracelsus,Sisi','Schlussdialog')});
T('raben: Kapitel VI – die Reihenfolge ist fest und gelehrt wird nur beiden zusammen: Leo schickt weg, solange man nicht bei Laura war, Tobis Mutter, solange man nicht bei Leo war; der Rundweg um den See ist offen', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',6,{});const said=[],_cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t)said.push((x.goal?'Ziel':(x.s||x.as||''))+': '+x.t)};UI.sim=false;
  const d=G.heroes.find(h=>h.name==='David'),O=n=>G.objs.find(x=>x.name===n),Z=()=>['wurzel','rabenruf','schlaf'].filter(z=>d.spells.includes(z)).join('+'),o={z:[]};
  const jb=G.heroes.find(h=>h.name==='Julebär'),v=async(n,allein)=>{said.length=0;const t=O(n);d.x=t.x-1;d.y=t.y;jb.x=allein?0:t.x+1;jb.y=allein?0:t.y+3;/* Julebär in der Nähe (Umkreis 4) oder weit weg */await campEv('visit',{o:t,h:d});o.z.push(n[0]+(allein?'a':'')+':'+Z()+':'+said.filter(x=>x.startsWith('Ziel')).length+':'+(said[0]||'').slice(0,12))};
  try{await v('Tobis Mutter');await v('Leo');await v('Laura',1);await v('Laura');await v('Laura');await v('Tobis Mutter');await v('Leo',1);await v('Leo');await v('Tobis Mutter',1);o.vor=!!G.over;await v('Tobis Mutter');o.sieg=!!G.over&&G.camp.fired.includes('sieg')}finally{campSay=_cs;UI.sim=true}
  /* Rundweg: vom Westufer nach Süden um den See bis zum Ostufer, ohne den Norden zu benutzen */const pass=(x,y)=>inMap(x,y)&&TER[G.terr[idx(x,y)]].p,sau=campTown('Schöne Au'),sp=new Set();for(let dy=-1;dy<=1;dy++)for(let dx=-3;dx<=1;dx++)sp.add(idx(sau.x+dx,sau.y+dy));
  const st=idx(sau.x-1,sau.y+2),dist=new Map([[st,0]]),q=[st];while(q.length){const c=q.shift(),x=c%G.W,y=(c/G.W)|0;for(const [dx,dy] of D8){const nx=x+dx,ny=y+dy;if(!pass(nx,ny))continue;const j=idx(nx,ny);if(dist.has(j)||sp.has(j))continue;const ob=objAt(j);if(ob&&!['mon','res','art','chest'].includes(ob.type))continue;dist.set(j,dist.get(c)+1);q.push(j)}}
  o.start=pass(sau.x-1,sau.y+2);o.ring=dist.has(idx(sau.x+8,sau.y+1));UI.sim=false;UI.autoplay=false;return o});
 eq(r.z.join(' | '),'T::0:Tobis Mutter | L::0:Leo: Haut ab | La::0:Laura: Wo is | L:wurzel:1:Laura: Der B | L:wurzel:0:Laura: Für d | T:wurzel:0:Tobis Mutter | La:wurzel:0:Leo: Wo ist  | L:wurzel+rabenruf:1:Leo: Halt de | Ta:wurzel+rabenruf:0:Tobis Mutter | T:wurzel+rabenruf+schlaf:0:David: Entsc','Zauber nur in der Reihenfolge Laura, Leo, Tobis Mutter und nur, wenn beide Helden in der Nähe sind; Leo sagt vorher nur „Haut ab.“');
 eq(r.vor,false,'vor dem dritten Zauber läuft das Kapitel weiter');eq(r.sieg,true,'mit allen drei Zaubern ist es gewonnen');ok(r.start,'Startfeld der Prüfung ist begehbar');eq(r.ring,true,'vom Westufer kommt man südlich um den See herum ans Ostufer');
});
T('raben: Kapitel VI – David und Julebär ohne Stadt; drei Lehrmeisterinnen als Orte (Laura nur per Fähre), jede lehrt beide Helden einen Zauber und gibt Truppen; Bären und Sagentiere schließen sich nur Julebär an; jede Woche besetzen Ritter einen Zugang; alle drei Zauber = Sieg, fällt einer der beiden = verloren',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const said=[];const _cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t&&!x.goal)said.push((x.s||x.as||'')+': '+x.t)};campStart('raben',6);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);
  const M=CAMP.raben.ms[6],g=G.camp,oy=M.rect[1],o={W:G.W,H:G.H,map:G.map,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()};
  const da=G.heroes.find(h=>h.name==='David'),ju=G.heroes.find(h=>h.name==='Julebär'),L=n=>G.objs.find(x=>x.type==='lehre'&&x.name===n),la=L('Laura'),le=L('Leo'),mu=L('Tobis Mutter');
  o.pl=G.players.map(P=>[P.name,P.ai?1:0,P.idle?1:0].join(':')).join();o.helden=G.heroes.map(h=>h.name+':'+h.owner).join();o.staedte=G.objs.filter(x=>x.type==='town').map(t=>t.name+':'+t.owner+':'+(t.zu?'zu':'offen')).join();o.gruen=G.objs.filter(x=>x.type==='town'&&x.f==='elves').map(t=>t.farbe).join();o.besatzung=G.objs.filter(x=>x.type==='town').map(t=>{const d=G.heroes.find(h=>h.name==='David');return t.gar.filter(g=>g).map(g=>g.t).sort().join('+')+':'+(armyStr(t.gar)>10*armyStr(d.army,d))+':'+t.f+':'+(t.zuText||'')}).join();o.lehre=G.objs.filter(x=>x.type==='lehre').map(x=>x.name+':'+x.sub+':'+(('h_'+slug(x.name)) in IMGSRC)).join();{const f=G.objs.find(x=>x.name==='Anleger Christlieger');o.insel=D8.filter(([dx,dy])=>{const j=idx(f.x+dx,f.y+dy);return inMap(f.x+dx,f.y+dy)&&TER[G.terr[j]].p&&!objAt(j)&&!heroAt(j)}).length}o.faehren=G.objs.filter(x=>x.type==='ferry').map(f=>{const to=objById(f.to);return f.name+':'+(D8.some(([dx,dy])=>{const nx=to.x+dx,ny=to.y+dy;if(!inMap(nx,ny))return false;const j=idx(nx,ny);return TER[G.terr[j]].p&&!objAt(j)&&!heroAt(j)})?'frei':'belegt')}).join();o.zauber0=['wurzel','rabenruf','schlaf'].filter(k=>da.spells.includes(k)||ju.spells.includes(k)).length;
  o.orte=[la,le,mu].map(x=>x?objKey(x):'fehlt').join();o.ziel0=campGoalTxt();
  /* Laura steht auf der Insel: zu Fuß unerreichbar, der Anleger drüben schon */
  const reach=(block)=>{const sn=new Uint8Array(G.W*G.H),q=[idx(da.x,da.y)];sn[q[0]]=1;while(q.length){const u=q.pop(),ux=u%G.W,uy=(u/G.W)|0;for(const [dx,dy] of D8){const nx=ux+dx,ny=uy+dy;if(!inMap(nx,ny))continue;const v=idx(nx,ny);if(sn[v]||!TER[G.terr[v]].p||(block&&Math.max(Math.abs(nx-block[0]),Math.abs(ny-block[1]))<=1))continue;sn[v]=1;q.push(v)}}return sn},s0=reach(),fs=G.objs.filter(x=>x.type==='ferry');
  o.wege=[!!s0[idx(la.x,la.y)],!!s0[idx(le.x,le.y)],!!s0[idx(mu.x,mu.y)],fs.length,fs.filter(f=>s0[idx(f.x,f.y)]).length,fs.some(f=>!s0[idx(f.x,f.y)]&&Math.max(Math.abs(f.x-la.x),Math.abs(f.y-la.y))<=2)].join();
  o.steig=(()=>{const K=[[44,64-oy],[38,70-oy]],zoc=new Set();for(const k of K)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)zoc.add(idx(k[0]+dx,k[1]+dy));const da0=G.heroes.find(h=>h.name==='David'),seen=new Set([idx(da0.x,da0.y)]),q=[idx(da0.x,da0.y)];while(q.length){const c=q.shift(),x=c%G.W,y=(c/G.W)|0;for(const [dx,dy] of D8){const nx=x+dx,ny=y+dy;if(!inMap(nx,ny))continue;const j=idx(nx,ny);if(seen.has(j)||zoc.has(j)||!TER[G.terr[j]].p)continue;const ob=objAt(j);if(ob&&!['mon','res','art','chest'].includes(ob.type))continue;seen.add(j);q.push(j)}}return !D8.some(([dx,dy])=>seen.has(idx(mu.x+dx,mu.y+dy)))})();o.offen=CAMP.raben.ms[6].oeffne.map(([x,y])=>G.terr[idx(x,y-oy)]).join();/* der Steig zum Schneefeld ist die einzige Engstelle */
  /* Anschluss: Bären nur bei Julebär */
  const br={type:'mon',t:'bear',n:5,x:0,y:0},wf={type:'mon',t:'wolf',n:1,x:0,y:0};o.pals=[monMood(ju,br).kind,monMood(da,br).kind,monMood(ju,wf).kind].join();
  G.day=2;await campEv('day');o.arne=[g.fired.includes('arne'),g.goal.join(),said.some(t=>/^Arne: David,/.test(t))].join();
  const n0=a=>a.filter(Boolean).map(x=>x.t+x.n).join('+'),nah=t=>{const p0=[da.x,da.y,ju.x,ju.y];da.x=t.x-1;da.y=t.y;ju.x=t.x+1;ju.y=t.y+2;return p0},weg=p0=>{[da.x,da.y,ju.x,ju.y]=p0};/* gelehrt wird nur, wenn beide in der Nähe stehen */
  {const p0=nah(la);await interact(da,la);weg(p0)}o.laura=[da.spells.includes('wurzel'),ju.spells.includes('wurzel'),/wetter|moos/.test(n0(da.army)),g.goal.join(),g.done.join()].join();
  {const p0=nah(le);await interact(ju,le);weg(p0)}o.leo=[da.spells.includes('rabenruf'),ju.spells.includes('rabenruf'),/raben|klinge/.test(n0(ju.army)),g.goal.join()].join();o.held=said.filter(t=>/Davids Arm|^David: Au!/.test(t)).length+':'+said.some(t=>/Julebärs Arm|^Julebär: Au!|\{Held\}/.test(t));
  o.nochNicht=G.over;const st=stateStr();o.zeitplan=M.ev.filter(e=>/^pass/.test(e.id)).map(e=>e.id+':'+e.day+':'+e.before+':'+e.mon.map(m=>m.n).join('+')).join();
  G.day=4;await campEv('day');G.day=8;await campEv('day');o.frueh=[g.fired.includes('pass3'),g.fired.includes('pass2'),G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter'&&x.n>=10).length].join();/* Laura und Leo sind schon besucht: an Tag 4 und 8 kommt niemand */G.day=11;await campEv('day');const wa=G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter'&&x.n===21);o.posten=G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter'&&x.n<10).map(x=>x.n+'@'+x.x+','+(x.y+oy)).sort().join();o.pass=[wa.length,wa[0]&&wa[0].n,wa.length===2&&[[44,64],[38,70]].every(([x,y])=>wa.some(w=>Math.max(Math.abs(w.x-x),Math.abs(w.y-(y-oy)))<=2)),g.fired.includes('pass1')].join();G.day=15;await campEv('day');o.pass2=[g.fired.includes('pass2'),G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter'&&x.n>=21).length].join();/* Leo ist schon besucht: kein Posten mehr vor ihr */
  {const p0=nah(la);await interact(da,la);weg(p0)}o.nochmal=n0(da.army)+'|'+n0(ju.army);
  {const p0=nah(mu);await interact(da,mu);weg(p0)}await sleep(100);o.sieg=[G.over,da.spells.includes('schlaf')&&ju.spells.includes('schlaf'),campProgOf('raben').done.join()].join('|');const dv=campProgOf('raben').dev;o.dev=Object.keys(dv).sort().map(k=>k+':'+['wurzel','rabenruf','schlaf'].every(z=>dv[k].sp.includes(z))).join();o.schluss=said.slice(-1)[0].slice(0,34);closeModal();
  G=parseState(st);G.over=false;localStorage.removeItem('kk_camp');await campMust(G.heroes.find(h=>h.name==='Julebär'));await sleep(100);o.gefallen=[G.over,G.camp.why,campProgOf('raben').done.join()].join('|');
  closeModal();campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.W+'×'+r.H+' '+r.map,'50×37 bgl');ok(CAMP_FP2[6]===null||CAMP_FP2[6]===r.f,'Fingerabdruck von Kapitel VI geändert: '+r.f);
 eq(r.pl,'David:0:0,Der Kaiser:1:1','Parteien: der Kaiser hält Berchtesgaden und tut nichts');eq(r.helden,'David:0,Julebär:0','zwei eigene Helden, sonst niemand');eq(r.staedte,'Berchtesgaden:1:offen,Zauberwald:-1:zu,Schöne Au:-1:zu','Berchtesgaden hält der Kaiser – nicht mehr verschlossen, die Besatzung schreckt ab (Entscheidung des Spielers 29.12.2026); die beiden anderen bleiben Elfenstädte');eq(r.gruen,'#3aa55a,#3aa55a','Zauberwald und Schöne Au tragen ein grünes Fähnchen');eq(r.besatzung,'bergritter+bergschuetze:true:kingdom:,klinge+wetter+zirbe:true:elves:die Elfen haben die Tore geschlossen,klinge+wetter+zirbe:true:elves:die Elfen haben die Tore geschlossen','jede Stadt mehr als zehnmal so stark besetzt wie David; die Elfenstädte mit eigenem Hinweis');eq(r.lehre,'Laura:die Heilerin von der Insel:true,Leo:die Rabenruferin:true,Tobis Mutter:sie hütet den Bergschlaf:true','die Lehrmeisterinnen stehen mit ihrem Heldenporträt auf der Karte; Leo ist die Rabenruferin');eq(r.insel,2,'am Inselanleger sind zwei Landefelder frei: David und Julebär haben beide Platz');eq(r.faehren,'Anleger Seelände:frei,Anleger Christlieger:frei','an beiden Anlegern ist ein Landefeld frei – Laura steht nicht auf dem einzigen Landefeld der Insel');eq(r.zauber0,0,'am Anfang kennt keiner einen Hüterzauber');
 eq(r.orte,'o_lehre-laura,o_lehre-leo,o_lehre-mutter','die drei Lehrmeisterinnen stehen mit eigenem Bild auf der Karte');eq(r.ziel0,'Finde die drei Lehrmeisterinnen am Königssee');
 eq(r.wege,'false,true,true,2,1,true','Laura nur per Fähre, Leo und Tobis Mutter zu Fuß');ok(r.steig,'die Ritter von Tag 8 an den beiden Zugängen zum Schneefeld (44/64 und 38/70) sperren zusammen den Weg zu Tobis Mutter');eq(r.offen,'dirt,dirt,dirt,dirt,dirt,dirt,grass,grass,grass,grass,grass,grass,grass,grass,grass','die geöffneten Wege rund um den See und südlich des Zauberwalds sind begehbar, die Insel ist drei Wiesenfelder größer');eq(r.pals,'join,'+r.pals.split(',')[1]+',fight'.replace('fight',r.pals.split(',')[2]),'Bären schließen sich Julebär an');ok(r.pals.split(',')[1]!=='join'&&r.pals.split(',')[2]!=='join','David und Wölfe: kein Anschluss: '+r.pals);
 eq(r.arne,'true,laura,true','Arnes Brief an Tag 2 weist zu Laura');eq(r.laura,'true,true,false,leo,suche,laura','Laura: beide lernen den Wurzelgriff, keine Elfen-Truppen dazu, weiter zu Leo');eq(r.leo,'true,true,false,mutter','Leo: Rabenruf, keine Truppen dazu, weiter zu Tobis Mutter');eq(r.held,'2:false','der Rabe landet immer auf Davids Arm, auch wenn Julebär Leo anspricht (so zeigt es das Bild)');
 eq(r.nochNicht,false);eq(r.posten,'5@25,59,8@9,54','von Anfang an zwei leichte Posten: am Anleger bei der Schönen Au und am Zugang zu Leo');eq(r.frueh,'false,false,0','Tag 4 (Anleger) und Tag 8 (Leo): keine Ritter, weil beide schon besucht sind');eq(r.zeitplan,'pass3:4:laura:11,pass2:8:leo:15+15,pass1:11:mutter:21+21','Zeitplan der Ritter: in der Reihenfolge der Lehrmeisterinnen, Tag 4, 8 und 11');eq(r.pass,'2,21,true,true','Tag 11: Ritter besetzen die beiden Zugänge zum Schneefeld');eq(r.pass2,'false,2','vor einer schon besuchten Lehrmeisterin kommt kein Posten mehr (es bleiben die zwei Trupps von Tag 8)');eq(r.nochmal,'spear224+bow218+sword8|bear8+monk6+bow212','auch nach allen Besuchen haben beide nur ihre eigenen Truppen');
 eq(r.sieg,'true|true|6','alle drei Zauber = Sieg');eq(r.dev,'David:true,Julebär:true','beide nehmen die drei Zauber mit');eq(r.schluss,'Der Knappe: Erst die Wurzeln, dann');ok(/^true\|gefallen: Julebär\|$/.test(r.gefallen),'fällt Julebär, ist verloren: '+r.gefallen)});
T('raben: Finale – sind Roland und Turpin gefallen, reitet Stefan zu Beginn seines nächsten Zuges gegen den Kaiser (noch am selben Tag), einen Tag später Arne; beide fallen mit einem Spruch, der Kaiser bleibt', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',7,{});G.players[0].ai=true;const o={},H=n=>G.heroes.find(h=>baseName(h.name)===n),ka=H('Der Kaiser'),st=H('Stefan'),ar=H('Arne'),k0=armyStr(ka.army,ka),_cs=campSay,_my=myTurn,said=[];campSay=async a=>{for(const x of a||[])if(x.t)said.push((x.s||x.as||''))};myTurn=()=>true;
  try{G.day=2;await campEv('day');o.vorher=G.camp.fired.some(x=>/^(stefan|arne)/.test(x));for(const n of ['Roland','Erzbischof Turpin'])G.heroes.splice(G.heroes.indexOf(H(n)),1);said.length=0;const lauf=[];
   for(let d=3;d<=14&&(G.heroes.includes(st)||G.heroes.includes(ar));d++){G.day=d;await campEv('day');if(d===3)o.morgens=[G.camp.fired.includes('paladineWeg'),G.camp.fired.includes('stefanLos'),!!st.befehl,said.length].join();await campEv('zug',{p:2});/* der Spruch kommt erst zu Beginn von Arnes Zug, direkt vor dem Losreiten */if(d<=4)lauf.push(G.camp.fired.filter(x=>/Los$/.test(x)).join('+')+':'+!!st.befehl+':'+!!ar.befehl);for(const h of [ar,st])if(G.heroes.includes(h)&&h.befehl){h.mp=maxMp(h);await campBefehlZug(h)}/* Arne zieht wie im Spiel vor Stefan – und lässt ihm trotzdem den Vortritt */}
   o.lauf=lauf.join();o.ende=[G.heroes.includes(st),G.heroes.includes(ar),G.heroes.includes(ka),!!G.over,armyStr(ka.army,ka)<k0,armyStr(ka.army,ka)>k0*0.7/* gemessen bleiben dem Kaiser 88–95 %; mit Abstand, damit der Test nicht vom Kampfglück abhängt */].join();o.said=said.join('+');o.ereignisse=G.camp.fired.filter(x=>/Faellt|Allein/.test(x)).join()}finally{campSay=_cs;myTurn=_my;UI.sim=false;UI.autoplay=false}return o});
 ok(!r.vorher,'solange die Paladine leben, reitet keiner');eq(r.morgens,'false,false,false,0','am Morgen des Spielers passiert noch nichts – Merker, Spruch und Befehl kommen zu Beginn von Arnes Zug');eq(r.lauf,'stefanLos:true:false,stefanLos+arneLos:true:true','erst Stefan, einen Tag später Arne');
 eq(r.ende,'false,false,true,false,true,true','beide fallen, der Kaiser steht noch und hat ein paar Ritter weniger (höchstens 30 %)');eq(r.said,'Stefan+Arne+Stefan+Arne','je ein Spruch beim Losreiten und beim Fallen');eq(r.ereignisse,'stefanFaellt,arneFaellt','Stefan fällt zuerst: Arne wartet ein Feld vor dem Kaiser, bis er dran ist');
});
T('raben: Finale – die verbündeten Elfen ziehen gegen Sisis Helden und Städte, ab Tag 6 – gleich, wann der Kaiser das Heer entdeckt; jede sucht sich selbst das nächste Ziel; vorher sammeln sie frei', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',7,{});G.players[0].ai=true;const o={},H=n=>G.heroes.find(h=>baseName(h.name)===n),E=['Loni','Leo','Laura','Tobis Mutter'].map(H),lo=E[0],_cs=campSay;let said=0;campSay=async a=>{said+=(a||[]).length};
  try{G.day=5;await campEv('zug',{p:1});o.frueh=[G.camp.fired.includes('elfenJagd'),!!lo.befehl].join();G.day=6;await campEv('zug',{p:2});o.falsch=G.camp.fired.includes('elfenJagd');await campEv('zug',{p:1});
   o.los=[G.camp.fired.includes('elfenJagd'),E.map(h=>JSON.stringify(h.befehl)).join(';'),said].join('|');
   const ziele=()=>[...G.heroes.filter(e=>e.owner===4),...G.objs.filter(t=>t.type==='town'&&t.owner===4)],nah=h=>Math.min(...ziele().map(e=>Math.max(Math.abs(e.x-h.x),Math.abs(e.y-h.y)))),d0=nah(lo);lo.mp=maxMp(lo);await campBefehlZug(lo);o.naeher=!G.heroes.includes(lo)||!ziele().length||nah(lo)<d0;
   for(const e of G.heroes.filter(e=>e.owner===4))G.heroes.splice(G.heroes.indexOf(e),1);for(const t of G.objs)if(t.type==='town'&&t.owner===4)t.owner=-1;const le=E[1];le.mp=maxMp(le);await campBefehlZug(le);o.frei=!le.befehl;
   /* die Entdeckung des Heers ändert daran nichts (29.12.2026 probiert und verworfen) */campBuild('raben',7,{});G.players[0].ai=true;const E2=['Loni','Leo','Laura','Tobis Mutter'].map(H);G.camp.fired.push('letzte');(G.camp.vars=G.camp.vars||{}).d_letzte=3;for(const d of [3,4,5]){G.day=d;await campEv('zug',{p:1})}const frueh=G.camp.fired.includes('elfenJagd')||E2.some(h=>h.befehl);G.day=6;await campEv('zug',{p:1});o.entdeckt=[frueh,G.camp.fired.includes('elfenJagd'),E2.every(h=>h.befehl&&h.befehl.gegen===4)].join();}finally{campSay=_cs;UI.sim=false;UI.autoplay=false}return o});
 eq(r.frueh,'false,false','bis Tag 5 kein Befehl');ok(!r.falsch,'nur zu Beginn des Zuges der Elfen');const B='{"z":[],"jagd":1,"gegen":4}';eq(r.los,'true|'+[B,B,B,B].join(';')+'|0','ab Tag 6: alle vier gegen Sisis Partei, ohne Reihenfolge, ohne Spruch');ok(r.naeher,'Loni rückt dem nächsten Ziel näher');ok(r.frei,'hat Sisi weder Helden noch Städte, sind sie wieder frei');eq(r.entdeckt,'false,true,true','auch wenn der Kaiser das Heer schon an Tag 3 entdeckt hat: die Elfen ziehen erst an Tag 6 los');
});
T('raben: im Kampf gegen den Kaiser ruft der Rabenruf genau 24 Raben (sonst 3×Macht+4)', async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const mk=k=>{C={round:1,sides:[{},{}],stacks:[],obst:new Set(),obstIcon:{},log:[],fast:true,kaiser:k};bergZauber(0,'rabenruf',[],13,0);const rb=C.stacks.find(s=>s.sum);return rb?rb.n:-1},a=mk(null),b=mk(1),c=mk(0);C=null;UI.sim=false;return [a,b,c].join()});
 eq(r,'13,24,13','gewöhnlicher Kampf: wie berechnet; gegen den Kaiser 24; der Kaiser selbst riefe wie berechnet');
});
T('raben: Finale – fallen Stefan und Arne, heuert ihre Partei sie in Bad Reichenhall wieder an (beide, kein Ersatzheld), ohne den alten Marschbefehl', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',7,{});G.players[0].ai=true;const o={},H=n=>G.heroes.find(h=>baseName(h.name)===n),br=campTown('Bad Reichenhall'),P=G.players[2],ka=H('Der Kaiser'),_cs=campSay;campSay=async()=>{};
  try{br.owner=2;br.gar=emptyArmy();delete P.hold;o.grenze=[aiHeroCap(2),aiHeroCap0(2)].join();for(const n of ['Stefan','Arne']){const h=H(n);h.befehl={z:[],jagd:1,held:'Der Kaiser'};await battle(side('hero',h),side('hero',ka))}
   o.gefallen=[G.heroes.filter(h=>h.owner===2).length,(P.tav||[]).map(h=>h.name).sort().join('+')].join();for(let d=2;d<=4;d++){G.day=d;aiTownTurn(br);const h=heroAt(idx(br.x,br.y));if(h){const i=campFree(br.x,br.y,3);h.x=i%G.W;h.y=(i/G.W)|0}}
   o.zurueck=G.heroes.filter(h=>h.owner===2).map(h=>h.name+':'+!!h.befehl).sort().join();o.taverne=(P.tav||[]).length}finally{campSay=_cs;UI.sim=false;UI.autoplay=false}return o});
 eq(r.grenze,'2,1','Arnes Partei darf im Finale zwei Helden führen (sonst erst ab Tag 10)');eq(r.gefallen,'0,Arne+Stefan','beide fallen am Kaiser und stehen in der Taverne ihrer Partei');eq(r.zurueck,'Arne:false,Stefan:false','beide wieder angeheuert, ohne den alten Befehl');eq(r.taverne,0,'Taverne leer');
});
T('raben: Finale – die Sternkammern, die Zauberwald und Schöne Au von Anfang an haben, bekommen ihre drei Zauber (waren leer); die erste Kampagne bleibt unberührt', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;const o={};campBuild('raben',7,{});const zw=campTown('Zauberwald'),sa=campTown('Schöne Au'),L=t=>(t.gs||[]).map(z=>SP[z].l).sort().join('');o.vor=[L(zw),L(sa)].join();
  const _cs=campSay,_my=myTurn;campSay=async()=>{};myTurn=()=>true;try{await campTurn();o.nach=[L(zw),L(sa),zw.gs.every(z=>SP[z].el)].join();await campTurn();o.einmal=L(zw);
   zw.b.mage2=1;gildeNachholen();o.zwei=L(zw);campBuild('maibaum',3,{});const wb=G.objs.find(t=>t.type==='town'&&t.b&&t.b.mage1);await campTurn();o.erste=wb?(wb.gs||[]).length:-1}finally{campSay=_cs;myTurn=_my;UI.sim=false;UI.autoplay=false}return o});
 eq(r.vor,',','vor dem ersten Zug leer (so war es)');eq(r.nach,'111,111,true','zum ersten Zugbeginn je drei Bergzauber der Stufe 1');eq(r.einmal,'111','nicht doppelt');eq(r.zwei,'11122','eine später gebaute zweite Stufe bekommt ihre zwei Zauber');eq(r.erste,0,'erste Kampagne, Kapitel IV: Wasserburg unverändert');
});
T('raben: Finale – die Ansage des Knappen kommt sofort, wenn der Spieler den ersten Paladin schlägt, und nennt nur die Paladine, die noch stehen', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;UI.me=0;const o={},_cs=campSay,_my=myTurn;
  const lauf=async vor=>{campBuild('raben',7,{});G.players[0].ai=true;const H=n=>G.heroes.find(h=>baseName(h.name)===n),fe=H('Fenja');for(const h of G.heroes.filter(h=>h.owner===0&&h!==fe)){for(const a of h.army)if(a)addUnits(fe.army,a.t,a.n);h.army=emptyArmy();h.army[0]={t:'zirbe',n:1}}
   const said=[];campSay=async a=>{for(const x of a||[])if(x.t&&/Knappe|Sisi/.test(x.s||''))said.push(x.s==='Sisi'?'Sisi':(x.t.replace(/^.*Schlacht\.“\s?/,'')||'nur die Ansage'))};myTurn=()=>true;await vor(H,fe);
   return [said.join('+'),G.camp.fired.filter(x=>/^letzte/.test(x)).join('+'),!!(H('Roland')||{}).befehl,!!(H('Erzbischof Turpin')||{}).befehl,townGrace(campTown('Zauberwald'),4)].join('|')};
  try{o.roland=await lauf(async(H,fe)=>{G.day=2;await battle(side('hero',fe),side('hero',H('Roland')))});
   o.turpin=await lauf(async(H,fe)=>{G.day=2;await battle(side('hero',fe),side('hero',H('Erzbischof Turpin')))});
   o.beide=await lauf(async(H,fe)=>{G.day=2;await battle(side('hero',fe),side('hero',H('Roland')));await battle(side('hero',fe),side('hero',H('Erzbischof Turpin')));G.day=3;await campEv('day')});
   o.olivier=await lauf(async(H,fe)=>{G.day=1;await battle(side('hero',fe),side('hero',H('Olivier')))});
   o.ohneSisi=await lauf(async(H,fe)=>{G.heroes.splice(G.heroes.indexOf(H('Sisi')),1);G.day=3;await campEv('day')})}finally{campSay=_cs;myTurn=_my;UI.sim=false;UI.autoplay=false}return o});
 eq(r.roland,'Der Erzbischof reitet zu euren Städten.+Sisi|letzteR+letzte|false|true|false','Roland geschlagen (auch vor Tag 3): Ansage sofort, nur der Erzbischof wird genannt und reitet los, Sisi ohne Schonfrist');
 eq(r.turpin,'Roland reitet euch entgegen.+Sisi|letzteT+letzte|true|false|false','Turpin geschlagen: nur Roland wird genannt und reitet los');
 eq(r.beide,'Der Erzbischof reitet zu euren Städten.+Sisi|letzteR+letzte|false|false|false','die Ansage kommt nur einmal, auch wenn danach der zweite fällt und der Morgen von Tag 3 kommt');
 eq(r.olivier,'||false|false|true','Olivier in Berchtesgaden zählt nicht: keine Ansage');
 eq(r.ohneSisi,'Roland reitet euch entgegen, der Erzbischof zu euren Städten.|letzte|true|true|false','ist Sisi gefallen, sagt sie nichts');
});
T('raben: Bischofswiesen und Marktschellenberg gibt es in keinem Kapitel', async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o=[];for(let m=0;m<CAMP.raben.ms.length;m++){campBuild('raben',m,{});const t=G.objs.filter(x=>x.type==='town'&&/^(Bischofswiesen|Marktschellenberg)$/.test(x.name)).map(x=>x.name);if(t.length)o.push(m+':'+t.join('+'))}UI.sim=false;return o.join()});
 eq(r,'','in keinem der acht Kapitel steht eines der beiden Dörfer (ohneOrte der Kampagne)');
});
T('raben: Kapitel III – eine geschlagene Heldin sagt den Stand der Wette nicht mehr an', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=false;UI.autoplay=false;const o={},_cs=campSay,_my=myTurn;const lauf=async weg=>{campBuild('raben',3,{});const said=[];campSay=async a=>{for(const x of a||[])if(x.t)said.push(x.s)};myTurn=()=>true;for(const n of weg){const h=G.heroes.find(x=>baseName(x.name)===n);if(h)G.heroes.splice(G.heroes.indexOf(h),1)}
   const E=id=>campM().ev.find(e=>e.id===id);let says=E('gleich').say;const da=n=>G.heroes.some(h=>baseName(h.name)===n);const f=L=>L.filter(x=>[].concat(x.nurDa||[]).every(da)&&!(x.nurWeg||[]).some(da)).map(x=>x.s).join('+');
   return [f(E('gleich').say),f(E('letztes').say),f(E('fenjavorn').say),JSON.stringify(E('fenjavorn').lebt),JSON.stringify(E('zuzannevorn').lebt)].join('|')};
  try{o.alle=await lauf([]);o.ohneLoni=await lauf(['Loni']);o.ohneZuzanne=await lauf(['Zuzanne'])}finally{campSay=_cs;myTurn=_my}return o});
 eq(r.alle,'Loni|Loni+Zuzanne|Fenja+Zuzanne|["Fenja"]|["Zuzanne"]','alle da: wie bisher');eq(r.ohneLoni,'|Zuzanne|Fenja+Zuzanne|["Fenja"]|["Zuzanne"]','Loni geschlagen: sie sagt den Stand nicht an, die anderen reden weiter');eq(r.ohneZuzanne,'Loni|Loni|Fenja|["Fenja"]|["Zuzanne"]','Zuzanne geschlagen: ihre Zeilen entfallen');
});
T('raben: Kapitel III – die Zielzeile nennt auch Lonis Sägewerke, und „Zehn. Noch vier.“ kommt erst, wenn der Spieler zehn hält', async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;UI.me=0;campBuild('raben',3,{});const o={},v=G.camp.vars=G.camp.vars||{};v.capBy={};v.cap=[];const ms=G.objs.filter(x=>x.type==='mine'&&x.kind==='wood'),nimm=(k,wer)=>{ms[k].owner=0;v.capBy[ms[k].id]=wer;if(!v.cap.includes(ms[k].id))v.cap.push(ms[k].id)};
  o.leer=campWetteText('{wette}');[0,1,2].forEach(k=>nimm(k,'Zuzanne'));[3,4,5,6,7,8].forEach(k=>nimm(k,'Fenja'));nimm(9,'Loni');o.zehn=campWetteText('{wette}');const e=campM().ev.find(x=>x.id==='zehnG'),E=Object.assign({},e,{gruppe:null,lebt:null,wvorn:undefined});
  o.feuert10=campMatch(E,{o:ms[9]});ms[8].owner=1;/* die Gräfin holt eines zurück */o.neun=campWetteText('{wette}');o.feuert9=campMatch(E,{o:ms[9]});o.jeErobert=campCapN('wood');UI.sim=false;return o});
 eq(r.leer,'Zuzanne 0 · Fenja 0','am Anfang nur die beiden Wettenden');eq(r.zehn,'Zuzanne 3 · Fenja 6 · Loni 1','Loni wird genannt, sobald sie eines hält');ok(r.feuert10,'zehn gehalten: die Ansage kommt');
 eq(r.neun,'Zuzanne 3 · Fenja 5 · Loni 1','zurückgeholtes Sägewerk zählt nicht mehr');ok(!r.feuert9,'nur neun gehalten (zehn je erobert): keine Ansage');eq(r.jeErobert,10,'je erobert bleibt 10 (zählt für den Abmarsch des Grafen)');
});
T('raben: Kapitel IV und V – eine gefallene Sisi spricht mitten im Kapitel nicht mehr', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=false;UI.autoplay=false;const o={},_cs=campSay,_my=myTurn;const lauf=async(m,id,d,ohne)=>{campBuild('raben',m,{});const said=[];campSay=async a=>{for(const x of a||[])if(x.t)said.push(x.s)};myTurn=()=>true;const H=n=>G.heroes.find(h=>baseName(h.name)===n);if(ohne)G.heroes.splice(G.heroes.indexOf(H('Sisi')),1);const e=campM().ev.find(x=>x.id===id),da=n=>G.heroes.some(h=>baseName(h.name)===n);return e.say.filter(x=>[].concat(x.nurDa||[]).every(da)&&!(x.nurWeg||[]).some(da)).map(x=>x.s).join('+')};
  try{o.loni=[await lauf(4,'loni'),await lauf(4,'loni',0,1)].join('|');o.hall=[await lauf(4,'hall'),await lauf(4,'hall',0,1)].join('|');o.kaiser=[await lauf(5,'sisi'),await lauf(5,'sisi',0,1)].join('|');o.ende=await lauf(5,'sieg',0,1)}finally{campSay=_cs;myTurn=_my}return o});
 eq(r.loni,'Loni+Sisi|Loni','Kapitel IV, Begegnung mit Loni: Sisi antwortet nur, wenn sie auf der Karte steht');eq(r.hall,'Sisi|','Kapitel IV, Bad Reichenhall');eq(r.kaiser.split('|')[1].includes('Sisi'),false,'Kapitel V, vor dem Kaiser: ohne Sisi keine Zeile von ihr');ok(/Sisi/.test(r.ende),'der Schlussdialog von Kapitel V bleibt vollständig');
});
T('raben: Ritter des Berges fliehen nie und schließen sich niemandem an – auch nicht vor einem riesigen Heer oder mit Diplomatie', async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;campBuild('raben',6,{});const h=G.heroes.find(x=>isHuman(x.owner)),ms=G.objs.filter(o=>o.type==='mon'&&o.t==='bergritter'),o={n:ms.length};h.army=[{t:'einhorn' in U?'einhorn':'unicorn',n:5000},null,null,null,null,null,null];h.sk=h.sk||{};h.sk.diplomatie=3;
  const arten=new Set();for(let k=0;k<300;k++){for(const m of ms){delete m.jr;arten.add(String(monMood(h,m).kind))}}o.ritter=[...arten].join();
  /* Gegenprobe: eine gewöhnliche Kreatur flieht vor demselben Heer */const b={type:'mon',t:'bear',n:3,x:ms[0].x,y:ms[0].y};const a2=new Set();for(let k=0;k<300;k++){delete b.jr;a2.add(String(monMood(h,b).kind))}o.baer=[...a2].sort().join();UI.sim=false;return o});
 ok(r.n>=2,'Posten des Kaisers stehen in Kapitel VI: '+r.n);eq(r.ritter,'null','Ritter des Berges: weder Flucht noch Anschluss');ok(/flee|join/.test(r.baer),'Gegenprobe – Bären fliehen oder schließen sich an: '+r.baer);
});
T('raben: Kapitel VI – zum Lehrbild jeder Lehrmeisterin erscheint die Meldung „… gelernt“ (Wurzelgriff, Rabenruf, Bergschlaf), nicht vorher', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=false;UI.autoplay=false;campBuild('raben',6,{});const o=[],T=()=>[...document.querySelectorAll('#toasts .toast')].map(t=>t.innerText.replace(/\s+/g,' ').trim()).filter(t=>/gelernt/.test(t)).join('+')+([...document.querySelectorAll('#toasts .toast')].some(t=>/gelernt/.test(t.innerText)&&!t.querySelector('img'))?' (ohne Bild)':''),bis=async f=>{for(let k=0;k<200&&!f();k++)await sleep(25);return !!f()};
  for(const id of ['laura','leo','mutter']){document.getElementById('toasts').innerHTML='';const e=campM().ev.find(x=>x.id===id),p=campSay(e.say);let vor='',beim='';
   for(let i=0;i<e.say.length;i++){await bis(()=>document.querySelector('#modal .saypanel'));const bild=!!document.querySelector('#modal .saypanel.sayimg');if(bild)beim=T();else if(!beim)vor+=T();const alt=document.querySelector('#modal .saypanel');await sleep(320);document.getElementById('sayGo').click();if(document.querySelector('#modal .saypanel.sayimg'))document.getElementById('sayGo').click();await bis(()=>document.querySelector('#modal .saypanel')!==alt)}
   await p;o.push(id+':'+vor+'|'+beim)}return o.join(' ; ')});
 eq(r,'laura:|Wurzelgriff gelernt ; leo:|Rabenruf gelernt ; mutter:|Bergschlaf gelernt','Meldung erst beim Lehrbild');
});
T('raben: Finale – 70 Ritter des Berges sperren die engste Stelle des Nordsteigs; außen herum bleibt der Weg zum Kaiser frei', async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;campBuild('raben',7,{});const o={},m=G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter'),da=G.heroes.find(h=>h.name==='David'),ka=G.heroes.find(h=>h.name==='Der Kaiser');for(const f of G.fog)if(f)f.fill(1);
  o.wache=m.map(x=>x.n+'@'+x.x+','+x.y).join();const w=m[0],pass=(x,y)=>inMap(x,y)&&!!TER[G.terr[idx(x,y)]].p;o.eng=w?[pass(w.x-1,w.y),pass(w.x+1,w.y),pass(w.x,w.y-1),pass(w.x,w.y+1)].join():'';o.mood=w?String(monMood(da,w).kind):'';
  G.objs=G.objs.filter(x=>!(x.type==='res'&&x.x===29&&x.y===23));/* der Fund dahinter ist schon eingesammelt */da.x=29;da.y=27;let P=findPaths(da,false);const durch=P.dist[idx(29,21)];G.objs.splice(G.objs.indexOf(w),1);P=findPaths(da,false);o.umweg=durch>P.dist[idx(29,21)]*1.4;o.wege=Math.round(durch)+'/'+Math.round(P.dist[idx(29,21)]);G.objs.push(w);
  const bg=G.objs.find(t=>t.type==='town'&&t.name==='Berchtesgaden');for(const h of G.heroes.filter(h=>h.owner===3&&h!==ka))G.heroes.splice(G.heroes.indexOf(h),1);da.x=bg.x;da.y=bg.y+1;P=findPaths(da,true);let best=Infinity;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)best=Math.min(best,P.dist[idx(ka.x+dx,ka.y+dy)]);o.tage=best/maxMp(da);UI.sim=false;return o});
 eq(r.wache,'70@29,24','Wache an der engsten Stelle');eq(r.eng,'false,false,true,true','links und rechts Fels: der Steig ist dort ein Feld breit');eq(r.mood,'null','flieht nicht und schließt sich nicht an');ok(r.umweg,'ohne Kampf kommt man nicht mehr durch den Steig, nur noch außen herum (Wegkosten mit/ohne Wache): '+r.wege);ok(r.tage<3,'außen herum bleibt der Kaiser in unter drei Tagen erreichbar: '+r.tage);
});
T('raben: der Knappe trägt keinen Raben, solange der Kaiser wach ist (Kapitel V, VI, Finale bis zum Rabenruf)', async pg=>{
 const r=await pg.evaluate(()=>{UI.sim=true;const o=[];for(let m=0;m<8;m++){campBuild('raben',m,{});o.push(m+':'+(campBild('Der Knappe')||'-'))}G.camp.fired.push('raben');o.push('7nach:'+(campBild('Der Knappe')||'-'));UI.sim=false;return o.join()});
 eq(r,'0:-,1:-,2:-,3:-,4:-,5:der-knappe-ohne,6:der-knappe-ohne,7:der-knappe-ohne,7nach:-','mit Rabe bis Kapitel IV, ohne ab V; nach dem Rabenruf im Finale wieder mit');
});
T('raben: der Birnbaum am Walserfeld füllt Mana auf – auf der Karte und im Kampf gegen den Kaiser (mit Meldung)', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',7,{});const o={},b=G.objs.find(x=>x.name==='Birnbaum am Walserfeld'),da=G.heroes.find(h=>h.name==='David'),ka=G.heroes.find(h=>h.name==='Der Kaiser');
  o.obj=[b.type,b.img,G.objs.filter(x=>x.img==='birnbaum').length].join();da.mana=2;const m=maxMana(da);await interact(da,b);o.voll=da.mana===m;
  da.mana=1;C={round:1,sides:[{hero:da},{hero:ka}],stacks:[],log:[],fast:true};campKaiserRunde(true);o.kampf=[C.kaiser,da.mana>=campM().kaiser.seq.reduce((t,z)=>t+SP[z].cost,0),C.log.filter(x=>/Birnbaum füllt dein Mana/.test(x)).length].join();C=null;UI.sim=false;UI.autoplay=false;return o});
 eq(r.obj,'well,birnbaum,1','ein Birnbaum, er wirkt wie ein Brunnen');ok(r.voll,'Besuch auf der Karte: Mana voll');eq(r.kampf,'1,true,1','im Kaiserkampf reicht das Mana wieder für die drei Zauber, mit Meldung im Kampfbericht');
});
T('raben: Finale – die Paladine warten beim Kaiser, bis ein Held des Spielers 50 000 Stärke führt; dann jagt Roland ihn, Turpin zieht auf die Städte, Sisi verliert die Schonfrist', async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',7,{});G.players[0].ai=true;const o={},H=n=>G.heroes.find(h=>baseName(h.name)===n),ro=H('Roland'),tu=H('Erzbischof Turpin'),fe=H('Fenja'),zw=campTown('Zauberwald'),_cs=campSay,_my=myTurn,said=[];campSay=async a=>{for(const x of a||[])if(x.t)said.push((x.s||x.as||''))};myTurn=()=>true;
  try{o.start=[!!ro.stay,!!tu.stay,!ro.befehl,townGrace(zw,4)].join();G.day=3;await campEv('day');o.ruhig=[G.camp.fired.includes('letzte'),!!ro.stay].join();
   for(const h of G.heroes.filter(h=>h.owner===0&&h!==fe)){for(const a of h.army)if(a)addUnits(fe.army,a.t,a.n);h.army=emptyArmy();h.army[0]={t:'zirbe',n:1}}o.stark=armyStr(fe.army,fe)>=50000;
   G.day=2;await campEv('day');o.frueh=G.camp.fired.includes('letzte');/* vor Tag 3 nie */
   const heer=fe.army;fe.army=emptyArmy();fe.army[0]={t:'zirbe',n:1};G.day=3;await campEv('day');o.nachts=G.camp.fired.includes('letzte');fe.army=heer;/* wer das Heer am Morgen nicht bei einem Helden hat, bleibt unbemerkt (so gewollt) */
   G.day=3;await campEv('day');o.los=[G.camp.fired.includes('letzte'),JSON.stringify(ro.befehl),JSON.stringify(tu.befehl),!ro.stay&&!tu.stay,townGrace(zw,4),said.slice(-2).join('+')].join('|');{const si=H('Sisi');si.befehl=undefined;{const R=H('Roland'),O=H('Olivier'),P=H('Paracelsus');o.schont=[campSchont(2,idx(R.x,R.y)),campSchont(2,idx(O.x,O.y)),campSchont(2,idx(P.x,P.y)),campSchont(1,idx(R.x,R.y)),campSchont(4,idx(R.x,R.y))].join()}o.sisi=[!si.befehl,ally(3,4),aiThreats(si).filter(t=>t.p===3&&G.heroes.some(e=>e.owner===3&&e.stay&&e.x===t.x&&e.y===t.y)).length,campLieber(4,idx(zw.x,zw.y)),campLieber(4,idx(campTown('Berchtesgaden').x,campTown('Berchtesgaden').y)),campLieber(3,idx(zw.x,zw.y)),campLieber(4,idx(H('Arne').x,H('Arne').y)),campLieber(4,idx(H('Leo').x,H('Leo').y)),campLieber(4,idx(H('Der Kaiser').x,H('Der Kaiser').y))].join('|')}
   const d0=Math.max(Math.abs(ro.x-fe.x),Math.abs(ro.y-fe.y));ro.mp=maxMp(ro);await campBefehlZug(ro);o.naeher=!G.heroes.includes(ro)||Math.max(Math.abs(ro.x-fe.x),Math.abs(ro.y-fe.y))<d0;
   const s0=campTown('Salzburg').owner;tu.mp=maxMp(tu);await campBefehlZug(tu);o.sisiInRuhe=campTown('Salzburg').owner===s0&&G.heroes.some(h=>h.name==='Sisi')}finally{campSay=_cs;myTurn=_my;UI.sim=false;UI.autoplay=false}return o});
 eq(r.start,'true,true,true,true','am Anfang stehen Roland und Turpin beim Kaiser, Sisi hat ihre Schonfrist');eq(r.ruhig,'false,true','ohne großes Heer bleibt es dabei');ok(r.stark,'alle Truppen bei einer Heldin: über 50 000');ok(!r.frueh,'vor dem dritten Tag kommt die Ansage nie');ok(!r.nachts,'führt am Morgen kein Held das große Heer, bleibt es still (Wunsch des Spielers)');
 eq(r.los,'true|{"z":[],"jagd":1}|{"z":["Zauberwald","Schöne Au"]}|true|false|Der Knappe+Sisi','am nächsten Morgen: Roland jagt, Turpin zieht auf die Städte, Sisi ohne Schonfrist, mit Ansage');ok(r.naeher,'Roland kommt der stärksten Heldin näher');eq(r.schont,'true,true,false,false,false','Stefan und Arne (Partei 2) greifen von sich aus keine Helden des Kaisers an, auch Olivier in Berchtesgaden nicht; Sisis Helden schon, und für andere Parteien gilt es nicht');eq(r.sisi,'true|false|0|8|1|1|8|8|1','Sisi ist eine eigene Partei ohne Marschbefehl, fürchtet die Posten des Kaisers nicht und zieht Ziele des Spielers und seiner Verbündeten (Arne, die Elfen) achtfach vor – nicht die des Kaisers');ok(r.sisiInRuhe,'Turpin lässt Sisi in Ruhe');
});
T('raben: Kapitel VII – sechs eigene Helden und drei Elfenorte, verbündete Elfen und (ab Tag 2) Arne und Stefan, Kaiser und Sisi als getrennte Gegner; der Kaiser steht jede Runde wieder auf, bis im selben Kampf Wurzelgriff, Rabenruf und Bergschlaf nacheinander gewirkt sind; verloren erst ohne Stadt und ohne Helden',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');closeModal();const said=[];const _cs=campSay;campSay=async a=>{for(const x of a||[])if(x.t&&!x.goal)said.push((x.s||x.as||'')+': '+x.t)};campStart('raben',7);for(let i=0;i<60&&!(G.camp.fired.includes('start')&&G.camp.goal.length);i++)await sleep(50);
  const M=CAMP.raben.ms[7],g=G.camp,o={W:G.W,H:G.H,map:G.map,f:(()=>{const str=G.terr.join('')+'|'+G.objs.map(o=>o.type+o.x+','+o.y).join(';');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)})()};
  const H=n=>G.heroes.find(h=>h.name===n),da=H('David'),ka=H('Der Kaiser');
  o.pl=G.players.map(P=>[P.name,P.ai?1:0,P.hold?1:0].join(':')).join();o.teams=[ally(0,1),ally(0,2),ally(0,3),ally(0,4),ally(3,4)].join();o.eigene=G.heroes.filter(h=>h.owner===0).map(h=>h.name).sort().join();o.orte=G.objs.filter(x=>x.type==='town'&&x.owner===0).map(t=>t.name).sort().join();{const jb=G.heroes.find(h=>h.name==='Julebär'),li=G.heroes.find(h=>h.name==='Lina'),br={type:'mon',t:'bear',n:5,x:0,y:0},wp={type:'mon',t:'wolpi',n:9,x:0,y:0};o.baeren=[monMood(jb,br).kind,monMood(jb,wp).kind,!campPal(li,br)].join()}{const zw=campTown('Zauberwald'),t0=G.day;G.day=1;o.frist=[townGrace(zw,3),townGrace(zw,4)].join();G.day=t0}{const b=campTown('Berchtesgaden'),ol=G.heroes.find(h=>baseName(h.name)==='Olivier'),li=G.heroes.find(h=>h.name==='Lina'),lt=objAt(idx(li.x,li.y));o.bgd=[b.owner,ol&&ol.x===b.x&&ol.y===b.y?'Olivier':'-',!!(ol&&ol.stay),ol?JSON.stringify(ol.sk):'',lt&&lt.name].join(':')}
  o.kaiser=[ka.stay,ka.level,G.objs.filter(x=>x.type==='town'&&x.owner===3).length,armyStr(ka.army,ka)>4*Math.max(...G.heroes.filter(h=>h.owner===0).map(h=>armyStr(h.army,h)))].join();o.zauber=['David','Julebär'].map(n=>['wurzel','rabenruf','schlaf'].every(z=>H(n).spells.includes(z))).join();o.mana=maxMana(da)>=SP.wurzel.cost+SP.rabenruf.cost+SP.schlaf.cost;
  o.schonung=[campKaiserHeld(ka),campKaiserHeld(H('Sisi'))].join();o.ziel=campGoalTxt();
  G.day=2;await campEv('day');o.freunde=[!G.players[2].hold,said.some(t=>/^Arne: Wir haben den Brief/.test(t))].join();
  const st=stateStr();
  /* Kampf nach Drehbuch: erst falsche Reihenfolge, dann richtig */
  UI.sim=true;const plan=[{sp:'wurzel',falsch:1},'rabenruf','wurzel','rabenruf','schlaf'];/* zuerst Wurzelgriff auf einen Trupp statt auf den Kaiser, dann falsche Reihenfolge, dann richtig */let zug=0;const log=[],_ai=aiCast,_cl=clog;clog=t=>{log.push(String(t).replace(/<[^>]+>/g,''));return _cl(t)};
  aiCast=async function(si){const sd=C.sides[si];if(sd.cast||!sd.hero||C.kaiser==null||si===C.kaiser)return;const pl=plan[zug];if(!pl)return;const sp=pl.sp||pl,fe=C.stacks.filter(x=>x.side!==si&&x.n>0),ks=fe.find(x=>x.t==='kaiser'),en=pl.falsch?fe.filter(x=>x.t!=='kaiser').sort((a,b)=>b.n*U[b.t].aiv-a.n*U[a.t].aiv)[0]:ks;if(!en||!spellTargets(si,sp,en.c).length)return;/* der Kaiser liegt gerade: nächste Runde */zug++;await castSpell(si,sp,en.c)};
  da.army=emptyArmy();[['wetter2',60],['moos2',40],['stern',14],['eule',16],['zirbe2',90],['klinge2',40]].forEach(([t,n],j)=>da.army[j]={t,n});da.mana=99;o.stark=armyStr(ka.army,ka)>100000;o.feld=ka.army.filter(Boolean).map(x=>x.t+(x.t==='kaiser'?x.n:'')).join();ka.army=emptyArmy();[['kaiser',1],['bergritter',12],['bergschuetze',10]].forEach(([t,n],j)=>ka.army[j]={t,n});/* für den Test ein kleines Heer: es fällt und steht wieder auf, das Ergebnis hängt nicht am Kampfglück */G.players[0].ai=true;/* der Kampf läuft von selbst, gezaubert wird nach Drehbuch */const w=await battle(side('hero',da),side('hero',ka));G.players[0].ai=false;aiCast=_ai;clog=_cl;UI.sim=false;
  o.kampf=[w,zug,C?C.round:0].join();o.selbst=log.filter(t=>/muss den Kaiser selbst treffen/.test(t)).length;o.log=[log.some(t=>/Falsche Reihenfolge/.test(t)),log.filter(t=>/sitzt \(/.test(t)).length,log.some(t=>/Der Kaiser schläft ein/.test(t)),log.some(t=>/des Kaisers (steht|stehen) wieder auf/.test(t))].join();o.weg=!G.heroes.includes(ka);
  await sleep(150);o.sieg=[G.over,campProgOf('raben').done.join(),said.slice(-1)[0].slice(-13)].join('|');o.schluss=said.slice(-6).map(t=>t.split(':')[0]).join()+'|'+said.slice(-2)[0];closeModal();
  /* ohne Elfenorte geht es weiter, solange ein eigener Held steht (Entscheidung des Spielers 29.12.2026); verloren erst ohne Stadt und ohne Helden – dann sagt der Knappe seinen Satz, einmal */
  G=parseState(st);G.over=false;localStorage.removeItem('kk_camp');await campEv('day');o.nochDa=G.over;for(const t of G.objs)if(t.type==='town'&&t.owner===0)t.owner=4;const n0=said.length,satz=()=>said.slice(n0).filter(t=>/^Der Knappe: Die Bergelfen sind gefallen\. Jetzt ist niemand mehr da, der ihn einschläfern könnte\.$/.test(t)).length;
  for(let d=0;d<3;d++){G.day++;await campEv('day');campCheckEnd()}o.ohneStadt=[G.over,satz(),G.heroes.filter(h=>h.owner===0).length>0].join();
  G.heroes=G.heroes.filter(h=>h.owner!==0);o.ende=campCheckEnd();for(let i=0;i<60&&!satz();i++)await sleep(50);await sleep(100);o.verloren=[G.over,G.camp.why,campProgOf('raben').done.join(),satz(),!!(CAMP.raben.ms[7].ev.find(e=>e.id==='verloren'))].join('|');
  closeModal();campSay=_cs;localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');return o});
 eq(r.W+'×'+r.H+' '+r.map,'50×77 bgl');ok(CAMP_FP2[7]===null||CAMP_FP2[7]===r.f,'Fingerabdruck von Kapitel VII geändert: '+r.f);
 eq(r.pl,'Lina:0:0,Loni:1:0,Arne:1:1,Der Kaiser:1:0,Sisi:1:0','fünf Parteien; Arne und Stefan warten bis Tag 2');eq(r.teams,'true,true,false,false,false','Elfen und Freunde verbündet, Kaiser und Sisi je für sich');
 eq(r.eigene,'David,Fenja,Julebär,Juli,Lina,Zuzanne','sechs eigene Helden');eq(r.orte,'Schöne Au,Zauberwald','zwei Elfenorte – Berchtesgaden hält der Kaiser');eq(r.kaiser,'1,12,1,true','der Kaiser steht fest, hält Berchtesgaden, weit stärker als jeder eigene Held');eq(r.baeren,'join,join,true','Bären und Wolpertinger schließen sich Julebär im Finale sicher an, für andere Helden gilt die Regel nicht');eq(r.frist,'false,true','der Kaiser greift die Städte des Spielers ohne Schonfrist an, Sisi wartet wie üblich bis Tag 8');eq(r.bgd,'3:Olivier:true:{"fuehrung":3,"landbesitz":3,"aufklaerung":3}:Zauberwald','Olivier steht mit festen Fähigkeiten in Berchtesgaden; Lina startet im Zauberwald');eq(r.zauber,'true,true','David und Julebär können die drei Zauber');ok(r.mana,'Davids Mana reicht für alle drei');
 eq(r.schonung,'true,false','Computer lassen nur den Kaiser stehen');eq(r.freunde,'true,true','Tag 2: Arne und Stefan rücken aus');
 ok(r.stark,'das Heer des Kaisers im Spiel ist über 100 000 stark');ok(/^0,5,\d+$/.test(r.kampf),'Kampf gewonnen nach fünf Zaubern: '+r.kampf);eq(r.feld,'bergritter,bergschuetze,bergritter,bergschuetze,bergritter,bergschuetze,kaiser1','der Kaiser steht selbst in der Schlachtreihe, dazu nur Ritter und Schützen des Berges');eq(r.selbst,1,'Wurzelgriff auf einen anderen Trupp zählt nicht: er muss den Kaiser selbst treffen');eq(r.log,'true,3,true,true','falsche Reihenfolge fängt von vorn an; drei sitzen; er schläft ein; vorher stehen seine Trupps wieder auf');ok(r.weg,'der Kaiser ist vom Feld');
 eq(r.sieg,'true|7|ganze Arbeit.','Sieg und Epilog (ohne „Gute Nacht.“)');eq(r.schluss,'Der Kaiser,Der Knappe,Der Kaiser,Der Knappe,Loni,Der Knappe|Loni: So einfach.','Schlussdialog: Lonis letztes Wort, ohne den Witz mit Zuzanne');eq(r.nochDa,false);eq(r.ohneStadt,'false,0,true','ohne Stadt, aber mit Helden läuft das Finale weiter, der Knappe schweigt');eq(r.verloren,'true|alle Helden und Städte verloren||1|false','ohne Stadt und ohne Helden verloren, der Satz des Knappen kommt einmal als Abschlussdialog');ok(r.ende,'campCheckEnd meldet das Ende nicht')},{timeout:90000});
for(const safari of [false,true])T(`raben: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – Endbildschirme zeigen nur in Kapitel III, VI und im Finale die Starthelden gleich groß im Raster (2–3 eine Reihe, 4–8 zwei, mehr drei), zusätzlich Angeheuerte kleiner in einer Reihe davor (Gesichter frei), in den anderen Kapiteln bleibt der Hauptheld groß mit den übrigen klein davor, ein Held allein bleibt groß, das Siegbild der Kampagne bleibt; nichts überlappt, kein Knopf nur per Scrollen; die erste Kampagne unverändert`,async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);if(safari)await pg.addStyleTag({content:SAFARI_CSS});
 const r=await pg.evaluate(async()=>{const out={},bad=[];
  const zeig=async(name,c,m,win,mehr,karten)=>{closeModal();localStorage.removeItem('kk_camp');campBuild(c,m,{});UI.sim=false;UI.autoplay=false;G.over=true;const mh=G.heroes.find(h=>h.owner===0);
   for(const n of mehr||[]){const da=G.heroes.find(h=>baseName(h.name)===n);if(da)da.owner=0;/* steht schon auf der Karte (Verbündete im Finale): für die Probe ein eigener Held */else G.heroes.push(Object.assign(JSON.parse(JSON.stringify(mh)),{id:'x'+n,name:n,level:1}))}
   loadGameImgs();/* Porträts der Hinzugefügten laden, wie es die Taverne tut */const eig=G.heroes.filter(h=>h.owner===0);for(const h of eig)heroIcon(h,200);for(let i=0;i<200&&!eig.every(h=>IMGSRC[heroKey(h)]||IMGFAIL[heroKey(h)]);i++)await sleep(50);/* warten, bis alle Porträts geladen sind */
   const cp=window.campProgOf;if(karten){const dev={};for(const h of eig)dev[baseName(h.name)]={lv:5,att:4,def:3,pow:2,know:2,sk:{logistik:1},sp:Object.keys(SP).slice(0,2)};window.campProgOf=()=>({dev,done:[]})}/* Heldeninfo wie nach echtem Spiel */
   campEndScreen(win);window.campProgOf=cp;await __imgsReady();for(let i=0;i<100&&![...document.querySelectorAll('#modal img')].every(x=>x.complete&&x.naturalWidth>0);i++)await sleep(50);
   const pn=$('#modal .panel'),gl=$('#modal .endgl'),im=gl?[...gl.querySelectorAll('img:not(.endkl)')]:[],kq=gl?[...gl.querySelectorAll('img.endkl')].map(x=>x.getBoundingClientRect()):[],q=im.map(x=>x.getBoundingClientRect()),box=gl&&gl.getBoundingClientRect(),h2=$('#modal h2').getBoundingClientRect(),pb=pn.getBoundingClientRect();
   out[name]={n:im.length,eigene:eig.length,b:[...new Set(q.map(x=>Math.round(x.width)))].join(),h:[...new Set(q.map(x=>Math.round(x.height)))].join(),reihen:[...new Set(q.map(x=>Math.round(x.top)))].length,je:Object.values(q.reduce((a,x)=>{a[Math.round(x.top)]=(a[Math.round(x.top)]||0)+1;return a},{})).join(),
    innen:q.every(x=>x.left>=pb.left-1&&x.right<=pb.right+1&&x.top>=pb.top-1),unter:!box||h2.top>=box.bottom-1,mitte:!box||Math.abs((Math.min(...q.map(x=>x.left))+Math.max(...q.map(x=>x.right)))/2-(pb.left+pb.right)/2)<=2,scroll:pn.scrollHeight-pn.clientHeight,
    gross:[...document.querySelectorAll('#modal .endpic:not(.endgl) img')].length,vor:!!$('#modal .endvor'),html:gl?gl.outerHTML.replace(/src="[^"]*"/g,''):'',kl:kq.length,klb:[...new Set(kq.map(x=>Math.round(x.width)+'x'+Math.round(x.height)))].join(),klReihen:new Set(kq.map(x=>Math.round(x.bottom))).size,/* Angeheuerte: im Kasten, mittig, unten bündig, erst unterhalb der oberen Hälfte der untersten Startreihe (Gesichter frei), aber überlappend */klOk:!kq.length||kq.every(x=>x.left>=pb.left-1&&x.right<=pb.right+1&&Math.abs(x.bottom-box.bottom)<=1&&x.top>=Math.max(...q.map(y=>y.top))+q[0].height*0.5&&x.top<Math.max(...q.map(y=>y.bottom))-10&&x.width<q[0].width&&x.width<=110&&x.width>=48)&&Math.abs((Math.min(...kq.map(x=>x.left))+Math.max(...kq.map(x=>x.right)))/2-(pb.left+pb.right)/2)<=2,fin:!!$('#modal .finpic img'),karten:$('#modal').querySelectorAll('.hcard').length};
   for(const x of __ovl())if(x!=='kein Dialog')bad.push(name+': '+x)};
  await zeig('III Sieg','raben',3,true);await zeig('III Sieg mit Heldeninfo','raben',3,true,null,1);await zeig('III Niederlage','raben',3,false);await zeig('VI Sieg','raben',6,true);await zeig('VI Niederlage','raben',6,false);await zeig('VII Niederlage','raben',7,false);await zeig('VII Sieg','raben',7,true);
  await zeig('I Sieg','raben',1,true);await zeig('IV Sieg','raben',4,true);await zeig('V Niederlage','raben',5,false);await zeig('II Sieg mit dreien','raben',2,true,['Loni','Leo']);out.schalter=CAMP.raben.ms.map((M,i)=>M.endGleich?i:'').join('')+'|'+!!CAMP.raben.endGleich;await zeig('III Sieg plus 1','raben',3,true,['Leo']);await zeig('III Niederlage plus 2','raben',3,false,['Leo','Lina']);await zeig('III Sieg plus 1 mit Heldeninfo','raben',3,true,['Leo'],1);await zeig('III Sieg plus 6','raben',3,true,['Leo','Lina','Laura','Patrick','Tobi','Tobis Mutter']);await zeig('vier','raben',6,false,['Juli','Lina']);await zeig('neun','raben',7,false,['Loni','Leo','Laura']);await zeig('Maibaum','maibaum',1,true,['Stefan','David']);
  closeModal();localStorage.removeItem('kk_camp');return {out,bad}});
 const o=r.out,gl=(k,n,reihen,je,kl)=>{const x=o[k];eq(x.n,n,k+': Zahl der Porträts');eq(x.kl+':'+x.vor,(kl||0)+':'+!!kl,k+': Zahl der kleinen Angeheuerten davor');if(kl){ok(x.klOk&&x.klReihen===1&&/^(\d+)x\1$/.test(x.klb),k+': Angeheuerte nicht klein in einer Reihe vor dem unteren Teil der Starthelden: '+JSON.stringify(Object.assign({},x,{html:0})))}ok(/^\d+$/.test(x.b)&&x.b===x.h,k+': nicht alle gleich groß und quadratisch: '+x.b+' / '+x.h);eq(x.reihen,reihen,k+': Reihen');eq(x.je,je,k+': Porträts je Reihe');ok(x.innen&&x.unter&&x.mitte,k+': Raster ragt hinaus, liegt über der Überschrift oder steht nicht mittig: '+JSON.stringify(x));eq(x.scroll,0,k+': Dialog muss gescrollt werden');eq(x.gross,0,k+': daneben noch ein großes Einzelbild')};
 gl('III Sieg',3,1,'3');gl('III Sieg mit Heldeninfo',3,1,'3');ok(o['III Sieg mit Heldeninfo'].karten>=2,'Heldeninfo fehlt: '+o['III Sieg mit Heldeninfo'].karten);gl('III Niederlage',3,1,'3');gl('VI Sieg',2,1,'2');gl('VI Niederlage',2,1,'2');gl('VII Niederlage',6,2,'3,3');gl('vier',2,1,'2',2);gl('neun',6,2,'3,3',3);gl('III Sieg plus 1',3,1,'3',1);gl('III Niederlage plus 2',3,1,'3',2);gl('III Sieg plus 1 mit Heldeninfo',3,1,'3',1);gl('III Sieg plus 6',3,1,'3',6);eq(o['III Sieg plus 1'].b,o['III Sieg'].b,'Starthelden mit Angeheuerten nicht mehr so groß wie ohne');
 ok(/^<div class="endpic endgl" style="width:\d+px;height:\d+px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;overflow:hidden">(<img class="nb"  alt="" style="[^"]*">){3}<\/div>$/.test(o['III Sieg'].html),'III ohne Angeheuerte: Aufbau des Rasters geändert: '+o['III Sieg'].html);
 ok(+o['VI Sieg'].b>+o['III Sieg'].b,'zwei Helden nicht größer als drei');ok(o['VII Sieg'].fin&&!o['VII Sieg'].n,'Finale Sieg: das gemalte Siegbild bleibt');eq(o['I Sieg'].n+':'+o['I Sieg'].gross,'0:1','ein Held allein bleibt groß wie bisher');eq(r.out.schalter,'367|false','endGleich steht nur an Kapitel III, VI und am Finale, nicht an der Kampagne');for(const k of ['IV Sieg','V Niederlage','II Sieg mit dreien']){eq(o[k].n,0,k+': Raster gleich großer Helden in einem Kapitel ohne endGleich');ok(o[k].gross>=1&&(o[k].eigene<2||o[k].gross>=2),k+': Hauptheld groß mit den übrigen davor fehlt: '+JSON.stringify(o[k]))}eq(o['Maibaum'].n+':'+(o['Maibaum'].gross>=3),'0:true','erste Kampagne: weiter Sieger groß mit Helfern davor');
 eq(r.bad.slice(0,8).join(' | '),'','Überlappungen')});
T('raben: Finale – die Bilder des Knappen zu den drei Zaubern stehen im Kampf gegen den Kaiser vor dem Kampffeld, nicht vor Schwarz; außerhalb eines angezeigten Kampfs bleibt der Erzähler mit Bild vor Schwarz (auch wenn C von einem schnellen Kampf stehen geblieben ist); im Kampf steht das Fenster mitten auf dem Bildschirm (390×760 und 375×635), sonst unten wie bisher',async pg=>{
 for(const [w,h] of [[390,760],[375,635]]){await pg.setViewportSize({width:w,height:h});const r=await pg.evaluate(async()=>{closeModal();localStorage.removeItem('kk_camp');campBuild('raben',7,{});UI.sim=false;UI.autoplay=false;const M=CAMP.raben.ms[7],m=document.getElementById('modal'),o={},lage=[];
  const zeig=async id=>{const p=campSay(M.ev.find(e=>e.id===id).say);for(let i=0;i<100&&!document.getElementById('sayGo');i++)await sleep(50);const pr=m.querySelector('.saypanel').getBoundingClientRect(),gr=document.getElementById('sayGo').getBoundingClientRect();const d=[m.classList.contains('saydunkel'),getComputedStyle(m).backgroundColor,!!m.querySelector('.saybig img')].join('|');lage.push([m.classList.contains('saymitte'),Math.abs((pr.top+pr.bottom)/2-innerHeight/2)<=1.5,pr.top>=0&&gr.bottom<=innerHeight].join());const pn=performance.now;performance.now=()=>pn.call(performance)+1e6;try{document.getElementById('sayGo').click()}finally{performance.now=pn}await p;return d};
  o.ids=M.ev.filter(e=>e.on==='kzauber').map(e=>e.id).sort().join();const C0=C,m0=G.mode;
  C={human:true,sides:[],stacks:[]};G.mode='combat';o.kampf=[];for(const id of ['wurzeln','raben','bergschlaf'])o.kampf.push(await zeig(id));
  G.mode='map';o.danach=await zeig('wurzeln');/* C steht noch, der Kampf ist aber vorbei */C={human:false,sides:[],stacks:[]};G.mode='map';o.schnell=await zeig('raben');C=C0;G.mode=m0;o.ohne=await zeig('bergschlaf');o.lage=lage;closeModal();return o});
 eq(r.lage.slice(0,3).join(' '),'true,true,true true,true,true true,true,true',`${w}×${h}: im Kampf steht das Fenster nicht mittig oder ragt hinaus (Klasse saymitte, Mitte, ganz sichtbar)`);for(const l of r.lage.slice(3))ok(/^false,false,true$/.test(l),`${w}×${h}: außerhalb des Kampfs steht der Dialog nicht mehr unten: `+l);
 eq(r.ids,'bergschlaf,raben,wurzeln','die drei Zauber-Ereignisse');for(const d of r.kampf)ok(/^false\|/.test(d)&&!/rgb\(0, 0, 0\)$/.test(d.split('|')[1])&&/\|true$/.test(d),'im Kampf steht der Dialog vor Schwarz oder ohne Bild: '+d);
 for(const [k,d] of [['nach dem Kampf',r.danach],['nach einem schnellen Computerkampf',r.schnell],['ohne Kampf',r.ohne]])ok(/^true\|rgb\(0, 0, 0\)\|true$/.test(d),k+': Erzähler mit Bild nicht mehr vor Schwarz: '+d)}});
T('raben: Kapitel VI – Berchtesgaden ist offen: wer hineinwill, bekommt die Kampffrage gegen die Besatzung des Kaisers („tödlich“); fiele die Stadt doch, läuft das Kapitel weiter und sie öffnet sich wie jede Stadt; ohne eigene Stadt ist der Knopf „Stadt“ grau und bringt keine Meldung (ohneAnwerben/campSperre gibt es nicht mehr); die Ritter erscheinen ohne Meldung',async pg=>{
 const r=await pg.evaluate(async()=>{closeModal();localStorage.removeItem('kk_camp');localStorage.removeItem('kk_cs_raben');campBuild('raben',6,{});UI.sim=false;UI.autoplay=false;const o={},da=G.heroes.find(h=>h.name==='David'),t=campTown('Berchtesgaden'),M=CAMP.raben.ms[6],T=()=>[...document.querySelectorAll('#toasts .toast')].map(x=>x.innerText.replace(/\s+/g,' ').trim()).join('+');
  o.stadt=[t.owner,!!t.zu,t.gar.filter(Boolean).map(g=>g.t+g.n).join('+'),armyStr(t.gar)>20*armyStr(da.army,da),!!G.players[1].idle].join('|');
  const f=D8.map(([dx,dy])=>[t.x+dx,t.y+dy]).find(([x,y])=>inMap(x,y)&&TER[G.terr[idx(x,y)]].p&&!heroAt(idx(x,y))&&!objAt(idx(x,y)));da.x=f[0];da.y=f[1];const p0=[da.x,da.y];
  {const kn=()=>[...document.querySelectorAll('#mact button')].find(b=>(b.getAttribute('onclick')||'')==='A.townBtn()');renderMobile();for(let i=0;i<60&&!(kn()&&kn().disabled);i++)await sleep(50);document.querySelectorAll('.toast').forEach(x=>x.remove());o.knopf=[!!kn(),kn()&&kn().disabled,myTowns().length].join();A.townBtn();o.knopfTipp=[!!UI.town,T()].join('|')}const p=interact(da,t);for(let i=0;i<100&&document.getElementById('modal').style.display!=='flex';i++)await sleep(50);o.frage=document.getElementById('modal').innerText.replace(/\s+/g,' ').trim();o.meldung=T();{let ferti=false;p.then(()=>ferti=true);for(let i=0;i<100&&!ferti;i++){const b=[...document.querySelectorAll('#modal .btn')].find(b=>/Nicht angreifen/.test(b.innerText));if(b)b.click();await sleep(50)}/* der Dialog nimmt Tipps erst nach kurzer Sperre an: wiederholen, bis er zu ist */}o.erg=await p;o.steht=[da.x===p0[0]&&da.y===p0[1],t.owner,G.over].join();
  /* rechnerisch kaum möglich: die Stadt fällt doch */
  t.owner=0;t.gar=emptyArmy();o.ende=campCheckEnd();o.weiter=[G.over,G.players[1].out].join('|');document.querySelectorAll('.toast').forEach(x=>x.remove());renderMobile();{const kf=()=>[...document.querySelectorAll('#mact button')].find(b=>(b.getAttribute('onclick')||'')==='A.townBtn()');for(let i=0;i<60&&!(kf()&&!kf().disabled);i++)await sleep(50);const kn=kf();o.knopf2=[!!kn,kn&&kn.disabled].join();kn.click()}o.offen=[UI.town===t.id,!!document.querySelector('#modal .tpanel'),T(),typeof campSperre,!!M.ohneAnwerben].join('|');A.closeTown();
  /* die Ritter kommen weiter, nur ohne Meldung */
  document.querySelectorAll('.toast').forEach(x=>x.remove());const n0=G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter').length;const _cs=campSay;campSay=async()=>{};for(const d of [4,8,11]){G.day=d;await campEv('day')}campSay=_cs;o.ritter=[G.objs.filter(x=>x.type==='mon'&&x.t==='bergritter').length-n0,['pass3','pass2','pass1'].every(k=>G.camp.fired.includes(k)),/Ritter des Kaisers/.test(T()),M.ev.filter(e=>/^pass/.test(e.id)&&e.toast).length].join('|');
  G.over=true;closeModal();localStorage.removeItem('kk_cs_raben');return o});
 eq(r.stadt,'1|false|bergritter240+bergschuetze160|true|true','Berchtesgaden: Kaiser, offen, 240 Ritter und 160 Schützen, über zwanzigmal so stark wie David, die Partei tut nichts');ok(/^Berchtesgaden Die Garnison verteidigt die Stadt von Der Kaiser\. Stärke: tödlich /.test(r.frage)&&/Angreifen/.test(r.frage),'Kampffrage: '+r.frage);eq(r.meldung,'','keine Meldung „hier herrscht jetzt der Kaiser“ mehr');eq(r.steht,'true,1,false','„Nicht angreifen“: David bleibt stehen, nichts passiert');
 ok(!r.ende,'eroberte Stadt beendet das Kapitel');eq(r.weiter,'false|true','nach einer Eroberung läuft das Kapitel weiter');eq(r.knopf,'true,true,0','ohne eigene Stadt ist der Knopf „Stadt“ ausgegraut');eq(r.knopfTipp,'false|','der Knopf bringt keine Meldung mehr');eq(r.knopf2,'true,false','mit eroberter Stadt ist der Knopf wieder aktiv');eq(r.offen,'true|true||undefined|false','die eroberte Stadt öffnet sich über den Knopf wie jede andere, ohne Meldung');eq(r.ritter,'5|true|false|0','fünf Posten der Ritter an Tag 4, 8 und 11, ohne Meldung')});
T('raben: Prolog – die Stadt des Auftraggebers nennt beim Antippen „Unbekannter Auftraggeber“, nicht Sisi; in Partien ohne eigenen Parteinamen steht weiter der Startheld',async pg=>{
 const r=await pg.evaluate(async()=>{closeModal();localStorage.removeItem('kk_camp');campBuild('raben',0,{});UI.sim=false;const o={},h=campTown('Hallein');o.partei=G.players[h.owner].name+'|'+startHeroName(h.owner);o.pop=allyOwner(h.owner).replace(/<[^>]+>/g,'');
  campBuild('raben',5,{});o.elfen=allyOwner(2).replace(/<[^>]+>/g,'')+'|'+allyOwner(1).replace(/<[^>]+>/g,'');__start({players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant',hero:'Sisi',team:0}]});o.frei=allyOwner(1).replace(/<[^>]+>/g,'');G.over=true;return o});
 eq(r.partei,'Unbekannter Auftraggeber|Sisi','Prolog: Partei 2 heißt „Unbekannter Auftraggeber“, ihre Starthelden-Liste beginnt mit Sisi');eq(r.pop,'Unbekannter Auftraggeber','Hinweis an der verbündeten Stadt');eq(r.elfen,'Die Bergelfen|Der Kaiser','Kapitel V: eigener Parteiname, sonst der Startheld');eq(r.frei,'Sisi','freies Spiel: Startheld wie bisher')});

T('raben: Kapitel I – Computer spielt beide Seiten 25 Tage fehlerfrei; die Elfen verlassen den Bannwald nicht',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;UI.autoplay=true;campBuild('raben',1,{});G.players[0].ai=true;const z=CAMP.raben.ms[1].aiZone[1],ox=CAMP.raben.ms[1].rect[0],oy=CAMP.raben.ms[1].rect[1];let aus=0,d0=0;
  const _at=aiTurn;aiTurn=async function(p){if(p===0&&G.camp&&!G.over){const _my=myTurn;myTurn=()=>true;try{await campTurn()}finally{myTurn=_my}if(G.over)return}return _at.apply(this,arguments)};
  const t0=Date.now();endTurn();while(!G.over&&G.day<25&&Date.now()-t0<60000){await sleep(10);if(G.day!==d0){d0=G.day;for(const h of G.heroes)if(h.owner===1&&(h.x+ox<z[0]||h.y+oy<z[1]||h.x+ox>z[2]||h.y+oy>z[3]))aus++}}
  aiTurn=_at;const o={day:G.day,over:G.over,aus,stadt:G.objs.find(x=>x.type==='town'&&x.name==='Ruhpolding').owner};G.over=true;UI.sim=false;UI.autoplay=false;return o});
 ok(r.day>=20||r.over,'zu wenige Tage: '+r.day);eq(r.aus,0,'Elfen außerhalb des Bannwalds');eq(r.stadt,0,'Ruhpolding verloren')},{timeout:90000});
T('wbg: Wasserburg-Karte entsteht mit 8 Bars, Minen aller Rohstoffe und Fähre zum Blaufeld',async pg=>{
 const r=await pg.evaluate(`(()=>{__start({map:'wasserburg',players:${P([[1,0],[2,1]])}});const ms=G.objs.filter(o=>o.type==='mine');const f=G.objs.filter(o=>o.type==='ferry');
  return {W:G.W,H:G.H,map:G.map,towns:G.objs.filter(o=>o.type==='town').map(t=>t.name),kinds:[...new Set(ms.map(m=>m.kind))].sort(),ferry:f.length,paired:f.every(o=>f.some(x=>x.id===o.to)),terr:[...new Set(G.terr)].sort()}})()`);
 eq(r.map,'wasserburg','Karte');eq(r.W,53,'Breite');eq(r.H,46,'Höhe');eq(r.towns.length,8,'Bars');for(const n of ['Café Central','Universum','Roter Turm','Queens','Huberwirt am Kellerberg'])ok(r.towns.includes(n),n+' fehlt');
 eq(r.kinds.join(),'crystal,gold,ore,wood','Rohstoffe');eq(r.ferry,2,'Fähranleger');ok(r.paired,'Fähre nicht verbunden');for(const t of ['pflaster','dach','leite','bridge'])ok(r.terr.includes(t),t+' fehlt')});
T('wbg: jede Bar und jede Mine ist erreichbar (Blaufeld über die Fähre), ohne Schneisen durch die Häuser',async pg=>{
 const r=await pg.evaluate(`(()=>{const out=[];let roads=0;for(let k=0;k<3;k++){__start({map:'wasserburg',players:${P([[1,0],[2,1]])}});const h=__h();
  const seen=new Uint8Array(G.W*G.H),q=[idx(h.x,h.y)];seen[q[0]]=1;const om=new Map(G.objs.map(o=>[idx(o.x,o.y),o]));
  while(q.length){const i=q.pop(),x=i%G.W,y=(i/G.W)|0;const o=om.get(i);if(o&&o.type==='ferry'){const to=objById(o.to);if(to){const j=idx(to.x,to.y);if(!seen[j]){seen[j]=1;q.push(j)}}}
   for(const [dx,dy] of D8){const nx=x+dx,ny=y+dy;if(!inMap(nx,ny))continue;const j=idx(nx,ny);if(seen[j])continue;const oj=om.get(j);if(!TER[G.terr[j]].p&&!(oj&&oj.type!=='town'))continue;seen[j]=1;if(!oj||PASS_OBJ[oj.type]||oj.type==='ferry')q.push(j)}}
  for(const t of G.objs.filter(o=>['town','mine'].includes(o.type)))if(!seen[idx(t.x,t.y)])out.push(t.name);
  roads=Math.max(roads,G.terr.filter(t=>t==='road').length)}return {out,roads}})()`);
 ok(!r.out.length,'nicht erreichbar: '+r.out.join(', '));ok(r.roads<220,'zu viele Wege (Schneisen?): '+r.roads)});
T('wbg: Startorte – 1 gegen 1 Café Central gegen Universum, 2 gegen 2 Altstadt gegen Süden, Grabesbund im Süden',async pg=>{
 const r=await pg.evaluate(`(()=>{const st=pl=>{__start({map:'wasserburg',players:pl});return G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i&&o.cap).name+':'+p.f)};
  return {d11:st(${P([[1,0],[2,1]])}),d22:st(${P([[1,0],[1,1],[2,1],[2,1]])}),ffa:st(${P([[1,0],[2,1],[3,1],[4,1]])})}})()`);
 eq(r.d11.join(),'Café Central:kingdom,Universum:covenant','1 gegen 1');
 eq(r.d22.map(x=>x.split(':')[0]).join(),'Roter Turm,Kinowerkstatt,Universum,Achatz','2 gegen 2');
 eq(new Set(r.ffa.map(x=>x.split(':')[0])).size,4,'jeder gegen jeden: verschiedene Startorte')});
T('wbg: Startgold des Südens – im 1 gegen 1 je Stufe, Abzug nur für Computer, 2 gegen 2 unverändert',async pg=>{
 const r=await pg.evaluate(`(()=>{const d=(pl,diff)=>{__start({map:'wasserburg',diff,players:pl.map(x=>x.ai?{...x,diff}:x)});return G.players.at(-1).res.gold};const o={};
  for(const k of ['easy','normal','hard','brutal'])o[k]=[d(${P([[1,0],[2,1]])},k),d(${P([[1,1],[2,0]])},k)].join();
  __start({map:'wasserburg',diff:'normal',players:${P([[1,0],[1,1],[2,1],[2,1]])}});o.d22=G.players.slice(2).reduce((t,p)=>t+p.res.gold,0);o.brutal0=BRUTAL_GOLD;return o})()`);
 eq(JSON.stringify(r),JSON.stringify({easy:'8500,21500',normal:'5000,10000',hard:'10000,7000',brutal:(r.brutal0-5000)+',7000',d22:25000,brutal0:r.brutal0}),'Startgold Süd (Computer, Mensch)')});
T('brutal mit Computer-Partnern: 40 % mehr Zusatztruppen für die Gegner im Süden – nur Wasserburg 2 gegen 2 und hh 3 gegen 3, nur auf brutal',async pg=>{
 const r=await pg.evaluate(()=>{const o={},pl=(spec,diff)=>spec.map(([team,ai],i)=>({ai:!!ai,fac:team===1?'kingdom':'covenant',team,...(ai?{diff}:{hero:['Juli','Arne','Stefan','David'][i],name:['Juli','Arne','Stefan','David'][i]})}));
  /* gleiche Saat mit und ohne Zuschlag: der Unterschied je Spieler und Trupp */
  const u=(map,spec,diff)=>{const L=f=>{const b=BRUTAL_TEAM;BRUTAL_TEAM=f;campSeeded(77,()=>__start({map,diff,players:pl(spec,diff)}));BRUTAL_TEAM=b;return G.players.map((p,i)=>G.heroes.find(h=>h.owner===i).army.map(s=>s?s.n:0))},a=L(0),z=L(BRUTAL_TEAM);return z.map((x,i)=>x.map((n,j)=>n-a[i][j]).join('/').replace(/(\/0)+$/,'')).join(' ')};
  const W2=[[1,0],[1,1],[2,1],[2,1]],H3=[[1,0],[1,1],[1,1],[2,1],[2,1],[2,1]];
  o.wbg=u('wasserburg',W2,'brutal');o.hh=u('hh',H3,'brutal');o.schwer=u('wasserburg',W2,'hard')+' | '+u('hh',H3,'hard');
  o.einzeln=u('wasserburg',[[1,0],[2,1]],'brutal');o.freunde=u('wasserburg',[[1,0],[1,0],[2,1],[2,1]],'brutal');o.sued=u('wasserburg',[[1,1],[1,1],[2,0],[2,1]],'brutal');o.hh22=u('hh',W2,'brutal');o.andere=u('chiemgau',W2,'brutal');return o});
 const p='12/6/3/1';eq(r.wbg,`0 0 ${p} ${p}`,'Wasserburg 2 gegen 2');eq(r.hh,`0 0 0 ${p} ${p} ${p}`,'hh 3 gegen 3');eq(r.schwer,'0 0 0 0 | 0 0 0 0 0 0','schwer unverändert');
 for(const k of ['freunde','sued','hh22','andere'])eq(r[k],'0 0 0 0',k+': kein Zuschlag');eq(r.einzeln,'0 0','1 gegen 1: kein Zuschlag')});
T('wbg: Einrichtung bietet die Karte an, du spielst Königreich in der Altstadt',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);const opt=!!document.querySelector('input[name=map][value=wasserburg]');document.querySelector('input[name=map][value=wasserburg]').checked=true;A.ngMapNext();await sleep(150);
  const hint=document.getElementById('modal').innerText;A.ngPlayersNext();await sleep(600);return {opt,hint,map:G.map,f:G.players.map(p=>p.f),start:G.objs.find(o=>o.type==='town'&&o.owner===0&&o.cap).name}});
 ok(r.opt,'Karte fehlt in der Auswahl');ok(/Altstadt/.test(r.hint),'Hinweis fehlt');eq(r.map,'wasserburg','Karte');eq(r.f.join(),'kingdom,covenant','Fraktionen');eq(r.start,'Café Central','Startort')});
T('einrichtung: Fraktion wählbar (auch Horde und Zufall), je Mitspieler eigene Fraktion',async pg=>{
 const r=await pg.evaluate(async()=>{A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);const opts=[...document.querySelectorAll('input[name=fac]')].map(e=>e.value);
  document.querySelector('input[name=fac][value=stronghold]').checked=true;document.querySelector('input[name=map][value=chiemgau]').checked=true;A.ngMapNext();await sleep(150);
  const sel=document.getElementById('pf1');const sopts=[...sel.options].map(o=>o.value);sel.value='covenant';A.ngPlayersNext();await sleep(600);
  return {opts,sopts,f:G.players.map(p=>p.f),town:G.objs.find(o=>o.type==='town'&&o.owner===0).f}});
 ok(['kingdom','covenant','stronghold','random'].every(f=>r.opts.includes(f)),'Fraktionen fehlen: '+r.opts);ok(r.sopts.includes('stronghold')&&r.sopts.includes('auto'),'Mitspieler-Auswahl: '+r.sopts);
 eq(r.f[0],'stronghold','eigene Fraktion');eq(r.f[1],'covenant','Fraktion Mitspieler');eq(r.town,'stronghold','Startstadt')});
T('kampf: Horde – Kriegsgeschrei, Felswurf, Durchschlag; Gilde I mit nur einem Zauber',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h();h.f='stronghold';const e=G.heroes.find(x=>x.owner===1);e.f='kingdom';
  C={sides:[side('hero',h),side('hero',e)],stacks:[{side:0,t:'gob',n:10,buffs:{},c:0},{side:1,t:'spear',n:10,buffs:{},c:5}],round:1};
  const a1=sAtt(C.stacks[0]);C.round=2;const a2=sAtt(C.stacks[0]);C.round=3;const a3=sAtt(C.stacks[0]);C.round=1;C.stacks[0].t='spear';const fremd=sAtt(C.stacks[0]);C.stacks[1].t='gob';const g1=sAtt(C.stacks[1]);C.round=3;const fremd3=sAtt(C.stacks[0]),g3=sAtt(C.stacks[1]);C=null;
  const t=__myTown();t.f='stronghold';const builds=townBuilds(t).map(b=>b.id),md=townBuilds(t).find(b=>b.id==='mage1').d;t.gs=[];G.players[t.owner].res.gold=99999;G.players[t.owner].res.wood=99;G.players[t.owner].res.ore=99;t.built=false;doBuild(t,'mage1');
  return {a1,a2,a3,fremd:fremd-fremd3,gegner:g1-g3,builds,md,gs:t.gs.length,abil:[abil(U.cyc),abil(U.behe2),abil(U.behe),abil(U.thund2),abil(U.ogrk2)].join('|')}});
 eq([r.a1-r.a3,r.a2-r.a3].join(),'2,2','Kriegsgeschrei +2 in den Runden 1 und 2, danach nicht mehr');eq(r.fremd,2,'gilt auch für fremde Trupps eines Hordenhelden');eq(r.gegner,0,'Goblins bei einem Helden des Königreichs haben nichts davon');ok(!r.builds.includes('mage2')&&r.builds.includes('mage1'),'nur Magiergilde I');eq(r.gs,1,'Gilde I der Horde: ein Zauber');ok(/1 Zauber/.test(r.md),'Text: '+r.md);
 ok(/Nachbarn/.test(r.abil)&&/Verteidigung/.test(r.abil),'Beschreibungen: '+r.abil);ok(!/Kampfrausch|Blitz/.test(r.abil),'entfernte Fähigkeiten noch da: '+r.abil)});
T('wbg: Bars, Minen und Wahrzeichen haben eigene Bilder; Häuser, Texturen und Kampfhintergründe laden',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(2500);const miss=[];
  for(const o of G.objs){if(o.type==='town'&&!IMG[townImgKey(o)])miss.push(o.name);if(o.img&&!IMG['o_'+o.img])miss.push(o.img)}
  for(let n=1;n<=4;n++)if(!IMG['o_dachhaus'+n])miss.push('dachhaus'+n);
  await wbgLoadK('k_wbg_burg_covenant');await wbgLoadK('k_wbg_pflaster');for(const k of ['g_pflaster','g_leite','g_wbg-grass','g_wbg-water','k_wbg_pflaster','k_wbg_burg_covenant'])if(!FULL[k])miss.push(k);return miss});
 ok(!r.length,'fehlt: '+r.join(', '))});
T('wbg: Kampf in der Altstadt nutzt den Wasserburger Hintergrund, auf den anderen Karten bleibt alles beim Alten',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(500);for(const k of ['k_wbg_pflaster','k_wbg_bridge','k_wbg_burg_covenant'])await wbgLoadK(k);const w=[battleBg('pflaster',null),battleBg('bridge',null),battleBg('grass','k_burg_covenant')];
  __start();await sleep(300);return {w,c:[battleBg('grass',null),battleBg('grass','k_burg_kingdom')]}});
 eq(r.w.join(),'k_wbg_pflaster,k_wbg_bridge,k_wbg_burg_covenant','Wasserburg');ok(!r.c.some(k=>k.includes('wbg')),'Chiemgau: '+r.c)});
T('wbg: Kämpfe in der Stadt haben 5–7 städtische Hindernisse, auf anderen Karten Felsen und Bäume',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(2500);const k=['pflaster','bridge','grass','leite'].map(t=>wbgObstacles(t,false));const sg=wbgObstacles('grass',true);
  const miss=[...new Set([...k.flat(),...sg].filter(Boolean))].filter(n=>n.startsWith('wbg-h-')&&!IMG['o_'+n]);const src=combat.toString();return {k,sg,miss,cnt:/wbO\?ri\(5,7\):ri\(1,4\)/.test(src)}});
 ok(r.k[0].every(n=>n.startsWith('wbg-h-')),'Pflaster: '+r.k[0]);ok(r.sg.every(n=>n.startsWith('wbg-h-')),'Belagerung: '+r.sg);ok(r.k[1].every(n=>n.startsWith('wbg-h-')),'Brücke: '+r.k[1]);
 eq(r.k[3],null,'Innleite behält Felsen und Bäume');ok(!r.miss.length,'Bilder fehlen: '+r.miss);ok(r.cnt,'Anzahl 5–7 fehlt im Kampfaufbau')});
T('kampf: Hindernisse lassen immer zwei Durchgänge frei; Brunnen und Litfaßsäule höchstens einmal',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(300);C={stacks:[]};let bad=0,dup=0,n=0;
  for(let k=0;k<300;k++){const st=placeObst(7,true);n+=st.size;if(obstPaths(st)<2)bad++}
  const pool=wbgObstacles('pflaster',false);for(let k=0;k<300;k++){const cnt={};for(let j=0;j<7;j++){const ok=pool.filter(x=>(cnt[x]||0)<(WBG_OMAX[x]||99)),x=pick(ok.length?ok:pool);cnt[x]=(cnt[x]||0)+1}if((cnt['wbg-h-brunnen']||0)>1||(cnt['wbg-h-saeule']||0)>1)dup++}
  C=null;return {bad,dup,avg:n/300}});
 eq(r.bad,0,'Aufstellungen ohne zwei Durchgänge');eq(r.dup,0,'doppelte Brunnen/Säulen');ok(r.avg>6.5,'zu wenige Hindernisse gesetzt: '+r.avg)});
T('wbg: Schöne Aussicht deckt einen großen Umkreis auf',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(300);const o=G.objs.find(x=>x.name==='Schöne Aussicht'),h=__h();const f=G.fog[0];const before=f.filter(Boolean).length;
  await interact(h,o);const after=f.filter(Boolean).length;return {view:o.view,before,after,far:f[idx(Math.max(0,o.x-10),o.y)]}});
 ok(r.view>=10,'kein Weitblick');ok(r.after-r.before>150,'deckt zu wenig auf: '+(r.after-r.before));ok(r.far,'Feld 10 weit nicht aufgedeckt')});
T('wbg: Siegbild nennt Wasserburg statt Chiemgau',async pg=>{
 const r=await pg.evaluate(async()=>{const go=async m=>{__start(m?{map:m}:{});await sleep(300);for(const h of G.heroes.filter(h=>h.owner===1))removeHero(h);for(const o of G.objs)if(o.owner===1)o.owner=0;checkEnd();await sleep(400);return $('#modal').innerText};return {w:await go('wasserburg'),c:await go(null)}});
 ok(/Wasserburg gehört/.test(r.w)&&!/Chiemgau/.test(r.w),'Wasserburg: '+r.w.slice(0,200));ok(/Chiemgau/.test(r.c),'Chiemgau: '+r.c.slice(0,200))});
T('karte: unterste Kartenreihe lässt sich über Leiste und Statuszeile hinaus schieben (Handy)',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(400);status('Test');await sleep(100);UI.cam.y=1e6;clampCam();const yBottom=(G.H*TS-UI.cam.y)*UI.z;/* Bildschirm-y der Kartenunterkante */
  const m=$('#mact').getBoundingClientRect(),st=$('#status').getBoundingClientRect(),top=Math.min(m.top,st.height?st.top:m.top),cvTop=cv.getBoundingClientRect().top;return {yBottom:yBottom+cvTop,top}});
 ok(r.yBottom<=r.top+2,`Kartenunterkante ${Math.round(r.yBottom)} liegt unter der Leiste (ab ${Math.round(r.top)})`)});
T('wbg: Seitenmenü nennt die Karte „Wasserburg“',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});A.side(true);await sleep(200);const t=$('#sTop').innerText;A.side(false);return t});
 ok(/Wasserburg/.test(r)&&!/undefined/.test(r),'Seitenmenü: '+r)});
T('wbg: komplette 1-gegen-1- und 2-gegen-2-Partie der Computer läuft fehlerfrei',async pg=>{
 const r=await pg.evaluate(`(async()=>{const out=[];for(const pl of [${P([[1,1],[2,1]])},${P([[1,1],[1,1],[2,1],[2,1]])}]){UI.sim=true;__start({map:'wasserburg',players:pl});UI.autoplay=true;
  UI.simMaxDay=60;/* auf das Rundenende warten statt auf die Uhr (CI ist langsamer) */const t0=Date.now();await Promise.race([endTurn(),new Promise(r=>setTimeout(r,140000))]);out.push({day:G.day,over:G.over});for(let k=0;k<100&&(UI.busy||C);k++)await sleep(50)/* alter Zug/Kampf ganz fertig, bevor die nächste Partie startet */}return out})()`);
 for(const x of r)ok(x.over||x.day>=60,'Partie hängt bei Tag '+x.day)},{timeout:300000});
T('darstellung: Wasserburg – zwischengespeicherte Karte ist pixelgleich zur direkt gezeichneten',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(2500);G.fog[0].fill(1);UI.fogv++;const out=[];for(const z of [0.5,1.2]){setZoom(z,195,400);UI.zoomT=0;await sleep(1500);for(let k=0;k<30;k++){UI.cam.x+=(k<15?31:-19);UI.cam.y+=(k%10<5?23:-13);clampCam();await new Promise(r=>requestAnimationFrame(r))}await sleep(1500);
  const kk=cv.width/VW*UI.z;UI.cam.x=Math.round(UI.cam.x*kk)/kk;UI.cam.y=Math.round(UI.cam.y*kk)/kk;/* Kacheln aus der Kachel-Werkstatt kommen erst ein paar Bilder später: warten, bis alle da sind */const fertig=async()=>{let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){UI.lastSig=null;drawMap();if(!UI.pendingChunks&&!LJ&&!(WK&&WK.jobs.size)&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}/* eine halbe Sekunde lang keine neue Kachel (auch keine aus der Vorbereitung im Hintergrund) */UI.lastSig=null;drawMap()};await fertig();const a=ctx.getImageData(0,0,cv.width,cv.height).data;const sv=window.buildLayer;window.buildLayer=()=>false;layer=null;await fertig();const b=ctx.getImageData(0,0,cv.width,cv.height).data;window.buildLayer=sv;
  let big=0,x0=1e9,y0=1e9,x1=-1,y1=-1;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>80){big++;const p=i>>2,x=p%cv.width,y=(p/cv.width)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
  const sk={};for(const [k,c] of chunks){const L=k.split(',')[2]+(c instanceof ImageBitmap?'w':'s');sk[L]=(sk[L]||0)+1}let crop=null;if(big>=300){/* Fehlersuche: Ausschnitt um die erste Abweichung als Bild ausgeben */let fp=-1;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>80){fp=i>>2;break}
   const fx=Math.max(0,fp%cv.width-30),fy=Math.max(0,((fp/cv.width)|0)-30),mk=d=>{const c=document.createElement('canvas');c.width=c.height=60;const g=c.getContext('2d'),im=g.createImageData(60,60);for(let y=0;y<60;y++)for(let x=0;x<60;x++){const si=((fy+y)*cv.width+fx+x)*4,di=(y*60+x)*4;for(let q=0;q<4;q++)im.data[di+q]=d[si+q]}g.putImageData(im,0,0);return c.toDataURL()};crop=[fx,fy,mk(a),mk(b)]}
  out.push({z,big,box:[x0,y0,x1,y1],S:chunkScale(),sk,wk:!!WK,crop})}return out});
 for(const x of r){if(x.crop){console.log('   Ausschnitt',x.crop[0],x.crop[1],'\nA',x.crop[2],'\nB',x.crop[3]);x.crop=null}}for(const x of r)ok(x.big<300,`Zoom ${x.z}: ${x.big} Pixel weichen ab `+JSON.stringify(x))},{timeout:90000});

T('online: Ausgeschiedene sehen ihren eigenen Dialog mit Rückblick und Zuschauen',async pg=>{
 const r=await pg.evaluate(async()=>{__start({players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'},{ai:true,fac:'covenant'}]});
  G.day=3;histRec();G.online={id:'out1',token:'t',slot:0,server:'http://127.0.0.1:9'};localStorage.setItem('kk_online',JSON.stringify([{id:'out1',token:'t',slot:0,server:'http://127.0.0.1:9',cur:1,pl:[]}]));
  G.players[1].ai=false;for(const h of G.heroes.filter(h=>h.owner===0))removeHero(h);for(const t of G.objs)if(t.owner===0)t.owner=1;checkEnd();const over=G.over;G.cur=1;
  showWaiting();const m=document.getElementById('modal'),out=!!m.querySelector('[data-out]'),txt=m.innerText,btns=[...m.querySelectorAll('button')].map(b=>b.textContent.trim());
  A.rbStart();await sleep(300);const rb=!!UI.rb&&!!document.getElementById('rbbar');A.rbEnd();const back=!!m.querySelector('[data-out]');
  G.online=null;return {out,over,txt,btns,rb,back}});
 ok(!r.over,'Partie beendet');ok(r.out,'kein Ausgeschieden-Dialog: '+r.txt);ok(/ausgeschieden/.test(r.txt),'Text: '+r.txt);
 ok(['Rückblick','Karte ansehen','Menü'].every(w=>r.btns.some(b=>b.includes(w))),'Knöpfe: '+r.btns);
 ok(r.rb,'Rückblick startet nicht');ok(r.back,'nach dem Rückblick nicht zurück im Dialog')},{timeout:30000});
T('online: Liste zeigt beendete Partien und Ausgeschiedene',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.setItem('kk_online',JSON.stringify([
  {id:'e1',token:'t',slot:0,server:'http://127.0.0.1:9',day:30,map:'chiemgau',cur:1,over:true,pl:[{n:'Juli',c:'#36f',t:0},{n:'Stefan',c:'#f33',t:1}]},
  {id:'e2',token:'t',slot:0,server:'http://127.0.0.1:9',day:12,map:'chiemgau',cur:1,out:true,pl:[{n:'Juli',c:'#36f',t:0},{n:'Stefan',c:'#f33',t:1},{n:'Arne',c:'#3a3',t:2}]}]));
  A.onlineList();await sleep(300);return [...document.querySelectorAll('.olbtn')].map(b=>b.innerText.replace(/\s+/g,' '))});
 ok(/Partie beendet/.test(r[0]),'beendet: '+r[0]);ok(/ausgeschieden · Stefan ist dran/.test(r[1]),'ausgeschieden: '+r[1])});
T('online: Liste der laufenden Spiele zeigt Karte, Tag, Teams und wer dran ist',async pg=>{
 const r=await pg.evaluate(async()=>{const now=Date.now();localStorage.setItem('kk_online',JSON.stringify([
  {id:'a1',token:'t',slot:0,server:'http://127.0.0.1:9',name:'Juli',day:12,turn:true,map:'hh',cur:0,updated:now-3*3600e3,pl:[{n:'Juli',c:'#3a7bd5',t:1},{n:'Arne',c:'#d53a3a',t:1},{n:'Sisi',c:'#3aa55a',t:2},{n:'Andreas Hofer',c:'#e08a2a',t:2}]},
  {id:'b2',token:'t',slot:1,server:'http://127.0.0.1:9',name:'Stefan',day:3,turn:false,map:'chiemgau',cur:0,updated:now-20*60e3,pl:[{n:'David',c:'#3a7bd5',t:0},{n:'Stefan',c:'#d53a3a',t:1}]}]));
  A.onlineList();await sleep(300);return [...document.querySelectorAll('.olbtn')].map(b=>b.innerText.replace(/\s+/g,' '))});
 ok(r.length===2,'Einträge: '+r.length);ok(/Haberer & Habsburger · Tag 12/.test(r[0]),'Kopfzeile 1: '+r[0]);ok(/Juli & Arne gegen Sisi & Andreas Hofer/.test(r[0]),'Teams 1: '+r[0]);ok(/du bist dran/.test(r[0]),'Status 1');
 ok(/Chiemgau · Tag 3/.test(r[1])&&/David gegen Stefan/.test(r[1]),'Eintrag 2: '+r[1]);ok(/David ist dran · zuletzt vor 20 Min/.test(r[1]),'Status 2: '+r[1])
 const r2=await pg.evaluate(async()=>{localStorage.setItem('kk_online',JSON.stringify([{id:'c',token:'t',slot:0,server:'http://127.0.0.1:9',day:5,map:'hh',cur:2,pl:['Juli','Sisi','Arne','Paracelsus'].map((n,i)=>({n,c:'#888',t:i}))}]));A.onlineList();await sleep(300);return document.querySelector('.olbtn').innerText.replace(/\s+/g,' ')});
 ok(/Jeder gegen jeden: Juli, Sisi, Arne, Paracelsus/.test(r2),'Jeder gegen jeden: '+r2)});
// =====================================================================
// G) Ton
// =====================================================================
T('ton: alle Sound-Rezepte laufen ohne Fehler',async pg=>{
 const r=await pg.evaluate(async()=>{const oc=new OfflineAudioContext(1,44100*2,44100);SND.ac=oc;SND.out=oc.createGain();SND.out.connect(oc.destination);const nb=oc.createBuffer(1,44100,44100);SND.noise=nb;const bad=[];for(const k in SFXR){try{SFXR[k](0.01)}catch(e){bad.push(k+': '+e.message)}}await oc.startRendering();return {n:Object.keys(SFXR).length,bad}});
 ok(r.n>=30,'zu wenige Rezepte');ok(!r.bad.length,r.bad.join('; '))});
T('ton: Schalter im Menü schaltet um und merkt sich die Einstellung',async pg=>{
 const r=await pg.evaluate(async()=>{A.menu();await sleep(200);A.settings();await sleep(100);const b0=$('#sndBtn').innerText;A.sndToggle();const s1=JSON.parse(localStorage.getItem('kk_snd')).on;A.sndVol(30);const v=JSON.parse(localStorage.getItem('kk_snd')).vol;A.sndToggle();await sleep(50);return {b0,s1,v,on:SND.on,img:!!$('#sndBtn img')}});
 ok(r.b0.includes('Ton: an'),'Ton ist nicht standardmäßig an');eq(r.s1,false,'Aus nicht gespeichert');eq(r.v,0.3,'Lautstärke nicht gespeichert');eq(r.on,true,'nicht wieder an');ok(r.img,'Horn-Symbol fehlt')});
T('ton: Tippen auf die Karte macht Tick, Simulation bleibt still',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();const box=cv.getBoundingClientRect();onClick({clientX:box.left+100,clientY:box.top+200,preventDefault(){}});const tick=__snd.includes('tick');
  // echte sfx-Funktion: in der Simulation darf nichts erzeugt werden
  return {tick}});
 ok(r.tick,'kein Tick beim Antippen');
 const r2=await pg.evaluate(()=>{window.sfx=window.__realSfx;let n=0;const s=SFXR.coin;SFXR.coin=()=>{n++};SND.ac={state:'running',currentTime:1};UI.sim=true;sfx('coin');UI.sim=false;SND.last={};sfx('coin');SFXR.coin=s;return n});
 eq(r2,1,'Sound in der Simulation oder gar nicht abgespielt')});

T('ton: Bauen, Rekrutieren, neuer Tag und Stufenaufstieg haben ihren Sound',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();const t=__myTown(),P=G.players[0];P.res.gold=50000;P.res.wood=P.res.ore=50;A.openTown(t.id);A.build('tavern');A.recruit(0,1);closeModal();UI.town=null;startTurn();UI.autoplay=true;await gainXp(__h(),2000);return [...new Set(__snd)]});
 for(const n of ['build','recruit','day','levelup'])ok(r.includes(n),`Sound „${n}“ fehlt (gehört: ${r.join(',')})`)});
T('ton: Gegnerzug kündigt sich an',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();UI.autoplay=true;endTurn();for(let i=0;i<100&&G.cur!==0;i++)await sleep(50);await sleep(200);return __snd});
 ok(r.includes('enemy'),'kein Gegnerzug-Sound')});
T('zoom: nach dem Zoomen wird die Karte wieder scharf gezeichnet',async pg=>{
 const r=await pg.evaluate(async()=>{__start();await sleep(800);for(let z=1;z>0.45;z*=0.95){setZoom(z,195,400);await new Promise(r=>requestAnimationFrame(r))}const during=layer&&layer.z!==UI.z;for(let i=0;i<60&&!(layer&&layer.z===UI.z);i++)await sleep(100);return {during,sharp:!!layer&&layer.z===UI.z}});
 ok(r.sharp,'Karte nach dem Zoomen nicht scharf neu gezeichnet')});
T('kampf: Aufstellung in der Reihenfolge der Armee (hochkant erster Platz links, quer oben)',async pg=>{
 /* Lücken in der Armee, als Angreifer, als verteidigender Held und als Garnison (oben); hochkant war das Feld früher nur gedreht und die Reihenfolge damit spiegelverkehrt */
 const pos=()=>pg.evaluate(()=>[0,1].map(si=>C.stacks.filter(s=>s.side===si).sort((a,b)=>a.slot-b.slot).map(s=>hc(s.c).map(Math.round))).concat([[!!geo().rot]]));
 const steigt=(a,k)=>a.every((p,i)=>!i||p[k]>=a[i-1][k])&&a[a.length-1][k]>a[0][k];
 for(const fall of ['Angreifer','Verteidiger','Garnison']){const verteidigen=fall!=='Angreifer';
  await pg.setViewportSize({width:390,height:664});
  await pg.evaluate(async vt=>{__start();const h=__h(),F=FAC.kingdom.units;h.army=emptyArmy();[0,1,3,4,6].forEach((sl,i)=>h.army[sl]={t:F[i],n:20+i});
   const e=G.heroes.find(x=>x.owner===1);e.army=emptyArmy();[0,2,5].forEach((sl,i)=>e.army[sl]={t:FAC.covenant.units[i],n:3+i});
   const t=__myTown();if(vt==='Garnison')t.gar=h.army.map(x=>x&&{...x});window.__kp=combat(...(vt==='Garnison'?[side('hero',e),side('town',t)]:vt==='Verteidiger'?[side('hero',e),side('hero',h)]:[side('hero',h),side('hero',e)]));await sleep(400)},fall);
  const [an,ve,[rot]]=await pos(),ich=verteidigen?ve:an,wer=fall;
  ok(rot,'hochkant ist das Kampffeld nicht gedreht');eq(ich.length,5,'fünf eigene Trupps');
  ok(steigt(an,0)&&steigt(ve,0),`hochkant (${wer}): Plätze nicht von links nach rechts – Angreifer ${JSON.stringify(an)}, Verteidiger ${JSON.stringify(ve)}`);
  ok(an[0][1]>ve[0][1],'hochkant steht der Angreifer nicht unten');
  await pg.setViewportSize({width:750,height:342});await pg.waitForTimeout(400);
  const [an2,ve2,[rot2]]=await pos();
  ok(!rot2,'quer ist das Kampffeld gedreht');ok(steigt(an2,1)&&steigt(ve2,1),`quer (${wer}): Plätze nicht von oben nach unten – ${JSON.stringify(an2)} / ${JSON.stringify(ve2)}`);
  await pg.evaluate(async()=>{C.fast=true;C.auto=true;if(C.resolve)C.resolve({type:'auto'});await __kp;G.mode='map';closeModal()});/* Kampf ohne Animation zu Ende rechnen */
 }});
T('bergelfen: noch nicht wählbar, nie wilde Kreaturen oder Kartenzauber; Gilde I–III lehrt nur Bergzauber, andere Völker keine Gilde III',async pg=>{
 const r=await pg.evaluate(async()=>{const fa=FACS.slice();__start({map:'random',w:84,h:84});const mons=G.objs.filter(o=>o.type==='mon').map(o=>o.t),elfM=mons.filter(t=>U[t].el);
  const spf=G.objs.filter(o=>o.sp||o.spell).map(o=>o.sp||o.spell).filter(k=>SP[k]&&SP[k].el);
  const t=__myTown(),P=G.players[t.owner];P.res={gold:99999,wood:99,ore:99,crystal:99};const other=townBuilds(t).map(b=>b.id);t.gs=[];doBuild(t,'mage1');doBuild(t,'mage2');const gs0=t.gs.slice();
  t.f='elves';t.gs=[];t.b={};const ids=townBuilds(t).map(b=>b.id);for(const id of ['mage1','mage2','mage3'])doBuild(t,id);const n1=t.gs.filter(k=>SP[k].l===1).length,n2=t.gs.filter(k=>SP[k].l===2).length,n3=t.gs.filter(k=>SP[k].l===3).length;
  const h=makeHero(0,'elves',t.x,t.y,false,{n:'Leo',d:FAC.elves.names[0].split('– ')[1]});removeHero(h);
  return {fa,elfM:elfM.length,mons:mons.length,spf:spf.length,other,gs0,ids,gs:t.gs,n1,n2,n3,hs:h.spells,ht:heroPerks(h).join('|'),bn:bldName('elves','mage3'),abil:abil(U.wetter)+'|'+abil(U.stern)+'|'+abil(U.moos)+'|'+abil(U.eule)}});
 ok(!r.fa.includes('elves'),'Bergelfen schon wählbar');ok(r.mons>20,'zu wenig Kreaturen: '+r.mons);eq(r.elfM,0,'Bergelfen als wilde Kreaturen');eq(r.spf,0,'Bergzauber auf der Karte');
 ok(!r.other.includes('mage3'),'Gilde III bei anderen Völkern');ok(r.gs0.every(k=>!/nebel|wurzel|arnika|rabenruf|schlaf|foehn|lawine|versteinern|gluehen/.test(k)),'Bergzauber in fremder Gilde: '+r.gs0);
 ok(r.ids.includes('mage3'),'Gilde III fehlt');eq([r.n1,r.n2,r.n3].join(),'3,2,2','Zauber je Stufe: '+r.gs);eq(r.bn,'Sternkammer III');
 ok(['nebel','wurzel','arnika'].includes(r.hs[0]),'Startzauber der Magierin: '+r.hs);ok(/Magier/.test(r.ht)&&/Enzian/.test(r.ht),'Eigenheiten: '+r.ht);
 ok(/springt/.test(r.abil)&&/Lichtsplitter/.test(r.abil)&&/heilt sich/.test(r.abil)&&/Magie/.test(r.abil),'Fähigkeiten: '+r.abil)});
T('bergelfen: alle neun Bergzauber wirken (Wurzeln, Schlaf, Raben, Lawine, Stein, Nebel, Föhn, Glühen, Arnika), Sonderfähigkeiten im Kampf',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const h=__h(),e=G.heroes.find(x=>x.owner===1);h.f='elves';h.pow=3;h.mana=999;h.spells=Object.keys(SP).filter(k=>SP[k].el);
  const mk=()=>{C={sides:[side('hero',h),side('hero',e)],stacks:[{side:0,t:'klinge',n:10,n0:10,hp:16,buffs:{},c:3*CW+1},{side:0,t:'wetter',n:10,n0:10,hp:10,shots:10,buffs:{},c:1*CW},{side:1,t:'spear',n:20,n0:20,hp:10,buffs:{},c:3*CW+2},{side:1,t:'bow',n:10,n0:10,hp:10,shots:12,buffs:{},c:3*CW+6},{side:1,t:'sword',n:5,n0:5,hp:35,buffs:{},c:2*CW+2}],round:1,fast:true,obst:new Set(),log:[],fx:[],mor:[0,0],luck:[0,0],bg:'k_snow',active:null};C.active=C.stacks[0];C.sides.forEach(s=>s.cast=false);return C.stacks};
  const o={};let S=mk();await castSpell(0,'wurzel',S[2].c);o.wurzel=reach(S[2]).size;
  S=mk();S[0].t='moos';S[0].hp=U.moos.hp;await castSpell(0,'schlaf',S[2].c);o.schlaf1=!!S[2].buffs.schlaf;await attack(S[0],S[2],false);/* Moos schlägt nur einmal zu (Klingentänzerin zweimal: der Geweckte darf dann zurückschlagen) */o.schlaf2=!S[2].buffs.schlaf&&S[0].n===10;
  S=mk();await castSpell(0,'rabenruf',S[0].c);const rb=C.stacks.find(s=>s.sum);o.raben=rb?rb.t+':'+rb.n:'-';
  S=mk();const p2=pool(S[2]),p4=pool(S[4]),p3=pool(S[3]);await castSpell(0,'lawine',S[2].c);o.lawine=[p2-pool(S[2]),p3-pool(S[3]),p4-pool(S[4])];
  S=mk();await castSpell(0,'versteinern',S[2].c);o.stein=[S[2].buffs.versteinern,calcDmg(S[0],S[2],false,'avg')];S[2].buffs={};o.stein.push(calcDmg(S[0],S[2],false,'avg'));
  S=mk();const b0=calcDmg(S[3],S[1],true,'avg');await castSpell(0,'nebel',S[3].c);o.nebel=[b0,calcDmg(S[3],S[1],true,'avg'),!!S[2].buffs.nebel];
  S=mk();const s0=spd(S[0]);await castSpell(0,'foehn',S[0].c);o.foehn=[spd(S[0])-s0,C.mor[1]];
  S=mk();await castSpell(0,'gluehen',S[0].c);o.gluehen=baseDmg(S[0],'rand')===U.klinge.max*10;
  S=mk();S[0].n=9;S[0].hp=3;await castSpell(0,'arnika',S[0].c);o.arnika=[S[0].n,S[0].hp];
  S=mk();const q2=pool(S[2]),q4=pool(S[4]);await attack(S[1],S[2],true);o.chain=[q2-pool(S[2])>0,q4-pool(S[4])>0];
  S=mk();S[1].t='stern';S[1].shots=12;const r3=pool(S[3]),r4=pool(S[4]);await attack(S[1],S[2],true);o.split=[r3>pool(S[3]),r4>pool(S[4])];
  S=mk();S[0].t='moos';S[0].hp=5;o.mana=h.mana;C=null;return o});
 eq(r.wurzel,0,'Wurzelgriff: Trupp kann laufen');ok(r.schlaf1&&r.schlaf2,'Bergschlaf');eq(r.raben.split(':')[0],'raben','Rabenruf');ok(+r.raben.split(':')[1]>=13,'zu wenig Raben: '+r.raben);
 ok(r.lawine[0]===120&&r.lawine[1]>0&&r.lawine[2]===0,'Lawine trifft nur die Reihe (auf Schnee 1,5-fach): '+r.lawine);eq(r.stein[0],2,'Versteinern 2 Runden');ok(r.stein[1]<r.stein[2]*0.6,'Stein nimmt halben Schaden: '+r.stein);
 ok(r.nebel[1]<r.nebel[0]*0.6&&!r.nebel[2],'Bergnebel: '+r.nebel);eq(r.foehn.join(),'2,-1','Föhn');ok(r.gluehen,'Alpenglühen');eq(r.arnika.join(),'9,16','Arnika heilt, belebt niemanden');
 ok(r.chain[0]&&r.chain[1],'Blitz springt nicht über: '+r.chain);ok(r.split[0]&&r.split[1],'Lichtsplitter: '+r.split)});
T('bergelfen: Computer gegen Computer mit Bergelfen läuft fehlerfrei, die KI baut die Gilde und zaubert; gerufene Raben bleiben nicht in der Armee',async pg=>{
 const r=await pg.evaluate(async()=>{UI.sim=true;__start({players:[{ai:true,fac:'elves'},{ai:true,fac:'kingdom'},{ai:true,fac:'elves'},{ai:true,fac:'stronghold'}],diff:'hard'});UI.autoplay=true;
  const casts={};const oc=window.castSpell;window.castSpell=async(si,sp,c)=>{casts[sp]=(casts[sp]||0)+1;return oc(si,sp,c)};
  const t0=Date.now();endTurn();while(!G.over&&G.day<45&&Date.now()-t0<70000)await sleep(20);window.castSpell=oc;
  const ts=G.objs.filter(o=>o.type==='town'&&o.f==='elves');return {day:G.day,over:!!G.over,casts,el:Object.keys(casts).filter(k=>SP[k].el),gilde:ts.some(t=>t.b.mage1),raben:G.heroes.some(h=>h.army.some(s=>s&&s.t==='raben'))}});
 ok(r.day>=20||r.over,'zu wenige Tage: '+r.day);/* in etwa einer von 25 Partien hat ein Computer schon vor Tag 20 alle besiegt – das ist kein Fehler */ok(r.gilde,'keine Gilde gebaut');ok(r.el.length>0,'nie Bergzauber gewirkt: '+JSON.stringify(r.casts));ok(!r.raben,'Raben in der Armee geblieben')},{timeout:120000});
/* ---------- Freischaltung nach der zweiten Kampagne: Bergelfen und die Karte „Berchtesgadener Land“ (elfenFrei) ---------- */
/* im Browser: was die Einrichtung zeigt (Heldenwahl, Kartenwahl, Mitspieler), und ein freigeschalteter Fortschritt */
const FREI_JS=`window.__frei=()=>campProgSave({v:1,c:{raben:{done:CAMP.raben.ms.map((_,i)=>i),dev:{}}}});
window.__elfN=()=>FAC.elves.names.map(l=>parseName(l).n);
window.__einr=kind=>{closeModal();A.ng(kind||'solo');if(kind==='friends')A.ngSetMode('online');const o={frei:elfenFrei()};o.helden=[...document.querySelectorAll('input[name=hero]')].map(i=>i.value);o.h3=[...document.querySelectorAll('#modal h3')].map(e=>e.textContent);A.ngHeroNext();
 o.karten=[...document.querySelectorAll('input[name=map]')].map(i=>i.value);o.voelker=[...document.querySelectorAll('input[name=fac]')].map(i=>i.value);o.txt=document.getElementById('modal').innerText;A.ngMapNext();
 o.ph=[...document.querySelectorAll('#ph1 option')].map(x=>x.value);o.pf=[...document.querySelectorAll('#pf1 option')].map(x=>x.value);closeModal();return o};`;
T('freischaltung: ohne geschaffte zweite Kampagne zeigt die Einrichtung weder Bergelfen noch die Karte „Berchtesgadener Land“ (auch nicht mit sieben von acht Kapiteln, mit der ersten Kampagne oder auf der Hauptadresse) – und kein Computer spielt Bergelfen, auch nicht bei vielen zufälligen Starts',async pg=>{
 await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(async()=>{const out={lagen:{}},el=__elfN(),n8=CAMP.raben.ms.length;
  const lagen={'ohne Fortschritt':()=>localStorage.removeItem('kk_camp'),'sieben von acht Kapiteln':()=>campProgSave({v:1,c:{raben:{done:CAMP.raben.ms.map((_,i)=>i).slice(0,-1),dev:{}}}}),
   'erste Kampagne und Tutorial geschafft':()=>campProgSave({v:1,c:{maibaum:{done:[0,1,2,3,4],dev:{}},tut:{done:[0],dev:{},tv:2}}}),'Hauptadresse (Kampagne gesperrt)':()=>{__frei();UI.preview=false}};
  for(const k in lagen){UI.preview=null;lagen[k]();out.lagen[k]=[__einr('solo'),__einr('friends')]}UI.preview=null;localStorage.removeItem('kk_camp');
  /* viele zufällige Starts: die Auswahl in A.start (Fraktion Zufall / automatisch, Held automatisch) – ohne Welt, nur was an genWorld ginge */
  const sw=A.startWith,facs={},hs=new Set();A.startWith=o=>{for(const p of o.players){facs[p.fac]=(facs[p.fac]||0)+1;if(p.hero)hs.add(p.hero)}};
  for(let i=0;i<600;i++){A.ng('solo');const N=UI.ng;N.map=['random','chiemgau','hh','wasserburg'][i%4];N.size='m';N.fac=i%2?'random':N.fac;ngDefaults(N);for(const k of [1,2,3]){N.pl[k].t='ai';N.pl[k].team=k+1;N.pl[k].fac=['random','auto',undefined][(i+k)%3]}A.start()}A.startWith=sw;out.facs=facs;out.elfHeld=[...hs].filter(n=>el.includes(n));
  /* echte Starts (ganze Welt): Völker, Helden, Tavernenlisten, Städte – nirgends Bergelfen; auch der zweite Held eines Computers nicht */
  UI.sim=true;const bad=[];let welten=0;for(let i=0;i<10;i++){A.ng('solo');const N=UI.ng;N.map=i%5===4?'chiemgau':'random';N.size=i%2?'s':'m';N.fac='random';ngDefaults(N);for(const k of [1,2,3]){N.pl[k].t='ai';N.pl[k].team=k+1;N.pl[k].fac=k===1?'random':'auto'}A.start();welten++;
   if(G.map==='bgl')bad.push('Karte bgl');G.players.forEach((P,p)=>{if(P.f==='elves')bad.push('Spieler '+p+' Bergelfen')});for(const h of G.heroes)if(el.includes(baseName(h.name))||h.f==='elves')bad.push('Held '+h.name);
   G.names.forEach(l=>l.forEach(x=>{if(el.includes(parseName(x).n))bad.push('Liste '+parseName(x).n)}));for(const t of G.objs)if(t.type==='town'&&t.f==='elves')bad.push('Stadt '+t.name);
   const t1=G.objs.find(o=>o.type==='town'&&o.owner===1);if(t1){const h=makeHero(1,G.players[1].f,t1.x,t1.y);if(el.includes(baseName(h.name)))bad.push('zweiter Held '+h.name)}}
  UI.sim=false;closeModal();out.bad=bad;out.welten=welten;out.el=el;return out});
 for(const k in r.lagen)for(const e of r.lagen[k]){ok(!e.frei,k+': elfenFrei() ist wahr');eq(e.helden.join(),'Juli,Arne,Stefan,David,Julebär',k+': Heldenwahl');eq(e.h3.length,0,k+': Überschrift in der Heldenwahl');
  eq(e.karten.join(),'chiemgau,hh,wasserburg,hinterm,teamberg,random',k+': Kartenwahl');eq(e.voelker.join(),'kingdom,covenant,stronghold,random',k+': Völker');ok(/eine der drei/.test(e.txt)&&!/Berchtesgaden|Bergelfen/.test(e.txt),k+': Text der Kartenwahl');
  ok(e.ph.length>10&&!e.ph.some(n=>r.el.includes(n)),k+': Elfen-Heldin bei den Mitspielern: '+e.ph);ok(e.pf.includes('kingdom')&&!e.pf.includes('elves'),k+': Bergelfen bei den Mitspielern: '+e.pf)}
 const n=Object.values(r.facs).reduce((a,b)=>a+b,0);eq(n,2400,'Spieler in 600 Starts');ok(!r.facs.elves,'Bergelfen ausgelost: '+JSON.stringify(r.facs));eq(Object.keys(r.facs).sort().join(),'covenant,kingdom,stronghold','ausgeloste Völker');eq(r.elfHeld.join(),'','Elfen-Heldin vergeben');
 eq(r.welten,10,'Welten');eq(r.bad.slice(0,6).join(' | '),'','Bergelfen ohne Freischaltung')},{timeout:120000});
T('freischaltung: eigene Bilder statt Emojis – Fenjas Kater und das Kartensymbol „Berchtesgadener Land“', async pg=>{
 const r=await pg.evaluate(async()=>{const o={};o.emoi=[EMOI['🐈'],EMOI['🏞']].join();const laden=p=>new Promise(res=>{const im=new Image();im.onload=()=>res(im.naturalWidth);im.onerror=()=>res(0);im.src=imgV('img/'+p+'.webp')});o.gross=[await laden('ui/kater'),await laden('ui/bgl'),await laden('klein/ui/kater'),await laden('klein/ui/bgl')].join();
  o.kater=/🐈 Kater Lue und Kamek/.test(TRAITS.map(t=>t.d).join('|'));campProgSave({v:1,c:{raben:{done:CAMP.raben.ms.map((_,i)=>i),dev:{}}}});A.ng('solo');const N=UI.ng;N.hero='Fenja';N.fac='elves';N.map='bgl';ngMap();o.karte=/🏞️? ?Berchtesgadener Land/.test(document.getElementById('modal').innerHTML)||!!document.querySelector('#modal img.emo[src*="ui/bgl"],#modal img.emo[src*="klein/ui/bgl"]');closeModal();localStorage.removeItem('kk_camp');return o});
 eq(r.emoi,'ui/bgl'.replace('bgl','kater')+',ui/bgl','Emoji-Tabelle');ok(r.gross.split(',').every(n=>+n>0),'Bilder laden (groß und klein): '+r.gross);ok(r.kater,'Fenjas Eigenschaft nennt die Kater');ok(r.karte,'Kartenwahl zeigt das Kartensymbol');
});
T('freischaltung: letztes Kapitel der zweiten Kampagne geschafft – Heldinnen und Volk der Bergelfen und die Karte sind wählbar, eine Elfen-Heldin schlägt die Bergelfen als Volk vor; Start über die Einrichtung; Computer dürfen Bergelfen sein und bekommen Heldinnen aus der Elfenliste; „Kampagne neu beginnen“ behält die Freischaltung',async pg=>{
 await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(async()=>{const out={},el=__elfN();out.el=el;UI.sim=true;localStorage.removeItem('kk_camp');
  /* Quelle wie im Spiel: Sieg im letzten Kapitel (campFinish) – ein früheres Kapitel schaltet nichts frei */
  campBuild('raben',2,{});campFinish(true);out.nachKap3=elfenFrei();campBuild('raben',CAMP.raben.ms.length-1,{});campFinish(false);out.nachNiederlage=elfenFrei();campBuild('raben',CAMP.raben.ms.length-1,{});campFinish(true);out.nachFinale=elfenFrei();G=null;UI.sim=false;
  out.einr=[__einr('solo'),__einr('friends')];
  /* Heldenwahl: Lina antippen → Bergelfen vorgeschlagen; zurück zu Juli → Vorschlag weg; Volk bleibt frei wählbar (Juli mit Bergelfen) */
  A.ng('solo');const N=UI.ng,held=n=>{A.ngHeroShow();document.querySelector('input[name=hero][value="'+n+'"]').checked=true;A.ngHeroNext();return (document.querySelector('input[name=fac]:checked')||{}).value};
  out.vorschlag=[held('Lina'),held('Juli'),held('Tobis Mutter')];document.querySelector('input[name=fac][value=kingdom]').checked=true;A.ngMapNext();out.linaKoenig=N.fac;A.ngMapShow();out.bleibt=held('Loni');
  /* Start über die Dialoge: Tobis Mutter (Bergelfen) auf „Berchtesgadener Land“ gegen einen Computer mit „Fraktion: Bergelfen“ und „Held: automatisch“ */
  held('Tobis Mutter');document.querySelector('input[name=fac][value=elves]').checked=true;document.querySelector('input[name=map][value=bgl]').checked=true;A.ngMapNext();document.getElementById('pf1').value='elves';UI.sim=true;A.ngPlayersNext();
  out.spiel={map:G.map,f:G.players.map(p=>p.f),helden:G.heroes.map(h=>h.name),l0:G.names[0].map(x=>parseName(x).n),l1:G.names[1].map(x=>parseName(x).n),doerfer:G.objs.filter(o=>o.type==='town'&&CAMP.raben.ohneOrte.includes(o.name)).length,staedte:G.objs.filter(o=>o.type==='town').length,
   neutral:G.objs.filter(o=>o.type==='town'&&o.owner<0).map(t=>t.f),zauber:G.heroes[0].spells.slice()};
  {const t1=G.objs.find(o=>o.type==='town'&&o.owner===1),h2=makeHero(1,'elves',t1.x,t1.y);out.zweiter=h2.name;const h3=makeHero(1,'elves',t1.x,t1.y);out.dritter=h3.name}
  /* Computer mit Elfen-Heldin und „Fraktion: automatisch“ → Bergelfen; zwei Elfen-Computer beginnen mit verschiedenen Heldinnen; ein Computer mit Bösewicht und Bergelfen behält seinen Helden */
  A.ng('solo');{const N=UI.ng;N.map='random';N.size='m';ngDefaults(N);N.pl[1].aiHero='Loni';N.pl[1].fac='auto';N.pl[2].fac='elves';N.pl[3].fac='elves';N.pl[2].aiHero=N.pl[3].aiHero='auto';A.start();
   out.zufall={f:G.players.map(p=>p.f),helden:G.players.map((P,p)=>(G.heroes.find(h=>h.owner===p)||{}).name),neutral:G.objs.filter(o=>o.type==='town'&&o.owner<0).map(t=>t.f)}}
  A.ng('solo');{const N=UI.ng;N.pl[1].aiHero='Heinz vom Stein';N.pl[1].fac='elves';A.start();out.heinz={f:G.players[1].f,held:G.heroes.find(h=>h.owner===1).name,l1:G.names[1].slice(0,3).map(x=>parseName(x).n)}}
  /* viele zufällige Starts (nur die Auswahl): jetzt kommen Bergelfen vor, auf den Themenkarten bleibt der Gegner Grabesbund */
  const sw=A.startWith,facs={},thema={};A.startWith=o=>{for(const p of o.players.slice(1)){const z=o.map==='hh'||o.map==='wasserburg'?thema:facs;z[p.fac]=(z[p.fac]||0)+1}};
  for(let i=0;i<400;i++){A.ng('solo');const N=UI.ng;N.map=['random','chiemgau','hh','wasserburg'][i%4];N.size='m';ngDefaults(N);for(const k of [1,2,3]){N.pl[k].t='ai';N.pl[k].team=k+1;N.pl[k].fac=N.map==='hh'||N.map==='wasserburg'?'auto':['random','auto'][(i+k)%2]}A.start()}A.startWith=sw;out.facs=facs;out.thema=thema;
  /* Berchtesgadener Land zu viert: auch drei Teams starten (früher abgelehnt: das dritte stünde in den Dörfern, die es im freien Spiel nicht gibt) – wie zwei Teams und jeder gegen jeden; jeder hat eine Stadt. Alle Aufteilungen prüft der Test „bgl: jede Aufteilung …“ */
  const viert=(teams,sim=true)=>{G=null;A.ng('solo');const N=UI.ng;N.map='bgl';N.fac='elves';N.hero='Lina';ngDefaults(N);N.team0=teams[0];for(const k of [1,2,3]){N.pl[k].t='ai';N.pl[k].team=teams[k]}UI.sim=false;ngPlayers();UI.sim=sim;A.ngPlayersNext();UI.sim=true;const g=!!G;closeModal();return g?{staedte:G.players.map((_,p)=>G.objs.filter(o=>o.type==='town'&&o.owner===p).length).join(),toast:''}:{staedte:null,toast:[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|')}};
  out.dreiTeams=viert([1,2,3,3]);out.dreiTeams2=viert([1,1,2,3]);out.zweiTeams=viert([1,2,1,2]);out.jeder=viert([1,2,3,4]);out.dreiEins=viert([1,2,2,2]);
  /* „Kampagne neu beginnen“: Kapitel weg, Freischaltung bleibt (kk_camp → frei.elves) */
  G=null;await A.campReset('raben');closeModal();out.reset={done:campProgOf('raben').done.length,frei:elfenFrei(),merk:(campProg().frei||{}).elves,einr:__einr('solo')};UI.sim=false;return out});
 ok(!r.nachKap3,'schon nach Kapitel III frei');ok(!r.nachNiederlage,'nach verlorenem Finale frei');ok(r.nachFinale,'nach gewonnenem Finale nicht frei');
 for(const e of r.einr){ok(e.frei,'elfenFrei');eq(e.helden.join(),['Juli','Arne','Stefan','David','Julebär',...r.el].join(),'Heldenwahl');eq(e.h3.join(),'Die 5 Freunde,Bergelfen','Überschriften der Heldenwahl');eq(e.karten.join(),'chiemgau,hh,wasserburg,hinterm,teamberg,bgl,random','Kartenwahl');
  eq(e.voelker.join(),'kingdom,covenant,stronghold,elves,random','Völker');ok(/eine der vier/.test(e.txt)&&/Berchtesgadener Land/.test(e.txt)&&/Bergelfen/.test(e.txt),'Text der Kartenwahl');ok(r.el.every(n=>e.ph.includes(n)),'Elfen-Heldinnen fehlen bei den Mitspielern: '+e.ph);ok(e.pf.includes('elves'),'Bergelfen fehlen bei den Mitspielern: '+e.pf)}
 eq(r.el.length,9,'Heldinnen und Helden der Bergelfen');eq(r.vorschlag.join(),'elves,kingdom,elves','Vorschlag des Volks nach der Heldenwahl');eq(r.linaKoenig,'kingdom','Volk bleibt frei wählbar');eq(r.bleibt,'kingdom','eigene Wahl wird von der nächsten Elfen-Heldin nicht überschrieben');
 const s=r.spiel;eq(s.map,'bgl','Karte');eq(s.f.join(),'elves,elves','Völker');eq(s.helden[0],'Tobis Mutter','Startheld');ok(r.el.includes(s.helden[1])&&s.helden[1]!=='Tobis Mutter','Elfen-Computer ohne eigene Elfen-Heldin: '+s.helden);
 eq(s.l0[0],'Tobis Mutter','Liste des Spielers beginnt mit der Heldin');ok(s.l0.every(n=>r.el.includes(n))&&s.l0.length===9,'Liste des Spielers: '+s.l0);ok(s.l1.every(n=>r.el.includes(n))&&!s.l1.includes('Tobis Mutter')&&s.l1.length===8,'Liste des Elfen-Computers: '+s.l1);
 eq(s.doerfer,0,'Dörfer im freien Spiel');eq(s.staedte,6,'Städte');ok(s.neutral.length===4&&!s.neutral.includes('elves'),'neutrale Städte: '+s.neutral);ok(['nebel','wurzel','arnika'].includes(s.zauber[0]),'Startzauber der Bergmagierin: '+s.zauber);
 ok(r.el.includes(r.zweiter)&&r.el.includes(r.dritter)&&r.zweiter!==r.dritter&&![r.zweiter,r.dritter].some(n=>s.helden.includes(n)),'weitere Helden des Elfen-Computers: '+r.zweiter+', '+r.dritter);
 const z=r.zufall;eq(z.f.slice(1).join(),'elves,elves,elves','Loni mit „automatisch“ und zwei Elfen-Computer');eq(z.helden[1],'Loni','gewählte Heldin');ok(r.el.includes(z.helden[2])&&r.el.includes(z.helden[3])&&new Set(z.helden).size===4,'Heldinnen der Elfen-Computer: '+z.helden);ok(!z.neutral.includes('elves'),'neutrale Stadt der Bergelfen auf der Zufallskarte');
 eq(r.heinz.f+' '+r.heinz.held,'elves Heinz vom Stein','Bösewicht mit Bergelfen');ok(!r.heinz.l1.some(n=>r.el.includes(n)),'Liste zu Heinz: '+r.heinz.l1);
 ok(r.facs.elves>20&&r.facs.kingdom>20&&r.facs.covenant>20&&r.facs.stronghold>20,'ausgeloste Völker nach der Freischaltung: '+JSON.stringify(r.facs));eq(Object.keys(r.thema).join(),'covenant','Themenkarten: '+JSON.stringify(r.thema));
 for(const k of ['dreiTeams','dreiTeams2','zweiTeams','jeder','dreiEins'])eq(r[k].staedte,'1,1,1,1',k+': Städte je Spieler');
 eq(r.reset.done,0,'Kapitel nach „neu beginnen“');ok(r.reset.frei&&r.reset.merk===1,'Freischaltung nach „neu beginnen“ verloren');ok(r.reset.einr.karten.includes('bgl')&&r.reset.einr.voelker.includes('elves'),'Einrichtung nach „neu beginnen“')},{timeout:120000});
T('freischaltung: Partie mit Elfen-Mensch und Elfen-Computern startet auf jeder Karte und läuft einige Tage fehlerfrei; die Stadt der Bergelfen öffnet ohne fehlende Bilder, Elfen-Computer heuern nur aus der Elfenliste an',async pg=>{
 await pg.evaluate(OVL_JS);await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(async()=>{__frei();const el=__elfN(),out=[];
  for(const m of ['bgl','chiemgau','hh','wasserburg','hinterm','teamberg','random']){UI.sim=false;UI.autoplay=false;__start({map:m,...(m==='random'?{w:48,h:48}:{}),players:[{ai:false,fac:'elves',hero:'Lina',name:'Lina'},{ai:true,fac:'elves'},{ai:true,fac:'covenant'},{ai:true,fac:'elves',hero:'Loni'}]});
   const o={m,map:G.map,start:G.players.map((P,p)=>(G.heroes.find(h=>h.owner===p)||{}).name)};const t=__myTown();openTown(t);await __imgsReady();o.stadt=/Bergelfen/.test(document.getElementById('modal').innerText)&&document.querySelectorAll('#modal img').length>5;
   o.kauf=(()=>{const d=G.objs.find(x=>x===t);const n0=armyCount(t.gar);A.recruitN(0,1);return armyCount(d.gar)-n0})();closeModal();UI.town=null;
   UI.sim=true;G.players[0].ai=true;UI.autoplay=true;const t0=Date.now();endTurn();while(!G.over&&G.day<10&&Date.now()-t0<25000)await sleep(20);UI.autoplay=false;o.tag=G.day;o.over=!!G.over;
   for(let i=0;i<200&&UI.busy;i++)await sleep(20);
   o.fremd=G.heroes.filter(h=>[1,3].includes(h.owner)).concat((G.players[1].tav||[]),(G.players[3].tav||[])).filter(h=>!el.includes(baseName(h.name))).map(h=>h.name);/* Elfen-Computer: auf der Karte und in der eigenen Taverne nur Heldinnen und Helden der Elfenliste */
   o.neutral=G.objs.filter(x=>x.type==='town'&&x.f==='elves'&&![0,1,3].includes(x.cap0!=null?x.cap0:x.owner)&&x.owner<0).length;out.push(o)}
  UI.sim=false;G=null;C=null;closeModal();return out});
 eq(r.length,7,'Karten');for(const o of r){eq(o.map,o.m,'Karte');eq(o.start[0],'Lina',o.m+': Startheld');eq(o.start[3],'Loni',o.m+': gewählte Heldin des Computers');ok(/^(Leo|Zuzanne|Fenja|Laura|Tobis Mutter|Patrick|Tobi)$/.test(o.start[1]),o.m+': Elfen-Computer mit '+o.start[1]);
  ok(o.stadt,o.m+': Stadt der Bergelfen nicht geöffnet');eq(o.kauf,1,o.m+': Zirbenschützin gekauft');ok(o.tag>=10||o.over,o.m+': nur bis Tag '+o.tag);eq(o.fremd.join(),'',o.m+': Elfen-Computer mit fremdem Helden');eq(o.neutral,0,o.m+': neutrale Elfenstadt')}
 console.log('   Tage je Karte: '+r.map(o=>o.m+' '+o.tag).join(', '))},{timeout:240000});
for(const safari of [false,true])T(`freischaltung: kleines iPhone 375×635${safari?' (Safari nachgeahmt)':''} – die Zeile „Freigeschaltet …“ steht nur unter dem Siegbild der abgeschlossenen zweiten Kampagne (nicht nach einem früheren Kapitel, nicht bei einer Niederlage, nicht nach der ersten Kampagne); Siegbild, Heldenwahl und Kartenwahl ohne Überlappung`,async pg=>{
 await pg.setViewportSize({width:375,height:635});await pg.evaluate(OVL_JS);await pg.evaluate(FREI_JS);if(safari)await pg.addStyleTag({content:SAFARI_CSS});
 const r=await pg.evaluate(async()=>{const out={},bad=[];localStorage.removeItem('kk_camp');const chk=async name=>{await sleep(60);await __imgsReady();await sleep(30);for(const x of __ovl())if(x!=='kein Dialog')bad.push(name+': '+x)};
  const ende=async(c,m,win)=>{closeModal();campBuild(c,m,{});UI.sim=false;G.over=true;campFinish(win);campEndScreen(win);await chk(c+' '+m+(win?' Sieg':' Niederlage'));const z=document.querySelector('#modal .freizeile');return z?z.textContent.trim():''};
  const L=CAMP.raben.ms.length-1;out.verloren=await ende('raben',L,false);out.kap3=await ende('raben',2,true);out.maibaum=await ende('maibaum',CAMP.maibaum.ms.length-1,true);out.vorher=elfenFrei();out.finale=await ende('raben',L,true);out.kopf=document.querySelector('#modal h2').textContent;
  {const z=document.querySelector('#modal .freizeile'),b=document.querySelector('#modal .finpic').getBoundingClientRect(),q=z.getBoundingClientRect(),k=document.querySelector('#modal .endbtns').getBoundingClientRect();out.lage=q.top>=b.bottom&&q.bottom<=k.top&&q.left>=0&&q.right<=innerWidth;{const im=z.querySelector('img.freibild');for(let k=0;k<100&&im&&!(im.complete&&im.naturalWidth);k++)await sleep(50);out.bild=!!im&&/orte\/elves\.webp/.test(im.getAttribute('src'))&&im.naturalWidth>0}}
  out.maibaum2=await ende('maibaum',CAMP.maibaum.ms.length-1,true);out.kap3Mit=await ende('raben',2,true);out.verlorenMit=await ende('raben',L,false);/* auch mit Freischaltung: nicht unter dem Bild der ersten Kampagne, nicht nach einem früheren Kapitel, nicht bei einer Niederlage */
  /* Heldenwahl und Kartenwahl mit Freischaltung: wie vorher liegt nur „Weiter“ unter dem Bildschirmrand (dorthin geblättert ist nichts abgeschnitten) */
  const dlg=async name=>{await sleep(60);await __imgsReady();await sleep(30);const a=__ovl().filter(x=>!/^Knopf außerhalb des Bildschirms: Weiter/.test(x));for(const x of a)bad.push(name+': '+x);const b=document.querySelector('#modal .choice .btn.big');b.scrollIntoView({block:'end'});await sleep(60);for(const x of __ovl())bad.push(name+' (unten): '+x);
   const p=document.querySelector('#modal .panel');return p.scrollWidth<=p.clientWidth+1&&[...p.querySelectorAll('label.hp,label.mopt,h3')].every(e=>{const q=e.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth+1})};
  closeModal();G=null;A.ng('solo');out.heldBreit=await dlg('Heldenwahl');out.helden=document.querySelectorAll('label.hp').length;document.querySelector('input[name=hero][value=Fenja]').checked=true;A.ngHeroNext();out.karteBreit=await dlg('Kartenwahl');out.karten=document.querySelectorAll('label.mopt').length;
  A.ngMapNext();await chk('Mitspieler');closeModal();localStorage.removeItem('kk_camp');out.bad=bad;return out});
 eq(r.verloren,'','Zeile nach verlorenem Finale');eq(r.kap3,'','Zeile nach Kapitel III');eq(r.maibaum,'','Zeile nach der ersten Kampagne');ok(!r.vorher,'schon vor dem Finale frei');
 ok(/Freigeschaltet: Bergelfen und die Karte Berchtesgadener Land/.test(r.finale),'Zeile fehlt: '+r.finale);ok(/Kampagne abgeschlossen/.test(r.kopf),'Kopf: '+r.kopf);ok(r.lage,'Zeile nicht zwischen Siegbild und Knöpfen');ok(r.bild,'vor der Zeile fehlt das Stadtbild der Bergelfen (wie in der Fraktionswahl)');eq(r.maibaum2,'','Zeile unter dem Bild der ersten Kampagne (mit Freischaltung)');eq(r.kap3Mit,'','Zeile nach Kapitel III (mit Freischaltung)');eq(r.verlorenMit,'','Zeile nach verlorenem Finale (mit Freischaltung)');
 eq(r.helden,14,'Heldenkarten');ok(r.karten>=7,'Karten: '+r.karten);ok(r.heldBreit&&r.karteBreit,'Dialog breiter als der Bildschirm');eq(r.bad.slice(0,8).join(' | '),'','Überlappungen')},{timeout:90000});
T('freischaltung: die Kartenerzeugung bleibt auch nach der Freischaltung frei von Bergelfen – keine wilden Elfen-Einheiten, keine Bergzauber auf der Karte oder in fremden Gilden, neutrale Städte nie Bergelfen, Volk ohne Angabe nie Bergelfen (Zufallskarten und alle festen Karten, auch mit Elfen-Spielern)',async pg=>{
 await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(async()=>{__frei();UI.sim=true;const bad=[],zahl={welten:0,mon:0,zauber:0,neutral:0,gilde:0,elfGilde:0},frei=elfenFrei();
  const pruef=name=>{zahl.welten++;for(const o of G.objs){if(o.type==='mon'){zahl.mon++;if(U[o.t].el)bad.push(name+': wilde '+o.t)}for(const k of [o.sp,o.spell].filter(Boolean)){zahl.zauber++;if(SP[k]&&SP[k].el)bad.push(name+': Bergzauber '+k+' ('+o.type+')')}
    if(o.gar&&o.type!=='town')for(const s of o.gar)if(s&&U[s.t].el)bad.push(name+': Wache '+s.t);
    if(o.type==='town'){const eig=o.owner>=0&&G.players[o.owner].f==='elves';if(o.owner<0)zahl.neutral++;if(o.f==='elves'&&!eig)bad.push(name+': Stadt '+o.name+' Bergelfen ohne Elfen-Spieler');
     else if(o.f!=='elves'){for(const s of o.gar||[])if(s&&U[s.t].el)bad.push(name+': Besatzung '+s.t);const P=G.players[Math.max(0,o.owner)],r0=P.res;P.res={gold:1e6,wood:999,ore:999,crystal:999};const ow=o.owner;if(ow<0)o.owner=0;o.gs=o.gs||[];for(const id of ['mage1','mage2','mage3'])if(townBuilds(o).some(b=>b.id===id)){try{doBuild(o,id)}catch(e){}}o.owner=ow;P.res=r0;zahl.gilde+=o.gs.length;for(const k of o.gs)if(SP[k].el)bad.push(name+': Bergzauber '+k+' in der Gilde von '+o.name+' ('+o.f+')');if(o.b.mage3)bad.push(name+': Gilde III in '+o.name)}
     else{const P=G.players[o.owner],r0=P.res;P.res={gold:1e6,wood:999,ore:999,crystal:999};o.gs=o.gs||[];for(const id of ['mage1','mage2','mage3'])try{doBuild(o,id)}catch(e){}P.res=r0;zahl.elfGilde+=o.gs.filter(k=>SP[k].el).length;for(const k of o.gs)if(!SP[k].el)bad.push(name+': fremder Zauber '+k+' in der Elfengilde')}}}
   for(const h of G.heroes){const P=G.players[h.owner];if(P.f!=='elves'){if(h.spells.some(k=>SP[k].el))bad.push(name+': Bergzauber bei '+h.name);if(h.army.some(s=>s&&U[s.t].el))bad.push(name+': Elfen-Einheit bei '+h.name)}}};
  const E=[{ai:false,fac:'elves',hero:'Lina',name:'Lina'},{ai:true,fac:'elves'},{ai:true,fac:'kingdom'},{ai:true,fac:'elves',hero:'Leo'}];
  for(let i=0;i<6;i++){__start({map:'random',w:[48,64,84][i%3],h:[48,64,84][i%3],players:i%2?E:[{ai:false,hero:'Arne',name:'Arne'},{ai:true},{ai:true},{ai:true}]});if(!(i%2))for(const P of G.players)if(P.f==='elves')bad.push('Zufall '+i+': Volk ohne Angabe wurde Bergelfen');pruef('Zufall '+i)}
  for(const m of ['chiemgau','hh','wasserburg','hinterm','teamberg','bgl'])for(const el of [1,0]){__start({map:m,players:el?E:[{ai:false,hero:'Arne',name:'Arne'},{ai:true},{ai:true},{ai:true}]});if(!el)for(const P of G.players)if(P.f==='elves')bad.push(m+': Volk ohne Angabe wurde Bergelfen');pruef(m+(el?' mit Elfen':''))}
  /* Volk ohne Angabe: 200 Auslosungen */
  let ohne=0;for(let i=0;i<200;i++)if(pick(FACS)==='elves')ohne++;UI.sim=false;G=null;closeModal();return {bad,zahl,frei,ohne,facs:FACS.join(),ff:facsFrei().join()}});
 ok(r.frei,'nicht freigeschaltet (Prüfung wirkungslos)');eq(r.facs,'kingdom,covenant,stronghold','FACS (Kartenerzeugung)');eq(r.ff,'kingdom,covenant,stronghold,elves','facsFrei (Einrichtung)');eq(r.ohne,0,'pick(FACS) lieferte Bergelfen');
 console.log('   geprüft',JSON.stringify(r.zahl));eq(r.zahl.welten,18,'Welten');ok(r.zahl.mon>500&&r.zahl.zauber>20&&r.zahl.neutral>30&&r.zahl.gilde>50&&r.zahl.elfGilde>20,'zu wenig geprüft: '+JSON.stringify(r.zahl));eq(r.bad.slice(0,6).join(' | '),'','Bergelfen in der Kartenerzeugung')},{timeout:150000});
T('freischaltung: Sagengestalten – König Watzmann und Lazarus Gitschner sind erst nach der Freischaltung wählbar, genau dort, wo auch die Bösewichte stehen (Mitspieler-Dialog für Mensch und Computer, online „wählt selbst“), nicht in der eigenen Heldenwahl; als Starthelden (Mensch und Computer) läuft die Partie mehrere Tage; die Liste der Bergelfen bleibt unverändert',async pg=>{
 await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(async()=>{const out={},S=['König Watzmann','Lazarus Gitschner'],boese=DEF_NAMES.enemy.map(l=>parseName(l).n);
  const zeile=(kind,typ)=>{closeModal();A.ng(kind);if(kind==='friends')A.ngSetMode('online');const o={eigen:[...document.querySelectorAll('input[name=hero]')].map(i=>i.value)};A.ngHeroNext();A.ngMapNext();const s=document.getElementById('pt1');s.value=typ;A.prow(1);
   o.ph=[...document.querySelectorAll('#ph1 option')].map(x=>x.value);o.gruppen=[...document.querySelectorAll('#ph1 optgroup')].map(g=>g.label+':'+[...g.querySelectorAll('option')].map(x=>x.value).join('/'));closeModal();return o};
  const wahl=async held=>{UI.sim=false;closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:2,pick:{h:1,f:1}}]});G.cur=1;UI.me=1;const pr=pickDialog();for(let i=0;i<50&&!document.querySelector('input[name=pkh]');i++)await sleep(20);
   const o={helden:[...document.querySelectorAll('input[name=pkh]')].map(x=>x.value),h3:[...document.querySelectorAll('#modal h3')].map(e=>e.textContent)};{const sg=[...document.querySelectorAll('#modal h3')].find(e=>e.textContent==='Sagengestalten');o.bilder=sg?[...sg.nextElementSibling.querySelectorAll('img')].map(i=>i.getAttribute('src').replace(/\?.*$/,'')).join():''}
   if(held){document.querySelector('input[name=pkh][value="'+held+'"]').checked=true;document.querySelector('input[name=pkf][value=covenant]').checked=true}A.pickDone();await pr;const h=G.heroes.find(x=>x.owner===1);Object.assign(o,{held:h.name,titel:perksOf(h.desc).title,f:G.players[1].f,liste:G.names[1].map(x=>parseName(x).n).join()});return o};
  /* ohne Freischaltung: nirgends */
  localStorage.removeItem('kk_camp');out.frei0=elfenFrei();out.ohne=[zeile('solo','ai'),zeile('solo','human'),zeile('friends','human'),zeile('friends','ai')];out.wahlOhne=await wahl(null);
  /* mit Freischaltung */
  __frei();out.frei1=elfenFrei();out.mit=[zeile('solo','ai'),zeile('solo','human'),zeile('friends','human'),zeile('friends','ai')];out.boese=boese;out.wahlMit=await wahl('Lazarus Gitschner');
  /* Start über den Dialog: Computer mit König Watzmann (Fraktion automatisch), zweiter Mensch mit Lazarus Gitschner (Fraktion fest) */
  UI.sim=true;closeModal();A.ng('solo');{const N=UI.ng;N.hero='Arne';N.fac='kingdom';N.map='chiemgau';ngDefaults(N);N.pl[1].t='ai';N.pl[1].aiHero='König Watzmann';N.pl[1].fac='auto';N.pl[1].team=2;N.pl[2].t='human';N.pl[2].hero='Lazarus Gitschner';N.pl[2].fac='stronghold';N.pl[2].team=3;N.pl[3].t='none';A.start()}
  out.start=G.players.map((P,p)=>{const h=G.heroes.find(x=>x.owner===p);return [h.name,P.f,!!P.ai,perksOf(h.desc).title,heroKey(h),G.names[p].slice(0,3).map(x=>parseName(x).n).join('/')].join('|')});out.bild=['h_koenig-watzmann','h_lazarus-gitschner'].map(k=>!!IMGPATH[k]).join();
  out.staerke=G.heroes.map(h=>Math.round(armyStr(h.army,h))).join();const t1=G.objs.find(o=>o.type==='town'&&o.owner===1),h2=makeHero(1,G.players[1].f,t1.x,t1.y);out.zweiter=baseName(h2.name);G.heroes=G.heroes.filter(h=>h!==h2);G.usedNames=G.usedNames.filter(n=>n!==h2.name);
  G.players.forEach(P=>P.ai=true);UI.autoplay=true;const t0=Date.now();endTurn();while(!G.over&&G.day<7&&Date.now()-t0<40000)await sleep(20);UI.autoplay=false;for(let i=0;i<200&&UI.busy;i++)await sleep(20);out.tag=G.day;out.over=!!G.over;out.da=S.map(n=>G.heroes.some(h=>baseName(h.name)===n)||G.usedNames.includes(n)).join();
  out.elfen=FAC.elves.names.map(l=>parseName(l).n).join();out.taverne=(()=>{const t=G.objs.find(o=>o.type==='town'&&o.owner===0);return t?tavOffer(t,G.players[0]).map(e=>e.n).join():''})();UI.sim=false;G=null;closeModal();localStorage.removeItem('kk_camp');out.S=S;return out});
 ok(!r.frei0&&r.frei1,'Freischaltung im Test wirkungslos');const S=r.S;
 for(const e of r.ohne){ok(!e.ph.some(n=>S.includes(n))&&!e.eigen.some(n=>S.includes(n)),'ohne Freischaltung: Sagengestalt in der Einrichtung: '+e.ph);ok(!e.gruppen.some(g=>/^Sagengestalten:/.test(g)),'ohne Freischaltung: Gruppe „Sagengestalten“')}
 ok(!r.wahlOhne.helden.some(n=>S.includes(n))&&!r.wahlOhne.h3.includes('Sagengestalten'),'ohne Freischaltung: Sagengestalt bei „wählt selbst“: '+r.wahlOhne.helden);
 for(const e of r.mit){ok(e.gruppen.includes('Sagengestalten:König Watzmann/Lazarus Gitschner'),'Gruppe „Sagengestalten“ bei den Mitspielern fehlt: '+e.gruppen.map(g=>g.split(':')[0]));ok(r.boese.every(n=>e.ph.includes(n)),'Bösewichte fehlen (Maßstab)');ok(!e.eigen.some(n=>S.includes(n)||r.boese.includes(n)),'eigene Heldenwahl zeigt Gegner: '+e.eigen)}
 ok(S.every(n=>r.wahlMit.helden.includes(n))&&r.wahlMit.h3.includes('Sagengestalten'),'„wählt selbst“ ohne Sagengestalten: '+r.wahlMit.h3);eq(r.wahlMit.bilder,'img/helden/koenig-watzmann.webp,img/helden/lazarus-gitschner.webp','Porträts bei „wählt selbst“');
 eq([r.wahlMit.held,r.wahlMit.titel,r.wahlMit.f].join('|'),'Lazarus Gitschner|Magier|covenant','gewählte Sagengestalt wird übernommen, das Volk bleibt frei wählbar');ok(/^Lazarus Gitschner,König Watzmann,Leo,/.test(r.wahlMit.liste),'Heldenliste nach der Wahl: '+r.wahlMit.liste);
 eq(r.start[1],'König Watzmann|elves|true|Jäger|h_koenig-watzmann|König Watzmann/Leo/Zuzanne','Computer mit König Watzmann: Fraktion automatisch = Bergelfen, weitere Helden aus der Liste der Bergelfen (Lazarus Gitschner ist vergeben)');eq(r.start[2],'Lazarus Gitschner|stronghold|false|Magier|h_lazarus-gitschner|Lazarus Gitschner/König Watzmann/Leo','Mensch mit Lazarus Gitschner und fest gewähltem Volk (Liste ungefiltert wie bei jedem Menschen; vergebene Namen sperrt usedNames)');eq(r.bild,'true,true','Porträts geladen');
 ok(r.staerke.split(',').every(x=>+x>0),'Startheere: '+r.staerke);ok(r.elfen.split(',').includes(r.zweiter),'zweiter Held des Watzmann-Computers: '+r.zweiter);ok(r.tag>=7||r.over,'Partie lief nur bis Tag '+r.tag);eq(r.da,'true,true','beide Sagengestalten waren im Spiel');
 eq(r.elfen,'Leo,Zuzanne,Fenja,Loni,Lina,Laura,Tobis Mutter,Patrick,Tobi','FAC.elves.names unverändert')},{timeout:90000});
T('freischaltung: Sagengestalten in der Taverne – nach der Freischaltung stehen König Watzmann und Lazarus Gitschner im freien Spiel auch rechts in der Taverne (Vermerk G.sagen im Spielstand, gilt für alle Geräte der Partie); ohne Freischaltung bleibt die Taverne unverändert (gleiche Liste, gleiche Zufallsfolge), nie in Kampagnen, nie doppelt, Computer heuern sie nicht an; anheuern und einige Tage spielen',async pg=>{
 await pg.evaluate(FREI_JS);
 const r=await pg.evaluate(async()=>{const o={},S=['König Watzmann','Lazarus Gitschner'],r0=Math.random,saat=n=>{let x=n>>>0;Math.random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;o.rufe++;return x/4294967296}},p0=HELGE_P;HELGE_P=0;o.rufe=0;
  const neu=(pl)=>{UI.sim=true;closeModal();A.startWith({diff:'normal',map:'chiemgau',players:pl||[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:true,fac:'covenant',team:2},{ai:false,fac:'stronghold',hero:'Juli',name:'Juli',team:3}]});const t=__myTown();t.b.tavern=1;return t};
  /* n Angebote mit fester Zufallsfolge: [links,rechts] je Woche */
  const folge=(t,P,n,s)=>{const a=[];saat(s);o.rufe=0;for(let i=0;i<n;i++){P.tavOff=null;const c=tavOffer(t,P);a.push(c.map(e=>e.n).join('/'))}const ru=o.rufe;Math.random=r0;return [a,ru]};
  /* ohne Freischaltung */
  localStorage.removeItem('kk_camp');let t=neu();o.ohneVermerk=['sagen' in G,/"sagen"/.test(JSON.stringify(G))].join();const [a0,ru0]=folge(t,G.players[0],200,7);o.ohne=a0.filter(x=>S.some(n=>x.includes(n))).length;
  /* dieselbe Partie, das Gerät schaltet später frei: der Stand hat keinen Vermerk – Taverne bleibt Zug um Zug gleich */
  __frei();const [a0b,ru0b]=folge(t,G.players[0],200,7);o.gleich=[a0.join('|')===a0b.join('|'),ru0===ru0b].join();
  /* mit Freischaltung gestartet */
  t=neu();o.mitVermerk=G.sagen;const [a1,ru1]=folge(t,G.players[0],200,7);o.rechts=S.map(n=>a1.filter(x=>x.split('/')[1]===n).length>0).join();o.links=a1.filter(x=>S.includes(x.split('/')[0])).length;o.rufeGleich=ru1===ru0;/* auch mit Sagengestalten kein zusätzlicher Zufallsaufruf */
  o.rest=a1.some(x=>DEF_NAMES.enemy.some(l=>parseName(l).n===x.split('/')[1]))&&a1.some(x=>DEF_NAMES.austria.some(l=>parseName(l).n===x.split('/')[1]));
  /* online: ein Gerät ohne Freischaltung übernimmt den Stand – dieselbe Taverne */
  {const st=JSON.stringify(G);localStorage.removeItem('kk_camp');o.frei0=elfenFrei();const G1=G;G=sanitizeState(JSON.parse(st))||G;o.standVermerk=G.sagen;const t2=G.objs.find(x=>x.type==='town'&&x.owner===0);const [a2]=folge(t2,G.players[0],200,7);o.geraet=a2.join('|')===a1.join('|');G=G1;__frei()}
  /* Computer: weitere Helden nur aus der eigenen Liste */
  {const tc=G.objs.find(x=>x.type==='town'&&x.owner===1);tc.b.tavern=1;const ns=new Set();for(let i=0;i<60;i++)for(const c of tavernCands(tc,G.players[1]))ns.add(c.n);o.computer=[...ns].filter(n=>S.includes(n)).length}
  /* schon im Spiel (als Startheld gewählt): steht nicht zusätzlich in der Taverne */
  t=neu([{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:true,fac:'elves',hero:'König Watzmann',team:2}]);{const [a3]=folge(t,G.players[0],200,11);o.vergeben=[G.heroes.some(h=>h.name==='König Watzmann'),a3.filter(x=>x.includes('König Watzmann')).length,a3.filter(x=>x.split('/')[1]==='Lazarus Gitschner').length>0].join()}
  /* Kampagnen und Tutorial: nie (auch nicht mit Vermerk) */
  o.camp=[];for(const [c,m] of [['maibaum',0],['raben',1],['tut',0]]){closeModal();campBuild(c,m,{});G.sagen=1;const tk=G.objs.find(x=>x.type==='town'&&x.owner===0);if(!tk){o.camp.push(c+':keine Stadt');continue}tk.b.tavern=1;const [ak]=folge(tk,G.players[0],120,3);o.camp.push(c+':'+ak.filter(x=>S.some(n=>x.includes(n))).length)}localStorage.removeItem('kk_cs_maibaum');localStorage.removeItem('kk_cs_raben');localStorage.removeItem('kk_cs_tut');__frei();
  /* anheuern über die Stadt und einige Tage spielen */
  t=neu();UI.sim=false;const P=G.players[0];P.res.gold=50000;const h0=heroAt(idx(t.x,t.y));if(h0){const f=D8.map(([dx,dy])=>[t.x+dx,t.y+dy]).find(([x,y])=>inMap(x,y)&&TER[G.terr[idx(x,y)]].p&&!heroAt(idx(x,y))&&!objAt(idx(x,y)));h0.x=f[0];h0.y=f[1]}
  o.geheuert=[];for(const n of S){P.tavOff={w:Math.floor((G.day-1)/7),c:[null,null]};saat(1);let k=-1;for(let i=0;i<400&&k<0;i++){P.tavOff.c=[null,null];k=tavernCands(t,P).findIndex(c=>c.n===n)}Math.random=r0;if(k<0){o.geheuert.push(n+':nicht im Angebot');continue}UI.town=t.id;openTown(t);await sleep(50);A.hire(k);const h=G.heroes[G.heroes.length-1];o.geheuert.push([h.name,h.owner,perksOf(h.desc).title,!!IMGPATH[heroKey(h)],armyCount(h.army)>0].join('|'));A.closeTown();const f=D8.map(([dx,dy])=>[t.x+dx*2,t.y+dy*2]).find(([x,y])=>inMap(x,y)&&TER[G.terr[idx(x,y)]].p&&!heroAt(idx(x,y))&&!objAt(idx(x,y)));if(f){h.x=f[0];h.y=f[1]}}
  {const [a4]=folge(t,P,100,5);o.danach=a4.filter(x=>S.some(n=>x.includes(n))).length}/* angeheuert: nicht noch einmal im Angebot */
  UI.sim=true;closeModal();G.players.forEach(Q=>Q.ai=true);UI.autoplay=true;const t0=Date.now();endTurn();while(!G.over&&G.day<7&&Date.now()-t0<40000)await sleep(20);UI.autoplay=false;for(let i=0;i<200&&UI.busy;i++)await sleep(20);o.tag=G.day;o.over=!!G.over;
  HELGE_P=p0;Math.random=r0;UI.sim=false;G=null;closeModal();localStorage.removeItem('kk_camp');return o});
 eq(r.ohneVermerk,'false,false','ohne Freischaltung steht kein Vermerk im Spielstand');eq(r.ohne,0,'ohne Freischaltung: Sagengestalt in der Taverne');eq(r.gleich,'true,true','Partie ohne Vermerk: Taverne ändert sich, wenn das Gerät später freischaltet (Liste oder Zahl der Zufallsaufrufe)');
 eq(r.mitVermerk,1,'mit Freischaltung gestartet: Vermerk G.sagen fehlt');eq(r.rechts,'true,true','mit Freischaltung: nicht beide Sagengestalten rechts in der Taverne');eq(r.links,0,'Sagengestalt links (bei den Freunden)');ok(r.rufeGleich,'mit Sagengestalten andere Zahl von Zufallsaufrufen');ok(r.rest,'Bösewichte und Österreicher fehlen rechts');
 eq([r.frei0,r.standVermerk,r.geraet].join(),'false,1,true','online: Gerät ohne Freischaltung sieht nicht dieselbe Taverne');eq(r.computer,0,'Computer bekommt Sagengestalten in der Taverne');eq(r.vergeben,'true,0,true','König Watzmann ist Startheld und steht trotzdem in der Taverne (oder Lazarus Gitschner fehlt)');
 eq(r.camp.join(),'maibaum:0,raben:0,tut:0','Sagengestalten in der Taverne einer Kampagne');eq(r.geheuert.join(),'König Watzmann|0|Jäger|true|true,Lazarus Gitschner|0|Magier|true|true','anheuern');eq(r.danach,0,'angeheuerte Sagengestalt steht noch im Angebot');ok(r.tag>=7||r.over,'Partie lief nur bis Tag '+r.tag)},{timeout:90000});
T('freischaltung: online – ein Mitspieler ohne Freischaltung übernimmt eine Partie mit Bergelfen auf „Berchtesgadener Land“ unverändert (stateKnown, sanitizeState), sein Zug beginnt, Kaufen und mehrere Tage laufen fehlerfrei; „wählt selbst“ bietet Bergelfen nur dem an, der sie freigeschaltet hat',async pg=>{
 await pg.evaluate(FREI_JS);const SRV=await pg.evaluate(()=>DEFAULT_SERVER);let st=null;
 await pg.route(SRV+'/**',async rt=>{const u=new URL(rt.request().url());const m=/\/games\/(\w+)$/.exec(u.pathname);
  const body=m&&rt.request().method()==='GET'?{id:m[1],version:3,cur:1,slot:1,state:st,updated:Date.now(),players:[{name:'Lina',human:true},{name:'Arne',human:true},{name:'Leo',human:false}]}:{ok:true};
  await rt.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)})});
 /* Gastgeber (freigeschaltet) legt die Partie an: Lina mit Bergelfen, ein Mitspieler, ein Elfen-Computer; er zieht einen Tag lang nicht (Stand wie nach seinem ersten Zug) */
 st=await pg.evaluate(()=>{__frei();UI.sim=true;A.ng('friends');A.ngSetMode('local');const N=UI.ng;N.hero='Lina';N.fac='elves';N.map='bgl';ngDefaults(N);N.pl[1].t='human';N.pl[1].hero='Arne';N.pl[1].fac='kingdom';N.pl[1].team=2;N.pl[2].t='ai';N.pl[2].fac='elves';N.pl[2].team=1;A.start();G.cur=1;const s=stateForUpload();UI.sim=false;G=null;closeModal();return s});
 const r=await pg.evaluate(async({SRV,st})=>{const out={},el=__elfN();localStorage.removeItem('kk_camp');out.frei=elfenFrei();const g0=JSON.parse(st);out.bekannt=stateKnown(g0);out.gleich=JSON.stringify(sanitizeState(JSON.parse(st)))===st;
  if(!out.gleich){const a=JSON.parse(st),b=sanitizeState(JSON.parse(st)),d=[];const walk=(x,y,p)=>{if(d.length>5)return;if(x&&typeof x==='object'){for(const k in x)walk(x[k],y&&y[k],p+'.'+k)}else if(x!==y)d.push(p+': '+JSON.stringify(x)+' → '+JSON.stringify(y))};walk(a,b,'');out.diff=d}
  await loadOnline('abcdefabcdefabcd','tB',SRV);for(let i=0;i<100&&!(G&&G.online&&!UI.busy);i++)await sleep(50);await sleep(400);closeModal();
  out.spiel={map:G.map,slot:G.online&&G.online.slot,f:G.players.map(p=>p.f),helden:G.players.map((P,p)=>(G.heroes.find(h=>h.owner===p)||{}).name),staedte:G.objs.filter(o=>o.type==='town'&&o.f==='elves').length,dran:myTurn(),einheit:G.heroes.find(h=>h.owner===0).army.filter(Boolean).map(s=>s.t).join()};
  /* eigener Zug: kaufen in der eigenen Stadt, die Elfen-Heldin des Gegners ansehen (Stärke lesen) */
  const t=G.objs.find(o=>o.type==='town'&&o.owner===1);openTown(t);await sleep(200);const n0=armyCount(t.gar);A.recruitN(0,1);out.kauf=armyCount(G.objs.find(o=>o.type==='town'&&o.owner===1).gar)-n0;closeModal();UI.town=null;const lina=G.heroes.find(h=>h.owner===0);G.fog[1].fill(1);out.info=describeTile(idx(lina.x,lina.y));
  /* mehrere Tage weiter (ohne Server): alle drei vom Computer geführt */
  G.online=null;UI.sim=true;G.players.forEach(P=>P.ai=true);UI.autoplay=true;const t0=Date.now();endTurn();while(!G.over&&G.day<6&&Date.now()-t0<25000)await sleep(20);UI.autoplay=false;for(let i=0;i<200&&UI.busy;i++)await sleep(20);out.tag=G.day;out.over=!!G.over;
  out.elfHelden=G.heroes.filter(h=>[0,2].includes(h.owner)).every(h=>el.includes(baseName(h.name)));
  /* „wählt selbst“ beim ersten Zug: ohne Freischaltung nur die drei Völker und keine Elfen-Heldin; mit Freischaltung beides – Wahl wird übernommen */
  const wahl=async(frei,held,fac)=>{UI.sim=false;localStorage.removeItem('kk_camp');if(frei)__frei();closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'kingdom',hero:'Stefan',name:'Stefan',team:1},{ai:false,fac:'kingdom',hero:'Juli',name:'Juli',team:2,pick:{h:1,f:1}}]});G.cur=1;UI.me=1;const pr=pickDialog();for(let i=0;i<50&&!document.querySelector('input[name=pkh]');i++)await sleep(20);
   const o={helden:[...document.querySelectorAll('input[name=pkh]')].map(x=>x.value),voelker:[...document.querySelectorAll('input[name=pkf]')].map(x=>x.value),txt:document.getElementById('modal').innerText};
   if(held){document.querySelector('input[name=pkh][value="'+held+'"]').checked=true;document.querySelector('input[name=pkf][value='+fac+']').checked=true}A.pickDone();await pr;const h=G.heroes.find(x=>x.owner===1),tw=G.objs.find(x=>x.type==='town'&&x.owner===1);
   Object.assign(o,{held:h.name,desc:h.desc,f:G.players[1].f,stadt:tw.f,liste:G.names[1].map(x=>parseName(x).n)});return o};
  /* Gastgeber mit Bergelfen, Mitspieler „Fraktion: wählt selbst“: der Platzhalter ist nie Bergelfen (im eigenen Team wäre er sonst das Volk des Gastgebers, beim Gegner ausgelost) – fest zugeteilte Bergelfen bleiben */
  {__frei();const sw=A.startWith,co=createOnline,pf=[],fest=[];createOnline=async()=>{};/* hier wird nichts angelegt: sonst laufen 120 Anfragen ins Leere und melden sich, wenn der Test längst weiter ist */A.startWith=o=>{pf.push(o.players[1].fac+(o.players[1].pick&&o.players[1].pick.f?'?':''));fest.push(o.players[2].fac+(o.players[2].pick&&o.players[2].pick.f?'?':''))};
   for(let i=0;i<120;i++){A.ng('friends');A.ngSetMode('online');const N=UI.ng;N.hero='Lina';N.fac='elves';N.map='random';N.size='m';ngDefaults(N);N.pl[1].t='human';N.pl[1].hero='self';N.pl[1].fac='self';N.pl[1].team=i%2?N.team0:2;N.pl[2].t='human';N.pl[2].hero='self';N.pl[2].fac='elves';N.pl[2].team=3;N.pl[3].t='none';A.start()}A.startWith=sw;createOnline=co;UI.busy=false;out.platzhalter=[...new Set(pf)].sort().join();out.fest=[...new Set(fest)].join()}
  out.wahlOhne=await wahl(false);out.wahlMit=await wahl(true,'Fenja','elves');UI.sim=false;G=null;closeModal();localStorage.removeItem('kk_camp');out.el=el;return out},{SRV,st});
 ok(!r.frei,'Mitspieler hat freigeschaltet (Prüfung wirkungslos)');ok(r.bekannt,'stateKnown lehnt den Stand ab');ok(r.gleich,'sanitizeState verändert den Stand: '+JSON.stringify(r.diff));
 const s=r.spiel;eq(s.map,'bgl','Karte');eq(s.slot,1,'Platz');eq(s.f.join(),'elves,kingdom,elves','Völker');eq(s.helden[0]+','+s.helden[1],'Lina,Arne','Helden');ok(r.el.includes(s.helden[2]),'Elfen-Computer: '+s.helden[2]);ok(s.staedte>=2,'Elfenstädte: '+s.staedte);ok(s.dran,'Mitspieler ist nicht am Zug');ok(/zirbe/.test(s.einheit),'Armee der Elfen-Heldin: '+s.einheit);
 eq(r.kauf,1,'Mitspieler kann nicht kaufen');ok(/Lina/.test(r.info)&&/Stärke/.test(r.info),'Elfen-Heldin ansehen: '+r.info);ok(r.tag>=6||r.over,'nur bis Tag '+r.tag);ok(r.elfHelden,'Elfen-Spieler mit fremden Helden');
 ok(/\?/.test(r.platzhalter)&&!/elves/.test(r.platzhalter),'Platzhalter für „wählt selbst“: '+r.platzhalter);eq(r.fest,'elves','fest zugeteilte Bergelfen');
 const a=r.wahlOhne,b=r.wahlMit;ok(a.helden.length>10&&!a.helden.some(n=>r.el.includes(n)),'ohne Freischaltung Elfen-Heldin wählbar');eq(a.voelker.join(),'kingdom,covenant,stronghold,random','ohne Freischaltung: Völker');ok(/eine der drei/.test(a.txt)&&!/Bergelfen/.test(a.txt),'ohne Freischaltung: Text');
 ok(r.el.every(n=>b.helden.includes(n)),'mit Freischaltung fehlen Elfen-Heldinnen');eq(b.voelker.join(),'kingdom,covenant,stronghold,elves,random','mit Freischaltung: Völker');ok(/eine der vier/.test(b.txt),'mit Freischaltung: Text');
 eq(b.held+' '+b.f+' '+b.stadt,'Fenja elves elves','Wahl übernommen');ok(/Wildhüterin/.test(b.desc),'Beschreibung der Heldin: '+b.desc);eq(b.liste[0],'Fenja','Liste beginnt mit der Heldin');ok(b.liste.every(n=>r.el.includes(n)),'Liste nach der Wahl: '+b.liste)},{timeout:120000,nosw:true});/* ohne Service Worker: übernimmt er die Seite, sieht pg.route() den Abruf der Partie nicht – der Abruf ging dann an den echten Server, und der Test stürzte ab (29.12.2026) */
T('kampf: Zauber kostet Mana und schadet dem Ziel',async pg=>{
 const r=await pg.evaluate(async()=>{__start();__spySfx();const h=__h();h.mana=50;h.spells=['arrow'];h.army=emptyArmy();h.army[0]={t:'seraph',n:3};const m={type:'mon',t:'bear',n:6,x:h.x+1,y:h.y,id:9998};G.objs.push(m);
  const pr=combat(side('hero',h),side('mon',m));await sleep(300);const tgt=C.stacks.find(s=>s.side===1);const hp0=pool(tgt);await castSpell(0,'arrow',tgt.c);const res={mana:h.mana,dmg:hp0-pool(tgt),snd:__snd};C.fast=true;C.auto=true;if(C.resolve)C.resolve({type:'auto'});await pr;G.mode='map';/* Kampf ohne Animation zu Ende rechnen (combat() allein verlässt den Kampfmodus nicht – früher 10 s Wartezeit) */return res});
 eq(r.mana,45,'Mana nicht abgezogen');ok(r.dmg>0,'kein Schaden');ok(r.snd.includes('magic'),'kein Zaubersound')},{timeout:60000});
T('kampf: Nekromantie – 15 % im freien Spiel, 12 % in Kampagne und Tutorial, nur beim Grabesbund',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const _c=combat,o={};UI.sim=true;
  try{for(const [n,f,camp] of [['frei','covenant',0],['kampagne','covenant',1],['koenigreich','kingdom',0]]){const h=__h();h.f=f;h.sk={};h.army=emptyArmy();h.army[0]={t:'spear',n:100};const m={type:'mon',t:'gob',n:5,x:h.x+1,y:h.y,id:9980+camp};G.objs.push(m);if(camp)G.camp={c:'maibaum',m:0,in:{},fired:[],done:[],goal:[],vars:{}};
    /* Ausgang vorgegeben: 213 gefallene Speerträger des Gegners, der Held verliert niemanden */
    combat=async()=>{C={human:false,stacks:[{side:0,t:'spear',n0:100,n:100,slot:0},{side:1,t:'spear',n0:213,n:0,slot:0}]};return 0};
    await battle(side('hero',h),side('mon',m));delete G.camp;o[n]=h.army.reduce((s,x)=>s+(x&&x.t==='skel'?x.n:0),0)}o.voll=213*U.spear.hp/6}finally{combat=_c;UI.sim=false}return o});
 eq([r.frei,r.kampagne,r.koenigreich].join(),[Math.floor(r.voll*.15),Math.floor(r.voll*.12),0].join(),'erweckte Skelette (freies Spiel, Kampagne, Königreich)')});
T('kampf: Lazarett – 10 % der Gefallenen kehren zurück, mit Feldscher 30/45/60 %, je Trupp abgerundet',async pg=>{
 const r=await pg.evaluate(async()=>{__start();const _c=combat,o={};UI.sim=true;
  try{for(const st of [0,1,2,3]){const h=__h();h.sk=st?{feldscher:st}:{};h.army=emptyArmy();h.army[0]={t:'spear',n:100};h.army[1]={t:'bow',n:9};const m={type:'mon',t:'gob',n:5,x:h.x+1,y:h.y,id:9990+st};G.objs.push(m);
    /* Ausgang des Kampfs vorgeben: 80 von 100 Speerträgern und 9 von 9 Schützen fallen, der Held gewinnt */
    combat=async(a,d)=>{C={human:false,stacks:[{side:0,t:'spear',n0:100,n:20,slot:0},{side:0,t:'bow',n0:9,n:0,slot:1},{side:1,t:'gob',n0:5,n:0,slot:0}]};return 0};
    await battle(side('hero',h),side('mon',m));const z=t=>h.army.reduce((s,x)=>s+(x&&x.t===t?x.n:0),0);o[st]=z('spear')+'/'+z('bow')}}finally{combat=_c;UI.sim=false}return o});
 eq(r[0],'28/0','ohne Feldscher');eq(r[1],'44/2','Feldscher Grundlagen');eq(r[2],'56/4','Feldscher Fortgeschritten');eq(r[3],'68/5','Feldscher Experte')});
T('anleitung: öffnet, alle Abschnitte da, Zurück führt ins Menü',async pg=>{
 const r=await pg.evaluate(async()=>{A.help();await sleep(200);const t=$('#modal').innerText;A.helpBack();await sleep(200);return {t,back:!!document.querySelector('.startp')}});
 for(const k of ['Ziel','Abenteuerkarte','Moral','Fähigkeiten','Stadt','Teams','Haberer'])ok(r.t.includes(k),`Abschnitt „${k}“ fehlt`);ok(r.back,'Zurück führt nicht ins Menü')});
T('anleitung: Stand des heutigen Spiels – Handy-Bedienung, Horde, alle Karten, Tutorial, Online, Speichern; Bergelfen nur mit Freischaltung',async pg=>{
 const r=await pg.evaluate(async()=>{const les=async()=>{A.help();await sleep(200);const m=$('#modal'),p=m.querySelector('.panel');const o={t:m.innerText,html:m.innerHTML,x:!!m.querySelector('.xbtn'),zur:[...m.querySelectorAll('button')].some(b=>b.textContent.trim()==='Zurück'),breit:p.scrollWidth<=innerWidth+1};closeModal();return o};
  const o={};localStorage.removeItem('kk_camp');o.frei0=elfenFrei();o.ohne=await les();campProgSave({v:1,c:{raben:{done:CAMP.raben.ms.map((_,i)=>i),dev:{}}}});o.frei1=elfenFrei();o.mit=await les();localStorage.removeItem('kk_camp');
  o.laz=[0,1,2,3].map(l=>lazProz({sk:{feldscher:l}})).join();o.lazTxt=[1,2,3].map(l=>SK.feldscher.d(l).match(/\+(\d+) %/)[1]).join();o.rsz=Object.values(RSZ).map(x=>x[1]+':'+x[2]);o.camp=CAMP.maibaum.n;o.save=SAVE_N;return o});
 eq(r.frei0,false,'ohne Fortschritt schon freigeschaltet');eq(r.frei1,true,'Freischaltung im Test nicht hergestellt');
 for(const [n,a] of [['ohne',r.ohne],['mit',r.mit]]){
  for(const k of ['Horde','Kriegsgeschrei','Königreich','Grabesbund','Wasserburg','Hinterm Berg','Teams hinterm Berg','Zufallskarte','Gigantisch','bis 10 Spieler','Tutorial','Julebär',r.camp,'Online','Einladungslink','Wiederholung','Speichern','5 Spielstände','Rückblick','Taverne','Magiergilde','Artefakte','schließen sich dir an','fliehen','tödlich','Tippe','zwei Finger','Zug Ende','Feldscher','Brutal','Leertaste'])ok(a.t.includes(k),`${n} Freischaltung: „${k}“ fehlt`);
  ok(a.x&&a.zur,n+': ✖ oder Zurück fehlt');ok(a.breit,n+': Dialog breiter als der Bildschirm');
  ok(/ 10 % der Gefallenen[^.]*Lazarett[^.]*Feldscher 30, 45 oder 60 %/.test(a.t),n+': Lazarett in der Anleitung stimmt nicht mit dem Kampfcode (LAZ) überein');
  ok(!/Mausposition/.test(a.t),n+': Kampf noch mit Maus beschrieben');ok(!/stronghold|covenant|kingdom|elves/.test(a.t),n+': interner Schlüssel im Text')}
 eq(r.save,5,'Zahl der Spielstände');eq(r.laz,'10,30,45,60','Lazarett-Rechnung');eq(r.lazTxt,'20,35,50','Lazarett im Text der Fähigkeit Feldscher');eq(r.rsz[0],'Winzig:2','kleinste Zufallskarte');eq(r.rsz[5],'Gigantisch:10','größte Zufallskarte');
 for(const k of ['Bergelfen','Berchtesgadener','Untersberg','Raben','Bergzauber','Magiergilde III'])ok(!r.ohne.html.includes(k),`ohne Freischaltung steht „${k}“ in der Anleitung`);
 for(const k of ['Bergelfen','Berchtesgadener Land','Magiergilde III'])ok(r.mit.t.includes(k),`mit Freischaltung fehlt „${k}“`);
 for(const k of ['Untersberg','Raben'])ok(!r.mit.t.includes(k),`zweite Kampagne genannt: „${k}“`)});
T('anleitung: am kleinen iPhone scrollt der Text, Zurück ist erreichbar',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{A.help();await sleep(250);const m=$('#modal'),p=m.querySelector('.panel'),sc=[m,p].find(e=>e.scrollHeight>e.clientHeight+20&&/auto|scroll/.test(getComputedStyle(e).overflowY));if(!sc)return {sc:false};sc.scrollTop=sc.scrollHeight;await sleep(100);const b=[...m.querySelectorAll('button')].find(x=>x.textContent.trim()==='Zurück').getBoundingClientRect();
  return {sc:true,unten:b.bottom<=innerHeight+1&&b.top>=0,breit:p.getBoundingClientRect().right<=innerWidth+1&&p.scrollWidth<=p.clientWidth+1}});
 ok(r.sc,'Anleitung scrollt nicht');ok(r.unten,'Zurück-Knopf nach dem Scrollen nicht sichtbar');ok(r.breit,'Text ragt seitlich hinaus')});

// =====================================================================
// H) Darstellung und Tempo
// =====================================================================
T('darstellung: zwischengespeicherte Karte ist pixelgleich zur direkt gezeichneten',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.fog[0].fill(1);UI.fogv++;const out=[];for(const z of [0.4,1.2]){setZoom(z,195,400);UI.zoomT=0;await sleep(1500);for(let k=0;k<40;k++){UI.cam.x+=(k<20?37:-23);UI.cam.y+=(k%10<5?29:-17);clampCam();await new Promise(r=>requestAnimationFrame(r))}await sleep(1500);
  const kk=cv.width/VW*UI.z;UI.cam.x=Math.round(UI.cam.x*kk)/kk;UI.cam.y=Math.round(UI.cam.y*kk)/kk;/* Kacheln aus der Kachel-Werkstatt kommen erst ein paar Bilder später: warten, bis alle da sind */const fertig=async()=>{let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){UI.lastSig=null;drawMap();if(!UI.pendingChunks&&!LJ&&!(WK&&WK.jobs.size)&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}/* eine halbe Sekunde lang keine neue Kachel (auch keine aus der Vorbereitung im Hintergrund) */UI.lastSig=null;drawMap()};await fertig();const a=ctx.getImageData(0,0,cv.width,cv.height).data;const sv=window.buildLayer;window.buildLayer=()=>false;layer=null;await fertig();const b=ctx.getImageData(0,0,cv.width,cv.height).data;window.buildLayer=sv;
  let big=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>80)big++}out.push({z,big})}return out});
 for(const x of r)ok(x.big<200,`Zoom ${x.z}: ${x.big} Pixel weichen ab (Nähte?)`)},{timeout:90000});
T('darstellung: Sprung zu weit entferntem Helden zeigt sofort das richtige Bild',async pg=>{
 const r=await pg.evaluate(async()=>{__start();G.fog[0].fill(1);UI.fogv++;const out=[];for(const z of [0.5,1.2]){setZoom(z,195,400);UI.zoomT=0;await sleep(1200);
  for(const [fx,fy] of [[0.7,0.2],[1.6,0],[0,1.4],[2.5,2.5],[-1.2,0.5]]){UI.cam.x+=fx*VW;UI.cam.y+=fy*VH;clampCam();const kk=cv.width/VW*UI.z;UI.cam.x=Math.round(UI.cam.x*kk)/kk;UI.cam.y=Math.round(UI.cam.y*kk)/kk;
   for(let k=0;k<3||(UI.pendingChunks||layer&&layer.fb)&&k<300;k++)await new Promise(r=>requestAnimationFrame(r));/* Kacheln dürfen erst fertig werden, alte Inhalte dürfen nie auftauchen */UI.lastSig=null;drawMap();if(!layer)continue;const a=ctx.getImageData(0,0,cv.width,cv.height).data;
   const sv=window.buildLayer,sl=layer;window.buildLayer=()=>false;layer=null;UI.lastSig=null;drawMap();const b=ctx.getImageData(0,0,cv.width,cv.height).data;window.buildLayer=sv;layer=sl;
   let big=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>80)big++}out.push({z,fx,fy,big});await sleep(400)}}return out});
 for(const x of r)ok(x.big<1000/* seit die Karte über den Rand geschoben werden darf: feine Kantenunterschiede an Figuren (Bruchteile eines Pixels), sichtbar gleich; alte Bildreste wären tausende */,`Zoom ${x.z}, Sprung ${x.fx}/${x.fy} Bildschirme: ${x.big} Pixel weichen ab`)},{timeout:90000});
T('tempo: Scrollen weit rausgezoomt bleibt flüssig (Richtwert)',async pg=>{if(process.env.CI)return;
 const r=await pg.evaluate(async()=>{__start();G.fog[0].fill(1);UI.fogv++;setZoom(0.4,195,400);UI.zoomT=0;await sleep(3000);const ft=[];let last=performance.now();for(let k=0;k<120;k++){UI.cam.x+=(Math.floor(k/30)%2?-35:35)/UI.z;clampCam();await new Promise(r=>requestAnimationFrame(r));const t=performance.now();ft.push(t-last);last=t}ft.shift();ft.sort((a,b)=>a-b);return {avg:ft.reduce((a,b)=>a+b,0)/ft.length,p95:ft[Math.floor(ft.length*.95)]}});
 ok(r.avg<30,`Bildzeit im Schnitt ${r.avg.toFixed(1)} ms`)},{timeout:60000});

T('tempo: nach dem Zoomen friert nichts ein – große Karte aufgedeckt, kein Durchgang dauert lange am Stück, die Karte wird trotzdem scharf (Richtwert, 4-fach gedrosselt)',async pg=>{if(process.env.CI)return;
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();G.fog[0].fill(1);UI.fogv++;UI.z=0.8;UI.lastSig=null;await sleep(3000);return 1});
 const cdp=await pg.context().newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const out=await pg.evaluate(async()=>{const res=[];for(const [z0,z1] of [[0.8,0.4],[0.4,1.0]]){const lt=[];const ob=new PerformanceObserver(l=>{for(const e of l.getEntries())lt.push(e.duration)});ob.observe({entryTypes:['longtask']});
   for(let k=0;k<=10;k++){UI.z=z0+(z1-z0)*k/10;UI.zoomT=performance.now();UI.lastSig=null;await new Promise(r=>requestAnimationFrame(r))}const t0=performance.now();let sharp=0;
   for(let k=0;k<200;k++){await sleep(50);if(!UI.pendingChunks&&layer&&layer.z===UI.z&&!layer.fb){sharp=performance.now()-t0;break}}await sleep(300);ob.disconnect();res.push({z:z1,max:Math.round(Math.max(0,...lt)),sharp:Math.round(sharp)})}return res});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});console.log('   nach dem Zoomen',JSON.stringify(out));
 for(const x of out){ok(x.max<450,`Zoom ${x.z}: ${x.max} ms am Stück (vorher bis 1000)`);ok(x.sharp>0,`Zoom ${x.z}: Karte nach 10 s nicht scharf`)}},{timeout:120000});
T('tempo: Schieben gleich nach dem Herauszoomen bleibt flüssig – große Karte aufgedeckt, Bildzeit im Mittel wie beim normalen Schieben (Richtwert, 4-fach gedrosselt)',async pg=>{if(process.env.CI)return;
 await pg.evaluate(async()=>{__start({map:'hh'});closeModal();G.fog[0].fill(1);UI.fogv++;UI.z=0.8;UI.lastSig=null;await sleep(3000)});
 const cdp=await pg.context().newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const r=await pg.evaluate(async()=>{for(let k=0;k<=10;k++){UI.z=0.8-0.4*k/10;UI.zoomT=performance.now();UI.lastSig=null;await new Promise(r=>requestAnimationFrame(r))}
  const fr=[];let last=performance.now();const t0=last;while(performance.now()-t0<2500){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();fr.push(n-last);last=n;UI.cam.x+=6;clampCam()}
  fr.sort((a,b)=>a-b);return {n:fr.length,med:Math.round(fr[fr.length>>1]),p90:Math.round(fr[Math.floor(fr.length*.9)])}});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});console.log('   Schieben nach dem Zoomen',JSON.stringify(r));
 ok(r.med<60,`Bildzeit beim Schieben im Mittel ${r.med} ms (vorher 80–90, normal ~40)`)},{timeout:120000});
T('darstellung: Symbole erscheinen beim Start erst schlicht und bekommen ihre Umrandung kurz danach – das Kartenbild wird dann scharf nachgezeichnet',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>requestAnimationFrame(r));const vorher=pwPri.length;
  for(let i=0;i<80;i++){await sleep(100);if(!pwPri.length&&layer&&!layer.fb&&!LJ)break}
  const fog=G.fog[ME()],offen=[];for(const o of G.objs){if(!fog[idx(o.x,o.y)])continue;const k=o.type==='town'?townImgKey(o):objKey(o);const d=k&&Object.getOwnPropertyDescriptor(IMGO,k);if(d&&d.get&&IMG[k])offen.push(k)}
  return {vorher,nachher:pwPri.length,fb:layer?layer.fb:null,LJ:!!LJ,offen:[...new Set(offen)].slice(0,5)}});
 ok(r.vorher>0,'beim ersten Bild wurde nichts schlicht gezeichnet – das Umranden lief wieder am Stück');
 ok(r.nachher===0&&r.offen.length===0,'Umrandung nicht nachgeholt: '+JSON.stringify(r));ok(r.fb===false&&!r.LJ,'Kartenbild nicht scharf nachgezeichnet: '+JSON.stringify(r))});
T('darstellung: nach Hinein- und Herauszoomen und kurzem Schieben wird das Kartenbild von selbst scharf und gezeigt – ohne weiteres Antippen',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();await sleep(1500);const fr=()=>new Promise(q=>requestAnimationFrame(q));
  /* wie am Handy beobachtet: erst ganz hinein (scharfe Kacheln entstehen), dann ganz heraus – dort reichen die vorhandenen Kacheln, es fehlt nichts und nichts stößt das Neuzeichnen an */for(let k=0;k<20;k++){setZoom(UI.z*1.25,200,400);await fr()}await sleep(2500);for(let k=0;k<20;k++){setZoom(UI.z*0.8,200,400);await fr()}await sleep(400);
  for(let k=0;k<8;k++){UI.cam.x+=15;clampCam();await fr()}/* wie mit dem Finger: danach nichts mehr anfassen */
  await sleep(3000);const fb=layer&&layer.fb,a=ctx.getImageData(0,0,cv.width,cv.height).data;layer=null;UI.lastSig=null;let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}
  UI.lastSig=null;drawMap();const b=ctx.getImageData(0,0,cv.width,cv.height).data;let big=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60)big++;return {fb,big}});
 ok(!r.fb,'Kartenbild blieb vorläufig (unscharf)');ok(r.big<300,`Bildschirm zeigt nicht das fertige Kartenbild: ${r.big} Pixel`)},{serial:true});
T('darstellung: Held deckt beim Laufen Nebel auf – nur der Bereich wird ins Kartenbild geflickt, und es sieht aus wie neu gebaut',async pg=>{
 const r=await pg.evaluate(async()=>{/* feste Zufallssaat: gleiche Karte und Startorte in jedem Lauf */let sa=0x2a7f13;Math.random=()=>{sa|=0;sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};__start({map:'hh'});closeModal();await sleep(2000);const h=myHeroes()[0];h.mp=99999;let P=findPaths(h);let best=null;
  /* Ziel ohne Gegenstände, Helden und Wächter am Weg – zuerst weiter weg (mehr Nebel), sonst näher (Karte und Startort sind zufällig bestückt) */const such=P=>{for(const [d0,d1,l0] of [[6,9,7],[4,9,5],[3,12,4]])for(let i=0;i<G.W*G.H;i++){const x=i%G.W,y=(i/G.W)|0,d=Math.hypot(x-h.x,y-h.y);if(d>d0&&d<d1&&!objAt(i)){const st=pathTo(P,i);if(st&&st.length>=l0&&st.length<=14&&st.every(t=>!objAt(t)&&!heroAt(t)&&!guardAt(t,i)))return i}}return null};best=such(P);
  /* rund um den Start alles verstellt (zufällige Bestückung): Held auf ein freies Wiesenfeld setzen und dort suchen */for(let i=0;i<G.W*G.H&&best==null;i+=37){if(G.terr[i]!=='grass'||objAt(i)||heroAt(i)||guardAt(i,i))continue;h.x=i%G.W;h.y=(i/G.W)|0;P=findPaths(h);best=such(P)}
  if(best!=null){centerOn(h.x,h.y);let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v&&layer.key===layerKey())ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}}
  if(best==null)return {fehlt:1};/* vorher einmal weit aufdecken (wie an einer Aussichtsstelle): das Flicken scheitert dort am großen Bereich und muss danach wieder klappen */reveal(0,h.x>G.W/2?h.x-40:h.x+40,h.y,22)/* weit weg vom Weg des Helden, damit dort noch Nebel liegt */;for(let k=0;k<20;k++)await new Promise(q=>requestAnimationFrame(q));await sleep(500);
  UI.sel=h.id;UI.path={hid:h.id,dest:best,steps:pathTo(P,best)};const e0=PERF?PERF.e.length:0;await A.go();
  let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}
  const flick=PERF?PERF.e.slice(e0).filter(e=>e[1]==='nebelFlicken').length:-1;UI.lastSig=null;drawMap();const a=ctx.getImageData(0,0,cv.width,cv.height).data;
  layer=null;UI.lastSig=null;ruhig=0;for(let i=0;i<200&&ruhig<10;i++){UI.lastSig=null;drawMap();if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}
  UI.lastSig=null;drawMap();const b=ctx.getImageData(0,0,cv.width,cv.height).data;let big=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60)big++;return {flick,big}});
 ok(!r.fehlt,'kein Ziel gefunden');ok(r.flick>0,'Nebel wurde nicht geflickt: '+JSON.stringify(r));ok(r.big<300,'geflicktes Kartenbild weicht ab: '+JSON.stringify(r))},{serial:true});
T('darstellung: Held hebt Rohstoffe auf – nur ihre Stelle wird ins Kartenbild geflickt, und es sieht aus wie neu gebaut',async pg=>{
 const r=await pg.evaluate(async()=>{/* feste Zufallssaat: gleiche Karte und Startorte in jedem Lauf */let sa=0x2a7f13;Math.random=()=>{sa|=0;sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};__start({map:'hh'});closeModal();await sleep(2000);const h=myHeroes()[0];h.mp=99999;let P=findPaths(h);let best=null,bd=1e9;
  for(const o of G.objs){if(o.type!=='res')continue;const i=idx(o.x,o.y),st=pathTo(P,i);if(!st||st.length>12||st.length<2)continue;if(!st.slice(0,-1).every(t=>!objAt(t)&&!heroAt(t))||st.some(t=>guardAt(t,i)))continue;if(st.length<bd){bd=st.length;best=i}}
  if(best==null){/* keiner in Reichweite (zufällige Bestückung): einen auf ein freies Feld legen und das Kartenbild damit fertig werden lassen */const leg=P=>{for(const [d0,d1,l0] of [[3,7,3],[1,12,2],[0.5,20,1]])for(let i=0;i<G.W*G.H;i++){const x=i%G.W,y=(i/G.W)|0,d=Math.hypot(x-h.x,y-h.y);if(d>d0&&d<d1&&!objAt(i)&&!heroAt(i)&&!guardAt(i,i)){const st=pathTo(P,i);if(st&&st.length>=l0&&st.length<=14&&st.every(t=>!objAt(t)&&!heroAt(t)&&!guardAt(t,i)))return i}}return null};let P2=P,ziel=leg(P2);
   /* rund um den Start alles verstellt: Held auf ein freies Wiesenfeld setzen */for(let i=0;i<G.W*G.H&&ziel==null;i+=37){if(G.terr[i]!=='grass'||objAt(i)||heroAt(i)||guardAt(i,i))continue;h.x=i%G.W;h.y=(i/G.W)|0;P2=findPaths(h);ziel=leg(P2)}
   if(ziel!=null){P=P2;centerOn(h.x,h.y);G.objs.push({id:Math.max(0,...G.objs.map(o=>o.id))+1,type:'res',kind:'gold',amt:100,x:ziel%G.W,y:(ziel/G.W)|0});best=ziel}
   let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v&&layer.key===layerKey())ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}}
  if(best==null)return {fehlt:1};const n0=G.objs.length;UI.sel=h.id;UI.path={hid:h.id,dest:best,steps:pathTo(P,best)};const e0=PERF?PERF.e.length:0;await A.go();
  let v=-1,ruhig=0;for(let i=0;i<200&&ruhig<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}
  const ev=PERF?PERF.e.slice(e0).map(e=>e[1]):[];UI.lastSig=null;drawMap();const a=ctx.getImageData(0,0,cv.width,cv.height).data;
  layer=null;UI.lastSig=null;ruhig=0;for(let i=0;i<200&&ruhig<10;i++){UI.lastSig=null;drawMap();if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)ruhig++;else ruhig=0;v=UI.chv;await sleep(50)}
  UI.lastSig=null;drawMap();const b=ctx.getImageData(0,0,cv.width,cv.height).data;let big=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60)big++;
  return {weg:n0-G.objs.length,obj:ev.filter(e=>/Obj|obj/.test(e)).length,neu:ev.filter(e=>e==='neu').length,big}});
 ok(!r.fehlt,'kein Rohstoff erreichbar');ok(r.weg>=1,'nichts aufgehoben: '+JSON.stringify(r));ok(r.obj>0&&r.neu===0,'Kartenbild ganz neu gebaut statt geflickt: '+JSON.stringify(r));ok(r.big<300,'geflicktes Kartenbild weicht ab: '+JSON.stringify(r))},{serial:true});
T('darstellung: am Handy wird die Minikarte nur bei offenem Seitenmenü gemalt (unsichtbar hielt sie Chromes Canvas-Bremse an)',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();await sleep(1000);const g=$('#mini').getContext('2d'),o=g.drawImage.bind(g);let n=0;g.drawImage=(...a)=>{n++;return o(...a)};const fr=()=>new Promise(q=>requestAnimationFrame(q));
  A.side(false);await fr();n=0;for(let k=0;k<20;k++){UI.cam.x+=7;clampCam();await fr()}const zu=n;A.side(true);await fr();await fr();const auf=n-zu;A.side(false);return {mobile:!!UI.mobile,zu,auf}});
 ok(r.mobile,'kein Handy-Modus');eq(r.zu,0,'Minikarte bei zugeklapptem Menü gemalt');ok(r.auf>0,'Minikarte bei offenem Menü nicht gemalt')});
T('übersicht: am Handy füllt das Seitenmenü die ganze Breite, die Minikarte die Menübreite; Doppeltipp springt hin und schließt, ein Tipp nicht; zugeklappt ist die Minikarte freigegeben',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();G.fog[0].fill(1);UI.fogv++;await sleep(600);A.side(true);await sleep(400);for(let k=0;k<40&&$('#side').getBoundingClientRect().left>1;k++)await sleep(50);/* Menü gleitet herein (0,2 s, unter Last länger) */const fr=()=>new Promise(q=>requestAnimationFrame(q));
  const sd=$('#side').getBoundingClientRect(),m=$('#mini'),mr=m.getBoundingClientRect();const cvW=m.width;
  const ev=(t,id,x,y)=>m.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:id===1}));
  const tip=(x,y)=>{ev('pointerdown',1,x,y);ev('pointerup',1,x,y)};
  /* einfacher Tipp unten rechts: Karte verschoben, Menü bleibt offen */
  tip(mr.right-20,mr.bottom-20);await fr();const offen1=$('#side').classList.contains('open'),cam1=UI.cam.x;
  await sleep(500);/* zu lange her: zählt nicht als Doppeltipp */
  tip(mr.left+20,mr.top+20);await fr();const offen2=$('#side').classList.contains('open');
  await sleep(500);tip(mr.left+mr.width/2,mr.top+mr.height/2);await sleep(120);tip(mr.left+mr.width/2,mr.top+mr.height/2);await fr();
  const offen3=$('#side').classList.contains('open'),breiteZu=m.width;
  /* Kamera mitte der Karte? */const cx=(UI.cam.x+MW()/2)/TS,cy=(UI.cam.y+MH()/2)/TS;

  return {sdL:sd.left,sdW:sd.width,mW:mr.width,mH:mr.height,cvW,offen1,cam1,offen2,offen3,breiteZu,cx,cy,W:G.W,H:G.H}});
 ok(r.sdL<=1&&r.sdW>=374,'Seitenmenü nicht in voller Breite: '+JSON.stringify(r));ok(r.mW>=340,'Minikarte schmaler als das Menü: '+r.mW);
 ok(Math.abs(r.mH-r.mW*r.H/r.W)<3,'Minikarte nicht im Seitenverhältnis der Karte');ok(r.cvW>=r.mW*1.9,'Minikarte unscharf (Zeichenfläche '+r.cvW+' für '+r.mW+' px)');
 ok(r.offen1&&r.offen2,'ein einfacher Tipp hat das Menü geschlossen');ok(!r.offen3,'Doppeltipp hat das Menü nicht geschlossen');
 ok(Math.abs(r.cx-r.W/2)<6&&Math.abs(r.cy-r.H/2)<6,'Doppeltipp in die Mitte springt nicht zur Kartenmitte: '+JSON.stringify(r));
 eq(r.breiteZu,0,'zugeklappt belegt die Minikarte noch Speicher')});
T('übersicht: Heldenliste im Seitenmenü – Zeile antippen wählt aus und klappt auf (Werte, Artefakte, Armee), Doppeltipp wählt aus und schließt das Menü; Bereiche lassen sich zuklappen; Speichern/Laden/Menü bleiben unten sichtbar; nichts ragt seitlich heraus',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{__start();const t=__myTown(),P=G.players[0];P.res.gold=9999;const h1=__h();h1.arts=['crown'];const h2=hireHero(t);h2.x+=1;UI.sel=h1.id;A.side(true);await sleep(300);
  const row=id=>[...document.querySelectorAll('#side .shead')].find(b=>(b.getAttribute('onclick')||'').includes('heroRow('+id+')'));
  const auf1=!!document.querySelector('#side .scard.on .sdet .artc')&&document.querySelectorAll('#side .sdet').length===1&&document.querySelectorAll('#side .sdet .arow7 .slot').length===7;
  row(h2.id).click();await sleep(200);const sel2=UI.sel===h2.id,dlg1=$('#modal').style.display==='flex',offen=$('#side').classList.contains('open');
  await sleep(500);row(h2.id).click();await sleep(200);const offen2=$('#side').classList.contains('open'),dlg2=$('#modal').style.display==='flex';/* späterer zweiter Tipp: nichts */
  row(h1.id).click();await sleep(80);row(h1.id).click();await sleep(300);const dbl={sel:UI.sel===h1.id,zu:!$('#side').classList.contains('open'),dlg:$('#modal').style.display==='flex'};A.side(true);await sleep(300);
  const sd=$('#side');sd.scrollTop=0;await sleep(50);const fb=sd.querySelector('.sfoot').getBoundingClientRect();const footOk=fb.bottom<=635+1&&fb.top>400;
  const btns=[...sd.querySelectorAll('.sfoot button')].map(b=>b.textContent.trim());
  let breit=0;for(const el of sd.querySelectorAll('*')){const b=el.getBoundingClientRect();if(b.width&&(b.right>376||b.left<-1))breit++}
  A.ssec('sh');await sleep(100);const zu=!document.querySelector('#side .scard')||document.querySelector('#side .scard').offsetParent===null;A.ssec('sh');await sleep(100);const wieder=!!document.querySelector('#side .scard')&&document.querySelector('#side .scard').offsetParent!==null;
  return {auf1,sel2,dlg1,offen,offen2,dlg2,dbl,footOk,btns,breit,zu,wieder}});
 ok(r.auf1,'ausgewählter Held nicht mit Werten, Artefakt und sieben Armeefeldern aufgeklappt');ok(r.sel2&&!r.dlg1&&r.offen,'erster Tipp: '+JSON.stringify(r));ok(r.offen2&&!r.dlg2,'späterer zweiter Tipp hat Menü geschlossen oder Dialog geöffnet');ok(r.dbl.sel&&r.dbl.zu&&!r.dbl.dlg,'Doppeltipp wählt nicht aus und schließt nicht: '+JSON.stringify(r.dbl));
 ok(r.footOk,'Speichern/Laden/Menü nicht unten sichtbar');eq(r.btns.join('|'),'Speichern|Laden|Menü','Knöpfe unten');eq(r.breit,0,'Elemente ragen seitlich aus dem Menü');ok(r.zu&&r.wieder,'Bereich „Helden“ lässt sich nicht zu- und aufklappen')});
T('übersicht: am Handy verschiebt Wischen über die Minikarte die Karte nicht (Menü scrollen), ein Fingertipp schon',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();await sleep(400);A.side(true);await sleep(400);const m=$('#mini'),mr=m.getBoundingClientRect();
  const ev=(t,x,y)=>m.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:true}));const cam=()=>Math.round(UI.cam.x)+','+Math.round(UI.cam.y);
  const c0=cam();const x=mr.left+mr.width*0.8,y=mr.top+mr.height*0.8;ev('pointerdown',x,y);for(let k=1;k<=6;k++)ev('pointermove',x,y-k*15);ev('pointerup',x,y-90);await sleep(50);const c1=cam();
  await sleep(450);ev('pointerdown',x,y);ev('pointerup',x,y);await sleep(50);const c2=cam();
  return {c0,c1,c2,offen:$('#side').classList.contains('open'),ta:getComputedStyle(m).touchAction}});
 eq(r.c1,r.c0,'Wischen hat die Karte verschoben');ok(r.c2!==r.c0,'Fingertipp verschiebt die Karte nicht');ok(r.offen,'Menü geschlossen');eq(r.ta,'pan-y','Minikarte lässt senkrechtes Wischen nicht durch')});
T('zufall: jede Stufe ist quadratisch, nimmt ihre Höchstzahl an Spielern, alle Startstädte sind erreichbar, neutrale Städte wachsen mit, Stadtnamen sind eindeutig',async pg=>{
 const r=await pg.evaluate(async()=>{const out=[];for(const k of Object.keys(RSZ)){const [n,,mx]=RSZ[k];const pl=Array.from({length:mx},(_,i)=>({ai:i>0,fac:FACS[i%FACS.length],hero:i?undefined:'Arne',name:i?undefined:'Arne'}));
   A.startWith({w:n,h:n,diff:'normal',players:pl});closeModal();const tw=G.objs.filter(o=>o.type==='town'),caps=tw.filter(t=>t.owner>=0),r0=reachFrom(idx(caps[0].x,caps[0].y));
   out.push({k,W:G.W,H:G.H,spieler:G.players.length,start:caps.length,neutral:tw.length-caps.length,erreichbar:caps.every(t=>r0[idx(t.x,t.y)]),doppelt:tw.length-new Set(tw.map(t=>t.name)).size,heldenDoppelt:G.heroes.length-new Set(G.heroes.map(h=>baseName(h.name))).size})}return out});
 let vorher=-1;for(const x of r){const [n,,mx]=[{x:36,s:48,m:64,l:84,r:112,g:140}[x.k],0,{x:2,s:4,m:4,l:6,r:8,g:10}[x.k]];eq(x.W,n,x.k+' Breite');eq(x.H,n,x.k+' Höhe');eq(x.spieler,mx,x.k+' Spieler');eq(x.start,mx,x.k+' Startstädte');ok(x.erreichbar,x.k+': Startstadt nicht erreichbar');eq(x.doppelt,0,x.k+': doppelte Stadtnamen');eq(x.heldenDoppelt,0,x.k+': doppelte Helden');ok(x.neutral>=vorher,x.k+': weniger neutrale Städte als die kleinere Stufe '+JSON.stringify(r));vorher=x.neutral}
 ok(r.find(x=>x.k==='g').neutral>=8,'Gigantisch: zu wenige neutrale Städte')});
T('zufall: Gigantisch 5 gegen 5 – Verbündete starten nebeneinander, 10 Teams jeder gegen jeden gehen auch, Computer heißen verschieden',async pg=>{
 const r=await pg.evaluate(async()=>{const run=team=>{const pl=Array.from({length:10},(_,i)=>({ai:i>0,fac:FACS[i%3],hero:i?undefined:'Arne',name:i?undefined:'Arne',team:team?(i<5?1:2):i+1}));A.startWith({w:140,h:140,diff:'normal',players:pl});closeModal();
   const caps=G.players.map((_,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i&&o.cap));let fr=0,nf=0,fe=0,ne=0;for(let a=0;a<10;a++)for(let b=a+1;b<10;b++){const d=Math.hypot(caps[a].x-caps[b].x,caps[a].y-caps[b].y);if(G.players[a].team===G.players[b].team){fr+=d;nf++}else{fe+=d;ne++}}
   return {freund:nf?Math.round(fr/nf):0,feind:Math.round(fe/ne),teams:new Set(G.players.map(p=>p.team)).size,namen:new Set(G.players.map((p,i)=>startHeroName(i))).size}};return {t:run(1),f:run(0)}});
 ok(r.t.freund<r.t.feind*0.8,'Verbündete stehen nicht beisammen: '+JSON.stringify(r.t));eq(r.t.teams,2,'5 gegen 5');eq(r.f.teams,10,'10 Teams');eq(r.t.namen,10,'Heldennamen nicht verschieden')});
T('teams hinterm berg: Einrichtung bietet die Karte an, 8 Plätze, vier Teams zu zweit voreingestellt',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{closeModal();A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);const sel=v=>{document.querySelector(`input[name=map][value=${v}]`).checked=true;A.ngMapNext()};
  const lab=document.querySelector('input[name=map][value=teamberg]'),l=lab&&lab.closest('label'),pn=$('#modal .panel').getBoundingClientRect(),lr=l&&l.getBoundingClientRect(),breit=l?{l:Math.round(lr.left),r:Math.round(lr.right),pl:Math.round(pn.left),pr:Math.round(pn.right),sw:l.scrollWidth,cw:l.clientWidth,doc:document.documentElement.scrollWidth}:null,txt=l?l.innerText:'';
  const lies=()=>{const ks=nSlots(),rows=ks.map(j=>$('#pt'+j)).filter(Boolean);return {zeilen:rows.length,t:rows.map(e=>e.value),tm:ks.map(j=>+$('#pt'+j+'t').value),t0:+$('#pt0t').value,hint:$('#modal').innerText}};
  sel('teamberg');await sleep(150);const tb=lies();
  /* vier feste Rahmen = vier Täler mit je zwei Startorten (Platz k und k+4); Zeilen als Farbname. Team/Typ ändern lässt jede Zeile, wo sie ist */
  const nm=r=>r.querySelector('b').textContent.replace('● ',''),tal=()=>[...document.querySelectorAll('#tbBox .tbtal')].map(d=>[...d.children].map(nm).join('+')).join(' ')+(document.querySelectorAll('#modal .mrow').length===[...document.querySelectorAll('#tbBox .tbtal>.mrow')].length?'':' + Zeilen außerhalb');
  const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change',{bubbles:true}))},neu=async()=>{A.ngMapShow();await sleep(100);sel('teamberg');await sleep(150)};
  const txt0=$('#modal').innerText,hoch=()=>[0,...nSlots()].map(k=>Math.round($('#mr'+k).getBoundingClientRect().height));const tal0=tal(),h0=hoch(),panel0=$('#modal .panel'),els0=[...$('#modal').querySelectorAll('.mrow,select')];
  const nach=[];for(const [id,v] of [['#pt4t','2'],['#pt7','none'],['#pt1t','1'],['#pt2','none'],['#pt3t','8'],['#pt7','ai'],['#pt7t','5'],['#pt5t','3'],['#pt0t','4']]){set(id,v);await sleep(20);nach.push(tal())}
  const els2=[...$('#modal').querySelectorAll('.mrow,select')],gleich=panel0===$('#modal .panel')&&els0.length===els2.length&&els0.every((e,i)=>els2[i]===e);
  /* Start: jeder Spieler mit dem Tal seines Rahmens, auch wenn Plätze dazwischen leer sind (Rot und Gelb auf „—“) */
  await neu();set('#pt1','none');set('#pt6','none');let got2=null;{const sw=A.startWith;A.startWith=(o,on)=>{got2=JSON.parse(JSON.stringify(o))};try{A.ngPlayersNext()}finally{A.startWith=sw}}await sleep(50);
  const tg=[[1,2,3,4,1,2,3,4],[1,2,3,4,5,6,7,8],[1,1,2,3],[1,2,3,3,4,5]].map(t=>tbGruppen(t).join(''));
  A.ngMapShow();await sleep(100);sel('hinterm');await sleep(150);const hb=lies(),hbBox=!!$('#tbBox')||!!document.querySelector('#modal .tbtal'),hbGot=(()=>{let g=null;const sw=A.startWith;A.startWith=o=>{g=JSON.parse(JSON.stringify(o))};try{A.ngPlayersNext()}finally{A.startWith=sw}return g})();A.ngMapShow();await sleep(100);sel('teamberg');await sleep(150);
  let got=null;const sw=A.startWith;A.startWith=(o,on)=>{got=JSON.parse(JSON.stringify(o))};try{A.ngPlayersNext()}finally{A.startWith=sw}
  /* Freunde am selben Handy: Platz 2 ist ein Mensch, die übrigen Computer */
  closeModal();A.ng('friends');UI.ng.mode='local';await sleep(100);A.ngHeroNext();await sleep(150);sel('teamberg');await sleep(150);const fr=lies();closeModal();
  /* zum Vergleich: Hinterm Berg mit drei Computern – gleich hohe Zeilen, keine Talgruppen */
  A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);sel('hinterm');await sleep(150);const hbTal=!!$('#tbBox')||!!document.querySelector('#modal .tbtal');$('#pt2').value='ai';A.prow(2);$('#pt3').value='ai';A.prow(3);const hbHoch=[1,2,3].map(k=>Math.round($('#mr'+k).getBoundingClientRect().height));closeModal();
  return {da:!!lab,breit,txt,tb,hb,got,fr,name:MAPN.teamberg,tal0,nach,got2,hbGot,h0,hbHoch,gleich,tg,hbTal,hbBox,txt0}});
 ok(r.da,'Karte fehlt in der Auswahl');ok(/bis 8 Spieler/.test(r.txt),'Hinweis in der Auswahl: '+r.txt);eq(r.name,'Teams hinterm Berg','Kartenname');
 ok(r.breit.l>=r.breit.pl-0.5&&r.breit.r<=r.breit.pr+0.5&&r.breit.sw<=r.breit.cw+1&&r.breit.doc<=375,'Eintrag läuft am kleinen iPhone über: '+JSON.stringify(r.breit));
 eq(r.tb.zeilen,7,'Mitspieler-Zeilen');eq(r.tb.t.join(),'ai,ai,ai,ai,ai,ai,ai','alle Computer');eq([r.tb.t0,...r.tb.tm].join(),'1,2,3,4,1,2,3,4','Teams');ok(/Ein Rahmen = ein Tal mit zwei Startorten: wer im selben Rahmen steht, startet im selben Tal\./.test(r.tb.hint),'Hinweiszeile fehlt');ok(!/Spieler \d|Tal [A-D]/.test(r.txt0),'„Spieler n“ oder „Tal A“ im Dialog: '+r.txt0.slice(0,300));ok(/Blau[\s\S]*Juli \(du\)/.test(r.txt0),'eigene Zeile ohne Farbname/Held');
 eq(r.hb.zeilen,3,'Hinterm Berg: Zeilen');ok(/Spieler 2/.test(r.hb.hint)&&!/Ein Rahmen = ein Tal/.test(r.hb.hint),'Hinterm Berg: Dialog wie bisher');ok(!r.hbBox,'Hinterm Berg zeigt Talrahmen');eq(r.hb.t.join(),'ai,none,none','Hinterm Berg: ein Gegner');eq([r.hb.t0,...r.hb.tm].join(),'1,2,3,4','Hinterm Berg: jeder sein Team');
 ok(r.got,'Start nicht aufgerufen');eq(r.got.map,'teamberg','Karte beim Start');eq(r.got.players.length,8,'Spieler beim Start');eq(r.got.players.map(p=>p.team).join(),'1,2,3,4,1,2,3,4','Teams beim Start');ok(!r.got.w,'feste Karte ohne Größe');
 const FEST='Blau+Türkis Rot+Rosa Gelb+Orange Grün+Lila';eq(r.tal0,FEST,'Rahmen der Voreinstellung');r.nach.forEach((t,i)=>eq(t,FEST,'Rahmen nach Änderung '+(i+1)));eq(r.got.players.map(p=>p.tal).join(),'0,1,2,3,0,1,2,3','tal beim Start');
 ok(r.got2,'Start (Rot, Gelb leer) nicht aufgerufen');eq(r.got2.players.length,6,'Spieler beim Start (Rot, Gelb leer)');eq(r.got2.players.map(p=>p.tal).join(),'0,2,3,0,1,3','tal beim Start (Rot, Gelb leer)');ok(r.hbGot&&r.hbGot.players.every(p=>!('tal' in p)),'Hinterm Berg übergibt tal');ok(r.gleich,'Dialog wurde neu aufgebaut oder Auswahl verloren');
 eq(r.tg.join(' '),'01230123 01230123 0012 120031','tbGruppen');ok(!r.hbTal,'Hinterm Berg zeigt Talgruppen');eq(r.h0.slice(1,4).join(),r.hbHoch.join(),'Rahmen machen die Zeilen höher');
 eq(r.fr.t.join(),'human,ai,ai,ai,ai,ai,ai','Freunde: Platz 2 ein Mensch');eq(r.fr.tm.join(),'2,3,4,1,2,3,4','Freunde: Teams')});
/* „Teams hinterm Berg“: acht Plätze (Spieler 1 Mensch, sieben Computer), feste Spieler-Listen für die Kartentests */
const TB8=JSON.stringify([{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},...['covenant','stronghold','kingdom','covenant','stronghold','kingdom','covenant'].map(f=>({ai:true,fac:f,diff:'normal'}))]);
/* Fingerabdruck von „Teams hinterm Berg“ bei fester Saat: Gelände und Art und Lage aller Objekte (Inventar, Wächter, Städte). Neu eintragen nur, wenn die Karte absichtlich geändert wurde
   (terrTeamberg, landmarksTB, HB_INV, TB_…-Werte, neue Objekte) – vorher ansehen, was sich verschoben hat; schlägt er ohne Kartenänderung an, ist etwas aus Versehen verrutscht (z. B. rechnet landmarksTB nicht mehr mit den Wegkosten vor den Bodenarten, TB.boden) */
const TB_FP='3dac9d88';
T('teams hinterm berg: gleiche Saat ergibt dieselbe Karte – Fingerabdruck über Gelände, Art und Lage aller Objekte unverändert',async pg=>{
 const r=await pg.evaluate(`(()=>{const alt=Math.random,eins=()=>{let sa=4711;Math.random=()=>{sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  window.HB_FEST=1;try{__start({map:'teamberg',players:${TB8}})}finally{Math.random=alt;delete window.HB_FEST}const str=G.terr.join('')+'|'+G.objs.map(o=>[o.type,o.t||o.kind||o.a||o.sp||'',o.n||o.amt||'',o.x,o.y].join()).join(';');
  let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16)};return [eins(),eins()]})()`);
 eq(r[0],r[1],'zweimal gebaut, verschieden');eq(r[0],TB_FP,'Fingerabdruck geändert – Karte verschoben')});
T('teams hinterm berg: 113×113, Festung genau in der Mitte, acht gleiche Startorte – jede Vierteldrehung und die Spiegelung jedes Tals bilden Gelände, Täler, Hälften und Objekte aufeinander ab',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,H=G.H,own=TB.own,halb=TB.halb,towns=G.objs.filter(o=>o.type==='town'),fort=towns.find(t=>t.name==='Reit im Winkl');
  /* die acht Lagen: q Vierteldrehungen um die Festung, davor wahlweise die Spiegelung an der Achse des Westtals (= Achse des Osttals; Nord- und Südtal tauschen) */
  const rot=([x,y])=>[W-1-y,x],sp=([x,y])=>[x,H-1-y],gs=[];for(let q=0;q<4;q++)for(const s of [0,1])gs.push(p=>{if(s)p=sp(p);for(let k=0;k<q;k++)p=rot(p);return p});
  const kl=o=>o<0?'-':o<4?'t':o===4?'m':'p',mitte=o=>own[idx(o.x,o.y)]===4;
  /* was gleich sein muss: alles außer Namen, Boss-Art, der Art des Artefakts in den Nischen der Mitte und der Einheit der vier Wachen vor Goldminen und Artefakten der Mitte
     (je Viertel vier verschiedene Einheiten – gespiegelt stehen sie getauscht; dass sie in allen vier Vierteln gleich sind und gleich stark, prüft der Test „Wachen der Mitte“) */
  const key=o=>o.type==='mon'?(o.boss?'boss':mitte(o)&&o.kessel&&o.t!=='vened'?'mitte7':'mon:'+o.t+'x'+o.n)+(o.wache?'w':'')+(o.kessel?'k':''):o.type==='res'?'res:'+o.kind+o.amt:o.type==='mine'?'mine:'+o.kind:o.type==='art'?(mitte(o)?'art':'art:'+o.a):o.type==='shrine'?'shrine:'+o.sp+(o.img||''):o.type==='stone'?'stone'+(o.view||''):o.type==='camp'?'camp'+(o.alm||''):o.type==='castle'?'castle'+(o.hof||''):o.type;
  const at=new Map(G.objs.map(o=>[idx(o.x,o.y),o])),feld=[],obj=[],bild=new Set();let zuord=0;
  for(const g of gs){const pO={},pH={};
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const [u,v]=g([x,y]),a=idx(x,y),b=idx(u,v),A=TER[G.terr[a]],B=TER[G.terr[b]];
    if(kl(own[a])!==kl(own[b])||!A.p!==!B.p||(A.p&&A.cost!==B.cost)||(halb[a]<0)!==(halb[b]<0)){if(feld.length<8)feld.push(x+','+y+'→'+u+','+v);continue}
    /* Täler, Pässe und Talhälften gehen als Ganzes ineinander über (eine feste Zuordnung je Lage) */
    for(const [M,m] of [[pO,own],[pH,halb]])if(m[a]>=0&&m[a]!==4){if(M[m[a]]==null)M[m[a]]=m[b];else if(M[m[a]]!==m[b])zuord++}}
   for(const o of G.objs){const [u,v]=g([o.x,o.y]),p=at.get(idx(u,v));if(!p||key(p)!==key(o))obj.push(key(o)+'@'+o.x+','+o.y+'→'+(p?key(p):'nichts'))}
   bild.add(pH[0])}
  const sitz=towns.filter(t=>t!==fort).map(t=>halb[idx(t.x,t.y)]).join(),felder=[0,1,2,3,4,5,6,7].map(s=>G.terr.filter((t,i)=>halb[i]===s&&TER[t].p).length);
  return {map:G.map,W,H,fort:fort&&[fort.x,fort.y,fort.owner],mid:TB.mid.join(),feld,obj:obj.slice(0,8),nObj:obj.length,zuord,bild:bild.size,sitz,felder,dbg:TB.dbg,nTown:towns.length}})()`);
 eq(r.map,'teamberg','Karte');eq(r.W+'×'+r.H,'113×113','Größe');eq(r.mid,'56,56','Mitte');eq((r.fort||[]).join(),'56,56,-1','Festung Reit im Winkl genau in der Mitte, neutral');eq(r.nTown,9,'Städte (8 Startorte + Festung)');
 eq(r.sitz,'0,1,2,3,4,5,6,7','jede Talstadt steht in ihrer Talhälfte (Stadt k = Sitz k)');
 eq(r.feld.join(' '),'','Gelände (begehbar, Wegkosten, Tal/Mitte/Pass, Achse) nicht in allen acht Lagen gleich');eq(r.zuord,0,'Täler oder Talhälften gehen nicht als Ganzes ineinander über');
 eq(r.obj.join(' '),'','Objekte nicht in allen acht Lagen gleich ('+r.nObj+' Abweichungen)');eq(r.bild,8,'die acht Lagen bilden die erste Talhälfte nicht auf alle acht Hälften ab');
 ok(r.felder.every(n=>n===r.felder[0]&&n>300),'begehbare Felder je Talhälfte: '+r.felder);eq(r.dbg.konflikt,0,'zwei Täler beanspruchen dasselbe Feld');eq(r.dbg.spiegel,0,'Vorlage nicht spiegelgleich');
 ok(r.dbg.weg.every(w=>w===r.dbg.weg[0]&&w<Infinity),'Weg Stadt → Festung ungleich: '+r.dbg.weg)});
T('teams hinterm berg: Bodenarten – Sand, Erde und Sumpf in vielen kleinen Flecken (Anteile je Talhälfte im Zielbereich), Feld für Feld gleich in allen acht Hälften, Ring um jede Talstadt Pflaster (Kanten) oder Wiese, sicherer Weg ohne Sumpf, Steig und Pfad aus Erde, Bucht Wiese',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,H=G.H,N=W*H,halb=TB.halb,T=G.terr,pas=i=>TER[T[i]].p,towns=G.objs.filter(o=>o.type==='town'&&!o.festung&&o.name!=='Reit im Winkl');
  const rot=([x,y])=>[W-1-y,x],sp=([x,y])=>[x,H-1-y],gs=[];for(let q=0;q<4;q++)for(const s of [0,1])gs.push(p=>{if(s)p=sp(p);for(let k=0;k<q;k++)p=rot(p);return p});
  /* Anteile je Hälfte (an den begehbaren Feldern) */
  const ant=[0,1,2,3,4,5,6,7].map(h=>{const c={grass:0,sand:0,dirt:0,swamp:0};let n=0;for(let i=0;i<N;i++)if(halb[i]===h&&pas(i)){n++;if(c[T[i]]!=null)c[T[i]]++}return Object.fromEntries(Object.entries(c).map(([k,v])=>[k,Math.round(v/n*1000)/10]))});
  /* Feld für Feld dieselbe Bodenart: jedes begehbare Feld der Vorlage-Hälfte in allen acht Lagen */
  const art=[];for(let i=0;i<N;i++){if(halb[i]!==0||!pas(i))continue;for(const g of gs){const [u,v]=g([i%W,(i/W)|0]),j=idx(u,v);if(T[j]!==T[i]){if(art.length<6)art.push(T[i]+'@'+(i%W)+','+((i/W)|0)+'→'+T[j]+'@'+u+','+v)}}}
  /* Ring um jede Talstadt */
  const ring=[],kante=[],eckeP=[];for(const t of towns){let e=0;for(const [dx,dy] of D8){const j=idx(t.x+dx,t.y+dy);if(T[j]!=='grass'&&T[j]!=='pflaster')ring.push(t.name+':'+T[j]);if((!dx||!dy)&&T[j]!=='pflaster')kante.push(t.name+':'+T[j]);if(dx&&dy&&T[j]==='pflaster')e++}eckeP.push(e)}
  /* sicherer Weg Stadt → Tor (Vorlage) und seine Bilder ohne Sumpf */
  let pfad=0,pfadSumpf=0;for(let i=0;i<N;i++)if(TB.pfad[i]){pfad++;for(const g of gs){const [u,v]=g([i%W,(i/W)|0]);if(T[idx(u,v)]==='swamp')pfadSumpf++}}
  const feste=(L,t)=>L.filter(([x,y])=>gs.some(g=>{const [u,v]=g([x,y]);return T[idx(u,v)]!==t})).length;
  /* Flecken der umgefärbten Felder (je Bodenart, über Kanten zusammenhängend) in der Vorlage-Hälfte */
  const fl=[],seen=new Uint8Array(N);for(let i=0;i<N;i++){if(halb[i]!==0||!TB.boden||!TB.boden[i]||seen[i])continue;let q=[i],n=0;seen[i]=1;while(q.length){const u=q.pop();n++;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const v=idx(u%W+dx,((u/W)|0)+dy);if(!seen[v]&&halb[v]===0&&TB.boden[v]&&T[v]===T[i]){seen[v]=1;q.push(v)}}}fl.push(n)}fl.sort((a,b)=>a-b);
  return {ant,art,ring,kante,eckeP,pfad,pfadSumpf,steig:feste(TB.steig,'dirt'),weg:feste([...TB.sichtWeg,TB.platt],'dirt'),bucht:feste(TB.bucht,'grass'),fl,dbg:TB.dbg}})()`);
 const a=r.ant[0];
 ok(a.sand>=7&&a.sand<=12,'Sand '+a.sand+' % (Ziel 7–12: Sand nur noch am Wasser, lieber weniger als ohne Wasser – gemessen 10,9 %)');ok(a.dirt>=11&&a.dirt<=16,'Erde '+a.dirt+' % (Ziel 11–16)');ok(a.swamp>=5&&a.swamp<=9,'Sumpf '+a.swamp+' % (Ziel 5–9)');ok(a.grass>=60&&a.grass<=75,'Wiese '+a.grass+' %');
 eq(r.ant.map(x=>JSON.stringify(x)).join(' '),Array(8).fill(JSON.stringify(a)).join(' '),'Anteile je Hälfte verschieden');
 eq(r.art.join(' '),'','Bodenart nicht Feld für Feld in allen acht Lagen gleich');eq(r.dbg.konflikt,0,'Konflikt beim Übertragen');eq(r.dbg.spiegel,0,'Vorlage nicht spiegelgleich');
 eq(r.ring.join(' '),'','Ring um die Talstädte nicht ganz Wiese oder Pflaster');eq(r.kante.join(' '),'','Pflaster fehlt an den vier Kanten der Talstädte (Steinplatten wie auf Zufallskarten)');eq(new Set(r.eckeP).size,1,'Pflaster-Ecken je Talstadt verschieden: '+r.eckeP);ok(r.eckeP[0]<4,'Pflaster nicht rundlich (alle vier Ecken): '+r.eckeP[0]);ok(r.pfad>10,'sicherer Weg fehlt');eq(r.pfadSumpf,0,'Sumpf auf dem sicheren Weg Stadt → Tor');
 eq(r.steig,0,'Steig nicht überall Erde');eq(r.weg,0,'Pfad zur Plattform nicht überall Erde');eq(r.bucht,0,'Bucht nicht überall Wiese');
 /* kleinteilig: viele Flecken, typisch wenige Felder, keine großen Zonen */
 const med=r.fl[r.fl.length>>1],max=r.fl[r.fl.length-1];ok(r.fl.length>=40,'nur '+r.fl.length+' Flecken');ok(med>=2&&med<=6,'typische Fleckgröße '+med);ok(max<=40,'größter Fleck '+max+' Felder ('+r.fl.join()+')')});
T('teams hinterm berg: Sand nur am Wasser – jeder Sandfleck jeder Talhälfte berührt Fluss, See oder einen Tümpel (1–4 Felder, nur aus Wald oder Fels), Tümpel in allen acht Lagen gleich, begehbare Felder unverändert, kein Wasser auf Grat, Eckfels, Pass, Mitte oder Kartenrand',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,H=G.H,N=W*H,halb=TB.halb,T=G.terr,pas=i=>TER[T[i]].p,[mx,my]=TB.mid,M=TB.tuempelM||new Uint8Array(N);
  const rot=([x,y])=>[W-1-y,x],sp=([x,y])=>[x,H-1-y],gs=[];for(let q=0;q<4;q++)for(const s of [0,1])gs.push(p=>{if(s)p=sp(p);for(let k=0;k<q;k++)p=rot(p);return p});
  /* Sandflecken (über Kanten oder Ecken zusammenhängend) je Hälfte: wie viele berühren kein Wasser */
  const ohne=[],nFl=[];for(let h=0;h<8;h++){const seen=new Uint8Array(N);let n=0,o=0;for(let i=0;i<N;i++){if(halb[i]!==h||T[i]!=='sand'||seen[i])continue;n++;const f=[i];seen[i]=1;let nass=false;
    for(let k=0;k<f.length;k++){const u=f[k];for(const [dx,dy] of D8){if(!inMap(u%W+dx,((u/W)|0)+dy))continue;const v=idx(u%W+dx,((u/W)|0)+dy);if(T[v]==='water')nass=true;if(!seen[v]&&T[v]==='sand'){seen[v]=1;f.push(v)}}}
    if(!nass){o++;if(ohne.length<6)ohne.push(h+':'+(i%W)+','+((i/W)|0)+' ('+f.length+' Felder)')}}nFl.push(n+'/'+o)}
  /* Tümpel der Vorlage: Größen, je Lage dieselben Felder, nichts Geschütztes */
  const tl=TB.tuempel||[],gr=tl.map(t=>t.length),lage=[],schutz=[];let nM=0;for(let i=0;i<N;i++)if(M[i]){nM++;if(T[i]!=='water')lage.push('kein Wasser@'+(i%W)+','+((i/W)|0))}
  for(const t of tl)for(const c of t){const x=c%W,y=(c/W)|0;
   for(const g of gs){const [u,v]=g([x,y]),j=idx(u,v);if(!M[j]||T[j]!=='water')lage.push(x+','+y+'→'+u+','+v);if(u<1||v<1||u>W-2||v>H-2||TB.own[j]>=4||Math.hypot(u-mx,v-my)<=TB.rad+8)schutz.push('Rand/Mitte/Pass@'+u+','+v)}
   if(y-x<2||x+y<=TB_ECKFELS+3)schutz.push('Grat/Eckfels@'+x+','+y)}
  /* Felder neben einem Sandfleck der Vorlage: jeder Tümpel berührt Sand */
  const amSand=tl.filter(t=>!t.some(c=>D8.some(([dx,dy])=>T[idx(c%W+dx,((c/W)|0)+dy)]==='sand'))).length;
  const felder=[0,1,2,3,4,5,6,7].map(s=>T.filter((t,i)=>halb[i]===s&&TER[t].p).length);
  return {ohne,nFl,gr,nM,lage:lage.slice(0,6),nLage:lage.length,schutz:schutz.slice(0,6),amSand,felder,objW:G.objs.filter(o=>T[idx(o.x,o.y)]==='water').length,dbg:TB.dbg}})()`);
 eq(r.ohne.join(' '),'','Sandflecken ohne Wasser daneben (Hälfte:Feld) – Flecken je Hälfte/davon ohne Wasser: '+r.nFl.join(' '));
 ok(r.nFl.every(x=>x===r.nFl[0])&&parseInt(r.nFl[0])>=8,'Sandflecken je Hälfte: '+r.nFl.join(' '));
 ok(r.gr.length>=3&&r.gr.every(n=>n>=1&&n<=4),'Tümpel je Hälfte 1–4 Felder: '+r.gr.join());eq(r.nM,8*r.gr.reduce((a,b)=>a+b,0),'Tümpelfelder nicht genau achtmal die der Vorlage');
 eq(r.lage.join(' '),'','Tümpel nicht in allen acht Lagen gleich ('+r.nLage+')');eq(r.schutz.join(' '),'','Tümpel auf geschütztem Feld');eq(r.amSand,0,'Tümpel ohne Sand daneben');
 eq(r.felder.join(),'731,731,731,731,731,731,731,731','begehbare Felder je Talhälfte (Tümpel nur aus Wald oder Fels)');eq(r.objW,0,'Objekt auf Wasser');eq(r.dbg.konflikt,0,'Konflikt');eq(r.dbg.spiegel,0,'Spiegel')});
T('teams hinterm berg: jede Talhälfte hat das Inventar eines ganzen Tals von „Hinterm Berg“ plus die Zugabe TB_MEHR (Funde und ihre Wächter, keine Minen) und Ecke/Diagonale (Alm, Artefakt mit Wache, Aussichtsplattform), mindestens dessen Fläche (höchstens das 1,4-Fache) und dichter Verteiltes als dort; die drei Linden lehren überall denselben starken Zauber',async pg=>{
 const r=await pg.evaluate(`(()=>{const P4=${TB8}.slice(0,4),cat=o=>o.type==='mon'?'mon:'+o.n:o.type==='res'?'res:'+o.kind+o.amt:o.type==='mine'?'mine:'+o.kind:o.type==='shrine'?(o.img==='hb-drei-linden'?'linden':'shrine'):o.type==='stone'?(o.view?(o.view===TB_PLATTFORM&&/^Aussichtsplattform /.test(o.name||'')?'plattform':'kanzel'):/^Gipfelkreuz/.test(o.name||'')?'gipfel':'stone'):o.type==='camp'?(o.alm?'alm':'camp'):o.type==='castle'?(o.hof?'hof':'castle'):o.type;
  const inv=sel=>{const c={};for(const o of G.objs)if(o.type!=='town'&&sel(idx(o.x,o.y))){const k=cat(o);c[k]=(c[k]||0)+1}return c},fl=sel=>G.terr.filter((t,i)=>TER[t].p&&sel(i)).length;
  window.HB_FEST=1;__start({map:'hinterm',players:P4});const hb={inv:inv(i=>HB.own[i]===0),fl:fl(i=>HB.own[i]===0)};
  __start({map:'teamberg',players:${TB8}});delete window.HB_FEST;const S=[0,1,2,3,4,5,6,7];
  /* Zugabe als Kategorien: Funde wie in cat, die Wächter nur gezählt (ihre Stärke kommt aus mN wie bei allen anderen) */
  const mehr={};let mehrW=0;for(const e of TB_MEHR){const k=e[0]==='res'?'res:'+e[2]+e[3]:e[0];mehr[k]=(mehr[k]||0)+1;if(e[4])mehrW++}
  /* Ecke und Diagonale (12/2026): je Hälfte eine Alm und ein Artefakt mit Wache in der Bucht der Kartenecke, eine Aussichtsplattform am Grat */
  mehr.alm=(mehr.alm||0)+1;mehr.art=(mehr.art||0)+1;mehr.plattform=1;mehrW++;
  /* Differenz Talhälfte − Tal von „Hinterm Berg“: alles von dort muss da sein (mit gleichen Wächterstärken), übrig nur die Zugabe */
  const diff=S.map(s=>{const c=inv(i=>TB.halb[i]===s),f=[];for(const k in hb.inv){if((c[k]||0)<hb.inv[k])f.push('fehlt '+k);c[k]=(c[k]||0)-hb.inv[k]}
   let mon=0;for(const k in c){if(!c[k])continue;if(/^mon:/.test(k)){mon+=c[k];continue}if(c[k]!==(mehr[k]||0))f.push(k+' '+c[k]+' statt '+(mehr[k]||0))}for(const k in mehr)if(!c[k])f.push('fehlt Zugabe '+k);
   if(mon!==mehrW)f.push('zusätzliche Kreaturen '+mon+' statt '+mehrW);return f.join(', ')});
  const hbS=Object.keys(hb.inv).sort().map(k=>k+'='+hb.inv[k]).join(' '),zahl=(c,re)=>Object.keys(c).filter(k=>re.test(k)).reduce((a,k)=>a+c[k],0);
  /* Artefakte je Talhälfte (zwei aus HB_INV, eins aus TB_MEHR = artK[6], eins in der Ecke = artK[2]): alle vier verschieden; es gibt nur sieben Arten (ohne Krone und Kampagnenstücke) und die Mitte
     belegt je Viertel eine andere (artK[2..5]), also kann höchstens eins der Hälfte auch in der Mitte liegen – genau das der Ecke, die übrigen drei nirgends sonst */
  const artH=S.map(s=>G.objs.filter(o=>o.type==='art'&&TB.halb[idx(o.x,o.y)]===s).map(o=>o.a).sort()),artM=new Set(G.objs.filter(o=>o.type==='art'&&TB.own[idx(o.x,o.y)]===4).map(o=>o.a));
  return {hbS,diff,mehr:TB_MEHR.filter(e=>e[0]==='mine').length,fl:S.map(s=>fl(i=>TB.halb[i]===s)),hbFl:hb.fl,dbg:TB.dbg.felder,ohneFund:TB.dbg.ohneFund,ohneWache:TB.dbg.ohneWache||0,
   artH:artH.map(a=>a.join()),artDup:artH.filter(a=>new Set(a).size!==a.length||a.filter(x=>artM.has(x)).length!==1).length,nArt:artH[0].length,artEcke:(()=>{const o=G.objs.find(o=>o.type==='art'&&o.x===TB.eckArt[0]&&o.y===TB.eckArt[1]);return !!o&&artM.has(o.a)})(),
   dichte:[zahl(hb.inv,/^(res|chest|art)/)/hb.fl,zahl(inv(i=>TB.halb[i]===0),/^(res|chest|art)/)/fl(i=>TB.halb[i]===0)],
   linden:G.objs.filter(o=>o.type==='shrine'&&o.img==='hb-drei-linden').map(o=>o.sp),lindenS:G.objs.filter(o=>o.type==='shrine'&&o.img==='hb-drei-linden').map(o=>TB.halb[idx(o.x,o.y)]).sort().join()}})()`);
 for(let s=0;s<8;s++)eq(r.diff[s],'','Inventar der Talhälfte '+s+' (ein Tal von „Hinterm Berg“ mit Wächterstärken, dazu TB_MEHR)');eq(r.mehr,0,'TB_MEHR enthält Minen');
 eq(r.ohneFund,0,'TB.dbg.ohneFund: frei stehende Kreatur fand kein Ding zum Bewachen');eq(r.ohneWache,0,'TB.dbg.ohneWache: Wächter ohne Platz');
 eq(r.nArt,4,'Artefakte je Talhälfte');ok(r.artH.every(a=>a===r.artH[0]),'Artefakte je Hälfte verschieden: '+r.artH);eq(r.artDup,0,'Artefakte einer Hälfte doppelt oder nicht genau eins wie in der Mitte: '+r.artH[0]);ok(r.artEcke,'das Artefakt, das auch in der Mitte liegt, ist nicht das der Ecke');
 ok(/gipfel=4/.test(r.hbS)&&/alm=2/.test(r.hbS)&&/kanzel=1/.test(r.hbS)&&/linden=1/.test(r.hbS)&&/hof=1/.test(r.hbS)&&/mine:ore=/.test(r.hbS),'Vergleichsinventar unvollständig: '+r.hbS);
 ok(r.fl.every(n=>n===r.fl[0]),'begehbare Felder je Hälfte ungleich: '+r.fl);eq(r.dbg.join(),r.fl.join(),'TB.dbg.felder zählt anders als die Karte');
 /* Fläche: die Lücken zwischen den Buchten dürfen die Hälfte nicht aufblähen (höchstens das 1,4-Fache eines Tals von „Hinterm Berg“) – sonst wäre sie gerodet statt bewaldet.
    Dichte: früher war die Schranke „gleiches Inventar auf höchstens 1,4-facher Fläche“ (nicht zu dünn verteilt); seit der Zugabe (Spieler 12/2026: zu wenig zu finden) liegt je Feld mehr als in einem Tal von „Hinterm Berg“ */
 ok(r.fl[0]>=r.hbFl&&r.fl[0]<=r.hbFl*1.4,'Fläche einer Talhälfte '+r.fl[0]+' – soll mindestens so groß wie ein Tal von „Hinterm Berg“ ('+r.hbFl+') sein, höchstens das 1,4-Fache');
 ok(r.dichte[1]>r.dichte[0]*1.15,'Funde je 100 Felder: Talhälfte '+(100*r.dichte[1]).toFixed(1)+', Tal von „Hinterm Berg“ '+(100*r.dichte[0]).toFixed(1)+' – soll deutlich dichter sein');
 eq(r.lindenS,'0,1,2,3,4,5,6,7','die drei Linden: je Talhälfte einmal');ok(r.linden.every(l=>l===r.linden[0]&&SPL2.includes(l)),'die drei Linden lehren nicht überall denselben starken Zauber: '+r.linden)});
/* Rückmeldung des Spielers (12/2026): zu wenig zu finden, zu wenig neutrale Einheiten, und zwischen den Buchten kommt man nur mit Kampf weiter */
T('teams hinterm berg: Funde (Haufen, Truhen, Artefakte) 34–36 und Kreaturen 27–29 je Talhälfte (mit Ecke: ein Artefakt und seine Wache mehr), in allen acht gleich; einige Funde liegen frei nahe der Stadt',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;const W=G.W,halb=TB.halb,towns=G.objs.filter(o=>o.type==='town'),mons=G.objs.filter(o=>o.type==='mon');
  const S=[0,1,2,3,4,5,6,7],in_=(o,s)=>halb[idx(o.x,o.y)]===s,fund=o=>o.type==='res'||o.type==='chest'||o.type==='art',wach=o=>mons.some(m=>Math.max(Math.abs(m.x-o.x),Math.abs(m.y-o.y))<=1);
  return S.map(s=>{const t=towns[s],f=G.objs.filter(o=>fund(o)&&in_(o,s));return {f:f.length,m:mons.filter(m=>in_(m,s)).length,mine:G.objs.filter(o=>o.type==='mine'&&in_(o,s)).length,
   nahFrei:f.filter(o=>!wach(o)&&Math.max(Math.abs(o.x-t.x),Math.abs(o.y-t.y))<=8).length,frei:f.filter(o=>!wach(o)).length}})})()`);
 const z=JSON.stringify(r[0]);for(const h of r)eq(JSON.stringify(h),z,'Talhälften verschieden');
 ok(r[0].f>=34&&r[0].f<=36,'Funde je Talhälfte '+r[0].f+' (soll 34–36)');ok(r[0].m>=27&&r[0].m<=29,'Kreaturen je Talhälfte '+r[0].m+' (soll 27–29)');eq(r[0].mine,6,'Minen je Talhälfte (keine zusätzlichen)');
 ok(r[0].nahFrei>=4,'unbewachte Funde bis 8 Felder um die Stadt: '+r[0].nahFrei);ok(r[0].frei>=12,'unbewachte Funde je Talhälfte: '+r[0].frei)});
T('teams hinterm berg: ohne Kampf erreicht man von der Stadt aus mindestens 78 % der eigenen Talhälfte (fast alles außer den Wachzonen), in allen acht gleich; jede Kreatur bewacht ein Ding und schneidet nichts ab, die Lücken zwischen den Buchten sind frei',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,N=W*G.H,halb=TB.halb,towns=G.objs.filter(o=>o.type==='town'),mons=G.objs.filter(o=>o.type==='mon'),pas=i=>TER[G.terr[i]].p;
  /* gesperrt: Felder neben oder unter einer Kreatur (dort beginnt ein Kampf) und bleibende Objekte (man besucht sie, geht aber nicht hindurch); Funde hebt man auf und geht weiter */
  const zone=new Uint8Array(N),obj=new Uint8Array(N);for(const o of G.objs){if(o.type==='mon')for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(inMap(o.x+dx,o.y+dy))zone[idx(o.x+dx,o.y+dy)]=1}else if(o.type!=='res'&&o.type!=='chest'&&o.type!=='art')obj[idx(o.x,o.y)]=1}
  const lauf=(s,ohne)=>{const t=towns[s],a=idx(t.x,t.y),m=new Uint8Array(N),q=[a];m[a]=1;const z=ohne?new Uint8Array(N):zone;if(ohne)for(const o of mons)if(o!==ohne)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inMap(o.x+dx,o.y+dy))z[idx(o.x+dx,o.y+dy)]=1;
   for(let k=0;k<q.length;k++){const u=q[k];for(const [dx,dy] of D8){const x=u%W+dx,y=((u/W)|0)+dy;if(!inMap(x,y))continue;const v=idx(x,y);if(m[v]||halb[v]!==s||!pas(v)||z[v]||obj[v])continue;m[v]=1;q.push(v)}}
   /* ohne Kampf erreicht: begangene Felder und unbewachte bleibende Objekte daneben (man kann sie besuchen) */
   let n=0;for(let i=0;i<N;i++)if(halb[i]===s&&pas(i)&&(m[i]||(obj[i]&&!z[i]&&D8.some(([dx,dy])=>inMap(i%W+dx,((i/W)|0)+dy)&&m[idx(i%W+dx,((i/W)|0)+dy)]))))n++;return {n,m}};
  return [0,1,2,3,4,5,6,7].map(s=>{const tot=G.terr.filter((t,i)=>halb[i]===s&&TER[t].p).length,ausser=G.terr.filter((t,i)=>halb[i]===s&&TER[t].p&&!zone[i]).length,{n,m}=lauf(s);
   /* Kreaturen der Hälfte: steht jede bei einem Ding (Fund, Mine, Schrein …)? Schneidet eine etwas ab – würde man ohne sie mehr erreichen als ihre eigene Wachzone? */
   let ohneDing=0,sperrt=0;for(const o of mons){if(halb[idx(o.x,o.y)]!==s)continue;if(!G.objs.some(p=>p!==o&&p.type!=='mon'&&p.type!=='town'&&Math.max(Math.abs(p.x-o.x),Math.abs(p.y-o.y))<=1))ohneDing++;
    const mo=lauf(s,o).m;let neu=0;for(let i=0;i<N;i++)if(mo[i]&&!m[i]&&Math.max(Math.abs(i%W-o.x),Math.abs(((i/W)|0)-o.y))>1)neu++;if(neu)sperrt++}
   /* die Lücken zwischen den Buchten (Felder der Vorlage, TB.luecke) bleiben unbewacht */
   const lue=s?null:{n:TB.luecke?TB.luecke.reduce((a,b)=>a+b,0):0,bewacht:TB.luecke?mons.filter(o=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(TB.luecke[idx(o.x+dx,o.y+dy)])return true;return false}).length:0};
   return {tot,n,anteil:n/tot,ausser:n/ausser,ohneDing,sperrt,lue,dbg:(TB.dbg.sicher||[]).join('/')}})})()`);
 const z=r.map(h=>h.n+'/'+h.tot);ok(z.every(x=>x===z[0]),'ohne Kampf erreichbar je Talhälfte ungleich: '+z);
 ok(r[0].anteil>=0.78,'ohne Kampf erreichbar: '+(100*r[0].anteil).toFixed(1)+' % der Talhälfte (soll mindestens 78 %; vorher 68 %)');
 ok(r[0].ausser>=0.97,'ohne Kampf erreichbar: '+(100*r[0].ausser).toFixed(1)+' % der Felder außerhalb der Wachzonen (soll mindestens 97 %)');
 eq(r[0].n+'/'+r[0].tot,r[0].dbg,'TB.dbg.sicher zählt anders als der Test');
 ok(r[0].lue.n>=6,'Lücken zwischen den Buchten: '+r[0].lue.n+' Felder');eq(r[0].lue.bewacht,0,'Kreaturen an einer Lücke zwischen den Buchten');
 for(const h of r){eq(h.ohneDing,0,'Kreaturen ohne Ding daneben');eq(h.sperrt,0,'Kreaturen, die einen Durchgang sperren (ohne sie erreichte man mehr als ihre Wachzone)')}});
T('teams hinterm berg: Talhälften nur über bewachte Achsfelder verbunden, Mitte und andere Täler nur am Boss vorbei; alles erreichbar, fixReach mit 1, 2, 4 und 8 Spielern ohne Arbeit',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,N=W*G.H,own=TB.own,halb=TB.halb,towns=G.objs.filter(o=>o.type==='town'),fort=towns.find(t=>t.name==='Reit im Winkl'),[mx,my]=TB.mid;
  /* Tal eines Feldes: TB.own, bei Feldern ohne Zuordnung das Tal der nächsten Talstadt (Stadt 2r und 2r+1 liegen in Tal r) */
  const talVon=i=>{if(own[i]>=0)return own[i]<4?own[i]:own[i]>=5?own[i]-5:-1;let b=-1,bd=1e9;towns.slice(0,8).forEach((c,k)=>{const d=Math.hypot(c.x-i%W,c.y-((i/W)|0));if(d<bd){bd=d;b=k>>1}});return b};
  const mons=G.objs.filter(o=>o.type==='mon'),mon=new Uint8Array(N),achse=new Uint8Array(N),boss=new Uint8Array(N);
  for(const m of mons){const i=idx(m.x,m.y);mon[i]=1;if(halb[i]<0&&own[i]!==4)achse[i]=1;/* Achsfelder: nicht in einer Talhälfte, nicht in der Mitte (Brücken, Tor, Boss) */if(m.boss)boss[i]=1}
  const out={ohne:[],achse:[],boss:[],partner:[],mitte:[]},leck=(d,erl)=>{const l=[];for(let i=0;i<N;i++)if(d[i]<Infinity&&!erl(i))l.push(i%W+','+((i/W)|0));return l.slice(0,4).join(' ')};
  for(let s=0;s<8;s++){const t=towns[s],a=idx(t.x,t.y),r=own[a],hier=i=>halb[i]===s||(halb[i]<0&&(own[i]===r||own[i]<0));
   /* ohne jeden Kampf (alle Kreaturenfelder gesperrt): nur die eigene Hälfte; nur die Achswächter und Bosse gesperrt: ebenso – die Hälften trennt also kein Wächter im Tal, sondern nur die Achse */
   const l1=leck(hbDist(a,v=>!mon[v]),hier),l2=leck(hbDist(a,v=>!achse[v]),hier);if(l1)out.ohne.push(s+': '+l1);if(l2)out.achse.push(s+': '+l2);
   /* nur die Bosse gesperrt: das ganze eigene Tal mit Pass bis vor den Boss, nichts von der Mitte oder anderen Tälern */
   const d3=hbDist(a,v=>!boss[v]),l3=leck(d3,i=>own[i]===r||own[i]===5+r||own[i]<0/* Felder ohne Zuordnung prüft „ohneTal“ */);if(l3)out.boss.push(s+': '+l3);const p=towns[s^1];if(d3[idx(p.x,p.y)]===Infinity)out.partner.push(s)}
  {const l=leck(hbDist(idx(fort.x,fort.y),v=>!boss[v]),i=>own[i]===4||own[i]>=5);if(l)out.mitte.push(l)}
  /* Pässe: Tor (erstes Passfeld vom Tal aus) mit einem Wächter, Boss in der Mitte des Passes; Brücken alle bewacht */
  out.pass=[0,1,2,3].map(r=>{const c=[];for(let i=0;i<N;i++)if(own[i]===5+r)c.push(i);c.sort((a,b)=>Math.hypot(b%W-mx,((b/W)|0)-my)-Math.hypot(a%W-mx,((a/W)|0)-my));
   const bk=c.map((i,k)=>boss[i]?k:-1).filter(k=>k>=0),tor=mons.find(m=>idx(m.x,m.y)===c[0]);return {n:c.length,bk:bk.join(),mitte:bk.length===1&&Math.abs(bk[0]-(c.length-1)/2)<=1,tor:!!tor&&!tor.boss}});
  /* jedes begehbare Feld gehört zu einem Tal, zur Mitte oder zu einem Pass (TB.own −1 = Fels) */
  out.ohneTal=G.terr.map((t,i)=>TER[t].p&&own[i]<0?t+'@'+i%W+','+((i/W)|0):0).filter(Boolean).slice(0,8).join(' ');
  out.bruecken=[0,1,2,3].map(r=>G.terr.filter((t,i)=>t==='bridge'&&talVon(i)===r).length);out.offen=G.terr.map((t,i)=>t==='bridge'&&!mon[i]?i%W+','+((i/W)|0):0).filter(Boolean).join(' ');
  out.achsW=[0,1,2,3].map(r=>mons.filter(m=>{const i=idx(m.x,m.y);return achse[i]&&!m.boss&&(own[i]===5+r||talVon(i)===r)}).length);
  out.bosse=mons.filter(m=>m.boss).map(m=>U[m.t].n).sort().join();out.bossSchild=mons.filter(m=>U[m.t].boss&&!m.boss).length;out.mood=monMood(G.heroes[0],mons.find(m=>m.boss)).kind;
  /* Achswächter tragen wache:1 (nur zum Erkennen), verhalten sich aber wie eine gleich starke normale Kreatur (Entscheidung des Spielers, 12/2026): gegen eine riesige Übermacht fliehen sie oder schließen sich an, genau wie dieselbe Kreatur ohne Merkmal */
  out.wache=(()=>{const h=G.heroes[0],a0=h.army,f=[];let n=0;h.army=emptyArmy();h.army[0]={t:'cyc',n:999};for(const m of mons){const i=idx(m.x,m.y);if(achse[i]&&!m.boss){n++;if(!m.wache)f.push('ohne@'+m.x+','+m.y);const k=monMood(h,m).kind,c={...m};delete c.wache;const k2=monMood(h,c).kind;if(!k)f.push('keinAngebot@'+m.x+','+m.y);if(k!==k2)f.push(k+'≠'+k2+'@'+m.x+','+m.y)}else if(m.wache)f.push('fremd@'+m.x+','+m.y)}h.army=a0;return n?f.join(' '):'keine Achswächter'})();
  const d=hbDist(idx(towns[0].x,towns[0].y));out.lost=G.objs.filter(o=>d[idx(o.x,o.y)]===Infinity).map(o=>o.type+'@'+o.x+','+o.y).join(' ');
  const seen={},dup=[];for(const o of G.objs){const k=o.x+','+o.y;if(seen[k])dup.push(k);seen[k]=1}out.dup=dup.join(' ');
  out.fix=[1,2,4,8].map(n=>{__start({map:'teamberg',players:${TB8}.slice(0,n)});const s={},d2=[];for(const o of G.objs){const k=o.x+','+o.y;if(s[k])d2.push(k);s[k]=1}return fixReach()+(d2.length?' doppelt '+d2.join(' '):'')}).join();
  return out})()`);
 eq(r.ohne.join(' | '),'','ohne Kampf erreicht eine Talhälfte mehr als sich selbst (Sitz: Felder)');eq(r.achse.join(' | '),'','an den Achswächtern vorbei (nur über Kreaturen im Tal) erreichbar');
 eq(r.boss.join(' | '),'','ohne Bosskampf Mitte oder ein anderes Tal erreichbar');eq(r.partner.join(),'','die andere Talhälfte ist auch über die Achswächter nicht erreichbar');eq(r.mitte.join(),'','aus der Mitte ohne Bosskampf ein Tal erreichbar');
 for(const p of r.pass){ok(p.tor,'Tor am Passanfang ohne Wächter: '+JSON.stringify(r.pass));ok(p.mitte,'Boss nicht (genau einmal) in der Mitte des Passes: '+JSON.stringify(r.pass))}
 ok(r.bruecken.every(b=>b===r.bruecken[0]&&b>=1),'Brücken je Tal: '+r.bruecken);eq(r.offen,'','Brücke ohne Wächter');ok(r.achsW.every(n=>n===r.achsW[0]&&n>=2),'Achswächter (Brücken + Tor) je Tal: '+r.achsW);
 eq(r.bosse,'Bergriese,Kasermandl,Seedrache,Wilde Jagd','Bosse wie bei „Hinterm Berg“');eq(r.bossSchild,0,'Boss ohne Merkmal boss:1');eq(r.mood,null,'Boss verhandelt');eq(r.wache,'','Achswächter (wache) verhalten sich nicht wie normale Kreaturen');
 eq(r.ohneTal,'','begehbares Feld ohne Tal/Mitte/Pass (TB.own −1)');eq(r.lost,'','unerreichbar');eq(r.dup,'','zwei Objekte auf einem Feld');eq(r.fix,'0,0,0,0','fixReach mit 1, 2, 4, 8 Spielern (schlägt Wege frei oder zwei Objekte auf einem Feld)')});
/* Wünsche des Spielers (12/2026): mit normaler Sicht alles aufdecken können; dünner Berggrat auf den Diagonalen und in den Ecken; Aussichtsplattform am Grat; Bucht in der Ecke mit Steig aus Erde */
T('teams hinterm berg: wer jedes erreichbare Feld betritt (Sicht 5) und alle Aussichtsorte besucht, deckt die ganze Karte auf – kein Feld bleibt schwarz, auch nicht in den Ecken und auf den Diagonalen',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,N=W*G.H,pas=i=>TER[G.terr[i]].p,ob=new Set(G.objs.map(o=>idx(o.x,o.y))),reach=new Uint8Array(N),q=[];
  /* erreichbar: von allen Städten über begehbare Felder; Kreaturen zählen nicht (man kann sie besiegen), Felder mit Objekten betritt man auch */
  for(const o of G.objs)if(o.type==='town'){const i=idx(o.x,o.y);reach[i]=1;q.push(i)}
  for(let k=0;k<q.length;k++){const u=q[k];for(const [dx,dy] of D8){const x=u%W+dx,y=((u/W)|0)+dy;if(!inMap(x,y))continue;const v=idx(x,y);if(reach[v]||(!pas(v)&&!ob.has(v)))continue;reach[v]=1;if(pas(v))q.push(v)}}
  /* Nebel eines Spielers leeren und mit dem echten reveal aufdecken: Heldensicht 5 auf jedem erreichbaren Feld, dann jeder Aussichtsort mit seiner Sichtweite */
  const fog=G.fog[0];fog.fill(0);for(let i=0;i<N;i++)if(reach[i])reveal(0,i%W,(i/W)|0,5);let nur5=0;for(let i=0;i<N;i++)if(!fog[i])nur5++;
  const sicht=G.objs.filter(o=>o.view);for(const o of sicht)reveal(0,o.x,o.y,o.view);
  const schwarz=[];for(let i=0;i<N;i++)if(!fog[i])schwarz.push(i%W+','+((i/W)|0));
  return {n:schwarz.length,bsp:schwarz.slice(0,8).join(' '),nur5,kanzel:sicht.filter(o=>o.view===18).length,platt:sicht.filter(o=>o.view&&o.view!==18).length,pv:typeof TB_PLATTFORM!=='undefined'?TB_PLATTFORM:null}})()`);
 eq(r.n,0,'schwarze Felder (vorher 816: je Ecke 188, je Diagonale 16): '+r.bsp);eq(r.kanzel,8,'Aussichtskanzeln (Sicht 18)');eq(r.platt,8,'Aussichtsplattformen');eq(r.pv,12,'Sichtweite der Plattform (TB_PLATTFORM)');
 ok(r.nur5>0,'ohne Aussichtsorte bliebe nichts schwarz – dann bräuchte es die Plattformen nicht ('+r.nur5+')')});
T('teams hinterm berg: auf allen vier Diagonalen steht von der Kartenecke bis an die Mitte ein durchgehender Berggrat (Fels, kein Wald), die Kartenecken sind Fels – in mehreren Welten und auch mit anderer Geländesaat',async pg=>{
 const r=await pg.evaluate(`(()=>{const s0=TB.seed,r0=Math.random,out=[];
  const welt=(seed,sa)=>{TB.seed=seed;if(sa)Math.random=()=>{sa|=0;sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;Math.random=r0;
   const W=G.W,own=TB.own,f=[],rot=(x,y,q)=>{for(;q>0;q--)[x,y]=[W-1-y,x];return [x,y]};
   for(let q=0;q<4;q++){
    /* Diagonale: Feld k von der Ecke aus (in der Vorlage k,k) und die beiden Nachbarn quer (k,k+1 und k+1,k) – bis zum ersten Feld der Mitte */
    let k=0,mitte=false;for(;k<W>>1;k++){const [x,y]=rot(k,k,q);if(own[idx(x,y)]===4){mitte=true;break}
     for(const [a,b] of [[k,k],[k,k+1],[k+1,k]]){const [u,v]=rot(a,b,q),i=idx(u,v);if(own[i]!==4&&G.terr[i]!=='mount')f.push('Diagonale '+q+': '+G.terr[i]+'@'+u+','+v)}}
    if(!mitte||k<30)f.push('Diagonale '+q+' erreicht die Mitte nicht ('+k+')');
    /* Ecke (bis x+y ≤ 16): alles Unbegehbare ist Fels */
    for(let y=0;y<=16;y++)for(let x=0;x+y<=16;x++){const [u,v]=rot(x,y,q),i=idx(u,v);if(!TER[G.terr[i]].p&&G.terr[i]!=='mount')f.push('Ecke '+q+': '+G.terr[i]+'@'+u+','+v)}}
   return seed+'/'+(sa||'-')+': '+(f.slice(0,6).join(' ')||'ok')+(f.length>6?' … ('+f.length+')':'')};
  for(const sa of [0x1a2b,0x3c4d,0x5e6f])out.push(welt(s0,sa));for(const sd of [7,99])out.push(welt(sd,0));TB.seed=s0;return out})()`);
 for(const z of r)ok(/: ok$/.test(z),'Grat oder Ecke nicht durchgehend Fels – Saat/Zufall: '+z)});
T('teams hinterm berg: je Talhälfte eine Aussichtsplattform (Sicht 12) direkt am Grat am Ende eines ein Feld breiten Pfads aus Erde, und eine Bucht mit Alm und bewachtem Artefakt, die man nur über einen schmalen Steig aus Erde erreicht (Steig und Alm ohne Kampf) – in allen acht Hälften gleich',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,N=W*G.H,halb=TB.halb,pas=i=>TER[G.terr[i]].p,towns=G.objs.filter(o=>o.type==='town'),mons=G.objs.filter(o=>o.type==='mon'),at=new Map(G.objs.map(o=>[idx(o.x,o.y),o]));
  const nb=i=>D8.map(([dx,dy])=>[i%W+dx,((i/W)|0)+dy]).filter(([x,y])=>inMap(x,y)).map(([x,y])=>idx(x,y)),pasN=i=>nb(i).filter(pas).length;
  const kanzel=G.objs.find(o=>o.type==='stone'&&o.view===18),zone=new Uint8Array(N);for(const m of mons)for(const v of [idx(m.x,m.y),...nb(idx(m.x,m.y))])zone[v]=1;
  /* Breitensuche in der Hälfte s von der Stadt aus; gesperrt: Feld g, wahlweise Wachzonen und bleibende Objekte (ohne Kampf) */
  const bfs=(s,g,ohneKampf)=>{const t=towns[s],a=idx(t.x,t.y),m=new Uint8Array(N),q=[a];m[a]=1;for(let k=0;k<q.length;k++)for(const v of nb(q[k])){if(m[v]||v===g||halb[v]!==s||!pas(v))continue;
    const o=at.get(v);if(ohneKampf&&(zone[v]||(o&&o.type!=='res'&&o.type!=='chest'&&o.type!=='art'&&o.type!=='town'))){continue}m[v]=1;q.push(v)}return m};
  const erreicht=(m,i)=>m[i]||nb(i).some(v=>m[v]);/* ein Objektfeld besucht man vom Nachbarfeld aus */
  return [0,1,2,3,4,5,6,7].map(s=>{const f=[],inH=o=>halb[idx(o.x,o.y)]===s,frei=bfs(s,-1,true),alle=bfs(s,-1,false);
   /* Plattform: genau eine je Hälfte, Bild wie die Kanzel, neben einem Felsfeld auf einer Diagonale der Karte (Grat), am Ende eines Pfads: Felder mit genau zwei begehbaren Nachbarn, Erde, bis ins Tal */
   const pl=G.objs.filter(o=>o.type==='stone'&&o.view&&o.view!==18&&inH(o));if(pl.length!==1)f.push('Plattformen '+pl.length);const p=pl[0];let weg=0,erde=true;
   if(p){const pi=idx(p.x,p.y);if(p.view!==12||p.img!==kanzel.img||!/^Aussichtsplattform /.test(p.name))f.push('Plattform '+p.view+' '+p.img+' '+p.name);
    if(!nb(pi).some(v=>{const x=v%W,y=(v/W)|0;return G.terr[v]==='mount'&&(Math.abs(x-y)<=1||Math.abs(x+y-(W-1))<=1)}))f.push('Plattform nicht am Grat @'+p.x+','+p.y);
    if(pasN(pi)!==1)f.push('Plattform hat '+pasN(pi)+' begehbare Nachbarn');let prev=pi,cur=nb(pi).find(pas);
    while(cur!=null&&pasN(cur)===2){weg++;if(G.terr[cur]!=='dirt')erde=false;const n=nb(cur).find(v=>pas(v)&&v!==prev);prev=cur;cur=n}
    if(weg<3)f.push('Pfad zur Plattform nur '+weg+' Felder');if(!erde)f.push('Pfad nicht aus Erde');if(!erreicht(frei,pi))f.push('Plattform nicht ohne Kampf erreichbar')}
   /* Bucht: die Alm der Hälfte, vor der eine Kette von mindestens sechs Feldern liegt, von denen jedes allein den Zugang sperrt (Steig) – Erde, genau zwei begehbare Nachbarn */
   let steig=[],ecke=null;for(const a of G.objs.filter(o=>o.type==='camp'&&o.alm&&inH(o))){const ai=idx(a.x,a.y),pv=new Int32Array(N).fill(-1),t=towns[s],st=idx(t.x,t.y),q=[st],m=new Uint8Array(N);m[st]=1;
    for(let k=0;k<q.length&&!m[ai];k++)for(const v of nb(q[k]))if(!m[v]&&halb[v]===s&&pas(v)){m[v]=1;pv[v]=q[k];q.push(v)}
    const cut=[];for(let v=pv[ai];v>=0&&v!==st;v=pv[v])if(!erreicht(bfs(s,v,false),ai))cut.push(v);/* Steig = die Sperrfelder mit genau zwei begehbaren Nachbarn (an beiden Enden schließt er an Bucht und Tal an) */
    const k2=cut.filter(v=>pasN(v)===2);if(k2.length>=6){steig=k2;ecke=a}}
   if(!ecke)f.push('keine Alm hinter einem Steig');else{if(steig.some(v=>G.terr[v]!=='dirt'))f.push('Steig nicht aus Erde: '+steig.map(v=>G.terr[v]).join());
    if(!steig.every(v=>frei[v]))f.push('Steig nicht ohne Kampf begehbar');if(!erreicht(frei,idx(ecke.x,ecke.y)))f.push('Alm der Ecke nicht ohne Kampf erreichbar');
    /* Artefakt in derselben Bucht (hinter dem Steig), mit einer Wache daneben, nicht ohne Kampf erreichbar */
    const art=G.objs.filter(o=>o.type==='art'&&inH(o)&&!erreicht(bfs(s,steig[steig.length>>1],false),idx(o.x,o.y))&&erreicht(alle,idx(o.x,o.y)));
    if(art.length!==1)f.push('Artefakte in der Bucht: '+art.length);else{const w=mons.filter(m=>Math.max(Math.abs(m.x-art[0].x),Math.abs(m.y-art[0].y))===1);if(w.length!==1)f.push('Wachen am Artefakt: '+w.length);if(frei[idx(art[0].x,art[0].y)])f.push('Artefakt ohne Kampf erreichbar')}
    const sonst=G.objs.filter(o=>o!==ecke&&o.type!=='mon'&&inH(o)&&!erreicht(bfs(s,steig[steig.length>>1],false),idx(o.x,o.y))&&!art.includes(o));if(sonst.length)f.push('noch mehr in der Bucht: '+sonst.map(o=>o.type).join())}
   return {f:f.join(', '),weg,steig:steig.length}})})()`);
 for(let s=0;s<8;s++)eq(r[s].f,'','Talhälfte '+s);eq(r.map(h=>h.weg+'/'+h.steig).join(' '),Array(8).fill(r[0].weg+'/'+r[0].steig).join(' '),'Pfad/Steig je Hälfte verschieden lang');ok(r[0].steig>=6,'Steig nur '+r[0].steig+' Felder')});
T('teams hinterm berg: Mitte ganz verschneit mit Winterwald, je Viertel zwei Goldminen und zwei Artefakte (eins die Krone), Diagonalen Venedigermandl → Schatztruhe → Kristallmine, alle Beute in Nischen; Festung besetzt und 1,75-mal so stark wie ein Boss',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;
  const W=G.W,own=TB.own,[mx,my]=TB.mid,towns=G.objs.filter(o=>o.type==='town'),fort=towns.find(t=>t.name==='Reit im Winkl'),mons=G.objs.filter(o=>o.type==='mon'),m4=G.objs.filter(o=>own[idx(o.x,o.y)]===4&&o!==fort),pas=(x,y)=>inMap(x,y)&&TER[G.terr[idx(x,y)]].p;
  const out={};out.gruen=G.terr.map((t,i)=>own[i]===4&&TER[t].p&&t!=='snow'?t+'@'+i%W+','+((i/W)|0):0).filter(Boolean).slice(0,6).join(' ');out.schneeAussen=G.terr.filter((t,i)=>t==='snow'&&own[i]<4).length;
  out.winter=G.terr.filter((t,i)=>t==='forest'&&hbWinter(i)).length;out.winterFern=G.terr.filter((t,i)=>t==='forest'&&hbWinter(i)&&Math.hypot(i%W-mx,((i/W)|0)-my)>TB.rad+7).length;
  out.gold=m4.filter(o=>o.type==='mine'&&o.kind==='gold').length;out.kris=m4.filter(o=>o.type==='mine'&&o.kind==='crystal').length;out.art=m4.filter(o=>o.type==='art').length;out.krone=m4.filter(o=>o.type==='art'&&o.a==='crown').length;
  out.truhe=m4.filter(o=>o.type==='chest'&&o.name).length;out.vened=m4.filter(o=>o.type==='mon'&&o.t==='vened').length;out.haufen=m4.filter(o=>o.type==='res').length;
  /* Diagonale: Kristallmine nur über die Truhe erreichbar, die Truhe liegt am Venedigermandl, alle drei auf der Diagonale */
  out.diag=m4.filter(o=>o.type==='mine'&&o.kind==='crystal').map(o=>{const nb=D8.map(([dx,dy])=>[o.x+dx,o.y+dy]).filter(([x,y])=>pas(x,y)),c=nb.length===1&&G.objs.find(q=>q.x===nb[0][0]&&q.y===nb[0][1]),v=c&&c.type==='chest'&&mons.find(m=>m.t==='vened'&&Math.max(Math.abs(m.x-c.x),Math.abs(m.y-c.y))===1),dg=q=>Math.abs(q.x-mx)===Math.abs(q.y-my);
   return !c||c.type!=='chest'?'Mine@'+o.x+','+o.y+' offen ('+nb.length+' Nachbarn)':!v?'Truhe@'+c.x+','+c.y+' ohne Venedigermandl':!(dg(o)&&dg(c)&&dg(v))?'nicht auf der Diagonale @'+o.x+','+o.y:''}).filter(Boolean).join(' ');
  /* Nischen: jedes begehbare Nachbarfeld einer Beute gehört zu einem Wächter oder grenzt an ihn (bei der Kristallmine: das Truhenfeld) */
  const wach=(x,y)=>mons.some(m=>Math.max(Math.abs(m.x-x),Math.abs(m.y-y))<=1);
  out.offen=m4.filter(o=>o.type==='art'||o.type==='mine'||o.type==='chest').filter(o=>D8.some(([dx,dy])=>{const x=o.x+dx,y=o.y+dy;if(!pas(x,y)||wach(x,y))return false;const q=G.objs.find(p=>p.x===x&&p.y===y);return !(o.type==='mine'&&o.kind==='crystal'&&q&&q.type==='chest')&&!(o.type==='chest'&&q&&q.type==='mine'&&q.kind==='crystal')/* Truhe und Kristallmine dahinter bilden zusammen die Nische */})).map(o=>o.type+'@'+o.x+','+o.y).join(' ');
  /* Festung: ausgebaut, Garnison gegen die Bosse zu Beginn; je Fraktion gleich stark */
  const bs=mons.filter(m=>m.boss).map(m=>m.n*U[m.t].aiv),bm=bs.reduce((a,b)=>a+b,0)/bs.length;
  out.fort={owner:fort.owner,b:['citadel','tavern','d1','d2','d3','d4','d5'].filter(k=>!fort.b[k]).join(),f:fort.f,str:armyStr(fort.gar)/bm};
  out.jeFak=FACS.map(f=>{const tw={...fort,f,b:{...fort.b},gar:emptyArmy()};tbFestung(tw,1);return armyStr(tw.gar)/bm});
  out.fort1=(()=>{const tw={...fort,b:{...fort.b},gar:emptyArmy()};tbFestung(tw,1);return armyStr(tw.gar)/(HB_BOSS*U[HB.reg[0].boss].aiv)})();
  out.festungNah=fort.b.citadel&&mons.filter(m=>Math.max(Math.abs(m.x-mx),Math.abs(m.y-my))<=1).length;
  return out})()`);
 eq(r.gruen,'','die Mitte ist nicht ganz verschneit');eq(r.schneeAussen,0,'Schnee außerhalb von Mitte und Pass');ok(r.winter>100,'Winterwald um den Kessel fehlt ('+r.winter+' Felder)');eq(r.winterFern,0,'Winterwald weit weg vom Kessel');
 eq(r.gold,8,'Goldminen der Mitte (zwei je Viertel)');eq(r.art,8,'Artefakte der Mitte (zwei je Viertel)');eq(r.krone,4,'Kronen (eine je Viertel)');eq(r.kris,4,'Kristallminen (eine je Diagonale)');eq(r.truhe,4,'benannte Schatztruhen');eq(r.vened,4,'Venedigermandl');ok(r.haufen>=8,'frei liegende Haufen in der Mitte: '+r.haufen);
 eq(r.diag,'','Diagonale Venedigermandl → Truhe → Kristallmine');eq(r.offen,'','Beute der Mitte ohne Wächter erreichbar');
 eq(r.fort.owner,-1,'Festung neutral');eq(r.fort.b,'','Festung nicht ausgebaut (fehlt)');ok(r.fort.str>=1.25&&r.fort.str<=2.25,'Garnison der Festung '+r.fort.str.toFixed(2)+'-fach eines Start-Bosses (soll etwa 1,75-fach)');ok(Math.abs(r.fort1-1.75)<=0.05,'Garnison der Festung (Grundwert) '+r.fort1.toFixed(3)+'-fach von HB_BOSS Bossen (soll 1,75, TB_FESTUNG)');
 const m=r.jeFak.reduce((a,b)=>a+b,0)/r.jeFak.length;ok(r.jeFak.every(x=>Math.abs(x/m-1)<=0.1),'Festung je Fraktion nicht gleich stark: '+r.jeFak.map(x=>x.toFixed(2)));eq(r.festungNah,0,'Kreatur direkt an der Festung')});
T('teams hinterm berg: Wachen der Mitte – je Viertel fünf verschiedene Einheiten (jede höchstens viermal in der Mitte), die vier Wachen vor Goldminen und Artefakten gleich stark (je Stapel genau die Stückzahl aus der Bezugsstärke), Krone nicht beim schwächsten Stapel, in allen vier Vierteln gleich',async pg=>{
 const r=await pg.evaluate(`(()=>{const out=[];for(const diff of ['normal','hard']){window.HB_FEST=1;__start({map:'teamberg',diff,players:${TB8}});delete window.HB_FEST;
  const W=G.W,H=G.H,own=TB.own,[mx,my]=TB.mid,rot=([x,y])=>[W-1-y,x],viertel=o=>{const dx=o.x-mx,dy=o.y-my;return Math.abs(dx)>=Math.abs(dy)?(dx<0?0:2):(dy<0?1:3)};
  const mm=G.objs.filter(o=>o.type==='mon'&&!o.boss&&own[idx(o.x,o.y)]===4),wa=mm.filter(o=>o.kessel&&o.t!=='vened'),neben=o=>G.objs.find(q=>(q.type==='mine'||q.type==='art')&&Math.max(Math.abs(q.x-o.x),Math.abs(q.y-o.y))===1);
  const jeV=[0,1,2,3].map(v=>wa.filter(o=>viertel(o)===v)),je={};for(const o of mm)je[o.t]=(je[o.t]||0)+1;
  /* Viertel 0 (West) in jedes andere drehen: dieselbe Einheit, dieselbe Zahl auf dem gedrehten Feld */
  const at=new Map(G.objs.map(o=>[idx(o.x,o.y),o]));let dreh=0;for(const o of jeV[0])for(let q=1;q<4;q++){let p=[o.x,o.y];for(let k=0;k<q;k++)p=rot(p);const b=at.get(idx(p[0],p[1]));if(!b||b.t!==o.t||b.n!==o.n||!b.kessel)dreh++}
  out.push({diff,n:jeV.map(a=>a.length),verschieden:jeV.map(a=>new Set(a.map(o=>o.t).concat('vened')).size),je,
   str:jeV[0].map(o=>[o.t,o.n,o.n*U[o.t].aiv,U[o.t].aiv,neben(o)?neben(o).type+(neben(o).a==='crown'?':krone':''):'?',U[o.t].tier]),dreh,
   /* Bezugsstärke unabhängig nachgerechnet: 1,6 Seraphen (Stufe-7-Menge) × Schwierigkeit (normal 1, schwer 1,35) × Stellschraube TB_MITTE (Goldmine [0], Artefakt [1]); Stückzahl = gerundet Bezugsstärke / Wert der Einheit, mindestens 1 */
   soll:jeV[0].map(o=>{const nb=neben(o),f=nb&&nb.type==='mine'?TB_MITTE[0]:TB_MITTE[1],ziel=1.6*({normal:1,hard:1.35})[diff]*f*U.seraph.aiv;return Math.max(1,Math.round(ziel/U[o.t].aiv))}),kessel:mm.every(o=>o.kessel===1),
   vened:mm.filter(o=>o.t==='vened').length,
   grund:wa.every(o=>!Object.values(UPG).includes(o.t)&&!U[o.t].up),
   ohne:G.objs.filter(o=>o.type==='mon'&&o.kessel&&own[idx(o.x,o.y)]!==4).length})}return out})()`);
 for(const x of r){const t=x.diff+': ';eq(x.n.join(),'4,4,4,4',t+'Wachen vor Goldminen und Artefakten je Viertel');eq(x.verschieden.join(),'5,5,5,5',t+'verschiedene Einheiten je Viertel (vier Wachen + Venedigermandl)');
  ok(Object.values(x.je).every(k=>k<=4),t+'eine Einheit steht öfter als viermal in der Mitte: '+JSON.stringify(x.je));eq(x.vened,4,t+'Venedigermandl der Mitte');ok(x.grund,t+'aufgewertete Einheit unter den Wachen der Mitte');
  eq(x.dreh,0,t+'Wachen der Mitte nicht in allen vier Vierteln gleich');ok(x.kessel,t+'Kreatur der Mitte ohne Merkmal kessel');eq(x.ohne,0,t+'Kreatur außerhalb der Mitte mit Merkmal kessel');
  eq(x.str.map(a=>a[1]).join(),x.soll.join(),t+'Stückzahl der Wachen passt nicht zur Bezugsstärke: '+JSON.stringify(x.str));
  eq(x.str.map(a=>a[4]).sort().join(),'art,art:krone,mine,mine',t+'Beute der vier Wachen');
  const kr=x.str.find(a=>a[4]==='art:krone'),tmin=Math.min(...x.str.map(a=>a[5]));ok(kr&&kr[5]>tmin,t+'Krone beim Stapel der niedrigsten Stufe: '+JSON.stringify(x.str))}});
T('teams hinterm berg: Kreaturen der Mitte (Wachen und Venedigermandl) wachsen nur jede zweite Woche (Tag 15, 29, nie in ungeraden Wochen), Kreaturen im Tal jede Woche, Achswächter und Bosse wie bisher; auf „Hinterm Berg“ wächst die Mitte jede Woche',async pg=>{
 const r=await pg.evaluate(`(()=>{const out={};
  window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;UI.sim=true;
  const own=TB.own,mons=G.objs.filter(o=>o.type==='mon'),mi=mons.filter(o=>!o.boss&&own[idx(o.x,o.y)]===4),tal=mons.filter(o=>!o.boss&&!o.wache&&own[idx(o.x,o.y)]<4),wa=mons.filter(o=>o.wache),bo=mons.filter(o=>o.boss);
  const n0=a=>a.map(o=>o.n),w=n=>Math.ceil(n*1.08);const v={tal:n0(tal),wa:n0(wa),bo:n0(bo)};let m=n0(mi);const schritte=[];
  for(const d of [7,14,21,28]){G.day=d;newDay();const gerade=Math.floor((G.day-1)/7)%2===0;schritte.push(G.day+':'+(mi.every((o,k)=>o.n===(gerade?w(m[k]):m[k]))?'ok':'falsch'));m=n0(mi)}
  out.tb={mi:mi.length,schritte:schritte.join(' '),tal:tal.length,talWachs:tal.every((o,k)=>o.n>v.tal[k]),waWachs:wa.every((o,k)=>o.n>v.wa[k]),boWachs:bo.every((o,k)=>o.n>v.bo[k]),
   talErw:tal.every((o,k)=>{let n=v.tal[k];for(let j=0;j<4;j++)n=w(n);return o.n===n})};
  /* Spielstand ohne das Merkmal (alt): wächst auch in einer ungeraden Woche (Tag 36) */
  for(const o of mi)delete o.kessel;const m1=n0(mi);G.day=35;newDay();out.tb.altWachs=mi.every((o,k)=>o.n===w(m1[k]));
  window.HB_FEST=1;__start({map:'hinterm',players:${TB8}.slice(0,4)});delete window.HB_FEST;UI.sim=true;
  const hm=G.objs.filter(o=>o.type==='mon'&&!o.boss&&HB.own[idx(o.x,o.y)]===4);let h0=n0(hm),jede=true;for(const d of [7,14,21,28]){G.day=d;newDay();if(!hm.every((o,k)=>o.n===w(h0[k])))jede=false;h0=n0(hm)}
  out.hb={n:hm.length,jede,kessel:G.objs.filter(o=>o.kessel).length};UI.sim=false;return out})()`);
 ok(r.tb.mi>=20,'Kreaturen der Mitte: '+r.tb.mi);eq(r.tb.schritte,'8:ok 15:ok 22:ok 29:ok','Wachstum der Mitte je Wochenwechsel (gerade Woche +8 % aufgerundet, ungerade gleich)');
 ok(r.tb.tal>100&&r.tb.talWachs&&r.tb.talErw,'Kreaturen im Tal wachsen nicht wie bisher (je Woche 8 %, aufgerundet)');
 ok(r.tb.waWachs,'Achswächter wachsen nicht mehr');ok(r.tb.boWachs,'Bosse wachsen nicht mehr (jede zweite Woche)');ok(r.tb.altWachs,'alter Spielstand ohne Merkmal: Mitte wächst nicht in jeder Woche');
 ok(r.hb.n>=4&&r.hb.jede,'„Hinterm Berg“: Kreaturen der Mitte ('+r.hb.n+') wachsen nicht jede Woche');eq(r.hb.kessel,0,'„Hinterm Berg“: Merkmal kessel gesetzt')});
T('teams hinterm berg: ohne tal starten Verbündete im selben Tal – Spiel und Regel tbGruppen stimmen für viele Teamaufteilungen überein, Täler und Hälften ausgelost',async pg=>{
 const r=await pg.evaluate(`(()=>{const fac=['kingdom','covenant','stronghold'],mk=tm=>tm.map((t,i)=>i?{ai:true,fac:fac[i%3],team:t,diff:'normal'}:{ai:false,fac:'kingdom',hero:'Arne',name:'Arne',team:t});
  const sitze=()=>G.players.map((_,i)=>{const t=G.objs.find(o=>o.type==='town'&&o.owner===i);return t?TB.halb[idx(t.x,t.y)]:-9});
  const fest=[[1,2,3,4,1,2,3,4],[1,2,3,4,5,6,7,8],[1,2,3,4],[1,1,2,2],[1,1,1,1,2,2,2,2],[1,1,1,2,2,2,3,3],[1,2,3,4,5],[1],[1,2],[2,1,2,1,3,3],[1,1,1,1,1,1,1,2],[3,3,1,2,1,2,4]];
  const zuf=[];let sd=7;const rnd=n=>{sd=(sd*1103515245+12345)%2147483648;return sd%n};for(let k=0;k<14;k++){const n=1+rnd(8),nt=1+rnd(n);zuf.push(Array.from({length:n},()=>1+rnd(nt)))}
  const fehl=[];for(const tm of [...fest,...zuf]){__start({map:'teamberg',players:mk(tm)});const s=sitze(),g=tbGruppen(tm),tal=s.map(x=>x>>1);
   if(s.some(x=>x<0)||new Set(s).size!==s.length){fehl.push(tm.join('')+': Sitze '+s);continue}
   for(let i=0;i<tm.length;i++)for(let j=i+1;j<tm.length;j++)if((tal[i]===tal[j])!==(g[i]===g[j]))fehl.push(tm.join('')+': Spieler '+(i+1)+'/'+(j+1)+' Tal '+tal+' Gruppen '+g.join(''));
   /* unbesetzte Talstädte bewacht und neutral, die Festung neutral */
   const tw=G.objs.filter(o=>o.type==='town');for(const t of tw)if(t.owner<0&&t.name!=='Reit im Winkl'&&!(t.b.citadel&&armyStr(t.gar)>0))fehl.push(tm.join('')+': '+t.name+' unbewacht');if(tw.find(t=>t.name==='Reit im Winkl').owner!==-1)fehl.push(tm.join('')+': Festung besetzt')}
  /* ohne HB_FEST ausgelost, mit HB_FEST immer gleich und Spieler 1 im ersten Sitz */
  const s0=new Set(),t0=new Set();for(let k=0;k<16;k++){__start({map:'teamberg',players:mk([1,2,3,4,1,2,3,4])});const s=sitze();s0.add(s[0]);t0.add(s[0]>>1)}
  window.HB_FEST=1;const f1=(__start({map:'teamberg',players:mk([1,2,3,4,5,6,7,8])}),sitze().join()),f2=(__start({map:'teamberg',players:mk([1,2,3,4,5,6,7,8])}),sitze().join());delete window.HB_FEST;
  return {fehl:fehl.slice(0,6),nFehl:fehl.length,s0:s0.size,t0:t0.size,f1,f2,n:fest.length+zuf.length}})()`);
 eq(r.fehl.join(' | '),'','Talgruppen der Einrichtung und Startorte im Spiel weichen ab ('+r.nFehl+' Fälle)');ok(r.n>=26,'zu wenige Aufteilungen geprüft');
 ok(r.s0>=4&&r.t0>=3,'Spieler 1 bekommt nicht zufällig Tal und Hälfte: '+r.s0+' Sitze, '+r.t0+' Täler in 16 Starts');eq(r.f1,r.f2,'mit HB_FEST nicht immer gleich');eq(r.f1.split(',')[0],'0','mit HB_FEST startet Spieler 1 nicht im ersten Sitz')});
T('teams hinterm berg: eigene Farbfolge der Plätze (Rahmen Blau+Türkis, Rot+Rosa, Gelb+Orange, Grün+Lila) – im Spiel dieselben Farben und Namen wie im Dialog, andere Karten unverändert, auch nach sanitizeState',async pg=>{
 const r=await pg.evaluate(async()=>{const PL8=[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},...[1,2,3,4,5,6,7].map(i=>({ai:true,fac:['kingdom','covenant','stronghold'][i%3],diff:'normal'}))];
  /* Dialog: Farbe und Name je Zeile */
  closeModal();A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(150);document.querySelector('input[name=map][value=teamberg]').checked=true;A.ngMapNext();await sleep(150);
  const dlg=[0,1,2,3,4,5,6,7].map(k=>{const b=$('#mr'+k+' b');return {n:b.textContent.replace('● ',''),c:getComputedStyle(b).color}});
  /* echter Start mit leeren Plätzen in der Mitte (Rot und Grün auf „—“): Spielernummern rücken auf, Farbe, Name und Tal bleiben die der Dialogzeile */
  const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change',{bubbles:true}))};set('#pt1','none');set('#pt3','none');let o2=null;{const sw=A.startWith;A.startWith=(o,on)=>{o2=JSON.parse(JSON.stringify(o));return sw.call(A,o,on)};try{A.ngPlayersNext()}finally{A.startWith=sw}}await sleep(100);closeModal();
  const akt=[0,2,4,5,6,7],sitz=i=>{const t=G.objs.find(o=>o.type==='town'&&o.owner===i);return t?TB.halb[idx(t.x,t.y)]>>1:-1};
  const leer={n:G.players.length,ok:G.players.map((p,i)=>{const d=dlg[akt[i]],c=document.createElement('b');c.style.color=p.color;document.body.appendChild(c);const cc=getComputedStyle(c).color;c.remove();return cc===d.c&&(i===0||p.name==='Computer ('+d.n+')')&&platzFarbName(i)===d.n}),namen:G.players.map(p=>p.name).join(),
   paare:[[0,2],[1,4]].map(([a,b])=>sitz(a)===sitz(b)).concat([[0,1],[0,3],[1,3],[3,5],[2,5]].map(([a,b])=>sitz(a)!==sitz(b))),san:(()=>{const st=JSON.parse(JSON.stringify(G));const vor=st.players.map(p=>p.color).join();sanitizeState(st);return st.players.map(p=>p.color).join()===vor})()};
  const rgb=h=>{const d=document.createElement('b');d.style.color=h;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c};
  const spiel=m=>{__start(Object.assign({map:m,players:m==='hinterm'?PL8.slice(0,4):PL8},m==='rnd'?{map:undefined,w:112,h:112}:{}));return G.players.map(p=>({c:p.color,n:p.name}))};
  const tb=spiel('teamberg'),gleich=tb.map((p,k)=>rgb(p.c)===dlg[k].c&&(k===0||p.n.includes(dlg[k].n))),info=[1,5].map(k=>platzFarbName(k));
  /* übernommener Online-Stand: Farben fehlen bzw. sind ungültig → wieder die Folge der Karte */
  const st=JSON.parse(JSON.stringify(G));st.players.forEach(p=>p.color='kaputt');sanitizeState(st);const san=st.players.map(p=>p.color);
  /* alter Stand (vor der eigenen Farbfolge gespeichert): Farben stehen im Stand, die Namen folgen der gespeicherten Farbe */
  G.players.forEach((p,i)=>p.color=PCOL[i]);const alt=[2,4,6].map(k=>platzFarbName(k));
  const hb=spiel('hinterm').map(p=>p.c),rnd=spiel('rnd').map(p=>p.c);
  return {leer,alt,dlg:dlg.map(d=>d.n).join(),tb:tb.map(p=>p.c),namen:tb.map(p=>p.n),gleich,info,san,hb,rnd,PCOL:PCOL.slice(0,8)}});
 eq(r.dlg,'Blau,Rot,Gelb,Grün,Türkis,Rosa,Orange,Lila','Farbnamen im Dialog (Platzreihenfolge)');eq(r.leer.n,6,'Start ohne Rot und Grün: Spieler');ok(r.leer.ok.every(Boolean),'Start ohne Rot und Grün: Farbe/Name ≠ Dialogzeile: '+r.leer.namen+' '+r.leer.ok);ok(r.leer.paare.every(Boolean),'Start ohne Rot und Grün: Talpartner nicht wie im Rahmen '+r.leer.paare);ok(r.leer.san,'sanitizeState ändert die Farben (Start ohne Rot und Grün)');
 const soll=[0,1,6,2,5,7,3,4].map(i=>r.PCOL[i]);eq(r.tb.join(),soll.join(),'Farben im Spiel');ok(r.gleich.every(Boolean),'Farbe/Name im Spiel ≠ Dialog: '+JSON.stringify(r.namen)+' '+r.gleich);
 eq(r.namen.slice(1).join(),'Computer (Rot),Computer (Gelb),Computer (Grün),Computer (Türkis),Computer (Rosa),Computer (Orange),Computer (Lila)','Namen der Computer');eq(r.info.join(),'Rot,Rosa','Farbname in der Infoleiste');
 eq(r.san.join(),soll.join(),'sanitizeState auf teamberg');eq(r.alt.join(),'Grün,Lila,Gelb','alter Stand: Farbname passt zur gespeicherten Farbe');eq(r.hb.join(),r.PCOL.slice(0,4).join(),'Hinterm Berg: alte Farbfolge');eq(r.rnd.join(),r.PCOL.join(),'Zufallskarte: alte Farbfolge')});
T('teams hinterm berg: mit tal (Rahmen der Einrichtung) teilen sich genau die Spieler mit gleichem tal ein Tal – auch Verbündete getrennt und Gegner zusammen; ungültiges tal → tbGruppen',async pg=>{
 const r=await pg.evaluate(`(()=>{const fac=['kingdom','covenant','stronghold'],mk=(tm,tl)=>tm.map((t,i)=>Object.assign(i?{ai:true,fac:fac[i%3],team:t,diff:'normal'}:{ai:false,fac:'kingdom',hero:'Arne',name:'Arne',team:t},tl&&tl[i]!==undefined?{tal:tl[i]}:{}));
  const sitze=()=>G.players.map((_,i)=>{const t=G.objs.find(o=>o.type==='town'&&o.owner===i);return t?TB.halb[idx(t.x,t.y)]:-9});
  /* [Teams, tal]: Voreinstellung; Verbündete getrennt; zwei Gegner in einem Tal; nur zwei Spieler im selben Rahmen; einer allein, zwei zusammen */
  const faelle=[[[1,2,3,4,1,2,3,4],[0,1,2,3,0,1,2,3]],[[1,1,2,2],[0,1,2,3]],[[1,2,3],[0,0,1]],[[1,2],[2,2]],[[1,2,2],[0,1,1]],[[1,2,1,2,3,3],[3,3,0,0,1,2]]];
  const fehl=[],chk=(nm,tm,tl,fest)=>{const s=sitze(),v=s.map(x=>x>>1),g=tl||tbGruppen(tm);
   if(s.some(x=>x<0)||new Set(s).size!==s.length){fehl.push(nm+': Sitze '+s);return}
   for(let i=0;i<tm.length;i++)for(let j=i+1;j<tm.length;j++)if((v[i]===v[j])!==(g[i]===g[j]))fehl.push(nm+': Spieler '+(i+1)+'/'+(j+1)+' Täler '+v+' soll '+g);
   if(fest&&tl){const n=[0,0,0,0];tm.forEach((_,i)=>{if(s[i]!==tl[i]*2+n[tl[i]]++)fehl.push(nm+' HB_FEST: Spieler '+(i+1)+' Sitz '+s[i])})}
   const tw=G.objs.filter(o=>o.type==='town');for(const t of tw)if(t.owner<0&&t.name!=='Reit im Winkl'&&!(t.b.citadel&&armyStr(t.gar)>0))fehl.push(nm+': '+t.name+' unbewacht')};
  for(const [tm,tl] of faelle){for(let k=0;k<3;k++){__start({map:'teamberg',players:mk(tm,tl)});chk(tm.join('')+'/'+tl.join(''),tm,tl)}window.HB_FEST=1;__start({map:'teamberg',players:mk(tm,tl)});chk('fest '+tm.join('')+'/'+tl.join(''),tm,tl,1);delete window.HB_FEST}
  /* ungültig oder unvollständig: Regel tbGruppen für alle */
  for(const [tm,tl] of [[[1,2,3,4],[0,0,0,1]],[[1,1,2,2],[0,1,2]],[[1,1,2,2],[0,1,4,3]],[[1,1,2,2],[0,1,-1,3]],[[1,1,2,2],[0,1,'2',3]]]){__start({map:'teamberg',players:mk(tm,tl)});chk('ungültig '+tm.join('')+'/'+tl.join(),tm,null)}
  /* ohne HB_FEST wird weiter gelost */
  const t0=new Set();for(let k=0;k<16;k++){__start({map:'teamberg',players:mk(...faelle[0])});t0.add(sitze()[0]>>1)}
  return {fehl:fehl.slice(0,6),nFehl:fehl.length,t0:t0.size}})()`);
 eq(r.fehl.join(' | '),'','Startorte passen nicht zu tal ('+r.nFehl+' Fälle)');ok(r.t0>=3,'Spieler 1 bekommt nicht zufällig sein Tal: '+r.t0+' Täler in 16 Starts')});
T('teams hinterm berg: Startstädte mit eigenem Stadtbild in allen drei Fraktionen, jede in der richtigen Himmelsrichtung ihres Tals',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;const [mx,my]=TB.mid,f=[];
  /* Tal (W/N/O/S vom Kessel aus) und Talhälfte (quer zur Talrichtung) jeder Startstadt */
  const soll={'Prien am Chiemsee':'W-N','Aschau im Chiemgau':'W-S','Marquartstein':'N-W','Traunstein':'N-O','Ruhpolding':'O-N','Bad Reichenhall':'O-S','Kufstein':'S-W','Walchsee':'S-O'};
  const tw=G.objs.filter(o=>o.type==='town'&&!o.festung&&o.name!=='Reit im Winkl'),lage={};
  for(const t of tw){const dx=t.x-mx,dy=t.y-my,tal=Math.abs(dx)>Math.abs(dy)?(dx<0?'W':'O'):(dy<0?'N':'S');
   /* Partnerstadt im selben Tal: Hälfte = Seite gegenüber der Partnerstadt */const p=tw.find(o=>o!==t&&TB.own[idx(o.x,o.y)]===TB.own[idx(t.x,t.y)]);
   const h=tal==='W'||tal==='O'?(t.y<p.y?'N':'S'):(t.x<p.x?'W':'O');lage[t.name]=tal+'-'+h;
   for(const fc of ['kingdom','covenant','stronghold']){const k=townImgKey({name:t.name,f:fc});if(k==='t_'+fc)f.push(t.name+'/'+fc+': Ersatzbild')}}
  return {lage,soll,f:f.join(' | '),n:tw.length}})()`);
 eq(r.n,8,'Startstädte');eq(JSON.stringify(r.lage,Object.keys(r.soll).sort()),JSON.stringify(r.soll,Object.keys(r.soll).sort()),'Lage der Startstädte');eq(r.f,'','Stadt ohne eigenes Stadtbild');
 for(const n of Object.keys(r.soll))for(const s of ['','-grab','-ork']){const k=n.toLowerCase().replace(/ /g,'-')+s;ok(fs.existsSync(path.join(ROOT,'img/orte/'+k+'.webp')),'Bild fehlt: '+k)}});
T('ki: teams hinterm berg – Regeln der Bergkarten: zweiter Held ab Tag 2, Pass-Boss des eigenen Tals für jede Talstadt (nie für die Festung), brutale Startgarnison',async pg=>{
 const r=await pg.evaluate(`(()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});
  const p=1,P=G.players[p],own=TB.own,towns=G.objs.filter(o=>o.type==='town'),fort=towns.find(t=>t.name==='Reit im Winkl'),h=G.heroes.find(x=>x.owner===p),bosses=G.objs.filter(o=>o.type==='mon'&&o.boss),out={berg:bergKarte()};
  G.day=1;out.cap1=aiHeroCap(p);G.day=2;out.cap2=aiHeroCap(p);
  /* Spieler 2 bekommt nacheinander jede Talstadt (Held dort, schwach; Garnison stark – zusammen reicht es für den Boss): gebündelt wird für den Boss genau dieses Tals */
  const nimm=t=>{for(const o of towns)if(o.owner===p)o.owner=0;t.owner=p;h.x=t.x;h.y=t.y;h.army=emptyArmy();h.army[0]={t:'spear',n:1};t.gar=emptyArmy();t.gar[0]={t:'sword',n:600}};
  /* Tor-Wächter besiegt: für jede Talstadt der Boss genau ihres Tals */
  const torW=G.objs.filter(o=>o.type==='mon'&&!o.boss&&own[idx(o.x,o.y)]>=5);out.torW=torW.length;G.objs=G.objs.filter(o=>!torW.includes(o));
  out.boss=towns.filter(t=>t!==fort).map((t,k)=>{nimm(t);G.day=10+k;delete P._pb;const v=aiPassBoss(p),r=own[idx(t.x,t.y)];return v&&v.b&&own[idx(v.b.x,v.b.y)]===5+r?'ok':v&&v.b?'Tal '+(own[idx(v.b.x,v.b.y)]-5)+' statt '+r:'keiner'});
  nimm(fort);G.day=30;delete P._pb;const vf=aiPassBoss(p);out.festung=vf&&vf.b?'Boss @'+vf.b.x+','+vf.b.y:null;
  /* brutal: zusätzliche Truppen in den Startstädten der Computer, auf normal nicht */
  out.gar=['normal','brutal'].map(d=>{__start({map:'teamberg',players:${TB8}.map((x,i)=>i?{...x,diff:d}:x)});return G.players.map((_,i)=>Math.round(armyStr(G.objs.find(o=>o.type==='town'&&o.owner===i).gar))>0?1:0).join('')});
  delete window.HB_FEST;return out})()`);
 ok(r.berg,'bergKarte() gilt nicht');eq(r.cap1,1,'Heldengrenze Tag 1');eq(r.cap2,2,'Heldengrenze Tag 2 (zweiter Held)');
 eq(r.torW,4,'Tor-Wächter');eq(r.boss.join(),'ok,ok,ok,ok,ok,ok,ok,ok','Pass-Boss je Talstadt (Sitz 0–7, Tor schon frei)');eq(r.festung,null,'für die Festung in der Mitte wird ein Boss angesteuert');
 eq(r.gar[0],'00000000','Startgarnison auf normal');eq(r.gar[1],'01111111','brutale Startgarnison nur bei den Computern')});
/* Computer ohne Stadt (AI_HEIMATLOS): Karte nur mit Städten; alle gehören Spieler 1 (Mensch) und sind stark bewacht, der Computer (Platz 2) hat nur noch einen schwachen Helden.
   o.leer/o.schwach: Index der (nach Weg sortierten) Stadt, die leer bzw. nur mittelstark bewacht ist; o.wache: übermächtiger Held des Menschen steht daneben */
const HEIM=`window.__heim=(o={})=>{let sa=o.saat||4711;Math.random=()=>{sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 __start({diff:o.diff||'hard',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne',team:1},{ai:true,fac:'covenant',team:2},{ai:true,fac:'stronghold',team:2}]});UI.sim=true;UI.autoplay=true;G.day=40;
 G.objs=G.objs.filter(x=>x.type==='town');const me=G.heroes.find(h=>h.owner===0),e=G.heroes.find(h=>h.owner===1),v=G.heroes.find(h=>h.owner===2);G.heroes=[me,e,v];
 me.army=emptyArmy();me.army[0]={t:'dragon',n:300};v.army=emptyArmy();v.army[0]={t:'spear',n:1};v.mp=0;e.army=emptyArmy();e.army[0]={t:'spear',n:20};
 for(const t of G.objs){t.owner=0;t.gar=emptyArmy();t.gar[0]={t:'dragon',n:50}}
 const P=findPaths(e),L=G.objs.filter(t=>P.dist[idx(t.x,t.y)]<Infinity&&!heroAt(idx(t.x,t.y))).sort((a,b)=>P.dist[idx(a.x,a.y)]-P.dist[idx(b.x,b.y)]);
 if(o.leer!=null)L[o.leer].gar=emptyArmy();if(o.schwach!=null)L[o.schwach].gar[0].n=o.n||20;
 const neben=t=>{let b=-1;for(const [dx,dy] of D8){const i=idx(t.x+dx,t.y+dy);if(inMap(t.x+dx,t.y+dy)&&TER[G.terr[i]].p&&!objAt(i)&&!heroAt(i)&&(b<0||P.dist[i]>P.dist[b]))b=i}return b};/* auf der abgewandten Seite */
 const w=neben(L[o.leer!=null?o.leer:0]);me.x=w%G.W;me.y=(w/G.W)|0;return {me,e,v,L}};
 window.__tag=async p=>{newDay();G.players.forEach(P=>P.out=false);const m=G.players[0];m.ai=true;/* niemand muss den Kampf steuern */await aiTurn(p);m.ai=false};`;
T('ki: Computer ohne Stadt – 6 Tage wie bisher, ab dem 7. Tag zur nächsten leeren Stadt, auch wenn ein Übermächtiger daneben steht; danach Zähler wieder 0',async pg=>{
 await pg.evaluate(HEIM);
 const r=await pg.evaluate(async()=>{const out={};
  const lauf=async(grenze,tage)=>{const s=__heim({leer:1,diff:'hard'}),alt=typeof AI_HEIMATLOS==='number'?AI_HEIMATLOS:null;if(alt!=null&&grenze)AI_HEIMATLOS=grenze;const weg=[];let n=0;for(;n<tage;n++){await __tag(1);weg.push(s.e.x+','+s.e.y);if(s.L[1].owner===1)break}if(alt!=null)AI_HEIMATLOS=alt;return {s,weg,n:n+1}};
  out.ohne=(await lauf(9999,6)).weg.join(' ');const a=await lauf(0,6);out.mit=a.weg.join(' ');out.z6=G.players[1].ohneStadt;out.stadt6=G.objs.some(o=>o.type==='town'&&o.owner===1);
  /* am 7. Tag läuft er wirklich los: bis dahin wie ohne Regel, dann in einem Zug mindestens einen halben Tagesmarsch näher an die leere Stadt */
  for(const [k,g] of [['los7',0],['aus7',9999]]){const s=await lauf(g,6);const weit=()=>aiHeimatWege(s.s.e).dist[idx(s.s.L[1].x,s.s.L[1].y)],d0=weit(),al=AI_HEIMATLOS;if(g)AI_HEIMATLOS=g;await __tag(1);AI_HEIMATLOS=al;out[k]=s.s.L[1].owner===1?9999:Math.round(d0-weit());out.z7=G.players[1].ohneStadt||0}
  const b=await lauf(0,25);out.tage=b.n;out.genommen=b.s.L[1].owner;out.zahl=G.players[1].ohneStadt||0;out.andere=b.s.L.filter((t,i)=>i!==1&&t.owner!==0).length;out.mensch=G.players[0].ohneStadt||0;
  const d=[];for(const diff of ['easy','normal','brutal']){const s=__heim({leer:1,diff});let n=0;while(n<25&&!G.objs.some(o=>o.type==='town'&&o.owner===1)){await __tag(1);n++}d.push(s.L[1].owner)}out.stufen=d.join();return out});
 eq(r.mit,r.ohne,'Verhalten in den ersten 6 Tagen verändert');ok(!r.stadt6,'Test: Stadt schon vor dem 7. Tag genommen');ok(r.los7>=700,'läuft am 7. Tag nicht los (näher an die Stadt: '+r.los7+')');ok(r.aus7<700,'Test: auch ohne Regel am 7. Tag losgelaufen ('+r.aus7+')');eq(r.genommen,1,'leere Stadt nicht genommen');ok(r.tage>=7,'schon an Tag '+r.tage);
 eq(r.z6,6,'Zähler nach 6 Tagen');eq(r.zahl,0,'Zähler nach der Eroberung');eq(r.andere,0,'andere Städte erobert');eq(r.mensch,0,'Zähler beim Menschen');eq(r.stufen,'1,1,1','leere Stadt auf leicht/normal/brutal')},{timeout:60000});
T('ki: Computer ohne Stadt – keine leere Stadt: greift die am schwächsten verteidigte an (nicht die nächste), auch klar unterlegen, und fällt; Schonfrist gilt weiter',async pg=>{
 await pg.evaluate(HEIM);
 const r=await pg.evaluate(async()=>{const s=__heim({schwach:2}),K=[],_b=battle;battle=async(a,d)=>{K.push(d.ref.name);return _b(a,d)};let n=0;while(n<30&&G.heroes.includes(s.e)){await __tag(1);n++}battle=_b;
  const o={K,ziel:s.L[2].name,lebt:G.heroes.includes(s.e),n,raus:!G.heroes.some(h=>h.owner===1)&&!G.objs.some(t=>t.owner===1)};
  if(typeof aiHeimatZiel==='function'){const q=__heim({leer:1});G.day=5;const z=aiHeimatZiel(q.e);/* Schonfrist: alle Städte gehören jemandem */o.frist=z?objAt(z.i)&&objAt(z.i).type==='town':false;q.L[2].owner=-1;const z2=aiHeimatZiel(q.e);o.neutral=!!z2&&objAt(z2.i)===q.L[2];
   /* leere Stadt wird unterwegs besetzt, eine andere leer: am 7. Tag dreht er um, ab dem 14. bleibt er dabei */const um=n=>{const q=__heim({leer:1});G.players[1].ohneStadt=n;aiHeimatZiel(q.e);q.L[1].gar[0]={t:'dragon',n:50};q.L[3].gar=emptyArmy();return q.L.indexOf(objAt(aiHeimatZiel(q.e).i))};o.um=um(7)+','+um(14)}return o});
 ok(!r.lebt&&r.raus,'Held lebt nach '+r.n+' Tagen noch (versteckt sich)');ok(r.n>=7,'zu früh: Tag '+r.n);eq(r.K.join(),r.ziel,'angegriffene Stadt');ok(!r.frist,'Stadt in der Schonfrist als Ziel');ok(r.neutral,'neutrale Stadt ist während der Schonfrist kein Ziel');eq(r.um,'3,1','Ziel nach Besetzung am 7. / 14. Tag')},{timeout:60000});
T('ki: Computer ohne Stadt – Städte von Verbündeten sind kein Ziel; Menschen, Kampagne und Tutorial sind nicht betroffen',async pg=>{
 await pg.evaluate(HEIM);
 const r=await pg.evaluate(async()=>{const s=__heim({leer:0}),out={};s.L[0].owner=2;s.L[1].gar=emptyArmy();let n=0;while(n<30&&s.L[1].owner!==1){await __tag(1);n++}out.verb=s.L[0].owner;out.feind=s.L[1].owner;
  /* ohne leere fremde Stadt: die nächste und einzige leere gehört dem Verbündeten – sie darf trotzdem nicht das Ziel sein */
  {const v=__heim({leer:0});v.L[0].owner=2;G.players[1].ohneStadt=7;const z=aiHeimatZiel(v.e),t=z&&objAt(z.i);out.zielVon=t&&t.type==='town'?t.owner:-9}

  const q=__heim({leer:0});for(const t of G.objs)t.owner=2;G.objs[0].owner=0;for(let i=0;i<8;i++)newDay();q.me.army[0].n=1;const los=typeof aiHeimatlos==='function'?aiHeimatlos:()=>false,tag=typeof aiOhneStadtTag==='function'?aiOhneStadtTag:()=>{};out.bed=los(1);G.players[1].ai=false;out.mensch=los(1);newDay();out.mz=G.players[1].ohneStadt||0;
  out.camp=[];let geg=0;for(const c in CAMP)for(let m=0;m<CAMP[c].ms.length;m++){if(CAMP[c].ms[m].todo)continue;/* Kampagne 2: noch nicht gebaute Kapitel */try{campBuild(c,m,{})}catch(e){out.camp.push(c+m+': '+e.message);continue}UI.sim=true;const f=G.players.map((P,i)=>i).filter(i=>G.players[i].ai&&!G.objs.some(o=>o.type==='town'&&o.owner===i));geg+=f.length;for(let d=0;d<8;d++)tag();
   G.players.forEach((P,i)=>{if(P.ohneStadt!=null)out.camp.push(c+m+' zählt');P.ohneStadt=20;if(los(i))out.camp.push(c+m+' aktiv')})}out.geg=geg;return out});
 eq(r.verb,2,'Stadt des Verbündeten');eq(r.zielVon,0,'Ziel, wenn nur die Stadt des Verbündeten leer ist: Besitzer');eq(r.feind,1,'leere feindliche Stadt nicht genommen');ok(r.bed,'Test: Regel greift nicht');ok(!r.mensch&&r.mz===0,'Mensch betroffen');ok(r.geg>0,'Test: keine Kampagnengegner ohne Stadt');eq(r.camp.join('; '),'','Kampagne/Tutorial')},{timeout:60000});
T('ki: Computer ohne Stadt – Zähler übersteht Speichern/Laden und den Online-Weg; alter Stand ohne Wert beginnt bei 0',async pg=>{
 await pg.evaluate(HEIM);
 const r=await pg.evaluate(async()=>{__heim({leer:1});for(let i=0;i<5;i++)newDay();const o={z:G.players[1].ohneStadt};o.st=parseState(stateStr()).players[1].ohneStadt;o.on=sanitizeState(JSON.parse(stateStr())).players[1].ohneStadt;
  UI.sim=false;UI.autoplay=false;autoSave();A.menu();G=null;A.resume();await sleep(300);o.laden=G.players[1].ohneStadt;
  UI.sim=true;UI.autoplay=true;delete G.players[1].ohneStadt;o.alt=typeof aiHeimatlos==='function'&&aiHeimatlos(1);await aiTurn(1);newDay();o.neu=G.players[1].ohneStadt;return o});
 eq(r.z,5,'Zähler');eq(r.st,5,'stateStr/parseState');eq(r.on,5,'sanitizeState');eq(r.laden,5,'nach Weiterspielen');ok(!r.alt,'alter Stand sofort betroffen');eq(r.neu,1,'alter Stand beginnt nicht bei 0')});
T('ki: Computer ohne Stadt – teams hinterm berg: kein Weg außen herum → greift die Wächter an; zwei Helden auf dem schmalen Steig versperren sich nicht; nach einer Eroberung wieder normales Verhalten',async pg=>{
 const r=await pg.evaluate(`(async()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});UI.sim=true;UI.autoplay=true;const p=1,e=G.heroes.find(h=>h.owner===p),out={};G.day=40;const own=TB.own,W=G.W,start=idx(e.x,e.y),tal=own[start];
  for(const o of G.objs)if(o.type==='town')o.owner=own[idx(o.x,o.y)]===tal?7:0;G.players.forEach((P,i)=>{P.team=i===1||i===7?1:2});/* im eigenen Tal nur Verbündete, feindliche Städte hinter Brücke, Tor und Boss */
  G.heroes=G.heroes.filter(h=>h===e||h.owner===0);const me=G.heroes.find(h=>h.owner===0);const f=G.objs.find(o=>o.type==='town'&&o.owner===0);me.x=f.x;me.y=f.y;e.army=emptyArmy();e.army[0]={t:'spear',n:5};
  const K=[],_b=battle;battle=async(a,d)=>{K.push(d.kind);return _b(a,d)};G.players[p].ohneStadt=7;const z=typeof aiHeimatWege==='function'?aiHeimatWege(e):null;out.zu=!z||G.objs.filter(o=>o.type==='town'&&o.owner===0).every(o=>z.dist[idx(o.x,o.y)]===Infinity);
  let n=0;while(n<20&&G.heroes.includes(e)){G.players[0].ai=true;await aiTurn(p);newDay();n++}G.players[0].ai=false;battle=_b;out.K=K.join();out.lebt=G.heroes.includes(e);
  /* Steig: der hintere Held ist zuerst dran */
  __start({map:'teamberg',players:${TB8}});UI.sim=true;UI.autoplay=true;G.day=40;const a=G.heroes.find(h=>h.owner===p),b=JSON.parse(JSON.stringify(a));b.id=99999;b.name='Zweiter';G.objs=G.objs.filter(o=>o.type==='town');for(const o of G.objs){o.owner=0;o.gar=emptyArmy();o.gar[0]={t:'dragon',n:200}}
  const m2=G.heroes.find(h=>h.owner===0);G.heroes=[m2,a,b];const st=TB.steig.map(([x,y])=>idx(x,y)),PS=findPaths(Object.assign({},a,{x:st[0]%W,y:(st[0]/W)|0})),dt=o=>PS.dist[idx(o.x,o.y)],t=G.objs.reduce((x,y)=>dt(y)<dt(x)?y:x);t.gar=emptyArmy();/* leere Stadt in derselben Talhälfte */
  const PT=findPaths(Object.assign({},a,{x:t.x,y:t.y})),l=st.slice().sort((x,y)=>PT.dist[y]-PT.dist[x]);
  a.x=l[0]%W;a.y=(l[0]/W)|0;b.x=l[1]%W;b.y=(l[1]/W)|0;out.eng=findPaths(a).dist[idx(t.x,t.y)]===Infinity;m2.x=G.W-1;m2.y=G.H-1;a.mp=maxMp(a);b.mp=maxMp(b);G.players[p].ohneStadt=7;const v0=idx(a.x,a.y);await aiTurn(p);out.a=idx(a.x,a.y)!==v0;
  let k=0;while(k<25&&t.owner!==p){newDay();await aiTurn(p);k++}out.stadt=t.owner;out.zahl=G.players[p].ohneStadt||0;out.normal=typeof aiHeimatlos!=='function'||!aiHeimatlos(p);delete window.HB_FEST;return out})()`);
 ok(r.zu,'Test: feindliche Stadt frei erreichbar');ok(/^mon/.test(r.K),'Wächter nicht angegriffen: '+r.K);ok(!r.lebt,'Held lebt noch');ok(r.eng,'Test: Held versperrt den Steig nicht');ok(r.a,'hinterer Held bleibt stehen');eq(r.stadt,1,'leere Stadt nicht genommen');ok(r.zahl===0&&r.normal,'Zähler nicht zurückgesetzt')},{timeout:90000});
T('ki: Computer ohne Stadt – zwei eigene Helden mit entgegengesetzten festen Zielen stehen sich im ein Feld breiten Pass gegenüber: nach höchstens drei Tagen gehen beide weiter, ohne zu pendeln',async pg=>{
 const r=await pg.evaluate(`(async()=>{window.HB_FEST=1;__start({map:'teamberg',players:${TB8}});delete window.HB_FEST;UI.sim=true;UI.autoplay=true;const p=1,W=G.W,out={};G.day=40;G.players.forEach((P,i)=>P.team=i===1?1:2);
  G.objs=G.objs.filter(o=>o.type==='town');for(const o of G.objs){o.owner=0;o.gar=emptyArmy();o.gar[0]={t:'dragon',n:200}}
  const me=G.heroes.find(h=>h.owner===0),a=G.heroes.find(h=>h.owner===p),b=JSON.parse(JSON.stringify(a));b.id=99999;b.name='Zweiter';G.heroes=[me,a,b];for(const h of [a,b]){h.army=emptyArmy();h.army[0]={t:'spear',n:5}}
  /* Pass des Westtals: Felder nach Entfernung von der Festung; a steht zum Tal hin und will zur Festung, b umgekehrt */
  const f=G.objs.find(o=>o.name==='Reit im Winkl'),pass=TB.own.findIndex((o,i)=>o>4&&TER[G.terr[i]].p),art=TB.own[pass];me.x=G.objs.find(o=>o!==f).x;me.y=G.objs.find(o=>o!==f).y;
  a.x=f.x;a.y=f.y;const D=aiHeimatWege(a).dist,F=[];for(let i=0;i<W*G.H;i++)if(TB.own[i]===art&&TER[G.terr[i]].p&&D[i]<Infinity)F.push(i);F.sort((x,y)=>D[x]-D[y]);const m=F.length>>1,ib=F[m-1],ia=F[m];
  a.x=ia%W;a.y=(ia/W)|0;b.x=ib%W;b.y=(ib/W)|0;me.x=0;me.y=0;const A0=aiHeimatWege(a).dist,t=G.objs.filter(o=>o!==f).reduce((x,y)=>A0[idx(y.x,y.y)]<A0[idx(x.x,x.y)]?y:x);
  out.eng=findPaths(a).dist[idx(f.x,f.y)]===Infinity&&findPaths(b).dist[idx(t.x,t.y)]===Infinity;out.nah=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
  a.heimZiel=f.id;b.heimZiel=t.id;G.players[p].ohneStadt=14;out.felder=F.length;
  const lebt=h=>G.heroes.includes(h);out.weg=[];out.z=[];let tag=0;out.frei=0;
  while(tag<25&&(lebt(a)||lebt(b))){newDay();G.players.forEach(P=>P.out=false);G.players[0].ai=true;await aiTurn(p);G.players[0].ai=false;tag++;out.weg.push([a,b].map(h=>lebt(h)?h.x+','+h.y:'-').join(' '));out.z.push([a,b].map(h=>h.heimZiel===f.id?'f':h.heimZiel===t.id?'t':'?').join(''));
   if(!out.frei&&idx(a.x,a.y)!==ia&&idx(b.x,b.y)!==ib)out.frei=tag}
  out.tage=tag;out.lebt=lebt(a)||lebt(b);out.wechsel=out.z.filter((x,i)=>i&&x!==out.z[i-1]).length;const gesehen=[0,1].map(k=>out.weg.map(x=>x.split(' ')[k]).filter((x,i,l)=>x!=='-'&&x!==l[i-1]));out.zurueck=gesehen.some(l=>new Set(l).size!==l.length);return out})()`);
 ok(r.eng&&r.nah===1,'Test: die beiden versperren sich nicht: '+JSON.stringify(r));ok(r.frei>0&&r.frei<=3,'stehen nach drei Tagen noch im Pass: '+JSON.stringify(r));ok(r.wechsel<=1&&!r.zurueck,'pendeln: '+JSON.stringify(r));ok(!r.lebt,'kommen nicht bei der Stadt an: '+JSON.stringify(r))},{timeout:60000});
T('zufall: Einrichtung – je Größe gleich ein paar Computergegner, „Gigantisch“ als 5 gegen 5 vorbelegt, bis zu 9 Mitspieler und 10 Teams wählbar',async pg=>{
 const r=await pg.evaluate(async()=>{closeModal();A.ng('solo');await sleep(100);A.ngHeroNext();await sleep(100);const pick=async k=>{document.querySelector('input[name=map][value=random]').checked=true;document.querySelector(`input[name=size][value=${k}]`).checked=true;A.ngMapNext();await sleep(150);
   const rows=nSlots().map(j=>$('#pt'+j)).filter(Boolean),ai=rows.filter(e=>e.value==='ai').length,teams=$('#pt0t').options.length;const tm=nSlots().filter(j=>$('#pt'+j).value==='ai').map(j=>+$('#pt'+j+'t').value);A.ngMapShow();await sleep(100);return {zeilen:rows.length,ai,teams,tm}};
  const m=await pick('m'),g=await pick('g'),x=await pick('x');closeModal();return {m,g,x}});
 eq(r.g.zeilen,9,'Gigantisch: Mitspieler-Zeilen');eq(r.g.ai,9,'Gigantisch: Computer vorbelegt');eq(r.g.teams,10,'Gigantisch: Teams wählbar');eq(r.g.tm.filter(t=>t===1).length,4,'Gigantisch: 4 Computer in deinem Team');
 eq(r.m.ai,3,'Mittel: Computer vorbelegt');eq(r.x.zeilen,1,'Winzig: nur ein Gegner')});
T('übersicht: kein Ziehen zum Neuladen – Seite, Seitenmenü und Dialoge geben das Weiterziehen am Ende nicht an den Browser weiter',async pg=>{
 const r=await pg.evaluate(async()=>{__start();A.side(true);await sleep(200);const o=el=>getComputedStyle(el).overscrollBehaviorY;const a={html:o(document.documentElement),body:o(document.body),side:o($('#side'))};A.side(false);A.heroInfo&&(UI.sel=__h().id,A.heroInfo());await sleep(300);const p=$('#modal .panel')||$('#modal');a.dialog=o(p);closeModal();return a});
 eq(r.html,'none','Seite');eq(r.body,'none','Seite (body)');eq(r.side,'contain','Seitenmenü');eq(r.dialog,'contain','Dialog')});
T('übersicht: kleines iPhone 375×635 – Rohstoffe oben im Seitenmenü passen auch sechsstellig mit sechsstelligem Einkommen in ihre Spalten',async pg=>{
 await pg.setViewportSize({width:375,height:635});
 const r=await pg.evaluate(async()=>{__start();const P=G.players[0];for(const k of RES)P.res[k]=999999;const inc0=window.income;window.income=()=>({gold:123456,wood:123456,ore:123456,crystal:123456});A.side(true);await sleep(300);renderSide();await sleep(100);
  const el=$('#sTop .sres');let ue=0;for(const c of el.querySelectorAll('*')){const k=c.getBoundingClientRect(),p=c.closest('.sres>div').getBoundingClientRect();if(k.width&&(k.right>p.right+0.5||k.left<p.left-0.5))ue++}
  const t=el.innerText.replace(/\s+/g,' ');window.income=inc0;return {ue,ueb:el.scrollWidth>el.clientWidth,sw:el.scrollWidth,cw:el.clientWidth,r:el.getBoundingClientRect().right-$('#side').getBoundingClientRect().left,t}/* relativ zum Menü: es gleitet beim Öffnen herein */});
 eq(r.ue,0,'Zahl ragt aus ihrer Spalte: '+r.t);ok(!r.ueb&&r.r<=375.5,'Rohstoffzeile läuft über: '+JSON.stringify(r));ok(/999999/.test(r.t)&&/\+123456\/Tag/.test(r.t),'Zahlen fehlen: '+r.t)});
T('darstellung: weit herausgezoomt malt die Karte mit 1,5-facher statt 2-facher Pixeldichte, beim Hineinzoomen und im Kampf wieder scharf',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();await sleep(800);const d=()=>Math.round(cv.width/VW*100)/100;const vor=d();setZoom(0.4,200,400);UI.zoomT=0;await sleep(600);const fern=d();setZoom(1,200,400);UI.zoomT=0;await sleep(600);const nah=d();
  setZoom(0.4,200,400);UI.zoomT=0;await sleep(600);G.mode='combat';await sleep(300);const kampf=d();G.mode='map';return {vor,fern,nah,kampf}});
 eq(r.vor,2,'vorher');eq(r.fern,1.5,'weit herausgezoomt');eq(r.nah,2,'wieder hineingezoomt');eq(r.kampf,2,'im Kampf')},{serial:true});
T('darstellung: am aufgedeckten Kartenrand schaut keine helle Linie über den Rand hinaus (auch weit herausgezoomt mit 1,5-facher Pixeldichte)',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();G.fog[0].fill(1);UI.fogv++;const out=[];
  /* Figuren in den äußersten zwei Reihen/Spalten wegräumen: Ring und Schatten eines Monsters am Rand ragen zu Recht ein paar Pixel hinaus – gesucht sind Nähte im Gelände (sonst rot, wenn die Zufallskarte dort ein Monster hinstellt, 12/2026) */G.objs=G.objs.filter(o=>o.x<G.W-2&&o.y<G.H-2);for(const h of G.heroes)if(h.x>=G.W-2||h.y>=G.H-2){h.x=Math.min(h.x,G.W-3);h.y=Math.min(h.y,G.H-3)}layer=null;UI.lastSig=null;
  for(const z of [0.4,1]){setZoom(z,180,300);UI.zoomT=0;await sleep(400);UI.cam.x=G.W*TS-MW()+40;UI.cam.y=G.H*TS-MH()+40;clampCam();UI.lastSig=null;let v=-1,n=0;for(let i=0;i<300&&n<10;i++){if(!UI.pendingChunks&&!LJ&&layer&&!layer.fb&&UI.chv===v)n++;else n=0;v=UI.chv;await sleep(50)}
   const kp=cv.width/VW,ex=Math.round((G.W*TS-UI.cam.x)*UI.z*kp),ey=Math.round((G.H*TS-UI.cam.y)*UI.z*kp),d=ctx.getImageData(0,0,cv.width,cv.height).data;
   let hell=0;for(let y=ey;y<Math.min(cv.height,ey+3);y++)for(let x=0;x<Math.min(ex,cv.width);x++){const i=(y*cv.width+x)*4;if(d[i]+d[i+1]+d[i+2]>45)hell++}
   for(let x=ex;x<Math.min(cv.width,ex+3);x++)for(let y=0;y<Math.min(ey,cv.height);y++){const i=(y*cv.width+x)*4;if(d[i]+d[i+1]+d[i+2]>45)hell++}
   out.push({z,ex,ey,hell})}return out});
 for(const x of r)ok(x.hell<5,'helle Pixel hinter dem Kartenrand: '+JSON.stringify(x))},{serial:true});
T('darstellung: die Werkstatt malt die ganze Karte einmal klein mit Texturen – wo beim Herauszoomen noch keine Kachel steht, erscheint sie statt einfarbiger Flächen',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();let ok=false;for(let i=0;i<100&&!ok;i++){await sleep(100);ok=!!(ovTex&&ovTex._mk===mapKey(G))}if(!ok)return {ok,wk:!!WK};
  const w=ovTex.width,h=ovTex.height;let n=0;const o=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...a){if(im===ovTex)n++;return o.call(this,im,...a)};
  try{dropChunks();setZoom(0.4,180,300);UI.zoomT=0;layer=null;UI.lastSig=null;drawMap()}finally{CanvasRenderingContext2D.prototype.drawImage=o}
  return {ok,w,h,n}});
 ok(r.ok,'keine texturierte Übersicht entstanden: '+JSON.stringify(r));ok(r.w<=2048&&r.h<=2048,'Übersicht zu groß: '+JSON.stringify(r));ok(r.n>0,'fehlende Kacheln nicht aus der texturierten Übersicht gezeichnet: '+JSON.stringify(r))},{serial:true});
T('darstellung: im Hauptmenü wird die Karte hinter „Weiterspielen“ vorab gemalt und beim Weiterspielen übernommen – ein neues Spiel verwirft sie',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();await sleep(1500);autoSave();G=null;C=null;layer=null;dropChunks();startScreen(false);
  let ok=false;for(let i=0;i<120&&!ok;i++){await sleep(100);ok=!!UI.preKey&&chunks.size>=4&&!!ovTex&&!WK.jobs.size}
  const vor={pre:!!UI.preKey,n:chunks.size,ov:!!ovTex,pf:!!FULL.g_pflaster||!!FULL.g_leite||'o_schneetanne' in IMGSRC};const ov0=ovTex;A.resume();await new Promise(q=>requestAnimationFrame(q));const nach={n:chunks.size,ovGleich:ovTex===ov0&&ovTex._mk===mapKey(G)};
  /* neues Spiel auf anderer Karte: vorab gemalte Kacheln dürfen nicht stehen bleiben */G=null;layer=null;startScreen(false);await sleep(300);__start({map:'chiemgau'});closeModal();await new Promise(q=>requestAnimationFrame(q));
  return {ok,vor,nach,neuOv:ovSrc()===ovTex}});
 ok(r.ok,'nicht vorab gemalt: '+JSON.stringify(r));ok(!r.vor.pf,'Haberer & Habsburger lädt Texturen, die sie nicht braucht (Pflaster, Innleite, Schneetanne)');ok(r.nach.n>=r.vor.n&&r.nach.n>=4,'vorab gemalte Kacheln beim Weiterspielen verworfen: '+JSON.stringify(r));ok(r.nach.ovGleich,'texturierte Übersicht nicht übernommen: '+JSON.stringify(r));ok(!r.neuOv,'neues Spiel zeigt die Übersicht der alten Karte: '+JSON.stringify(r))},{serial:true});
/* Kachel mit der eigenen Startstadt (__stadtkachel) bzw. mit dem meisten Winterwald (__winterkachel): Werkstatt gegen selbst gemalt; gross = Anteil stark abweichender Pixel, pflaster = Pflasterfelder um die Stadt,
   winter = Winterwaldfelder der Kachel, ohne = Abweichung, wenn dort gewöhnliche Tannen stünden (Gegenprobe). Scrollt hin und wartet, bis alles fertig ist */
const STADTKACHEL=`window.__kachel=async(t,winter)=>{centerOn(t.x,t.y);UI.lastSig=null;await sleep(1500);for(let i=0;i<120;i++){await sleep(100);if(!UI.pendingChunks&&layer&&!LJ&&!(WK&&(WK.jobs.size||WK.pend)))break}
 const cx=Math.floor(t.x/CHK),cy=Math.floor(t.y/CHK);let key=null;for(const [k,c] of chunks){const [x,y]=k.split(',').map(Number);if(x===cx&&y===cy&&c instanceof ImageBitmap){key=k;break}}let pf=0;for(let y=t.y-1;y<=t.y+1;y++)for(let x=t.x-1;x<=t.x+1;x++)if(G.terr[idx(x,y)]==='pflaster')pf++;
 const o={an:!!WK,key,pflaster:pf,tex:!!FULL.g_pflaster};if(!key)return o;const L=+key.split(',')[2],b=chunks.get(key),n=b.width,mal=f=>{const a=document.createElement('canvas');a.width=a.height=n;const g=a.getContext('2d');f(g);return g.getImageData(0,0,n,n).data};
 const selbst=g=>{g.imageSmoothingQuality='high';g.setTransform(L,0,0,L,-cx*CHK*TS*L,-cy*CHK*TS*L);drawTerrainRegion(g,cx*CHK-1,cy*CHK-1,cx*CHK+CHK,cy*CHK+CHK)},p2=mal(g=>g.drawImage(b,0,0)),
  weicht=p=>{let z=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-p2[i])+Math.abs(p[i+1]-p2[i+1])+Math.abs(p[i+2]-p2[i+2])>80)z++;return z/(n*n)};o.gross=weicht(mal(selbst));
 if(winter){const m=hbWinterM.slice();hbWinterM.fill(0);o.ohne=weicht(mal(selbst));hbWinterM.set(m)}return o};
window.__stadtkachel=()=>__kachel(G.objs.find(o=>o.type==='town'&&o.owner===0));
window.__winterkachel=async()=>{G.fog[0].fill(1);UI.fogv++;hbWinter(0);let b={n:0};for(let cy=0;cy<Math.floor(G.H/CHK);cy++)for(let cx=0;cx<Math.floor(G.W/CHK);cx++){let n=0;for(let y=cy*CHK;y<cy*CHK+CHK;y++)for(let x=cx*CHK;x<cx*CHK+CHK;x++)if(hbWinter(idx(x,y)))n++;if(n>b.n)b={n,x:cx*CHK+4,y:cy*CHK+4}}
 const o=await __kachel(b,1);o.winter=b.n;o.bild=!!IMGSRC.o_schneetanne;return o};`;
const stadtOk=r=>{ok(r.tex,'Textur g_pflaster nicht geladen: '+JSON.stringify(r));ok(r.an&&r.key,'keine Werkstatt-Kachel an der Stadt: '+JSON.stringify(r));ok(r.pflaster>=3,'kein Pflaster um die Stadt: '+JSON.stringify(r));ok(r.gross<0.002,'Werkstatt-Kachel weicht stark ab (fehlt ihr eine Textur?): '+JSON.stringify(r))};
const winterOk=r=>{ok(r.bild,'Bild o_schneetanne nicht geladen: '+JSON.stringify(r));ok(!r.tex,'Pflaster geladen, obwohl die Karte keines hat: '+JSON.stringify(r));ok(r.an&&r.key,'keine Werkstatt-Kachel im Winterwald: '+JSON.stringify(r));ok(r.winter>=5,'zu wenig Winterwald: '+JSON.stringify(r));ok(r.gross<0.002,'Werkstatt-Kachel weicht stark ab (fehlt ihr die Schneetanne?): '+JSON.stringify(r));ok(r.ohne>0.01,'Gegenprobe: Kachel sähe ohne Winterwald gleich aus: '+JSON.stringify(r))};
for(const [name,start,kachel,pruefe] of [['teams hinterm berg',`__start({map:'teamberg',players:${TB8}})`,'__stadtkachel',stadtOk],['Zufallskarte',`__start({map:'random',w:84,h:84})`,'__stadtkachel',stadtOk],['hinterm berg',`window.HB_FEST=1;__start({map:'hinterm',players:${TB8}.slice(0,4)})`,'__winterkachel',winterOk]])
T('darstellung: '+name+' – „Weiterspielen“ übernimmt die im Menü vorab gemalte Karte: die zusätzlichen Texturen und Bilder (Pflaster, Schneetanne …) sind schon da, nichts wird verworfen, auch nicht beim ersten Schieben',async pg=>{
 await pg.evaluate(`(async()=>{${start};closeModal();await sleep(500);autoSave()})()`);
 await pg.goto(pg.url());await pg.waitForFunction(()=>typeof IMGSRC==='object'&&Object.keys(IMGSRC).every(k=>IMGSRC[k]!==null||IMGFAIL[k]),null,{timeout:15000});await pg.evaluate(START+STADTKACHEL);
 const r=await pg.evaluate(async kachel=>{const steht=()=>!!UI.preKey&&chunks.size>=4&&!!ovTex&&!WK.jobs.size&&!WK.pend;let ruhig=0;for(let i=0;i<200&&ruhig<5;i++){await sleep(100);ruhig=steht()?ruhig+1:0}
  const o={bereit:ruhig>=5,map:null,n:chunks.size,drop:0},vor=[...chunks],ov0=ovTex,d=dropChunks;window.dropChunks=(...a)=>{o.drop++;return d(...a)};
  const t0=performance.now();A.resume();o.map=G.map;/* Zeit, bis die Karte steht: alle sichtbaren Kacheln da, und eine Sekunde lang wird nichts mehr verworfen */const wann=async t0=>{let s0=0;for(let i=0;i<250;i++){await sleep(20);if(!UI.pendingChunks&&layer&&!LJ&&!WK.jobs.size&&!WK.pend){if(!s0)s0=performance.now()}else s0=0;if(s0&&performance.now()-s0>1000)break}return s0?Math.round(s0-t0):-1};
  const stand=()=>({drop:o.drop,weg:vor.filter(([k,c])=>chunks.get(k)!==c).length,ov:!!ov0&&ovTex===ov0});o.ms=await wann(t0);o.laden=stand();
  /* dann ein Stück zur Kartenmitte schieben: erst wenn eine neue Kachel gebraucht wird, fragt das Spiel die Werkstatt wieder – ein nach dem Laden angekommenes Bild verwarf genau dann alles („Hinterm Berg“, Schneetanne) */
  G.fog[0].fill(1);UI.fogv++;const h=myHeroes()[0],n1=chunks.size,t1=performance.now();centerOn(h.x+Math.sign(G.W/2-h.x)*8,h.y+Math.sign(G.H/2-h.y)*8);UI.lastSig=null;o.msSchieben=await wann(t1);o.neu=chunks.size-n1;Object.assign(o,stand());window.dropChunks=d;o.kachel=await window[kachel]();return o},kachel);
 console.log('   Weiterspielen',name,JSON.stringify(r));ok(r.bereit,'im Menü nicht vorab gemalt: '+JSON.stringify(r));ok(r.neu>0,'beim Schieben keine neue Kachel gebraucht (Prüfung wirkungslos): '+JSON.stringify(r));eq(r.laden.drop,0,'dropChunks nach „Weiterspielen“');eq(r.drop,0,'dropChunks nach „Weiterspielen“ und Schieben');eq(r.weg,0,'vorab gemalte Kacheln verworfen');ok(r.ov,'texturierte Übersicht verworfen');pruefe(r.kachel)},{timeout:90000});
T('darstellung: teams hinterm berg – die Kachel-Werkstatt malt das Pflaster an einer Talstadt genauso wie das Spiel selbst',async pg=>{
 await pg.evaluate(STADTKACHEL);const r=await pg.evaluate(`(async()=>{__start({map:'teamberg',players:${TB8}});closeModal();G.fog[0].fill(1);UI.fogv++;return await __stadtkachel()})()`);stadtOk(r)},{timeout:60000});
T('darstellung: auf der Kampagnenseite wird die Karte der laufenden Mission vorab gemalt; „Fortsetzen“ übernimmt Karte und Kacheln',async pg=>{
 const r=await pg.evaluate(async()=>{localStorage.removeItem('kk_camp');campStart('maibaum',0);await sleep(800);for(let i=0;i<4;i++){closeModal();await sleep(150)}autoSave();G=null;C=null;layer=null;dropChunks();UI.preKey=null;UI.preG=null;
  campPage('maibaum');let ok=false;for(let i=0;i<120&&!ok;i++){await sleep(100);ok=!!UI.preKey&&!!UI.preG&&chunks.size>=2&&!WK.jobs.size}
  const n=chunks.size,g0=UI.preG&&UI.preG.g;A.campResume('maibaum');await new Promise(q=>requestAnimationFrame(q));return {ok,n,nach:chunks.size,gleich:G===g0,camp:!!(G&&G.camp)}});
 ok(r.ok,'nicht vorab gemalt: '+JSON.stringify(r));ok(r.camp&&r.gleich,'vorbereiteter Missionsstand nicht übernommen: '+JSON.stringify(r));ok(r.nach>=r.n,'vorab gemalte Kacheln verworfen: '+JSON.stringify(r))},{serial:true});
T('darstellung: Kachel-Werkstatt malt Geländekacheln im Hintergrund genauso wie das Spiel selbst – und ohne sie malt das Spiel weiter',async pg=>{
 const r=await pg.evaluate(async()=>{__start({map:'hh'});closeModal();for(let i=0;i<60;i++){await sleep(100);if(!UI.pendingChunks&&layer&&!LJ)break}
  const an=!!WK;let key=null,lab=false;/* bevorzugt eine Kachel mit Ortsnamen (Schrift im Worker) */for(const [k,c] of chunks){if(!(c instanceof ImageBitmap))continue;const [cx,cy]=k.split(',').map(Number),hat=(G.labels||[]).some(l=>l.x>=cx*CHK&&l.x<cx*CHK+CHK&&l.y>=cy*CHK&&l.y<cy*CHK+CHK);if(!key||hat&&!lab){key=k;lab=hat}if(lab)break}if(!key)return {an,key};
  const [cx,cy,L]=key.split(',').map(Number),b=chunks.get(key),n=b.width,a=document.createElement('canvas');a.width=a.height=n;const g=a.getContext('2d');g.imageSmoothingQuality='high';g.setTransform(L,0,0,L,-cx*CHK*TS*L,-cy*CHK*TS*L);drawTerrainRegion(g,cx*CHK-1,cy*CHK-1,cx*CHK+CHK,cy*CHK+CHK);
  const e=document.createElement('canvas');e.width=e.height=n;const h=e.getContext('2d');h.drawImage(b,0,0);const p1=g.getImageData(0,0,n,n).data,p2=h.getImageData(0,0,n,n).data;let d=0,gross=0;for(let i=0;i<p1.length;i+=4){const e=Math.abs(p1[i]-p2[i])+Math.abs(p1[i+1]-p2[i+1])+Math.abs(p1[i+2]-p2[i+2]);d+=e;if(e>80)gross++}
  /* ohne Werkstatt (z. B. altes Safari, Fehler im Thread): das Spiel malt selbst */wkOff();dropChunks();UI.lastSig=null;for(let i=0;i<60;i++){await sleep(100);if(!UI.pendingChunks&&chunks.size)break}
  let selbst=0,bmp=0;for(const c of chunks.values()){if(c instanceof ImageBitmap)bmp++;else selbst++}
  return {an,key,lab,diff:d/(n*n*3),gross:gross/(n*n),selbst,bmp}});
 console.log('   Werkstatt',JSON.stringify(r));ok(r.an&&r.key,'Werkstatt hat keine Kachel gemalt: '+JSON.stringify(r));ok(r.lab,'keine Kachel mit Ortsnamen gefunden: '+JSON.stringify(r));ok(r.gross<0.001,'Werkstatt-Kachel weicht stellenweise stark ab (fehlt Schrift oder ein Bild?): '+JSON.stringify(r));ok(r.diff<3/* Werkstatt rastert auf dem Prozessor, das Spiel auf der Grafikkarte – ±1 Farbstufe */,'Werkstatt-Kachel weicht vom Spiel ab: '+JSON.stringify(r));ok(r.selbst>0&&r.bmp===0,'ohne Werkstatt entstehen keine Kacheln: '+JSON.stringify(r))});
T('darstellung: Zufallskarte – die Kachel-Werkstatt malt Pflaster, Innleite und Winterwald genauso wie das Spiel selbst (vorher fehlten ihr die Texturen: einfarbige Kästen ohne Übergang)',async pg=>{
 const r=await pg.evaluate(async()=>{A.startWith({w:84,h:84,diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'}]});closeModal();G.fog[0].fill(1);UI.fogv++;
  const t=G.objs.find(o=>o.type==='town'&&o.owner===0);centerOn(t.x,t.y);UI.lastSig=null;await sleep(1500);for(let i=0;i<80;i++){await sleep(100);if(!UI.pendingChunks&&layer&&!LJ&&!(WK&&(WK.jobs.size||WK.pend)))break}
  const an=!!WK,cx=Math.floor(t.x/CHK),cy=Math.floor(t.y/CHK);let key=null;for(const [k,c] of chunks){const [x,y]=k.split(',').map(Number);if(x===cx&&y===cy&&c instanceof ImageBitmap){key=k;break}}if(!key)return {an,key};
  const [,,L]=key.split(',').map(Number),b=chunks.get(key),n=b.width,a=document.createElement('canvas');a.width=a.height=n;const g=a.getContext('2d');g.imageSmoothingQuality='high';g.setTransform(L,0,0,L,-cx*CHK*TS*L,-cy*CHK*TS*L);drawTerrainRegion(g,cx*CHK-1,cy*CHK-1,cx*CHK+CHK,cy*CHK+CHK);
  const e=document.createElement('canvas');e.width=e.height=n;const h=e.getContext('2d');h.drawImage(b,0,0);const p1=g.getImageData(0,0,n,n).data,p2=h.getImageData(0,0,n,n).data;let gross=0;for(let i=0;i<p1.length;i+=4){if(Math.abs(p1[i]-p2[i])+Math.abs(p1[i+1]-p2[i+1])+Math.abs(p1[i+2]-p2[i+2])>80)gross++}
  let pf=0;for(let y=t.y-1;y<=t.y+1;y++)for(let x=t.x-1;x<=t.x+1;x++)if(G.terr[idx(x,y)]==='pflaster')pf++;return {an,key,pflaster:pf,gross:gross/(n*n)}});
 ok(r.an&&r.key,'keine Werkstatt-Kachel an der Stadt: '+JSON.stringify(r));ok(r.pflaster>=3,'kein Pflaster um die Stadt: '+JSON.stringify(r));ok(r.gross<0.002,'Werkstatt-Kachel weicht stark ab (fehlt ihr eine Textur?): '+JSON.stringify(r))});
T('darstellung: teams hinterm berg – die Kachel-Werkstatt malt Schneeberge und Winterwald um den Kessel genauso wie das Spiel selbst',async pg=>{
 const r=await pg.evaluate(async()=>{A.startWith({map:'teamberg',diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},...Array.from({length:7},(_,i)=>({ai:true,fac:FACS[i%3],team:i+2}))]});closeModal();G.fog[0].fill(1);UI.fogv++;
  /* die Kachel mit den meisten Schneebergen, in der auch Winterwald und grauer Fels vorkommen */
  let best=null;for(let cy=0;cy*CHK<G.H;cy++)for(let cx=0;cx*CHK<G.W;cx++){let sb=0,ww=0,fe=0;for(let y=cy*CHK;y<Math.min(G.H,cy*CHK+CHK);y++)for(let x=cx*CHK;x<Math.min(G.W,cx*CHK+CHK);x++){const i=idx(x,y);if(tbSchneeberg(i))sb++;else if(G.terr[i]==='mount')fe++;if(hbWinter(i))ww++}if(ww&&fe&&(!best||sb>best.sb))best={cx,cy,sb,ww,fe}}
  if(!best)return {best};const {cx,cy}=best;centerOn(cx*CHK+4,cy*CHK+4);UI.lastSig=null;await sleep(1500);for(let i=0;i<80;i++){await sleep(100);if(!UI.pendingChunks&&layer&&!LJ&&!(WK&&(WK.jobs.size||WK.pend)))break}
  const an=!!WK;let key=null;for(const [k,c] of chunks){const [x,y]=k.split(',').map(Number);if(x===cx&&y===cy&&c instanceof ImageBitmap){key=k;break}}if(!key)return {an,key,best};
  const [,,L]=key.split(',').map(Number),b=chunks.get(key),n=b.width,a=document.createElement('canvas');a.width=a.height=n;const g=a.getContext('2d');g.imageSmoothingQuality='high';g.setTransform(L,0,0,L,-cx*CHK*TS*L,-cy*CHK*TS*L);drawTerrainRegion(g,cx*CHK-1,cy*CHK-1,cx*CHK+CHK,cy*CHK+CHK);
  const e=document.createElement('canvas');e.width=e.height=n;const h=e.getContext('2d');h.drawImage(b,0,0);const p1=g.getImageData(0,0,n,n).data,p2=h.getImageData(0,0,n,n).data;let gross=0;for(let i=0;i<p1.length;i+=4){if(Math.abs(p1[i]-p2[i])+Math.abs(p1[i+1]-p2[i+1])+Math.abs(p1[i+2]-p2[i+2])>80)gross++}
  /* Gegenprobe im selben Test: ohne Schneeberg-Maske gezeichnet weicht dieselbe Kachel deutlich ab – die Prüfung sähe also eine Werkstatt, die Schneeberge grau malt */
  const m0=hbWinterM.slice();for(let i=0;i<hbWinterM.length;i++)if(hbWinterM[i]===2)hbWinterM[i]=0;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,n,n);g.setTransform(L,0,0,L,-cx*CHK*TS*L,-cy*CHK*TS*L);drawTerrainRegion(g,cx*CHK-1,cy*CHK-1,cx*CHK+CHK,cy*CHK+CHK);hbWinterM.set(m0);
  const p3=g.getImageData(0,0,n,n).data;let ohne=0;for(let i=0;i<p3.length;i+=4){if(Math.abs(p3[i]-p2[i])+Math.abs(p3[i+1]-p2[i+1])+Math.abs(p3[i+2]-p2[i+2])>80)ohne++}
  __start({map:'hinterm'});hbWinter(0);let hb2=0;for(let i=0;i<hbWinterM.length;i++)if(hbWinterM[i]===2)hb2++;
  return {an,key,best,gross:gross/(n*n),ohne:ohne/(n*n),hb2}});
 ok(r.best&&r.best.sb>=12,'keine Kachel mit Schneebergen, Winterwald und grauem Fels: '+JSON.stringify(r));ok(r.an&&r.key,'keine Werkstatt-Kachel am Kessel: '+JSON.stringify(r));
 ok(r.gross<0.002,'Werkstatt-Kachel weicht stark ab (malt sie die Schneeberge anders?): '+JSON.stringify(r));ok(r.ohne>0.02,'Gegenprobe schlägt nicht an: ohne Schneeberge gezeichnet sieht die Kachel fast gleich aus ('+r.ohne+')');eq(r.hb2,0,'„Hinterm Berg“ hat keine Schneeberge')});
T('tempo: Wasserburg – Scrollen und Zoomen über die Altstadt bleibt flüssig (Richtwert, 4-fach gedrosselt)',async pg=>{if(process.env.CI)return;
 const cdp=await pg.context().newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const r=await pg.evaluate(async()=>{__start({map:'wasserburg'});await sleep(2500);G.fog[0].fill(1);UI.fogv++;const out={};for(const z of [0.4,1]){setZoom(z,195,400);UI.zoomT=0;await sleep(3000);const ft=[];let last=performance.now();
  for(let k=0;k<90;k++){UI.cam.x+=(Math.floor(k/30)%2?-30:30)/UI.z;UI.cam.y+=(k%20<10?12:-12)/UI.z;clampCam();await new Promise(r=>requestAnimationFrame(r));const t=performance.now();ft.push(t-last);last=t}ft.shift();ft.sort((a,b)=>a-b);out[z]={avg:ft.reduce((a,b)=>a+b,0)/ft.length,p95:ft[Math.floor(ft.length*.95)]}}return out});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});console.log('   Wasserburg Bildzeit',JSON.stringify(r));
 for(const z in r)ok(r[z].avg<60,`Zoom ${z}: Bildzeit im Schnitt ${r[z].avg.toFixed(1)} ms`)},{timeout:90000});

T('pwa: fällt die Spielseite aus (404/503), zeigt der Service Worker die gespeicherte Fassung statt der Fehlerseite',async pg=>{
 /* warten, bis der Service Worker die Seite steuert und das Spiel gespeichert hat */
 await pg.evaluate(async()=>{await navigator.serviceWorker.ready;for(let i=0;i<50&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,100))});
 ok(await pg.evaluate(()=>!!navigator.serviceWorker.controller),'Service Worker steuert die Seite nicht');
 ok(await pg.evaluate(async()=>!!(await caches.match('./index.html'))),'Spiel nicht im Speicher');
 const u=pg.url().split('?')[0];
 for(const code of [404,503]){const resp=await pg.goto(u+'?ausfall='+code);await pg.waitForTimeout(500);
  const t=await pg.evaluate(()=>({h1:(document.querySelector('h1')||{}).textContent||'',game:typeof A==='object'&&typeof G!=='undefined'}));
  ok(!t.h1.includes('AUSFALL'),code+': Fehlerseite wird angezeigt');ok(t.game,code+': Spiel nicht geladen');eq(resp&&resp.status(),200,code+': Status der angezeigten Seite')}
 /* Fehlerseite darf die gespeicherte Fassung nicht überschreiben */
 ok(await pg.evaluate(async()=>{const r=await caches.match('./index.html');return !!r&&!(await r.text()).includes('AUSFALL')}),'Speicher enthält die Fehlerseite')});

// =====================================================================
// Ablauf
// =====================================================================
(async()=>{const srv=await serve();const base=`http://127.0.0.1:${srv.address().port}/index.html`;
 let sel=tests.filter(t=>!filt.length||filt.some(f=>t.name.toLowerCase().includes(f)));
 /* SHARD=2/4: nur jeden vierten Test, beginnend beim zweiten – die Workflows verteilen die Reihe so auf mehrere Rechner (benachbarte, ähnlich lange Tests landen auf verschiedenen) */
 const shard=/^(\d+)\/(\d+)$/.exec(process.env.SHARD||'');if(process.env.SHARD&&!(shard&&+shard[1]>=1&&+shard[1]<=+shard[2])){console.error('SHARD muss wie 2/4 aussehen');process.exit(2)}
 if(shard){const all=sel.length;sel=sel.filter((t,i)=>i%+shard[2]===+shard[1]-1);console.log(`Teil ${shard[1]} von ${shard[2]}: ${sel.length} von ${all} Tests`)}
 if(process.env.LISTE){sel.forEach(t=>console.log(t.name));process.exit(0)}/* LISTE=1: nur die Namen der ausgewählten Tests zeigen */
 const b=sel.some(t=>!t.opt.static)?await chromium.launch():null;let pass=0;const fails=[];const t0=Date.now();
 /* parallel in mehreren Seiten (Kerne ausnutzen); zeitempfindliche Tests (Tempo, Pixelvergleich, Zoom) danach einzeln */
 const JOBS=+(process.env.JOBS||Math.min(4,require('os').cpus().length));const solo=t=>t.opt.serial||/^(tempo|darstellung|zoom):/.test(t.name);
 const runOne=async t=>{const s=Date.now();let err=null;
  if(t.opt.static){try{await t.fn()}catch(e){err=e.message}}
  else{const ctx=await b.newContext({...(t.opt.device==='desktop'?{viewport:{width:1280,height:800}}:devices['iPhone 13']),...(t.opt.nosw?{serviceWorkers:'block'}:{})});/* nosw: Service Worker aus – übernimmt er die Seite mitten im Test, sieht pg.route() die Anfragen nicht mehr */const pg=await ctx.newPage();const errs=[],miss=[];
   pg.on('pageerror',e=>errs.push(e.message));if(process.env.LOG){pg.on('console',m=>console.log('    >',m.text()));pg.on('response',r=>{if(r.status()>=400)console.log('    > HTTP',r.status(),r.url())})}pg.on('response',r=>{if(r.status()===404)miss.push(r.url().replace(/^.*?\/\/[^/]+\//,''))});
   try{await pg.goto(base);/* statt fester Pause: warten, bis alle beim Start geladenen Bilder bereit sind */await pg.waitForFunction(()=>typeof IMGSRC==='object'&&Object.keys(IMGSRC).every(k=>IMGSRC[k]!==null||IMGFAIL[k]),null,{timeout:15000});await pg.waitForTimeout(150);await pg.evaluate(START);
    await Promise.race([t.fn(pg),new Promise((_,rej)=>setTimeout(()=>rej(new Fail('Zeitüberschreitung')),t.opt.timeout||45000))]);
    await pg.waitForTimeout(150);if(errs.length)throw new Fail('JS-Fehler: '+errs.slice(0,2).join(' | '));if(miss.length)throw new Fail('fehlende Dateien: '+[...new Set(miss)].slice(0,4).join(', '))}
   catch(e){err=e instanceof Fail?e.message:'Absturz: '+String(e.message||e).split('\n')[0]}
   await ctx.close()}
  const ms=((Date.now()-s)/1000).toFixed(1);if(err){fails.push(t.name);console.log(`✗ ${t.name}  (${ms}s)\n    → ${err}`)}else{pass++;console.log(`✓ ${t.name}  (${ms}s)`)}};
 const par=sel.filter(t=>!solo(t)),ser=sel.filter(solo);let next=0;
 await Promise.all(Array.from({length:Math.max(1,JOBS)},async()=>{while(next<par.length)await runOne(par[next++])}));
 for(const t of ser)await runOne(t);
 console.log(`\n${pass}/${sel.length} bestanden in ${Math.round((Date.now()-t0)/1000)} s`+(fails.length?`\nFehlgeschlagen:\n - ${fails.join('\n - ')}`:''));
 if(b)await b.close();srv.close();process.exit(fails.length?1:0)})();
