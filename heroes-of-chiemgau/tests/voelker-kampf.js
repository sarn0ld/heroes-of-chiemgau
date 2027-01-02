// Wie stark sind die Völker je Gold und je Woche Nachwuchs – ohne Karte, Aufbau und Helden? Ändert nichts am Spiel.
// Aufruf: node tests/voelker-kampf.js <Kämpfe je Punkt> [Phasen früh,mittel,spät] [Paare z. B. covenant-kingdom,…]
//   Zwei gleich gute Helden ohne Zauber und Fähigkeiten, Heere aus dem Wochennachwuchs. Gesucht: wie viel Gold das erste Volk je Gold des zweiten braucht, um die Hälfte der
//   Kämpfe zu gewinnen (Werte über 1 = schwächer). Daraus die Kampfkraft je Gold, je Woche Nachwuchs und je angezeigter Stärke.
// ST='{"covenant":{"ret":1}}' gibt Völkern eine andere Spielweise (tests/voelker-strategie.js). U_SET="<JavaScript>" läuft vor den Kämpfen (Einheitenwerte ändern).
const {chromium}=require('playwright'),path=require('path'),{KI}=require('./voelker-strategie.js');
const N=+process.argv[2]||100,PH=(process.argv[3]||'früh,mittel,spät').split(','),V=['kingdom','covenant','stronghold','elves'],nF={kingdom:'Königreich',covenant:'Grabesbund',stronghold:'Horde',elves:'Bergelfen'};
let PA=[];if(process.argv[4])PA=process.argv[4].split(',').map(x=>x.split('-'));else for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)PA.push([V[i],V[j]]);
(async()=>{const b=await chromium.launch(),t0=Date.now(),fehler=[],jobs=[],out=[];for(const p of PH)for(const [f,g] of PA)jobs.push([p,f,g]);let next=0;
 await Promise.all(Array.from({length:+process.env.TABS||2},async()=>{const pg=await b.newPage();pg.on('pageerror',e=>/ImageBitmap/.test(e.message)||fehler.push(e.message));
  await pg.goto(require('url').pathToFileURL(path.resolve(process.env.SEITE||path.join(__dirname,'../index.html'))).href);await pg.waitForTimeout(300);
  if(process.env.U_SET)await pg.evaluate(c=>(0,eval)(c),process.env.U_SET);
  await pg.evaluate(([k,s])=>{UI.sim=true;(0,eval)(k);window.__ST=s},[KI,JSON.parse(process.env.ST||'{}')]);
  while(next<jobs.length){const j=jobs[next++];out.push(await pg.evaluate(async([ph,f,g,N])=>{
   const saat=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};saat(5);
   A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:f,hero:'Stefan',name:'Stefan'},{ai:true,fac:g}]});G.players[0].ai=true;
   const P={'start':{w:1,t:2,up:0,h:2},'früh':{w:2,t:4,up:0,h:3},'mittel':{w:3,t:6,up:0,h:6},'spät':{w:4,t:7,up:1,h:10}}[ph];
   let fx=5,fy=5;for(let i=0;i<G.terr.length;i++)if(G.terr[i]==='grass'&&!objAt(i)){fx=i%G.W;fy=i/G.W|0;break}
   const held=(v,o)=>({name:'x',owner:o,f:v,x:fx,y:fy,att:P.h,def:P.h,pow:1,know:1,arts:[],spells:[],sk:{},army:null,mana:0});
   const basis=v=>FAC[v].units.slice(0,P.t).map(u=>{const t=P.up&&UPG[u]?UPG[u]:u;return {t,n:U[t].grow*P.w}}),gold=a=>a.reduce((s,x)=>s+x.n*U[x.t].cost.gold,0),st=a=>a.reduce((s,x)=>s+x.n*U[x.t].aiv,0);
   const bf=basis(f),bg=basis(g),q=gold(bg)/gold(bf),voll=a=>{while(a.length<7)a.push(null);return a};let runden=0,nr=0;
   const kampf=async(x,sd)=>{const h=held(f,0),e=held(g,1);e.army=voll(bg.map(y=>({...y})));h.army=voll(bf.map(y=>{const v=y.n*q*x,n=Math.floor(v)+(Math.random()<v%1?1:0);return n>0?{t:y.t,n}:null}));
    const w=sd?await combat(side('hero',h),side('hero',e)):await combat(side('hero',e),side('hero',h));runden+=C.round;nr++;return (w===0)===!!sd};
   const quote=async(x,n,s0)=>{let w=0;for(let i=0;i<n;i++){saat(s0+i*7919);if(await kampf(x,i&1))w++}return w/n};
   let lo=0.3,hi=3;for(let i=0;i<9;i++){const m=Math.sqrt(lo*hi);if(await quote(m,Math.max(60,N/4|0),1)>0.5)hi=m;else lo=m}const mid=Math.sqrt(lo*hi);
   const pt=[];runden=nr=0;for(let i=-3;i<=3;i++){const x=mid*Math.exp(i*0.05);pt.push([Math.log(x/mid),await quote(x,N,1000*(i+5))])}
   let a=0,bb=10;for(let it=0;it<40;it++){let g0=0,g1=0,h0=0,h1=0,h2=0;for(const [u,y] of pt){const p=1/(1+Math.exp(-(a+bb*u))),w=Math.max(1e-6,p*(1-p));g0+=y-p;g1+=(y-p)*u;h0+=w;h1+=w*u;h2+=w*u*u}const det=h0*h2-h1*h1+1e-12;a+=(h2*g0-h1*g1)/det;bb+=(h0*g1-h1*g0)/det}
   const x=mid*Math.exp(-a/bb);return {ph,f,g,gold:x,woche:x*q,anz:x*q*st(bf)/st(bg),runden:runden/nr,pt:pt.map(y=>+y[1].toFixed(2))}},[...j,N]))}await pg.close()}));
 const z=v=>((1/v-1)*100>=0?'+':'')+((1/v-1)*100).toFixed(0)+' %';
 console.log('Kampfkraft des ersten Volks gegenüber dem zweiten: je Gold | je Woche Nachwuchs | je angezeigter Stärke');
 for(const r of out.sort((x,y)=>PH.indexOf(x.ph)-PH.indexOf(y.ph)))console.log(`KAMPF ${r.ph.padEnd(7)} ${(nF[r.f]+' – '+nF[r.g]).padEnd(24)} Gold ${z(r.gold).padStart(6)} | Woche ${z(r.woche).padStart(6)} | Anzeige ${z(r.anz).padStart(6)} | ${r.runden.toFixed(1)} Runden [${r.pt.join(' ')}]`);
 if(PA.length===6)for(const p of PH){const l={};for(const k of ['gold','woche','anz']){l[k]={};for(const v of V){let s=0;for(const r of out.filter(r=>r.ph===p)){if(r.f===v)s-=Math.log(r[k]);if(r.g===v)s+=Math.log(r[k])}l[k][v]=Math.exp(s/4)}}
  for(const v of V)console.log(`MITTEL ${p.padEnd(7)} ${nF[v].padEnd(11)} je Gold ${(100*l.gold[v]).toFixed(0)} | je Woche ${(100*l.woche[v]).toFixed(0)} | je Anzeige ${(100*l.anz[v]).toFixed(0)}   (100 = Schnitt aller vier)`)}
 console.log('JSON',JSON.stringify(out.map(r=>[r.ph,r.f[0],r.g[0],+r.gold.toFixed(4),+r.woche.toFixed(4),+r.anz.toFixed(4)])));
 console.log('Seitenfehler:',fehler.length?fehler.slice(0,3):'keine','Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
