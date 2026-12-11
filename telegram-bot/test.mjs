#!/usr/bin/env node
// Tests für Wolpi (ohne Netz, ohne Telegram): node telegram-bot/test.mjs
// Prüft Aufbau und Regeln des Berichts, die Auswahl der letzten Partie und den Worker mit nachgebildetem Telegram und Online-Server.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
import {bericht,geraet} from './analyse.mjs';import {kandidaten,zusatz,artVon} from './auswahl.mjs';
import worker,{hakenGeheimnis,artAus} from './worker.mjs';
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
const KOEPFE=['🗞️ Wolpis Spielbericht','🏁 Kurz und knapp','📈 Verlauf der Truppenstärke','🏰 Land und Geld','⚔️ Kämpfe','🦸 Helden','📜 Schlüsselmomente','🥨 Wolpis Urteil','💡 Tipps'];
const sauber=b=>{for(const t of b.teile){wahr(t.length<=4096,'Nachricht zu lang: '+t.length);wahr(!/undefined|NaN|\[object/.test(t),'Platzhalter im Text: '+(t.match(/.{0,40}(undefined|NaN|\[object).{0,20}/)||[])[0]);
  for(const tag of ['b','i','code','blockquote'])gleich((t.match(new RegExp('<'+tag+'( expandable)?>','g'))||[]).length,(t.match(new RegExp('</'+tag+'>','g'))||[]).length,'Auszeichnung <'+tag+'> nicht geschlossen:');
  wahr(!/<(?!\/?(b|i|code|blockquote)>|blockquote expandable>)/.test(t),'fremde Auszeichnung im Text (Namen müssen maskiert sein)')}};

await T('Bericht: immer gleicher Aufbau in fester Reihenfolge',()=>{const t=bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}}).teile.join('\n');let i=-1;for(const k of KOEPFE){const j=t.indexOf('<b>'+k);wahr(j>i,'Abschnitt fehlt oder steht falsch: '+k);i=j}});
await T('Bericht: sauberes Telegram-HTML, Namen maskiert, keine Platzhalter',()=>{for(const art of ['solo','online','kampagne','tutorial']){const s=stand(art==='kampagne'?{camp:{c:'maibaum',m:0,done:['holz'],goal:[],why:'Ziel erreicht: holz'}}:art==='tutorial'?{camp:{c:'tut',m:0,done:['holz','truhe'],goal:[]}}:{});
  const b=bericht({meta:art==='online'?{online:'x1'}:meta(s.camp?{camp:s.camp.c+':0',why:s.camp.why}:{}),st:s,D,extra:{art,online:{created:1,updated:9e6,devs:{0:{dev:'android',m:'Pixel 8',os:'Android 10',app:true}}},zeit:[{kind:'start',t:1796932000000},{kind:'camp:holz',t:1796932100000}],versuche:2,vergleich:[10,14,20]}});sauber(b);wahr(b.teile.join('').includes('Heinz &lt;b&gt;vom&lt;/b&gt; Stein'),'Name nicht maskiert ('+art+')')}});
await T('Bericht: Kampagne und Tutorial nennen weder Fraktion noch Schwierigkeit',()=>{for(const c of ['maibaum','tut']){const t=bericht({meta:meta({camp:c+':0'}),st:stand({camp:{c,m:0,done:[],goal:[]}}),D,extra:{}}).teile.join('\n');
  for(const w of ['Königreich','Grabesbund','Horde','schwer','leicht','brutal','kingdom','stronghold','covenant','Stufe schwerer'])wahr(!t.includes(w),c+': „'+w+'“ steht im Bericht')}
  const frei=bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}}).teile.join('\n');wahr(frei.includes('Königreich')&&frei.includes('Horde')&&frei.includes('(schwer)'),'freies Spiel nennt Fraktion und Stufe');wahr(!/kingdom|stronghold/.test(frei),'interne Schlüssel im Text')});
await T('Bericht: Zahlen stimmen (Sieger, Kämpfe, Wendepunkt, Tipp)',()=>{const b=bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}}),t=b.teile.join('\n');
  wahr(t.includes('🏁 <b>Juli</b> gewinnt an Tag 12'),'Sieger');wahr(t.indexOf('🏁 Kurz und knapp')<t.indexOf('<blockquote expandable>'),'Kurzfassung steht vor den Einzelheiten');wahr((t.match(/<blockquote expandable>/g)||[]).length>=5,'Einzelheiten sind aufklappbar');wahr(t.includes('2 gewonnen, 1 verloren')&&t.includes('⚔️ Juli: 2 Siege, 1 Niederlage'),'Bilanz aus dem Kampfprotokoll');wahr(t.includes('ab Tag 5 lag Juli durchgehend vorn')&&t.includes('📍 Wendepunkt an Tag 5'),'Wendepunkt');
  wahr(t.includes('30× Höhlenbär'),'Einheitenname aus dem Spiel');wahr(/💡 Vor dem Angriff die Stärke vergleichen: 1 Kampf ging/.test(t),'ernster Tipp nennt den verlorenen Angriff');wahr(t.includes('🤪 Und von mir:'),'doofer Tipp');gleich(b.sticker,'gut-gespielt')});
