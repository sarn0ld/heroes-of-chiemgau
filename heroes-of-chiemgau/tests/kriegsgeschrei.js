// Kriegsgeschrei der Horde: Was wäre, wenn die +2 Angriff länger oder kürzer gelten? (Im Spiel seit 1/2027 zwei Runden, FAC.stronghold.warcry, vorher eine.) Ändert nichts am Spiel, ersetzt sAtt nur in der Messung.
// Aufruf: node tests/kriegsgeschrei.js kampf <Kämpfe je Punkt> [Phasen früh,mittel,spät] [Gegner kingdom,covenant]
//   Horde gegen ein anderes Volk, zwei gleich gute Helden ohne Zauber und Fähigkeiten, Heere aus dem Wochenwachstum. Gesucht: wie viel Gold die Horde je Gold des Gegners braucht, um
//   die Hälfte der Kämpfe zu gewinnen – je Dauer des Bonus (0 = keiner, 1, 2 = heute, 3, 99 = ganzer Kampf; die Messung vom 1.1.2027 in MESSUNGEN.md bezieht „heute“ noch auf eine Runde). Daraus: wie viele Prozent mehr Truppen der Bonus wert ist.
//        node tests/kriegsgeschrei.js partien <Partien>
//   ganze Partien (Chiemgau, normal), Horde gegen Königreich und Grabesbund: wann Trupps eines Hordenhelden Schaden machen (je Einheit und Runde) und wie viel Schaden die +2 je Dauer bringen.
const {chromium}=require('playwright'),path=require('path');
const MODE=process.argv[2],N=+process.argv[3]||0;if(!['kampf','partien'].includes(MODE)||!N||(MODE==='partien'&&N>100)){console.log('Aufruf: kampf <Kämpfe je Punkt> | partien <höchstens 100>');process.exit(1)}
const PH=(process.argv[4]||'früh,mittel,spät').split(','),GEG=(process.argv[5]||'kingdom,covenant').split(',');
const HEUTE=2,DAUER=[0,1,2,3,99],IH=DAUER.indexOf(HEUTE)/* Regel im Spiel, FAC.stronghold.warcry */,nm=d=>(d===99?'ganzer Kampf':d+(d===1?' Runde':' Runden'))+(d===HEUTE?' (heute)':'');
const VOR=()=>{UI.sim=true;const H=()=>FAC.stronghold;window.__N=FAC.stronghold.warcry;const o=sAtt;
 /* wie im Spiel, nur mit wählbarer Dauer */
 sAtt=s=>{const w=(FAC[sideFac(s.side)]||{}).warcry;return o(s)-(w&&C.round<=w?2:0)+(w&&C.round<=window.__N?2:0)};
 /* Mitschrift: Schaden je Einheit und Runde, dazu der Mehrschaden durch +2 Angriff (gleicher Treffer mit und ohne) */
 window.__R={};window.__K=[];let cur=null,f=1;const hi=hit,ap=applyDmg,at=attack,cd=calcDmg;
 const mult=(A,D)=>A>=D?1+0.05*Math.min(60,A-D):1-0.025*Math.min(28,D-A);
 calcDmg=(a,d,r,m)=>{if(!m&&window.__mit&&(FAC[sideFac(a.side)]||{}).warcry){const A=sAtt(a)-(C.round<=window.__N?2:0),D=Math.round(sDef(d)*(1-(U[a.t].pierce||0)));f=mult(A+2,D)/mult(A,D)}return cd(a,d,r,m)};
 hit=(a,d,r,ret)=>{cur={a,art:ret?'zurück':r?'fern':'nah'};return hi(a,d,r,ret)};
 attack=async(a,d,r)=>{const x=await at(a,d,r);cur=null;return x};
 applyDmg=(s,d)=>{if(window.__mit&&cur&&(FAC[sideFac(cur.a.side)]||{}).warcry&&s.side!==cur.a.side){const e=Math.min(d,pool(s)),base=C.round<=window.__N?e/f:e,t=UPB[cur.a.t]||cur.a.t;
   const k=t+'|'+Math.min(C.round,6)+'|'+cur.art,z=window.__R[k]=window.__R[k]||[0,0,0];z[0]++;z[1]+=base;z[2]+=base*(f-1)}return ap(s,d)};
 window.UPB={};for(const k in UPG)UPB[UPG[k]]=k;
 window.__saat=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}};
