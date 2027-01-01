#!/usr/bin/env node
// Tests für Wolpi (ohne Netz, ohne Telegram): node telegram-bot/test.mjs
// Prüft Aufbau und Regeln des Berichts, die Auswahl der letzten Partie und den Worker mit nachgebildetem Telegram und Online-Server.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
import {bericht,geraet} from './analyse.mjs';import {kandidaten,zusatz,artVon,eigen,eigenOnline,tempo} from './auswahl.mjs';import {changelogAus,neuesText} from './neues.mjs';import {STICKER,stickerZu,stickerEnde} from './sticker.mjs';
import worker,{hakenGeheimnis,artAus,teilAus,tasten,runde,offene,karteAus,LAENGSTE} from './worker.mjs';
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
  let i=-1;for(const w of ['🗞️ <b>Einzelspiel</b>','🏁 <b>Juli</b> (Königreich, Mensch) gewinnt an Tag 12 gegen <b>Heinz','📍 Wendepunkt an Tag 5','⚔️ 2 Siege, 1 Niederlage\n🥨🥨🥨½ 3,5 von 5 Brezen','<b>Auffällig</b>','💡 Vor dem Angriff die Stärke vergleichen: 1 Kampf ging','🤪 Und von mir:','🐰 <i>']){const j=k.indexOf(w);wahr(j>i,'fehlt oder steht falsch: '+w+'\n'+k);i=j}
  wahr(/\n\n<i>📅 \d\d\.\d\d\., \d\d:\d\d Uhr · 🗺️ Chiemgau · ⏳ 12 Tage · 📱 kleines iPhone, als App<\/i>$/.test(k),'Rahmendaten als eine kleine Zeile ganz unten: '+k);wahr(k.split('\n')[1]===''&&k.split('\n')[2].startsWith('🏁'),'gleich nach der Überschrift das Ergebnis');wahr((k.match(/^Tag \d+: /gm)||[]).length<=3,'höchstens drei Auffälligkeiten')});
await T('Abschnitte: immer dieselben in fester Reihenfolge, jeder mit Überschrift; Knöpfe passen dazu',()=>{const b=solo();gleich(b.teile.length,KOEPFE.length);b.teile.forEach((t,i)=>wahr(t.startsWith('<b>'+KOEPFE[i]),'Abschnitt '+i+': '+t.slice(0,40)));
  gleich(b.knoepfe.map(k=>k[0]),['verlauf','land','kampf','helden','momente','preise']);for(const [k] of b.knoepfe)wahr(b.abschnitte[k],'Abschnitt fehlt: '+k);
  const c=bericht({meta:meta({camp:'maibaum:0'}),st:stand({camp:{c:'maibaum',m:0,done:['holz'],goal:[]}}),D,extra:{}});wahr(c.knoepfe.some(k=>k[0]==='ziele')&&c.abschnitte.ziele.startsWith('<b>🎯 Ziele des Kapitels'),'Kampagne hat Ziele')});
await T('Bericht: sauberes Telegram-HTML, Namen maskiert, keine Platzhalter',()=>{for(const art of ['solo','online','kampagne','tutorial']){const s=stand(art==='kampagne'?{camp:{c:'maibaum',m:0,done:['holz'],goal:[],why:'Ziel erreicht: holz'}}:art==='tutorial'?{camp:{c:'tut',m:0,done:['holz','truhe'],goal:[]}}:{});
  const b=bericht({meta:art==='online'?{online:'x1'}:meta(s.camp?{camp:s.camp.c+':0',why:s.camp.why}:{}),st:s,D,extra:{art,online:{created:1,updated:9e6,devs:{0:{dev:'android',m:'Pixel 8',os:'Android 10',app:true}}},zeit:[{kind:'start',t:1796932000000},{kind:'camp:holz',t:1796932100000}],versuche:2,vergleich:[10,14,20]}});sauber(b);wahr(alles(b).join('').includes('Heinz &lt;b&gt;vom&lt;/b&gt; Stein'),'Name nicht maskiert ('+art+')')}});
await T('Kapitel 3 (nur ein Verbündeter, kein Gegner): Sieg und Niederlage richtig, auch im Archiv und Wochenboten',async()=>{
  const pl=[{n:'Stefan',ai:false,f:'stronghold',team:1},{n:'David',ai:true,f:'kingdom',team:1}],s=()=>{const x=stand({camp:{c:'maibaum',m:2,done:[],goal:[]}});x.players=x.players.slice(0,2).map((p,i)=>Object.assign({},p,{name:pl[i].n,ai:pl[i].ai,team:1,out:false}));return x},b=(win,why)=>bericht({meta:meta({camp:'maibaum:2',win,why,pl}),st:s(),D,extra:{}});
  const g=b(0,'Ziel erreicht: wahrheit'),v=b(1,'alle Helden und Städte verloren');wahr(/🏁 <b>Stefan<\/b> gewinnt an Tag 12 – Ziel/.test(g.kurz),g.kurz);wahr(/🏁 <b>Stefan<\/b> verliert an Tag 12 – alle/.test(v.kurz),v.kurz);
  for(const x of [g,v]){wahr(!/Kein Sieger|Mensch|Computer|gegen <b>David|durchgehend vorn/.test(x.kurz),x.kurz);sauber(x)}wahr(!/Verloren\.|Kopf hoch|Das war nichts/.test(g.kurz),'Sieg mit Trostspruch: '+g.kurz);
  const {beendetePartien}=await import('./woche.mjs'),L=[0,1].map(win=>({id:'k'+win,t:5,meta:{kind:'ende',camp:'maibaum:2',gid:'k'+win,win,day:9,pl}}));gleich(beendetePartien(L,0,9).map(x=>x.sieg),[true,false]);
  const {archiv}=await import('./worker.mjs'),A=await archiv({},L);gleich(A.map(x=>[x.wer,x.sieger]),[['Stefan mit David · 9 Tage','Stefan'],['Stefan mit David · 9 Tage','']])});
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
const ENV={TELEGRAM_BOT_TOKEN:'123:abc',REPORT_KEY:'geheim',SERVER:'https://server.test',STICKER_IMMER:1};   /* STICKER_IMMER: die älteren Tests prüfen, welcher Sticker zu welchem Anlass gehört; wie selten er wirklich kommt, prüft ein eigener Test */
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
    n.tgRufe.length=0;await knopfRuf('w:kampf:kampagne:gibtsnicht');wahr(n.tgRufe.filter(r=>r[0]==='sendMessage')[0][1].text.includes('Diese Partie'),'unbekannte Partie');
  for(const d of ['','w:kampf','x:kampf:solo:solo1','w:kampf:solo:../../etc']){n.tgRufe.length=0;await knopfRuf(d);gleich(n.tgRufe.filter(r=>r[0]!=='answerCallbackQuery').length,0,'Unsinn „'+d+'“:')}}finally{n.ende()}});
await T('Worker: in der Gruppe öffnet der Knopf nur ein Fenster für den Drücker (≤200 Zeichen, reiner Text) und schreibt nichts in den Chat',async()=>{const n=netz(SPIELE),G={id:-5,type:'supergroup'};try{
  await ruf('/analyse solo',undefined,G);const k=n.tgRufe.filter(r=>r[0]==='sendMessage')[0][1].reply_markup.inline_keyboard.flat();gleich(k.filter(x=>x.callback_data).map(x=>x.callback_data.split(':')[1]),['verlauf','land','kampf','helden','preise'],'Knöpfe in der Gruppe:');wahr(k[k.length-1].url.endsWith('/b/solo/solo1'),'Seite auch in der Gruppe');
  for(const t of ['kampf','verlauf','land','helden','preise']){n.tgRufe.length=0;await knopfRuf('w:'+t+':solo:solo1',G);gleich(n.tgRufe.map(r=>r[0]),['answerCallbackQuery'],t+': nur das Fenster:');
    const a=n.tgRufe[0][1];gleich(a.show_alert,true);wahr(a.text.length>10&&a.text.length<=200,t+': Länge '+a.text.length);wahr(!/[<>]|&lt;|&amp;/.test(a.text.replace(/<b>|<\/b>/g,'§'))||a.text.includes('Heinz <b>vom</b> Stein'),t+': Auszeichnung im Fenster: '+a.text)}
  n.tgRufe.length=0;await knopfRuf('w:kampf:solo:solo1',G);wahr(n.tgRufe[0][1].text.includes('2 gewonnen, 1 verloren'),'Inhalt: '+n.tgRufe[0][1].text);
  n.tgRufe.length=0;await knopfRuf('w:kampf:solo:gibtsnicht',G);gleich(n.tgRufe.map(r=>r[0]),['answerCallbackQuery']);wahr(n.tgRufe[0][1].text.includes('Diese Partie'),'unbekannte Partie im Fenster')}finally{n.ende()}});
await T('Fenster: jede Fassung höchstens 200 Zeichen, auch mit sechs Spielern und langen Namen',()=>{const lang='Der überaus langnamige Erzherzog von und zu Hinterdupfing am Inn';const s=stand();s.players=[0,1,2,3,4,5].map(i=>Object.assign({},s.players[i%2],{name:lang+' '+i}));
  for(const h of s.hist){h.s=[1,2,3,4,5,6].map(x=>x*1000+h.d*100);h.g=[1,2,3,4,5,6]}const b=bericht({meta:meta(),st:s,D,extra:{art:'solo'}});for(const k in b.fenster)wahr(b.fenster[k].length<=200&&b.fenster[k].length>0,k+': '+b.fenster[k].length)});
await T('Worker: Art und Abschnitt wählbar, auch als Befehl in der Gruppe mit Bot-Namen; Einzelspiel nur auf Wunsch',async()=>{const n=netz(SPIELE);try{
  for(const [t,w,zahl] of [['/analyse kampagne','Kampagne „Die Maibäume des Schicksals“, Kapitel 2',1],['/analyse@ChiemgauerBoteBot tutorial','Tutorial',1],['/analyse solo','Einzelspiel',1],['Analysiere das letzte Online-Spiel','Online-Partie',1],['/analyse solo kämpfe','Einzelspiel',2],['/analyse solo alles','Einzelspiel',7]]){n.tgRufe.length=0;await ruf(t,undefined,t.includes('@')?{id:-5,type:'group'}:{id:7,type:'private'});
    const s=n.tgRufe.filter(r=>r[0]==='sendMessage');wahr(s.length&&s[0][1].text.includes('<b>'+w),t+' → '+(s[0]?s[0][1].text.slice(0,90):'nichts'));gleich(s.length,zahl,t+' Nachrichten:')}}finally{n.ende()}});
await T('Worker: Hilfe, unbekannter Text, Gruppe ohne Befehl, kein Treffer, Server weg',async()=>{let n=netz(SPIELE);try{await ruf('/hilfe');wahr(n.tgRufe[0][1].text.includes('/analyse online · kampagne')&&n.tgRufe[0][1].text.includes('Knöpfe'),'Hilfe');n.tgRufe.length=0;
  await ruf('wie wird das Wetter');wahr(n.tgRufe.find(r=>r[0]==='sendMessage')[1].text.includes('nicht verstanden'),'unbekannt');n.tgRufe.length=0;await ruf('analysiere das letzte Spiel',undefined,{id:-5,type:'group'});gleich(n.tgRufe.length,0,'Gruppe ohne Befehl bleibt still:')}finally{n.ende()}
  n=netz({});try{await ruf('/analyse');wahr(n.tgRufe.some(r=>r[0]==='sendMessage'&&r[1].text.includes('keine beendete Partie')),'kein Treffer')}finally{n.ende()}
  n=netz(SPIELE);try{const e=Object.assign({},ENV,{REPORT_KEY:'falsch'});await worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:{'x-telegram-bot-api-secret-token':await hakenGeheimnis(e.TELEGRAM_BOT_TOKEN)},body:JSON.stringify({message:{chat:{id:7,type:'private'},text:'/analyse'}})}),e,null);
    wahr(n.tgRufe.some(r=>r[0]==='sendMessage'&&r[1].text.includes('klemmt')),'Fehlermeldung')}finally{n.ende()}});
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
  try{for(const t of['meine Analyse ist, dass das zu schwer war','Wolpilein, Analyse','die Kämpfe waren hart'])gleich((await ant(t)).length,0,t);
    /* angesprochen ohne Stichwort: kein Bericht, nur ein kurzes „nicht verstanden“ mit Vorschlägen */
    for(const t of['Wolpi ist ein Hase','Wolpi ist alles egal']){const a0=await ant(t);gleich(a0.length,1,t);wahr(a0[0].text.includes('nicht verstanden')&&!a0[0].reply_markup,t+': '+a0[0].text)}
    let a=await ant('Wolpi, Analyse bitte');gleich(a.length,1);wahr(a[0].reply_markup,'Knöpfe');
    a=await ant('wolpi zeig die kämpfe');gleich(a.length,2,'Kurzbericht und Abschnitt');
    a=await ant('Hey Wolpi, Bericht zum Tutorial');gleich(a.length,1);wahr(a[0].reply_markup.inline_keyboard.flat().some(k=>(k.url||'').includes('/b/tutorial/')),'Art Tutorial');
    a=await ant('Wolpi, Hilfe!');gleich(a.length,1);wahr(a[0].text.includes('/analyse'),'Hilfe');
    a=await ant('Analyse',{from:{is_bot:true,username:'ChiemgauerBoteBot'}});gleich(a.length,1,'Antwort auf Wolpi');
    gleich((await ant('Analyse',{from:{is_bot:true,username:'AndererBot'}})).length,0,'Antwort auf fremden Bot');
    gleich((await ant('Analyse',{from:{is_bot:false,username:'jemand'}})).length,0,'Antwort auf Mensch')}finally{n.ende()}});
/* ---- Runde des Boten, /stand, /neues, /zuhause, Testgeräte ---- */
const CL=n=>'<script>const CHANGELOG=['+Array.from({length:n},(_,i)=>JSON.stringify([i+1,i===3?'iPhone: Fehler <b> behoben':'karte Nr. '+(i+1)+' ist neu'])).join(',')+'];/*CHANGELOG-ENDE*/</script>';
/* Netz wie oben, dazu die Spielseite (Changelog mit n Einträgen) und wer in der Gruppe Admin ist */
function netz2(spiele,o){const n=netz(spiele),innen=globalThis.fetch;o=o||{};globalThis.fetch=async(u,q)=>{u=String(u);
    if(u.startsWith('https://seite.test'))return o.cl?new Response(CL(o.cl)):new Response('',{status:500});
    if(u.endsWith('/getStickerSet')){n.tgRufe.push(['getStickerSet',JSON.parse(q.body)]);return o.ohneSet?new Response(JSON.stringify({ok:false})):new Response(JSON.stringify({ok:true,result:{stickers:STICKER.map(x=>({file_id:'id-'+x}))}}))}
    if(u.endsWith('/getChatMember')){const b=JSON.parse(q.body);n.tgRufe.push(['getChatMember',b]);return new Response(JSON.stringify({ok:true,result:{status:b.user_id===1?'administrator':'member'}}))}
    return innen(u,q)};return Object.assign(n,{o})}
