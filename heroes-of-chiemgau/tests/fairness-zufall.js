// Fairness der quadratischen Zufallskarten (12/2026): alle Plätze Computer, Stärke je Startplatz an Tag 15 und 30, Sieger bzw. vorn liegendes Team.
// Aufruf: node tests/fairness-zufall.js <stufe x|s|m|l|r|g> <partien> [ffa|teams] [normal|hard|...] [spieler]
//   teams = zwei gleich große Teams (z. B. 5 gegen 5, erst alle aus Team 1, dann Team 2), wechsel = zwei Teams mit abwechselnder Zugreihenfolge, ffa = jeder gegen jeden. Spieler: Standard = Höchstzahl der Stufe.
// Ausgabe: je Platz mittlere Stärke in % des Partie-Durchschnitts (Tag 15/30), Siege bzw. „vorn“ je Platz und je Team, Streuung der Startplätze.
const {chromium}=require('playwright'),path=require('path'),url=require('url');
const [K='m',N='10',MODE='ffa',DIFF='normal',NP='']=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const pg=await b.newPage();pg.on('pageerror',e=>console.log('Fehler:',e.message));
 await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(400);
 const all=[];for(let g=0;g<+N;g++){const r=await pg.evaluate(async([K,MODE,DIFF,NP])=>{UI.sim=true;const [n,,mx]=RSZ[K],np=+NP||mx;
   const hp=[...DEF_NAMES.ally,...DEF_NAMES.enemy,...DEF_NAMES.austria].map(l=>parseName(l).n).sort(()=>Math.random()-.5);/* jeder Platz bekommt je Partie einen zufälligen Helden – sonst misst man die Stärke der Helden statt die der Startorte */
   const pl=Array.from({length:np},(_,i)=>({ai:true,hero:hp[i],fac:FACS[Math.floor(Math.random()*3)],team:MODE==='teams'?(i<np/2?1:2):MODE==='wechsel'?i%2+1:i+1}));
   A.startWith({w:n,h:n,diff:DIFF,players:pl});UI.autoplay=true;
   const str=p=>G.heroes.filter(h=>h.owner===p).reduce((t,h)=>t+armyStr(h.army,h),0)+G.objs.filter(o=>o.type==='town'&&o.owner===p).reduce((t,o)=>t+armyStr(o.gar)+500,0);
   const snap={};UI.simMaxDay=31;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
   while(!fin&&!G.over&&G.day<31&&Date.now()-t1<600000){await new Promise(r=>setTimeout(r,20));for(const d of [15,30])if(G.day>=d&&!snap[d])snap[d]=G.players.map((_,i)=>str(i))}
   const fin30=snap[30]||G.players.map((_,i)=>str(i));const teamOf=i=>G.players[i].team;const ts={};fin30.forEach((v,i)=>ts[teamOf(i)]=(ts[teamOf(i)]||0)+v);
   const alive=i=>G.objs.some(o=>o.type==='town'&&o.owner===i)||G.heroes.some(h=>h.owner===i);
   const vorn=G.over?teamOf(G.players.findIndex((_,i)=>alive(i))):+Object.keys(ts).sort((a,b)=>ts[b]-ts[a])[0];
   UI.autoplay=false;G.over=true;return {np,s15:snap[15]||null,s30:fin30,teams:G.players.map(p=>p.team),vorn,ende:!!G.over&&G.day<31,tage:G.day,sek:Math.round((Date.now()-t1)/1000)}},[K,MODE,DIFF,NP]);
  all.push(r);console.log(JSON.stringify({partie:g+1,vorn:r.vorn,tage:r.tage,sek:r.sek}));await pg.waitForTimeout(200)}
 const np=all[0].np,rel=(arr)=>{const m=arr.reduce((a,b)=>a+b,0)/arr.length||1;return arr.map(v=>v/m*100)};
 const avg=d=>{const s=new Array(np).fill(0);let c=0;for(const r of all){const a=r[d];if(!a)continue;rel(a).forEach((v,i)=>s[i]+=v);c++}return s.map(v=>Math.round(v/Math.max(1,c)))};
 const spread=d=>{let t=0,c=0;for(const r of all){const a=r[d];if(!a)continue;const x=rel(a);t+=x.reduce((q,v)=>q+Math.abs(v-100),0)/x.length;c++}return Math.round(t/Math.max(1,c))};
 const tw={};for(const r of all)tw[r.vorn]=(tw[r.vorn]||0)+1;
 console.log(`\nStufe ${K} (${RSZ_N[K]}), ${np} Spieler, ${MODE==='teams'?'zwei Teams':MODE==='wechsel'?'zwei Teams, abwechselnd':'jeder gegen jeden'}, ${DIFF}, ${all.length} Partien`);
 console.log('Stärke je Platz Tag 15 (% des Durchschnitts):',avg('s15').join(' / '));
 console.log('Stärke je Platz Tag 30 (% des Durchschnitts):',avg('s30').join(' / '));
 console.log('Mittlere Abweichung vom Durchschnitt innerhalb einer Partie: Tag 15',spread('s15')+' %, Tag 30',spread('s30')+' %');
 console.log('Vorn bzw. Sieger je Team:',JSON.stringify(tw));
 await b.close()})();
const RSZ_N={x:'36×36',s:'48×48',m:'64×64',l:'84×84',r:'112×112',g:'140×140'};
