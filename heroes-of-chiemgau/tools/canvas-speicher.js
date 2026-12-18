// Speicher aller Zeichenflächen (Canvas) messen – wie viel die Karte am Handy belegt, aufgeteilt nach Herkunft.
// Aufruf: node tools/canvas-speicher.js [karte=chiemgau]   (Chromium mit nachgeahmtem iPhone mini, ~30 s)
// Safari am iPhone erlaubt für alle Zeichenflächen zusammen nur etwa 224–384 MB (ältere Geräte); ist das voll, fehlen Bilder oder die Karte bleibt schwarz.
// Mitgezählt werden auch verworfene Zeichenflächen, die nicht auf 0×0 gesetzt wurden (cvFree) – Safari hält sie bis zum Aufräumen fest.
// Ablauf: Spiel starten, ganze Karte aufdecken, dann viermal zoomen (0,5 / 0,3 / 1,2 / 0,8) und je 20-mal scrollen; nach jedem Schritt eine Aufstellung.
// Messung 12/2026 (Chiemgau): vorher 100 MB nach dem Start, 226 MB nach Zoomen und Scrollen; nach den Grafik-Verbesserungen (IDEEN.md, „A“) etwa 70 MB bzw. höchstens 110 MB.
// Wächter-Test: node tests/run.js Wächter (Obergrenze 140 MB).
const {chromium,devices}=require('playwright'),path=require('path'),url=require('url');
const map=process.argv[2]||'chiemgau';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13 Mini']});const pg=await ctx.newPage();
 /* jede neue Zeichenfläche mit Aufrufer merken (hält sie fest – für die Messung gewollt) */
 await pg.addInitScript(()=>{window.__cvs=[];const ce=document.createElement.bind(document);document.createElement=function(t,...a){const e=ce(t,...a);if(String(t).toLowerCase()==='canvas'){e.__tag=new Error().stack.split('\n')[2]||'';window.__cvs.push(e)}return e}});
 await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(1500);
 const rep=async label=>{const r=await pg.evaluate(()=>{const by={};let t=0;const seen=new Set(),ch=new Set(chunks?chunks.values():[]);for(const c of [...window.__cvs,...document.querySelectorAll('canvas')]){if(seen.has(c))continue;seen.add(c);const px=c.width*c.height;t+=px;
   const fn=((c.__tag||'').trim().split(' ')[1]||'?');let k='sonst: '+fn;
   if(ch.has(c))k='Geländekacheln';else if(layer&&layer.cv===c)k='Kartenbild (Ebene)';else if(c===cv)k='Bildschirm';else if(fn==='scaled')k='vorskalierte Texturen (SCL)';else if(fn==='blendTile')k='Geländeübergänge (BLC)';else if(fn==='outlined')k='umrandete Symbole (IMGO)';else if(/Object\.get/.test(fn))k='Symbole 256 px (IMG)';else if(fn==='buildLayer')k='alte Kartenbilder (nicht freigegeben)';
   by[k]=(by[k]||0)+px}return {t,by,n:window.__cvs.length}});
  console.log(`${label}: ${(r.t*4/1e6).toFixed(0)} MB in ${r.n} Zeichenflächen`);for(const [k,v] of Object.entries(r.by).sort((a,b)=>b[1]-a[1]).slice(0,9))if(v>0)console.log(`   ${k.padEnd(40)} ${(v*4/1e6).toFixed(1)} MB`)};
 await pg.evaluate(m=>{closeModal();A.startWith({map:m,diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Juli',name:'Juli'},{ai:true,fac:'covenant'}]});G.fog[0].fill(1);UI.fogv++},map);
 await pg.waitForTimeout(2000);await rep('Start (alles aufgedeckt)');
 for(const z of [0.5,0.3,1.2,0.8]){await pg.evaluate(z=>{UI.z=z;UI.zoomT=0;UI.lastSig=null},z);for(let k=0;k<20;k++){await pg.evaluate(k=>{UI.cam.x+=60;UI.cam.y+=40*(k%2?1:-1);UI.lastSig=null},k);await pg.waitForTimeout(120)}await pg.waitForTimeout(800);await rep('nach Zoom '+z+' und Scrollen')}
 await b.close()})();
