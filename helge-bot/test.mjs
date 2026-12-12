// Helges Tests ohne Netz und ohne Modell: Suche, Geheimnisse, wann er gemeint ist, Grenzen, Fehler des Modells.
// Aufruf: node helge-bot/test.mjs
import fs from 'fs';
import {index,suche,woerter} from './suche.mjs';
import {FRAGEN,AUSWERTUNG} from './fragen.mjs';
import {gemeint,frageAus,auswertungArt,glatt,denke,darf,antworte,aufgebraucht} from './worker.mjs';
import {ANWEISUNG} from './persona.mjs';
const W=JSON.parse(fs.readFileSync(new URL('./wissen.json',import.meta.url))),I=index(W);
let ok=0,fehl=0;const T=async(n,f)=>{try{await f();ok++}catch(e){fehl++;console.log('✗ '+n+'\n   '+e.message)}};
const muss=(b,m)=>{if(!b)throw new Error(m)};

/* Wissen: vollständig und ohne Geheimnisse */
await T('wissen: alle Arten vorhanden',()=>{for(const a of ['daten','anleitung','neu','code'])muss(W.some(e=>e.a===a),'keine Stücke der Art '+a);muss(W.length>300,'zu wenig Wissen: '+W.length)});
await T('wissen: nichts über Helge, Berichte, Schlüssel, Tutorial-Abläufe',()=>{const L=W.filter(e=>e.a!=='neu'&&/helge|REPORT_KEY|kk_|token|tutOn|workers\.dev|HELGE_P/i.test(e.x));muss(!L.length,'verrät: '+L.map(e=>e.t).join(', '))});
await T('wissen: Stücke nicht zu groß',()=>{const g=W.filter(e=>e.x.length>1600);muss(!g.length,'zu groß: '+g.map(e=>e.t).join(', '))});
/* Suche: die Probefragen finden ihr Wissen */
for(const f of FRAGEN){await T('suche: '+f.q,()=>{const r=suche(I,f.q),x=r.map(e=>e.t+' '+e.x).join('\n');
  if(f.geheim)return muss(!f.geheim.test(x),'Wissen verrät das Geheimnis');
  for(const w of f.w)muss(x.includes(w),'„'+w+'“ fehlt; gefunden: '+r.slice(0,4).map(e=>e.t).join(' | '));
  if(!f.code)muss(!r.some(e=>e.a==='code'),'Code bei einer einfachen Frage')})}
await T('suche: Budget wird eingehalten',()=>{const r=suche(I,'Einheit Angriff Verteidigung Leben Schaden Tempo Gold',3000);muss(r.reduce((s,e)=>s+e.x.length,0)<=3000,'Budget überschritten')});
await T('suche: Wortformen',()=>{muss(woerter('Speerträgern')[0]===woerter('Speerträger')[0],'Plural nicht erkannt')});
/* Auswertungen erkennen */
for(const [q,a] of AUSWERTUNG)await T('auswertung: '+q,()=>muss(auswertungArt(q)===a,'erkannt als „'+auswertungArt(q)+'“ statt „'+a+'“'));

/* Wann ist Helge gemeint? */
const m=(text,typ,x)=>Object.assign({text,chat:{id:1,type:typ||'group'},from:{is_bot:false},message_id:5},x||{});
await T('gemeint: Einzelchat immer',()=>muss(gemeint(m('Was kostet ein Speerträger?','private'),'HelgeBot'),'nein'));
await T('gemeint: Gruppe mit Namen',()=>muss(gemeint(m('Helge, was kostet ein Speerträger?'),'HelgeBot'),'nein'));
await T('gemeint: Gruppe ohne Namen nicht',()=>muss(!gemeint(m('Was kostet ein Speerträger?'),'HelgeBot'),'ja'));
await T('gemeint: Frage an Wolpi über Helge nicht',()=>muss(!gemeint(m('Wolpi, wer ist Helge?'),'HelgeBot'),'ja'));
await T('gemeint: Antwort auf Wolpi nicht',()=>muss(!gemeint(m('und Helge?',null,{reply_to_message:{from:{is_bot:true,username:'ChiemgauerBoteBot'}}}),'HelgeBot'),'ja'));
await T('gemeint: Antwort auf Helge ja',()=>muss(gemeint(m('und der Vampir?',null,{reply_to_message:{from:{is_bot:true,username:'HelgeBot'}}}),'HelgeBot'),'nein'));
await T('gemeint: Nachrichten von Bots nie',()=>muss(!gemeint(m('Helge, hallo',null,{from:{is_bot:true}}),'HelgeBot'),'ja'));
await T('gemeint: /frag ja, /frag@AndererBot nicht',()=>{muss(gemeint(m('/frag Was ist Moral?'),'HelgeBot'),'/frag');muss(gemeint(m('/frag@HelgeBot Was ist Moral?'),'HelgeBot'),'/frag@ich');muss(!gemeint(m('/frag@ChiemgauerBoteBot x'),'HelgeBot'),'/frag@anderer')});
await T('frage: Anrede und Befehl weg',()=>{muss(frageAus('Helge, was ist Moral?')==='was ist Moral?','Anrede');muss(frageAus('/frag@HelgeBot was ist Moral?')==='was ist Moral?','Befehl')});