const merker=()=>{const m=new Map([['woche',{bis:9e15}]]);/* Wochenbote schweigt, außer der Test löscht „woche“ */return {m,lies:async k=>m.has(k)?m.get(k):null,schreib:async(k,v)=>{m.set(k,v)},vergiss:async k=>{m.delete(k)}}};
const env2=M=>Object.assign({},ENV,{SPIELSEITE:'https://seite.test/',MERK:M||merker()});
const sag=async(e,text,chat={id:7,type:'private'},from,mehr)=>{await worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:{'x-telegram-bot-api-secret-token':await hakenGeheimnis(e.TELEGRAM_BOT_TOKEN)},body:JSON.stringify({message:Object.assign({chat,text,from},mehr||{})})}),e,null)};
const gesendet=n=>n.tgRufe.filter(r=>r[0]==='sendMessage').map(r=>r[1]);
const kleber=n=>n.tgRufe.filter(r=>r[0]==='sendSticker').map(r=>r[1].sticker.replace('id-',''));
const mitListe=async(mehr,f)=>{LISTE.unshift(...mehr);try{return await f()}finally{LISTE.splice(0,mehr.length)}};

await T('Testgeräte: Berichte vom Test-iPhone und aus der Vorschau tauchen nirgends auf (Analyse, Übersicht, Online-Partien nur von Testgeräten)',async()=>{
  wahr(eigen({uid:'265zohaded'})&&eigen({uid:'bhozkk3c9a'})&&eigen({uid:'ecor1besw9'})&&!eigen({uid:'cfkj33y3mf'})&&!eigen({})&&!eigen(null),'eigen');
  wahr(eigenOnline({devs:{0:{uid:'mynppp8udn'},1:{uid:'bhozkk3c9a'}}})&&!eigenOnline({devs:{0:{uid:'mynppp8udn'},1:{uid:'fremd'}}})&&!eigenOnline({devs:{0:{m:'x'}}})&&!eigenOnline({}),'eigenOnline');
  const sp=Object.assign({},SPIELE,{campT:{id:'campT',state:JSON.stringify(stand({camp:{c:'maibaum',m:1,done:[],goal:[]}}))}});
  await mitListe([R('campT',950,{camp:'maibaum:1',uid:'265zohaded'})],async()=>{const n=netz2(sp);try{await sag(env2(),'/analyse kampagne');const g=gesendet(n);gleich(g.length,1);wahr(JSON.stringify(g[0].reply_markup).includes('/b/kampagne/camp1'),'nimmt camp1, nicht das Testgerät');
    const r=await worker.fetch(new Request('https://bot.test/b'),env2(),null),t=await r.text();wahr(!t.includes('campT')&&t.includes('camp1'),'Übersicht');gleich((await worker.fetch(new Request('https://bot.test/b/kampagne/campT'),env2(),null)).status,404)}finally{n.ende()}});
  const n=netz2(Object.assign({},SPIELE,{on1:Object.assign({},SPIELE.on1,{devs:{0:{uid:'bhozkk3c9a'},1:{uid:'265zohaded'}}})}));try{await sag(env2(),'/analyse online');wahr(gesendet(n)[0].text.includes('keine beendete Partie'),'Online nur Testgeräte')}finally{n.ende()}});

await T('Runde: ohne Heimatgruppe nichts; beim ersten Mal nur merken; dann genau die neu beendeten Partien einmal (keine Abbrüche, Einzelspiele, Tutorials, Testgeräte; Kampagne nur ganz geschafft)',async()=>{
  const M=merker(),e=env2(M),n=netz2(Object.assign({},SPIELE,{campN:{id:'campN',state:JSON.stringify(stand({camp:{c:'maibaum',m:4,done:['tatort'],goal:[]}}))},tutN:{id:'tutN',state:JSON.stringify(stand({camp:{c:'tut',m:0,done:[],goal:[]}}))},campK:{id:'campK',state:JSON.stringify(stand({camp:{c:'maibaum',m:1,done:['tatort'],goal:[]}}))},campV:{id:'campV',state:JSON.stringify(stand({camp:{c:'maibaum',m:4,done:[],goal:[]}}))}}),{cl:3});
  try{gleich(await runde(e,840),'keine Gruppe');gleich(n.tgRufe.length,0);M.m.set('gruppe',-5);
    gleich(await runde(e,840),0,'erste Runde');gleich(gesendet(n).length,0);gleich([M.m.get('zeit'),M.m.get('chg')],[840,3]);
    gleich(await runde(e,860),1,'Online-Partie, zu Ende bei 850');let g=gesendet(n);gleich(g.length,1);gleich(g[0].chat_id,-5);wahr(g[0].text.includes('Eilmeldung')&&JSON.stringify(g[0].reply_markup).includes('/b/online/on1'),'on1 gemeldet');wahr(!JSON.stringify(g[0].reply_markup).includes('w:momente'),'Knöpfe wie in der Gruppe');
    gleich(await runde(e,870),0,'nicht doppelt');
    n.tgRufe.length=0;await mitListe([R('soloN',1004,{}),R('tutN',1005,{camp:'tut:0',uid:'u9'}),R('campX',1003,{camp:'maibaum:1',kind:'abort'}),R('campE',1002,{camp:'maibaum:4',uid:'mynppp8udn',pl:[{ai:false}]}),R('campK',1006,{camp:'maibaum:1',uid:'u9',pl:[{ai:false}]}),R('campV',1007,{camp:'maibaum:4',uid:'u9',win:1,pl:[{ai:false},{ai:true}]}),R('campN',1001,{camp:'maibaum:4',uid:'u9',pl:[{ai:false}]})],async()=>{
      gleich(await runde(e,1100),1);g=gesendet(n);gleich(g.length,1);wahr(JSON.stringify(g[0].reply_markup).includes('/b/kampagne/campN'),'nur campN');gleich(await runde(e,1200),0,'nicht doppelt')});
    n.tgRufe.length=0;gleich(await runde(Object.assign({},e,{REPORT_KEY:'falsch'}),1300),0,'Server weg: still')}finally{n.ende()}});

await T('Runde und /neues: neue Changelog-Einträge genau einmal, mit Wolpis Sprüchen, sauberes HTML',async()=>{
  const M=merker(),e=env2(M),n=netz2(SPIELE,{cl:3});M.m.set('gruppe',-5);M.m.set('zeit',99999);
  try{await runde(e,99999);gleich(gesendet(n).length,0,'erstes Mal nur merken');n.o.cl=5;gleich(await runde(e,99999),1);const g=gesendet(n);gleich(g.length,1);const t=g[0].text;
    wahr(t.includes('Karte Nr. 5 ist neu')&&t.includes('iPhone: Fehler &lt;b&gt; behoben')&&!t.includes('Nr. 3 '),t);wahr(!/<(?!\/?[bi]>)/.test(t),'nur <b> und <i>');wahr(t.startsWith('🐰 <b>Neues im Spiel</b>')&&/<i>[^<]+<\/i>$/.test(t),'Anfang und Schluss');
    gleich(await runde(e,99999),0,'nicht doppelt');n.o.cl=0;gleich(await runde(e,99999),0,'Seite weg: still');gleich(M.m.get('chg'),5);
    n.o.cl=5;n.tgRufe.length=0;await sag(e,'/neues');wahr(gesendet(n)[0].text.includes('Zuletzt neu im Spiel')&&gesendet(n)[0].text.includes('Nr. 5'),'/neues');
    n.o.cl=0;n.tgRufe.length=0;await sag(e,'/neues');wahr(gesendet(n)[0].text.includes('Zeitung'),'ohne Seite')}finally{n.ende()}
  const c=Array.from({length:30},(_,i)=>[i+1,'held '+i]);gleich(neuesText(c),neuesText(c));wahr(neuesText(c).includes('… und 18 weitere'),'gekürzt');wahr(neuesText(c.slice(0,29))!==neuesText(c),'andere Sprüche');gleich(neuesText([]),'');
  gleich(changelogAus('kaputt'),[]);gleich(changelogAus(CL(2)).map(x=>x[0]),[1,2])});

await T('/stand: nur wirklich laufende Online-Partien (zuletzt bewegt, alle Plätze besetzt, zwei Menschen im Spiel); wer am Zug ist und seit wann',async()=>{
  const jetzt=Date.now(),P=(...l)=>({players:l.map(x=>typeof x==='string'?{name:x,ai:false,out:false}:x),cur:0,day:4,map:'hh'}),C={name:'Computer (Grün)',ai:true,out:false};
  const S=(id,tage,st,devs)=>({id,over:false,updated:jetzt-tage*864e5,devs:devs||{},state:stand(st)}),
    sp=Object.assign({},SPIELE,{lauf:S('lauf',3,P('Arne','Stefan',C,C)),alt:S('alt',8,P('Uralt','Stefan')),offen:S('offen',1,P('Offen','Rot (wählt noch)',C)),allein:S('allein',1,P('Allein',C,{name:'Raus',ai:false,out:true})),test:S('test',0,P('Test','Stefan'),{0:{uid:'bhozkk3c9a'}}),frisch:S('frisch',0.01,P('Frisch','Heinz <b>'))});
  await mitListe(['lauf','alt','offen','allein','test','frisch'].map((id,i)=>R(id,jetzt-9*864e5-i,{kind:'online',online:id})),async()=>{const n=netz2(sp);try{await sag(env2(),'/stand');let g=gesendet(n);gleich(g.length,1);const t=g[0].text;
      wahr(t.includes('Stand der Dinge')&&(t.match(/🗺️/g)||[]).length===2,t);wahr(t.includes('Arne, Stefan · 2 Computer')&&t.includes('Am Zug: <b>Arne</b>, seit 3 Tagen')&&/seit 3 Tagen\. <i>[^<]+<\/i>/.test(t),t);
      wahr(t.indexOf('Frisch')<t.indexOf('Arne')&&t.includes('Frisch, Heinz &lt;b&gt;')&&t.includes('seit 14 Min.')&&!t.includes('gegen'),'neueste zuerst, maskiert: '+t);for(const x of['Uralt','Offen','Allein','Test'])wahr(!t.includes(x),x+' zählt nicht');
      gleich(kleber(n),[],'langer Stand: kein Sticker');
      n.tgRufe.length=0;await sag(env2(),'Wolpi, wie ist der Stand?',{id:-5,type:'supergroup'});gleich(gesendet(n).length,1);n.tgRufe.length=0;await sag(env2(),'der Stand ist gut',{id:-5,type:'supergroup'});gleich(gesendet(n).length,0)}finally{n.ende()}});
  const n=netz2(SPIELE);try{await sag(env2(),'/stand');wahr(gesendet(n)[0].text.includes('Gerade läuft keine Partie'),'nichts läuft');gleich(kleber(n),['schlafen']);n.tgRufe.length=0;await sag(env2(),'/stand solo');wahr(gesendet(n)[0].text.includes('Gerade läuft kein Einzelspiel'),gesendet(n)[0].text)}finally{n.ende()}});

await T('Tempo: „schnell“ und „lang“ messen sich an den bisherigen Siegen (Fünftel), erst ab fünf Vergleichswerten; Kapitel geht vor Art',()=>{
  const V=[6,9,10,11,11,12,15,16,18,20,21,21,24,31];gleich([5,6,9,10,15,21,24,31,40].map(t=>tempo(t,[],V)),['schnell','schnell','schnell','','','','lang','lang','lang']);
  gleich([tempo(10,[1,2],[]),tempo(10,[20,21,22,23],[20,21,22,23]),tempo(0,V,V),tempo(10,undefined,undefined)],['','','','']);
  gleich(tempo(12,[30,31,32,33,34],[1,2,3,4,5]),'schnell','Kapitel geht vor');gleich(tempo(12,[30,31],[1,2,3,4,5]),'lang','zu wenige im Kapitel: Art');
  const z=zusatz(LISTE,LISTE[1],null);gleich(z.vergleichArt,[5],'andere Siege derselben Art');
  const st=stand({camp:{c:'maibaum',m:1,done:['tatort'],goal:[]}}),B=(day,o)=>bericht({meta:meta(Object.assign({camp:'maibaum:1',day},o)),st,D,extra:{art:'kampagne',versuche:1,vergleich:[],vergleichArt:V}});
  gleich([B(6).tempo,B(15).tempo,B(40).tempo,B(6,{win:1}).tempo],['schnell','','lang',''],'im Bericht; Niederlage ohne')});

await T('Neuigkeiten: Zwischenrufe passen zum Inhalt, nicht nur zum Wort',async()=>{
  for(let n=1;n<40;n++){const r=t=>neuesText([[n,t]]);
    for(const t of ['neu in den Einstellungen: „Verlorene Spiele“ – aus Versehen ersetzte Spiele und Kampagnen zurückholen','Kampagne neu beginnen: Abfrage zeigt deinen Stand, und auf Wunsch startet nur das laufende Kapitel neu','Kampagne: nach einer verlorenen Mission lässt sich ein Stand laden'])wahr(!/Mehr zu lesen|Ende gelesen/.test(r(t)),r(t));
    wahr(!/Schöne Gegend|Abkürzung/.test(r('Karte: Städte ohne Garnison zeigen unten „unbewacht“')),'Karte');wahr(!/Treppen/.test(r('Kampffrage vor einer Stadt mit Held')),'Stadt')}
  const alle=t=>Array.from({length:40},(_,i)=>neuesText([[i+1,t]])).join();wahr(/Mehr zu lesen|Ende gelesen/.test(alle('neue Kampagne „Die Maibäume des Schicksals“')),'neue Kampagne');wahr(/Schöne Gegend|Abkürzung/.test(alle('neue Karte „Hinterm Berg“')),'neue Karte');wahr(/verschollen|Briefe/.test(alle('„Verlorene Spiele“ zurückholen')),'verloren')});
