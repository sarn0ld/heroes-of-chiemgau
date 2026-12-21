// „Teams hinterm Berg“ (113×113, vier gedrehte Täler mit je zwei spiegelgleichen Startorten): Siege, Stärke und Ausscheiden je Tal, je Talhälfte und je Sitzplatz (Zugreihenfolge),
// dazu wann die Achswächter (zwei Brücken + Tor je Tal), die Pass-Bosse und die besetzte Festung fallen und durch wen, und wann die Minen und Wachen der Mitte fallen.
// Aufruf: node tests/fairness-tb.js <Partien> [Stufe] [Höchsttag] [Modus]
//   teams (Standard): 8 Computer, 4 Teams × 2, Zugreihenfolge abwechselnd wie im Menü (Platz k → Team k%4+1)   ffa: 8 Computer, jeder gegen jeden (je zwei Gegner in einem Tal)
//   zwei: 2 Teams × 2 (zwei Täler besetzt, zwei mit neutralen Städten)                                           solo: 4 Einzelne, jeder allein in einem Tal (andere Hälfte neutral bewacht)
// Wie in tests/fairness-hb.js: MENSCH=6,0.7,3 node … (alle nach dem Menschen-Modell, dritte Zahl = nötige Übermacht gegen den Boss), SET="TB_WACHE=2;AI_BOSS_F=2.2" (Stellschrauben), BOSS=4 (HB_BOSS), JOBS=2 (Seiten parallel, Standard 4).
// Taverne: Computer losen weitere Helden im Spiel selbst aus (seit 12/2026); TAVERNE=fest stellt zum Vergleich die alte feste Reihenfolge wieder her (Falle 1 – wer als Zweiter anheuerte, bekam Märchenkönig Ludwig; 48 Partien bis Tag 15, 12/2026: Platz 2 fest 132 %, gelost 98 %).
// Entzerren (die drei Fallen aus KARTE-HINTERM-BERG.md → „Messung“): Tal und Hälfte lost das Spiel selbst aus (HB_FEST bleibt aus) – gelesen wird beides nach dem Start aus TB.halb am Ort der Hauptstadt,
//   so ist Tal/Hälfte vom Sitzplatz unabhängig. Fraktionen wandern je Partie einen Platz weiter (Takt 3); die acht Starthelden werden je Block von 8 Partien neu gemischt und wandern darin je Partie einen Platz weiter
//   (jeder Platz hat jeden Helden einmal je Block, Verbündete wechseln die Partner). Partienzahl am besten ein Vielfaches von 24 (Fraktion × Held); Siegquoten schwanken bei 96 Partien um etwa ±4 Punkte (je Tal), bei 384 um ±2.
// Gewertet wird je Spieler: Siegquote = Anteil der Partien, in denen sein Team gewinnt (unbeendet: das Team mit den meisten Städten). Fair: 1/Zahl der Teams (teams 25 %, ffa 12,5 %, zwei 50 %, solo 25 %).
const {chromium}=require('playwright'),path=require('path'),url=require('url'),fs=require('fs');
const n=+(process.argv[2]||8),diff=process.argv[3]||'normal',maxDay=+(process.argv[4]||100),modus=process.argv[5]||'teams',bossN=+(process.env.BOSS||0),JOBS=+(process.env.JOBS||4);
if(!['teams','ffa','zwei','solo'].includes(modus)){console.log('Modus: teams | ffa | zwei | solo');process.exit(1)}
(async()=>{const b=await chromium.launch({args:["--allow-file-access-from-files"]});/* Bilder unter file:// gelten sonst als fremd: die Kachel-Werkstatt meldete „Non-origin-clean ImageBitmap“ */const t0=Date.now();const res=[];let next=0;
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  if(process.env.MENSCH){const [m,r,bo]=process.env.MENSCH.split(',');await pg.evaluate(([m,r,c,bo])=>{window.MENSCH_MON=+m;window.MENSCH_REF=+r;window.MENSCH_BOSS=+bo||0;window.MENSCH_ALLE=1;(0,eval)(c)},[m,r,fs.readFileSync(path.resolve(__dirname,'mensch-modell.js'),'utf8'),bo])}
  if(process.env.SET)await pg.evaluate(c=>(0,eval)(c),process.env.SET);if(process.env.LOS)await pg.evaluate(()=>{window.TB_LOS=1});if(process.env.TAVERNE==='fest')await pg.evaluate(()=>{window.TB_TAV=1});
  while(next<n){const k=next++;
   const r=await pg.evaluate(async([k,diff,maxDay,modus,bossN])=>{UI.sim=true;UI.autoplay=true;if(bossN)HB_BOSS=bossN;delete window.HB_FEST;/* Täler und Hälften lost das Spiel aus */
    const MM=!!window.MENSCH_ALLE,np=modus==='zwei'||modus==='solo'?4:8,team=i=>modus==='teams'?i%4+1:modus==='zwei'?i%2+1:i+1;
    /* acht Helden, je Block von 8 Partien fest gemischt (einfacher Zufall mit Saat = Block), in der Partie um k weitergerückt */
    const H0=['Juli','Arne','Stefan','David','Heinz vom Stein','Herzog Tassilo','Der Abt von Seeon','Wildschütz Jennerwein'];let s=(k>>3)*7919+13;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};/* wie campSeeded; der einfache Zufall davor verlor bei großen Zahlen Stellen und loste ungleich (Stefan kam in 96 Partien nur 2-mal auf Platz 7) */
    const HP=H0.slice();for(let i=7;i>0;i--){const j=Math.floor(rnd()*(i+1));[HP[i],HP[j]]=[HP[j],HP[i]]}const F=['kingdom','covenant','stronghold'];
    /* LOS=1: Helden und Fraktionen je Partie unabhängig vom Platz auslosen (Saat = Partie) – Gegenprobe, ob ein auffälliger Sitzplatz an der festen Wanderung liegt */const FL=[0,1,2,0,1,2,0,1];if(window.TB_LOS){s=k*104729+71;for(let r=0;r<3;r++)rnd();for(let i=7;i>0;i--){const j=Math.floor(rnd()*(i+1));[HP[i],HP[j]]=[HP[j],HP[i]]}for(let i=7;i>0;i--){const j=Math.floor(rnd()*(i+1));[FL[i],FL[j]]=[FL[j],FL[i]]}}
    const pl=[];for(let i=0;i<np;i++){const hn=window.TB_LOS?HP[i]:HP[(i+k)%8];pl.push({ai:!MM,fac:window.TB_LOS?F[FL[i]]:F[(i+k)%3],hero:hn,name:hn,team:team(i),diff})}
    closeModal();A.startWith({map:'teamberg',diff,players:pl});/* Taverne: Computer losen weitere Helden seit 12/2026 im Spiel selbst unter den freien Namen aus (makeHero). Vorher heuerten alle aus derselben Namensliste in fester Reihenfolge an – wer in der Zugreihenfolge als Zweiter anheuerte, bekam fast immer Märchenkönig Ludwig (+350 Gold pro Tag) und stand an Tag 14 bei 130–140 %. TAVERNE=fest stellt zum Vergleich die alte Reihenfolge wieder her (erster freier Name) */if(window.TB_TAV&&!window.__mh0){window.__mh0=makeHero;makeHero=function(o,f,x,y,big,want){if(!big&&!want){const used=new Set(G.heroes.map(h=>h.name).concat(G.usedNames));want=hirePool(o,f).filter(e=>!used.has(e.n))[0]}return __mh0(o,f,x,y,big,want)}}if(MM)G.players.forEach(P=>{P.ai=true});
    const W=G.W,own=TB.own,halb=TB.halb,TN=G.players.map(p=>p.team!=null?+p.team:0),at=o=>idx(o.x,o.y),[mx,my]=TB.mid;
    /* je Spieler Tal und Hälfte aus der Lage seiner Hauptstadt */
    const cap=G.players.map((p,i)=>G.objs.find(o=>o.type==='town'&&o.owner===i)),info=cap.map(t=>{const hv=halb[at(t)];return {tal:hv>=0?hv>>1:-1,h:hv>=0?hv&1:-1,own:own[at(t)]}});
    const chk=info.filter(x=>x.tal<0||x.own!==x.tal).length;/* Hauptstadt nicht in einer Talhälfte → Messung unbrauchbar */
    const held=G.players.map((p,i)=>(G.heroes.find(h=>h.owner===i)||{name:pl[i].hero}).name);/* beim Start (später wäre der erste Held evtl. ein angeheuerter) */
    /* Achswächter: Monster ohne boss im Pass (Tor) oder auf einem Feld ohne Hälfte, an das beide Hälften desselben Tals grenzen (Brücke; Brückenfelder können außerhalb von TB.own liegen) */
    const talAchse=i=>{const x=i%W,y=(i/W)|0,s=new Set();for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(inMap(x+dx,y+dy)){const v=halb[idx(x+dx,y+dy)];if(v>=0)s.add(v)}for(let t=0;t<4;t++)if(s.has(t*2)&&s.has(t*2+1))return t;return -1};
    const guards=[],boss=[];for(const o of G.objs){if(o.type!=='mon')continue;const i=at(o),ow=own[i],g=a=>({id:o.id,art:a,d:Math.hypot(o.x-mx,o.y-my),day:null,by:null,kampf:false,fight:[]});
     if(o.boss){if(ow>=5)boss.push({id:o.id,tal:ow-5,day:null,by:null});continue}
     if(ow>=5)guards.push({...g('tor'),tal:ow-5});else if(ow!==4&&halb[i]<0){const t=talAchse(i);if(t>=0)guards.push({...g('br'),tal:t})}}
    for(let t=0;t<4;t++){const br=guards.filter(g=>g.tal===t&&g.art==='br').sort((a,b)=>a.d-b.d);br.forEach((g,j)=>g.art=j===br.length-1&&br.length>1?'aussen':'innen')}/* innen = nah am Pass */
    /* Mitte (Kessel): Minen (Gold und Kristall) und Wachen ohne Bosse (Stufe-7-Stapel, Venedigermandl) */
    const mit=G.objs.filter(o=>o.type==='mon'&&!o.boss&&own[at(o)]===4).map(o=>({id:o.id,day:null,by:null,kampf:false,fight:[]})),mMin=G.objs.filter(o=>o.type==='mine'&&own[at(o)]===4),mitte={erst:null,besitz:{}};
    const fortT=G.objs.find(o=>o.type==='town'&&o.x===mx&&o.y===my)/* Festung genau in der Mitte (Merkmal festung geht beim Anlegen nicht mit) */,fort={day:null,by:null},capBy=cap.map(()=>null),outDay=G.players.map(()=>null);
    const after=p=>{const ids=new Set(G.objs.map(o=>o.id));
     for(const g of guards)if(g.day==null&&!ids.has(g.id)){g.day=G.day;g.by=p;g.kampf=g.fight.includes(p)}
     for(const x of boss)if(x.day==null&&!ids.has(x.id)){x.day=G.day;x.by=p}
     for(const g of mit)if(g.day==null&&!ids.has(g.id)){g.day=G.day;g.by=p;g.kampf=g.fight.includes(p)}if(mitte.erst==null&&mMin.some(o=>o.owner>=0))mitte.erst=G.day;
     if(fort.day==null&&fortT&&fortT.owner>=0){fort.day=G.day;fort.by=fortT.owner}
     cap.forEach((t,i)=>{if(capBy[i]==null&&t.owner!==i)capBy[i]=[G.day,t.owner]});G.players.forEach((P,i)=>{if(P.out&&outDay[i]==null)outDay[i]=G.day})};
    /* Stärke und Minen am Tagesanfang ablesen, bevor der erste Spieler zieht. Vorher wurde alle 10 ms abgefragt – ein Zug dauert etwa so lange, der Wert fiel also mitten in den Zug von Platz 2 oder 3 (Truppen gerade aus der Stadt geholt bzw. noch nicht gekauft): Platz 3 erschien mit 140 %, Platz 2 mit 83 % (12/2026) */let tagM=0;const _ai=aiTurn;aiTurn=async function(p){if(G.day!==tagM){tagM=G.day;if([14,21,28].includes(tagM)){str[tagM]=G.players.map((q,i)=>playerStr(i));mines[tagM]=G.players.map((q,i)=>G.objs.filter(o=>o.type==='mine'&&o.owner===i).length)}if([21,28,35,50].includes(tagM))mitte.besitz[tagM]=mMin.filter(o=>o.owner>=0).length}await _ai(p);after(p)};
    const _bt=battle;battle=async function(a,d){const w=await _bt(a,d);if(d.kind==='mon'&&d.ref&&w===0){const g=guards.find(g=>g.id===d.ref.id);if(g)g.fight.push(a.owner);const m=mit.find(g=>g.id===d.ref.id);if(m)m.fight.push(a.owner)}return w};/* Sieg im Kampf gegen einen Wächter */
    const str={},mines={};UI.simMaxDay=maxDay;let fin=false,seen=0;const t1=Date.now();/* Platz 1 zieht auch an Tag 1: endTurn() allein beendet seinen ersten Zug ungespielt, er lag dann einen Tag zurück */aiTurn(0).then(()=>endTurn()).then(()=>fin=true);
    while(!fin&&!G.over&&G.day<maxDay&&Date.now()-t1<900000){await new Promise(r=>setTimeout(r,10));
     seen=G.day}
    aiTurn=_ai;battle=_bt;after(-1);
    const towns=i=>G.objs.filter(o=>o.type==='town'&&o.owner===i).length,tt={};G.players.forEach((P,i)=>{if(!P.out)tt[TN[i]]=(tt[TN[i]]||0)+towns(i)+.001});
    const win=G.over?TN[G.players.findIndex(P=>!P.out)]:+Object.keys(tt).sort((a,b)=>tt[b]-tt[a])[0];
    return {np,nT:new Set(TN).size,tag:G.day,over:G.over,sek:Math.round((Date.now()-t1)/1000),chk,win,team:TN,tal:info.map(x=>x.tal),h:info.map(x=>x.h),
     fac:G.players.map(p=>p.f),held,ng:guards.length,fortOk:!!fortT,str,mines,outDay,capBy,fort,
     mitte:{n:mit.length,nm:mMin.length,erst:mitte.erst,besitz:mitte.besitz,w:mit.map(({day,kampf})=>({day,kampf}))},guards:guards.map(({tal,art,day,by,kampf})=>({tal,art,day,by,kampf})),boss:boss.map(({tal,day,by})=>({tal,day,by}))}},[k,diff,maxDay,modus,bossN]);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,3));await pg.close()}
 await Promise.all(Array.from({length:JOBS},worker));console.log('');
 const TAL=['West','Ost','Nord','Süd'],avg=a=>a.length?Math.round(a.reduce((s,v)=>s+v,0)/a.length):'–',avg1=a=>a.length?(a.reduce((s,v)=>s+v,0)/a.length).toFixed(1):'–',pct=(a,b)=>b?Math.round(a/b*100):0,P=(a,b)=>String(pct(a,b)).padStart(3)+' %';
 const np=res[0].np,nT=res[0].nT,fair=Math.round(1000/nT)/10;
 /* alle Spieler aller Partien als Zeilen: Partie, Platz, Tal, Hälfte, Sieg, Stärke relativ zum Partie-Durchschnitt */
 const rel=(g,d,i)=>{const a=g.str[d];if(!a)return null;const m=a.reduce((s,v)=>s+v,0)/a.length;return m?a[i]/m*100:null};
 const R=[];for(const g of res)for(let i=0;i<g.np;i++)R.push({g,i,tal:g.tal[i],h:g.h[i],sitz:i,fac:g.fac[i],held:g.held[i],won:g.team[i]===g.win,out:g.outDay[i]});
 const first=g=>{const d=g.outDay.filter(v=>v!=null);return d.length?Math.min(...d):null};
 const zeile=L=>{const s=d=>avg(L.map(x=>rel(x.g,d,x.i)).filter(v=>v!=null)),m14=avg1(L.filter(x=>x.g.mines[14]).map(x=>x.g.mines[14][x.i]));
  return `Siege ${P(L.filter(x=>x.won).length,L.length)}   Stärke Tag 14/21/28: ${s(14)}/${s(21)}/${s(28)} %   Minen Tag 14 ${m14}   ausgeschieden ${P(L.filter(x=>x.out!=null).length,L.length)} (zuerst ${P(L.filter(x=>x.out!=null&&x.out===first(x.g)).length,L.length)})   n=${L.length}`};
 const MN={teams:'4 Teams × 2 (abwechselnd)',ffa:'8 jeder gegen jeden',zwei:'2 Teams × 2',solo:'4 Einzelne, je allein im Tal'}[modus];
 console.log(`Teams hinterm Berg, ${MN}, ${diff}${process.env.MENSCH?', Menschen-Modell '+process.env.MENSCH:''}: ${res.length} Partien, beendet ${res.filter(g=>g.over).length}, Ø ${avg(res.map(g=>g.tag))} Tage, Ø ${avg1(res.map(g=>g.sek))} s je Partie  (fair: Siegquote je Spieler ${fair} %, Stärke 100 %)`);
 const bad=res.filter(g=>g.chk||g.ng!==12||!g.fortOk||new Set(g.tal.map((t,i)=>t*2+g.h[i])).size!==g.np).length;if(bad)console.log(`  ACHTUNG: in ${bad} Partien passt die Lage der Hauptstädte nicht (doppelt oder außerhalb einer Talhälfte) oder es sind nicht 12 Achswächter oder die Festung fehlt`);
 console.log('Je Tal (Siege je Spieler; „Tal gewinnt“ = ein Spieler dieses Tals gehört zum Siegerteam, je Partie mit besetztem Tal):');
 TAL.forEach((tn,t)=>{const L=R.filter(x=>x.tal===t),G=res.filter(g=>g.tal.includes(t)),bd=G.map(g=>g.boss.find(x=>x.tal===t)).filter(x=>x&&x.day!=null);
  console.log(`  ${tn.padEnd(5)} ${zeile(L)}   Tal gewinnt ${P(G.filter(g=>g.tal.some((v,i)=>v===t&&g.team[i]===g.win)).length,G.length)}   Boss fällt Ø Tag ${avg(bd.map(x=>x.day))} (in ${pct(bd.length,G.length)} %)`)});
 console.log('Je Startort (acht Feld für Feld gleiche Plätze – Unterschiede hier kommen nicht vom Gelände, sondern davon, wie die Computer mit Himmelsrichtung und Spiegelung umgehen):');TAL.forEach((tn,t)=>[0,1].forEach(h=>console.log(`  ${tn.padEnd(5)} Hälfte ${h}  ${zeile(R.filter(x=>x.tal===t&&x.h===h))}`)));
 console.log('Je Talhälfte (über alle Täler):');[0,1].forEach(h=>console.log(`  Hälfte ${h}  ${zeile(R.filter(x=>x.h===h))}   Ausscheiden Ø Tag ${avg(R.filter(x=>x.h===h&&x.out!=null).map(x=>x.out))}`));
 {let a=0,b2=0,gl=0,kein=0,c0=0,c1=0,tal2=0;for(const g of res)for(let t=0;t<4;t++){const ii=[0,1].map(h=>g.tal.findIndex((v,i)=>v===t&&g.h[i]===h));if(ii.some(i=>i<0))continue;tal2++;
   const [o0,o1]=ii.map(i=>g.outDay[i]);if(o0==null&&o1==null)kein++;else if(o1==null||(o0!=null&&o0<o1))a++;else if(o0==null||o1<o0)b2++;else gl++;
   if(g.capBy[ii[1]]&&g.capBy[ii[1]][1]===ii[0])c0++;if(g.capBy[ii[0]]&&g.capBy[ii[0]][1]===ii[1])c1++}
  if(tal2)console.log(`  Täler mit zwei Spielern: ${tal2}; zuerst ausgeschieden Hälfte 0 ${P(a,tal2)}, Hälfte 1 ${P(b2,tal2)}, gleicher Tag ${P(gl,tal2)}, keiner ${P(kein,tal2)}`+(modus==='ffa'?`;  Hauptstadt erobert vom Talnachbarn: Hälfte 0 nimmt die von 1 ${c0}×, 1 die von 0 ${c1}×`:''))}
 console.log('Je Sitzplatz (Zugreihenfolge):');for(let i=0;i<np;i++){const L=R.filter(x=>x.sitz===i),tv=[0,1,2,3].map(t=>L.filter(x=>x.tal===t).length).join('/'),hv=[0,1].map(h=>L.filter(x=>x.h===h).length).join('/');
  console.log(`  ${i+1}. ${zeile(L)}   Tal W/O/N/S ${tv}, Hälfte ${hv}`)}
 /* Wächter auf der Achse */
 const leer=res.some(g=>[0,1,2,3].some(t=>!g.tal.includes(t)));
 for(const bes of leer?[1,0]:[1]){console.log(`Achswächter (je ${bes?'besetztes':'leeres'} Tal und Partie):`);const GD=res.flatMap(g=>g.guards.filter(x=>g.tal.includes(x.tal)===!!bes).map(x=>({...x,g})));
 for(const art of ['aussen','innen','tor']){const L=GD.filter(x=>x.art===art),D=L.filter(x=>x.day!=null),eig=D.filter(x=>x.by>=0&&x.g.tal[x.by]===x.tal);
  if(L.length)console.log(`  ${{aussen:'äußere Brücke',innen:'innere Brücke',tor:'Tor am Pass'}[art].padEnd(14)} fällt in ${P(D.length,L.length)}, Ø Tag ${avg(D.map(x=>x.day))}, frühestens ${D.length?Math.min(...D.map(x=>x.day)):'–'};  durch eigenes Tal ${P(eig.length,D.length)}, Fremde ${P(D.length-eig.length,D.length)};  per Kampf ${P(D.filter(x=>x.kampf).length,D.length)}, anders (Flucht/Anschluss) ${P(D.filter(x=>!x.kampf).length,D.length)}  n=${L.length}`)}}
 {const T=[];for(const g of res)for(let t=0;t<4;t++){const ii=g.tal.map((v,i)=>v===t?i:-1).filter(i=>i>=0);if(ii.length<2)continue;const d=g.guards.filter(x=>x.tal===t&&x.day!=null).map(x=>x.day);T.push(d.length?Math.min(...d):null)}
  if(T.length){const D=T.filter(v=>v!=null);console.log(`  Talnachbarn erreichen sich (erster Achswächter des Tals fällt): in ${P(D.length,T.length)}, Ø Tag ${avg(D)}, frühestens ${D.length?Math.min(...D):'–'}`)}}
 for(const bes of leer?[1,0]:[1]){const B=res.flatMap(g=>g.boss.filter(x=>g.tal.includes(x.tal)===!!bes).map(x=>({...x,g}))),D=B.filter(x=>x.day!=null);console.log(`Pass-Bosse (${bes?'besetzte':'leere'} Täler): fallen in ${P(D.length,B.length)}, Ø Tag ${avg(D.map(x=>x.day))}, frühestens ${D.length?Math.min(...D.map(x=>x.day)):'–'}; durch das eigene Tal ${P(D.filter(x=>x.by>=0&&x.g.tal[x.by]===x.tal).length,D.length)}`)}
 {const F=res.filter(g=>g.fort.day!=null);console.log(`Festung Reit im Winkl: erobert in ${P(F.length,res.length)}, Ø Tag ${avg(F.map(g=>g.fort.day))}, frühestens ${F.length?Math.min(...F.map(g=>g.fort.day)):'–'};  Eroberer-Team wird Sieger ${P(F.filter(g=>g.team[g.fort.by]===g.win).length,F.length)};  durch Sitz `+Array.from({length:np},(_,i)=>`${i+1}: ${F.filter(g=>g.fort.by===i).length}`).join(', ')+';  durch Tal '+TAL.map((tn,t)=>`${tn} ${F.filter(g=>g.tal[g.fort.by]===t).length}`).join(', ')+`;  Hälfte 0/1 ${F.filter(g=>g.h[g.fort.by]===0).length}/${F.filter(g=>g.h[g.fort.by]===1).length}`)}
 /* Mitte: wann die erste Mine fällt, wie viele Minen zu Beginn von Tag 21/28/35/50 einem Spieler gehören und wie viele Wachen bis dahin weg sind (nur Partien, die den Tag erreichen) */
 {const M=res.map(g=>g.mitte),E=M.filter(m=>m.erst!=null),f1=v=>v.toFixed(1);console.log(`Mitte (${M[0].nm} Minen Gold und Kristall, ${M[0].n} Wachen ohne Bosse): erste Mine fällt in ${P(E.length,M.length)}, Ø Tag ${avg(E.map(m=>m.erst))}, frühestens ${E.length?Math.min(...E.map(m=>m.erst)):'–'}`);
  for(const d of [21,28,35,50]){const L=M.filter(m=>m.besitz[d]!=null);if(!L.length){console.log(`  Tag ${d}: keine Partie so lang`);continue}const weg=L.map(m=>m.w.filter(x=>x.day!=null&&x.day<d)),mw=fn=>f1(weg.reduce((s,a)=>s+a.filter(fn).length,0)/L.length);
   console.log(`  Tag ${String(d).padEnd(2)}  Minen im Besitz Ø ${f1(L.reduce((s,m)=>s+m.besitz[d],0)/L.length)} von ${L[0].nm} (mindestens eine in ${P(L.filter(m=>m.besitz[d]>0).length,L.length)});  Wachen weg Ø ${mw(()=>true)} von ${L[0].n}: per Kampf ${mw(x=>x.kampf)}, anders (Flucht/Anschluss) ${mw(x=>!x.kampf)}   n=${L.length}`)}}
 /* Kontrolle der Entzerrung */
 const by=key=>{const o={};for(const x of R)(o[x[key]]=o[x[key]]||[]).push(x);return o},FN={kingdom:'Königreich',covenant:'Grabesbund',stronghold:'Horde'};
 console.log('Fraktionen:');for(const [f,L] of Object.entries(by('fac')))console.log(`  ${(FN[f]||f).padEnd(11)} ${zeile(L)}`);
 console.log('Helden: '+Object.entries(by('held')).map(([h,L])=>`${h} ${pct(L.filter(x=>x.won).length,L.length)} % (n=${L.length})`).join(', ')+(bossN?`   BOSS=${bossN}`:'')+(process.env.SET?`   SET ${process.env.SET}`:''));
 console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