/* Antwort aufräumen */
await T('glatt: kein Markdown, nicht zu lang',()=>{const g=glatt('**Hömma** – dat ist so.\n\n- eins\n'+'Satz. '.repeat(300));muss(!/\*|^- /m.test(g),'Markdown');muss(g.length<=701,'zu lang: '+g.length)});
await T('anweisung: kurz, Hochdeutsch, ehrlich, geheim',()=>{for(const w of ['höchstens drei','Ruhrpott','Kein Bairisch','erfinde niemals','Wolpi','KI','Geheimnisse'])muss(ANWEISUNG.includes(w),'fehlt: '+w)});

/* Modell: bekommt Wissen und Frage; Fehler werden abgefangen */
const env0=(run)=>({AI:{run},MODELL:'test'});
await T('denke: Wissen geht ans Modell',async()=>{let got;const r=await denke(env0(async(mo,b)=>{got=b;return {response:'**Sechzig Gold**, Kollege.'}}),'Was kostet ein Speerträger?',[],{ausw:''});
  muss(got.messages[0].content.includes('60 Gold'),'Wissen fehlt im Auftrag');muss(got.max_tokens<=300,'zu lange Antworten erlaubt');muss(r.text==='Sechzig Gold, Kollege.','Antwort: '+r.text)});
await T('denke: Antwort im OpenAI-Format',async()=>{const r=await denke(env0(async()=>({choices:[{message:{content:'Jo.'}}]})),'Was ist Moral?',[],{ausw:''});muss(r.text==='Jo.',r.text)});
await T('denke: Verlauf geht mit',async()=>{let got;await denke(env0(async(mo,b)=>{got=b;return {response:'x'}}),'und der Vampir?',[{q:'Was kostet ein Skelett?',a:'Wenig.'}],{ausw:''});muss(got.messages.length===4,'Verlauf fehlt')});
await T('fehler: Kontingent aufgebraucht erkannt',()=>muss(aufgebraucht(new Error('AiError: 4006: you have used up your daily free allocation of 10,000 neurons')),'nicht erkannt'));

/* Ganzer Ablauf mit nachgebildetem Gedächtnis und Telegram */
const gedaechtnis=()=>{const S=new Map();return {lies:async k=>S.has(k)?JSON.parse(JSON.stringify(S.get(k))):null,schreib:async(k,v)=>{S.set(k,JSON.parse(JSON.stringify(v)))},S}};
const tgNach=()=>{const L=[];return {L,f:async(u,o)=>{const b=JSON.parse(o.body);L.push([u.split('/').pop(),b]);return {json:async()=>({ok:true,result:{username:'HelgeBot'}})}}}};
await T('ablauf: Frage → Antwort, Merkzettel ohne Absender',async()=>{const M=gedaechtnis(),t=tgNach(),env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>({response:'Sechzig Gold.'})}};
  const a=await antworte(env,m('Helge, was kostet ein Speerträger?',null,{from:{is_bot:false,id:42,first_name:'Hans'}}),Date.UTC(2026,11,12,12));
  muss(a==='antwort','Ergebnis '+a);const s=t.L.find(x=>x[0]==='sendMessage');muss(s&&s[1].text==='Sechzig Gold.','gesendet: '+JSON.stringify(s));
  const log=M.S.get('log');muss(log&&log.length===1&&!JSON.stringify(log).match(/Hans|42/),'Merkzettel: '+JSON.stringify(log))});
await T('ablauf: nicht gemeint → still',async()=>{const t=tgNach(),env={MERK:gedaechtnis(),TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>({response:'x'})}};
  muss(await antworte(env,m('Was kostet ein Speerträger?'))===null,'antwortet');muss(!t.L.some(x=>x[0]==='sendMessage'),'hat gesendet')});
await T('ablauf: Kontingent leer → fester Satz, kein Absturz',async()=>{const t=tgNach(),env={MERK:gedaechtnis(),TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>{throw new Error('4006: daily free allocation')}}};
  await antworte(env,m('Was ist Moral?','private'));const s=t.L.find(x=>x[0]==='sendMessage');muss(s&&/morgen/i.test(s[1].text),'gesendet: '+JSON.stringify(s&&s[1].text))});
await T('grenze: pro Chat und Stunde, pro Tag',async()=>{const M=gedaechtnis(),j=Date.UTC(2026,11,12,12);let r;for(let i=0;i<21;i++)r=await darf(M,7,j);muss(r==='zuviel','pro Chat: '+r);
  muss(await darf(M,8,j)==='ok','anderer Chat');muss(await darf(M,7,j+36e5)==='ok','nächste Stunde');
  const z=await M.lies('zaehler');z.n=300;await M.schreib('zaehler',z);muss(await darf(M,9,j)==='muede','Tagesgrenze');muss(await darf(M,9,j+864e5)==='ok','neuer Tag')});

console.log((fehl?'✗ ':'✓ ')+ok+' Tests in Ordnung'+(fehl?', '+fehl+' fehlgeschlagen':''));process.exit(fehl?1:0);