await T('/stand zeigt auch offene Kampagnen-, Tutorial- und Einzelspiele: je Gerät und Art nur die neueste, ohne Ende/Abbruch, zuletzt gespielt; mit Filter und als Frage',async()=>{
  const j=Date.now(),h=3600e3,M=(id,vor,m)=>({id,token:'t',t:j-vor*h,meta:Object.assign({kind:'save',day:4,dev:'ios',scr:'414x896@2',app:true,pl:[{n:'Juli',ai:false},{n:'Heinz <b>',ai:true}]},m)});
  const neu=[M('a1',2,{gid:'ka',camp:'maibaum:1',uid:'u1',day:7}),M('a0',30,{gid:'ka',camp:'maibaum:1',uid:'u1',kind:'start'}),M('b1',50,{gid:'kalt',camp:'maibaum:0',uid:'u1'}),
    M('c1',5,{gid:'kzu',camp:'maibaum:2',uid:'u2'}),M('c2',4,{gid:'kzu',camp:'maibaum:2',uid:'u2',kind:'ende',win:0}),M('d1',100,{gid:'kfern',camp:'maibaum:3',uid:'u3'}),
    M('e1',1,{gid:'tu',camp:'tut:0',uid:'u1',kind:'camp:teil3'}),M('e2',0.5,{gid:'tu',camp:'tut:0',uid:'u1',kind:'camp:holz'}),M('f1',3,{gid:'so',map:'chiemgau',uid:'u4'}),
    M('g1',1,{gid:'eig',camp:'maibaum:1',uid:'265zohaded'}),M('h1',1,{gid:'ab',camp:'maibaum:4',uid:'u5',kind:'abort'}),M('i1',1,{gid:'ohne',camp:'maibaum:4'})];
  gleich(offene(neu.filter(r=>!eigen(r.meta)),['kampagne','tutorial'],j).map(g=>g.letzt.meta.gid),['tu','ka'],'neueste zuerst; alte, beendete, abgebrochene, ferne, ohne Kennung nicht');gleich(offene(neu,['solo'],j).map(g=>g.letzt.meta.gid),['so']);
  await mitListe(neu,async()=>{const n=netz2(SPIELE),e=env2(),G={id:-5,type:'supergroup'},letzte=()=>gesendet(n).pop().text;try{
    await sag(e,'/stand');let t=letzte();wahr(t.includes('🎒 <b>Tutorial</b> · Abschnitt 3 von 6')&&t.includes('📜 <b>Kampagne · Kapitel 2')&&t.includes('· Tag 7')&&t.includes('Zuletzt gespielt vor 2 Std.')&&t.includes('großes iPhone'),t);
    wahr(!t.includes('Einzelspiel')&&!t.includes('Kapitel 1 ')&&!t.includes('Kapitel 3')&&t.includes('Heinz &lt;b&gt;'),'ohne Einzelspiel, maskiert: '+t);gleich(kleber(n).pop(),undefined,'langer Stand: kein Sticker');
    await sag(e,'/stand solo');t=letzte();wahr(t.includes('⚔️ <b>Einzelspiel · ')&&t.includes('Juli · ein Computer')&&!t.includes('Kampagne'),t);
    await sag(e,'/stand tutorial');wahr(letzte().includes('Tutorial')&&!letzte().includes('Kampagne'),'Filter');await sag(e,'/stand online');wahr(letzte().includes('keine Online-Partie'),'Online leer');
    for(const [f,drin,raus] of [['Wolpi, gibt es gerade Solo-Partien?','Einzelspiel','Kampagne'],['Wolpi, spielt gerade jemand?','Tutorial','Einzelspiel'],['Wolpi, läuft gerade eine Kampagne?','Kampagne','Tutorial'],['Wolpi wie ist der Stand im Tutorial','Tutorial','Kampagne']]){
      await sag(e,f,G);t=letzte();wahr(t.includes('Stand der Dinge')&&t.includes(drin)&&!t.includes(raus),f+' → '+t)}
    n.tgRufe.length=0;for(const f of['Wolpi, wie war das letzte Spiel?','Wolpi wie lief die letzte Kampagne','Wolpi, Bericht zum Stand der Kampagne']){await sag(e,f,G);wahr(!letzte().includes('Stand der Dinge')&&gesendet(n).pop().reply_markup,'Bericht: '+f)}
    n.tgRufe.length=0;await sag(e,'gibt es gerade Solo-Partien?',G);await sag(e,'wie war das letzte Spiel?',G);gleich(gesendet(n).length,0,'ohne Namen in der Gruppe still');
    await sag(e,'wie war das letzte Spiel?');wahr(gesendet(n).pop().reply_markup,'Einzelchat ohne Namen');await sag(e,'gibt es gerade Solo-Partien?');wahr(letzte().includes('Einzelspiel'),'Einzelchat Stand')}finally{n.ende()}})});

await T('Chiemgaubote an/aus: nur in Gruppen, nur Admins, als Befehl und als Satz; /start bleibt die Hilfe',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},letzte=()=>gesendet(n).pop().text;
  try{await sag(e,'/chiemgaubote an');wahr(letzte().includes('nur in einer Gruppe'),'privat');await sag(e,'/chiemgaubote an',G,{id:2});wahr(letzte().includes('nur die Admins')&&!M.m.has('gruppe'),'kein Admin');
    await sag(e,'/chiemgaubote',G,{id:1});wahr(letzte().includes('/chiemgaubote aus')&&!M.m.has('gruppe'),'ohne Zusatz nur die Erklärung');
    await sag(e,'/chiemgaubote@ChiemgauerBoteBot an',G,{id:1});gleich(M.m.get('gruppe'),-5);wahr(letzte().includes('Chiemgaubote an.'),'an');
    await sag(e,'/chiemgaubote aus',{id:-9,type:'group'},{id:1});gleich(M.m.get('gruppe'),-5,'andere Gruppe stellt nichts ab');await sag(e,'/chiemgaubote aus',G,{id:2});gleich(M.m.get('gruppe'),-5,'kein Admin');
    await sag(e,'/chiemgaubote aus',G,{id:1});wahr(!M.m.has('gruppe')&&letzte().includes('Chiemgaubote aus.'),'aus');
    await sag(e,'Chiemgaubote an',G,{id:1});gleich(M.m.get('gruppe'),-5,'als Satz');await sag(e,'Wolpi aus!',G,{id:1});wahr(!M.m.has('gruppe'),'Wolpi aus');await sag(e,'Chiemgauer Bote, an',G,{id:1});gleich(M.m.get('gruppe'),-5);M.m.delete('gruppe');
    n.tgRufe.length=0;for(const t of['der Chiemgaubote ist an','Wolpi geht mir an die Nerven','Licht aus'])await sag(e,t,G,{id:1});wahr(gesendet(n).length<=1&&!gesendet(n).some(g=>/Chiemgaubote/.test(g.text)),'andere Sätze schalten nichts');wahr(!M.m.has('gruppe'),'nichts geschaltet');
    await sag(e,'/start',G,{id:1});wahr(letzte().includes('/analyse')&&!M.m.has('gruppe'),'/start in der Gruppe: Hilfe');await sag(e,'/start');wahr(letzte().includes('/chiemgaubote an'),'Hilfe nennt den Befehl')}finally{n.ende()}});

/* ---- Sticker ---- */
await T('Helge gemeint: „Helge? Erkläre diesen Witz“ als Antwort auf Wolpi – Wolpi bleibt still; „Wolpi, erklär den Witz“ – kein neuer Witz',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'};
  try{const W={from:{is_bot:true,username:'ChiemgauerBoteBot'},text:'🐰 Witz'};for(const q of ['Helge? Erkläre diesen Witz','Helge! Erkläre diesen Witz!']){n.tgRufe.length=0;await sag(e,q,G,undefined,{reply_to_message:W});gleich(n.tgRufe.filter(r=>/^send/.test(r[0])).length,0,q)}
    n.tgRufe.length=0;await sag(e,'Wolpi erkläre diesen Witz',G);gleich(M.m.get('log').slice(-1)[0].a,'witzErklaeren');wahr(/Helge/.test(gesendet(n)[0].text),gesendet(n)[0].text)}finally{n.ende()}});
await T('Sticker nur mit kurzem Satz oder allein: zu langen Antworten (Bericht, Liste, mehr als zwei Zeilen) keiner',async()=>{const {zuLang,klebe}=await import('./worker.mjs');
  wahr(!zuLang('🐰 Danke, gern geschehen!')&&!zuLang('🐰 Servus!\nWas ich kann: /hilfe')&&zuLang('a\nb\nc')&&zuLang('x'.repeat(161))&&!zuLang('<b>'+'x'.repeat(150)+'</b>'),'Grenze');
  const n=netz2(SPIELE);try{const e=Object.assign(env2(merker()),{STICKER_IMMER:1});wahr(!(await klebe(e,7,'servus',true,'🐰 Bericht\n\nZeile\nZeile')),'langer Text');gleich(kleber(n).length,0);
    wahr(await klebe(e,7,'servus',true,'🐰 Servus!'),'kurzer Satz');gleich(kleber(n),['servus'])}finally{n.ende()}});
await T('Sticker: welches Wort welchen Sticker bringt; ohne Ansprache nur feste Wörter, angesprochen notfalls Schulterzucken',()=>{
  const F=(t,g)=>stickerZu(t,g);gleich([F('Guten Morgen zusammen'),F('so, gute Nacht'),F('Pfiat di!'),F('Servus'),F('Zefix, schon wieder verloren'),F('da ist ein Bug'),F('das geht nicht'),F('Mahlzeit!'),F('ich hab Hunger')],
    ['guten-morgen','guad-nacht','pfiat-di','servus','zefix','ich-wars-nicht','ich-wars-nicht','brotzeit','brotzeit']);
  gleich([F('Prost!'),F('wer spielt mit?'),F('Auf geht’s'),F('Hallo zusammen'),F('Hallo Wolpi',1),F('Wolpi, Feierabend!',1)],['prost','auf-gehts','auf-gehts','servus','servus','prost']);
  gleich([F('morgens ist es kalt'),F('Mistgabel'),F('der Debugger'),F('ich spiele gleich'),F('danke dir'),F('wie geht es euch'),F('')],['','','','','','',''],'ohne Ansprache still');
  gleich([F('danke Wolpi',1),F('Wolpi, bist du da?',1),F('guter Wolpi',1),F('blöder Wolpi',1),F('Wolpi, guten Morgen',1)].map((x,i)=>[['bussi','gern-gschehn'],['bin-unterwegs','sauber'],['verliebt','sauber'],['weinen','verstecken'],['guten-morgen']][i].includes(x)),[true,true,true,true,true]);
  wahr(['hae','ja-mei','denken'].includes(F('Wolpi ist ein Hase',1)),'Rest');gleich(stickerZu('Wolpi ist ein Hase',true,true),'','Einzelchat ohne Rest');
  const T7=n=>({tage:Array(n).fill(1)});gleich([stickerEnde({laune:'niederlage',art:'online'}),stickerEnde({laune:'sieg',art:'online'}),stickerEnde({laune:'endlich',art:'kampagne',daten:T7(5)}),stickerEnde({laune:'sieg',tempo:'schnell'}),stickerEnde({laune:'sieg',tempo:'lang'})],['oh-mei','gut-gespielt','na-endlich','des-ging-schnell','ausdauer']);
  wahr(['glueckwunsch','eilmeldung'].includes(stickerEnde({laune:'sieg',daten:T7(20),id:'x'}))&&['glueckwunsch','eilmeldung'].includes(stickerEnde()),'sonst');
  for(const [,n] of [['',F('Servus')],['',F('x',1)],['',stickerEnde({laune:'endlich'})]])wahr(STICKER.includes(n),'im Set: '+n);gleich(STICKER.length,36);gleich(new Set(STICKER).size,36);gleich([STICKER[0],STICKER[21],STICKER[22],STICKER[35]],['extrablatt','aufgeben','oh-mei','prost'],'Reihenfolge wie im Set')});

await T('Sticker im Chat: von sich aus höchstens einer je Viertelstunde und Gruppe, angesprochen auch öfter; ohne Set bleibt er weg',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},H={id:-6,type:'group'};
  try{await sag(e,'Guten Morgen!',G);gleich(kleber(n),['guten-morgen']);wahr(n.tgRufe.find(r=>r[0]==='sendSticker')[1].disable_notification===true,'leise');
    await sag(e,'Zefix!',G);await sag(e,'Mahlzeit',G);gleich(kleber(n),['guten-morgen'],'Bremse');
    await sag(e,'Zefix!',H);gleich(kleber(n),['guten-morgen','zefix'],'andere Gruppe hat ihre eigene Bremse');
    await sag(e,'Wolpi, danke!',G);await sag(e,'Wolpi?',G);gleich(kleber(n).length,4,'angesprochen trotz Bremse');wahr(['bussi','gern-gschehn'].includes(kleber(n)[2]),'Danke');
    await sag(e,'Antwort',G,undefined);gleich(kleber(n).length,4);
    M.m.set('kleb:-5',Date.now()-16*60000);await sag(e,'Brotzeit!',G);gleich(kleber(n).pop(),'brotzeit','nach einer Viertelstunde wieder');
    gleich(gesendet(n).length,2,'Text nur zu den beiden Sätzen, die an ihn gingen (Danke, „Wolpi?“)');gleich(n.tgRufe.filter(r=>r[0]==='getStickerSet').length,1,'Kennungen gemerkt');
    n.tgRufe.length=0;await sag(e,'servus');gleich(kleber(n),['servus'],'Einzelchat');await sag(e,'wie wird das Wetter');wahr(gesendet(n).pop().text.includes('nicht verstanden'),'Einzelchat ohne Treffer: Hilfe');wahr(kleber(n).pop()!=='hae','Hilfe ist lang: kein Hä-Sticker');
    n.tgRufe.length=0;await sag(e,'Wolpi, Analyse',G);gleich(kleber(n).length,0,'Stichwort geht vor');gleich(gesendet(n).length,1)}finally{n.ende()}
  const n2=netz2(SPIELE,{ohneSet:1});try{await sag(env2(),'Guten Morgen!',G);gleich(kleber(n2).length,0);gleich(gesendet(n2).length,0)}finally{n2.ende()}
  const n3=netz2(SPIELE);try{await sag(Object.assign({},ENV),'Guten Morgen!',G);gleich(kleber(n3).length,0,'ohne Gedächtnis von sich aus nichts')}finally{n3.ende()}});

await T('Sticker nur zu kurzen Sätzen: Eilmeldung und Extrablatt (lang) ohne Sticker, /stand ohne laufende Partie (kurz) mit Sticker zuerst',async()=>{
  const K=()=>({state:JSON.stringify(stand({camp:{c:'maibaum',m:4,done:['tatort'],goal:[]}}))}),M=merker(),e=env2(M),n=netz2(Object.assign({},SPIELE,{campN:Object.assign({id:'campN'},K()),campM:Object.assign({id:'campM'},K())}),{cl:3});M.m.set('gruppe',-5);
  const folge=()=>n.tgRufe.filter(r=>/^send/.test(r[0])).map(r=>r[0]==='sendSticker'?r[1].sticker.replace('id-',''):'T');
  try{await runde(e,900);gleich(folge(),[]);n.o.cl=4;gleich(await runde(e,910),1);gleich(folge(),['T'],'Extrablatt ist lang');
    n.tgRufe.length=0;await mitListe([R('campN',1001,{camp:'maibaum:4',uid:'u9',pl:[{ai:false}]})],async()=>{gleich(await runde(e,1100),1)});gleich(folge(),['T'],'Eilmeldung ist lang');
    M.m.delete('kleb:-5');n.tgRufe.length=0;await mitListe([R('campM',1201,{camp:'maibaum:4',uid:'u8',pl:[{ai:false}]})],async()=>{await runde(e,1300)});gleich(folge(),['T'],'auch ohne Bremse kein Sticker');
    n.tgRufe.length=0;await sag(e,'/stand',{id:-5,type:'supergroup'});gleich(folge(),['schlafen','T'],'/stand ist direkt: trotz Bremse (nichts läuft: Wolpi schläft)')}finally{n.ende()}
  gleich(bericht({meta:meta({win:1}),st:stand(),D,extra:{art:'solo'}}).laune,'niederlage');gleich(bericht({meta:meta({camp:'maibaum:1'}),st:stand({camp:{c:'maibaum',m:1,done:['tatort'],goal:[]}}),D,extra:{art:'kampagne',versuche:3}}).laune,'endlich');gleich(bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}}).laune,'sieg')});

