// Stärke der Helden: NUR der Held variiert. Chiemgau, normal, Spieler (mit KI-Logik, wie tests/duell.js) in Wasserburg gegen einen Computer in Traunstein.
// Aufruf: node tests/helden.js <Partien je Held> <Held,Held,…> [Volk, Standard kingdom]     (je Lauf höchstens 100 Partien)
//         node tests/helden.js boni                          (alle Helden mit Eigenheiten und Startwerten)
//         node tests/helden.js auswerten <Ausgabe> …         (Tabelle über mehrere Läufe)
// Gleich für alle Helden: Partie Nr. n hat dieselbe Zufallssaat (gleiche Karte, gleiches Startheer), dasselbe gegnerische Volk (reihum Königreich, Grabesbund, Horde),
// einen Gegner ohne Eigenheiten und als weitere Helden beider Seiten nur Namen ohne Eigenheiten. Anders als duell.js zieht der Spieler auch an Tag 1.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const MODE=process.argv[2]||'';
function auswerten(rows){const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:'–'},mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
 const by={};for(const r of rows)(by[r.fac+'|'+r.held]=by[r.fac+'|'+r.held]||[]).push(r);
 for(const fac of [...new Set(rows.map(r=>r.fac))]){const keys=Object.keys(by).filter(k=>k.startsWith(fac+'|'));
  const win=a=>a.filter(r=>r.s===1).length/a.length,s14=a=>mean(a.filter(r=>r.str14).map(r=>r.str14[0])),rel=a=>mean(a.filter(r=>r.str14).map(r=>r.str14[0]/Math.max(1,r.str14[0]+r.str14[1])));
  const gw=mean(keys.map(k=>win(by[k]))),gs=mean(keys.map(k=>s14(by[k])));
  console.log(`\n=== Volk des Spielers: ${fac}; ${keys.length} Helden; Mittel Siegquote ${(100*gw).toFixed(1)} %, Mittel Stärke Tag 14 ${Math.round(gs)}`);
  console.log('Held'.padEnd(28)+'Liste     n    Siege  ±95   offen  Stärke T14  (% Mittel)  Anteil am Paar  Partien T14  Tag des Siegs  Fehler');
  for(const k of keys.sort((a,b)=>win(by[b])-win(by[a]))){const a=by[k],p=win(a),n=a.length;
   console.log(k.split('|')[1].padEnd(28)+a[0].liste.padEnd(8)+String(n).padStart(4)+String(Math.round(100*p)).padStart(6)+' %'+String('±'+Math.round(196*Math.sqrt(p*(1-p)/n))).padStart(5)+String(a.filter(r=>r.s===0.5).length).padStart(7)+String(Math.round(s14(a))).padStart(12)+String(Math.round(100*s14(a)/gs)+' %').padStart(11)+String((100*rel(a)).toFixed(1)+' %').padStart(15)+String(a.filter(r=>r.str14).length).padStart(13)+String(med(a.filter(r=>r.s===1).map(r=>r.tag))).padStart(12)+String(a.filter(r=>r.err).length).padStart(10))}
  console.log('Nach Liste (Mittel):');for(const l of [...new Set(keys.map(k=>by[k][0].liste))]){const a=keys.filter(k=>by[k][0].liste===l).flatMap(k=>by[k]),p=win(a);
   console.log(`  ${l.padEnd(8)} n=${a.length}  Siege ${(100*p).toFixed(1)} % ±${(196*Math.sqrt(p*(1-p)/a.length)).toFixed(1)}  Stärke T14 ${Math.round(100*s14(a)/gs)} %`)}}}
if(MODE==='auswerten'){const rows=[];for(const f of process.argv.slice(3))for(const l of fs.readFileSync(f,'utf8').split('\n'))if(l.startsWith('P {'))rows.push(JSON.parse(l.slice(2)));auswerten(rows);return}

