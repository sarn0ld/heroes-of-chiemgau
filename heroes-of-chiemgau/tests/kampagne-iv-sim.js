// Kapitel IV („Des Abtes Segen“) simulieren: An welchem Tag schafft der Abt das Ritual?
// Aufruf: node tests/kampagne-iv-sim.js <Partien> [Übermacht=1.3]   (höchstens 100 Partien je Lauf)
// Spieler 0 (Abt) spielt mit der KI und dem Menschen-Modell (tests/mensch-modell.js), dazu zielgerichtet wie ein Mensch, der die Mission kennt:
//   Sobald der Abt einen Wächter (Julebär, Graf vom Inn) mit der angegebenen Übermacht schlagen kann, zieht er zu ihm;
//   ist ein Wächter weg, holt er dessen Wipfel am Maibaum; mit beiden Wipfeln läuft er zum Gipfelkreuz am Hochfelln.
// Kampagnen-Ereignisse laufen in der Simulation nicht – Wipfel und Ritual werden hier nachgebildet. Gerechnet wird bis Tag 30 (ohne Zeitlimit),
// damit sichtbar wird, wie viele Partien bei 15 oder 21 Tagen gereicht hätten.
// DEV=<datei.json>: Heldenentwicklung (z. B. tests/kampagne-dev-iv-arne.json = Juli und Abt wie in Arnes Partie vom 9.12.2026).
// SET="…": JavaScript, das vor jeder Partie läuft (z. B. SET="AI_UMWEG_D=[]"). NOJOIN=1: Juli schließen sich keine Monster an (Variante zum Vergleich). OUT=<datei.json>: jede Partie einzeln speichern (Stärke je Tag), um Etappen zusammenzuzählen.
// Sieger: der Abt, wenn das Ritual bis Tag 15 (Zeitlimit) gelingt, sonst Juli.
const {chromium}=require('playwright'),path=require('path'),url=require('url'),fs=require('fs');
const N=Math.min(100,+(process.argv[2]||20)),F=+(process.argv[3]||1.3),DEVJ=process.env.DEV?JSON.parse(fs.readFileSync(process.env.DEV,'utf8')):{},NOJOIN=!!process.env.NOJOIN;
(async()=>{const b=await chromium.launch(),t0=Date.now(),res=[];let next=0;const code=fs.readFileSync(path.resolve(__dirname,'mensch-modell.js'),'utf8');
 async function worker(){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href);await pg.waitForTimeout(300);
  await pg.evaluate(c=>{window.MENSCH_MON=6;window.MENSCH_REF=0.7;(0,eval)(c)},code);
  while(next<N){next++;const r=await pg.evaluate(async([F,DEV,NOJOIN,SET])=>{UI.sim=true;UI.autoplay=true;if(SET)(0,eval)(SET);const M=3,Ms=JSON.parse(JSON.stringify(CAMP.maibaum.ms[M]));
    campBuild('maibaum',M,DEV);CAMP.maibaum.ms[M]=Ms;
    /* Im Spiel ruft campTurn am ersten Zugbeginn des Menschen gildeNachholen – in der Simulation läuft campTurn nicht. Einmal ohne UI.sim, damit auch ein Held in der Stadt die Zauber lernt. */
    UI.sim=false;gildeNachholen();UI.sim=true;
    const wb=campTown('Wasserburg'),Z=a=>(a||[]).map(k=>SP[k].n),gilde={besitzer:G.players[wb.owner].name,zauber:Z(wb.gs),helden:G.heroes.filter(h=>h.owner===wb.owner&&h.x===wb.x&&h.y===wb.y).map(h=>({n:h.name,mana:h.mana,kann:Z(h.spells)}))};
    G.players[0].ai=true;
    const ABT='Der Abt von Seeon',abt=()=>G.heroes.find(h=>h.name===ABT),ob=n=>G.objs.find(o=>o.name===n),
     G2={Julebär:'Maibaum Amerang','Graf vom Inn':'Maibaum Eggstätt'},out={gilde,g:{},w:{},ritual:null,abtDown:null,s7:null,s14:null,juliAtt:0,joins:0,joinStr:0,day:{},out0:null},got=new Set();
    const _mm=monMood;if(NOJOIN)monMood=function(h,m){const r=_mm(h,m);return r.kind==='join'&&baseName(h.name)==='Juli'?{kind:null}:r};
    const _md=aiMonDeal;aiMonDeal=function(h,m){const s=m.n*U[m.t].aiv,r=_md(h,m);if(r&&baseName(h.name)==='Juli'){out.joins++;out.joinStr+=s}return r};
    const str=p=>Math.round(G.heroes.filter(h=>h.owner===p).reduce((t,h)=>t+armyStr(h.army,h),0)+G.objs.filter(o=>o.type==='town'&&o.owner===p).reduce((t,o)=>t+armyStr(o.gar),0));
    const snap=()=>{const o={p:[str(0),str(1)]};for(const h of G.heroes)o[baseName(h.name)]=Math.round(armyStr(h.army,h));out.day[G.day]=o};snap();const _nd=newDay;newDay=function(){_nd();snap()};
    const at=(h,o)=>o&&h.x===o.x&&h.y===o.y,near=(h,o)=>o&&Math.abs(h.x-o.x)<=1&&Math.abs(h.y-o.y)<=1;
    const check=()=>{const h=abt();if(!h)return;for(const g in G2){if(!G.heroes.some(e=>e.name===g)&&out.g[g]==null)out.g[g]=G.day;const o=ob(G2[g]);if(out.g[g]!=null&&!got.has(g)&&(at(h,o)||near(h,o))){got.add(g);out.w[g]=G.day}}
     if(got.size===2&&out.ritual==null&&near(h,ob('Gipfelkreuz Hochfelln'))){out.ritual=G.day;G.over=true}};
    const _ai=aiHeroTurn;aiHeroTurn=async function(h){if(h.name!==ABT)return _ai(h);
     for(let k=0;k<6&&G.heroes.includes(h)&&h.mp>=70&&!G.over;k++){check();if(G.over)return;const hs=armyStr(h.army,h);let tgt=null;
      if(got.size===2)tgt=ob('Gipfelkreuz Hochfelln');
      else{for(const g in G2)if(out.g[g]!=null&&!got.has(g)){tgt=ob(G2[g]);break}
       if(!tgt){const es=G.heroes.filter(e=>G2[e.name]&&hs>armyStr(e.army,e)*F);if(es.length){const P=findPaths(h,true);es.sort((a,b)=>P.dist[idx(a.x,a.y)]-P.dist[idx(b.x,b.y)]);if(P.dist[idx(es[0].x,es[0].y)]<Infinity){const st=pathTo(P,idx(es[0].x,es[0].y));if(!(await moveHero(h,st)))break;continue}}}}
      if(!tgt)break;const P=findPaths(h,true);let best=-1,bd=Infinity;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=tgt.x+dx,y=tgt.y+dy;if(x<0||y<0||x>=G.W||y>=G.H)continue;const i=idx(x,y);if(P.dist[i]<bd){bd=P.dist[i];best=i}}
      if(best<0||bd===Infinity)break;if(best===idx(h.x,h.y)){check();break}const st=pathTo(P,best);if(!st.length||!(await moveHero(h,st)))break}
     check();if(!G.over&&G.heroes.includes(h)&&h.mp>=70)return _ai(h)};
    const _bt=battle;battle=async function(a,d){if(a.owner===1&&d.owner===0&&a.kind==='hero')out.juliAtt++;return _bt(a,d)};
    UI.simMaxDay=30;let fin=false;const t1=Date.now();endTurn().then(()=>fin=true);
    while(!fin&&!G.over&&G.day<30&&Date.now()-t1<60000){await new Promise(r=>setTimeout(r,15));const d=G.day;check();
     if(out.abtDown==null&&!abt())out.abtDown=d;if(out.out0==null&&G.players[0].out)out.out0=d;if(d>=7&&!out.s7)out.s7=[str(0),str(1)];if(d>=14&&!out.s14)out.s14=[str(0),str(1)]}
    snap();aiHeroTurn=_ai;battle=_bt;monMood=_mm;aiMonDeal=_md;newDay=_nd;return out},[F,DEVJ,NOJOIN,process.env.SET||'']);
   await pg.evaluate(()=>{UI.autoplay=false;if(G)G.over=true});await pg.waitForTimeout(100);res.push(r);process.stdout.write('.')}
  if(errs.length)console.log('\nFEHLER',errs.slice(0,2));await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);console.log('');
 const q=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);if(!s.length)return `nie (0/${a.length})`;const p=f=>s[Math.min(s.length-1,Math.floor(s.length*f))];return `Median Tag ${p(.5)} (25 %: ${p(.25)}, 75 %: ${p(.75)}; ${s.length}/${a.length})`};
 console.log(`Kapitel IV, Übermacht ${F}, ${res.length} Partien`);
 const G0=res[0].gilde;console.log(`Gilde Wasserburg (${G0.besitzer}, 1. Partie): ${G0.zauber.join(', ')||'keine Zauber'};`,G0.helden.map(h=>`${h.n} (Mana ${h.mana}) kann: ${h.kann.join(', ')||'nichts'}`).join(' | '),`· Partien mit Zaubern in der Gilde: ${res.filter(r=>r.gilde.zauber.length).length}/${res.length}`);
 console.log('Julebär geschlagen:',q(res.map(r=>r.g['Julebär'])));console.log('Graf geschlagen:  ',q(res.map(r=>r.g['Graf vom Inn'])));
 console.log('Ritual geschafft: ',q(res.map(r=>r.ritual)));
 for(const L of [12,13,15,18,21])console.log(`  bis Tag ${L}: ${res.filter(r=>r.ritual!=null&&r.ritual<=L).length}/${res.length}`);
 console.log('Abt gefallen:',q(res.map(r=>r.abtDown)),' Angriffe von Juli auf den Abt (Schnitt):',(res.reduce((t,r)=>t+r.juliAtt,0)/res.length).toFixed(1));
 const avg=k=>{const a=res.map(r=>r[k]).filter(Boolean);return a.length?`${Math.round(a.reduce((t,x)=>t+x[0],0)/a.length)} gegen ${Math.round(a.reduce((t,x)=>t+x[1],0)/a.length)}`:'-'};
 console.log('Stärke Tag 7 (Abt gegen Juli):',avg('s7'),' Tag 14:',avg('s14'));
 console.log('Abt gewinnt (Ritual bis Tag 15):',res.filter(r=>r.ritual!=null&&r.ritual<=15).length+'/'+res.length,' Anschlüsse bei Juli (Schnitt):',(res.reduce((t,r)=>t+r.joins,0)/res.length).toFixed(1));
 if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(res));
 console.log('Einzeln (Ritualtag):',res.map(r=>r.ritual==null?'–':r.ritual).join(' '));console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close()})();
