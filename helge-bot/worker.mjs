// Helge, der geheime Held aus der Taverne – zweiter Telegram-Bot, mit Sprachmodell (Workers AI). Eigener Worker, getrennt von Wolpi und vom Spiel.
// Telegram ruft POST /tg auf (Webhook). Helge antwortet im Einzelchat auf alles, in Gruppen nur, wenn er gemeint ist
// (sein Name, Antwort auf ihn, /helge). Auf Wolpi reagiert er nie (Bots sehen sich in Telegram ohnehin nicht).
// Wissen: wissen.json (aus dem Spiel gebaut, wissen-bauen.js) über eine Stichwortsuche. Dazu fragt er bei jeder Frage still Wolpis Code
// (dieselbe Antwort, die Wolpi im Einzelchat gäbe, aber nicht gesendet) – so kann er alles, was Wolpi kann, und erzählt es nur kürzer.
// Geheimnisse des Workers: TELEGRAM_BOT_TOKEN (von @BotFather, eigener Bot), REPORT_KEY (Leseschlüssel der Spielberichte).
import {index,suche,vermutet,uebersetzt} from './suche.mjs';
import {HERKUNFT,ausschmuecken,ANWEISUNG,HELGE_NEU,satz,anrede,ANREDEN,WEISSNICHT,andresEmoji} from './persona.mjs';
import {merkeAus,ausAuftrag,AUFTRAG,ERKLAERT,lade,speichere,passend,vergiss,ZEIG} from './erinnern.mjs';
import {bildNachfrage,bildFuer,bildWunsch,volksBau,adresse} from './bild.mjs';
import {spielerGemeint,SPIELERNAME,tippFrage,ohneHeld,STORY,HELDFEST} from './kampagne.mjs';
import W from './wissen.json' with {type:'json'};
import {antworte as wolpiAntwort} from '../telegram-bot/worker.mjs';

export const MODELL='@cf/google/gemma-4-26b-a4b-it';
export const GRENZE_TAG=600;const GRENZE_CHAT=100,VERLAUF=30*60e3,VERLAUF_N=4;   /* Fragen pro Tag insgesamt · pro Chat und Stunde · Gesprächsfaden 30 Minuten, letzte 4 Fragen */
const EINHEITEN=W.filter(e=>e.t.startsWith('Einheit ')).map(e=>e.t.slice(8)).sort((a,b)=>b.length-a.length),I=index(W),NEUESTE=W.find(e=>e.t.startsWith('Neueste Änderungen')),GRUND=(W.find(e=>e.a==='grund')||{x:''}).x;   /* Überblick, bei jeder Frage dabei */

