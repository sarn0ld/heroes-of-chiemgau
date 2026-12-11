#!/usr/bin/env node
// Tests für Wolpi (ohne Netz, ohne Telegram): node telegram-bot/test.mjs
// Prüft Aufbau und Regeln des Berichts, die Auswahl der letzten Partie und den Worker mit nachgebildetem Telegram und Online-Server.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
import {bericht,geraet} from './analyse.mjs';import {kandidaten,zusatz,artVon} from './auswahl.mjs';
import worker,{hakenGeheimnis,artAus,teilAus,tasten} from './worker.mjs';
const D=JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'spieldaten.json'),'utf8'));
let ok=0,rot=0;const T=async(name,f)=>{try{await f();ok++;console.log('✓',name)}catch(e){rot++;console.log('✗',name,'\n   ',e.message)}};
const gleich=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((m||'')+' erwartet '+JSON.stringify(b)+', war '+JSON.stringify(a))};
const wahr=(x,m)=>{if(!x)throw new Error(m||'Bedingung nicht erfüllt')};

/* Kleiner erfundener Spielstand: 2 Spieler, 12 Tage, Spieler 0 gewinnt an Tag 12 */
function stand(o={}){
  const W=20,hist=[];for(let d=0;d<=12;d++)hist.push({d,h:[1,0,5+d,2,1,300],o:[d>=6?0:1,0,d>=3?0:-1],s:[2000+d*(d<5?200:1500),d===12?0:5000+d*300-(d>=8?4000:0)],g:[3000+d*100,500],e:d===8?[[10,10,1,2,-1,0,1]]:[]});
  return Object.assign({W,H:20,day:12,map:'chiemgau',diff:'normal',over:true,histO:[10,11,12],histH:{1:{n:'Juli',o:0,f:'kingdom',c:'warrior'},2:{n:'Heinz <b>vom</b> Stein',o:1,f:'stronghold',c:'warrior'}},hist,
    players:[{name:'Juli',f:'kingdom',ai:false,out:false,team:1,res:{gold:4200},st:{won:6,lost:1,towns:1,joined:2}},{name:'Heinz <b>vom</b> Stein',f:'stronghold',ai:true,diff:'hard',out:true,team:2,res:{gold:500},st:{won:2,lost:3,towns:0,joined:0}}],
    heroes:[{id:1,name:'Juli',owner:0,level:5,att:4,def:3,pow:1,know:1,army:[{t:'spear',n:40},{t:'bow',n:12},null],arts:['blade'],sk:{logistik:2}}],
    objs:[{id:10,type:'town',name:'Traunstein',x:10,y:10,owner:0,f:'stronghold',cap:true,av:[0,0],gar:[]},{id:11,type:'town',name:'Wasserburg',x:2,y:2,owner:0,f:'kingdom',cap:true,av:[3,1],gar:[]},{id:12,type:'mine',kind:'gold',x:5,y:5,owner:0}],
    labels:[{t:'Seeon',x:6,y:6}],
    blog:[{d:2,x:5,y:5,a:['held',0,1,'Juli'],b:['monster',-1,'wolf',8],w:0,s:[2400,2300,700,0]},{d:4,x:6,y:6,a:['held',0,1,'Juli'],b:['monster',-1,'bear',30],w:1,s:[2800,900,6000,5000]},{d:8,x:10,y:10,a:['held',0,1,'Juli'],b:['held',1,2,'Heinz <b>vom</b> Stein'],w:0,s:[9000,7000,4000,0]}],
    evlog:[{ty:'fall',n:'Heinz <b>vom</b> Stein',hid:2,o:1,wo:0,by:'Juli',day:8},{ty:'out',o:1,wo:0,day:12}]},o)}
