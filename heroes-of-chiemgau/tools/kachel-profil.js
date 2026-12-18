// Kachelzeit in der Kachel-Werkstatt messen und aufschlüsseln, ~15 s je Karte.
//   node tools/kachel-profil.js [maßstab=2] [datei=index.html]
// Baut einen eigenen Worker aus wkSrc() (wie das Spiel), malt 36 Kacheln je Karte viermal und nennt die Zeit je Kachel:
// „kalt“ = erster Durchgang (Texturen und Übergangsstücke entstehen), „warm“ = bester der drei weiteren.
// Dazu je eine Fassung, in der ein Teil fehlt (Grundtextur, Übergänge, Bäume/Berge, Wege, Abdunkeln) – der Unterschied
// zu „ganz“ ist der Anteil dieses Teils. Passt ein Ausschnitt nicht mehr zum Code, steht dort „FEHLER Patch passt nicht“.
// Zum Vergleich mit einem alten Stand: git show <commit>:heroes-of-chiemgau/index.html > index-alt.html, dann als Datei angeben.
// Gemessen wird ohne Apple-Kennung, also mit der Werkstatt auf dem Prozessor (wie Android); am iPhone malt sie auf der Grafikkarte.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const root=path.join(__dirname,'..'),L=+(process.argv[2]||2),datei=process.argv[3]||'index.html';
const D='drawTerrainRegion';
const VAR={
 'ganz':[],
 'nur Zeichenfläche und Übergabe':[[D,null,'function drawTerrainRegion(c,X0,Y0,X1,Y1){}']],
 'ohne Grundtextur':[[D,"c.drawImage(st,(x%4)*sw,(y%4)*sh,sw,sh,x*TS,y*TS,TE,TE)","0"]],
 'ohne Übergänge':[[D," blendTerrain(c,eachV);",""]],
 'ohne Bäume/Berge':[['deco',null,'function deco(){}']],
 'ohne Wege':[[D,"for(const [w,col,blur,bridgeOnly] of passes){","for(const [w,col,blur,bridgeOnly] of []){"]],
 'ohne Abdunkeln':[[D,"if(FULL.g_grass){c.fillStyle='rgba(22,16,6,.16)'","if(0){c.fillStyle='rgba(22,16,6,.16)'"]],
};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.webp':'image/webp'}[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(0,async()=>{
 const b=await chromium.launch();
 for(const karte of ['zufall','hh']){const pg=await (await b.newContext({viewport:{width:500,height:800}})).newPage();
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${datei}`);await pg.waitForFunction(()=>window.A&&A.startWith);await pg.waitForTimeout(1000);
  await pg.evaluate(async karte=>{UI.noWorker=true;Math.random=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();
   A.startWith({...(karte==='hh'?{map:'hh'}:{w:84,h:84}),diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'}]});closeModal();await sleep(3000);
   window.__orig={};for(const n of ['hash','shade','idx','inMap','texKey','gtex','scaled','blendTile','blendTerrain','deco','drawTerrainRegion','cvFree'])__orig[n]=window[n].toString();
   window.__bench=async(patches,L)=>{const set=(n,s)=>{(0,eval)(n+'=('+s+')')};
    for(const n in __orig){let s=__orig[n];for(const [fn,a,bb] of patches)if(fn===n){if(a===null)s=bb;else{if(!s.includes(a))throw new Error('Patch passt nicht: '+n+' '+a.slice(0,50));s=s.split(a).join(bb)}}set(n,s)}
    const src=wkSrc();for(const n in __orig)set(n,__orig[n]);
    const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));let err=null;w.onerror=e=>{err=e.message};
    for(const k in FULL)if(k.startsWith('g_')&&!/^g_wbg-/.test(k)){const bm=await createImageBitmap(FULL[k]);w.postMessage({t:'img',k,b:bm,full:1},[bm])}
    for(const k of WK_DECO)if(Object.getOwnPropertyDescriptor(IMG,k)){const v=IMG[k];if(v){const bm=await createImageBitmap(v);w.postMessage({t:'img',k,b:bm,full:0},[bm])}}
    let wm=null;if(G.map==='random'){hbWinter(0);wm=hbWinterM}w.postMessage({t:'map',W:G.W,H:G.H,terr:G.terr,labels:G.labels||[],map:G.map,wm});
    const one=(cx,cy)=>new Promise((res,rej)=>{w.onmessage=e=>{const m=e.data;if(m.b)m.b.close();res(m.dt)};w.postMessage({t:'chunk',k:'x',cx,cy,L,gen:0});setTimeout(()=>rej(new Error('keine Antwort '+(err||''))),8000)});
    const R=[];for(let r=0;r<4;r++){let t=0,n=0;for(let cy=2;cy<8;cy++)for(let cx=2;cx<8;cx++){t+=await one(cx,cy);n++}R.push(t/n)}w.terminate();return [R[0],Math.min(R[1],R[2],R[3])]}},karte);
  console.log(`== ${karte==='hh'?'Haberer & Habsburger':'Zufallskarte 84'}, Maßstab ${L}, ${datei}`);
  for(const [nm,patches] of Object.entries(VAR)){try{const r=await pg.evaluate(([p,L])=>__bench(p,L),[patches,L]);console.log(nm.padEnd(32),'kalt',r[0].toFixed(1).padStart(5),'  warm',r[1].toFixed(2).padStart(6),'ms')}catch(e){console.log(nm.padEnd(32),'FEHLER',String(e.message).split('\n')[0].slice(0,140))}}
  await pg.close()}
 await b.close();srv.close()});
