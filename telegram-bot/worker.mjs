// Wolpi, der Chiemgauer Bote – Telegram-Bot als eigener Cloudflare Worker (getrennt vom Online-Server des Spiels).
// Telegram ruft POST /tg auf (Webhook). Wolpi kennt: /analyse [online|kampagne|tutorial|solo] [kämpfe|helden|…|alles], /hilfe, /start
// und die Knöpfe unter seinem Kurzbericht (callback_query).
// Geheimnisse des Workers: TELEGRAM_BOT_TOKEN (von @BotFather), REPORT_KEY (Leseschlüssel der Spielberichte am Online-Server).
// Der Bot liest nur (Berichtsliste und Spielstände) und schreibt nichts ins Spiel.
import {bericht} from './analyse.mjs';
import {kandidaten,zusatz,ARTEN} from './auswahl.mjs';
import D from './spieldaten.json' with {type:'json'};

const SERVER='https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev';
const HILFE='🐰 <b>Wolpi, der Chiemgauer Bote</b>\nIch trage Neuigkeiten aus dem Chiemgau aus. Das kann ich schon:\n\n'+
  '/analyse – Kurzbericht zur letzten beendeten Partie (Online, Kampagne oder Tutorial); die Einzelheiten gibt es über die Knöpfe darunter (in Gruppen als kleines Fenster nur für dich)\n'+
  '/analyse online · kampagne · tutorial · solo – letzte Partie dieser Art\n/analyse kämpfe · helden · verlauf · alles – gleich mit diesem Abschnitt\n/hilfe – dieser Zettel';

/* Das Kennwort, das Telegram bei jedem Aufruf mitschickt, entsteht aus dem Bot-Schlüssel – so braucht es kein drittes Geheimnis */
export async function hakenGeheimnis(token){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('wolpi-haken:'+token));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}

const tg=(env,m,body)=>fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+m,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>({ok:false}));
const holJson=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
const stand=g=>{try{return g&&g.state?(typeof g.state==='string'?JSON.parse(g.state):g.state):null}catch(e){return null}};

/* Welche Art meint der Text? '' = neueste aus Online, Kampagne, Tutorial */
export function artAus(text){const t=String(text||'').toLowerCase();
  return /online|mehrspieler/.test(t)?'online':/kampagne|kapitel|campaign/.test(t)?'kampagne':/tutorial|schule/.test(t)?'tutorial':/solo|einzel/.test(t)?'solo':''}
/* Welcher Abschnitt ist gemeint? '' = nur der Kurzbericht */
export function teilAus(text){const t=String(text||'').toLowerCase();
  return /alles|ausführlich|lang/.test(t)?'alles':/kampf|kämpf/.test(t)?'kampf':/held/.test(t)?'helden':/verlauf|stärke|kurve/.test(t)?'verlauf':/land|geld|gold|städte|minen/.test(t)?'land':/moment|zeitleiste/.test(t)?'momente':/ziel|aufgabe/.test(t)?'ziele':/urteil|auszeichnung|brezen/.test(t)?'preise':''}

/* Letzte beendete Partie der Art suchen (oder genau die mit dieser Kennung) und den Bericht bauen; null = nichts gefunden */
export async function letzterBericht(env,art,id){
  const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY||''),liste=await holJson(S+'/reports?k='+k+'&n=3000');
  if(!liste||!liste.reports)throw new Error('Berichtsliste nicht erreichbar');
  const L=liste.reports,K=kandidaten(L,id?(art||'solo'):art).filter(c=>!id||c.r.id===id);
  const mit=(b,i)=>Object.assign(b,{id:i});
  /* Online-Partien stehen mit dem Tag des Anlegens in der Liste; ob und wann sie zu Ende gingen, weiß nur der Spielstand (höchstens 6 nachsehen) */
  let on=null,n=0;
  for(const c of K.filter(c=>c.online)){if(++n>6)break;const g=await holJson(S+'/games/'+c.r.id+'?k='+k),st=stand(g);
    if(g&&g.over&&st&&(st.hist||[]).length>2&&(!on||g.updated>on.g.updated))on={c,g,st}}
  for(const c of K.filter(c=>!c.online)){if(on&&on.g.updated>c.t)break;const g=await holJson(S+'/games/'+c.r.id+'?t='+c.r.token),st=stand(g);if(!st)continue;
    return mit(bericht({meta:c.r.meta,st,D,extra:zusatz(L,c.r,null)}),c.r.id)}
  return on?mit(bericht({meta:{online:on.g.id},st:on.st,D,extra:zusatz(L,on.c.r,on.g)}),on.g.id):null}