const meta=(o={})=>Object.assign({kind:'ende',gid:'abc123',win:0,day:12,map:'chiemgau',dev:'ios',os:'iOS 18.7',scr:'375x812@3',app:true,at:1796932433360},o);
const KOEPFE=['📈 Verlauf der Truppenstärke','🏰 Land und Geld','⚔️ Kämpfe','🦸 Helden','📜 Schlüsselmomente','🥨 Wolpis Urteil'];
const alles=b=>[b.kurz].concat(b.teile);
const sauber=b=>{for(const t of alles(b)){wahr(t.length<=4096,'Nachricht zu lang: '+t.length);wahr(!/undefined|NaN|\[object/.test(t),'Platzhalter im Text: '+(t.match(/.{0,40}(undefined|NaN|\[object).{0,20}/)||[])[0]);
  for(const tag of ['b','i','code'])gleich((t.match(new RegExp('<'+tag+'>','g'))||[]).length,(t.match(new RegExp('</'+tag+'>','g'))||[]).length,'Auszeichnung <'+tag+'> nicht geschlossen:');
  wahr(!/<(?!\/?(b|i|code)>)/.test(t),'fremde Auszeichnung im Text (Namen müssen maskiert sein)')}};
const solo=()=>bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}});

await T('Kurzbericht: eine kurze Nachricht mit Kopf, Ergebnis, Bilanz, Auffälligem, beiden Tipps und Wolpis Satz',()=>{const k=solo().kurz;wahr(k.length<1500,'zu lang: '+k.length);wahr(k.split('\n').length<=22,'zu viele Zeilen: '+k.split('\n').length);
  let i=-1;for(const w of ['🗞️ <b>Einzelspiel</b>','🏁 <b>Juli</b> (Königreich, Mensch) gewinnt an Tag 12 gegen <b>Heinz','📍 Wendepunkt an Tag 5','⚔️ 2 Siege, 1 Niederlage · 🥨','<b>Auffällig</b>','💡 Vor dem Angriff die Stärke vergleichen: 1 Kampf ging','🤪 Und von mir:','🐰 <i>']){const j=k.indexOf(w);wahr(j>i,'fehlt oder steht falsch: '+w+'\n'+k);i=j}
  wahr(k.includes('📱 kleines iPhone (iOS 18.7), als App'),'Gerät');wahr((k.match(/^Tag \d+: /gm)||[]).length<=3,'höchstens drei Auffälligkeiten')});
await T('Abschnitte: immer dieselben in fester Reihenfolge, jeder mit Überschrift; Knöpfe passen dazu',()=>{const b=solo();gleich(b.teile.length,KOEPFE.length);b.teile.forEach((t,i)=>wahr(t.startsWith('<b>'+KOEPFE[i]),'Abschnitt '+i+': '+t.slice(0,40)));
  gleich(b.knoepfe.map(k=>k[0]),['verlauf','land','kampf','helden','momente','preise']);for(const [k] of b.knoepfe)wahr(b.abschnitte[k],'Abschnitt fehlt: '+k);
  const c=bericht({meta:meta({camp:'maibaum:0'}),st:stand({camp:{c:'maibaum',m:0,done:['holz'],goal:[]}}),D,extra:{}});wahr(c.knoepfe.some(k=>k[0]==='ziele')&&c.abschnitte.ziele.startsWith('<b>🎯 Ziele des Kapitels'),'Kampagne hat Ziele')});
await T('Bericht: sauberes Telegram-HTML, Namen maskiert, keine Platzhalter',()=>{for(const art of ['solo','online','kampagne','tutorial']){const s=stand(art==='kampagne'?{camp:{c:'maibaum',m:0,done:['holz'],goal:[],why:'Ziel erreicht: holz'}}:art==='tutorial'?{camp:{c:'tut',m:0,done:['holz','truhe'],goal:[]}}:{});
  const b=bericht({meta:art==='online'?{online:'x1'}:meta(s.camp?{camp:s.camp.c+':0',why:s.camp.why}:{}),st:s,D,extra:{art,online:{created:1,updated:9e6,devs:{0:{dev:'android',m:'Pixel 8',os:'Android 10',app:true}}},zeit:[{kind:'start',t:1796932000000},{kind:'camp:holz',t:1796932100000}],versuche:2,vergleich:[10,14,20]}});sauber(b);wahr(alles(b).join('').includes('Heinz &lt;b&gt;vom&lt;/b&gt; Stein'),'Name nicht maskiert ('+art+')')}});
