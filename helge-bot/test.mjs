// Helges Tests ohne Netz und ohne Modell: Suche, Geheimnisse, wann er gemeint ist, Grenzen, Fehler des Modells.
// Aufruf: node helge-bot/test.mjs
import fs from 'fs';
import {index,suche,woerter,vermutet} from './suche.mjs';
import {SYN} from './synonyme.mjs';
import {FRAGEN} from './fragen.mjs';
import {gemeint,frageAus,glatt,denke,darf,antworte,aufgebraucht,frageWolpi,WOLPI_JA,MIT_ZEIT} from './worker.mjs';
import {ANWEISUNG} from './persona.mjs';
const W=JSON.parse(fs.readFileSync(new URL('./wissen.json',import.meta.url))),I=index(W);
let ok=0,fehl=0;const T=async(n,f)=>{try{await f();ok++}catch(e){fehl++;console.log('✗ '+n+'\n   '+e.message)}};
const muss=(b,m)=>{if(!b)throw new Error(m)};

/* Wissen: vollständig und ohne Geheimnisse */
await T('wissen: alle Arten vorhanden',()=>{for(const a of ['daten','anleitung','neu','code','regel'])muss(W.some(e=>e.a===a),'keine Stücke der Art '+a);muss(W.length>300,'zu wenig Wissen: '+W.length)});
await T('wissen: keine Helge-Chance, Berichte, Schlüssel, Tutorial-Abläufe',()=>{const L=W.filter(e=>/HELGE_P|0[,.]5 ?%|0\.005|Tavernenplatz|REPORT_KEY|kk_|token|tutOn|workers\.dev/i.test(e.x.replace('https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev/b','')) /* das öffentliche Archiv darf er nennen */||e.a==='code'&&/helge/i.test(e.x));muss(!L.length,'verrät: '+L.map(e=>e.t).join(', '))});
await T('wissen: Rohstoffe heißen wie im Spiel (Salz, nicht Kristall)',()=>{const e=W.find(e=>e.t==='Einheit Erzengel');muss(/Salz/.test(e.x)&&!W.some(e=>/^Einheit /.test(e.t)&&/Kristall/.test(e.x)),'Kristall: '+e.x)});
await T('wissen: Helge kennt sich (Taverne, selten)',()=>{const e=W.find(e=>e.t.startsWith('Helge, der geheime Gast'));muss(e&&/Taverne/.test(e.x)&&/selten/.test(e.x),'fehlt')});
await T('wissen: Grundwissen da, kompakt, mit allen Einheiten',()=>{const g=W.find(e=>e.a==='grund');muss(g,'fehlt');muss(g.x.length<9500,'zu lang: '+g.x.length);for(const n of ['Seraph','Bergriese','nicht kaufbar','Grabesbund'])muss(g.x.includes(n),n+' fehlt')});
await T('denke: Grundwissen bei jeder Frage dabei',async()=>{let got;await denke({AI:{run:async(m,b)=>{got=b;return {response:'x'}}}},'Hallo',[]);muss(got.messages[0].content.includes('GRUNDWISSEN')&&got.messages[0].content.includes('Bergriese'),'fehlt')});
await T('denke: heutiges Datum, eigene Neuerungen und Datum der Spiel-Neuerungen',async()=>{let got;await denke({AI:{run:async(m,b)=>{got=b;return {response:'x'}}}},'Was ist neu?',[],{jetzt:Date.UTC(2026,11,12,10)});const c=got.messages[0].content;muss(/HEUTE ist der Samstag, 12\.12\.2026/.test(c),'Datum fehlt');muss(c.includes('DEINE NEUERUNGEN'),'eigene Neuerungen fehlen');muss(/Nr\. 1\d\d \(am \d+\.12\.2026\)/.test(c),'Datum der Neuerung fehlt')/* irgendeine der neuesten – eine feste Nummer rutschte mit neuen Einträgen aus der Liste */});
await T('denke: „Wie stark ist der?“ nach mehreren Namen meint die zuerst genannte Einheit',async()=>{let got;await denke({AI:{run:async(m,b)=>{got=b;return {response:'x'}}}},'Wie stark ist der?',[{q:'Was ist die stärkste Einheit?',a:'Kaufbar: Erzengel, Urbehemoth und Geisterdrache. Bosse: Bergriese.'}]);muss(got.messages[got.messages.length-1].content.includes('gemeint ist wohl: Erzengel'),'nicht aufgelöst')});
await T('wissen: nichts über die noch versteckten Bergelfen (beim Freigeben der Kampagne 2 diesen Test streichen)',()=>{const g=W.filter(e=>/bergelf|zirbensch|rabenschwarm|sternkammer|bergkönig|untersberger marmor/i.test(e.t+e.x));muss(!g.length,g.map(e=>e.t).join(', '))});
await T('wissen: Stücke nicht zu groß',()=>{const g=W.filter(e=>e.a!=='grund'&&e.x.length>1600);muss(!g.length,'zu groß: '+g.map(e=>e.t).join(', '))});
/* Suche: die Probefragen finden ihr Wissen */
for(const f of FRAGEN){await T('suche: '+f.q,()=>{const r=suche(I,f.q),x=r.map(e=>e.t+' '+e.x).join('\n');
  if(f.geheim)muss(!f.geheim.test(x),'Wissen verrät das Geheimnis');
  for(const w of f.w||[])muss(x.includes(w),'„'+w+'“ fehlt; gefunden: '+r.slice(0,4).map(e=>e.t).join(' | '));
  if(!f.code)muss(!r.some(e=>e.a==='code'),'Code bei einer einfachen Frage')})}