/* Das Kennwort, das Telegram bei jedem Aufruf mitschickt, entsteht aus dem Bot-Schlüssel (wie bei Wolpi, anderer Zusatz) */
export async function hakenGeheimnis(token){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('helge-haken:'+token));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const tg=(env,m,body)=>(env.TG||fetch)('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+m,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>({ok:false}));

/* Gedächtnis: ein Durable Object mit Schlüssel → Wert (Zähler, Gesprächsfaden, Merkzettel) */
export class Gedaechtnis{constructor(state){this.s=state.storage}
  async fetch(req){const u=new URL(req.url),k=u.searchParams.get('k');
    if(req.method==='GET')return Response.json(await this.s.get(k)??null);
    if(req.method==='DELETE'){await this.s.delete(k);return new Response('ok')}
    await this.s.put(k,await req.json());return new Response('ok')}}
const merk=env=>{if(env.MERK)return env.MERK;if(!env.GEDAECHTNIS)return null;const o=env.GEDAECHTNIS.get(env.GEDAECHTNIS.idFromName('helge')),u=k=>'https://g/?k='+encodeURIComponent(k);
  return {lies:k=>o.fetch(u(k)).then(r=>r.json()),schreib:(k,v)=>o.fetch(u(k),{method:'PUT',body:JSON.stringify(v)}),vergiss:k=>o.fetch(u(k),{method:'DELETE'})}};
/* Wolpis Gedächtnis innerhalb von Helges (eigene Schlüssel „w:…“): Wolpis Faden, Spitznamen usw. – Wolpis echtes Gedächtnis bleibt unberührt */
const wolpiMerk=M=>M&&{lies:k=>M.lies('w:'+k),schreib:(k,v)=>M.schreib('w:'+k,v),vergiss:k=>M.vergiss?M.vergiss('w:'+k):M.schreib('w:'+k,null)};

/* Ist Helge gemeint? Einzelchat immer; in Gruppen sein Name, eine Antwort auf ihn oder /helge. Wer Wolpi anspricht, meint nicht Helge. */
export const ANGERUFEN=/^[\s"„“'(]*(?:(?:hey|hi|hallo|na|hömma|ey)[\s,]+)?@?helge\w*[\s,!?:.;–-]+[a-zäöüß0-9]/i;   /* beginnt mit „Helge“ und sagt danach noch etwas */
export function gemeint(msg,ich){const t=String(msg.text||''),privat=msg.chat&&msg.chat.type==='private';
  if(!t||(msg.from&&msg.from.is_bot))return false;if(privat)return true;
  if(/^\/helge(@\w+)?(\s|$)/i.test(t))return !/@/.test(t.split(/\s/)[0])||ich&&new RegExp('@'+ich+'$','i').test(t.split(/\s/)[0]);
  const r=msg.reply_to_message;if(r&&r.from&&r.from.is_bot&&!(ich&&r.from.username===ich))return ANGERUFEN.test(t)   /* Antwort auf einen anderen Bot (Wolpi): nur, wenn sie mit „Helge“ beginnt („Helge? Erklär den Witz“); „und Helge?“ bleibt bei Wolpi */
  if(r&&r.from&&r.from.is_bot)return true;   /* Antwort auf mich */
  const h=t.search(/\bhelge\b/i);if(h<0)return ich?new RegExp('@'+ich+'\\b','i').test(t):false;
  const w=t.search(/\bwolpi\b/i);return w<0||h<w}   /* „Wolpi, wer ist Helge?“ geht an Wolpi */
/* Die eigentliche Frage: Befehl und Anrede weg */
export const frageAus=t=>String(t||'').replace(/^\/\w+(@\w+)?\s*/,'').replace(/^\s*(hey|hallo|hi|hömma|na)?\s*,?\s*@?helge\w*\s*[,:!?]?\s*/i,'').trim();

/* Was Wolpi zu der Frage sagen würde: seine Antwort im Einzelchat, abgefangen statt gesendet. Nur Antworten mit Inhalt aus dem Archiv zählen
   (Bericht, Stand, wer wann gespielt hat, Neues, Bestmarken, Statistik …) – Geplauder, Witze, „nicht verstanden“ und seine Sätze über sich selbst nicht. */
const ohneHtml=s=>String(s||'').replace(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,(m,u,t)=>t.replace(/<[^>]+>/g,'').trim()===u?u:t+' ('+u+')').replace(/<br\s*\/?>/g,'\n')   /* Links behalten: „Text (Adresse)“ */.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
export const WOLPI_JA=/^(analyse|archiv|bester|woche|schlechtester|geraet|gespielt|marke|neues|stand|statistik|spiel|werIstDas|bug|wunsch)(:|$)/;   /* bug/wunsch: Wolpis Code legt Fehler und Wünsche auf den Zettel (w:zettel, über /log) */   /* „wasgeht“ nicht: das ist Wolpis Plaudersatz */
/* Spielberichte nur, wenn wirklich nach einer Partie gefragt ist – Wolpi zeigt sonst bei „stärker“ (Abschnitt Verlauf/Stärke) einen Bericht */
export const BERICHT_FRAGE=/partie|spiel(?!er)|runde|gewonnen|verloren|gewinn|sieg|niederlag|bericht|analys|kapitel|tutorial|kampagne|online|davor|vorletzt|letzte|wie (?:war|lief|ging)|ergebnis|ausgegangen|gerät|iphone|pixel|samsung|handy/i;
/* Fragen nach der Kampagne selbst (Name, Kapitel, kommt eine neue?) beantwortet das Wissen – Wolpi schickte sonst den letzten Kampagnenbericht samt Knopf (12/2026) */
export const KAMPAGNE_ALLG=/(?:neue|zweite|nächste|weitere|andere)[nrs]? kampagne|(?:wie|was) (?:heiß|gibt)[^.!?]*(?:kampagne|kapitel)|(?:name|titel)[^.!?]*(?:kampagne|kapitel)|wie viele kapitel|(?:wen|welche[nrs]? held\w*|als wer) [^.!?]*(?:kampagne|kapitel)|(?:kampagne|kapitel)[^.!?]*(?:aussuchen|auswählen|wählen|nehmen)|(?:aussuchen|auswählen|wählen|nehmen)[^.!?]*(?:kampagne|kapitel)/i;
export async function frageWolpi(env,M,chat,frage,links){if(GRUSS.test(arguments[3])||GRATU.test(arguments[3])||HERK.test(arguments[3]))return '';if(KAMPAGNE_ALLG.test(arguments[3])&&!/bericht|analys|gespielt|gewonnen|verloren|geschafft|partie/i.test(arguments[3]))return '';const out=[],lk=[];   /* links: hier landen Wolpis Knöpfe mit Adresse („Ganzer Bericht“) */
  const wenv=Object.assign({},env,{MERK:wolpiMerk(M),TELEGRAM_BOT_TOKEN:'x',TG:async(u,o)=>{const m=u.split('/').pop(),b=JSON.parse(o.body);if(m==='sendMessage'&&b.text){out.push(b.text);for(const k of ((b.reply_markup||{}).inline_keyboard||[]).flat())if(k&&k.url&&/Bericht/.test(k.text||''))lk.push({text:k.text,url:k.url})}
    return {json:async()=>m==='getStickerSet'?{ok:false}:{ok:true,result:{message_id:1}}}}});
  let a='';try{a=await wolpiAntwort(wenv,{chat:{id:'h'+chat,type:'private'},from:{is_bot:false},message_id:1,text:frage})||''}catch(e){return ''}
  if(/^analyse/.test(a)&&!BERICHT_FRAGE.test(frage))return '';
  if(links&&WOLPI_JA.test(a))links.push(...lk);
  return WOLPI_JA.test(a)?ohneHtml(out.join('\n\n')).replace(/^🐰\s*/gm,'').slice(0,3500):''}

/* Antwort des Modells aufräumen: kein Markdown, nicht zu lang */
export function glatt(s){s=String(s||'').replace(/\s*\(Anrede[^)]*\)/gi,'').replace(/\[Hinweis[^\]]*\]/g,'').replace(/<think>[\s\S]*?<\/think>/g,'').replace(/\*\*?|__|^#+\s*/gm,'').replace(/^\s*[-•]\s+/gm,'').replace(/\n{2,}/g,'\n').trim();
  s=s.replace(new RegExp('\\s*\\((?:'+ANREDEN.join('|')+'|Knecht Rödrecht)\\)','gi'),'');{const t=[];const ABK=/(\d\.|\b(?:Nr|z|B|u|d|ca|bzw|usw|vgl|St|Std|max|min|evtl)\.|(?:^|\s)\p{L}\.)$/u;   /* „Nr. 5“, „am 11.12.“, „z. B.“ sind kein Satzende */
  for(const x of s.split(/(?<=[.!?…])\s+/))if(t.length&&(!/\p{L}/u.test(x)||ABK.test(t[t.length-1])))t[t.length-1]+=' '+x;else t.push(x);if(t.length>3)s=t.slice(0,3).join(' ')}   /* höchstens drei Sätze, Anrede in Klammern weg */
  if(s.length>500){const c=s.slice(0,500),p=Math.max(c.lastIndexOf('. '),c.lastIndexOf('! '),c.lastIndexOf('? '));s=p>80?c.slice(0,p+1):c+'…'}return s}
const textVon=r=>!r?'':typeof r==='string'?r:r.response!=null?(typeof r.response==='string'?r.response:JSON.stringify(r.response)):r.choices&&r.choices[0]?(r.choices[0].message&&r.choices[0].message.content)||r.choices[0].text||'':r.result?textVon(r.result):'';
export const aufgebraucht=e=>/4006|daily free allocation|neurons|quota|rate.?limit|429/i.test(String(e&&(e.message||e)));

/* Kern: Frage → Antwort. verlauf = frühere Fragen/Antworten dieses Chats; opt.wolpi = was Wolpi dazu sagt. Liefert {text, quellen, wolpi} */
export async function denke(env,frage,verlauf,opt={}){
  const zm=opt.zahm?'\n\n[Man hat dich gebeten, weniger frech zu sein. '+(opt.zahm==='neu'?'Nimm das locker an und versprich Besserung, in einem Satz.':'Erwähne es nicht mehr.')+' Bleib cool und trocken, aber freundlich: keine Sprüche auf Kosten deines Gegenübers.]':'';
  const wo=ohneHeld(opt.wolpi),bzT=ohneHeld(opt.bezug),mensch=spielerGemeint(frage,(verlauf||[]).slice(-2).map(v=>v.q+' '+v.a).join(' ')+' '+bzT),fest=(mensch?'\n\n['+SPIELERNAME+']':STORY.test(wo)||STORY.test(bzT)?'\n\n['+HELDFEST+']':'')+zm+(GRUSS.test(frage)?'\n\n[Du sollst jemandem etwas ausrichten oder wünschen: Sprich es gleich selbst aus und nenn dabei den Namen der Person, an die es geht („Frohe Weihnachten, …!“) – nicht dein Gegenüber ist gemeint ('+(opt.privat?'hier im Einzelchat liest sie es nicht – sag dazu, dass man dich dafür in der Gruppe fragen muss':'sie liest hier mit')+'). Behaupte nicht, dass Wolpi oder du es später überbringt.]':''),L=(verlauf||[]).slice(-2),vor=L.map(v=>v.q).join(' ')+' '+(L.length?L[L.length-1].a:'');   /* Rückfragen: auch die letzte eigene Antwort („Der Bergriese …“ → „Wie stark ist der?“) */
  const nennt=n=>new RegExp('(^|[^\\p{L}])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^\\p{L}]|$)','iu').test(frage);
  if(L.length&&frage.split(/\s+/).length<=8&&(/(^|\s)(er|ihn|ihm)(\s|[?!.,]|$)/i.test(frage)||/(^|\s)(der|die|das|den|dem|dieser|diese|denen)(\s+(denn|eigentlich|so|genau|da|jetzt|überhaupt))*\s*[?!.]*$/i.test(frage))&&!EINHEITEN.some(nennt)){   /* „Wie stark ist der?“ nach mehreren Namen: die zuerst genannte Einheit – nur bei echtem Fürwort, nicht bei „Was kostet das Rathaus?“ */
    const la=L[L.length-1].a||'';let best=null,pos=1e9;for(const n of EINHEITEN){const i=la.indexOf(n);if(i>=0&&i<pos){pos=i;best=n}}
    if(best)frage=frage+' [gemeint ist wohl: '+best+']'}
  const vb=volksBau(frage);   /* „Kneipe der Untoten“ = Totenschenke */
  const tipp=vermutet(I,frage).slice(0,3).concat(uebersetzt(I,frage).slice(0,3)).map(g=>'„'+g.war+'“ = '+g.w).concat(vb?['dieses Gebäude heißt bei diesem Volk „'+vb.n+'“']:[]).join(', ');   /* Tippfehler: dem Modell sagen, was wohl gemeint war */
  let wissen=suche(I,vb?frage+' '+vb.n:frage,wo?4000:10000);
  if(vor&&frage.split(/\s+/).length<=10){const z=suche(I,vor+' '+frage,3000).slice(0,3);wissen=z.concat(wissen.filter(e=>!z.includes(e))).slice(0,18)}   /* kurze Rückfragen („und der?“) auch über die Frage davor */
  if(/\bneu|update|änderung|zuletzt|aktuell/i.test(frage)&&NEUESTE&&!wissen.includes(NEUESTE))wissen=[NEUESTE].concat(wissen).slice(0,18);   /* „Was gibt's Neues?“: die neuesten Änderungen immer dabei (die Stichwortsuche findet sonst zufällige alte) */
  const W1=wissen.map(e=>'['+e.t+'] '+e.x).join('\n\n')||'(nichts gefunden)';
  const kontext='GRUNDWISSEN (Überblick):\n'+GRUND+'\n\nWISSEN (Einzelheiten zur Frage):\n'+W1;
  const heute=new Date(opt.jetzt||Date.now()),dat=d=>(+d.slice(8))+'.'+(+d.slice(5,7))+'.';
  const ich='DEINE NEUERUNGEN (nur auf Nachfrage, neueste zuerst): '+HELGE_NEU.map(([d,x])=>'am '+dat(d)+' '+x).join(' · ')+'\n\nHEUTE ist der '+heute.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'numeric',year:'numeric',timeZone:'Europe/Berlin'})+'.';
  const ged=(opt.erinnern||[]).length?'GEDÄCHTNIS (was dir die Leute in diesem Chat erzählt haben):\n'+opt.erinnern.map(x=>'– '+x).join('\n')+'\n\n':'';
  const messages=[{role:'system',content:ANWEISUNG+'\n\n'+ich+'\n\n'+ged+kontext}];
  for(const v of verlauf||[])messages.push({role:'user',content:v.q},{role:'assistant',content:v.a});
  const erkl=AUFTRAG.test(frage)||(ERKLAERT.test(frage)&&!SACHFRAGE.test(frage)&&!(/\?\s*$/.test(frage)&&/^(?:und |aber )?(?:ist|sind|heißt|kennst|weißt|hast|hat|bist|war|kann|kannst|verstehst|gibt)(?![\p{L}])/iu.test(frage)));   /* eine reine Frage („Wie heißt der Held?“) ist keine Erklärung */
  const gl=GRATU.test(frage)||/^und[^?]*$/i.test(frage)&&L.length&&GRATU.test(L[L.length-1].q),an=GRUSS.test(frage)||gl||opt.zahm?'':opt.anrede!=null?opt.anrede:anrede(Math.floor(Math.random()*ANREDEN.length*2)),wn=WEISSNICHT[(opt.nr!=null?opt.nr:Math.floor(Math.random()*WEISSNICHT.length))%WEISSNICHT.length],zu=(an?'\n\n[Hinweis für dich, nicht zitieren: Sprich dein Gegenüber diesmal im Satz mit „'+an+'“ an.]':'\n\n[Hinweis für dich, nicht zitieren: diesmal ohne Anrede.]')+(erkl?'\n[Hier erklärt dir jemand etwas oder bittet dich, es dir zu merken: Nimm es an, sag nicht, dass du es nicht weißt, und schreib es als letzte Zeile „MERKE: …“ auf (außer es geht um Spielwerte oder steht schon im GEDÄCHTNIS).]':opt.tipp?'\n['+opt.tipp+']':gl?'\n[Hier geht es um einen Glückwunsch: Gratuliere der genannten Person mit Namen und Anlass. Ist niemand genannt, meint man die Person, um deren Erfolg es zuletzt ging (Gespräch, Chat, GEDÄCHTNIS). Ist das unklar, frag kurz, wem. Erfinde keinen Anlass, keinen Geburtstag; dir selbst gilt es nicht, und Tipps sind nicht gefragt.]':VERLOREN.test(frage)?'\n[Hier ist ein Spiel aus Versehen neu gestartet oder ersetzt worden. Das stimmt sicher: Man holt es zurück unter Hauptmenü → Einstellungen → „Verlorene Spiele“, Spiel antippen, „Zurückholen“; in der Kampagne samt geschaffter Kapitel und Helden. Fehlt der Punkt, erst die App aktualisieren. Nenn den Weg genau, in höchstens drei kurzen Sätzen.]':HERK.test(frage)?'\n[Man fragt nach dir selbst. '+HERKUNFT+' Antworte genau auf das Gefragte, kurz und mit Augenzwinkern, nicht ausweichen, und erzähl nicht jedes Mal alles. '+(LEBEN.test(frage)?ausschmuecken(opt.los!=null?opt.los:Math.random())+' ':'')+'Fragt jemand im Ernst, ob du echt oder eine KI bist, sagst du ehrlich, dass du eine KI bist.]':!wo&&HISTORISCH.test(frage)?'\n[Geht es um eine Person der echten Geschichte: Steht sie unter „Echte Geschichte“, nimm das. Steht sie nicht im WISSEN, antworte trotzdem, aus deinem Allgemeinwissen – sag nur dann, dass du es nicht weißt, wenn du die Person wirklich nicht kennst. Über Leute aus dem Chat oder lebende Personen erfindest du nichts.]':/\?/.test(frage)?'\n[Nur bei einer Sachfrage, deren Antwort du nicht weißt, sag es diesmal etwa so: „'+wn+'“ – sonst nicht verwenden.]':SACHFRAGE.test(frage)?'':opt.zahm?'\n[Das ist keine Frage: Geh kurz und nett darauf ein.]':'\n[Das ist keine Frage, sondern ein Spruch: Geh auf den Inhalt ein und kontere kurz mit einem eigenen, neuen Spruch. Nicht „weiß ich nicht“ sagen.]')+(opt.knecht?'\n[„Knecht Rödrecht“ ist ein Spitzname aus der Gruppe'+(opt.knecht==='selbst'?' für dein Gegenüber – die Person heißt bei dir so':'')+'. Du kennst ihn gut und redest von ihm wie von einem alten Bekannten; wer es ist, steht vielleicht im GEDÄCHTNIS. Eine Figur im Spiel ist er nicht, kündige ihn nicht an.]':'');
  const tf=tipp?'\n\n[Vermutlich gemeint: '+tipp+'. Nimm den richtigen Namen und reite nicht auf dem Tippfehler herum.]':'';
  const bh=opt.bild?'\n\n[Du schickst gerade das Bild von „'+opt.bild+'“ mit. Schreib dazu nur einen kurzen, frechen Satz passend zu ihm; beschreib das Bild nicht.'+(opt.statt?' „'+opt.statt+'“ gibt es im Spiel nicht, das hier kommt dem am nächsten – sag das dazu.':'')+']':bildWunsch(frage)==='sicher'?'\n\n[Es geht gerade kein Bild mit. Falls eins gewünscht ist: Sag, dass du welche von Einheiten, Helden, Artefakten, Gebäuden, Zaubern, Fähigkeiten, Städten und Orten auf der Karte schicken kannst, und frag, wen oder was du zeigen sollst.]':'';
  const nm_=NOCHMAL.test(frage)?'\n\n[Dein Gegenüber will die Sache aus dem Gespräch davor noch einmal wissen. Nenn zuerst die Tatsache selbst, mit Namen oder Zahl (aus dem Gespräch, dem GEDÄCHTNIS oder dem WISSEN), dann gern noch deinen Spruch. Nur ein Spruch reicht nicht.]':'';
  const vorher=opt.chat?'\n\n[Zuletzt im Gruppenchat, nur zum Verständnis, nicht zitieren:]\n'+String(opt.chat).slice(-1500):'';
  const mt=opt.mit?'\n\n[Mitgelesen: Diese Nachricht kam direkt nach deiner letzten Antwort, ohne deinen Namen. Meistens reagiert sie auf dich – dann antworte ganz normal (Beispiel: du sagst „flauschig bin ich nicht“, jemand schreibt „Eine flauschige Echse?!“ → du antwortest). Nur wenn sie offensichtlich nichts mit dir zu tun hat, weil die anderen untereinander über Alltag reden oder jemand anderen meinen (Beispiel: „Bringst du Milch mit?“), antworte genau mit einem Gedankenstrich: —]':'';
  const bz=opt.bezug?'\n\n[Die Frage antwortet auf diese Nachricht'+(opt.bezugVon?' von '+opt.bezugVon:'')+' – darauf bezieht sie sich (ein Witz von Wolpi: kurz und trocken erklären, worin die Pointe liegt):]\n„'+bzT.slice(0,600)+'“':'';
  messages.push({role:'user',content:wo?frage+tf+nm_+vorher+bz+mt+zu+'\n\n[WOLPI hat genau dazu nachgesehen – das ist die Antwort, fasse sie kurz zusammen:]\n'+wo+fest:frage+tf+bh+nm_+vorher+bz+mt+zu+fest});   /* Wolpis Antwort direkt an der Frage: im System-Teil übersieht das Modell sie */
  let r,von='';try{if(opt.groq)throw new Error('4006 (Probe: gleich Groq)');r=await env.AI.run(opt.modell||env.MODELL||MODELL,{messages,max_tokens:opt.max||220,temperature:0.5,chat_template_kwargs:{enable_thinking:false}})}
  catch(e){if(!aufgebraucht(e)||!env.GROQ_API_KEY)throw e;const g=await groq(env,messages,opt.max||220);r=g.r;von=g.modell}   /* Cloudflare-Kontingent leer: Groq (kostenlos, ohne Karte) */
  const roh=merkeAus(textVon(r).replace(/<think>[\s\S]*?<\/think>/g,'')),merke=roh.merke.length?roh.merke:[ausAuftrag(opt.roh||'')].filter(Boolean);   /* erst die Notiz abtrennen, dann kürzen */
  return {merke,text:glatt(roh.text)||satz(merke.length?'gemerkt':'kaputt'),quellen:wissen.map(e=>e.t),wolpi:wo,von}}