await T('Bericht: Kampagne und Tutorial nennen weder Fraktion noch Schwierigkeit',()=>{for(const c of ['maibaum','tut']){const t=alles(bericht({meta:meta({camp:c+':0'}),st:stand({camp:{c,m:0,done:[],goal:[]}}),D,extra:{}})).join('\n');
  for(const w of ['Königreich','Grabesbund','Horde','schwer','leicht','brutal','kingdom','stronghold','covenant','Stufe schwerer'])wahr(!t.includes(w),c+': „'+w+'“ steht im Bericht')}
  const frei=alles(solo()).join('\n');wahr(frei.includes('Königreich')&&frei.includes('Horde')&&frei.includes('Computer schwer'),'freies Spiel nennt Fraktion und Stufe');wahr(!/kingdom|stronghold/.test(frei),'interne Schlüssel im Text')});
await T('Bericht: Zahlen stimmen (Kämpfe, Wendepunkt, Einheitennamen)',()=>{const b=solo(),t=b.teile.join('\n');
  wahr(b.abschnitte.kampf.includes('2 gewonnen, 1 verloren'),'Bilanz aus dem Kampfprotokoll');wahr(b.abschnitte.verlauf.includes('ab Tag 5 lag Juli durchgehend vorn'),'Wendepunkt');wahr(t.includes('30× Höhlenbär'),'Einheitenname aus dem Spiel');gleich(b.sticker,'gut-gespielt')});
await T('Bericht: Zieltexte ohne Platzhalter, verlorenes Kapitel heißt nicht „geschafft“',()=>{const t=bericht({meta:meta({camp:'maibaum:3',win:1,why:'Zeitlimit'}),st:stand({camp:{c:'maibaum',m:3,done:[],goal:['wipfel','felln'],why:'Zeitlimit'}}),D,extra:{versuche:3}}).abschnitte.ziele;
  wahr(t.includes('Erbeute die Wipfel')&&t.includes('in der Frist auf den Hochfelln'),'Zieltext');wahr(!/[{}…]/.test(t),'Platzhalter im Ziel');wahr(t.includes('Anlauf Nr. 3 – noch nicht geschafft')&&!t.includes('Geschafft im'),'Anlauf nach Niederlage')});
await T('Bericht: gleiche Partie ergibt immer denselben Text, Niederlage einen anderen Sticker',()=>{gleich(alles(solo()),alles(solo()));gleich(bericht({meta:meta({win:1}),st:stand(),D,extra:{art:'solo'}}).sticker,'oh-mei')});
await T('Bericht: alter oder karger Stand (ohne Verlauf, Protokoll, Ereignisse) geht nicht kaputt',()=>{sauber(bericht({meta:{},st:{players:[{name:'A',ai:false}],heroes:[],objs:[]},D,extra:{}}));sauber(bericht({meta:meta(),st:stand({blog:undefined,evlog:undefined,histO:undefined,labels:undefined}),D:undefined,extra:undefined}))});
await T('Gerät: kleines, mittleres, großes iPhone, Android mit Modell',()=>{gleich(geraet({dev:'ios',os:'iOS 16.7',scr:'375x812@3',app:false}),'kleines iPhone (iOS 16.7), im Browser');gleich(geraet({dev:'ios',scr:'393x852@3',app:true}),'mittleres iPhone, als App');
  gleich(geraet({dev:'ios',os:'iOS 18.4',scr:'414x896@2',app:true}),'großes iPhone (iOS 18.4), als App');gleich(geraet({dev:'android',m:'SM-G998B',os:'Android 10',app:true}),'SM-G998B (Android 10), als App');gleich(geraet({}),'')});