await T('Sticker zu Chiemgaubote an/aus und wenn das Archiv klemmt',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'};
  try{await sag(e,'/chiemgaubote an',G,{id:1});await sag(e,'/chiemgaubote aus',G,{id:1});gleich(kleber(n),['zu-diensten','bin-still']);await sag(e,'/chiemgaubote an',G,{id:2});gleich(kleber(n).length,2,'kein Admin: kein Sticker');
    n.tgRufe.length=0;const k=Object.assign({},e,{REPORT_KEY:'falsch'});await sag(k,'/analyse');await sag(k,'/stand');gleich(kleber(n),['schublade-klemmt','schublade-klemmt']);gleich(gesendet(n).length,2)}finally{n.ende()}});

await T('Worker: mit der direkten Verbindung SPIEL geht nichts mehr über die öffentliche Adresse des Online-Servers',async()=>{const n=netz(SPIELE),alt=globalThis.fetch,rufe=[];globalThis.fetch=async(u,o)=>{if(!String(u).includes('api.telegram.org'))throw new Error('öffentlicher Aufruf: '+u);return alt(u,o)};
  try{const e=Object.assign({},ENV,{SPIEL:{fetch:async u=>{rufe.push(String(u));return alt(u)}}});const r=await worker.fetch(new Request('https://bot.test/b/solo/solo1'),e,null);gleich(r.status,200);wahr((await r.text()).includes('<svg'),'Bericht über SPIEL');wahr(rufe.length>=2&&rufe.every(u=>u.startsWith('https://server.test/')),'Aufrufe: '+rufe)}finally{globalThis.fetch=alt;n.ende()}});
await T('Merkzettel: nur an Wolpi Gerichtetes, ohne Absender; Unverstandenes eigens; in der Gruppe sonst nichts; lesbar nur mit Schlüssel',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},wer={id:4711,username:'geheimer_name',first_name:'Vorname'};
  try{await sag(e,'/stand',G,wer);await sag(e,'Wolpi, wie war das letzte Spiel?',G,wer);await sag(e,'Wolpi, quak bims wurz',G,wer);await sag(e,'servus beinand, ich bin der Vorname',G,wer);await sag(e,'heute Abend Analyse der Lage?',G,wer);
    await sag(e,'/wetter',G,wer);await sag(e,'/wetter@ChiemgauerBoteBot',G,wer);await sag(e,'Quak bims wurz',undefined,wer);await sag(e,'servus',undefined,wer);await sag(e,'x'.repeat(900),undefined,wer);
    const L=M.m.get('log'),U=M.m.get('unklar');gleich(L.map(x=>x.c+':'+x.a.split(':')[0]).join(' '),'g:stand g:analyse g:unklar g:unklar p:unklar p:plauder p:unklar');
    gleich(U.map(x=>x.q.slice(0,24)).join('|'),'Wolpi, quak bims wurz|/wetter@ChiemgauerBoteBo|Quak bims wurz|xxxxxxxxxxxxxxxxxxxxxxxx');wahr(U[3].q.length===300,'gekürzt');
    const alles=JSON.stringify([L,U]);wahr(!/4711|geheimer_name|Vorname|beinand|heute Abend|-5/.test(alles)/* „heute Abend“ statt „Abend“: abends heißt die Antwort auf „servus“ plauder:grussAbend – der Test war sonst jeden Abend rot */,'kein Absender, kein Chat, nichts Ungerichtetes: '+alles);wahr(L.every(x=>Object.keys(x).join()==='t,c,q,a'),'nur vier Felder');
    const hol2=async q=>worker.fetch(new Request('https://bot.test/log'+q),e,null);gleich((await hol2('')).status,403);gleich((await hol2('?k=falsch')).status,403);
    gleich((await worker.fetch(new Request('https://bot.test/log?k='),Object.assign({},e,{REPORT_KEY:''}),null)).status,403);
    const r=await hol2('?k='+e.REPORT_KEY),j=await r.json();gleich(r.status,200);gleich(j.log.length,7);gleich(j.unklar.length,4);gleich((await (await hol2('?nur=unklar&k='+e.REPORT_KEY)).json()).log.length,0);
    /* nur die letzten 300 bzw. 200 */
    for(let i=0;i<305;i++)await sag(e,'/wetter');gleich(M.m.get('log').length,300);gleich(M.m.get('unklar').length,200);
  }finally{n.ende()}});
await T('Neue Sätze: Sieger, Neues, Hilfe, wer bist du, Sticker, Archiv, Spiel-Link, Tipp, Statistik – im Einzelchat und angesprochen in der Gruppe; alte Wege bleiben',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE,{cl:12}),G={id:-5,type:'supergroup'};
  const frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:(M.m.get('log')||[]).slice(-1)[0].a}};
  try{for(const ch of [undefined,G]){const W=ch?'Wolpi, ':'';
      for(const [t,a,inhalt] of [['wer hat gewonnen?','analyse',''],['wie ist es ausgegangen?','analyse',''],['Wann war das letzte?','analyse',''],['und die letzte Kampagne?','analyse:kampagne',''],['was gibt es Neues?','neues','neu im Spiel'],['was hat sich geändert?','neues',''],['welche Befehle kennst du?','hilfe','/analyse'],
        ['wer bist du?','wer','Wolpertinger'],['wo gibt es deine Sticker?','sticker-sets','t.me/addstickers/wolpi_by_ChiemgauerBoteBot'],['wo finde ich alle Berichte?','archiv','/b'],['zeig mir das Archiv','archiv','/b'],
        ['wo kann ich spielen?','spiel','https://seite.test/'],['schick mal den Link zum Spiel','spiel','https://seite.test/'],['hast du einen Tipp?','tipp','🤪'],['erzähl einen Witz','witz',''],['Statistik bitte','statistik','beendete Partien'],['wie viele Partien gab es schon?','statistik','Online:'],
        ['wie viele Partien laufen gerade?','stand',''],['Stand','stand',''],['Analyse','analyse',''],['Kämpfe der Kampagne','analyse:kampagne:kampf','']]){
        const r=await frag(W+t,ch);wahr(r.a===a||(!a.includes(':')&&r.a.split(':')[0]===a),(ch?'Gruppe':'Einzel')+' „'+t+'“ → '+r.a+' statt '+a);wahr(r.text.includes(inhalt),'„'+t+'“: '+r.text.slice(0,120))}}
    /* ohne Ansprache löst in der Gruppe keiner der neuen Sätze etwas aus */
    const vor=M.m.get('log').length;n.tgRufe.length=0;for(const t of ['wer bist du?','hast du einen Tipp?','wo kann ich spielen?','Statistik bitte','zeig mir das Archiv'])await sag(e,t,G);gleich(gesendet(n).length,0);gleich(M.m.get('log').length,vor);
  }finally{n.ende()}});
await T('Faden: Nachfrage ohne Art meint die Art von eben (zehn Minuten, je Chat); nur eine Art nach einem Stand meint wieder den Stand; Befehle bleiben unberührt',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'};
  const frag=async(t,ch)=>{await sag(e,t,ch);return M.m.get('log').slice(-1)[0].a};
  try{gleich(await frag('Gibt es gerade Solo Partien?'),'stand:solo');gleich(await frag('Wann war das letzte?'),'analyse:solo');gleich(await frag('und wer hat gewonnen?'),'analyse:solo');
    gleich(await frag('/analyse'),'analyse');gleich(await frag('was läuft gerade?'),'stand');gleich(await frag('und Kampagne?'),'stand:kampagne');n.tgRufe.length=0;await sag(e,'wer spielt gerade?');gleich(M.m.get('log').slice(-1)[0].a,'stand');wahr(!gesendet(n)[0].text.includes('keine Kampagne'),'der Stand erbt keine Art: '+gesendet(n)[0].text);await sag(e,'und Kampagne?');gleich(await frag('wie war die letzte?'),'analyse:kampagne');gleich(await frag('und online?'),'analyse:online');
    /* anderer Chat: eigener Faden */
    gleich(await frag('Wolpi, wie war das letzte?',G),'analyse');gleich(await frag('Wolpi, läuft gerade was im Tutorial?',G),'stand:tutorial');gleich(await frag('Wolpi, und online?',G),'stand:online');
    /* nach zehn Minuten ist der Faden gerissen */
    const f=M.m.get('faden:7');gleich(f.art,'online');M.m.set('faden:7',Object.assign({},f,{t:Date.now()-11*60000}));gleich(await frag('Wann war das letzte?'),'analyse');
  }finally{n.ende()}});
await T('Analyse nach Gerät: „letztes Spiel auf dem Pixel 8“, „iPhone mini“ – nur Berichte von dort (ohne Art auch Einzelspiele), sonst klare Absage',async()=>{
  const M=merker(),e=env2(M),S=Object.assign({},SPIELE,{px:SPIELE.solo1,mini:SPIELE.camp1,gross:SPIELE.camp1}),n=netz2(S),G={id:-5,type:'supergroup'};
  const frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a,k:g.length&&g[0].reply_markup?JSON.stringify(g[0].reply_markup):''}};
  try{await mitListe([R('px',2000,{dev:'android',m:'Pixel 8',os:'Android 10',scr:'412x915'}),R('mini',1900,{camp:'maibaum:1',dev:'ios',os:'iOS 18.7',scr:'375x812'}),R('gross',1800,{camp:'maibaum:1',dev:'ios',os:'iOS 18.4',scr:'430x932'})],async()=>{
      let r=await frag('letztes Spiel auf dem Pixel 8');gleich(r.a,'analyse:@Pixel 8');wahr(r.k.includes('px'),r.k);
      r=await frag('Wolpi, wie war das letzte auf dem iPhone mini?',G);gleich(r.a,'analyse:@kleines iPhone');wahr(r.k.includes('mini')&&!r.k.includes('gross'),r.k);
      r=await frag('Analyse großes iPhone');gleich(r.a,'analyse:@großes iPhone');wahr(r.k.includes('gross'),r.k);
      r=await frag('/analyse kampagne iphone');gleich(r.a,'analyse:kampagne:@iPhone');wahr(r.k.includes('mini'),r.k);
      r=await frag('Wolpi, pixel8?',G);gleich(r.a,'analyse:@Pixel 8');
      r=await frag('letzte Kampagne auf dem Pixel 8');wahr(r.text.includes('von diesem Gerät (Pixel 8)'),r.text);
      r=await frag('letztes Spiel auf dem Samsung');wahr(r.text.includes('von diesem Gerät (Samsung)'),r.text);
      r=await frag('/analyse online pixel');wahr(r.text.includes('nicht nach Gerät'),r.text);
      /* Faden: das Gerät gilt für die Nachfrage weiter (auch vertippt: „Kampanien“); ein neu genanntes Gerät erbt die Art nicht; ein Befehl erbt nichts */
      r=await frag('Gibt es gerade Solo Partien?');r=await frag('Zeig was zuletzt auf einem iPhone gespielt wurde');gleich(r.a,'analyse:@iPhone');wahr(r.k.includes('mini'),r.k);
      r=await frag('Und Kampanien?');gleich(r.a,'analyse:kampagne:@iPhone');wahr(r.k.includes('mini'),r.k);r=await frag('und auf dem großen iPhone?');gleich(r.a,'analyse:@großes iPhone');
      r=await frag('und auf dem Pixel 8?');gleich(r.a,'analyse:@Pixel 8');r=await frag('/analyse');gleich(r.a,'analyse');
      /* ohne Ansprache löst ein Gerätename in der Gruppe nichts aus */
      n.tgRufe.length=0;await sag(e,'mein Pixel 8 ist schon wieder leer',G);gleich(gesendet(n).length,0)})}finally{n.ende()}});
await T('Tipps rotieren: je Chat kommt jeder Spruch einmal, bevor sich einer wiederholt; mindestens 50 verschiedene, keiner doppelt',async()=>{const {DOOF}=await import('./analyse.mjs');
  wahr(DOOF.length>=50&&new Set(DOOF).size===DOOF.length,'Anzahl '+DOOF.length);const M=merker(),e=env2(M),n=netz2(SPIELE);
  try{const alle=[];for(let i=0;i<DOOF.length*2;i++){n.tgRufe.length=0;await sag(e,'hast du einen Tipp?');alle.push(gesendet(n)[0].text)}
    gleich(new Set(alle.slice(0,DOOF.length)).size,DOOF.length);gleich(new Set(alle.slice(DOOF.length)).size,DOOF.length);wahr(alle[DOOF.length-1]!==alle[DOOF.length],'kein Spruch zweimal hintereinander');
    wahr(alle.every(t=>DOOF.includes(t.replace('🤪 ',''))),'nur bekannte Sprüche')}finally{n.ende()}});
await T('Sprüche: jeder feste Satz hat mindestens drei Fassungen, keine doppelt, sauberes HTML, die Auswahl wechselt',async()=>{const {SPRUCH,spruch}=await import('./sprueche.mjs');
  for(const [k,l] of Object.entries(SPRUCH)){wahr(l.length>=3&&new Set(l).size===l.length,k+': '+l.length);for(const t of l){wahr(t.replace(/<\/?b>/g,'').indexOf('<')<0&&t.length<400,k+': '+t);gleich((t.match(/<b>/g)||[]).length,(t.match(/<\/b>/g)||[]).length)}
    const gesehen=new Set();for(let i=0;i<200;i++)gesehen.add(spruch(k));gleich(gesehen.size,l.length)}
  for(const t of SPRUCH.klemmt)wahr(t.includes('klemmt')&&t.includes('noch einmal'),t);for(const t of SPRUCH.unklar)wahr(t.includes('nicht verstanden'),t);for(const t of SPRUCH.besterNach.concat(SPRUCH.besterVor))wahr(!/frag (?:noch|mich|ruhig|einfach)|nochmal|noch einmal/i.test(t),'lädt nicht zum Nachfragen ein: '+t);for(const t of SPRUCH.ki.concat(SPRUCH.zuSchwer))wahr(/keine KI/i.test(t)&&t.includes('nur ein Bot'),t);for(const t of SPRUCH.nurAdmins)wahr(t.includes('nur die Admins'),t);for(const t of SPRUCH.nurGruppe)wahr(t.includes('nur in einer Gruppe'),t);for(const t of SPRUCH.wer)wahr(t.includes('Wolpertinger'),t)});
