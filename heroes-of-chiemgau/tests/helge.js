// Wie stark ist Helge (geheimer Gast der Taverne) im freien Spiel? Ändert nichts am Spiel; greift nur in der Messung beim Anheuern ein.
// Aufruf: node tests/helge.js partien <Partien je Fall> <Fälle> <Stufe>      (je Lauf höchstens 100 Partien zusammen; SAAT=<n> Startnummer, TABS=<n> Seiten zugleich)
//   Ganze Partien (Chiemgau, 1 gegen 1, Menschen-Modell 6/0,7 wie in MESSUNGEN.md). Partie Nr. n hat in jedem Fall dieselbe Zufallssaat (gleiche Karte, Völker, Startheld).
//   Nur der zweite, in der Taverne angeheuerte Held unterscheidet sich:
//     freund      = ein zufälliger der fünf Freunde (Vergleich)
//     helge       = Helge, das Hauptheer behält der Startheld
//     helge-heer  = Helge bekommt das Hauptheer, sobald beide höchstens 12 Felder auseinander sind (so spielt ein Mensch ihn)
//     freund-heer = wie „freund“, aber mit derselben Übergabe (Gegenprobe: liegt es an Helge oder an der Übergabe?)
//     freund-spaet / helge-spaet = der zweite Held kommt wie im Spiel, der geprüfte Held erst ab Tag 10 als dritter, mit Übergabe (so eher im echten Spiel: Helge taucht selten früh auf)
//     helga-heer = gedachte „Helga“ (IDEEN.md): Magierin mit allen Eigenheiten der Bergelfen, dazu Brille, Bart, vom Inn und Skateboard (14 Eigenheiten, 17 Punkte wie Helge); Übergabe wie helge-heer
//   ECHSE=2 rechnet Helge mit dem früheren +2 Angriff als Echsenwesen (bis 1/2027)
//        node tests/helge.js kampf <Kämpfe je Punkt>   Einzelkämpfe: wie viele Truppen sind Helges Eigenheiten gegenüber einem Freund wert (Stufe 1, 5, 10)?
//        node tests/helge.js auswerten <Ausgabe> …     Tabelle über mehrere Läufe
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const MODE=process.argv[2]||'',N=+process.argv[3]||0;
function auswerten(rows){const ord=['freund','freund-heer','helge','helge-heer','helga-heer','freund-spaet','helge-spaet'],VGL={'freund-heer':['freund'],helge:['freund'],'helge-heer':['freund','freund-heer'],'helga-heer':['freund-heer','helge-heer'],'helge-spaet':['freund-spaet']},mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:'–'};
 for(const d of [...new Set(rows.map(r=>r.d))]){console.log('\nSTUFE '+d);const ref={};for(const r of rows)if(r.d===d)(ref[r.fall]=ref[r.fall]||{})[r.k]=r;
  for(const f of ord){const a=rows.filter(r=>r.d===d&&r.fall===f);if(!a.length)continue;const n=a.length,p=mean(a.map(r=>r.s)),an=w=>mean(a.filter(r=>r[w]).map(r=>r[w][0]/Math.max(1,r[w][0]+r[w][1])));
   let t=`ERGEBNIS ${d} ${f.padEnd(11)} n=${n} Siege ${(100*p).toFixed(1)} % ±${(196*Math.sqrt(p*(1-p)/n)).toFixed(1)} offen ${a.filter(r=>r.s===0.5).length} | Anteil an der Stärke beider: Tag 14 ${(100*an('s14')).toFixed(1)} %, Tag 21 ${(100*an('s21')).toFixed(1)} % | angeheuert in ${a.filter(r=>r.tagH).length} Partien, Median Tag ${med(a.filter(r=>r.tagH).map(r=>r.tagH))}`+(/heer|spaet/.test(f)?`, Heer übergeben in ${a.filter(r=>r.tagU).length}`:'')+` | Sieg Median Tag ${med(a.filter(r=>r.s===1).map(r=>r.tag))} | Fehler ${a.filter(r=>r.err).length}`;
   for(const v of VGL[f]||[]){const R=ref[v]||{},q=a.filter(r=>R[r.k]).map(r=>r.s-R[r.k].s);if(q.length>1){const m=mean(q),sd=Math.sqrt(mean(q.map(x=>(x-m)**2))*q.length/(q.length-1));t+=`\n   gegen „${v}“ (gleiche Saaten, n=${q.length}): ${m>=0?'+':''}${(100*m).toFixed(1)} Punkte ±${(196*sd/Math.sqrt(q.length)).toFixed(1)}`}}
   console.log(t)}}}