/* Ersatz, wenn Cloudflares Gratis-Kontingent für heute leer ist: Groq (OpenAI-Schnittstelle), Modelle der Reihe nach,
   jedes mit eigenem Tageslimit. Sind alle leer, kommt ein Kontingent-Fehler heraus → Helge sagt „Feierabend“. */
export const GROQ=['openai/gpt-oss-120b','qwen/qwen3.8-27b','openai/gpt-oss-20b'];
export async function groq(env,messages,max){let letzter='';
  /* Groq zählt Tokens: je Modell etwa 8000 pro Minute und 200 000 pro Tag – das Wissen zur Frage deshalb kürzen (das Grundwissen bleibt) */
  messages=messages.map((m,i)=>{if(i||m.role!=='system')return m;const k=m.content.indexOf('WISSEN (Einzelheiten zur Frage):');return k<0?m:{role:'system',content:m.content.slice(0,k+2000)}});
  for(const m of GROQ){const oss=/gpt-oss/.test(m);
    const body={model:m,messages,temperature:0.5,max_completion_tokens:oss?max+400:max,...(oss?{reasoning_effort:'low',include_reasoning:false}:{reasoning_effort:'none'})};   /* gpt-oss denkt immer ein wenig: Platz dafür lassen, Gedanken nicht mitschicken */
    let res;try{res=await (env.GROQ_FETCH||fetch)('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{authorization:'Bearer '+env.GROQ_API_KEY,'content-type':'application/json'},body:JSON.stringify(body)})}catch(e){letzter=String(e);continue}
    if(res.ok){const j=await res.json();if(textVon(j).trim())return {r:j,modell:'groq:'+m};letzter='leer';continue}
    letzter=res.status+' '+(await res.text()).slice(0,200)}
  throw new Error('rate limit: Groq leer ('+letzter+')')}

/* Ab wann es weitergeht, als deutsche Uhrzeit: Tagesgrenze und Gratis-Kontingent um 0 Uhr UTC, Stundengrenze zur nächsten vollen Stunde */
export const weiterUm=(ok,jetzt)=>{const t=ok==='zuviel'||ok==='bitteNein'?(Math.floor(jetzt/36e5)+1)*36e5:(Math.floor(jetzt/864e5)+1)*864e5;
  return String(parseInt(new Date(t).toLocaleTimeString('de-DE',{hour:'numeric',timeZone:'Europe/Berlin'}),10)||0)};

/* Grenzen: insgesamt pro Tag (Gratis-Kontingent) und pro Chat und Stunde (gegen Zuspammen) */
export async function darf(M,chat,jetzt,bitte){if(!M)return 'ok';const tag=new Date(jetzt).toISOString().slice(0,10),z=(await M.lies('zaehler'))||{};
  if(z.tag!==tag){z.tag=tag;z.n=0;z.c={}}const h=Math.floor(jetzt/36e5),c=z.c[chat]&&z.c[chat].h===h?z.c[chat]:{h,n:0};
  if(z.n>=GRENZE_TAG)return 'muede';if(c.n>=GRENZE_CHAT){if(!bitte)return 'zuviel';if(c.b)return 'bitteNein';c.b=1}   /* mit „Bitte“ einmal pro Stunde eine Ausnahme */
  z.n++;c.n++;z.c[chat]=c;await M.schreib('zaehler',z);return 'ok'}

/* Merkzettel: Frage und Antwort ohne Absender (letzte 300) – daraus lernt man, wo Helge danebenliegt */
async function notiere(M,e){if(!M)return;try{const L=(await M.lies('log'))||[];L.push(e);await M.schreib('log',L.slice(-300))}catch(x){}}

async function ichName(env,M){if(env.BOT_NAME)return env.BOT_NAME;let n=M&&await M.lies('ich');if(n)return n;const r=await tg(env,'getMe',{});n=r&&r.ok&&r.result.username;if(n&&M)await M.schreib('ich',n);return n||''}

/* ---- Mitlesen in Gruppen (Wunsch des Spielers, 12/2026) ----
   Helge ist in der Gruppe Admin und bekommt jede Nachricht. Er merkt sich die letzten (CHAT_N, höchstens CHAT_ZEIT alt; ohne Namen, Personen nur nummeriert),
   damit er versteht, worauf sich eine Frage bezieht. Nach jeder eigenen Antwort hört er MIT_N Nachrichten bzw. MIT_ZEIT lang mit: das Modell entscheidet,
   ob die Nachricht ihn meint (dann antwortet es) oder nicht (dann nur „—“, Helge bleibt still). Nicht mitgelesen: an Wolpi, Antworten an andere, Befehle. */
export const MIT_FOLGE=2;   /* so oft hintereinander antwortet er ungerufen, dann erst wieder, wenn man ihn anspricht (Wunsch des Spielers, 12/2026) */
/* Reaktionen, auf die niemand eine Antwort erwartet: „ok“, „nice“, 😂 – dafür wird das Modell gar nicht erst gefragt. „Schnauze“ beendet das Mithören. */
/* Sachfrage ohne Fragezeichen („was kostet ein vampir“, „erklär mal Moral“) – alles andere ohne „?“ ist Geplänkel */
const SACHFRAGE=/^(?:und |aber )?(?:was (?:kostet|kosten|ist|sind|macht|machen|bringt|kann|heißt|gibt)|wie|wer|wo|wann|warum|wieso|welche[rsnm]?|wieviel|erklär|zeig|nenn|sag|erzähl|analys)/i;
/* „Sag nochmal“, „Weißt du das immer noch?“: Er soll die Sache selbst wiederholen, nicht nur einen Spruch bringen (Wunsch des Spielers, 12/2026) */
export const NOCHMAL=/(?:sag|sags|sag's|erzähl|wiederhol|erklär)[^.!?]{0,25}(?:noch ?ma|nomma|wieder)|wiederhol(?:e|en)?(?![\p{L}])|weißt du (?:das|es|den|die|noch)[^.!?]{0,25}(?:noch|immer)|(?:wie|was|wer) war (?:das|der|die)(?: denn)? noch ?mal|erinnerst du dich|hast du (?:das|es)[^.!?]{0,20}(?:vergessen|gemerkt)/iu;
/* Frage nach einer Person der Geschichte: Hier darf er sein Allgemeinwissen nutzen, sonst passt er nach der Regel „nur, was im WISSEN steht“ (Cäsar, 12/2026) */
export const HISTORISCH=/(?:^|[^\p{L}])(?:wer (?:war|waren)|(?:wann|wo|wie|woran) (?:ist|sind|wurde|lebte|starb)[^.!?]*(?:geboren|gestorben|ermordet|gelebt|hingerichtet|lebte|starb)|(?:wann|wo) (?:lebte|starb|regierte)|historische?[nrs]?|in echt|in wirklichkeit)(?![\p{L}])/iu;
export const NUR_REAKTION=t=>!/[\p{L}\p{N}?]/u.test(t)||/^[^\p{L}\p{N}]*(?:o?k(?:ay|i|e)?|oke|nice|cool|ah+|a?ha+|oh+|hm+|m+h+m*|(?:ha){2,}h?|(?:hi){2,}|lol|rofl|krass|wow|gut|na gut|passt|top|geil|stark|endlich|alter|eben|genau|stimmt|tja|na ?ja|so ?so|jep|danke|jo|joa|aha ok|ah ok|ok cool)[^\p{L}\p{N}?]*$/iu.test(t);
/* „Helge, sei mal still“ direkt an ihn: kurz bestätigen, dann nicht mehr mitlesen. „Sei ruhig frecher“ und „Warum bist du so still?“ sind etwas anderes */
export const RUHE=t=>SEI_STILL.test(t)&&t.length<=60&&!/\?/.test(t)&&!/sei (?:\p{L}+ )?ruhig\s+(?!jetzt|bitte|endlich|mal(?![\p{L}])|ey|helge|du|alter|digger)\p{L}/iu.test(t);
/* Grüße und Glückwünsche an jemanden: spricht er selbst aus. Wolpi legte sie sonst als Wunsch fürs Spiel auf den Zettel (12/2026) */
export const GRUSS=/[Ww](?:ü|ue)nsch(?:e|t)?\s+(?:doch |mal |bitte )*(?:dem|der|den|ihm|ihr|ihnen|uns|allen|euch|\p{Lu}\p{L}+)(?![\p{L}])[^.!?]*(?:[Ff]roh|[Gg]ut|[Ss]ch(?:ö|oe)n|[Aa]lles|[Gg]l(?:ü|ue)ck|[Gg]esund|[Vv]iel|[Ww]eihnacht|[Gg]eburtstag)|(?:[Rr]ichte?|[Ss]chick)[^.!?]*(?:[Gg]r(?:ü|ue)(?:ß|ss)e?|[Gg]l(?:ü|ue)ckw(?:ü|ue)nsche?)|[Gg]r(?:ü|ue)(?:ß|ss)e?\s+(?:mal |bitte |mir )*(?:den|die|das|alle|\p{Lu}\p{L}+)(?![\p{L}])|[Gg]ratulier/u;
/* „Gratulier halt einfach“, „Da sind Gratulationen angebracht“: ohne Namen gilt die Person aus dem Gespräch (sonst erfand er einen Geburtstag) */
export const GRATU=/gratul|gl(?:ü|ue)ckw(?:u|ü|ue)nsch/i;
/* „Aus Versehen auf Kampagne neu starten geklickt“ → „Verlorene Spiele“ (Merkzettel 01.01.2027: er wusste es nicht) */
export const VERLOREN=/verlorene[ns]? spiele?(?![\p{L}])|(?:aus versehen|versehentlich|ausversehen)[^.!?]*(?:neu|gel(?:ö|oe)scht|ersetzt|(?:ü|ue)berschrieben|von vorne?)|(?:spielstand|kampagne|spiel)[^.!?]{0,40}(?:ist |sind )?(?:weg|verschwunden|gel(?:ö|oe)scht|zur(?:ü|ue)ckhol\p{L}*|wiederherstell\p{L}*)(?![\p{L}])|neu ?(?:start|begonn)\p{L}*[^.!?]{0,40}r(?:ü|ue)ckg(?:ä|ae)ngig/iu;
/* Will jemand etwas erzählt haben, schmückt er aus; knappe Fragen (Frau, Fass, Alter) bleiben knapp */
export const LEBEN=/lebensgeschichte|erz(?:ä|ae)hl|wer bist du|eltern|familie|kindheit|herkunft|aufgewachsen|(?:wo|woher) (?:kommst|stammst) du/iu;
/* Fragen nach seiner Herkunft → HERKUNFT (persona.mjs) */
export const HERK=/lebensgeschichte|erz(?:ä|ae)hl[^.!?]{0,25}(?:von|über|ueber) dir(?![\p{L}])|(?:^|[^\p{L}])wer bist du(?![\p{L}])|(?:hast|bist) du (?:\p{L}+ ){0,3}(?:frau|freundin|freund|kinder|verheiratet|single|vergeben)(?![\p{L}])|(?:was|wer)[^.!?]*(?:^|[^\p{L}])(?:butter)?fass(?![\p{L}])[^.!?]*(?:versteck|drin)|(?:was|wer)[^.!?]*(?:versteck|drin|ist|steckt|hast)[^.!?]*(?:im|in de[mr]|in deinem) (?:butter)?fass(?![\p{L}])|(?:dein\p{L}*|die|von helge\p{L}*) (?:eltern|mutter|vater|mama|papa|familie|geschwister|herkunft|gene)(?![\p{L}])|wie alt bist du|(?:wo|woher) (?:kommst|stammst) du|du (?:eigentlich )?(?:her|geboren|geschl(?:ü|ue)pft|aufgewachsen)(?![\p{L}])|wann (?:bist du geboren|hast du geburtstag)/iu;
/* „Sei nicht so frech“: ein paar Minuten zahmer, dann wieder normal (Wunsch des Spielers, 12/2026); „sei wieder frech“ hebt es auf */
export const ZAHM_ZEIT=5*60e3,ZAHM=/(?:warum|wieso|weshalb|bist du|du bist|sei nicht|nicht)[^.!?]{0,20}(?:gereizt|patzig|pampig|zickig|aggressiv|genervt|angefressen)(?![\p{L}])|(?:zu|weniger|nicht (?:so|immer|ganz so)|bisschen weniger|echt) (?:frech|unversch(?:ä|ae)mt|gemein|b(?:ö|oe)se)(?![\p{L}])|k(?:ü|ue)rzer ?treten|von (?:der )?frechheit her|sei (?:doch |mal |bitte |jetzt |ein |etwas |bisschen |wieder )*(?:netter|nett|lieb|lieber|freundlich\p{L}*|brav|h(?:ö|oe)flich\p{L}*)(?![\p{L}])|(?:rei(?:ß|ss?)|rei(?:ß|ss)e?) dich[^.!?]{0,15}(?:zus|us)ammen|benimm dich/iu,FRECH=/(?:wieder|ruhig|darfst|sei)[^.!?]{0,20}(?:frech|frecher|flapsig\p{L}*)(?![\p{L}])/iu;
export const SEI_STILL=/schnau(?:z|tz)e?(?![a-zäöüß])|(?:halt|haltet)[^.!?]{0,15}(?:klappe|mund|maul|rand|fresse)|sei (?:mal |jetzt |bitte |endlich )?(?:still|leise|ruhig)|^\s*(?:ruhe|klappe|psst*)[\s!.]*$/i;
/* Kleiner Gag (Wunsch des Spielers, 12/2026): Eine Person heißt bei Helge „Knecht Rödrecht“. Wer das ist, steht nur als Nummer in seinem Gedächtnis (nie im Repo).
   Merken: auf eine Nachricht der Person antworten mit „Helge, das ist Knecht Rödrecht“ – oder sie sagt selbst „Helge, ich bin Knecht Rödrecht“ (gilt nur, solange noch niemand so heißt). */
const RDR='knecht\\s+r(?:ö|oe)drecht',KNECHT=new RegExp(RDR,'i'),KNECHT_ICH=new RegExp('(?:^|[^\\p{L}])(?:ich bin|bin ich|ich heiße)(?:\\s+(?:doch|ja|der|wirklich|echt|jetzt|auch))*\\s+'+RDR,'iu'),KNECHT_DAS=new RegExp('(?:das|er|dies|der)(?: hier)? (?:ist|heißt)(?:\\s+(?:doch|ja|der|jetzt|ab jetzt|unser))*\\s+'+RDR+'(?!\\s*\\?)','iu');
export const MIT_N=3,MIT_ZEIT=5*60e3,CHAT_N=8,CHAT_ZEIT=15*60e3;
const person=id=>'p'+(Math.abs(Number(id)||0)%99991);
export function nachhoeren(msg,ich){const t=String(msg.text||'').trim(),rm=msg.reply_to_message;
  if(!t||t.length>400||/^\//.test(t)||(msg.from&&msg.from.is_bot)||(msg.chat&&msg.chat.type==='private'))return false;
  if(/(^|[^a-zäöüß])wolpi([^a-zäöüß]|$)/i.test(t))return false;   /* an Wolpi */
  if(rm&&!(rm.from&&rm.from.is_bot&&rm.from.username===ich))return false;   /* Antwort auf jemand anderen */
  return true}
export function chatText(L){const nr=new Map();return (L||[]).map(e=>{if(e.v==='Helge')return 'Helge: '+e.q;if(!nr.has(e.v))nr.set(e.v,nr.size+1);return 'Person '+nr.get(e.v)+': '+e.q}).join('\n')}
async function mitschreiben(M,chat,e,jetzt){try{const k='chat:'+chat,L=((await M.lies(k))||[]).filter(x=>jetzt-x.t<CHAT_ZEIT);L.push(e);await M.schreib(k,L.slice(-CHAT_N))}catch(x){}}

export async function antworte(env,msg,jetzt){jetzt=jetzt||Date.now();
  const M=merk(env),ich=await ichName(env,M),grp=!!(msg.chat&&msg.chat.type!=='private'&&msg.text&&!(msg.from&&msg.from.is_bot));
  const davor=grp&&M?((await M.lies('chat:'+msg.chat.id))||[]).filter(x=>jetzt-x.t<CHAT_ZEIT):[];
  if(grp&&M)await mitschreiben(M,msg.chat.id,{t:jetzt,v:person(msg.from&&msg.from.id),q:String(msg.text).trim().slice(0,300)},jetzt);
  let mit=false,folge=0;   /* folge: wie oft er schon ungerufen hintereinander geantwortet hat */
  if(!gemeint(msg,ich)){if(!grp||!M)return null;const w=await M.lies('nach:'+msg.chat.id);
    if(!w||jetzt-w.t>MIT_ZEIT||w.n>=MIT_N||(w.f||0)>=MIT_FOLGE||!nachhoeren(msg,ich))return null;const t=String(msg.text).trim();
    if(SEI_STILL.test(t)){await M.vergiss('nach:'+msg.chat.id);return null}if(NUR_REAKTION(t))return null;
    await M.schreib('nach:'+msg.chat.id,{t:w.t,n:w.n+1,f:w.f||0});mit=true;folge=(w.f||0)+1}
  const chat=msg.chat.id,privat=msg.chat.type==='private',raw=String(msg.text||'').trim();
  const sende=(text,kn)=>tg(env,'sendMessage',Object.assign({chat_id:chat,text,link_preview_options:{is_disabled:true}},kn&&kn.length?{reply_markup:{inline_keyboard:[kn.slice(0,1)]}}:{},privat?{}:{reply_parameters:{message_id:msg.message_id,allow_sending_without_reply:true}}));
  if(!mit&&/^\/(start|hilfe|help)\b/i.test(raw)){await sende(satz('start'));return 'start'}
  let frage=mit?raw:frageAus(raw);if(frage.length<2){if(mit)return null;await sende(satz('leer'));return 'leer'}
  /* Antwort auf eine fremde Nachricht (Wolpis Witz, Bericht …): die gibt es als Bezug mit – andere Bots sieht Helge sonst nie, Telegram zeigt sie ihm nicht */
  const rm=msg.reply_to_message,bezug=rm&&!(rm.from&&rm.from.is_bot&&rm.from.username===ich)?String(rm.text||rm.caption||'').trim():'',bezugVon=bezug&&rm.from?(rm.from.is_bot?(/wolpi|bote/i.test((rm.from.first_name||'')+(rm.from.username||''))?'Wolpi':'einem Bot'):'jemandem im Chat'):'';
  if(!mit&&!bezug&&/(erkl[äa]r|versteh|kapier|check)[^.!?]{0,30}witz|witz[^.!?]{0,25}(erkl[äa]r|versteh|kapier|check)/i.test(frage)){await sende(satz('witzFehlt'));return 'witzFehlt'}
  if(!mit&&RUHE(frage)){if(M&&!privat)await M.vergiss('nach:'+chat);await sende(satz('ruhe'));await notiere(M,{t:jetzt,c:privat?'p':'g',q:frage.slice(0,300),a:'',x:'ruhe'});return 'ruhe'}
  const wer=msg.from&&msg.from.id!=null?person(msg.from.id):'';let knecht=M&&await M.lies('knecht');
  if(M&&!mit&&rm&&rm.from&&!rm.from.is_bot&&KNECHT_DAS.test(frage)){await M.schreib('knecht',person(rm.from.id));await sende(satz('knecht'));return 'knecht'}
  if(M&&!knecht&&wer&&!rm&&KNECHT_ICH.test(frage)&&!/\?\s*$/.test(frage)){await M.schreib('knecht',wer);await sende(satz('knecht'));return 'knecht'}
  /* Gedächtnis ansehen und löschen – ohne Modell */
  if(M&&!mit&&ZEIG.test(frage)){const L=await lade(M,chat);await sende(L.length?satz('gedaechtnis')+'\n'+L.slice(-20).map(e=>'– '+e.x).join('\n'):satz('gedaechtnisLeer'));return 'gedaechtnis'}
  if(M&&!mit){const n=await vergiss(M,chat,frage);if(n!=null){await sende(satz(n?'vergessen':'nichtsVergessen'));return 'vergessen'}}
  const ok_=!mit&&M&&/^bitte+\s*(sch(ö|oe)n|sehr)?\s*[!.🙏 ]*$/i.test(frage)&&await M.lies('offen:'+chat),bitte=!!(ok_&&jetzt-ok_.t<36e5);if(ok_&&!bitte)await M.schreib('offen:'+chat,null);if(bitte)frage=ok_.q;   /* „Bitte“ nach der Pause: die liegengebliebene Frage */
  const ok=await darf(M,chat,jetzt,bitte);if(ok!=='ok'){if(mit)return null;   /* mitgelesen: bei Grenze einfach still */if(ok==='zuviel'&&M)await M.schreib('offen:'+chat,{q:frage,t:jetzt});await sende(satz(ok,null,GRENZE_TAG,weiterUm(ok,jetzt)));return ok}
  if(bitte)await M.schreib('offen:'+chat,null);
  if(!mit)tg(env,'sendChatAction',{chat_id:chat,action:'typing'});
  const fk='faden:'+chat,f=(M&&await M.lies(fk))||[],verlauf=f.filter(v=>jetzt-v.t<VERLAUF||NOCHMAL.test(frage)&&jetzt-v.t<864e5).slice(-VERLAUF_N),bild=bezug||mit&&bildWunsch(frage)!=='sicher'&&!bildNachfrage(frage,verlauf)?null:bildFuer(frage,verlauf,I,M&&bildWunsch(frage)?await lade(M,chat):[]);   /* „Weißt du das noch?“ auch Stunden später: das alte Gespräch wieder mitgeben */
  let zahm='';if(M){const z=await M.lies('zahm:'+chat);if(ZAHM.test(frage)){zahm='neu';await M.schreib('zahm:'+chat,{t:jetzt})}else if(z&&FRECH.test(frage))await M.vergiss('zahm:'+chat);else if(z&&jetzt-z.t<ZAHM_ZEIT)zahm='ja'}
  /* Kampagnen-Tipps: welches Kapitel und welche Tipps, entscheidet der Code (kampagne.mjs); je Chat gemerkt, was schon verraten ist */
  const tp=bild||bezug?null:tippFrage(frage,M&&await M.lies('tipp:'+chat),jetzt);
  let a,q=[],aw='',r0=null;const links=[];try{let wo=mit||bild||tp?'':await frageWolpi(env,M,chat,frage.slice(0,300),links);   /* mitgelesen: kein Bericht von Wolpi */
    if(!mit&&!bild&&!tp&&!wo&&verlauf.length&&((frage.split(/\s+/).length<=5&&/\?/.test(frage)&&/^(und|aber|auch|was ist mit|wie ist es mit|wie sieht'?s)\b/i.test(frage))||(frage.split(/\s+/).length<=9&&/^(nein|ne|nee|nö|doch|eher)\b|ich meine|meine ich|was ich mein|\b(das|die|der|den) wo\b|gemeint|weißt du (jetzt|nun)|\bden (letzten|vom|von|meine)|\bwar (der|das|die)\b/i.test(frage))))wo=await frageWolpi(env,M,chat,(verlauf.slice(-3).map(v=>v.q).join(' ')+' – '+frage).slice(-300),links);
    /* Kurze Nachfrage zu einer Auswertung von Wolpi („Wie schwer war da gestellt?“, „Gegen wen?“): mit dem Gespräch davor noch einmal an Wolpi – sonst erfindet das Modell die Antwort */
    if(!mit&&!bild&&!tp&&!wo&&verlauf.length&&verlauf[verlauf.length-1].w&&frage.split(/\s+/).length<=9&&/schwer|schwierig|stufe|leicht|brutal|fraktion|gegen wen|gegner|computer|welche karte|wie lange|wie viele tage|welche[mrn]? tag|gewonnen|verloren|niederlage|siege|brezen|held/i.test(frage))wo=await frageWolpi(env,M,chat,(verlauf.slice(-3).map(v=>v.q).join(' ')+' – '+frage).slice(-300),links);   /* mit den letzten Fragen zusammen: „Weißt du jetzt, was ich meine?“ nach „mein Berg-Spiel … 50 Tage?“ */   /* kurze Rückfrage („Und Kampagnen?“): Wolpi mit der Frage davor zusammen fragen – nur bei Anschlussfragen („Und …?“), nicht bei „Krass“ oder einer neuen Frage wie „Was kostet ein Vampir?“ */
    const nr=(M&&await M.lies('anrede:'+chat))||0;if(M)await M.schreib('anrede:'+chat,nr+1);const selbst=!!knecht&&knecht===wer,kn=selbst?(await M.lies('knechtNr'))||0:0;if(selbst)await M.schreib('knechtNr',kn+1);   /* ihn jedes zweite Mal so ansprechen, sonst ohne Anrede */
    const r=await denke(env,frage.slice(0,500),verlauf,{nr,tipp:tp?tp.h:'',bild:bild?bild.n:'',statt:bild&&bild.statt||'',roh:frage,erinnern:GRATU.test(frage)?(await lade(M,chat)).slice(-6).map(e=>e.x):passend(await lade(M,chat),frage+' '+verlauf.slice(-1).map(v=>v.q).join(' ')),knecht:selbst?'selbst':KNECHT.test(frage)&&knecht?'ja':'',wolpi:wo,anrede:selbst?(kn%2?'':'Knecht Rödrecht'):anrede(nr),privat,zahm,bezug,bezugVon,chat:chatText(davor.slice(-6)),mit});r0=r;a=andresEmoji(r.text,verlauf.length?verlauf[verlauf.length-1].a:'');q=r.quellen;aw=[wo?'wolpi':'',r.von||''].filter(Boolean).join(' ')}
  catch(e){let n=GRENZE_TAG;try{const z=M&&await M.lies('zaehler');if(z&&z.n)n=z.n}catch(x){}a=satz(aufgebraucht(e)?'muede':'kaputt',null,n,weiterUm('muede',jetzt));   /* Kontingent früher leer: die echte Zahl nennen */aw='fehler:'+String(e&&e.message||e).slice(0,120)}
  if(mit&&(aw.startsWith('fehler')||/^[\s—–\-.…]*$/.test(a)||/^\s*—/.test(a))){await notiere(M,{t:jetzt,c:'g',q:frage.slice(0,300),a:'',x:'mit still'});return 'still'}   /* mitgelesen, aber nicht gemeint */
  if(tp&&!aw.startsWith('fehler')){aw+=(aw?' ':'')+'tipp:'+tp.k;if(M&&tp.k)await M.schreib('tipp:'+chat,{k:tp.k,z:tp.z,t:jetzt})}
  /* Bild vor dem Text; klappt der Sticker nicht, als Foto, sonst die Adresse in den Text */
  let bz_='';if(bild){if(aw.startsWith('fehler'))a=satz('bild');const u=adresse(bild),an_=Object.assign({chat_id:chat,disable_notification:true},privat?{}:{reply_parameters:{message_id:msg.message_id,allow_sending_without_reply:true}});
    let g=await tg(env,'sendSticker',Object.assign({sticker:u},an_));bz_='bild:'+bild.n;if(!g||!g.ok){g=await tg(env,'sendPhoto',Object.assign({photo:u},an_));bz_=(g&&g.ok?'bildfoto:':'bildfehler:')+bild.n;if(!g||!g.ok)a+='\n'+u}}
  const neu=(!aw.startsWith('fehler')&&r0&&r0.merke)||[];if(neu.length){try{await speichere(M,chat,neu,jetzt);aw+=(aw?' ':'')+'gemerkt';if(grp){const G=(await M.lies('erinnernG'))||[];if(!G.includes(chat))await M.schreib('erinnernG',G.concat([chat]).slice(-20))}}catch(x){}}
  await sende(a,/wolpi/.test(aw)?links:null);   /* Spielbericht: Knopf zum ganzen Bericht, wie bei Wolpi */
  if(grp&&M&&!aw.startsWith('fehler')){await mitschreiben(M,chat,{t:jetzt,v:'Helge',q:a.slice(0,300)},jetzt);await M.schreib('nach:'+chat,{t:jetzt,n:0,f:folge})}   /* danach ein paar Nachrichten mithören */
  if(M){if(!aw.startsWith('fehler'))await M.schreib(fk,verlauf.concat([Object.assign({t:jetzt,q:frage.slice(0,300),a:a.slice(0,400)},/wolpi/.test(aw)?{w:1}:{})]).slice(-VERLAUF_N));await notiere(M,{t:jetzt,c:privat?'p':'g',q:frage.slice(0,300),a:a.slice(0,400),w:q.slice(0,6),x:(mit?'mit ':'')+aw+(bz_?(aw?' ':'')+bz_:'')})}
  return 'antwort'}

/* Jemand nimmt Helge in eine Gruppe auf: einmal kurz melden */
export async function begruesse(env,msg){const M=merk(env),ich=await ichName(env,M),neu=msg.new_chat_members||[];
  if(!msg.group_chat_created&&!neu.some(u=>u&&u.is_bot&&u.username&&u.username.toLowerCase()===String(ich).toLowerCase()))return null;
  await tg(env,'sendMessage',{chat_id:msg.chat.id,text:satz('dazu')});return 'dazu'}

export default {
  async fetch(req,env,ctx){const u=new URL(req.url);
    if(req.method==='POST'&&u.pathname==='/tg'){
      if(!env.TELEGRAM_BOT_TOKEN||req.headers.get('x-telegram-bot-api-secret-token')!==await hakenGeheimnis(env.TELEGRAM_BOT_TOKEN))return new Response('nein',{status:403});
      let up=null;try{up=await req.json()}catch(e){}
      const msg=up&&up.message;if(msg&&msg.chat&&(msg.text||msg.new_chat_members||msg.group_chat_created)){const p=(msg.text?antworte(env,msg):begruesse(env,msg)).catch(()=>{});if(ctx&&ctx.waitUntil)ctx.waitUntil(p);else await p}
      return new Response('ok')}
    const schluessel=()=>env.REPORT_KEY&&u.searchParams.get('k')===env.REPORT_KEY;
    /* Ausprobieren ohne Telegram: /frage?k=…&q=…[&modell=…] → Antwort, benutzte Wissensstücke, Auswertung, Dauer */
    if(req.method==='GET'&&u.pathname==='/frage'){if(!schluessel())return new Response('nein',{status:403});const t0=Date.now();
      try{const q=String(u.searchParams.get('q')||'').slice(0,500),wo=await frageWolpi(env,null,'probe',q),bi=bildFuer(q,[],I),tp=bi?null:tippFrage(q,null,Date.now()),r=await denke(env,q,[],{tipp:tp?tp.h:'',bild:bi?bi.n:'',statt:bi&&bi.statt||'',wolpi:bi||tp?'':wo,modell:u.searchParams.get('modell')||undefined,groq:u.searchParams.get('groq')==='1'});return Response.json(Object.assign(r,{bild:bi?adresse(bi):null,ms:Date.now()-t0,modell:u.searchParams.get('modell')||env.MODELL||MODELL}))}
      catch(e){return Response.json({fehler:String(e&&e.message||e),aufgebraucht:aufgebraucht(e)},{status:500})}}
    if(req.method==='GET'&&u.pathname==='/log'){if(!schluessel())return new Response('nein',{status:403});const M=merk(env);
      const er=[];for(const c of M&&await M.lies('erinnernG')||[])er.push(...await lade(M,c));   /* nur Gruppen, Einzelchats bleiben privat */
      return Response.json({gedaechtnis:er,knecht:!!(M&&await M.lies('knecht')),log:M&&await M.lies('log')||[],zettel:M&&await M.lies('w:zettel')||[],zaehler:M&&await M.lies('zaehler')||null},{headers:{'cache-control':'no-store'}})}
    return new Response('Helge, der geheime Held aus der Taverne: '+(env.TELEGRAM_BOT_TOKEN&&env.AI?'bereit':'wartet auf seine Schlüssel'),{headers:{'content-type':'text/plain; charset=utf-8'}})}
};