await T('Kapitel und „die davor“: gezielt ein Kapitel (Zahl, römisch, Wort, Name); im Faden eine Partie zurück bis zum Boden; Nachfragen bleiben bei der gezeigten Partie',async()=>{
  const {kapAus}=await import('./worker.mjs');gleich(['Kapitel 4','wie lief kapitel IV?','das vierte Kapitel','Des Abtes Segen','Kapitel 1','Kapitel 9','Kampagne','Kapitel'].map(kapAus),[3,3,3,3,0,99,-1,-1]);
  const M=merker(),e=env2(M),S=Object.assign({},SPIELE,{k4a:SPIELE.camp1,k4b:SPIELE.camp1}),n=netz2(S),G={id:-5,type:'supergroup'};
  const frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a,k:g.length&&g[0].reply_markup?JSON.stringify(g[0].reply_markup):''}};
  try{await mitListe([R('k4a',3000,{camp:'maibaum:3'}),R('k4b',2500,{camp:'maibaum:3'})],async()=>{
      let r=await frag('Wie lief Kapitel 4?');gleich(r.a,'analyse:kampagne:k4');wahr(r.k.includes('k4a'),r.k);
      r=await frag('und die davor?');gleich(r.a,'analyse:kampagne:k4:-1');wahr(r.k.includes('k4b'),r.k);
      r=await frag('und die Kämpfe?');gleich(r.a,'analyse:kampagne:k4:-1:kampf');wahr(r.k.includes('k4b'),r.k);
      r=await frag('noch eine zurück');gleich(r.a,'analyse:kampagne:k4:-2');wahr(!r.k&&/reicht mein Archiv nicht|Davor war nichts|Boden der Schublade|Rauchzeichen/.test(r.text),r.text);
      r=await frag('und die davor?');gleich(r.a,'analyse:kampagne:k4:-2');   /* am Boden bleibt er stehen */
      r=await frag('wie war die letzte Kampagne?');gleich(r.a,'analyse:kampagne');wahr(r.k.includes('k4a'),r.k);
      r=await frag('und die davor?');gleich(r.a,'analyse:kampagne:-1');wahr(r.k.includes('k4b'),r.k);r=await frag('davor?');wahr(r.k.includes('camp1'),r.k);
      r=await frag('Kapitel 2');gleich(r.a,'analyse:kampagne:k2');wahr(r.k.includes('camp1'),r.k);r=await frag('Kapitel 5');wahr(r.text.includes('in Kapitel 5'),r.text);r=await frag('Kapitel 12');wahr(r.text.includes('So viele Kapitel'),r.text);
      /* Gruppe: eigener Faden, „vorletzte“ geht auch ohne Vorfrage; „ich bin zurück“ ist keine Analyse */
      r=await frag('Wolpi, zeig die vorletzte Partie',G);gleich(r.a,'analyse:-1');wahr(r.k.includes('k4b'),r.k);r=await frag('Wolpi, Des Abtes Segen?',G);gleich(r.a,'analyse:kampagne:k4');
      r=await frag('Wolpi, ich bin zurück',G);wahr(!r.a.startsWith('analyse'),r.a)})}finally{n.ende()}});
await T('Keine KI: auf die Frage danach und bei zu komplizierten Fragen sagt Wolpi ehrlich, dass er nur ein einfaches Programm mit Stichwörtern ist',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'};
  const frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a}};
  try{for(const t of ['Bist du eine KI?','bist du ein Bot?','Bist du ChatGPT?','bist du ein echter Mensch?','Steckt da künstliche Intelligenz dahinter?','Wolpi bist du ne AI']){const r=await frag(t);gleich(r.a,'ki');wahr(/keine KI/i.test(r.text),t+': '+r.text)}
    let r=await frag('Wolpi, bist du eine KI?',G);gleich(r.a,'ki');
    const lang='Kannst du mir bitte erklären, warum der Grabesbund auf der großen Karte im Süden so viel schwächer startet als das Königreich im Norden?';
    r=await frag(lang);gleich(r.a,'unklar');wahr(/keine KI/i.test(r.text)&&r.text.includes('/hilfe')&&r.text.includes('„'),r.text);r=await frag('Wolpi, '+lang.replace('Kannst du','kannst du'),G);gleich(r.a,'unklar');wahr(/keine KI/i.test(r.text),r.text);
    r=await frag('Quak bims wurz');gleich(r.a,'unklar');wahr(r.text.includes('nicht verstanden'),r.text);r=await frag('Wolpi, quak bims wurz',G);wahr(r.text.includes('nicht verstanden')&&r.text.includes('„Wolpi, ')&&!r.text.includes('/analyse'),'in der Gruppe kurz mit Vorschlägen: '+r.text);
    /* Wörter mit „ki“ darin sind keine Frage nach der KI; ohne Ansprache in der Gruppe nichts */
    r=await frag('Kino heute?');wahr(r.a!=='ki',r.a);const vor=M.m.get('log').length;n.tgRufe.length=0;await sag(e,'ist das eine KI?',G);gleich(gesendet(n).length,0);gleich(M.m.get('log').length,vor)}finally{n.ende()}});
await T('Zeitangaben: deutsche Zeit mit Sommerzeit, Tageszeiten, Uhrzeiten, Wochen; nichts in der Zukunft; Grüße sind keine Zeitangabe',async()=>{const {zeitAus,ausBerlin,berlin,uhr}=await import('./zeitraum.mjs');
  const J=Date.UTC(2026,11,11,16,50),f=t=>new Date(t).toISOString().slice(5,16),z=q=>{const r=zeitAus(q,J);return r?f(r.von)+'/'+f(r.bis)+'/'+r.n:null};   /* Freitag, 17:50 in Deutschland */
  gleich(z('Hat gestern nach 20 Uhr jemand gespielt?'),'12-10T19:00/12-11T02:00/gestern nach 20 Uhr');gleich(z('hat heute jemand gespielt'),'12-10T23:00/12-11T16:50/heute');gleich(z('gestern Abend'),'12-10T17:00/12-11T02:00/gestern Abend');
  gleich(z('heute Abend'),null);gleich(z('diese Woche'),'12-06T23:00/12-11T16:50/diese Woche');gleich(z('letzte Woche'),'11-29T23:00/12-06T23:00/letzte Woche');gleich(z('am Wochenende'),'12-04T23:00/12-06T23:00/am Wochenende');
  gleich(z('in den letzten 3 Tagen'),'12-08T16:50/12-11T16:50/in den letzten 3 Tagen');gleich(z('am Mittwoch'),'12-08T23:00/12-09T23:00/am Mittwoch');gleich(z('zwischen 18 und 22 Uhr'),'12-10T17:00/12-10T21:00/gestern zwischen 18 und 22 Uhr');
  gleich(z('letzte Nacht'),'12-10T21:00/12-11T05:00/letzte Nacht');gleich(z('gestern vor 12 Uhr'),'12-09T23:00/12-10T11:00/gestern vor 12 Uhr');
  gleich(['wer spielt gerade','guten morgen','bis morgen','gute nacht','Stand','um 99 Uhr'].map(z),[null,null,null,null,null,null]);
  /* Sommerzeit, Umstellung, Jahreswechsel */
  gleich([ausBerlin(2026,7,1,0),ausBerlin(2026,1,1,0),ausBerlin(2026,3,29,3),ausBerlin(2026,10,25,3),ausBerlin(2026,12,31,27)].map(t=>new Date(t).toISOString().slice(0,16)),['2026-06-30T22:00','2025-12-31T23:00','2026-03-29T01:00','2026-10-25T02:00','2027-01-01T02:00']);
  gleich(berlin(Date.UTC(2026,6,1,22,30)).h,0);gleich(uhr(J),'17:50');gleich(uhr(J,true),'Fr 17:50')});
await T('„Wer hat gespielt?“: Partien im Zeitraum je Gerät ohne Namen, mit Ausgang und Anlauf; Abbrüche und Testgeräte bleiben draußen; Befehl, Frage, Filter',async()=>{
  const {gespieltText}=await import('./worker.mjs'),J=Date.UTC(2026,11,11,16,50),h=(tag,std,min=0)=>Date.UTC(2026,11,tag,std-1,min);   /* h(10,21) = 10.12., 21:00 deutscher Zeit */
  const PX={dev:'android',m:'Pixel 8',os:'Android 10',app:true,uid:'px',pl:[{n:'Juli',ai:false},{n:'Heinz',ai:true}]},IP={dev:'ios',os:'iOS 18.4',scr:'430x932',app:true,uid:'ip',pl:[{n:'Juli',ai:false},{n:'Heinz',ai:true}]};
  const mehr=[R('a1',h(9,19),{...PX,kind:'start',gid:'A',camp:'maibaum:3',day:1}),R('a2',h(9,19,30),{...PX,kind:'abort',gid:'A',camp:'maibaum:3',day:4}),
    R('b1',h(10,20,10),{...PX,kind:'start',gid:'B',camp:'maibaum:3',day:1}),R('b2',h(10,20,53),{...PX,kind:'ende',gid:'B',camp:'maibaum:3',day:10,win:0}),
    R('c1',h(10,21,42),{...IP,kind:'start',gid:'C',camp:'maibaum:0',day:1}),R('c2',h(10,21,48),{...IP,kind:'ende',gid:'C',camp:'maibaum:0',day:6,win:1}),
    R('d1',h(10,22),{...IP,kind:'start',gid:'D',day:1,map:'chiemgau'}),R('d2',h(11,9),{...IP,kind:'abort',gid:'D',day:1,map:'chiemgau'}),
    R('e1',h(10,23),{...PX,uid:'mynppp8udn',kind:'start',gid:'E',camp:'maibaum:1',day:1}),R('f1',h(11,8,34),{...IP,kind:'camp:teil3',gid:'F',camp:'tut:0',day:2})];
  const n=netz2(SPIELE),e=env2(),zr=(von,bis,nn)=>({von,bis,n:nn});
  try{await mitListe(mehr,async()=>{let s=await gespieltText(e,zr(h(10,20),h(11,3),'gestern nach 20 Uhr'),'',null,J),t=s.text.replace(/<[^>]+>/g,'');
      wahr(t.includes('Gespielt gestern nach 20 Uhr')&&t.includes('📱 Pixel 8, als App\n20:10–20:53 · 📜 Kapitel 4 „Des Abtes Segen“ · Tag 10 · gewonnen · 2. Anlauf'),t);
      wahr(t.includes('📱 großes iPhone, als App\n21:42–21:48 · 📜 Kapitel 1 „Holz vor der Hüttn“ · Tag 6 · verloren\n22:00 · ⚔️ Einzelspiel · Chiemgau · Tag 1'),t);
      wahr(!/abgebrochen|Abbruch|19:00|Juli|Heinz|Kapitel 2|Tutorial/.test(t),'keine Abbrüche, kein Testgerät, nichts außerhalb, keine Namen: '+t);wahr(t.indexOf('großes iPhone')<t.indexOf('Pixel 8'),'zuletzt Aktive zuerst');
      s=await gespieltText(e,zr(h(10,20),h(11,3),'x'),'kampagne',null,J);wahr(!s.text.includes('Einzelspiel')&&s.text.includes('(Kampagne)'),s.text);
      s=await gespieltText(e,zr(h(9,0),h(11,17),'diese Woche'),'',null,J);wahr(/Mi 19:00 · 📜 Kapitel 4/.test(s.text)&&/Fr 08:34 · 🎒 Tutorial · Abschnitt 3/.test(s.text)&&!/09:00/.test(s.text),'Wochentag davor, der Abbruch-Bericht zählt nicht als Spielzeit: '+s.text);
      s=await gespieltText(e,zr(h(8,0),h(8,5),'vorgestern'),'',null,J);wahr(s.text.includes('Niemand.')&&s.sticker==='schlafen',s.text);
      /* im Chat: Frage, Befehl, Gruppe nur mit Ansprache; „wie war das Spiel gestern“ bleibt die Analyse; „spielt gerade jemand“ bleibt der Stand */
      const M=merker(),e2=env2(M),G={id:-5,type:'supergroup'},frag=async(q,ch)=>{n.tgRufe.length=0;await sag(e2,q,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:(M.m.get('log')||[]).slice(-1)[0]?.a||''}};
      let r=await frag('Hat diese Woche jemand gespielt?');gleich(r.a,'gespielt:diese Woche');wahr(r.text.includes('Gespielt diese Woche'),r.text);
      r=await frag('/gespielt');gleich(r.a,'gespielt:in den letzten 24 Stunden');r=await frag('/gespielt letzte woche kampagne');gleich(r.a,'gespielt:letzte Woche:kampagne');
      r=await frag('Wolpi, wer hat in den letzten 3 Tagen auf dem Pixel 8 gespielt?',G);gleich(r.a,'gespielt:in den letzten 3 Tagen:@Pixel 8');wahr(!r.text.includes('iPhone'),r.text);
      r=await frag('hat jemand gespielt?');gleich(r.a,'gespielt:in den letzten 24 Stunden');
      r=await frag('wie war das Spiel gestern?');wahr(r.a.startsWith('analyse'),r.a);r=await frag('spielt gerade jemand?');gleich(r.a,'stand');
      const vor=M.m.get('log').length;n.tgRufe.length=0;await sag(e2,'hat gestern jemand gespielt?',G);gleich(gesendet(n).length,0);gleich(M.m.get('log').length,vor)})}finally{n.ende()}});