/* Berichtsliste wie vom Online-Server */
const R=(id,t,m)=>({id,token:'tok'+id,t,meta:Object.assign({kind:'ende',win:0,day:5,gid:'g'+id},m)});
const LISTE=[R('solo1',900,{}),R('camp1',800,{camp:'maibaum:1',uid:'u1'}),R('tut1',700,{camp:'tut:0'}),R('on1',600,{kind:'online',online:'on1'}),R('campAlt',500,{camp:'maibaum:1',uid:'u1',win:1}),R('campAb',400,{camp:'maibaum:1',uid:'u1',kind:'abort'}),R('campVor',300,{camp:'maibaum:1',uid:'u1'}),R('start1',100,{kind:'start',gid:'gcamp1'})];
await T('Auswahl: Art erkennen, Einzelspiele nur auf Wunsch, laufende Meldungen zählen nicht',()=>{gleich(LISTE.map(r=>artVon(r.meta)).slice(0,4),['solo','kampagne','tutorial','online']);
  gleich(kandidaten(LISTE,'').map(c=>c.r.id),['camp1','tut1','on1','campAlt','campVor']);gleich(kandidaten(LISTE,'solo').map(c=>c.r.id),['solo1']);gleich(kandidaten(LISTE,'tutorial').map(c=>c.r.id),['tut1']);gleich(kandidaten(LISTE,'online').map(c=>c.r.id),['on1'])});
await T('Auswahl: Anläufe seit dem letzten Sieg, Vergleichstage, Zeitachse',()=>{const z=zusatz(LISTE,LISTE[1],null);gleich(z.versuche,3,'Anläufe:');gleich(z.vergleich,[5],'Vergleich:');gleich(z.zeit.map(x=>x.kind),['ende','start'])});
await T('Befehl: Art und Abschnitt aus dem Text, ohne sich zu verwechseln',()=>{gleich([artAus('online'),artAus('die letzte Kampagne'),artAus('Tutorial bitte'),artAus('solo'),artAus(''),artAus(undefined)],['online','kampagne','tutorial','solo','','']);
  gleich(['kampagne','online','tutorial','solo','','kämpfe','kampagne helden','Verlauf','alles','urteil','ziele','Analysiere das letzte Online-Spiel'].map(teilAus),['','','','','','kampf','helden','verlauf','alles','preise','ziele','']);});

/* Worker mit nachgebildetem Netz */
function netz(spiele){const tgRufe=[];const alt=globalThis.fetch;
  globalThis.fetch=async(u,o)=>{u=String(u);const J=x=>new Response(JSON.stringify(x),{status:x==null?404:200});
    if(u.startsWith('https://api.telegram.org/')){const m=u.split('/').pop(),b=JSON.parse(o.body);tgRufe.push([m,b]);
      return J(m==='getMe'?{ok:true,result:{username:'ChiemgauerBoteBot'}}:m==='getStickerSet'?{ok:true,result:{stickers:Array.from({length:15},(_,i)=>({file_id:'st'+i}))}}:{ok:true,result:{}})}
    if(u.includes('/reports?'))return u.includes('k=geheim')?J({reports:LISTE,total:LISTE.length}):J(null);
    const m=u.match(/\/games\/(\w+)\?(k|t)=(.+)$/);if(m){const g=spiele[m[1]];return g&&(m[2]==='k'?m[3]==='geheim':m[3]==='tok'+m[1])?J(g):J(null)}
    return J(null)};
  return {tgRufe,ende:()=>{globalThis.fetch=alt}}}
const ENV={TELEGRAM_BOT_TOKEN:'123:abc',REPORT_KEY:'geheim',SERVER:'https://server.test'};
const ruf=async(text,kopf,chat={id:7,type:'private'})=>worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:kopf===undefined?{'x-telegram-bot-api-secret-token':await hakenGeheimnis(ENV.TELEGRAM_BOT_TOKEN)}:kopf,body:JSON.stringify({message:{chat,text}})}),ENV,null);
const SPIELE={camp1:{id:'camp1',state:JSON.stringify(stand({camp:{c:'maibaum',m:1,done:['tatort'],goal:['gars']}}))},tut1:{id:'tut1',state:stand({camp:{c:'tut',m:0,done:[],goal:[]}})},solo1:{id:'solo1',state:stand()},
  on1:{id:'on1',over:true,created:100,updated:850,devs:{},state:stand()}};
