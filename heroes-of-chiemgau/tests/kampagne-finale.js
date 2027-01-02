// Finale der ersten Kampagne („Fünf gegen das Schicksal“) messen: ganze Partien ab echten Ständen aus den Berichten der Spieler, gespielt wie die echten Sieger. Ändert nichts am Spiel.
// Aufruf: node tests/kampagne-finale.js <ordner> <Partien≤100> <id,id,…>     (ordner mit <id>.json wie bei kampagne-stefan-echt.js, nie ins Repo legen; Partie i beginnt mit Stand i mod Anzahl)
// ZIT=0: Zitadelle hilft nur der Besatzung, nicht dem Helden in der Stadt (Stand vor dem 27.12.2026). KRIEG=1|2: Runden Kriegsgeschrei. SEITE=<index.html> misst eine andere Fassung. SET="…" wie in kampagne-sim.js.
// Modell (Spieler 0 = die fünf Freunde): alle Truppen gehen zu einem Haupthelden (Haupt-Held je Partie reihum HAUPT, was gekauft wird, ist WEG Tage unterwegs), die anderen sammeln ein und kaufen nach.
//   Hat der Haupt-Held GENUG Stärke, geht der Nachschub an einen zweiten und danach an einen dritten Helden (HEERE), die genauso angreifen – so machen es die echten Sieger auch.
//   Ein Heer greift Helden und Städte des Abts an, sobald er F-mal so stark ist, bis dahin räumt er Kreaturen weg (ab MON-facher Übermacht). Ein Mensch verliert weniger als der Autokampf: REF = Anteil der Verluste, der zurückkommt. PLUS = Gold je Tag extra.
// Zwei Spielstärken, am 2.1.2027 an echten Partien ausgerichtet: geübt = Standardwerte (etwa 65 von 100 Siegen, Median Tag 16), schwächer = REF=0 WEG=2 (etwa 45 von 100).
// Eine andere Fassung mit SEITE braucht ihre Bilder daneben (img/ verlinken), sonst lädt die Seite nicht fertig.
// SAAT=<zahl>: Partie i beginnt mit dem Zufall SAAT+i – gleiche Saat = gleicher Anfang, für gepaarte Vergleiche.
const {chromium}=require('playwright'),path=require('path'),url=require('url'),fs=require('fs');
const DIR=process.argv[2],N=Math.min(100,+(process.argv[3]||20)),IDS=process.argv[4].split(','),E=process.env,SAAT=+(E.SAAT||1000),TAGE=+(E.TAGE||40);
const O={F:+(E.F||1.3),WEG:+(E.WEG||1),PLUS:+(E.PLUS||0),AB:+(E.AB||2),GENUG:+(E.GENUG||50000),HEERE:+(E.HEERE||3),HAUPT:(E.HAUPT||'Arne,David,Julebär,Stefan').split(','),ZIT:E.ZIT,KRIEG:E.KRIEG,SET:E.SET||'',TAGE};
const ST=IDS.map(i=>{const s=JSON.parse(fs.readFileSync(path.join(DIR,i+'.json'),'utf8')).state;return typeof s==='string'?s:JSON.stringify(s)});
(async()=>{const b=await chromium.launch(),t0=Date.now(),res=[];let next=0;const code=fs.readFileSync(path.resolve(__dirname,'mensch-modell.js'),'utf8');
 async function worker(){const pg=await b.newPage(),errs=[];pg.on('pageerror',e=>{if(!/Non-origin-clean/.test(e.message))errs.push(e.message)});
  await pg.goto(url.pathToFileURL(path.resolve(E.SEITE||path.resolve(__dirname,'../index.html'))).href);await pg.waitForTimeout(300);
  await pg.evaluate(([c,mon,ref,o])=>{window.__zufall=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296};
   window.__hum=0;const ih=isHuman;isHuman=p=>(window.__hum&&p===0)||ih(p);window.MENSCH_MON=mon;window.MENSCH_REF=ref;window.MENSCH_H=5;(0,eval)(c);
   if(o.KRIEG)FAC.stronghold.warcry=o.KRIEG==='1'&&FAC.stronghold.warcry===true?true:+o.KRIEG;if(o.ZIT==='0'){const d0=sDef;sDef=s=>{const sd=C.sides[s.side],b=sd.burg;sd.burg=null;try{return d0(s)}finally{sd.burg=b}}}if(o.SET)(0,eval)(o.SET)},[code,+(E.MON||2),+(E.REF||0.5),O]);
  while(next<N){const nr=next++;const r=await pg.evaluate(async([st,S,O,haupt])=>{UI.sim=true;UI.autoplay=true;UI.me=0;const mr=Math.random;Math.random=window.__zufall(S);G=parseState(st);G.cur=0;G.over=false;for(const p of G.players)p.ai=true;
    const nm=h=>baseName(h.name),S_=a=>armyStr(a||[]),hs=h=>armyStr(h.army,h),hum=async f=>{window.__hum=1;try{return await f()}finally{window.__hum=0}},mein=()=>G.heroes.filter(h=>h.owner===0),staedte=p=>G.objs.filter(o=>o.type==='town'&&o.owner===p);
    const weg=[];const str=p=>Math.round(G.heroes.filter(h=>h.owner===p).reduce((t,h)=>t+hs(h),0)+staedte(p).reduce((t,o)=>t+S_(o.gar),0)+(p?0:weg.reduce((t,w)=>t+w.n*U[w.t].aiv,0)));
    const out={end:null,tag:{},stadt:{},burg:[],frei:0,fall:{},haupt:[]};let M=null;
    const HV=h=>S_(h.army)*(1+0.1*h.level);const waehle=()=>{if(M&&G.heroes.includes(M)&&M.owner===0)return M;const a=mein();if(!a.length)return M=null;M=(!out.haupt.length&&a.find(h=>nm(h)===haupt))||a.reduce((x,y)=>HV(y)>HV(x)?y:x);out.haupt.push(nm(M));return M};
    const heere=()=>{const a=[waehle()].filter(Boolean);while(a.length<O.HEERE&&a.length&&hs(a[a.length-1])>=O.GENUG){const x=mein().filter(h=>!a.includes(h)).sort((x,y)=>HV(y)-HV(x))[0];if(!x)break;a.push(x)}for(const h of mein())if(!a.includes(h)&&hs(h)>=O.GENUG*0.4)a.push(h);return a};
    /* Truppen zum Haupthelden: was Nebenhelden und Städte haben, macht sich auf den Weg und ist WEG Tage später da */
    const buendeln=()=>{const H=heere();if(!H.length)return;const m=H.find(h=>hs(h)<O.GENUG)||H[0];const nimm=(a,rest)=>{let k=0;for(let i=0;i<7;i++){const x=a[i];if(!x)continue;let n=x.n;if(rest&&!k){n--;k=1}if(n>0)weg.push({t:x.t,n,d:G.day+O.WEG});if(rest&&k===1){a[i]={t:x.t,n:1};k=2}else a[i]=null}};
      for(const h of mein())if(!H.includes(h))nimm(h.army,1);for(const t of staedte(0))nimm(t.gar,0);
      const pool={};for(const x of m.army)if(x)pool[x.t]=(pool[x.t]||0)+x.n;for(let i=weg.length-1;i>=0;i--)if(weg[i].d<=G.day){pool[weg[i].t]=(pool[weg[i].t]||0)+weg[i].n;weg.splice(i,1)}
      const k=Object.keys(pool).sort((a,b)=>pool[b]*U[b].aiv-pool[a]*U[a].aiv);m.army=emptyArmy();k.slice(0,7).forEach((t,i)=>m.army[i]={t,n:pool[t]});for(const t of k.slice(7))weg.push({t,n:pool[t],d:G.day+1})};
    /* Haupt-Held: nächster geschlagen werdender Held oder nächste Stadt des Abts, ab F-facher Stärke */
    const angriff=async h=>{for(let n=0;n<8&&G.heroes.includes(h)&&!G.over&&h.mp>=70;n++){const P=findPaths(h,true),me=hs(h);let b=null,bd=1e9;
       const ziel=(x,y,stark,bonus)=>{const i=idx(x,y),d=P.dist[i]/bonus;if(P.dist[i]<1e8&&me>=O.F*stark&&d<bd){bd=d;b=i}};
       for(const e of G.heroes)if(e.owner===1){const t=objAt(idx(e.x,e.y)),gar=t&&t.type==='town'?S_(t.gar):0;ziel(e.x,e.y,hs(e)+gar,1.5)}for(const t of staedte(1))if(!heroAt(idx(t.x,t.y)))ziel(t.x,t.y,S_(t.gar)*1.15,1);
       if(b==null||(bd>3*maxMp(h)&&G.day<5))return;const m0=h.mp,w=pathTo(P,b);await moveHero(h,w);if(h.mp===m0)return}};
    const _bt=battle;battle=async function(a,d){const H=[a,d].findIndex(s=>s.owner===0),b0=H>=0&&a.kind==='hero'&&d.kind==='hero'?[S_(a.ref.army),S_(d.ref.army),hs(a.ref),hs(d.ref)]:null,t=b0&&objAt(idx(d.ref.x,d.ref.y)),inS=t&&t.type==='town'&&ally(t.owner,d.owner),zit=inS&&t.b.citadel,tag=G.day;const w=await _bt(a,d);
      if(b0)out.burg.push([tag,H,inS?1:0,zit?1:0,w===H?1:0,...b0.map(Math.round),Math.round(S_([a,d][w].ref.army))]);const L=[a,d][1-w];if(L.kind==='hero'&&L.owner===0&&out.fall[nm(L.hero)]==null)out.fall[nm(L.hero)]=tag;return w};
    const _ce=campEnd;campEnd=async function(win,said,why){if(!out.end){const lebt=mein().length||staedte(0).length;out.end={win:!!win&&!!lebt,why:win&&!lebt?'Spieler ausgelöscht':why||(win?'sieg':'niederlage'),day:G.day}}return _ce.apply(this,arguments)};
    const _mm=monMood;monMood=function(h,m){if(h.owner===0&&(m.friend||campPal(h,m))){window.__hum=1;try{return _mm(h,m)}finally{window.__hum=0}}return _mm(h,m)};/* Bären schließen sich Julebär im Spiel nur bei Menschen an */
    const _ah=aiHeroTurn;aiHeroTurn=async function(h){if(h.owner===0&&G.day>=O.AB&&heere().includes(h)&&hs(h)>5000){await angriff(h);if(G.over||!G.heroes.includes(h))return}return _ah(h)};
    const _at=aiTurn;aiTurn=async function(p){if(p!==0||G.over)return _at(p);waehle();if(G.day>=O.AB)buendeln();const mt=myTurn;myTurn=()=>true;try{await hum(()=>campTurn())}finally{myTurn=mt}if(G.over)return;await _at(p);if(!G.over&&G.day>=O.AB-1)buendeln();
      if(!G.over&&!mein().length&&!staedte(0).length)await campEnd(false,true,'alle Helden und Städte verloren')};
    const snap=()=>{out.tag[G.day]=[str(0),str(1),M&&G.heroes.includes(M)?Math.round(hs(M)):0];out.stadt[G.day]=[staedte(0).length,staedte(1).length]};snap();
    const _nd=newDay;newDay=function(){const r=_nd.apply(this,arguments);snap();if(!out.end&&!G.over&&!mein().length&&!staedte(0).length){out.end={win:false,why:'alle Helden und Städte verloren',day:G.day};G.over=true}G.players[0].res.gold+=O.PLUS;return r};
    UI.simMaxDay=O.TAGE;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);while(!fin&&!G.over&&G.day<O.TAGE&&Date.now()-t1<120000)await new Promise(r=>setTimeout(r,10));if(Date.now()-t1>=120000)out.zeit=1;G.over=true;out.day=G.day;out.z=[staedte(0).length,staedte(1).length];
    await new Promise(r=>setTimeout(r,60));newDay=_nd;aiTurn=_at;aiHeroTurn=_ah;campEnd=_ce;battle=_bt;monMood=_mm;Math.random=mr;return out},[ST[nr%ST.length],SAAT+nr,O,O.HAUPT[Math.floor(nr/ST.length)%O.HAUPT.length]]).catch(e=>({err:String(e).slice(0,400)}));
   r.nr=nr;r.st=IDS[nr%IDS.length];res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,3));await pg.close()}
 await Promise.all([1,2,3,4].map(worker));await b.close();console.log('');const ok=res.filter(r=>!r.err).sort((a,b)=>a.nr-b.nr);if(ok.length<res.length)console.log('ABBRÜCHE',res.length-ok.length,res.find(r=>r.err).err);
 const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:'-'},n=ok.length,si=a=>a.filter(r=>r.end&&r.end.win).length,w=ok.filter(r=>r.end&&r.end.win);
 console.log(`ERGEBNIS Finale: Zitadelle ${O.ZIT==='0'?'nur Besatzung':'wie in der Seite'}, Kriegsgeschrei ${O.KRIEG||'wie im Spiel'}, ${n} Partien, Saat ${SAAT}${E.SEITE?', Seite '+path.basename(path.dirname(E.SEITE)):''}`);
 const by={};for(const r of ok){const k=r.end?(r.end.win?'Sieg: ':'Niederlage: ')+r.end.why:`offen an Tag ${TAGE}`;by[k]=(by[k]||0)+1}console.log(`Ausgang: Sieg ${w.length}/${n}, Siegtag Median ${med(w.map(r=>r.end.day))} ·`,Object.entries(by).map(([k,v])=>k+' '+v).join(' · '));
 console.log('Siege je Stand:',IDS.map(i=>{const a=ok.filter(r=>r.st===i);return `${i.slice(0,6)} ${si(a)}/${a.length}`}).join(' · '),'| je erstem Haupthelden:',O.HAUPT.map(h=>{const a=ok.filter(r=>r.haupt[0]===h);return `${h} ${si(a)}/${a.length}`}).join(' · '));
 console.log('Stärke Freunde:Abt (Haupt-Held), Median:',[1,2,3,4,5,7,10,14].map(t=>{const a=ok.filter(r=>r.tag[t]);return a.length<n/4?'':`T${t} ${[0,1].map(i=>Math.round(med(a.map(r=>r.tag[t][i]))/1000)).join(':')}k (${Math.round(med(a.map(r=>r.tag[t][2]))/1000)}k)`}).filter(Boolean).join(' · '));
 const K=ok.flatMap(r=>r.burg),z=(f,t)=>{const a=K.filter(f);if(a.length)console.log(`  ${t}: ${(a.length/n).toFixed(1)} je Partie, Freunde gewinnen ${Math.round(100*a.filter(x=>x[4]).length/a.length)} %`)};
 z(x=>x[1]===0&&x[3],'Freunde greifen Held des Abts hinter einer Zitadelle an');z(x=>x[1]===0&&!x[3],'Freunde greifen Held des Abts ohne Zitadelle an');z(x=>x[1]===1&&x[3],'Abt greift Held der Freunde hinter einer Zitadelle an');z(x=>x[1]===1&&!x[3],'Abt greift Held der Freunde ohne Zitadelle an');
 if(E.OUT)fs.writeFileSync(E.OUT,JSON.stringify(ok));console.log(`Dauer ${Math.round((Date.now()-t0)/1000)} s`)})();