await T('Geräte unterscheiden: fester Spitzname je Kennung, gezeigt nur bei Verwechslungsgefahr, nie die Kennung; Frage nach dem Spitznamen trifft genau ein Gerät',async()=>{const {spitznamen,nenn,geraetAus,SPITZ}=await import('./geraete.mjs');
  const A={dev:'ios',os:'iOS 18.7',scr:'375x812',app:true,uid:'geheim-aaa'},B={dev:'ios',os:'iOS 17.1',scr:'375x667',app:true,uid:'geheim-bbb'},C={dev:'android',m:'Pixel 8',os:'Android 10',app:true,uid:'geheim-ccc'},Dv={...A,app:false,uid:'geheim-ddd'};
  const L=[R('1',10,A),R('2',20,B),R('3',30,C),R('4',40,Dv),R('5',50,{})],r=spitznamen(L,{}),N=r.namen;wahr(r.neu&&N.size===4,'vier Geräte');
  const sp=[...N.values()].map(e=>e.spitz);gleich(new Set(sp).size,4);wahr(sp.every(x=>SPITZ.includes(x)),sp.join());
  wahr(N.get('geheim-aaa').zeig&&N.get('geheim-bbb').zeig&&!N.get('geheim-ccc').zeig&&!N.get('geheim-ddd').zeig,'nur die zwei gleichen iPhone-Apps brauchen den Namen');
  gleich(nenn(A,N),'kleines iPhone „'+N.get('geheim-aaa').spitz+'“, als App');gleich(nenn(C,N),'Pixel 8, als App');gleich(nenn(Dv,N),'kleines iPhone, im Browser');wahr(!/geheim/.test([A,B,C,Dv].map(m=>nenn(m,N)).join()),'keine Kennung');
  /* Zuordnung bleibt, auch wenn alte Berichte wegfallen und neue Geräte dazukommen */
  const r2=spitznamen([R('9',5,{...C,uid:'geheim-eee'}),R('2',20,B)],r.gemerkt);gleich(r2.namen.get('geheim-bbb').spitz,N.get('geheim-bbb').spitz);wahr(!sp.includes(r2.namen.get('geheim-eee').spitz),'neues Gerät, neuer Name');
  const g=geraetAus('Wie spielt der '+N.get('geheim-bbb').spitz+'?',L,N);wahr(g&&g.uid==='geheim-bbb'&&g.f(B)&&!g.f(A)&&g.n==='kleines iPhone „'+N.get('geheim-bbb').spitz+'“',JSON.stringify(g));
  const g2=geraetAus('kleines iPhone',L,N);wahr(g2&&!g2.uid&&g2.f(A)&&g2.f(B),'Größe trifft beide')});
await T('Geräte-Analyse: „Wie spielt …?“ wertet die letzten beendeten Partien eines Geräts aus (Bilanz, Kämpfe, Helden, Brezen, Tipp, Knöpfe zu den Berichten), ohne Namen und Kennungen',async()=>{
  const PX={dev:'android',m:'Pixel 8',os:'Android 10',app:true,uid:'px-geheim'},I1={dev:'ios',os:'iOS 18.7',scr:'375x812',app:true,uid:'i1-geheim'},I2={...I1,uid:'i2-geheim'};
  const S=Object.assign({},SPIELE,{g1:SPIELE.camp1,g2:SPIELE.camp1,g3:SPIELE.solo1,g4:SPIELE.camp1,h1:SPIELE.camp1,h2:SPIELE.camp1}),M=merker(),e=env2(M),n=netz2(S),G={id:-5,type:'supergroup'};
  const frag=async(q,ch)=>{n.tgRufe.length=0;await sag(e,q,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:(M.m.get('log')||[]).slice(-1)[0]?.a||'',k:g.length&&g[0].reply_markup?JSON.stringify(g[0].reply_markup):''}};
  try{await mitListe([R('g1',5000,{...PX,camp:'maibaum:1'}),R('g2',4900,{...PX,camp:'maibaum:1',win:1}),R('g3',4800,{...PX}),R('g4',4700,{...PX,camp:'maibaum:0',kind:'abort'}),R('h1',4600,{...I1,camp:'maibaum:1'}),R('h2',4500,{...I2,camp:'maibaum:1'})],async()=>{
      let r=await frag('Wie spielt das Pixel 8?');gleich(r.a,'geraet:Pixel 8');const t=r.text.replace(/<[^>]+>/g,'');
      wahr(t.includes('Wie spielt: Pixel 8, als App')&&t.includes('Die letzten 3 beendeten Partien')&&/🏆 \d gewonnen, \d verloren/.test(t)&&t.includes('Brezen')&&t.includes('💡')&&t.includes('🤪'),t);
      wahr(!/geheim|px-|Juli|Stefan|abgebrochen/.test(r.text+r.k),'keine Kennung, kein Name');wahr(r.k.includes('/b/kampagne/g1')&&r.k.includes('/b/solo/g3')&&!r.k.includes('g4'),r.k);
      r=await frag('Wolpi, Überblick Pixel 8 Kampagne',G);gleich(r.a,'geraet:Pixel 8:kampagne');wahr(r.text.includes('letzten 2 beendeten')&&!r.k.includes('g3'),r.text);
      /* zwei gleiche iPhones: das zuletzt aktive, das andere wird beim Spitznamen genannt – und ist darüber einzeln abfragbar */
      r=await frag('wie spielt das kleine iPhone?');const sp=M.m.get('spitz');wahr(r.text.includes('„'+sp['i1-geheim']+'“')&&r.text.includes('die anderen: „'+sp['i2-geheim']+'“')&&r.k.includes('h1')&&!r.k.includes('h2'),r.text);
      r=await frag('und wie spielt der '+sp['i2-geheim']+'?');wahr(r.k.includes('h2')&&!r.k.includes('h1')&&!/geheim/.test(r.text),r.text+r.k);
      /* ohne Gerät fragt er nach und nennt, welche er kennt; die normale Analyse und „wer hat gespielt“ bleiben */
      r=await frag('Zeig mir einen Überblick über alle Partien',{id:99,type:'private'});gleich(r.a,'geraet:?');   /* frischer Chat: im alten gälte das Gerät aus dem Faden weiter */
      r=await frag('Zeig mir einen Überblick über alle Partien');wahr(r.a.startsWith('geraet:kleines iPhone'),r.a);r=await frag('Zeig mir einen Überblick über alle Partien',{id:99,type:'private'});wahr(r.text.includes('Von welchem Gerät')&&r.text.includes('Pixel 8'),r.text);
      r=await frag('letztes Spiel auf dem Pixel 8');gleich(r.a,'analyse:@Pixel 8');r=await frag('wer spielt gerade?');gleich(r.a,'stand');
      r=await frag('/gespielt diese woche');wahr(r.a.startsWith('gespielt:'),r.a)})}finally{n.ende()}});
await T('Aus dem Merkzettel gelernt: Plauderfragen aus der Gruppe bekommen eine Antwort (was geht, bester Spieler, soll ich spielen, Meinung, Frust, „ist Wolpi echt?“)',async()=>{const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'};
  const frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a}};
  try{for(const [t,a,inhalt] of [['Wolpi was geht?','wasgeht',''],['Ist Wolpi ein Freund von Sturmadlern?','meinung','Bot'],['Wolpi wer ist der beste HoC Spieler?','bester',''],['Wolpi gib mir eine echte Antwort!','frust','nur ein Bot'],['Wolpi oh Mann 🤦🏻‍♂️','frust',''],['Ist Wolpi echt?','ki','nur ein Bot'],['Wolpi! Soll ich heute noch HoC spielen!?','spielen','https://seite.test/']]){
      const r=await frag(t,G);gleich(r.a.replace(':+',''),a);wahr(r.text.includes(inhalt)&&r.text.length>20,t+': '+r.text)}
    /* „HoC“ als Abkürzung fürs Spiel */
    for(const [t,a2,inhalt] of [['Wolpi, was ist HoC?','hoc','Heroes of Chiemgau'],['Wolpi, schick den Link zu HoC','spiel','https://seite.test/'],['Wolpi, wo finde ich Heroes of Chiemgau?','spiel','https://seite.test/'],['Wolpi, was gibt es Neues bei HoC?','neues',''],['Wolpi, hat heute jemand HoC gespielt?','gespielt:heute',''],['Wolpi, wer hat bei HoC am schnellsten gewonnen?','marke:schnellK','']]){
      const r=await frag(t,G);gleich(r.a,a2);wahr(r.text.includes(inhalt),t+': '+r.text)}
    /* die alten Wege bleiben: Stand, Sieger, gespielt */
    gleich((await frag('Wolpi, wer hat gewonnen?',G)).a.split(':')[0],'analyse');gleich((await frag('Wolpi, wer spielt gerade?',G)).a,'stand');wahr((await frag('Wolpi hat heute wer am Tutorial gespielt?',G)).a.startsWith('gespielt:heute'),'gespielt');
  }finally{n.ende()}});
await T('„Wer ist der Beste?“: Wolpi weicht aus und nennt reihum eine Bestmarke je Gerät – ohne Namen und Kennungen; ohne Daten bleibt es beim Ausweichen',async()=>{const {bestmarken}=await import('./worker.mjs'),{spitznamen}=await import('./geraete.mjs');
  const PX={dev:'android',m:'Pixel 8',app:true,uid:'px-geheim'},IP={dev:'ios',scr:'375x812',app:true,uid:'ip-geheim'},pl=(d)=>[{n:'Arne',ai:false},{n:'Heinz',ai:true,diff:d||'normal'}];
  const mehr=[R('a',10,{...PX,gid:'A',camp:'maibaum:1',day:9,win:0,pl:pl()}),R('b',20,{...PX,gid:'B',camp:'maibaum:4',day:20,win:0,pl:pl()}),R('c',30,{...IP,gid:'C',camp:'maibaum:1',day:14,win:0,pl:pl()}),R('d',40,{...IP,gid:'D',map:'chiemgau',day:33,win:1,pl:pl('brutal')}),
    R('e1',50,{...IP,gid:'E1',kind:'start',camp:'maibaum:2',pl:pl()}),R('e2',51,{...IP,gid:'E2',kind:'start',camp:'maibaum:2',pl:pl()}),R('e3',52,{...IP,gid:'E3',kind:'start',camp:'maibaum:2',pl:pl()}),R('f',60,{gid:'F',uid:'ohne-geraet',day:2,win:0,pl:pl()})];
  const B=bestmarken(mehr,spitznamen(mehr,{}).namen).map(x=>x.t),t=B.join('\n').replace(/<[^>]+>/g,'');
  wahr(t.includes('schnellsten Sieg in der Kampagne hat Pixel 8 geholt: Kapitel 2 „Der Frevel von Chieming“ in 9 Tagen')&&t.includes('Die meisten Siege stehen bei Pixel 8: 2')&&t.includes('brutale Computer hat kleines iPhone gewagt: 1')&&t.includes('Am hartnäckigsten ist kleines iPhone: 3 Anläufe in Kapitel 3')&&t.includes('längste Partie hat kleines iPhone durchgestanden: 33 Tage')&&t.includes('ganze Kampagne geschafft hat bisher nur Pixel 8'),t);
  wahr(!/geheim|Arne|Heinz|unbekannt/.test(B.join()),'keine Kennung, kein Name, keine Partien ohne Gerät: '+t);
  const M=merker(),e=env2(M),n=netz2(SPIELE),frag=async q=>{n.tgRufe.length=0;await sag(e,q);return gesendet(n)[0].text};
  try{wahr(!(await frag('Wer ist der beste Spieler?')).includes('<b>'),'ohne Gerätedaten nur der Ausweichsatz');
    await mitListe(mehr,async()=>{const a=await frag('Wer ist der beste Spieler?'),b=await frag('und sonst?'),c=await frag('noch eine');gleich(M.m.get('log').slice(-2).map(x=>x.a),['bester','bester']);
      /* gezielt nach einer Bestmarke: genau die, ohne Ausweichen; im Faden auch ohne „wer“; wer hinter einem Gerät steckt, bleibt geheim */
      for(const [q,inhalt,akt] of [['Wer hat die längste Partie gespielt?','längste Partie hat <b>kleines iPhone</b>','marke:lang'],['und die meisten Siege?','meisten Siege stehen bei <b>Pixel 8</b>','marke:siege'],['wer hat am schnellsten gewonnen?','schnellsten Sieg in der Kampagne','marke:schnellK'],
        ['Wer hat die meisten Kapitel geschafft?','ganze Kampagne geschafft','marke:weit'],['wer spielt am meisten brutal?','brutale Computer','marke:brutal'],['Hat es schon wer auf brutal gepackt?','Gegen brutale Computer hat noch keiner gewonnen – <b>kleines iPhone</b> hat es 1-mal versucht','marke:brutalSieg'],['Auch auf Wasserburg auf brutal?','Gegen brutale Computer auf Wasserburg hat noch keiner gespielt','marke:brutalSieg'],['wer brauchte die meisten Anläufe?','hartnäckigsten','marke:zaeh'],['wer hat am meisten gespielt?','fleißigsten','marke:fleiss'],['Und wer ist das mit dem Pixel?','','werIstDas'],['wem gehört das kleine iPhone?','','werIstDas']]){
        const r=await frag(q);gleich(M.m.get('log').slice(-1)[0].a,akt);wahr(r.includes(inhalt)&&!/px-geheim|ip-geheim|Arne/.test(r)&&r.length>25,q+': '+r)}
      gleich((await (async()=>{await frag('wer hat gewonnen?');return M.m.get('log').slice(-1)[0].a})()).split(':')[0],'analyse');
      wahr((await frag('hast du einen Tipp?')).startsWith('🤪')&&(await frag('noch einen!')).startsWith('🤪'),'Nachfrage nach dem Tipp');gleich(M.m.get('log').slice(-1)[0].a,'tipp');wahr(a.includes('<b>')&&b.includes('<b>')&&new Set([a,b,c].map(x=>x.split('\n\n')[1])).size===3,'reihum eine andere Bestmarke:\n'+a+'\n'+b+'\n'+c)})}finally{n.ende()}});
await T('Nicht immer dasselbe: jede Fassung eines Satzes kommt einmal, bevor sich eine wiederholt, nie zweimal hintereinander – auch über Anfragen hinweg (Gedächtnis)',async()=>{const {SPRUCH,spruch,beutelSetzen,beutelHolen}=await import('./sprueche.mjs');
  beutelSetzen({});for(const k of Object.keys(SPRUCH)){const n=SPRUCH[k].length,a=[];for(let i=0;i<n*5;i++)a.push(spruch(k));for(let r=0;r<5;r++)gleich(new Set(a.slice(r*n,r*n+n)).size,n);for(let i=1;i<a.length;i++)wahr(a[i]!==a[i-1],k+': zweimal hintereinander')}
  /* im Chat: fünfmal dieselbe Frage bringt fünf verschiedene Antworten (unklar hat fünf Fassungen), der Beutel liegt im Gedächtnis */
  const M=merker(),e=env2(M),n=netz2(SPIELE);try{const a=[];for(let i=0;i<5;i++){n.tgRufe.length=0;beutelSetzen({});await sag(e,'Quak bims wurz');a.push(gesendet(n)[0].text.split('\n')[0])}
    gleich(new Set(a).size,5);wahr(M.m.get('beutel')&&M.m.get('beutel').unklar,'Beutel gemerkt');
    const b=[];for(let i=0;i<4;i++){n.tgRufe.length=0;beutelSetzen({});await sag(e,'Wolpi, was geht?',{id:-5,type:'supergroup'});b.push(gesendet(n)[0].text)}gleich(new Set(b).size,4)}finally{n.ende();beutelSetzen({})}});
