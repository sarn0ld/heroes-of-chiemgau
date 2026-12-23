// Kampagne 2 („Die Raben vom Untersberg“) simulieren: Spieler 0 spielt wie ein Mensch (tests/mensch-modell.js), die Gegner nach den Missionsdaten.
// Aufruf: node tests/kampagne2-sim.js <Partien> <Mission> [Tage=40]   (höchstens 100 Partien je Lauf; Mission = Index in CAMP.raben.ms, 1 = Kapitel I)
// SET="…": JavaScript vor jeder Partie (Missionsdaten probeweise ändern, z. B. SET="CAMP.raben.ms[1].h[1].army=[['zirbe',30]]"); DEV=<datei.json>: Heldenentwicklung aus früheren Kapiteln.
// MON=<Übermacht>: ab welcher Übermacht das Modell Monster angreift (Vorgabe 6; für Missionen ohne Nachschub, in denen Kämpfe Pflicht sind, etwa 2.5).
// Misst: Ausgang (Sieg/Niederlage mit Grund, Tag), an welchem Tag wie viele Minen der Zielart besetzt waren, wann welcher Wächter fiel, Stärke beider Seiten an Tag 7/14/21, Stadtverlust.
const {chromium}=require('playwright'),path=require('path'),url=require('url'),fs=require('fs');
const N=Math.min(100,+(process.argv[2]||20)),M=+(process.argv[3]||1),TAGE=+(process.argv[4]||40);
const DEVJ=process.env.DEV?JSON.parse(fs.readFileSync(process.env.DEV,'utf8')):{};
(async()=>{const b=await chromium.launch(),t0=Date.now(),res=[];let next=0;const code=fs.readFileSync(path.resolve(__dirname,'mensch-modell.js'),'utf8');
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  await pg.evaluate(([c,mon])=>{window.MENSCH_MON=mon;window.MENSCH_REF=0.7;(0,eval)(c);const _o2=objValue;objValue=function(h,o,P){if(G.camp&&o.type==='town'&&o.keep===1&&h.owner===0&&!ally(o.owner,0)&&armyStr(o.gar)>armyStr(h.army,h)*0.8)return 0;/* befestigte Stadt mit fester Besatzung: ein Mensch sieht „tödlich“ und lässt sie stehen, das Modell rennte sonst hinein */if(G.camp&&o.type==='mon'&&h.owner===0&&campPal(h,o)&&h.army.some(a=>!a||a.t===o.t))return 3000;/* Kreaturen, die sich diesem Helden immer anschließen: holen, nicht meiden */return _o2(h,o,P)}},[code,+process.env.MON||6]);
  while(next<N){next++;const r=await pg.evaluate(async([M,SET,DEV,TAGE,process_env_STADT])=>{UI.sim=true;UI.autoplay=true;const Ms=JSON.stringify(CAMP.raben.ms[M]);if(SET)(0,eval)(SET);const MODELL_FAKTOR=+(window.MODELL_FAKTOR||1.2);/* SET="window.MODELL_FAKTOR=1.1" ändert die Schwelle des Sammelangriffs */
    campBuild('raben',M,DEV);const C0=CAMP.raben.ms[M];G.players[0].ai=true;const _ta=townAssault;if(!process_env_STADT){for(const t of G.objs)if(t.type==='town'&&t.keep===1&&t.owner>0)t.zu=1;townAssault=async function(h,o){if(h.owner===0&&o.keep===1)return false;/* nach dem Sieg über eine Heldin in der Stadt stürmt das Modell nicht hinterher */return _ta.apply(this,arguments)}}/* befestigte Stadt mit fester Besatzung: ein Mensch sieht „tödlich“ und lässt sie stehen – das Modell rennt sonst hinein und verliert den Helden (STADT=1: Modell darf angreifen) */
    const str=p=>Math.round(G.heroes.filter(h=>h.owner===p&&!h.stay).reduce((t,h)=>t+armyStr(h.army,h),0)+G.objs.filter(o=>o.type==='town'&&o.owner===p).reduce((t,o)=>t+armyStr(o.gar),0));
    const home=G.objs.find(o=>o.type==='town'&&o.owner===0),stay=G.heroes.filter(h=>h.stay).map(h=>baseName(h.name)),kind=((C0.ev||[]).find(e=>e.on==='hold')||{}).kind||'wood',hab=(C0.ev||[]).find(e=>e.on==='have'&&e.win),stadt=(C0.ev||[]).find(e=>e.on==='town'&&e.win),besuch=(C0.ev||[]).find(e=>e.on==='visit'&&e.win),vorher=besuch&&besuch.after&&(C0.ev||[]).find(e=>e.id===besuch.after&&e.on==='town'),viele=(C0.ev||[]).find(e=>e.on==='towns'&&e.win);
    const out={end:null,minen:{},fall:{},lostTown:null,foeTown:null,s:{},lv:null,h0:{},wette:null,wach:null};
    const _ce=campEnd;campEnd=async function(win,said,why){if(!out.end)out.end={win:!!win,why:why||(win?'sieg':'niederlage'),day:G.day};return _ce.apply(this,arguments)};
    /* Ereignisse laufen im Spiel nur am Zug eines Menschen: vor dem Zug von Spieler 0 campTurn ausführen (wie tests/kampagne-sim.js) */
    /* Torwache (Kapitel III, zurueck): das Modell bündelt wie der Spieler alles auf eine Heldin und greift an, sobald es für Graf, Gräfin und Besatzung zusammen reicht (MODELL_FAKTOR, Standard 1,2) – von selbst griff es die Torwache nie an (0 von 24 Siegen) */
    const modellSammel=async()=>{const Z=C0.zurueck;if(!Z||G.over)return;const hs=G.heroes.filter(h=>h.owner===0),st=campTown(Z.stadt);if(!hs.length||!st||st.owner===0)return;const S=a=>armyStr(a||[]),ts=G.objs.filter(o=>o.type==='town'&&o.owner===0);
     const gf=G.heroes.find(h=>baseName(h.name)===Z.hero&&h.owner===st.owner),tor=gf&&G.players[gf.owner].hold&&Math.max(Math.abs(gf.x-st.x),Math.abs(gf.y-st.y))<=Z.nah+2,inT=heroAt(idx(st.x,st.y));
     const alle=hs.reduce((t,h)=>t+S(h.army),0)+ts.reduce((t,o)=>t+S(o.gar),0),noetig=(tor?S(gf.army):0)+(inT&&inT.owner===st.owner?S(inT.army):0)+S(st.gar);if(alle<MODELL_FAKTOR*noetig)return;out.sammel=out.sammel||G.day;
     const main=hs.slice().sort((a,b)=>S(b.army)-S(a.army))[0],pool={};for(const h of hs)for(const x of h.army)if(x)pool[x.t]=(pool[x.t]||0)+x.n;for(const o of ts){for(const x of o.gar)if(x)pool[x.t]=(pool[x.t]||0)+x.n;o.gar=emptyArmy()}
     const top=Object.keys(pool).sort((a,b)=>pool[b]*U[b].aiv-pool[a]*U[a].aiv).slice(0,7);for(const h of hs){h.army=emptyArmy();if(h!==main)h.army[0]={t:FAC[h.f].units[0],n:1}}top.forEach((t,i)=>main.army[i]={t,n:pool[t]});
     const P=findPaths(main,true),z=idx(st.x,st.y);if(isFinite(P.dist[z])&&P.dist[z]<1e8)await moveHero(main,pathTo(P,z))};
    const _at=aiTurn;aiTurn=async function(p){if(p===0&&G.camp&&!G.over){const _my=myTurn;myTurn=()=>true;try{await campTurn()}finally{myTurn=_my}if(G.over)return;await modellSammel();if(G.over)return}return _at.apply(this,arguments)};
    UI.simMaxDay=TAGE;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);let d0=0;
    while(!fin&&G.day<TAGE&&!G.over&&Date.now()-t1<90000){await new Promise(r=>setTimeout(r,10));const d=G.day;if(d===d0)continue;d0=d;
     out.minen[d]=G.objs.filter(o=>o.type==='mine'&&o.kind===kind&&o.owner===0).length;for(const n of stay)if(out.fall[n]==null&&!G.heroes.some(h=>baseName(h.name)===n))out.fall[n]=d;
     if(out.lostTown==null&&home&&home.owner!==0)out.lostTown=d;const ft=G.objs.filter(o=>o.type==='town'&&o.key==='Waldlager')[0];if(out.foeTown==null&&ft&&ft.owner===0)out.foeTown=d;
     if(hab&&!out.end&&new Set(G.heroes.filter(h=>h.owner===0).flatMap(h=>h.arts).filter(a=>hab.arts.includes(a))).size>=hab.n){out.end={win:true,why:'Ziel erreicht: '+(hab.id||'have'),day:d};G.over=true}/* Ziel „Gegenstände besitzen“: das Spiel prüft es nur für Menschen */
     if(stadt&&!out.end){const zt=campTown(stadt.town);if(zt&&zt.owner===0){out.end={win:true,why:'Ziel erreicht: '+stadt.id,day:d};G.over=true}}/* Ziel „Stadt einnehmen“: das Spiel prüft es nur für Menschen */
     if(besuch&&!out.end){const vt=vorher?campTown(vorher.town):null;if(vt&&vt.owner===0&&out.vorher==null)out.vorher=d;if((!vt||out.vorher!=null)&&(!besuch.noHero||!G.heroes.some(h=>baseName(h.name)===besuch.noHero))){out.end={win:true,why:'Ziel erreichbar: '+besuch.id,day:d};G.over=true}}/* Ziel „Ort besuchen“: gilt als erreicht, sobald die Vorbedingung (Stadt einmal erobert) erfüllt und die Wächterin geschlagen ist */
     if(viele){const nt=G.objs.filter(o=>o.type==='town'&&o.owner===0).length;out.staedte=out.staedte||{};out.staedte[d]=nt;if(!out.end&&nt>=viele.n){out.end={win:true,why:'Ziel erreicht: '+viele.id,day:d};G.over=true}}
     if(C0.must&&!out.end&&(((G.camp||{}).vars||{}).mustFall||C0.must.some(n=>!G.heroes.some(h=>h.owner===0&&baseName(h.name)===n)))){out.end={win:false,why:'gefallen: '+C0.must.join('/'),day:d};G.over=true}
     if(C0.wette){const W=campWette();out.wette=[W.a,W.b,W.tot];if(out.wach==null&&G.players[1]&&!G.players[1].hold&&C0.pl[1].hold)out.wach=d}
     if(!out.end&&!G.heroes.some(h=>h.owner===0)&&!G.objs.some(o=>o.type==='town'&&o.owner===0)){out.end={win:false,why:'alle Helden und Städte verloren',day:d};G.over=true}
     if([3,5,7,10,14,21,28].includes(d))out.s[d]=[str(0),str(1)];const j=G.heroes.find(h=>h.owner===0);if(j){out.lv=j.level;out.arm=Math.round(armyStr(j.army,j))}out.h0[d]=G.heroes.filter(h=>h.owner===0).length}
    out.day=G.day;campEnd=_ce;aiTurn=_at;townAssault=_ta;CAMP.raben.ms[M]=(0,eval)('('+Ms+')');return out},[M,process.env.SET||'',DEVJ,TAGE,!!process.env.STADT]).catch(e=>({err:String(e)}));
   await pg.evaluate(()=>{UI.autoplay=false;if(G)G.over=true});await pg.waitForTimeout(100);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,3));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 const ok=res.filter(r=>!r.err);if(ok.length<res.length)console.log('Abbrüche:',res.filter(r=>r.err).slice(0,2));
 const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:'-'};
 const w=ok.filter(r=>r.end&&r.end.win),l=ok.filter(r=>r.end&&!r.end.win),o=ok.filter(r=>!r.end),by={};for(const r of ok){const k=r.end?(r.end.win?'Sieg: ':'Niederlage: ')+r.end.why:'offen bis Tag '+TAGE;by[k]=(by[k]||0)+1}
 console.log(`Kampagne 2, Mission ${M}, ${ok.length} Partien`);
 console.log(`Ausgang: Sieg ${w.length}/${ok.length} (${Math.round(w.length/Math.max(1,ok.length)*100)} %), Niederlage ${l.length}, offen ${o.length} · Sieg am Tag (Median) ${med(w.map(r=>r.end.day))}, frühestens ${Math.min(...w.map(r=>r.end.day))}, spätestens ${Math.max(...w.map(r=>r.end.day))}`);
 console.log('  ',Object.entries(by).map(([k,n])=>k+' '+n).join(' · '));
 const DAYS=[3,5,7,10,14,21,28];console.log('Besetzte Minen der Zielart (Median je Tag):',DAYS.map(d=>`T${d}: ${med(ok.map(r=>r.minen[d]))}`).join('  '));
 const names=[...new Set(ok.flatMap(r=>Object.keys(r.fall)))];console.log('Wächter gefallen (Median Tag, Anteil):',names.map(n=>`${n}: ${med(ok.map(r=>r.fall[n]))} (${ok.filter(r=>r.fall[n]!=null).length}/${ok.length})`).join(' · ')||'-');
 console.log('Stärke Spieler gegen Gegner (Median):',DAYS.map(d=>`T${d}: ${med(ok.map(r=>r.s[d]&&r.s[d][0]))}/${med(ok.map(r=>r.s[d]&&r.s[d][1]))}`).join('  '));
 console.log('Stadt verloren:',ok.filter(r=>r.lostTown!=null).length,'· Waldlager erobert:',ok.filter(r=>r.foeTown!=null).length,'(Median Tag',med(ok.map(r=>r.foeTown))+')','· Stufe des Helden am Ende (Median):',med(ok.map(r=>r.lv)));
 console.log('Stärke des ersten Helden am Ende (Median):',med(ok.map(r=>r.arm)));
 if(ok.some(r=>r.staedte))console.log('Eigene Städte (Median je Tag):',DAYS.map(d=>`T${d}: ${med(ok.map(r=>r.staedte&&r.staedte[d]))}`).join('  '));
 if(ok.some(r=>r.vorher!=null))console.log('Vorbedingung (Stadt erobert) am Tag (Median):',med(ok.map(r=>r.vorher)),'('+ok.filter(r=>r.vorher!=null).length+'/'+ok.length+')');
 if(ok.some(r=>r.sammel))console.log('Sammelangriff des Modells (Median Tag):',med(ok.filter(r=>r.sammel).map(r=>r.sammel)),'('+ok.filter(r=>r.sammel).length+'/'+ok.length+')');if(ok.some(r=>r.wette)){const ws=ok.filter(r=>r.wette);console.log('Wette (Median a/b von '+ws[0].wette[2]+'):',med(ws.map(r=>r.wette[0]))+'/'+med(ws.map(r=>r.wette[1])),'· a vorn',ws.filter(r=>r.wette[0]>r.wette[1]).length,'· b vorn',ws.filter(r=>r.wette[1]>r.wette[0]).length,'· gleich',ws.filter(r=>r.wette[0]===r.wette[1]).length,'· Gegner geweckt (Median Tag):',med(ws.map(r=>r.wach)),'('+ws.filter(r=>r.wach!=null).length+'/'+ws.length+')')}
 console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