await T('suche: Budget wird eingehalten',()=>{const r=suche(I,'Einheit Angriff Verteidigung Leben Schaden Tempo Gold',3000);muss(r.reduce((s,e)=>s+e.x.length,0)<=3000,'Budget überschritten')});
await T('suche: Wortformen',()=>{muss(woerter('Speerträgern')[0]===woerter('Speerträger')[0],'Plural nicht erkannt')});
/* Wolpi als Rechenknecht: seine Antwort wird abgefangen, nicht gesendet; Geplauder zählt nicht */
const leerServer={fetch:async u=>new Response(JSON.stringify(/reports/.test(u)?{reports:[]}:null),{status:/reports/.test(u)?200:404})};
await T('wolpi: Bericht-Frage liefert Wolpis Text',async()=>{const t=await frageWolpi({SPIEL:leerServer,REPORT_KEY:'k'},null,1,'Wie war das letzte Spiel?');muss(t.length>10&&!/</.test(t),'Text: '+t)});
await T('wolpi: Geplauder und Unverstandenes zählen nicht',async()=>{for(const q of ['Erzähl mir einen Witz','Was kostet ein Speerträger?','Wer bist du?'])muss(await frageWolpi({SPIEL:leerServer,REPORT_KEY:'k'},null,1,q)==='','„'+q+'“ geht an Wolpi')});
await T('wolpi: Links bleiben erhalten',async()=>{const t=await frageWolpi({SPIEL:leerServer,REPORT_KEY:'k'},null,1,'Wo sind alle Berichte?');muss(/https:\/\/\S+\/b/.test(t),'Link fehlt: '+t)});
await T('wolpi: Aktionen mit Inhalt',()=>{for(const a of ['analyse','stand','gespielt:heute','marke:schnell','neues','statistik'])muss(WOLPI_JA.test(a),a);for(const a of ['unklar','witz','plauder:gruss','selbst:tier','ki','geheim','wasgeht'])muss(!WOLPI_JA.test(a),a)});
await T('wolpi: Bericht nur bei Fragen nach einer Partie',async()=>{muss(await frageWolpi({SPIEL:leerServer,REPORT_KEY:'k'},null,1,'Was macht die Einheiten stärker?')==='','Bericht bei „stärker“')});

/* Wann ist Helge gemeint? */
const m=(text,typ,x)=>Object.assign({text,chat:{id:1,type:typ||'group'},from:{is_bot:false},message_id:5},x||{});
await T('gemeint: Einzelchat immer',()=>muss(gemeint(m('Was kostet ein Speerträger?','private'),'HelgeBot'),'nein'));
await T('gemeint: Gruppe mit Namen',()=>muss(gemeint(m('Helge, was kostet ein Speerträger?'),'HelgeBot'),'nein'));
await T('gemeint: Gruppe ohne Namen nicht',()=>muss(!gemeint(m('Was kostet ein Speerträger?'),'HelgeBot'),'ja'));
await T('gemeint: Frage an Wolpi über Helge nicht',()=>muss(!gemeint(m('Wolpi, wer ist Helge?'),'HelgeBot'),'ja'));
await T('gemeint: Antwort auf Wolpi nicht',()=>muss(!gemeint(m('und Helge?',null,{reply_to_message:{from:{is_bot:true,username:'ChiemgauerBoteBot'}}}),'HelgeBot'),'ja'));
await T('gemeint: Antwort auf Helge ja',()=>muss(gemeint(m('und der Vampir?',null,{reply_to_message:{from:{is_bot:true,username:'HelgeBot'}}}),'HelgeBot'),'nein'));
await T('gemeint: Nachrichten von Bots nie',()=>muss(!gemeint(m('Helge, hallo',null,{from:{is_bot:true}}),'HelgeBot'),'ja'));
await T('gemeint: /helge ja, /helge@AndererBot nicht, /frag nicht',()=>{muss(gemeint(m('/helge Was ist Moral?'),'HelgeBot'),'/helge');muss(gemeint(m('/helge@HelgeBot Was ist Moral?'),'HelgeBot'),'/helge@ich');muss(!gemeint(m('/helge@ChiemgauerBoteBot x'),'HelgeBot'),'/helge@anderer');muss(!gemeint(m('/frag Was ist Moral?'),'HelgeBot'),'/frag')});
await T('frage: Anrede und Befehl weg',()=>{muss(frageAus('Helge, was ist Moral?')==='was ist Moral?','Anrede');muss(frageAus('/helge@HelgeBot was ist Moral?')==='was ist Moral?','Befehl')});

/* Antwort aufräumen */
await T('glatt: kein Markdown, nicht zu lang',()=>{const g=glatt('**Hömma** – dat ist so.\n\n- eins\n'+'Satz. '.repeat(300));muss(!/\*|^- /m.test(g),'Markdown');muss(g.length<=501,'zu lang: '+g.length)});
await T('anweisung: kurz, Hochdeutsch, ehrlich, geheim',()=>{for(const w of ['Halbsatz','zwei bis drei','Jau','kein Dialekt','Anrede','erfinde niemals','Wolpi','KI','Geheimnisse','Rückfragen','selten'])muss(ANWEISUNG.includes(w),'fehlt: '+w)});

/* Modell: bekommt Wissen und Frage; Fehler werden abgefangen */
const env0=(run)=>({AI:{run},MODELL:'test'});
await T('denke: Wissen geht ans Modell',async()=>{let got;const r=await denke(env0(async(mo,b)=>{got=b;return {response:'**Sechzig Gold**, Kollege.'}}),'Was kostet ein Speerträger?',[]);
  muss(got.messages[0].content.includes('60 Gold'),'Wissen fehlt im Auftrag');muss(got.max_tokens<=220,'zu lange Antworten erlaubt');muss(got.chat_template_kwargs&&got.chat_template_kwargs.enable_thinking===false,'Modell denkt erst nach (kostet)');muss(r.text==='Sechzig Gold, Kollege.','Antwort: '+r.text)});