function bericht(R,K){/* R: 'Einheit|Runde|Art' → [Treffer, Schaden ohne Bonus, Mehrschaden durch +2] */
 const un=['gob','wolfr','orca','ogrk','thund','cyc','behe'],add=(f)=>{const r=Array(7).fill(0),x=Array(7).fill(0);const ar={};for(const k in R){const [t,rd,art]=k.split('|');if(!f(t))continue;r[+rd]+=R[k][1];x[+rd]+=R[k][2];if(+rd===1)ar[art]=(ar[art]||0)+R[k][1]}const s=r.reduce((a,b)=>a+b,0)||1;return {r,x,s,ar}};
 const ges=add(()=>true).s,p=(v,n=1)=>(100*v).toFixed(n).padStart(6);
 console.log('SCHADEN je Runde (Anteil am Schaden der Einheit) und Mehrschaden durch +2 Angriff bei Dauer 1 / 2 / 3 / ganzer Kampf; Einheit jeweils mit aufgewerteter Form');
 console.log('Einheit'.padEnd(20)+'Anteil  | R1     R2     R3     R4     R5     R6+   | davon in R1: fern/nah/zurück | +1R    +2R    +3R    ganz');
 const z=(n,f)=>{const a=add(f);const S=a.s,cum=m=>a.x.slice(1,m+1).reduce((x,y)=>x+y,0)/S;console.log('TAB '+n.padEnd(16)+p(a.s/ges)+'  |'+a.r.slice(1).map(v=>p(v/S)+' ').join('')+'|'+['fern','nah','zurück'].map(k=>p((a.ar[k]||0)/S)).join(' ')+'        |'+[1,2,3,6].map(m=>p(cum(m),2)+' ').join(''))};
 for(const u of un)z({gob:'Goblin',wolfr:'Wolfsreiter',orca:'Ork-Axtwerfer',ogrk:'Ogerkrieger',thund:'Donnervogel',cyc:'Zyklop',behe:'Behemoth'}[u],t=>t===u);z('andere Völker',t=>!un.includes(t));z('ALLE',()=>true);
 if(K&&K.length)for(const g of ['alle','Kreaturen','Held','Stadt']){const a=K.filter(x=>g==='alle'||x[0]===g).map(x=>x[1]).sort((x,y)=>x-y);if(a.length)console.log('DAUER '+g+': '+a.length+' Kämpfe, Mittel '+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1)+' Runden, Median '+a[a.length>>1]+', zu Ende in Runde 1/2/3: '+[1,2,3].map(m=>Math.round(100*a.filter(x=>x<=m).length/a.length)+' %').join(' / '))}}