await T('Worker: ohne oder mit falschem Kennwort kommt niemand durch, und es geht nichts an Telegram',async()=>{const n=netz(SPIELE);try{gleich((await ruf('/analyse',{})).status,403);gleich((await ruf('/analyse',{'x-telegram-bot-api-secret-token':'falsch'})).status,403);gleich(n.tgRufe.length,0)}finally{n.ende()}});
const knopfRuf=async(data,chat={id:7,type:'private'})=>worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:{'x-telegram-bot-api-secret-token':await hakenGeheimnis(ENV.TELEGRAM_BOT_TOKEN)},body:JSON.stringify({callback_query:{id:'c1',data,message:{chat}}})}),ENV,null);
await T('Worker: /analyse schickt genau eine Nachricht mit Knöpfen (zuletzt beendete Partie; Online-Ende zählt, nicht das Anlegen), ohne Sticker',async()=>{const n=netz(SPIELE);try{gleich((await ruf('/analyse')).status,200);
  const s=n.tgRufe.filter(r=>r[0]==='sendMessage');gleich(s.length,1,'Zahl der Nachrichten:');wahr(s[0][1].text.includes('<b>Online-Partie</b>'),'falsche Partie: '+s[0][1].text.slice(0,80));gleich(s[0][1].parse_mode,'HTML');gleich(s[0][1].chat_id,7);
  const k=s[0][1].reply_markup.inline_keyboard.flat(),kn=k.filter(x=>x.callback_data);gleich(kn.map(x=>x.callback_data),['verlauf','land','kampf','helden','momente','preise'].map(t=>'w:'+t+':online:on1'));wahr(kn.every(x=>x.callback_data.length<=64),'Knopfdaten zu lang');
  gleich(k.filter(x=>x.url).map(x=>[x.text,x.url]),[['🗞️ Ganzer Bericht','https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev/b/online/on1']],'Knopf zur Seite:');
  gleich(n.tgRufe.filter(r=>r[0]==='sendSticker').length,0,'kein Sticker (Wunsch des Spielers):')}finally{n.ende()}});
await T('Worker: Knopf schickt genau diesen Abschnitt genau dieser Partie, „Alles“ alle; Unsinn im Knopf bleibt folgenlos',async()=>{const n=netz(SPIELE);try{
  await knopfRuf('w:kampf:kampagne:camp1');let s=n.tgRufe.filter(r=>r[0]==='sendMessage');gleich(n.tgRufe[0][0],'answerCallbackQuery');gleich(s.length,1);wahr(s[0][1].text.startsWith('<b>⚔️ Kämpfe')&&s[0][1].disable_notification===true,s[0][1].text.slice(0,60));
  n.tgRufe.length=0;await knopfRuf('w:ziele:kampagne:camp1');wahr(n.tgRufe.filter(r=>r[0]==='sendMessage')[0][1].text.includes('Erobere Kloster Gars'),'Ziele der Kampagnenpartie');
    n.tgRufe.length=0;await knopfRuf('w:kampf:kampagne:gibtsnicht');wahr(n.tgRufe.filter(r=>r[0]==='sendMessage')[0][1].text.includes('finde ich nicht mehr'),'unbekannte Partie');
  for(const d of ['','w:kampf','x:kampf:solo:solo1','w:kampf:solo:../../etc']){n.tgRufe.length=0;await knopfRuf(d);gleich(n.tgRufe.filter(r=>r[0]!=='answerCallbackQuery').length,0,'Unsinn „'+d+'“:')}}finally{n.ende()}});