await T('denke: Antwort im OpenAI-Format',async()=>{const r=await denke(env0(async()=>({choices:[{message:{content:'Jo.'}}]})),'Was ist Moral?',[]);muss(r.text==='Jo.',r.text)});
await T('denke: Verlauf geht mit',async()=>{let got;await denke(env0(async(mo,b)=>{got=b;return {response:'x'}}),'und der Vampir?',[{q:'Was kostet ein Skelett?',a:'Wenig.'}]);muss(got.messages.length===4,'Verlauf fehlt')});
await T('denke: Rückfrage findet Wissen über die eigene Antwort davor',async()=>{let got;await denke(env0(async(mo,b)=>{got=b;return {response:'x'}}),'Wie stark ist der?',[{q:'Was ist die stärkste Einheit?',a:'Der Bergriese ist das dickste Teil.'}]);muss(got.messages[0].content.includes('[Einheit Bergriese]'),'Bergriese fehlt im Wissen')});
await T('wissen: kaufbar oder nicht steht bei jeder Einheit',()=>{const L=W.filter(e=>e.t.startsWith('Einheit ')&&!/Kaufbar in Städten|Nicht kaufbar/.test(e.x));muss(!L.length,'fehlt bei: '+L.map(e=>e.t).join(', '));muss(!/kostet/.test(W.find(e=>e.t==='Einheit Bergriese').x),'Boss mit Preis')});
await T('denke: Rückfrage findet Wissen über die Frage davor',async()=>{let got;await denke(env0(async(mo,b)=>{got=b;return {response:'x'}}),'und wie viel Leben hat der?',[{q:'Was kostet ein Vampir?',a:'Teuer.'}]);muss(got.messages[0].content.includes('[Einheit Vampir]'),'Vampir fehlt im Wissen')});
await T('glatt: angehängte Anrede in Klammern weg',()=>{muss(glatt('Glück bringt doppelten Schaden. 🍀\n(Digger)')==='Glück bringt doppelten Schaden. 🍀','blieb: '+glatt('Glück bringt doppelten Schaden. 🍀\n(Digger)'))});
await T('glatt: höchstens drei Sätze, Links bleiben ganz, Anrede in Klammern mitten im Satz weg',()=>{const g=glatt('Geh auf https://heroes-of-chiemgau.pages.dev, Diggie (Diggie). Zwei. Drei! 🎸 Vier. Fünf.');muss(g==='Geh auf https://heroes-of-chiemgau.pages.dev, Diggie. Zwei. Drei!','blieb: '+g)});
await T('anrede: reihum, jede zweite ohne, alle kommen dran',async()=>{const {anrede,ANREDEN}=await import('./persona.mjs');const L=[...Array(32)].map((_,i)=>anrede(i));
  muss(L.filter(x=>!x).length===16,'ohne Anrede: '+L.filter(x=>!x).length);for(const a of ANREDEN)muss(L.includes(a),a+' fehlt');for(let i=2;i<L.length;i++)muss(!L[i]||L[i]!==L[i-2],'zweimal hintereinander: '+L[i]);
  let got;await denke(env0(async(mo,b)=>{got=b;return {response:'x'}}),'Was ist Moral?',[],{anrede:'Alter'});muss(got.messages.at(-1).content.includes('„Alter“'),'Anrede fehlt im Auftrag')});
await T('fehler: Kontingent aufgebraucht erkannt',()=>muss(aufgebraucht(new Error('AiError: 4006: you have used up your daily free allocation of 10,000 neurons')),'nicht erkannt'));

/* Ganzer Ablauf mit nachgebildetem Gedächtnis und Telegram */
const gedaechtnis=()=>{const S=new Map();return {lies:async k=>S.has(k)?JSON.parse(JSON.stringify(S.get(k))):null,schreib:async(k,v)=>{S.set(k,JSON.parse(JSON.stringify(v)))},vergiss:async k=>{S.delete(k)},S}};
const tgNach=()=>{const L=[];return {L,f:async(u,o)=>{const b=JSON.parse(o.body);L.push([u.split('/').pop(),b]);return {json:async()=>({ok:true,result:{username:'HelgeBot'}})}}}};
await T('ablauf: Frage → Antwort, Merkzettel ohne Absender',async()=>{const M=gedaechtnis(),t=tgNach(),env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>({response:'Sechzig Gold.'})}};
  const a=await antworte(env,m('Helge, was kostet ein Speerträger?',null,{from:{is_bot:false,id:42,first_name:'Hans'}}),Date.UTC(2026,11,12,12));
  muss(a==='antwort','Ergebnis '+a);const s=t.L.find(x=>x[0]==='sendMessage');muss(s&&s[1].text==='Sechzig Gold.','gesendet: '+JSON.stringify(s));
  const log=M.S.get('log');muss(log&&log.length===1&&!JSON.stringify(log).match(/Hans|42/),'Merkzettel: '+JSON.stringify(log))});
await T('ablauf: kurze Nachfrage zu Wolpis Auswertung („Wie schwer war da gestellt?“) geht mit dem Gespräch davor an Wolpi, sonst nicht',async()=>{
  for(const w of [1,0]){const M=gedaechtnis(),t=tgNach(),j=Date.UTC(2026,11,12,12),env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',SPIEL:leerServer,REPORT_KEY:'k',AI:{run:async()=>({response:'Normal.'})}};
    await M.schreib('faden:1',[Object.assign({t:j-6e4,q:'Wie war mein letztes Spiel?',a:'Gewonnen.'},w?{w:1}:{})]);
    await antworte(env,m('Wie schwer war da gestellt?','private'),j);const x=M.S.get('log')[0].x;muss(w?x==='wolpi':x==='','w='+w+': '+x);muss(!w||M.S.get('faden:1').at(-1).w===1,'Wolpi-Antwort nicht gemerkt')}});
await T('witz: Antwort auf Wolpis Witz mit „Helge? …“ geht an Helge, der Witz kommt als Bezug ins Modell; ohne Bezug ein fester Satz ohne Modell',async()=>{
  const W={from:{is_bot:true,username:'ChiemgauerBoteBot',first_name:'Wolpi'},text:'🐰 Treffen sich zwei Skelette. Sagt das eine: „Du siehst schlecht aus.“'};
  muss(gemeint(m('Helge? Erkläre diesen Witz',null,{reply_to_message:W}),'HelgeBot')&&gemeint(m('Helge! Erkläre diesen Witz!',null,{reply_to_message:W}),'HelgeBot'),'Helge nicht gemeint');
  muss(!gemeint(m('Wolpi, noch einer',null,{reply_to_message:W}),'HelgeBot')&&!gemeint(m('Helge?',null,{reply_to_message:W}),'HelgeBot'),'zu viel gemeint');
  let got=null;const M=gedaechtnis(),t=tgNach(),env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async(mo,b)=>{got=b;return {response:'Skelette haben keine Haut.'}}}};
  await antworte(env,m('Helge? Erkläre diesen Witz',null,{reply_to_message:W}),Date.UTC(2026,11,14,8));
  muss(got&&got.messages.at(-1).content.includes('zwei Skelette')&&got.messages.at(-1).content.includes('von Wolpi'),'Witz fehlt im Auftrag');
  got=null;t.L.length=0;await antworte(env,m('Helge, erklär mal den Witz'),Date.UTC(2026,11,14,8));
  muss(got===null,'Modell gefragt');const s=t.L.find(x=>x[0]==='sendMessage');muss(s&&/antworte/i.test(s[1].text),'gesendet: '+JSON.stringify(s&&s[1].text))});
