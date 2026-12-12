// Helge, der geheime Held aus der Taverne – zweiter Telegram-Bot, mit Sprachmodell (Workers AI). Eigener Worker, getrennt von Wolpi und vom Spiel.
// Telegram ruft POST /tg auf (Webhook). Helge antwortet im Einzelchat auf alles, in Gruppen nur, wenn er gemeint ist
// (sein Name, Antwort auf ihn, /frag). Auf Wolpi reagiert er nie (Bots sehen sich in Telegram ohnehin nicht).
// Wissen: wissen.json (aus dem Spiel gebaut, wissen-bauen.js) über eine Stichwortsuche; Auswertungen rechnet Wolpis Code, Helge erzählt sie nur.
// Geheimnisse des Workers: TELEGRAM_BOT_TOKEN (von @BotFather, eigener Bot), REPORT_KEY (Leseschlüssel der Spielberichte).
import {index,suche} from './suche.mjs';
import {ANWEISUNG,satz} from './persona.mjs';
import W from './wissen.json' with {type:'json'};
import {letzterBericht,standText,gespieltText,artAus,teilAus,kapAus} from '../telegram-bot/worker.mjs';
import {zeitAus} from '../telegram-bot/zeitraum.mjs';

export const MODELL='@cf/google/gemma-4-26b-a4b-it';
const GRENZE_TAG=300,GRENZE_CHAT=20,VERLAUF=15*60e3;   /* Fragen pro Tag insgesamt · pro Chat und Stunde · Gesprächsfaden 15 Minuten */
const I=index(W);