(async()=>{const b=await chromium.launch(),t0=Date.now(),fehler=[];
 async function seite(){const pg=await b.newPage();pg.on('pageerror',e=>fehler.push(e.message));await pg.goto(require('url').pathToFileURL(path.join(__dirname,'../index.html')).href);await pg.waitForTimeout(300);await pg.evaluate(VOR);return pg}
 if(MODE==='kampf'){
  const jobs=[];for(const ph of PH)for(const g of GEG)jobs.push([ph,g]);let next=0;const out=[],RS=[];
  await Promise.all(Array.from({length:Math.min(4,jobs.length)},async()=>{const pg=await seite();
   while(next<jobs.length){const [ph,g]=jobs[next++];const r=await pg.evaluate(async([ph,g,N,DAUER,HEUTE])=>{
     A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:'stronghold',hero:'Stefan',name:'Stefan'},{ai:true,fac:g}]});G.players[0].ai=true;
     const P={'früh':{w:2,t:4,up:0,h:3},'mittel':{w:3,t:6,up:0,h:6},'spät':{w:4,t:7,up:1,h:10}}[ph];
     let fx=5,fy=5;for(let i=0;i<G.terr.length;i++)if(G.terr[i]==='grass'&&!objAt(i)){fx=i%G.W;fy=i/G.W|0;break}
     const held=(f,o)=>({name:'x',owner:o,f,x:fx,y:fy,att:P.h,def:P.h,pow:1,know:1,arts:[],spells:[],sk:{},army:null,mana:0});
     const basis=f=>FAC[f].units.slice(0,P.t).map(u=>{const t=P.up&&UPG[u]?UPG[u]:u;return {t,n:U[t].grow*P.w}}),gold=a=>a.reduce((s,x)=>s+x.n*U[x.t].cost.gold,0);
     const bg=basis(g),bh=basis('stronghold'),q=gold(bg)/gold(bh);let nr=0;
     /* x = Gold der Horde je Gold des Gegners; Stückzahlen zufällig gerundet, damit die Kurve glatt ist */
     const kampf=async(x,sd)=>{const e=held(g,1),h=held('stronghold',0);e.army=[...bg.map(y=>({...y}))];while(e.army.length<7)e.army.push(null);h.army=bh.map(y=>{const v=y.n*q*x,n=Math.floor(v)+(Math.random()<v%1?1:0);return n>0?{t:y.t,n}:null});while(h.army.length<7)h.army.push(null);
       const w=sd?await combat(side('hero',h),side('hero',e)):await combat(side('hero',e),side('hero',h));window.__K.push(['Held',C.round]);return (w===0)===!!sd};
     const quote=async(x,D,n,s0)=>{window.__N=D;let w=0;for(let i=0;i<n;i++){window.__saat(s0+i*7919);if(await kampf(x,i&1))w++}return w/n};
     /* Mitte für heute grob suchen (gleiche Saat), dann je Dauer neun Punkte ±16 % und eine logistische Kurve */
     let lo=0.3,hi=3;for(let i=0;i<9;i++){const m=Math.sqrt(lo*hi);if(await quote(m,HEUTE,Math.max(60,N/4|0),1)>0.5)hi=m;else lo=m}const mid=Math.sqrt(lo*hi);
     const res=[];for(const D of DAUER){const pt=[];for(let i=-4;i<=4;i++){const x=mid*Math.exp(i*0.04);pt.push([Math.log(x/mid),await quote(x,D,N,1000*(i+5))])}
       let a=0,b=10;for(let it=0;it<40;it++){let g0=0,g1=0,h0=0,h1=0,h2=0;for(const [u,y] of pt){const p=1/(1+Math.exp(-(a+b*u))),w=Math.max(1e-6,p*(1-p));g0+=y-p;g1+=(y-p)*u;h0+=w;h1+=w*u;h2+=w*u*u}const det=h0*h2-h1*h1+1e-12;a+=(h2*g0-h1*g1)/det;b+=(h0*g1-h1*g0)/det}
       res.push({D,a,b,halb:mid*Math.exp(-a/b),q:pt[4][1],pt:pt.map(y=>+y[1].toFixed(3))})}
     window.__mit=1;window.__R={};window.__K=[];await quote(mid,HEUTE,N,77);window.__mit=0;return {ph,g,mid,res,R:window.__R,K:window.__K}},[ph,g,N,DAUER,HEUTE]);
    out.push(r)}await pg.close()}));
  const nF={kingdom:'Königreich',covenant:'Grabesbund',elves:'Bergelfen'};
  for(const r of out.sort((x,y)=>PH.indexOf(x.ph)-PH.indexOf(y.ph)||(x.g<y.g?1:-1))){const r0=r.res[0].halb;console.log(`\nHorde gegen ${nF[r.g]||r.g}, ${r.ph} (gleich stark heute bei ${r.res[IH].halb.toFixed(2)} Gold je Gold des Gegners)`);
   const u1=-r.res[IH].a/r.res[IH].b;/* Kräfteverhältnis, bei dem es heute genau 50:50 steht */r.q50=r.res.map(x=>1/(1+Math.exp(-(x.a+x.b*u1))));r.wert=r.res.map(x=>r0/x.halb-1);
   for(const x of r.res)console.log(`ERGEBNIS ${r.ph} ${nF[r.g]||r.g} ${nm(x.D).padEnd(18)} Siege der Horde ${(100*x.q).toFixed(1)} %   Bonus so viel wert wie ${((r0/x.halb-1)*100).toFixed(1)} % mehr Truppen   [${x.pt.join(' ')}]`);
   }
  const mit=(t,l)=>l.length&&console.log('MITTEL '+t.padEnd(12)+DAUER.map((d,i)=>`${nm(d)}: ${(100*l.reduce((s,r)=>s+r.q50[i],0)/l.length).toFixed(1)} % Siege, ${(100*l.reduce((s,r)=>s+r.wert[i],0)/l.length).toFixed(1)} % Truppen`).join(' | '));
  console.log('\nSiege der Horde bei dem Kräfteverhältnis, bei dem es heute 50:50 steht, und Wert des Bonus in Truppen');for(const ph of PH)mit(ph,out.filter(r=>r.ph===ph));for(const g of GEG)mit(nF[g]||g,out.filter(r=>r.g===g));mit('alle',out);
  for(const ph of PH){console.log(`\n--- ${ph}, Regel wie heute, beide Gegner zusammen`);const R={},K=[];for(const r of out.filter(r=>r.ph===ph)){for(const k in r.R){const z=R[k]=R[k]||[0,0,0];r.R[k].forEach((v,i)=>z[i]+=v)}K.push(...r.K)}bericht(R,K)}
 }else{
  const jobs=[];for(let k=0;k<N;k++)jobs.push([k,['kingdom','covenant'][k&1],k&2?1:0]);let next=0;const R={},K=[];
  await Promise.all(Array.from({length:+process.env.TABS||4},async()=>{const pg=await seite();
   while(next<jobs.length){const [k,g,ai]=jobs[next++];const r=await pg.evaluate(async([k,g,ai])=>{
     window.__mit=1;window.__R={};window.__K=[];window.__saat(9000+k);if(!window.__cb){window.__cb=combat;combat=async(a,d)=>{const w=await window.__cb(a,d);const i=[a,d].findIndex(s=>(FAC[s.hero?s.hero.f:s.town?s.town.f:'']||{}).warcry&&s.hero);if(i>=0){const o=[a,d][1-i];window.__K.push([o.kind==='mon'?'Kreaturen':o.kind==='town'?'Stadt':'Held',C.round])}return w}}
     A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:ai?g:'stronghold',hero:'Julebär',name:'Julebär'},{ai:true,fac:ai?'stronghold':g}]});G.players[0].ai=true;UI.autoplay=true;UI.simMaxDay=60;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
     while(!fin&&!G.over&&G.day<60&&Date.now()-t1<30000)await new Promise(r=>setTimeout(r,20));return {R:window.__R,K:window.__K}},[k,g,ai]);
    await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);for(const q in r.R){const z=R[q]=R[q]||[0,0,0];r.R[q].forEach((v,i)=>z[i]+=v)}K.push(...r.K)}await pg.close()}));
  console.log(N+' Partien, Kämpfe mit einem Hordenhelden');bericht(R,K);console.log('ROH '+JSON.stringify({R,K}))}
 console.log('\nSeitenfehler:',fehler.length?fehler.slice(0,3):'keine',' Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