await T('Bericht: Zieltexte ohne Platzhalter, verlorenes Kapitel heißt nicht „geschafft“',()=>{const t=bericht({meta:meta({camp:'maibaum:3',win:1,why:'Zeitlimit'}),st:stand({camp:{c:'maibaum',m:3,done:[],goal:['wipfel','felln'],why:'Zeitlimit'}}),D,extra:{versuche:3}}).teile.join('\n');
  wahr(t.includes('Erbeute die Wipfel')&&t.includes('in der Frist auf den Hochfelln'),'Zieltext');wahr(!/[{}…]/.test(t.slice(t.indexOf('🎯'),t.indexOf('🥨 Wolpis Urteil'))),'Platzhalter im Ziel');wahr(t.includes('Anlauf Nr. 3 – noch nicht geschafft')&&!t.includes('Geschafft im'),'Anlauf nach Niederlage')});
await T('Bericht: eine Nachricht je Abschnitt, jede beginnt mit ihrer Überschrift',()=>{const b=bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}});gleich(b.teile.length,KOEPFE.length);b.teile.forEach((t,i)=>wahr(t.startsWith('<b>'+KOEPFE[i]),'Nachricht '+i+': '+t.slice(0,40)))});
await T('Bericht: gleiche Partie ergibt immer denselben Text, Niederlage einen anderen Sticker',()=>{const a=bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}}),b=bericht({meta:meta(),st:stand(),D,extra:{art:'solo'}});gleich(a.teile,b.teile);
  gleich(bericht({meta:meta({win:1}),st:stand(),D,extra:{art:'solo'}}).sticker,'oh-mei')});
await T('Bericht: alter oder karger Stand (ohne Verlauf, Protokoll, Ereignisse) geht nicht kaputt',()=>{sauber(bericht({meta:{},st:{players:[{name:'A',ai:false}],heroes:[],objs:[]},D,extra:{}}));sauber(bericht({meta:meta(),st:stand({blog:undefined,evlog:undefined,histO:undefined,labels:undefined}),D:undefined,extra:undefined}))});
await T('Gerät: kleines, mittleres, großes iPhone, Android mit Modell',()=>{gleich(geraet({dev:'ios',os:'iOS 16.7',scr:'375x812@3',app:false}),'kleines iPhone (iOS 16.7), im Browser');gleich(geraet({dev:'ios',scr:'393x852@3',app:true}),'mittleres iPhone, als App');
  gleich(geraet({dev:'ios',os:'iOS 18.4',scr:'414x896@2',app:true}),'großes iPhone (iOS 18.4), als App');gleich(geraet({dev:'android',m:'SM-G998B',os:'Android 10',app:true}),'SM-G998B (Android 10), als App');gleich(geraet({}),'')});

/* Berichtsliste wie vom Online-Server */
const R=(id,t,m)=>({id,token:'tok'+id,t,meta:Object.assign({kind:'ende',win:0,day:5,gid:'g'+id},m)});
const LISTE=[R('solo1',900,{}),R('camp1',800,{camp:'maibaum:1',uid:'u1'}),R('tut1',700,{camp:'tut:0'}),R('on1',600,{kind:'online',online:'on1'}),R('campAlt',500,{camp:'maibaum:1',uid:'u1',win:1}),R('campAb',400,{camp:'maibaum:1',uid:'u1',kind:'abort'}),R('campVor',300,{camp:'maibaum:1',uid:'u1'}),R('start1',100,{kind:'start',gid:'gcamp1'})];
await T('Auswahl: Art erkennen, Einzelspiele nur auf Wunsch, laufende Meldungen zählen nicht',()=>{gleich(LISTE.map(r=>artVon(r.meta)).slice(0,4),['solo','kampagne','tutorial','online']);
  gleich(kandidaten(LISTE,'').map(c=>c.r.id),['camp1','tut1','on1','campAlt','campVor']);gleich(kandidaten(LISTE,'solo').map(c=>c.r.id),['solo1']);gleich(kandidaten(LISTE,'tutorial').map(c=>c.r.id),['tut1']);gleich(kandidaten(LISTE,'online').map(c=>c.r.id),['on1'])});