await T('Worker: in der Gruppe öffnet der Knopf nur ein Fenster für den Drücker (≤200 Zeichen, reiner Text) und schreibt nichts in den Chat',async()=>{const n=netz(SPIELE),G={id:-5,type:'supergroup'};try{
  await ruf('/analyse solo',undefined,G);const k=n.tgRufe.filter(r=>r[0]==='sendMessage')[0][1].reply_markup.inline_keyboard.flat();gleich(k.filter(x=>x.callback_data).map(x=>x.callback_data.split(':')[1]),['verlauf','land','kampf','helden','preise'],'Knöpfe in der Gruppe:');wahr(k[k.length-1].url.endsWith('/b/solo/solo1'),'Seite auch in der Gruppe');
  for(const t of ['kampf','verlauf','land','helden','preise']){n.tgRufe.length=0;await knopfRuf('w:'+t+':solo:solo1',G);gleich(n.tgRufe.map(r=>r[0]),['answerCallbackQuery'],t+': nur das Fenster:');
    const a=n.tgRufe[0][1];gleich(a.show_alert,true);wahr(a.text.length>10&&a.text.length<=200,t+': Länge '+a.text.length);wahr(!/[<>]|&lt;|&amp;/.test(a.text.replace(/<b>|<\/b>/g,'§'))||a.text.includes('Heinz <b>vom</b> Stein'),t+': Auszeichnung im Fenster: '+a.text)}
  n.tgRufe.length=0;await knopfRuf('w:kampf:solo:solo1',G);wahr(n.tgRufe[0][1].text.includes('2 gewonnen, 1 verloren'),'Inhalt: '+n.tgRufe[0][1].text);
  n.tgRufe.length=0;await knopfRuf('w:kampf:solo:gibtsnicht',G);gleich(n.tgRufe.map(r=>r[0]),['answerCallbackQuery']);wahr(n.tgRufe[0][1].text.includes('finde ich nicht mehr'),'unbekannte Partie im Fenster')}finally{n.ende()}});
await T('Fenster: jede Fassung höchstens 200 Zeichen, auch mit sechs Spielern und langen Namen',()=>{const lang='Der überaus langnamige Erzherzog von und zu Hinterdupfing am Inn';const s=stand();s.players=[0,1,2,3,4,5].map(i=>Object.assign({},s.players[i%2],{name:lang+' '+i}));
  for(const h of s.hist){h.s=[1,2,3,4,5,6].map(x=>x*1000+h.d*100);h.g=[1,2,3,4,5,6]}const b=bericht({meta:meta(),st:s,D,extra:{art:'solo'}});for(const k in b.fenster)wahr(b.fenster[k].length<=200&&b.fenster[k].length>0,k+': '+b.fenster[k].length)});
await T('Worker: Art und Abschnitt wählbar, auch als Befehl in der Gruppe mit Bot-Namen; Einzelspiel nur auf Wunsch',async()=>{const n=netz(SPIELE);try{
  for(const [t,w,zahl] of [['/analyse kampagne','Kampagne „Die Maibäume des Schicksals“, Kapitel 2',1],['/analyse@ChiemgauerBoteBot tutorial','Tutorial',1],['/analyse solo','Einzelspiel',1],['Analysiere das letzte Online-Spiel','Online-Partie',1],['/analyse solo kämpfe','Einzelspiel',2],['/analyse solo alles','Einzelspiel',7]]){n.tgRufe.length=0;await ruf(t,undefined,t.includes('@')?{id:-5,type:'group'}:{id:7,type:'private'});
    const s=n.tgRufe.filter(r=>r[0]==='sendMessage');wahr(s.length&&s[0][1].text.includes('<b>'+w),t+' → '+(s[0]?s[0][1].text.slice(0,90):'nichts'));gleich(s.length,zahl,t+' Nachrichten:')}}finally{n.ende()}});