const KLEMMT='🐰 Im Archiv klemmt eine Schublade – ich komme gerade nicht an die Spielberichte. Versuch es gleich noch einmal.';
const sender=(env,chat)=>async(html,leise,knoepfe)=>{const b={chat_id:chat,text:html,parse_mode:'HTML',link_preview_options:{is_disabled:true},disable_notification:!!leise};if(knoepfe)b.reply_markup={inline_keyboard:knoepfe};
  const r=await tg(env,'sendMessage',b);if(r.ok)return r;delete b.parse_mode;b.text=html.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');return tg(env,'sendMessage',b)};  /* notfalls ohne Auszeichnung */
/* Knöpfe unter dem Kurzbericht, zwei je Reihe; die Kennung der Partie steckt im Knopf (w:<abschnitt>:<art>:<kennung>, höchstens 64 Zeichen) */
/* In Gruppen öffnet ein Knopf nur ein kleines Fenster für den, der drückt (höchstens 200 Zeichen) – dort gibt es „Momente“ (stehen schon im Kurzbericht) und „Alles“ nicht */
export function tasten(b,privat){const k=(privat?b.knoepfe.concat([['alles','📖 Alles']]):b.knoepfe.filter(x=>x[0]!=='momente')).map(([t,n])=>({text:n,callback_data:'w:'+t+':'+b.art+':'+b.id})),z=[];for(let i=0;i<k.length;i+=2)z.push(k.slice(i,i+2));return z}
async function schicke(env,sende,b,teil){
  if(teil==='alles'){for(const t of b.teile)await sende(t,true);return}
  if(teil)return sende(b.abschnitte[teil]||'🐰 Dazu steht in dieser Partie nichts im Archiv.',true)}

export async function antworte(env,msg){
  const chat=msg.chat.id,text=String(msg.text||'').trim(),m=text.match(/^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/),privat=msg.chat.type==='private';
  const cmd=m?m[1].toLowerCase():'',sende=sender(env,chat);
  if(cmd==='start'||cmd==='hilfe'||cmd==='help')return sende(HILFE);
  if(/^analy/.test(cmd)||(!m&&privat&&/analy|bericht/i.test(text))){
    const arg=m?m[2]:text,art=artAus(arg),teil=teilAus(arg);await tg(env,'sendChatAction',{chat_id:chat,action:'typing'});
    let b;try{b=await letzterBericht(env,art)}catch(e){return sende(KLEMMT)}
    if(!b)return sende('🐰 Dazu liegt nichts im Archiv: keine beendete Partie'+(art?' dieser Art':'')+' gefunden.');
    await sende(b.kurz,false,tasten(b,privat));
    return schicke(env,sende,b,teil)}
  if(privat&&text)return sende('🐰 Das habe ich nicht verstanden – ich bin Bote, kein Gelehrter.\n\n'+HILFE)}

/* Tipp auf einen Knopf unter dem Kurzbericht. Einzelchat: der ganze Abschnitt als Nachricht. Gruppe: Kurzfassung des Abschnitts
   in einem Fenster, das nur sieht, wer gedrückt hat – der Chat bleibt sauber (Wunsch des Spielers). */
export async function knopf(env,cq){
  const m=String(cq.data||'').match(/^w:(\w+):(\w+):([\w-]{1,40})$/),ch=cq.message&&cq.message.chat,privat=ch&&ch.type==='private';
  const fenster=text=>tg(env,'answerCallbackQuery',{callback_query_id:cq.id,text:String(text).slice(0,200),show_alert:true});
  if(!m||!ch){await tg(env,'answerCallbackQuery',{callback_query_id:cq.id});return}
  if(privat)await tg(env,'answerCallbackQuery',{callback_query_id:cq.id});
  const sende=sender(env,ch.id);let b;
  try{b=await letzterBericht(env,m[2],m[3])}catch(e){return privat?sende(KLEMMT,true):fenster('Im Archiv klemmt eine Schublade. Versuch es gleich noch einmal.')}
  if(!b)return privat?sende('🐰 Diese Partie finde ich nicht mehr im Archiv.',true):fenster('Diese Partie finde ich nicht mehr im Archiv.');
  if(privat)return schicke(env,sende,b,m[1]);
  return fenster(b.fenster[m[1]]||'Dazu steht in dieser Partie nichts im Archiv.')}

export default {
  async fetch(req,env,ctx){
    const u=new URL(req.url);
    if(req.method==='POST'&&u.pathname==='/tg'){
      if(!env.TELEGRAM_BOT_TOKEN||req.headers.get('x-telegram-bot-api-secret-token')!==await hakenGeheimnis(env.TELEGRAM_BOT_TOKEN))return new Response('nein',{status:403});
      let up=null;try{up=await req.json()}catch(e){}
      const msg=up&&up.message,cq=up&&up.callback_query;
      const p=cq?knopf(env,cq).catch(()=>{}):msg&&msg.chat&&msg.text?antworte(env,msg).catch(()=>{}):null;
      if(p){if(ctx&&ctx.waitUntil)ctx.waitUntil(p);else await p}
      return new Response('ok')}
    return new Response('Wolpi, der Chiemgauer Bote: '+(env.TELEGRAM_BOT_TOKEN&&env.REPORT_KEY?'im Dienst':'wartet auf seine Schlüssel'),{headers:{'content-type':'text/plain; charset=utf-8'}})}
};