await T('mitlesen: Chat davor im Auftrag; nach einer Antwort drei Nachrichten mithören – „—“ heißt still, sonst Antwort; Wolpi und Antworten an andere nicht',async()=>{
  const M=gedaechtnis(),t=tgNach(),j=Date.UTC(2026,11,14,9);let got=[],antw='Jo.';const env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeBot',AI:{run:async(mo,b)=>{got.push(b.messages.at(-1).content);return {response:antw}}}};
  const G=(text,id,x)=>Object.assign({text,chat:{id:-9,type:'supergroup'},from:{is_bot:false,id:id||1},message_id:Math.floor(Math.random()*1e6)},x||{});
  const gesendet=()=>t.L.filter(x=>x[0]==='sendMessage').length;
  muss(await antworte(env,G('Der Witz von Wolpi war echt flach',2),j)===null,'ohne Fenster nicht gemeint');muss(got.length===0,'Modell ohne Grund gefragt');
  muss(await antworte(env,G('Helge, was meinst du dazu?',1),j+1e3)==='antwort','Antwort');muss(got[0].includes('Person 1: Der Witz von Wolpi war echt flach')&&!/\b2\b: /.test(got[0]),'Chat davor fehlt: '+got[0]);
  antw='—';muss(await antworte(env,G('Was gibts heute zum Essen?',2),j+2e3)==='still','nicht gemeint → still');muss(gesendet()===1,'trotzdem gesendet');muss(got[1].includes('Mitgelesen'),'Hinweis fehlt');
  muss(await antworte(env,G('Wolpi, Analyse',2),j+3e3)===null,'an Wolpi mitgelesen');muss(await antworte(env,G('stimmt',2,{reply_to_message:{from:{is_bot:false,id:3},text:'x'}}),j+3e3)===null,'Antwort an andere mitgelesen');
  antw='Klar, Kollege.';muss(await antworte(env,G('Krass, echt jetzt?',1),j+4e3)==='antwort','Reaktion auf Helge');muss(gesendet()===2,'nicht gesendet');
  antw='—';muss(await antworte(env,G('Ich geh dann mal',2),j+5e3)==='still','Fenster neu nach eigener Antwort');await antworte(env,G('Holst du Brot?',2),j+6e3);await antworte(env,G('Ja mach ich',2),j+7e3);
  const n=got.length;muss(await antworte(env,G('noch was',2),j+8e3)===null&&got.length===n,'nach drei Nachrichten Schluss');
  muss(await antworte(env,G('später',2),j+4e3+MIT_ZEIT+1e3)===null,'nach fünf Minuten Schluss');
  muss(!JSON.stringify(M.S.get('chat:-9')).match(/"v":"?1"?[,}]/),'Kennung roh gespeichert');muss((M.S.get('log')||[]).some(e=>e.x==='mit still'),'still nicht im Merkzettel')});
await T('mitlesen: ungerufen höchstens zweimal hintereinander, dann erst wieder auf Zuruf; „nice“, „ok“, 😂 ohne Modell; „Schnauze“ beendet es',async()=>{
  const M=gedaechtnis(),t=tgNach();let j=Date.UTC(2026,11,22,9),n=0;const env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeBot',AI:{run:async()=>{n++;return {response:'Jo.'}}}},G=(text,id)=>antworte(env,{text,chat:{id:-9,type:'supergroup'},from:{is_bot:false,id:id||1},message_id:1},j+=1e3);
  muss(await G('Helge, wer bist du?')==='antwort');for(const q of ['Eben','Nice','ok','hmmm','😂','Haha','Endlich!'])muss(await G(q)===null,q);muss(n===1,'Modell für Reaktionen gefragt');
  muss(await G('Was redest du da?')==='antwort');muss(await G('Echt jetzt?')==='antwort');muss(await G('Und warum?')===null&&n===3,'dritte Antwort ungerufen');
  muss(await G('Helge, und warum?')==='antwort'&&await G('Echt?')==='antwort','auf Zuruf wieder');muss(await G('Stefan hat einen Schnauzbart')==='antwort'&&await G('Schnauz holding!!')===null&&await G('Was war das?')===null&&n===6,'nach „Schnauze“ still');muss(await G('!???')===null)});
await T('Knecht Rödrecht: nur auf Ansage gemerkt (Nummer statt Kennung), jedes zweite Mal so angesprochen, andere nicht',async()=>{
  const M=gedaechtnis(),t=tgNach();let j=Date.UTC(2026,11,22,9),got='';const env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeBot',AI:{run:async(mo,b)=>{got=b.messages.at(-1).content;return {response:'Jo.'}}}},G=(text,id,x)=>antworte(env,Object.assign({text,chat:{id:-9,type:'supergroup'},from:{is_bot:false,id},message_id:1},x||{}),j+=36e5);
  await G('Helge, kommt Knecht Rödrecht?',5);muss(!M.S.get('knecht')&&!got.includes('Spitzname'),'ohne Ansage gemerkt');await G('Helge, bin ich Knecht Rödrecht?',5);muss(!M.S.get('knecht'),'Frage gemerkt');
  muss(await G('Helge, das ist Knecht Rödrecht',5,{reply_to_message:{from:{is_bot:false,id:4711},text:'Servus'}})==='knecht','Ansage');muss(M.S.get('knecht')&&!JSON.stringify([...M.S]).includes('"4711"')&&M.S.get('knecht')!==4711,'Kennung');
  await G('Helge, was ist Moral?',4711);muss(got.includes('mit „Knecht Rödrecht“ an'),'1: '+got);await G('Helge, was ist Glück?',4711);muss(got.includes('ohne Anrede'),'2');await G('Helge, was ist Glück?',4711);muss(got.includes('mit „Knecht Rödrecht“ an'),'3');
  await G('Helge, was ist Glück?',5);muss(!got.includes('Rödrecht'),'andere Person');await G('Helge, ich bin Knecht Rödrecht',5);await G('Helge, was ist Glück?',5);muss(!got.includes('mit „Knecht'),'Name gekapert');
  const M2=gedaechtnis();env.MERK=M2;muss(await G('Helge, ich bin doch Knecht Rödrecht',7)==='knecht'&&!!M2.S.get('knecht'),'selbst gesagt')});