await T('Worker: Hilfe, unbekannter Text, Gruppe ohne Befehl, kein Treffer, Server weg',async()=>{let n=netz(SPIELE);try{await ruf('/hilfe');wahr(n.tgRufe[0][1].text.includes('/analyse online · kampagne')&&n.tgRufe[0][1].text.includes('Knöpfe'),'Hilfe');n.tgRufe.length=0;
  await ruf('servus');wahr(n.tgRufe[0][1].text.includes('nicht verstanden'),'unbekannt');n.tgRufe.length=0;await ruf('analysiere das letzte Spiel',undefined,{id:-5,type:'group'});gleich(n.tgRufe.length,0,'Gruppe ohne Befehl bleibt still:')}finally{n.ende()}
  n=netz({});try{await ruf('/analyse');wahr(n.tgRufe.some(r=>r[0]==='sendMessage'&&r[1].text.includes('nichts im Archiv')),'kein Treffer')}finally{n.ende()}
  n=netz(SPIELE);try{const e=Object.assign({},ENV,{REPORT_KEY:'falsch'});await worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:{'x-telegram-bot-api-secret-token':await hakenGeheimnis(e.TELEGRAM_BOT_TOKEN)},body:JSON.stringify({message:{chat:{id:7,type:'private'},text:'/analyse'}})}),e,null);
    wahr(n.tgRufe.some(r=>r[0]==='sendMessage'&&r[1].text.includes('Schublade')),'Fehlermeldung')}finally{n.ende()}});
