// Größenvergleich im Kampf: die 7 Einheiten einer Fraktion (Grundform und Ausbau) mit Abstand aufgestellt, darüber Vergleichseinheiten anderer Fraktionen.
// Aufruf: node tools/kampf-groessen.js <ausgabeordner>  → L_grund.png, L_ausbau.png (iPhone 13). Fraktion und Vergleich unten in sets/ref ändern.
const {chromium,devices}=require('playwright');const URL0=require('url').pathToFileURL(require('path').resolve(__dirname,'../index.html')).href;
const sets={grund:['gob','wolfr','orca','ogrk','thund','cyc','behe'],ausbau:['gob2','wolfr2','orca2','ogrk2','thund2','cyc2','behe2']};
const ref=['spear','sword','seraph','dragon','ogre','vamp','bear'];
(async()=>{const b=await chromium.launch();
for(const [nm,us] of Object.entries(sets)){const pg=await (await b.newContext({...devices['iPhone 13']})).newPage();pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto(URL0);await pg.waitForTimeout(900);
const r=await pg.evaluate(async([us,ref])=>{closeModal();A.startWith({diff:'normal',map:'chiemgau',players:[{ai:false,fac:'stronghold',hero:'Stefan',name:'Stefan'},{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'}]});await sleep(1200);
 const h=G.heroes.find(x=>x.owner===0),e=G.heroes.find(x=>x.owner===1);h.army=us.map(t=>({t,n:5}));e.army=[{t:'skel',n:1}];e.x=h.x+1;e.y=h.y;UI.obstN=0;battle(side('hero',h),side('hero',e));await sleep(500);
 const en=C.stacks.find(s=>s.side===1);en.c=7*8-1+0;const hs=C.stacks.filter(s=>s.side===0);hs.forEach((s,i)=>s.c=i*8+(i%2?2:0));ref.forEach((t,i)=>C.stacks.push({...hs[0],t,hp:U[t].hp,c:i*8+(i%2?6:4)}));C.obst=new Set();C.obstIcon={};C.cur=null;UI.cdirty=1;await sleep(600);for(const t of document.querySelectorAll('.toast'))t.remove();return 1},[us,ref]);
await pg.waitForTimeout(500);await pg.screenshot({path:process.argv[2]+'/L_'+nm+'.png',clip:{x:0,y:70,width:390,height:560}});await pg.close()}
await b.close()})();