const N=+MODE||0,HELDEN=(process.argv[3]||'').split(',').filter(Boolean),FACH=process.argv[4]||'kingdom';
if(MODE!=='boni'&&(!N||N*HELDEN.length>100)){console.log('Aufruf: <Partien je Held> <Helden> [Volk] – höchstens 100 Partien je Lauf');process.exit(1)}
const ROOT=path.join(__dirname,'..'),MIME={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.json':'application/json','.png':'image/png'};
const srv=require('http').createServer((q,a)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){a.writeHead(404);a.end();return}a.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});a.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch();const t0=Date.now(),fehler=[];
 async function seite(){const pg=await b.newPage();pg.on('pageerror',e=>fehler.push(e.message));await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await pg.waitForTimeout(300);return pg}
 if(MODE==='boni'){const pg=await seite();const r=await pg.evaluate(()=>{const out=[];for(const [liste,l] of [['Freunde (DEF_NAMES.ally)',DEF_NAMES.ally],['Bergelfen (FAC.elves.names)',FAC.elves.names],['Bösewichte (DEF_NAMES.enemy)',DEF_NAMES.enemy],['Österreicher (DEF_NAMES.austria)',DEF_NAMES.austria]]){out.push('\n'+liste);
   for(const e of l.map(parseName)){const p=perksOf(e.d),h=heroBase(e.d);closeModal();UI.sim=true;A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac:'kingdom',hero:e.n,name:e.n},{ai:true,fac:'covenant'}]});const x=G.heroes[0];
    out.push(`  ${e.n.padEnd(28)} ${x.cls==='mage'?'Magier ':'Krieger'} Ang ${x.att} Ver ${x.def} Zm ${x.pow} Wis ${x.know} · Bewegung ${maxMp(x)} · Einkommen ${JSON.stringify(x.inc)} · Fähigkeit ${Object.keys(x.sk).join()} · Zauber ${x.spells.join()||'–'} | ${p.list.join('; ')}`);G.over=true}}
   return out.join('\n')});console.log(r);console.log('\nSeitenfehler:',fehler.length?fehler.slice(0,3):'keine');await b.close();srv.close();return}
 const jobs=[];for(const h of HELDEN)for(let k=0;k<N;k++)jobs.push({held:h,k,fac:FACH});const res=[];let next=0;
 async function worker(){const pg=await seite();
  while(next<jobs.length){const job=jobs[next++],vor=fehler.length;
   const r=await pg.evaluate(async({held,k,fac})=>{UI.sim=true;
    const saat=s=>{let a=s>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
    if(!window.__h){window.__h=1;DEF_NAMES.enemy.push('Vergleichsgegner');const nd=newDay;newDay=function(){nd();if(G.day===14)window.__s14=[playerStr(0),playerStr(1)]}}
    const listen={Freunde:DEF_NAMES.ally,Elfen:FAC.elves.names,Boese:DEF_NAMES.enemy,Austria:DEF_NAMES.austria},liste=Object.keys(listen).find(x=>listen[x].some(l=>parseName(l).n===held));
    if(!liste)throw new Error('Held unbekannt: '+held);const zeile=listen[liste].find(l=>parseName(l).n===held),fo=['kingdom','covenant','stronghold'][k%3];
    UI.autoplay=false;window.__s14=null;closeModal();saat(1000+k);
    A.startWith({map:'chiemgau',diff:'normal',players:[{ai:false,fac,hero:held,name:held},{ai:true,fac:fo,hero:'Vergleichsgegner'}]});
    G.names=[[zeile,...FAC.kingdom.names],['Vergleichsgegner',...FAC.covenant.names]];for(const P of G.players){delete P.tav;delete P.tavOff}
    const start={n:G.heroes[0].name,g:G.heroes[1].name,gperks:G.heroes[1].traits.length};
    G.players[0].ai=true;UI.autoplay=true;saat(500000+k);UI.simMaxDay=60;let fin=false,err='';const t1=Date.now();
    aiTurn(0).then(()=>endTurn()).then(()=>fin=true,e=>{err=String(e&&e.stack||e).slice(0,300);fin=true});
    while(!fin&&!G.over&&G.day<60&&Date.now()-t1<30000)await new Promise(r=>setTimeout(r,20));
    if(!fin&&!G.over&&G.day<60)err=err||'Zeitlimit an Tag '+G.day;
    const alive=p=>G.objs.some(o=>o.type==='town'&&o.owner===p)||G.heroes.some(h=>h.owner===p);
    if(start.n!==held||start.g!=='Vergleichsgegner'||start.gperks)err=err||'Start falsch: '+JSON.stringify(start);
    return {held,liste,fac,fo,k,tag:G.day,s:G.over?(alive(0)?1:0):0.5,str14:window.__s14,err}},job);
   await pg.evaluate(()=>{UI.autoplay=false;G.over=true});await pg.waitForTimeout(200);if(fehler.length>vor)r.err=r.err||'Seite: '+fehler[vor];res.push(r);console.log('P '+JSON.stringify(r))}
  await pg.close()}
 await Promise.all([worker(),worker(),worker(),worker()]);
 auswerten(res);console.log('\nSeitenfehler:',fehler.length?fehler.slice(0,3):'keine');console.log('Dauer',Math.round((Date.now()-t0)/1000),'s');await b.close();srv.close()})();