if(MODE==='auswerten'){const rows=[];for(const f of process.argv.slice(3))for(const l of fs.readFileSync(f,'utf8').split('\n'))if(l.startsWith('P {'))rows.push(JSON.parse(l.slice(2)));auswerten(rows);return}
const FAELLE=(process.argv[4]||'').split(',').filter(Boolean),STUFE=process.argv[5]||'hard',SAAT=+(process.env.SAAT||0),TABS=+process.env.TABS||2;
if(!N||!['partien','kampf'].includes(MODE)||(MODE==='partien'&&(!FAELLE.length||FAELLE.some(f=>!['freund','freund-heer','helge','helge-heer','freund-spaet','helge-spaet','helga-heer'].includes(f))||N*FAELLE.length>100))){console.log('Aufruf: partien <Partien je Fall> <freund,freund-heer,helge,helge-heer,helga-heer,freund-spaet,helge-spaet> <Stufe> (höchstens 100) | kampf <Kämpfe je Punkt> | auswerten <Dateien>');process.exit(1)}
const VOR=()=>{UI.sim=true;HELGE_P=0;window.HELGA='Helga – uralte Magierin vom Inn, in Weiß mit goldenem Schmuck, rotem Kapuzengewand, Enzian und tätowiertem Streifen, wortkarg, neugierig, mit Brille, Bart, Kristallgleve, Skateboard und Katern';/* höchstens 200 Zeichen (cleanName), sonst fehlt die letzte Eigenheit */window.__saat=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}};
(async()=>{const b=await chromium.launch(),t0=Date.now(),fehler=[];
 async function seite(){const pg=await b.newPage();pg.on('pageerror',e=>fehler.push(e.message));await pg.goto(require('url').pathToFileURL(path.join(__dirname,'../index.html')).href);await pg.waitForTimeout(300);await pg.evaluate(VOR);if(process.env.ECHSE)await pg.evaluate(n=>{TRAITS.find(t=>t.t==='Echsenwesen').st.att=n},+process.env.ECHSE);return pg}
 if(MODE==='partien'){const code=fs.readFileSync(path.join(__dirname,'mensch-modell.js'),'utf8'),jobs=[],res=[];for(let k=0;k<N;k++)for(const f of FAELLE)jobs.push([f,SAAT+k]);let next=0;
  await Promise.all(Array.from({length:TABS},async()=>{const pg=await seite();
   await pg.evaluate(code=>{window.MENSCH_MON=6;window.MENSCH_REF=0.7;(0,eval)(code);
    /* der erste angeheuerte Held von Spieler 0 ist vorgegeben, alles Weitere läuft wie im Spiel */
    const hh=hireHero;hireHero=function(t,want){if(t.owner===0&&!want&&!window.__tagH&&(!/spaet/.test(window.__fall)||window.__jetzt)){const nm=/^freund/.test(window.__fall)?parseName(window.__freund):parseName(/^helga/.test(window.__fall)?HELGA:HELGE);window.__tagH=G.day;const h=hh(t,{n:nm.n,d:nm.d});window.__zid=h.id;return h}return hh(t,want)};
    const at=aiTurn;aiTurn=async function(p){if(p===0&&/spaet/.test(window.__fall)&&!window.__tagH&&G.day>=10&&G.players[0].res.gold>=2500){const t=G.objs.find(o=>o.type==='town'&&o.owner===0&&o.b.tavern&&!heroAt(idx(o.x,o.y)));if(t){window.__jetzt=1;hireHero(t).mp=0;window.__jetzt=0}}
     if(p===0&&/heer|spaet/.test(window.__fall)&&window.__zid&&!window.__tagU){const z=G.heroes.find(h=>h.id===window.__zid&&h.owner===0);
      if(z){const m=G.heroes.filter(h=>h.owner===0&&h!==z).sort((x,y)=>armyStr(y.army)-armyStr(x.army))[0];if(m&&armyStr(m.army)>armyStr(z.army)&&Math.max(Math.abs(m.x-z.x),Math.abs(m.y-z.y))<=12){const a=m.army;m.army=z.army;z.army=a;window.__tagU=G.day}}}return at(p)};
    const nd=newDay;newDay=function(){nd();if(G.day===14)window.__s14=[playerStr(0),playerStr(1)];if(G.day===21)window.__s21=[playerStr(0),playerStr(1)]}},code);
   while(next<jobs.length){const [fall,k]=jobs[next++],vor=fehler.length;
    const r=await pg.evaluate(async([fall,k,d])=>{UI.autoplay=false;closeModal();__saat(1000+k);Object.assign(window,{__fall:fall,__tagH:0,__tagU:0,__zid:0,__s14:null,__s21:null});
     const FS=['kingdom','covenant','stronghold'],f=FS[k%3],fo=FS[(k+1+(Math.floor(k/3)%2))%3],hs=DEF_NAMES.ally.map(l=>parseName(l).n),i=Math.floor(Math.random()*5),j=(i+1+Math.floor(Math.random()*4))%5;window.__freund=DEF_NAMES.ally[j];
     A.startWith({map:'chiemgau',diff:d,players:[{ai:false,fac:f,hero:hs[i],name:hs[i]},{ai:true,fac:fo}]});G.players[0].ai=true;UI.autoplay=true;UI.simMaxDay=70;__saat(500000+k);
     let fin=false,err='';const t1=Date.now();endTurn().then(()=>fin=true,e=>{err=String(e&&e.stack||e).slice(0,300);fin=true});
     while(!fin&&!G.over&&G.day<70&&Date.now()-t1<40000)await new Promise(r=>setTimeout(r,20));if(!fin&&!G.over&&G.day<70)err=err||'Zeitlimit an Tag '+G.day;
     const alive=p=>G.objs.some(o=>o.type==='town'&&o.owner===p)||G.heroes.some(h=>h.owner===p),z=G.heroes.find(h=>h.id===__zid);
     return {d,fall,k,f,fo,start:hs[i],zweiter:/^freund/.test(fall)?hs[j]:fall==='helga-heer'?'Helga':'Helge',tagH:__tagH,tagU:__tagU,lebt:z?z.level:0,tag:G.day,s:G.over?(alive(0)?1:0):0.5,s14:__s14,s21:__s21,err}},[fall,k,STUFE]);
    await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(150);if(fehler.length>vor)r.err=r.err||'Seite: '+fehler[vor];res.push(r);console.log('P '+JSON.stringify(r))}
   await pg.close()}));auswerten(res)}
 else{const jobs=[];for(const lv of [1,5,10])for(const fac of ['kingdom','covenant','stronghold'])jobs.push([lv,fac]);let next=0;const out=[];
  await Promise.all(Array.from({length:TABS},async()=>{const pg=await seite();
   while(next<jobs.length){const [lv,fac]=jobs[next++];out.push(await pg.evaluate(async([lv,fac,N])=>{
     UI.autoplay=false;closeModal();A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac,hero:'Juli',name:'Juli'},{ai:true,fac}]});G.players[0].ai=true;UI.autoplay=true;
     let fx=5,fy=5;for(let i=0;i<G.terr.length;i++)if(G.terr[i]==='grass'&&!objAt(i)){fx=i%G.W;fy=i/G.W|0;break}
     /* gleiches Heer aus dem Wochenwachstum; ab Stufe 5 kennen alle dieselben Zauber */
     const P={1:{w:2,t:3},5:{w:3,t:5},10:{w:4,t:7}}[lv],basis=FAC[fac].units.slice(0,P.t).map(t=>({t,n:U[t].grow*P.w}));
     const held=(zeile,o)=>{const e=parseName(zeile),h=makeHero(o,fac,fx,fy,false,{n:e.n,d:e.d});G.heroes.splice(G.heroes.indexOf(h),1);G.usedNames=[];if(lv>1)campLevelTo(h,lv);h.spells=lv>1?['arrow','bless','haste','bolt']:[];h.mana=maxMana(h);return h};
     const heer=x=>{const a=basis.map(y=>{const v=y.n*x,n=Math.floor(v)+(Math.random()<v%1?1:0);return n>0?{t:y.t,n}:null});while(a.length<7)a.push(null);return a};
     /* x = Truppen des Prüflings je Truppen des Gegners (Krieger mit nur +1 Angriff, gleiche Stufe) */
     const kampf=async(zeile,x,sd)=>{const a=held(zeile,0),e=held('Gegner – Krieger',1);a.army=heer(x);e.army=heer(1);const w=sd?await combat(side('hero',a),side('hero',e)):await combat(side('hero',e),side('hero',a));return (w===0)===!!sd};
     const quote=async(l,x,n,s0)=>{let w=0;for(let i=0;i<n;i++){__saat(s0+i*7919);if(await kampf(l[i%l.length],x,i&1))w++}return w/n};
     const halb=async l=>{let lo=0.3,hi=2.5;for(let i=0;i<8;i++){const m=Math.sqrt(lo*hi);if(await quote(l,m,Math.max(40,N>>1),1)>0.5)hi=m;else lo=m}const mid=Math.sqrt(lo*hi),pt=[];for(let i=-3;i<=3;i++)pt.push([i*0.06,await quote(l,mid*Math.exp(i*0.06),N,1000*(i+5))]);
      let a=0,b=10;for(let it=0;it<40;it++){let g0=0,g1=0,h0=0,h1=0,h2=0;for(const [u,y] of pt){const p=1/(1+Math.exp(-(a+b*u))),w=Math.max(1e-6,p*(1-p));g0+=y-p;g1+=(y-p)*u;h0+=w;h1+=w*u;h2+=w*u*u}const det=h0*h2-h1*h1+1e-12;a+=(h2*g0-h1*g1)/det;b+=(h0*g1-h1*g0)/det}return mid*Math.exp(-a/b)};
     const fr=await halb(DEF_NAMES.ally),hg=await halb([HELGE]);return {lv,fac,fr,hg}},[lv,fac,N]))}
   await pg.close()}));
  const nF={kingdom:'Königreich',covenant:'Grabesbund',stronghold:'Horde'};for(const r of out.sort((a,b)=>a.lv-b.lv))console.log(`ERGEBNIS Stufe ${r.lv} ${nF[r.fac].padEnd(11)} gleich stark wie ein einfacher Krieger mit: Freund ${(100*r.fr).toFixed(0)} % der Truppen, Helge ${(100*r.hg).toFixed(0)} % → Helge ist gegenüber einem Freund so viel wert wie ${(100*(r.fr/r.hg-1)).toFixed(0)} % mehr Truppen`);
  for(const lv of [1,5,10]){const a=out.filter(r=>r.lv===lv);console.log(`MITTEL Stufe ${lv}: ${(100*(a.reduce((s,r)=>s+r.fr/r.hg,0)/a.length-1)).toFixed(0)} % mehr Truppen`)}}
 console.log('Seitenfehler:',fehler.length?fehler.slice(0,3):'keine');console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