await T('abwechslung: gleiches Emoji nicht zweimal, Brezen-Noten bleiben, „weiß ich nicht“ reihum; alle Helden im Grundwissen',async()=>{
  const {andresEmoji,WEISSNICHT}=await import('./persona.mjs');muss(andresEmoji('Passt schon. 🦎','Ganz ruhig. 🦎')==='Passt schon.');muss(andresEmoji('Passt. 🤷‍♂️ Ja.','Nö. 🤷‍♂️')==='Passt. Ja.');muss(andresEmoji('Passt. 🎻','Nö. 🦎')==='Passt. 🎻');muss(andresEmoji('Es gab 4,5 🥨 von 5.','Jo. 🥨')==='Es gab 4,5 🥨 von 5.');muss(andresEmoji('🦎','🦎')==='🦎');
  const e=[];for(const nr of [0,1]){let c;await denke(env0(async(mo,b)=>{c=b.messages.at(-1).content;return {response:'x'}}),'Was ist Moral?',[],{nr});e.push(c)}{let c;const env=env0(async(mo,b)=>{c=b.messages.at(-1).content;return {response:'x'}});for(const q of ['Ja fast wie der Krampus auf Acid','Was weißt du schon']){await denke(env,q,[],{nr:0});muss(!c.includes(WEISSNICHT[0])&&c.includes('kontere'),'Spruch als Frage behandelt: '+q)}await denke(env,'was kostet ein vampir',[],{nr:0});muss(!c.includes('kontere'),'Sachfrage als Spruch behandelt')}
  muss(e[0].includes(WEISSNICHT[0])&&e[1].includes(WEISSNICHT[1]),'Vorschlag fehlt');
  const g=W.find(e=>e.a==='grund').x;for(const w of ['Wolferl Mozart – der Werwolf','Sisi','Paracelsus','Heinz vom Stein – '])muss(g.includes(w),w+' fehlt');muss(ANWEISUNG.includes('Rückgrat'),'Rückgrat')});
await T('gedächtnis: Notiz wird abgetrennt, gespeichert und beim nächsten Mal mitgegeben; je Chat; ansehen, vergessen; keine Spielwerte',async()=>{
  const {merkeAus,sauber,passend,vergiss,speichere,lade}=await import('./erinnern.mjs');
  muss(JSON.stringify(merkeAus('Klar, Knabe.\nMERKE: Hugo heißt auch der Eisbär.'))==='{"text":"Klar, Knabe.","merke":["Hugo heißt auch der Eisbär."]}','abtrennen');muss(merkeAus('Jo. MERKE: nichts').merke.length===0&&merkeAus('Jo. **MERKE:** Hugo mag Brezen').merke[0]==='Hugo mag Brezen','Formen');
  for(const x of ['Speerträger kostet 500 Gold','siehe https://x.de','Hugo hat 0171 2345678','nichts'])muss(!sauber(x),x);
  const M=gedaechtnis(),t=tgNach();let j=Date.UTC(2026,11,23,9),c=null,antw='Der Eisbär also. Passt.\nMERKE: Hugo ist der Eisbär.';const env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeBot',AI:{run:async(mo,b)=>{c=b.messages;return {response:antw}}}},G=(text,chat)=>antworte(env,{text,chat:{id:chat||-9,type:(chat||-9)>0?'private':'supergroup'},from:{is_bot:false,id:5},message_id:1},j+=36e5),letzte=()=>t.L.filter(x=>x[0]==='sendMessage').pop()[1].text;
  await G('Helge hör zu\nDer Eisbär ist dasselbe wie Hugo\nVerstehst du das?');muss(letzte()==='Der Eisbär also. Passt.','Notiz sichtbar: '+letzte());muss(c.at(-1).content.includes('Nimm es an')&&!c.at(-1).content.includes('kontere'),'Hinweis fehlt');
  antw='Klar.';await G('Helge, kennst du den Eisbär noch?');muss(c[0].content.includes('– Hugo ist der Eisbär.')&&!c.at(-1).content.includes('Nimm es an'),'nicht mitgegeben');await G('Wer ist der Eisbär?',7);muss(!c[0].content.includes('Hugo ist'),'anderer Chat sieht es');
  await G('Helge, merk dir: Berta trinkt nur Radler');muss((await lade(M,-9)).some(e=>e.x==='Berta trinkt nur Radler'),'Auftrag ohne Notiz');
  c=null;await G('Helge, was hast du dir gemerkt?');muss(c===null&&letzte().includes('Hugo')&&letzte().includes('Radler'),letzte());
  await G('Helge, vergiss es');muss((await lade(M,-9)).length===2,'„vergiss es“ löscht');await G('Helge, vergiss das');muss((await lade(M,-9)).length===1&&!JSON.stringify(await lade(M,-9)).includes('Radler'),'letztes');await G('Helge, vergiss, dass Hugo der Eisbär ist');muss((await lade(M,-9)).length===0,'gezielt');
  await speichere(M,1,['Hugo mag dunkles Bier'],1);await speichere(M,1,['Hugo mag dunkles Bier sehr'],2);muss((await lade(M,1)).length===1,'doppelt');for(let i=0;i<90;i++)await speichere(M,2,['Merkwort'+i+' gehört zu Person'+i],i);const L=await lade(M,2);muss(L.length===60&&passend(L,'Was war mit Merkwort40?').some(x=>x.startsWith('Merkwort40 '))&&passend(L,'x').length<=14,'Auswahl')});