/* Das Kennwort, das Telegram bei jedem Aufruf mitschickt, entsteht aus dem Bot-Schlüssel (wie bei Wolpi, anderer Zusatz) */
export async function hakenGeheimnis(token){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('helge-haken:'+token));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const tg=(env,m,body)=>(env.TG||fetch)('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+m,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>({ok:false}));

/* Gedächtnis: ein Durable Object mit Schlüssel → Wert (Zähler, Gesprächsfaden, Merkzettel) */
export class Gedaechtnis{constructor(state){this.s=state.storage}
  async fetch(req){const u=new URL(req.url),k=u.searchParams.get('k');
    if(req.method==='GET')return Response.json(await this.s.get(k)??null);
    await this.s.put(k,await req.json());return new Response('ok')}}
const merk=env=>{if(env.MERK)return env.MERK;if(!env.GEDAECHTNIS)return null;const o=env.GEDAECHTNIS.get(env.GEDAECHTNIS.idFromName('helge')),u=k=>'https://g/?k='+encodeURIComponent(k);
  return {lies:k=>o.fetch(u(k)).then(r=>r.json()),schreib:(k,v)=>o.fetch(u(k),{method:'PUT',body:JSON.stringify(v)})}};

/* Ist Helge gemeint? Einzelchat immer; in Gruppen sein Name, eine Antwort auf ihn oder /frag. Wer Wolpi anspricht, meint nicht Helge. */
export function gemeint(msg,ich){const t=String(msg.text||''),privat=msg.chat&&msg.chat.type==='private';
  if(!t||(msg.from&&msg.from.is_bot))return false;if(privat)return true;
  if(/^\/frag(@\w+)?(\s|$)/i.test(t))return !/@/.test(t.split(/\s/)[0])||ich&&new RegExp('@'+ich+'$','i').test(t.split(/\s/)[0]);
  const r=msg.reply_to_message;if(r&&r.from&&r.from.is_bot)return !!ich&&r.from.username===ich;   /* Antwort auf einen Bot: nur, wenn ich das bin */
  const h=t.search(/\bhelge\b/i);if(h<0)return ich?new RegExp('@'+ich+'\\b','i').test(t):false;
  const w=t.search(/\bwolpi\b/i);return w<0||h<w}   /* „Wolpi, wer ist Helge?“ geht an Wolpi */
/* Die eigentliche Frage: Befehl und Anrede weg */
export const frageAus=t=>String(t||'').replace(/^\/\w+(@\w+)?\s*/,'').replace(/^\s*(hey|hallo|hi|hömma|na)?\s*,?\s*@?helge\w*\s*[,:!?]?\s*/i,'').trim();

/* Auswertungen: Wolpi rechnet, Helge erzählt. Liefert reinen Text oder '' (keine Auswertung gefragt) */
const ohneHtml=s=>String(s||'').replace(/<br\s*\/?>/g,'\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
export function auswertungArt(t){t=String(t||'').toLowerCase();
  if(/spielt (gerade|grad|jetzt)|wer ist (gerade )?(am zug|dran)|läuft (gerade|grad|was)|offene partien|stand der dinge/.test(t))return 'stand';
  if(/(hat|haben) .{0,30}gespielt|wer (hat|war) .{0,20}(gestern|heute|vorgestern|woche|wochenende)|wann .{0,20}gespielt/.test(t))return 'gespielt';
  if(/letzte[nrs]? (partie|spiel|runde|online|kampagne|tutorial)|vorletzte|wie (war|lief|ging|ist) (das|die) .{0,25}(partie|spiel|kapitel|tutorial|runde)|wie lief kapitel|wer hat gewonnen|wer gewann|ausgegangen|analyse|spielbericht|bericht/.test(t))return 'bericht';
  return ''}
export async function auswertung(env,t){const a=auswertungArt(t);if(!a)return '';
  try{if(a==='stand')return ohneHtml((await standText(env,Date.now(),artAus(t))).text);
    if(a==='gespielt')return ohneHtml((await gespieltText(env,zeitAus(t,Date.now()),artAus(t),null,Date.now())).text);
    const k=kapAus(t),b=await letzterBericht(env,artAus(t),null,null,null,{kap:k,zurueck:/vorletzte/i.test(t)?1:0});if(!b)return 'Keine passende beendete Partie gefunden.';
    const teil=teilAus(t);return ohneHtml(b.kurz+(teil&&teil!=='alles'&&b.abschnitte&&b.abschnitte[teil]?'\n\n'+b.abschnitte[teil]:'')).slice(0,3500)}
  catch(e){return 'ARCHIV_FEHLT'}}

/* Antwort des Modells aufräumen: kein Markdown, nicht zu lang */
export function glatt(s){s=String(s||'').replace(/<think>[\s\S]*?<\/think>/g,'').replace(/\*\*?|__|^#+\s*/gm,'').replace(/^\s*[-•]\s+/gm,'').replace(/\n{2,}/g,'\n').trim();
  if(s.length>700){const c=s.slice(0,700),p=Math.max(c.lastIndexOf('. '),c.lastIndexOf('! '),c.lastIndexOf('? '));s=p>200?c.slice(0,p+1):c+'…'}return s}
const textVon=r=>!r?'':typeof r==='string'?r:r.response!=null?(typeof r.response==='string'?r.response:JSON.stringify(r.response)):r.choices&&r.choices[0]?(r.choices[0].message&&r.choices[0].message.content)||r.choices[0].text||'':r.result?textVon(r.result):'';
export const aufgebraucht=e=>/4006|daily free allocation|neurons|quota|rate.?limit|429/i.test(String(e&&(e.message||e)));

/* Kern: Frage → Antwort. verlauf = frühere Fragen/Antworten dieses Chats. Liefert {text, quellen, ausw} */
export async function denke(env,frage,verlauf,opt={}){
  const ausw=opt.ausw!=null?opt.ausw:await auswertung(env,frage);
  if(ausw==='ARCHIV_FEHLT')return {text:satz('archiv'),quellen:[],ausw:''};
  const wissen=suche(I,(verlauf&&verlauf.length?verlauf[verlauf.length-1].q+' ':'')+frage,ausw?3500:7000);
  const kontext='WISSEN:\n'+(wissen.map(e=>'['+e.t+'] '+e.x).join('\n\n')||'(nichts gefunden)')+(ausw?'\n\nAUSWERTUNG (von Wolpi berechnet):\n'+ausw:'');
  const messages=[{role:'system',content:ANWEISUNG+'\n\n'+kontext}];
  for(const v of verlauf||[])messages.push({role:'user',content:v.q},{role:'assistant',content:v.a});
  messages.push({role:'user',content:frage});
  const r=await env.AI.run(opt.modell||env.MODELL||MODELL,{messages,max_tokens:opt.max||260,temperature:0.6});
  return {text:glatt(textVon(r))||satz('kaputt'),quellen:wissen.map(e=>e.t),ausw}}

/* Grenzen: insgesamt pro Tag (Gratis-Kontingent) und pro Chat und Stunde (gegen Zuspammen) */
export async function darf(M,chat,jetzt){if(!M)return 'ok';const tag=new Date(jetzt).toISOString().slice(0,10),z=(await M.lies('zaehler'))||{};
  if(z.tag!==tag){z.tag=tag;z.n=0;z.c={}}const h=Math.floor(jetzt/36e5),c=z.c[chat]&&z.c[chat].h===h?z.c[chat]:{h,n:0};
  if(z.n>=GRENZE_TAG)return 'muede';if(c.n>=GRENZE_CHAT)return 'zuviel';
  z.n++;c.n++;z.c[chat]=c;await M.schreib('zaehler',z);return 'ok'}

/* Merkzettel: Frage und Antwort ohne Absender (letzte 300) – daraus lernt man, wo Helge danebenliegt */
async function notiere(M,e){if(!M)return;try{const L=(await M.lies('log'))||[];L.push(e);await M.schreib('log',L.slice(-300))}catch(x){}}

async function ichName(env,M){if(env.BOT_NAME)return env.BOT_NAME;let n=M&&await M.lies('ich');if(n)return n;const r=await tg(env,'getMe',{});n=r&&r.ok&&r.result.username;if(n&&M)await M.schreib('ich',n);return n||''}

export async function antworte(env,msg,jetzt){jetzt=jetzt||Date.now();
  const M=merk(env),ich=await ichName(env,M);if(!gemeint(msg,ich))return null;
  const chat=msg.chat.id,privat=msg.chat.type==='private',raw=String(msg.text||'').trim();
  const sende=text=>tg(env,'sendMessage',Object.assign({chat_id:chat,text,link_preview_options:{is_disabled:true}},privat?{}:{reply_parameters:{message_id:msg.message_id,allow_sending_without_reply:true}}));
  if(/^\/(start|hilfe|help)\b/i.test(raw)){await sende(satz('start'));return 'start'}
  const frage=frageAus(raw);if(frage.length<2){await sende(satz('leer'));return 'leer'}
  const ok=await darf(M,chat,jetzt);if(ok!=='ok'){await sende(satz(ok));return ok}
  tg(env,'sendChatAction',{chat_id:chat,action:'typing'});
  const fk='faden:'+chat,f=(M&&await M.lies(fk))||[],verlauf=f.filter(v=>jetzt-v.t<VERLAUF).slice(-2);
  let a,q=[],aw='';try{const r=await denke(env,frage.slice(0,500),verlauf);a=r.text;q=r.quellen;aw=r.ausw?'ja':''}catch(e){a=satz(aufgebraucht(e)?'muede':'kaputt');aw='fehler:'+String(e&&e.message||e).slice(0,120)}
  await sende(a);
  if(M){await M.schreib(fk,verlauf.concat([{t:jetzt,q:frage.slice(0,300),a:a.slice(0,600)}]).slice(-2));await notiere(M,{t:jetzt,c:privat?'p':'g',q:frage.slice(0,300),a:a.slice(0,400),w:q.slice(0,6),x:aw})}
  return 'antwort'}

export default {
  async fetch(req,env,ctx){const u=new URL(req.url);
    if(req.method==='POST'&&u.pathname==='/tg'){
      if(!env.TELEGRAM_BOT_TOKEN||req.headers.get('x-telegram-bot-api-secret-token')!==await hakenGeheimnis(env.TELEGRAM_BOT_TOKEN))return new Response('nein',{status:403});
      let up=null;try{up=await req.json()}catch(e){}
      const msg=up&&up.message;if(msg&&msg.chat&&msg.text){const p=antworte(env,msg).catch(()=>{});if(ctx&&ctx.waitUntil)ctx.waitUntil(p);else await p}
      return new Response('ok')}
    const schluessel=()=>env.REPORT_KEY&&u.searchParams.get('k')===env.REPORT_KEY;
    /* Ausprobieren ohne Telegram: /frage?k=…&q=…[&modell=…] → Antwort, benutzte Wissensstücke, Auswertung, Dauer */
    if(req.method==='GET'&&u.pathname==='/frage'){if(!schluessel())return new Response('nein',{status:403});const t0=Date.now();
      try{const r=await denke(env,String(u.searchParams.get('q')||'').slice(0,500),[],{modell:u.searchParams.get('modell')||undefined});return Response.json(Object.assign(r,{ms:Date.now()-t0,modell:u.searchParams.get('modell')||env.MODELL||MODELL}))}
      catch(e){return Response.json({fehler:String(e&&e.message||e),aufgebraucht:aufgebraucht(e)},{status:500})}}
    if(req.method==='GET'&&u.pathname==='/log'){if(!schluessel())return new Response('nein',{status:403});const M=merk(env);
      return Response.json({log:M&&await M.lies('log')||[],zaehler:M&&await M.lies('zaehler')||null},{headers:{'cache-control':'no-store'}})}
    return new Response('Helge, der geheime Held aus der Taverne: '+(env.TELEGRAM_BOT_TOKEN&&env.AI?'bereit':'wartet auf seine Schlüssel'),{headers:{'content-type':'text/plain; charset=utf-8'}})}
};
