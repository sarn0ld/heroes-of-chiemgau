// Fraktionsduelle: ganze Partien (Chiemgau, normal), eine Fraktion mit Spieler-Logik gegen eine Computer-Fraktion.
// Bergelfen dazu: FS=kingdom,covenant,stronghold,elves node tests/duell.js 50 "" elves-kingdom,kingdom-elves
// Vergleichsläufe: SET="<JavaScript>" (Stellschraube, läuft vor den Partien im Spiel), SAAT=<n> (Partie Nr. k einer Paarung hat in jedem Lauf dieselbe Zufallssaat n+k:
// gleiche Karte, gleicher Held – Varianten lassen sich so paarweise vergleichen), TABS=2 (Seiten zugleich, Standard 4)
// Aufruf: node tests/duell.js <Partien je Paarung> [index.html] [paarungen z.B. kingdom-stronghold,...]   (150 je Paarung ≈ 3–4 min)
const {chromium}=require('playwright');const N=+process.argv[2]||10;const FILE=require('path').resolve(process.argv[3]||require('path').join(__dirname,'../index.html'));
const FS=process.env.FS?process.env.FS.split(','):['kingdom','covenant','stronghold'];/* FS=kingdom,covenant,stronghold,elves: mit den Bergelfen */let pairs=[];if(process.argv[4])pairs=process.argv[4].split(',').map(x=>x.split('-'));else for(const a of FS)for(const b of FS)if(a!==b)pairs.push([a,b]);
const SAAT=process.env.SAAT?+process.env.SAAT:null,TABS=+process.env.TABS||4;const jobs=[];for(let k=0;k<N;k++)for(const p of pairs)jobs.push([...p,k]);
(async()=>{const b=await chromium.launch();const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const e=[];pg.on('pageerror',x=>e.push(x.message));
  await pg.goto(require('url').pathToFileURL(FILE).href);await pg.waitForTimeout(300);if(process.env.SET)await pg.evaluate(c=>(0,eval)(c),process.env.SET);
  while(next<jobs.length){const [f,fo,k]=jobs[next++];
   const r=await pg.evaluate(async([f,fo,saat])=>{UI.sim=true;if(saat!=null){let a=saat>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}const hs=['Juli','Arne','Stefan','David','Julebär'];const hn=hs[Math.floor(Math.random()*5)];A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:f,hero:hn,name:hn},{ai:true,fac:fo}]});G.players[0].ai=true;UI.autoplay=true;
    UI.simMaxDay=60;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<60&&Date.now()-t1<30000)await new Promise(r=>setTimeout(r,20));
    const alive=p=>G.objs.some(o=>o.type==='town'&&o.owner===p)||G.heroes.some(h=>h.owner===p);
    return {f,fo,tag:G.day,s:G.over?(alive(0)?1:0):0.5}},[f,fo,SAAT==null?null:SAAT+k]);r.k=k;
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);res.push(r);if(res.length%100==0)console.log(res.length,'/',jobs.length,Math.round((Date.now()-t0)/1000)+'s')}
  if(e.length)console.log('FEHLER-TAB',e.slice(0,2));await pg.close()}
 await Promise.all(Array.from({length:TABS},worker));
 const q={};for(const [a,c] of pairs){const x=res.filter(r=>r.f===a&&r.fo===c);const w=x.filter(r=>r.s===1).length,o=x.filter(r=>r.s===0.5).length;q[a+'-'+c]=w/x.length;console.log('PAAR',a,'(Mensch) gegen',c,'(KI):',w+'/'+x.length,(100*w/x.length).toFixed(1)+'%','offen',o)}
 for(const f of FS){const ot=FS.filter(x=>x!==f);if(ot.some(o=>q[f+'-'+o]==null||q[o+'-'+f]==null))continue;const s=ot.map(o=>q[f+'-'+o]-q[o+'-'+f]);console.log('STAERKE',f,ot.map((o,i)=>o+' '+(100*s[i]).toFixed(1)).join(' / '),'Ø',(100*s.reduce((x,y)=>x+y,0)/s.length).toFixed(1))}
 console.log('JSON',JSON.stringify(res.map(r=>[r.f[0],r.fo[0],r.s,r.k,r.tag])));console.log('GESAMT',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