await T('bilder: Wunsch und Name erkannt, erst Bild, dann Spruch; Ausweichwege; keine versteckten Figuren',async()=>{
  const {bildFuer}=await import('./bild.mjs'),B=(await import('./bilder.mjs')).default,n=(q,v)=>{const b=bildFuer(q,v||[],I);return b?b.n:''};
  for(const [q,r] of [['Zeig mir den Vampir','Vampir'],['zeig mal den Vampier','Vampir'],['Wie sieht der Seedrache aus?','Seedrache'],['Kannst du ein Bild vom Jennerwein schicken?','Wildschütz Jennerwein'],['Bild vom Werwolf','Wolferl Mozart'],['Zeig mal ein Bild von dir','Helge'],['Wie siehst du eigentlich aus?','Helge'],['Schick uns ein Foto von David','David'],['zeig mir den Vampirfürst','Vampirfürst'],['Bild von Burghausen','Burghausen'],
    ['Kannst du auch Bilder von Figuren oder so aus dem Spiel hier Posten?',''],['Was kostet ein Vampir?',''],['Zeig mir die Werte vom Vampir',''],['Zeig mir den letzten Bericht von David',''],['Bitte kein Bild vom Vampir',''],['bild dir nichts ein, David',''],['Wie sieht\'s aus, David?',''],['Wie sieht es mit dem Vampir aus?',''],['Das Bild von David ist komisch',''],['Der Vampir ist stark',''],['Wie stark ist der Vampir?',''],['Wer ist David?','']])muss(n(q)===r,q+' → '+n(q));
  muss(n('Zeig mal ein Bild von ihm',[{q:'Was kostet ein Zyklop?',a:'Viel.'}])==='Zyklop','Bezug');muss(B.length>100&&!B.some(b=>/elves|raben|zirbe|gamsbart/i.test(b.p)),'versteckte Bilder');
  const lauf=async(gut)=>{const L=[],M=gedaechtnis();let c;const env={MERK:M,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeBot',TG:async(u,o)=>{const m=u.split('/').pop();L.push([m,JSON.parse(o.body)]);return {json:async()=>({ok:!/^send(Sticker|Photo)$/.test(m)||gut.includes(m)})}},AI:{run:async(mo,b)=>{c=b.messages.at(-1).content;return {response:'Blass, aber hungrig.'}}}};
    await antworte(env,{text:'Helge, zeig mir den Vampir',chat:{id:-9,type:'supergroup'},from:{is_bot:false,id:5},message_id:1},Date.UTC(2026,11,23,15));return {s:L.filter(x=>/^send(?!Chat)/.test(x[0])),c,x:(await M.lies('log'))[0].x}};
  let r=await lauf(['sendSticker']);muss(r.s.map(x=>x[0]).join()==='sendSticker,sendMessage'&&r.s[0][1].sticker==='https://heroes-of-chiemgau.pages.dev/img/einheiten/vamp.webp'&&r.x==='bild:Vampir'&&r.c.includes('Bild von „Vampir“'),JSON.stringify(r));
  r=await lauf(['sendPhoto']);muss(r.s.map(x=>x[0]).join()==='sendSticker,sendPhoto,sendMessage'&&r.x==='bildfoto:Vampir','Foto');r=await lauf([]);muss(r.s.at(-1)[1].text.includes('vamp.webp')&&r.x==='bildfehler:Vampir','Adresse')});
await T('nochmal: altes Gespräch kommt zurück, erst die Sache, dann der Spruch',async()=>{const M=gedaechtnis(),t=tgNach();let c;const env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeBot',AI:{run:async(mo,b)=>{c=b.messages;return {response:'Der Eisbär ist Hugo.'}}}},j=Date.UTC(2026,11,23,13),F=(text,z)=>antworte(env,{text,chat:{id:7,type:'private'},from:{is_bot:false,id:5},message_id:1},j+z*6e4);
  await F('Wer ist der Eisbär?',0);await F('Weißt du das jetzt immernoch?',90);muss(c.some(m=>m.content==='Wer ist der Eisbär?')&&c.at(-1).content.includes('Nenn zuerst die Tatsache'),'altes Gespräch fehlt');await F('Dann sag nochmal',91);muss(c.some(m=>m.content==='Wer ist der Eisbär?')&&c.at(-1).content.includes('Nenn zuerst'),'zweite Nachfrage');
  await F('Was kostet ein Vampir?',200);muss(!c.some(m=>m.content==='Wer ist der Eisbär?')&&!c.at(-1).content.includes('Nenn zuerst'),'zu lange gemerkt')});
await T('ablauf: nicht gemeint → still',async()=>{const t=tgNach(),env={MERK:gedaechtnis(),TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>({response:'x'})}};
  muss(await antworte(env,m('Was kostet ein Speerträger?'))===null,'antwortet');muss(!t.L.some(x=>x[0]==='sendMessage'),'hat gesendet')});
await T('ablauf: Kontingent leer → fester Satz, kein Absturz',async()=>{const t=tgNach(),env={MERK:gedaechtnis(),TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>{throw new Error('4006: daily free allocation')}}};
  await antworte(env,m('Was ist Moral?','private'));const s=t.L.find(x=>x[0]==='sendMessage');muss(s&&/ab \d+ Uhr/i.test(s[1].text)&&/Frage/.test(s[1].text),'gesendet: '+JSON.stringify(s&&s[1].text))});
await T('grenze: pro Chat und Stunde, pro Tag',async()=>{const M=gedaechtnis(),j=Date.UTC(2026,11,12,12);let r;for(let i=0;i<101;i++)r=await darf(M,7,j);muss(r==='zuviel','pro Chat: '+r);
  muss(await darf(M,8,j)==='ok','anderer Chat');muss(await darf(M,7,j+36e5)==='ok','nächste Stunde');
  const z=await M.lies('zaehler');z.n=600;await M.schreib('zaehler',z);muss(await darf(M,9,j)==='muede','Tagesgrenze');
  const t=tgNach();await antworte({MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async()=>({response:'x'})}},m('Was ist Moral?','private'),j);muss(/600 Fragen/.test(t.L.find(x=>x[0]==='sendMessage')[1].text)&&/ab 1 Uhr/i.test(t.L.find(x=>x[0]==='sendMessage')[1].text),'Zahl oder Uhrzeit fehlt: '+t.L.find(x=>x[0]==='sendMessage')[1].text);muss(await darf(M,9,j+864e5)==='ok','neuer Tag')});