await T('„Was kannst du Neues?“: Wolpi zeigt seine letzten neuen Fähigkeiten – nur auf Nachfrage, nie von selbst; Hilfe und Spiel-Neuigkeiten bleiben getrennt',async()=>{const {WOLPI_NEU}=await import('./wolpi-neues.mjs');
  gleich(WOLPI_NEU.map(e=>e[0]),WOLPI_NEU.map((_,i)=>i+1));wahr(WOLPI_NEU.every(e=>e[2].length>15&&e[2].length<200&&!/[<>&]/.test(e[2])),'kurze Sätze ohne HTML-Zeichen');
  const M=merker(),e=env2(M),n=netz2(SPIELE,{cl:3}),G={id:-5,type:'supergroup'},frag=async(q,ch)=>{n.tgRufe.length=0;await sag(e,q,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a}};
  try{for(const q of ['Was kannst du Neues?','was hast du gelernt?','Hast du was dazugelernt?','Was gibt es Neues bei dir?']){const r=await frag(q);gleich(r.a,'wolpi-neues');wahr(r.text.includes(WOLPI_NEU[WOLPI_NEU.length-1][2])&&r.text.split('• ').length===7&&r.text.includes('ältere Kunststücke'),r.text)}
    gleich((await frag('Wolpi, was kannst du Neues?',G)).a,'wolpi-neues');gleich((await frag('Was kannst du?')).a,'hilfe');gleich((await frag('Was gibt es Neues?')).a,'neues');
    /* von selbst sagt er dazu nichts: die Runde meldet nur Spiel-Neuigkeiten */
    M.m.set('gruppe',-5);M.m.set('zeit',99999);M.m.set('chg',3);n.tgRufe.length=0;await worker.scheduled({},e,{waitUntil:p=>p});await new Promise(r=>setTimeout(r,30));wahr(!gesendet(n).some(g=>/Kunststück|dazugelernt/.test(g.text)),'nichts von selbst')}finally{n.ende()}});
await T('„Was geht?“ erzählt ab und zu, was los ist: gerade gespielt, eben beendet, Neues im Spiel, selbst etwas gelernt – ohne Namen und Kennungen',async()=>{const {wasLos}=await import('./worker.mjs'),{WOLPI_NEU}=await import('./wolpi-neues.mjs');
  const [tg_,mo_]=WOLPI_NEU[WOLPI_NEU.length-1][1].split('.'),J=Date.UTC(2026,mo_-1,+tg_,12,0)/* am Tag des neuesten Kunststücks */,PX={dev:'android',m:'Pixel 8',app:true,uid:'px-kenn',pl:[{n:'Arne',ai:false},{n:'Heinz',ai:true}]},M=merker(),e=env2(M),n=netz2(SPIELE);
  try{const leer=await wasLos(e,Date.UTC(2027,5,1));gleich(leer.length,0);
    await mitListe([R('x1',J-10*60000,{...PX,kind:'save',gid:'X',camp:'maibaum:3',day:5}),R('x2',J-2*36e5,{...PX,kind:'ende',gid:'Y',camp:'maibaum:2',day:11,win:0}),R('x3',J-9*36e5,{...PX,kind:'ende',gid:'Z',day:3,win:1})],async()=>{
      M.m.set('chgNeu',{t:J-36e5,text:'Neue Karte <Hinterm Berg>'});const z=await wasLos(e,J),t=z.join('\n');
      wahr(t.includes('Gerade wird gespielt: auf <b>Pixel 8</b> läuft Kapitel 4 der Kampagne')&&t.includes('Vor 2 Std. ist auf <b>Pixel 8</b> Kapitel 3 der Kampagne zu Ende gegangen – gewonnen, an Tag 11')&&t.includes('Im Spiel gibt es etwas Neues: Neue Karte &lt;Hinterm Berg&gt;')&&t.includes('etwas Neues gelernt: '+WOLPI_NEU[WOLPI_NEU.length-1][2]),t);
      wahr(!/kenn|Arne|Heinz/.test(t),'keine Namen: '+t);M.m.set('chgNeu',{t:J-5*864e5,text:'alt'});wahr(!(await wasLos(e,J)).join().includes('alt'),'alte Neuigkeit fällt weg')});
    /* im Chat: mal mit, mal ohne Zusatz – der Plaudersatz steht immer da */
    const alt=Math.random,frag=async()=>{n.tgRufe.length=0;await sag(e,'Wolpi, was geht?',{id:-5,type:'supergroup'});return gesendet(n)[0].text};
    try{await mitListe([R('y1',Date.now()-5*60000,{...PX,kind:'save',gid:'Q',camp:'maibaum:0',day:2})],async()=>{Math.random=()=>0.9;const ohne=await frag();wahr(!ohne.includes('\n\n')&&ohne.length>20,ohne);gleich(M.m.get('log').slice(-1)[0].a,'wasgeht');
        Math.random=()=>0.1;M.m.set('chgNeu',{t:Date.now()-36e5,text:'Neue Karte'});/* zweite Neuigkeit relativ zu jetzt – „etwas gelernt“ gilt nur drei Tage nach dem letzten Eintrag, sonst schlug der Test danach fehl */const mit=await frag(),mit2=await frag();wahr(mit.includes('\n\n')&&/Gerade wird gespielt|gelernt|Neues/.test(mit),mit);gleich(M.m.get('log').slice(-1)[0].a,'wasgeht:+');wahr(mit.split('\n\n')[1]!==mit2.split('\n\n')[1],'reihum eine andere Neuigkeit')})}finally{Math.random=alt}
  }finally{n.ende()}});
await T('Geplauder: Gruß zur Uhrzeit, Dank, Lob, Frotzelei, über sich selbst, Witz, Orakel, „Kannst du …?“, Spielhilfe nur als doofer Tipp – im Einzelchat und angesprochen in der Gruppe',async()=>{
  const {SPRUCH}=await import('./sprueche.mjs'),{DOOF}=await import('./analyse.mjs'),M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},aus=(t,...ks)=>ks.some(k=>SPRUCH[k].includes(t.replace('🐰 ','')));
  const frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:(M.m.get('log')||[]).slice(-1)[0]?.a||'',n:g.length}};
  try{for(const ch of [undefined,G]){const W=ch?'Wolpi, ':'';
      for(const [t,a,ks] of [['hallo!','plauder:gruss',['gruss','grussFrueh','grussAbend','grussNacht']],['guten Morgen','plauder:gruss',['gruss','grussFrueh','grussAbend','grussNacht']],['gute Nacht!','plauder:guteNacht',['guteNacht']],['tschüss, bis morgen','plauder:tschuess',['tschuess']],['danke dir','plauder:danke',['danke']],
        ['guter Bot!','plauder:lob',['lob']],['du bist doof','plauder:frech',['frech']],['was für ein Tier bist du?','selbst:tier',['tier']],['wie alt bist du?','selbst:alter',['alter']],['wo wohnst du?','selbst:wohnen',['wohnen']],['was isst du am liebsten?','selbst:essen',['essen']],['kannst du fliegen?','selbst:fliegen',['fliegen']],['hast du Familie?','selbst:familie',['familie']],
        ['erzähl einen Witz','witz',['witz']],['wer ist am schlechtesten?','schlechtester',['schlechtester']],['gewinne ich heute?','plauder:orakel',['orakel']],['soll ich angreifen?','plauder:orakel',['orakel']],['kannst du jodeln?','plauder:kannstDu',['kannstDu']]]){
        const r=await frag(W+t,ch);wahr(r.a.startsWith(a),(ch?'Gruppe':'Einzel')+' „'+t+'“ → '+r.a);wahr(r.n===1&&aus(r.text,...ks),'„'+t+'“: '+r.text)}
      /* Spielhilfe: wichtigtuerischer Einstieg und ein doofer Tipp – kein ernster Rat */
      for(const t of ['wie schaffe ich Kapitel 4?','ich komme nicht weiter','was soll ich bauen?']){const r=await frag(W+t,ch),[vor,tipp]=r.text.split('\n\n');gleich(r.a,'spielhilfe');wahr(aus(vor,'hilfeVor')&&DOOF.includes(tipp.replace('🤪 ','')),t+': '+r.text)}
      /* Nachfrage nach dem Witz bringt den nächsten; die alten Wege bleiben */
      const w1=(await frag(W+'erzähl einen Witz',ch)).text,w2=await frag(W+'noch einen',ch);gleich(w2.a,'witz');wahr(w1!==w2.text,'anderer Witz');
      gleich((await frag(W+'wer hat gewonnen?',ch)).a.split(':')[0],'analyse');gleich((await frag(W+'soll ich heute noch spielen?',ch)).a,'spielen');gleich((await frag(W+'bist du eine KI?',ch)).a,'ki');gleich((await frag(W+'was geht?',ch)).a.replace(':+',''),'wasgeht');gleich((await frag(W+'hast du einen Tipp?',ch)).a,'tipp')}
    /* ohne Ansprache löst in der Gruppe nichts davon einen Text aus */
    const vor=M.m.get('log').length;n.tgRufe.length=0;for(const t of ['danke dir','du bist doof','gewinne ich heute?','erzähl einen Witz','kannst du jodeln?','wie schaffe ich Kapitel 4?','ich habe einen Bug gefunden'])await sag(e,t,G);gleich(gesendet(n).length,0);gleich(M.m.get('log').length,vor);
    /* alles Neue ist kurz und sauber: keine Fassung über 300 Zeichen, kein HTML */
    for(const k of ['grussFrueh','gruss','grussAbend','grussNacht','guteNacht','tschuess','danke','lob','frech','tier','alter','wohnen','essen','fliegen','familie','hilfeVor','witz','schlechtester','orakel','kannstDu','bug','wunsch','probier'])for(const t of SPRUCH[k])wahr(t.length<=300&&!/[<>]/.test(t),k+': '+t);wahr(SPRUCH.witz.length>=12&&SPRUCH.orakel.length>=12,'genug Witze und Orakel')
  }finally{n.ende()}});
await T('Fehler und Wünsche: Wolpi bestätigt lustig und legt den Text ohne Absender auf einen Zettel, lesbar nur mit Schlüssel; „nicht verstanden“ schlägt drei Fragen vor',async()=>{const {SPRUCH}=await import('./sprueche.mjs');
  const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},wer={id:4711,username:'geheimer_name',first_name:'Vorname'},frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch,wer);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a}};
  try{let r=await frag('Wolpi, ich habe einen Bug gefunden: im Kampf fehlt der Knopf',G);gleich(r.a,'bug');wahr(SPRUCH.bug.includes(r.text.replace('🐰 ','')),r.text);
    r=await frag('Das Spiel hängt sich beim Laden auf');gleich(r.a,'bug');r=await frag('Wolpi, ich wünsche mir eine neue Karte',G);gleich(r.a,'wunsch');wahr(SPRUCH.wunsch.includes(r.text.replace('🐰 ','')),r.text);r=await frag('Feature Request: Helden tauschen');gleich(r.a,'wunsch');
    const Z=M.m.get('zettel');gleich(Z.map(z=>z.c+':'+z.art).join(' '),'g:bug p:bug g:wunsch p:wunsch');wahr(Z[0].q.includes('im Kampf fehlt der Knopf')&&Z.every(z=>Object.keys(z).join()==='t,c,art,q')&&!/4711|geheimer_name|Vorname|-5/.test(JSON.stringify(Z)),'nur Text, kein Absender: '+JSON.stringify(Z));
    gleich((await worker.fetch(new Request('https://bot.test/log'),e,null)).status,403);gleich((await (await worker.fetch(new Request('https://bot.test/log?k='+e.REPORT_KEY),e,null)).json()).zettel.length,4);
    /* nicht verstanden: kurz, mit drei Vorschlägen; im Einzelchat ohne „Wolpi, “ und mit Verweis auf /hilfe statt der ganzen Liste */
    r=await frag('Wolpi, quak bims wurz',G);gleich(r.a,'unklar');gleich((r.text.match(/„Wolpi, /g)||[]).length,3);wahr(!r.text.includes('/analyse')&&r.text.length<400,r.text);
    r=await frag('Quak bims wurz');gleich(r.a,'unklar');gleich((r.text.match(/„/g)||[]).length,3);wahr(!r.text.includes('Wolpi, ')&&r.text.includes('/hilfe')&&!r.text.includes('/analyse'),r.text);gleich((await frag('/hilfe')).a,'hilfe')
  }finally{n.ende()}});
await T('Sticker sind selten: zu Antworten und Wörtern im Chat höchstens einer in drei Stunden und nur gelegentlich; vor Eilmeldungen und beim An-/Ausschalten verlässlich',async()=>{
  const M=merker(),e=Object.assign(env2(M),{STICKER_IMMER:0}),n=netz2(SPIELE),G={id:-5,type:'supergroup'},alt=Math.random;
  try{/* 40 Antworten hintereinander: der Text kommt immer, ein Sticker höchstens einmal */
    Math.random=()=>0.9;for(let i=0;i<10;i++){await sag(e,'Wolpi, hallo!',G);await sag(e,'Wolpi, quak bims wurz',G);await sag(e,'Guten Morgen!',G);await sag(e,'Zefix!',G)}
    gleich(kleber(n).length,0,'ohne Glück kein Sticker');gleich(gesendet(n).length,20,'die Antworten kommen trotzdem');
    Math.random=()=>0.1;n.tgRufe.length=0;for(let i=0;i<10;i++){await sag(e,'Wolpi, danke!',G);await sag(e,'Guten Morgen!',G);await sag(e,'Wolpi, erzähl einen Witz',G)}
    gleich(kleber(n).length,1,'auch mit Glück nur einer in drei Stunden');gleich(gesendet(n).length,20);
    M.m.set('kleb:-5',Date.now()-2*36e5);await sag(e,'Wolpi, danke!',G);gleich(kleber(n).length,1,'nach zwei Stunden noch nicht');
    M.m.set('kleb:-5',Date.now()-4*36e5);await sag(e,'Wolpi, danke!',G);gleich(kleber(n).length,2,'nach vier Stunden wieder möglich');
    /* fest: An-/Ausschalten kommt verlässlich (hier nach Ablauf der Viertelstunde), auch ohne Glück */
    Math.random=()=>0.99;M.m.set('kleb:-5',Date.now()-20*60000);n.tgRufe.length=0;await sag(e,'/chiemgaubote an',G,{id:1});gleich(kleber(n),['zu-diensten'])
  }finally{Math.random=alt;n.ende()}});