await T('Auswahl: Anläufe seit dem letzten Sieg, Vergleichstage, Zeitachse',()=>{const z=zusatz(LISTE,LISTE[1],null);gleich(z.versuche,3,'Anläufe:');gleich(z.vergleich,[5],'Vergleich:');gleich(z.zeit.map(x=>x.kind),['ende','start'])});
await T('Befehl: Art aus dem Text',()=>{gleich([artAus('online'),artAus('die letzte Kampagne'),artAus('Tutorial bitte'),artAus('solo'),artAus(''),artAus(undefined)],['online','kampagne','tutorial','solo','','']);});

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
await T('Worker: /analyse nimmt die zuletzt beendete Partie (Online-Ende zählt, nicht das Anlegen), schickt HTML und Sticker',async()=>{const n=netz(SPIELE);try{gleich((await ruf('/analyse')).status,200);
  const s=n.tgRufe.filter(r=>r[0]==='sendMessage');wahr(s.length>=1,'keine Nachricht');wahr(s[0][1].text.includes('<b>Online-Partie</b>'),'falsche Partie: '+s[0][1].text.slice(0,80));gleich(s[0][1].parse_mode,'HTML');gleich(s[0][1].chat_id,7);gleich(s.map(x=>x[1].disable_notification),s.map((x,i)=>i>0),'nur die erste Nachricht klingelt:');
  gleich(n.tgRufe.filter(r=>r[0]==='sendSticker').map(r=>r[1].sticker),['st7'],'Sticker gut-gespielt:')}finally{n.ende()}});
await T('Worker: Art wählbar, auch als Befehl in der Gruppe mit Bot-Namen; Einzelspiel nur auf Wunsch',async()=>{const n=netz(SPIELE);try{
  for(const [t,w] of [['/analyse kampagne','Kampagne „Die Maibäume des Schicksals“, Kapitel 2'],['/analyse@ChiemgauerBoteBot tutorial','Tutorial'],['/analyse solo','Einzelspiel'],['Analysiere das letzte Online-Spiel','Online-Partie']]){n.tgRufe.length=0;await ruf(t,undefined,t.includes('@')?{id:-5,type:'group'}:{id:7,type:'private'});
    const s=n.tgRufe.filter(r=>r[0]==='sendMessage');wahr(s.length&&s[0][1].text.includes('<b>'+w),t+' → '+(s[0]?s[0][1].text.slice(0,90):'nichts'))}}finally{n.ende()}});
await T('Worker: Hilfe, unbekannter Text, Gruppe ohne Befehl, kein Treffer, Server weg',async()=>{let n=netz(SPIELE);try{await ruf('/hilfe');wahr(n.tgRufe[0][1].text.includes('/analyse kampagne'),'Hilfe');n.tgRufe.length=0;
  await ruf('servus');wahr(n.tgRufe[0][1].text.includes('nicht verstanden'),'unbekannt');n.tgRufe.length=0;await ruf('analysiere das letzte Spiel',undefined,{id:-5,type:'group'});gleich(n.tgRufe.length,0,'Gruppe ohne Befehl bleibt still:')}finally{n.ende()}
  n=netz({});try{await ruf('/analyse');wahr(n.tgRufe.some(r=>r[0]==='sendMessage'&&r[1].text.includes('nichts im Archiv')),'kein Treffer')}finally{n.ende()}
  n=netz(SPIELE);try{const e=Object.assign({},ENV,{REPORT_KEY:'falsch'});await worker.fetch(new Request('https://bot.test/tg',{method:'POST',headers:{'x-telegram-bot-api-secret-token':await hakenGeheimnis(e.TELEGRAM_BOT_TOKEN)},body:JSON.stringify({message:{chat:{id:7,type:'private'},text:'/analyse'}})}),e,null);
    wahr(n.tgRufe.some(r=>r[0]==='sendMessage'&&r[1].text.includes('Schublade')),'Fehlermeldung')}finally{n.ende()}});
await T('Worker: Schlüssel stehen in keiner Antwort an den Aufrufer',async()=>{const r=await worker.fetch(new Request('https://bot.test/'),ENV,null),t=await r.text();wahr(t.includes('im Dienst')&&!t.includes('123:abc')&&!t.includes('geheim'),t)});
console.log('\n'+ok+' grün, '+rot+' rot');process.exit(rot?1:0);