await T('grenze: mit „Bitte“ einmal pro Stunde die liegengebliebene Frage',async()=>{const M=gedaechtnis(),j=Date.UTC(2026,11,12,12);for(let i=0;i<100;i++)await darf(M,1,j);const t=tgNach();let fr=[];const env={MERK:M,TG:t.f,TELEGRAM_BOT_TOKEN:'x',AI:{run:async(mo,b)=>{fr.push(b.messages[b.messages.length-1].content);return {response:'Antwort.'}}}};const letzte=()=>t.L.filter(x=>x[0]==='sendMessage').pop()[1].text;
  muss(await antworte(env,m('Was ist Moral?','private'),j)==='zuviel','keine Pause');muss(!/Bitte/i.test(letzte())&&/ab 14 Uhr/i.test(letzte()),'Pause-Satz: '+letzte());
  await antworte(env,m('Bitte!','private'),j+6e4);muss(fr.length===1&&fr[0].startsWith('Was ist Moral?'),'liegengebliebene Frage nicht beantwortet: '+fr[0]);muss(letzte()==='Antwort.','gesendet: '+letzte());
  await antworte(env,m('Und Glück?','private'),j+12e4);muss(await antworte(env,m('bitte','private'),j+18e4)==='bitteNein','zweite Ausnahme');muss(fr.length===1,'Modell trotzdem gefragt')});