await T('Kein Bericht aus Versehen: eine Frage, in der nur „Helden“, „Gold“ oder „Kampagne“ vorkommt, löst keine Analyse aus; die kurze Bitte schon; Geheimnisse verrät Wolpi nicht',async()=>{const {SPRUCH}=await import('./sprueche.mjs');
  const M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a,n:g.length,k:g.some(x=>x.reply_markup)}};
  try{let r=await frag('Wolpi im Spiel gibts einen geheimen Helden, Helge. Wie findet man den?',G);gleich(r.a,'geheim');wahr(r.n===1&&!r.k&&SPRUCH.geheim.includes(r.text.replace('🐰 ','')),r.text);
    for(const ch of [undefined,G]){const W=ch?'Wolpi, ':'';
      for(const t of ['wie komme ich an mehr Gold?','warum sind die Helden so langsam?','ist die Kampagne schwer?','wo finde ich die Minen?','gibt es online viele Spieler?']){r=await frag(W+t,ch);wahr(!r.a.startsWith('analyse')&&!r.k,(ch?'Gruppe':'Einzel')+' „'+t+'“ → '+r.a)}
      for(const [t,a] of [['Kämpfe der Kampagne','analyse:kampagne:kampf'],['zeig die Helden','analyse:kampagne:helden'],['Kampagne','analyse:kampagne'],['Analyse','analyse'],['wie war das letzte Spiel?','analyse'],['wie lief Kapitel 2?','analyse:kampagne:k2']]){r=await frag(W+t,ch);wahr(r.a.startsWith(a),(ch?'Gruppe':'Einzel')+' „'+t+'“ → '+r.a);wahr(r.k,'mit Knöpfen')}}
  }finally{n.ende()}});
await T('Worker: Schlüssel stehen in keiner Antwort an den Aufrufer',async()=>{const r=await worker.fetch(new Request('https://bot.test/'),ENV,null),t=await r.text();wahr(t.includes('im Dienst')&&!t.includes('123:abc')&&!t.includes('geheim'),t)});
await T('Karte und längste Partie aus der Frage (Helges Merkzettel, 12/2026)',()=>{gleich(['Analysier mal mein berg spiel','Nein hinter dem Berg meine ich','Analyse Wasserburg','die Haberer-Karte','Wie war das Spiel?','Analyse Teams hinterm Berg','das Teamberg-Spiel','am Berg zu acht','am Berg zu viert','Berg zu 4'].map(karteAus),['hinterm','hinterm','wasserburg','hh','','teamberg','teamberg','teamberg','hinterm','hinterm']);
  wahr(LAENGSTE.test('das wo ich so lang gespielt hab')&&LAENGSTE.test('mein längstes Spiel')&&!LAENGSTE.test('erzähl alles lang'),'längste');gleich(teilAus('das wo ich so lang gespielt hab'),'');gleich(teilAus('erzähl alles'),'alles')});
/* ---- Wochenbote ---- */
const {wocheFaellig,wochenbote,beendetePartien}=await import('./woche.mjs');
await T('Wochenbote: sonntags ab 18 Uhr deutscher Zeit genau einmal, bis Mitternacht nachgeholt, nie doppelt gezählt; die allererste Ausgabe sofort',()=>{
  const z=(s)=>Date.parse(s),so=z('2026-12-27T17:00:00Z'),h=36e5,erst=wocheFaellig(null,z('2026-12-22T10:00:00Z'));gleich(erst,{von:z('2026-12-15T10:00:00Z'),bis:z('2026-12-22T10:00:00Z')});
  const m={bis:erst.bis};for(const t of ['2026-12-22T10:05:00Z','2026-12-26T18:00:00Z','2026-12-27T16:59:00Z'])gleich(wocheFaellig(m,z(t)),null,t);
  gleich(wocheFaellig(m,so),{von:m.bis,bis:so},'erste Sonntagsausgabe beginnt, wo die heutige aufhört');gleich(wocheFaellig(m,so+5*h),{von:m.bis,bis:so},'nachgeholt');gleich(wocheFaellig(m,so+7*h),null,'zu spät');
  gleich(wocheFaellig({bis:so},so+5*6e4),null,'nicht doppelt');gleich(wocheFaellig({bis:so},so+168*h),{von:so,bis:so+168*h},'ganze Woche');gleich(wocheFaellig({bis:so-60*24*h},so).von,so-168*h,'nach langer Pause nur eine Woche');
  /* Sommerzeit: 18 Uhr sind 16 Uhr UTC, die Woche der Umstellung hat eine Stunde weniger */
  gleich(wocheFaellig({bis:z('2027-03-21T17:00:00Z')},z('2027-03-28T15:59:00Z')),null);gleich(wocheFaellig({bis:z('2027-03-21T17:00:00Z')},z('2027-03-28T16:00:00Z')),{von:z('2027-03-21T17:00:00Z'),bis:z('2027-03-28T16:00:00Z')})});
const WB=(id,t,o={})=>({id,t,meta:Object.assign({kind:'ende',gid:'g'+id,uid:'u1',win:0,day:20,map:'hh',dev:'android',m:'Pixel 8',app:true,pl:[{ai:false,f:'kingdom',team:1},{ai:true,diff:'normal',f:'covenant',team:2}]},o)});
await T('Wochenbote: zählt nur beendete Partien im Zeitraum, jede einmal, Sieg nach Team; Höhepunkte stimmen; Einzahl, Maskierung, keine Kennungen',()=>{
  const W=7*864e5,von=10*W,bis=11*W,t=von+1000,br=[{ai:false,f:'kingdom',team:1},{ai:true,diff:'brutal',f:'covenant',team:2}],L=[
    WB('a',t,{day:14}),WB('a2',t+1,{gid:'ga',day:14}),WB('b',t,{pl:br,day:15}),WB('c',t,{pl:br,day:16}),WB('d',t,{uid:'u2',m:'',dev:'ios',scr:'375x812@3',map:'hinterm',day:54}),
    WB('e',t,{camp:'maibaum:1',win:1,day:23}),WB('f',t,{camp:'maibaum:1',win:1,day:35}),
    WB('team',t,{win:1,day:30,pl:[{ai:false,f:'kingdom',team:1},{ai:true,diff:'normal',f:'covenant',team:1},{ai:true,diff:'normal',f:'stronghold',team:2}]}),
    WB('men',t,{pl:[{ai:false,f:'kingdom',team:1},{ai:false,f:'covenant',team:2}]}),WB('tut',t,{camp:'tut:0'}),WB('ab',t,{kind:'abort'}),WB('st',t,{kind:'start'}),WB('on',t,{online:'x'}),WB('alt',von-5),WB('neu',bis+5)];
  const P=beendetePartien(L,von,bis);gleich(P.map(g=>[g.id,g.sieg]),[['ga',true],['gb',true],['gc',true],['gd',true],['ge',false],['gf',false],['gteam',true],['gmen',null]]);
  const N=new Map(),r=wochenbote(L,N,{von,bis,on:1,stand:{m:50,c:20}}),x=r.text;gleich([r.partien,r.m,r.c],[9,5,2]);
  for(const w of ['9 Partien zu Ende gespielt: 5 gewonnen, 2 verloren, dazu 1 online.','Sieben mehr als in der Woche davor (ohne Online)','Schnellster Sieg:</b> <b>Pixel 8</b>, Haberer & Habsburger, in 14 Tagen gegen einen Computer','<b>Pixel 8</b> hat „brutal“ zweimal geschlagen','Längster Atem:</b> <b>kleines iPhone</b>, Hinterm Berg, Sieg nach 54 Tagen','Kapitel II „Der Frevel von Chieming“, zweimal verloren, nie geschafft','50 : 20'])wahr(x.replace(/&amp;/g,'&').includes(w),'fehlt: '+w+'\n'+x);
  wahr(!/undefined|NaN|\bu1\b|null/.test(x),x);
  const held=(id,o)=>WB(id,t,Object.assign({kind:'held',how:'fall',held:'<b>X',by:'mon'},o)),alle=[...Array(4)].map((_,i)=>wochenbote([WB('a',t,{day:14,sum:{last:[[13,'Graf <i>',2,1,[1000,130,500,0]]]}}),WB('b',t),held('h1'),held('h2'),held('h3',{how:'flee'})].map(r=>({...r,t:r.t+i*W})),N,{von:von+i*W,bis:bis+i*W}).text).join('\n');
  for(const w of ['Held &lt;b&gt;X, zweimal gefallen','Wilde Kreaturen haben 2 Helden besiegt','Lieblingskarte:</b> Haberer','Beliebtestes Volk:</b> Königreich','mit Graf &lt;i&gt; an Tag 13 einen Kampf, danach sind noch 13 %'])wahr(alle.includes(w),'wechselnd fehlt: '+w+'\n'+alle);
  const eins=wochenbote([WB('a',t)],N,{von,bis}).text;wahr(eins.includes('1 Partie zu Ende gespielt: 1 gewonnen, 0 verloren.')&&!eins.includes('Schnellster'),eins);
  const nurOn=wochenbote([],N,{von,bis,on:2}).text;wahr(nurOn.includes('2 Partien zu Ende gespielt, davon 2 online.'),nurOn);
  wahr(wochenbote([WB('a',bis-5)],N,{von:Date.parse('1970-03-17T10:00:00Z'),bis}).text.includes('Seit Dienstag: 1 Partie'),'kurze Ausgabe');
  const leer=wochenbote([],N,{von,bis});gleich(leer.partien,0);wahr(leer.text.split('\n').length===2,leer.text)});
await T('Wochenbote in der Runde: ohne Gruppe nichts, sonst einmal; scheitert Telegram, kommt er in der nächsten Runde; Testgeräte bleiben draußen',async()=>{
  const M=merker(),e=env2(M),n=netz2(SPIELE),jetzt=Date.parse('2026-12-22T10:00:00Z');M.m.delete('woche');M.m.set('zeit',jetzt);
  const wb=()=>gesendet(n).filter(x=>x.text.includes('Wochenbote'));
  try{gleich(await runde(e,jetzt),'keine Gruppe');gleich(gesendet(n).length,0);M.m.set('gruppe',-5);
    await mitListe([WB('w1',jetzt-1e6),WB('w2',jetzt-1e6,{uid:'265zohaded'})],async()=>{
      const innen=globalThis.fetch;globalThis.fetch=async(u,q)=>String(u).endsWith('/sendMessage')?new Response(JSON.stringify({ok:false})):innen(u,q);try{await runde(e,jetzt)}finally{globalThis.fetch=innen}
      wahr(!M.m.get('woche'),'nicht gemerkt, solange nichts ankam');await runde(e,jetzt+1000);let g=wb();gleich(g.length,1);gleich(g[0].chat_id,-5);wahr(g[0].text.includes('1 Partie zu Ende'),g[0].text);
      const m1=M.m.get('woche').m;await runde(e,jetzt+3e5);gleich(wb().length,1,'nicht doppelt');
      await runde(e,Date.parse('2026-12-27T17:00:00Z'));gleich(wb().length,2,'am Sonntag wieder');gleich(M.m.get('woche').m,m1,'Zwischenstand zählt nichts doppelt')})}finally{n.ende()}});
await T('Aus dem Merkzettel gelernt (22.12.): Wochenbote auf Nachfrage, wer spielte zuletzt, Partien je Woche, Trost, Spielwissen ans Echsenwesen',async()=>{
  const {SPRUCH}=await import('./sprueche.mjs'),{wocheNaechste,tagText}=await import('./woche.mjs'),M=merker(),e=env2(M),n=netz2(SPIELE),G={id:-5,type:'supergroup'},aus=(t,k)=>SPRUCH[k].some(x=>t.includes(x)),frag=async(t,ch)=>{n.tgRufe.length=0;await sag(e,t,ch);const g=gesendet(n);return {text:g.length?g[0].text:'',a:M.m.get('log').slice(-1)[0].a}};
  const z=s=>Date.parse(s);gleich(wocheNaechste(z('2026-12-22T10:00:00Z')),z('2026-12-27T17:00:00Z'));gleich(wocheNaechste(z('2026-12-27T16:59:00Z')),z('2026-12-27T17:00:00Z'));gleich(wocheNaechste(z('2026-12-27T17:00:00Z')),z('2027-01-03T17:00:00Z'));gleich(tagText(z('2026-12-27T17:00:00Z')),'Sonntag, 27.12.');
  const H=Date.now(),PX={dev:'android',m:'Pixel 8',app:true,uid:'px-w',kind:'ende',map:'chiemgau',pl:[{n:'Arne',ai:false},{n:'Heinz',ai:true}],win:0,day:9};
  try{await mitListe([R('w1',H-30*36e5,{...PX,gid:'W1'}),R('w2',H-20*864e5,{...PX,gid:'W2'})],async()=>{let r;
    r=await frag('Wolpi, wie war die Woche?',G);gleich(r.a,'woche');wahr(r.text.includes('1 Partie zu Ende gespielt')&&r.text.includes('um 18 Uhr')&&!r.text.includes('Ausgabe vom'),'ohne Ausgabe frisch gerechnet: '+r.text);
    M.m.set('woche',{bis:9e15,t:z('2026-12-22T09:00:00Z'),text:'ALTE AUSGABE'});for(const q of ['Wolpi, wie war die Woche?','Wolpi, zeig den Wochenboten','Wolpi, Wochenrückblick','Wolpi, wer ist Pechvogel der Woche?','Wolpi, was war letzte Woche?']){r=await frag(q,G);wahr(r.a==='woche'&&r.text.includes('Ausgabe vom Dienstag, 22.12.')&&r.text.includes('ALTE AUSGABE'),q+': '+r.a+' '+r.text)}
    r=await frag('Wann kommt der nächste Wochenbote?');wahr(r.a==='woche:wann'&&r.text.includes('Sonntag')&&aus(r.text,'wocheWann'),r.text);gleich(M.m.get('woche').bis,9e15,'Nachfrage ändert den Plan nicht');
    for(const q of ['Wolpi, wer spielte zuletzt?','Wolpi, wer hat zuletzt gespielt?']){r=await frag(q,G);wahr(r.a==='gespielt:in den letzten 7 Tagen'&&r.text.includes('Pixel 8'),q+': '+r.a+' '+r.text)}
    gleich((await frag('Wolpi, wer spielt gerade?',G)).a.split(':')[0],'stand');
    r=await frag('Wolpi, wie viele Spiele gab es in den letzten 7 Tagen?',G);wahr(r.a==='statistik:in den letzten 7 Tagen'&&r.text.includes('1 beendete Partie in den letzten 7 Tagen'),r.a+' '+r.text);gleich((await frag('Wolpi, Statistik',G)).a,'statistik')});
    for(const q of ['Der arme Wolpi! Ich hatte kurz Weihnachtsfeier und er wird sofort misshandelt. Geht\'s wieder Wolpi?','Wolpi, geht es dir besser?'])wahr((r=>r.a==='trost'&&aus(r.text,'trost'))(await frag(q,G)),q);
    for(const q of ['Wolpi was ist die stärkste Einheit?','Wolpi, was kostet ein Seraph?','Wolpi, welche Einheit ist die schnellste?']){const r=await frag(q,G);wahr(r.a==='wissen'&&!/Helge/.test(r.text),q+': '+r.a)}
    gleich((await frag('Wolpi, wer ist der Beste?',G)).a,'bester')}finally{n.ende()}});
console.log('\n'+ok+' grün, '+rot+' rot');process.exit(rot?1:0);