const hol=async(pfad,env=ENV)=>{const r=await worker.fetch(new Request('https://bot.test'+pfad),env,null);return {status:r.status,text:await r.text(),typ:r.headers.get('content-type')}};
await T('Seite: Übersicht zeigt nur beendete Partien, neueste zuerst (Online nach Ende), mit Filter',async()=>{const n=netz(SPIELE);try{const r=await hol('/b');gleich(r.status,200);wahr(r.typ.startsWith('text/html'),r.typ);
  const ids=[...r.text.matchAll(/class="zeile" href="\/b\/(\w+)\/(\w+)"/g)].map(m=>m[1]+'/'+m[2]);gleich(ids,['solo/solo1','online/on1','kampagne/camp1','tutorial/tut1','kampagne/campAlt','kampagne/campVor']);
  wahr(r.text.includes('Kampagne · Kapitel 2 „Der Frevel von Chieming“')&&r.text.includes('noindex'),'Titel und noindex');
  const f=await hol('/b?art=tutorial');gleich([...f.text.matchAll(/class="zeile" href="([^"]+)"/g)].map(m=>m[1]),['/b/tutorial/tut1']);wahr((await hol('/b?art=<script>')).text.includes('class="zeile"')&&!(await hol('/b?art=<script>')).text.includes('<script'),'Unsinn im Filter')}finally{n.ende()}});
await T('Seite: ein Bericht mit Diagramm, allen Abschnitten und Pfeilen zum älteren und neueren',async()=>{const n=netz(SPIELE);try{const r=await hol('/b/kampagne/camp1');gleich(r.status,200);
  for(const w of ['Kampagne „Die Maibäume des Schicksals“, Kapitel 2','<svg viewBox','<polyline','⚔️ Kämpfe','🦸 Helden','🎯 Ziele des Kapitels','<blockquote>🐰 ','href="/b/tutorial/tut1" rel="prev"','href="/b/online/on1" rel="next"','href="/b">Alle Berichte'])wahr(r.text.includes(w),'fehlt: '+w);
  wahr(!r.text.includes('<code>'),'Blockkurve steht nicht auf der Seite (dafür das Diagramm)');
  const neu=await hol('/b/solo/solo1');wahr(neu.text.includes('<span>Neuer →</span>')&&neu.text.includes('rel="prev"'),'neuester Bericht hat keinen Pfeil nach vorn');
  const alt=await hol('/b/kampagne/campVor');wahr(alt.status===404||alt.text.includes('<span>← Älter</span>'),'ältester Bericht hat keinen Pfeil zurück')}finally{n.ende()}});
await T('Seite: Namen bleiben maskiert, kein Skript, unbekannte oder krumme Adressen ergeben keine Berichtsseite, ohne Schlüssel nichts',async()=>{const n=netz(SPIELE);try{const r=await hol('/b/solo/solo1');
  wahr(r.text.includes('Heinz &lt;b&gt;vom&lt;/b&gt; Stein')&&!r.text.includes('Heinz <b>vom</b>'),'Name maskiert');wahr(!/<script/i.test(r.text),'kein Skript');
  gleich((await hol('/b/solo/gibtsnicht')).status,404);for(const p of ['/b/solo/../x','/b/boese/solo1','/b/solo/solo1/mehr']){const x=await hol(p);wahr(!x.text.includes('<svg'),p+' liefert einen Bericht')}
  gleich((await hol('/b',{TELEGRAM_BOT_TOKEN:'123:abc'})).status,503);const bild=await worker.fetch(new Request('https://bot.test/wolpi.webp'),ENV,null);gleich(bild.headers.get('content-type'),'image/webp');wahr((await bild.arrayBuffer()).byteLength>5000,'Bild')}finally{n.ende()}});
await T('Worker: in der Gruppe hört Wolpi auf seinen Namen mit Stichwort (auch als Antwort auf seine Nachricht), sonst schweigt er',async()=>{const n=netz(SPIELE),G={id:-5,type:'supergroup'};const ant=async(text,rm)=>{n.tgRufe.length=0;await worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:{'x-telegram-bot-api-secret-token':await hakenGeheimnis(ENV.TELEGRAM_BOT_TOKEN)},body:JSON.stringify({message:{chat:G,text,reply_to_message:rm}})}),ENV,null);return n.tgRufe.filter(r=>r[0]==='sendMessage').map(r=>r[1])};
  try{for(const t of['meine Analyse ist, dass das zu schwer war','Wolpi ist ein Hase','Wolpi ist alles egal','Wolpilein, Analyse','die Kämpfe waren hart'])gleich((await ant(t)).length,0,t);
    let a=await ant('Wolpi, Analyse bitte');gleich(a.length,1);wahr(a[0].reply_markup,'Knöpfe');
    a=await ant('wolpi zeig die kämpfe');gleich(a.length,2,'Kurzbericht und Abschnitt');
    a=await ant('Hey Wolpi, Bericht zum Tutorial');gleich(a.length,1);wahr(a[0].reply_markup.inline_keyboard.flat().some(k=>(k.url||'').includes('/b/tutorial/')),'Art Tutorial');
    a=await ant('Wolpi, Hilfe!');gleich(a.length,1);wahr(a[0].text.includes('/analyse'),'Hilfe');
    a=await ant('Analyse',{from:{is_bot:true,username:'ChiemgauerBoteBot'}});gleich(a.length,1,'Antwort auf Wolpi');
    gleich((await ant('Analyse',{from:{is_bot:true,username:'AndererBot'}})).length,0,'Antwort auf fremden Bot');
    gleich((await ant('Analyse',{from:{is_bot:false,username:'jemand'}})).length,0,'Antwort auf Mensch')}finally{n.ende()}});
await T('Worker: mit der direkten Verbindung SPIEL geht nichts mehr über die öffentliche Adresse des Online-Servers',async()=>{const n=netz(SPIELE),alt=globalThis.fetch,rufe=[];globalThis.fetch=async(u,o)=>{if(!String(u).includes('api.telegram.org'))throw new Error('öffentlicher Aufruf: '+u);return alt(u,o)};
  try{const e=Object.assign({},ENV,{SPIEL:{fetch:async u=>{rufe.push(String(u));return alt(u)}}});const r=await worker.fetch(new Request('https://bot.test/b/solo/solo1'),e,null);gleich(r.status,200);wahr((await r.text()).includes('<svg'),'Bericht über SPIEL');wahr(rufe.length>=2&&rufe.every(u=>u.startsWith('https://server.test/')),'Aufrufe: '+rufe)}finally{globalThis.fetch=alt;n.ende()}});
await T('Worker: Schlüssel stehen in keiner Antwort an den Aufrufer',async()=>{const r=await worker.fetch(new Request('https://bot.test/'),ENV,null),t=await r.text();wahr(t.includes('im Dienst')&&!t.includes('123:abc')&&!t.includes('geheim'),t)});
console.log('\n'+ok+' grün, '+rot+' rot');process.exit(rot?1:0);