/* Aus dem Code-Review (12/2026) */
await T('wissen: Tempo wie im Spiel (Kampftempo), Behausung Stufe 1/2 steht von Anfang an, keine Platzhalter',()=>{const e=W.find(e=>e.t==='Einheit Erzengel'),b=W.find(e=>e.t==='Behausungen Königreich'),k=W.filter(e=>e.a==='kampagne');
  muss(/Tempo 8\b/.test(e.x),'Tempo: '+e.x.slice(0,120));muss(/Stufe 2 Bogenschütze – steht von Anfang an/.test(b.x)&&/Magiergilde I/.test(b.x),'Behausungen: '+b.x.slice(0,300));muss(!k.some(e=>/\{/.test(e.x)),'Platzhalter in der Kampagne')});
await T('wissen: Gebäudenamen je Fraktion und Kriegsgeschrei der Horde',()=>{muss(W.some(e=>e.t.startsWith('Gebäude Taverne')&&/Grogstube/.test(e.x)),'Grogstube fehlt');muss(/Kriegsgeschrei/.test(W.find(e=>e.t==='Fraktion Horde').x),'Kriegsgeschrei fehlt')});
await T('nachschlagewerk: Alltagsfragen finden ihre Regel unter den ersten drei; keine Schatzorte, keine versteckte Kampagne',()=>{
  for(const [q,r] of [['Was bringt die Aussichtsplattform?','Aussichtskanzel'],['Wie viele Erfahrungspunkte braucht Stufe 5?','Erfahrung und Stufen'],['Wie funktioniert die Fähre?','Fähre'],['Was passiert am Wochenanfang?','Wochenanfang'],['Wie viele Helden darf ich haben?','Taverne'],['Kann man sich im Kampf ergeben oder fliehen?','Flucht'],['Wie funktioniert die Belagerung?','Belagerung'],['Wie groß ist die gigantische Zufallskarte?','Zufallskarte Größen'],['Wie spiele ich online mit Freunden?','Online spielen'],['Was ist der Unterschied zwischen schwer und brutal?','Schwierigkeit'],['Welche Städte gibt es auf der Karte Wasserburg?','Orte auf der Karte Wasserburg'],['Mein Held ist tot, was jetzt?','Held besiegt']]){
    const t=suche(I,q,10000).slice(0,3).map(e=>e.t);muss(t.some(x=>x.includes(r)),q+' → '+t.join(' | '))}
  const R=W.filter(e=>e.a==='regel').map(e=>e.t+' '+e.x).join('\n');muss(!/Raben vom|Bergelf|Burg Tittmoning|Schloss Herrenchiemsee|Burgstallhof|Einödhof|undefined|NaN|\[object/.test(R),'Geheimes oder Kaputtes im Nachschlagewerk')});
await T('suche: Tippfehler, getrennte Wörter, Dialekt und Synonyme; Alltagswörter bleiben in Ruhe',async()=>{
  for(const [q,r] of [['Was kostet ein Behemot','Einheit Behemoth'],['was kann der Vampier','Einheit Vampir'],['Wer ist Jenerwein','Jennerwein'],['Speer träger','Einheit Speerträger'],['Zitatele kosten','Zitadelle'],['Hellebadier','Hellebardier'],['Knochendrahce','Knochendrache'],['Hohlenbar','Höhlenbär'],['Volpertinger','Wolpertinger'],['ork kriegsher','Ork-Kriegsherr'],['Wer ist der Wehrwolf','Mozart'],['Sissi','Sisi'],['Motzart','Mozart'],['Kohle verdienen wie','Einkommen'],['wie kann ich abhauen','Flucht'],['mein Held ist hops','Held besiegt'],['Was kostet die Boazn','Taverne'],['wie viel xp für lvl 4','Erfahrung'],['spielen mit nem Kumpel','Online']]){const t=suche(I,q).slice(0,3).map(e=>e.t);muss(t.some(x=>x.includes(r)),q+' → '+t.join(' | '))}
  for(const q of ['heute leider keine Zeit','hör mal in Ruhe zu','Schön, dass du da bist','Freundchen, was soll das','bringst du Milch mit','Was kostet ein Speerträger?','Eine flauschige Echse ohne Schuppen'])muss(!vermutet(I,q).length,q+' → '+JSON.stringify(vermutet(I,q).map(g=>g.war+'='+g.w)));
  for(const {zu} of SYN)for(const w of woerter(zu))muss(I.df.has(w),'Synonym ohne Treffer im Wissen: '+w+' in „'+zu+'“');
  let c;await denke(env0(async(mo,b)=>{c=b.messages.at(-1).content;return {response:'x'}}),'Was kostet ein Behemot?',[]);muss(c.includes('„Behemot“ = Behemoth'),'Hinweis ans Modell fehlt');
  await denke(env0(async(mo,b)=>{c=b.messages.at(-1).content;return {response:'x'}}),'Was kostet ein Recke in der Boazn?',[]);muss(/„Recke“ = Held/.test(c)&&/„Boazn“ = Taverne/.test(c),'Synonyme ans Modell')});
await T('suche: Mehrzahl auf -s, „Wissen“ als Heldenwert, Gebäude unter Fraktionsnamen',()=>{const t=q=>suche(I,q,10000).map(e=>e.t);muss(t('Was kosten Goblins?')[0]==='Einheit Goblin','Goblins: '+t('Was kosten Goblins?'));muss(/Weisheit|Magus|Regel Mana/.test(t('Was bringt Wissen?')[0]),'Wissen: '+t('Was bringt Wissen?'));muss(/Grogstube/.test(t('Was kostet die Grogstube?')[0]),'Grogstube')});
await T('glatt: Abkürzungen und Daten sind kein Satzende, Klammern mit Inhalt bleiben',()=>{const g=glatt('Änderung Nr. 150 kam am 11.12. ins Spiel. Seitdem stehen die Truppen richtig. Gut so.');muss(/Seitdem/.test(g),'abgeschnitten: '+g);muss(glatt('Kostet 3000 Gold (plus 1 Salz)')==='Kostet 3000 Gold (plus 1 Salz)','Klammer weg')});
await T('denke: Fürwort nur bei echtem „der?“, nicht bei „Was kostet das Rathaus?“ oder „eigentlich“',async()=>{let got;const env={AI:{run:async(m,b)=>{got=b.messages[b.messages.length-1].content;return {response:'x'}}}},v=[{q:'Stärkste?',a:'Erzengel und Urbehemoth.'}];
  await denke(env,'Was kostet das Rathaus?',v);muss(!/gemeint/.test(got),'Rathaus aufgelöst');await denke(env,'Und die Taverne?',v);muss(!/gemeint/.test(got),'Taverne aufgelöst');await denke(env,'Wie stark ist der eigentlich?',v);muss(/gemeint ist wohl: Erzengel/.test(got),'nicht aufgelöst: '+got.slice(0,80))});

await T('wissen: Minenerträge und Marktpreise wie im Spiel',()=>{const m=W.find(e=>e.t.startsWith('Minen')),k=W.find(e=>e.t.startsWith('Marktplatz'));muss(m&&/Brauerei: 1000 Gold/.test(m.x)&&/Saline: 1 Salz/.test(m.x),'Minen: '+(m&&m.x));muss(k&&/Salz kaufen 500 Gold, verkaufen 120/.test(k.x),'Markt: '+(k&&k.x));const t=suche(I,'Was bringt eine Saline?',10000).map(e=>e.t);muss(t[0].startsWith('Minen'),'Suche: '+t.slice(0,3))});
await T('gruppe: in eine Gruppe aufgenommen → „Mein Typ wird verlangt?“, andere Neue nicht',async()=>{const {begruesse}=await import('./worker.mjs');const t=tgNach(),env={MERK:gedaechtnis(),TG:t.f,TELEGRAM_BOT_TOKEN:'x',BOT_NAME:'HelgeOfChiemgauBot'};
  muss(await begruesse(env,{chat:{id:5,type:'group'},new_chat_members:[{is_bot:false,username:'hans'}]})===null,'begrüßt andere');muss(await begruesse(env,{chat:{id:5,type:'group'},new_chat_members:[{is_bot:true,username:'HelgeOfChiemgauBot'}]})==='dazu','nicht gemeldet');muss(t.L.some(x=>x[0]==='sendMessage'&&x[1].text==='Mein Typ wird verlangt?'),'Satz')});
await T('wissen: Brezen sind Wolpis Note, keine Belohnung im Spiel',()=>{const t=suche(I,'Was für Brezen? Hä?',10000).map(e=>e.t);muss(t[0].startsWith('Brezen'),'Suche: '+t.slice(0,3));muss(/Brezen/.test(ANWEISUNG)&&/Note/.test(ANWEISUNG),'Anweisung')});
await T('wolpi: Knopf „Ganzer Bericht“ wird mitgegeben, bei Geplauder nicht',async()=>{const l=[];await frageWolpi({SPIEL:leerServer,REPORT_KEY:'k'},null,1,'Wie war das letzte Spiel?',l);muss(l.every(k=>k.url&&/Bericht/.test(k.text)),'Knöpfe: '+JSON.stringify(l));const l2=[];await frageWolpi({SPIEL:leerServer,REPORT_KEY:'k'},null,1,'Erzähl mir einen Witz',l2);muss(!l2.length,'Knopf bei Geplauder')});
await T('groq: Cloudflare leer → Groq, nächstes Modell bei 429, alle leer → Feierabend',async()=>{const leer=async()=>{throw new Error('AiError: 4006: you have used up your daily free allocation of 10,000 neurons')};const rufe=[];
  const env={AI:{run:leer},GROQ_API_KEY:'g',GROQ_FETCH:async(u,o)=>{const b=JSON.parse(o.body);rufe.push(b);if(b.model==='openai/gpt-oss-120b')return new Response('{}',{status:429});return new Response(JSON.stringify({choices:[{message:{content:'Sechzig Gold.'}}]}),{status:200})}};
  const r=await denke(env,'Was kostet ein Speerträger?',[]);muss(r.text==='Sechzig Gold.'&&r.von==='groq:qwen/qwen3.8-27b','Antwort: '+JSON.stringify(r));muss(rufe[0].include_reasoning===false&&rufe[0].reasoning_effort==='low','gpt-oss ohne Gedanken');muss(rufe[0].messages[0].role==='system'&&rufe[0].messages[0].content.length<18000,'Auftrag fehlt oder zu lang: '+rufe[0].messages[0].content.length);
  let f;try{await denke({AI:{run:leer},GROQ_API_KEY:'g',GROQ_FETCH:async()=>new Response('{}',{status:429})},'x',[])}catch(e){f=e}muss(f&&aufgebraucht(f),'alle leer: kein Kontingent-Fehler');
  let f2;try{await denke({AI:{run:leer}},'x',[])}catch(e){f2=e}muss(f2&&/4006/.test(f2.message),'ohne Schlüssel kein Groq')});
console.log((fehl?'✗ ':'✓ ')+ok+' Tests in Ordnung'+(fehl?', '+fehl+' fehlgeschlagen':''));process.exit(fehl?1:0);
