// Wolpi, der Chiemgauer Bote – Telegram-Bot als eigener Cloudflare Worker (getrennt vom Online-Server des Spiels).
// Telegram ruft POST /tg auf (Webhook). Wolpi kennt: /analyse [online|kampagne|tutorial|solo], /hilfe, /start.
// Geheimnisse des Workers: TELEGRAM_BOT_TOKEN (von @BotFather), REPORT_KEY (Leseschlüssel der Spielberichte am Online-Server).
// Der Bot liest nur (Berichtsliste und Spielstände) und schreibt nichts ins Spiel.
import {bericht} from './analyse.mjs';
import {kandidaten,zusatz,ARTEN} from './auswahl.mjs';
import D from './spieldaten.json' with {type:'json'};

const SERVER='https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev';
/* Reihenfolge der Sticker im Set (wie EMO in sticker-set.py) */
const STICKER=['du-bist-dran','bin-am-zug','passt','oh-mei','i-seh-di','attacke','laeuft','gut-gespielt','revanche','aua','hehe','danke','servus','prost','gute-nacht'];
const HILFE='🐇 <b>Wolpi, der Chiemgauer Bote</b>\nIch trage Neuigkeiten aus dem Chiemgau aus. Das kann ich schon:\n\n'+
  '/analyse – Bericht zur letzten beendeten Partie (Online, Kampagne oder Tutorial)\n/analyse online – letzte Online-Partie\n/analyse kampagne – letztes Kampagnenkapitel\n/analyse tutorial – letztes Tutorial\n/analyse solo – letztes Einzelspiel\n/hilfe – dieser Zettel';

/* Das Kennwort, das Telegram bei jedem Aufruf mitschickt, entsteht aus dem Bot-Schlüssel – so braucht es kein drittes Geheimnis */
export async function hakenGeheimnis(token){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('wolpi-haken:'+token));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}

const tg=(env,m,body)=>fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+m,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>({ok:false}));
const holJson=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
const stand=g=>{try{return g&&g.state?(typeof g.state==='string'?JSON.parse(g.state):g.state):null}catch(e){return null}};

/* Welche Art meint der Text? '' = neueste aus Online, Kampagne, Tutorial */
export function artAus(text){const t=String(text||'').toLowerCase();
  return /online|mehrspieler/.test(t)?'online':/kampagne|kapitel|campaign/.test(t)?'kampagne':/tutorial|schule/.test(t)?'tutorial':/solo|einzel/.test(t)?'solo':''}

/* Letzte beendete Partie der Art suchen und den Bericht bauen; null = nichts gefunden */
export async function letzterBericht(env,art){
  const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY||''),liste=await holJson(S+'/reports?k='+k+'&n=3000');
  if(!liste||!liste.reports)throw new Error('Berichtsliste nicht erreichbar');
  const L=liste.reports,K=kandidaten(L,art);
  /* Online-Partien stehen mit dem Tag des Anlegens in der Liste; ob und wann sie zu Ende gingen, weiß nur der Spielstand (höchstens 6 nachsehen) */
  let on=null,n=0;
  for(const c of K.filter(c=>c.online)){if(++n>6)break;const g=await holJson(S+'/games/'+c.r.id+'?k='+k),st=stand(g);
    if(g&&g.over&&st&&(st.hist||[]).length>2&&(!on||g.updated>on.g.updated))on={c,g,st}}
  for(const c of K.filter(c=>!c.online)){if(on&&on.g.updated>c.t)break;const g=await holJson(S+'/games/'+c.r.id+'?t='+c.r.token),st=stand(g);if(!st)continue;
    return bericht({meta:c.r.meta,st,D,extra:zusatz(L,c.r,null)})}
  return on?bericht({meta:{online:on.g.id},st:on.st,D,extra:zusatz(L,on.c.r,on.g)}):null}

let stickerIds=null;
async function stickerId(env,name){
  if(!stickerIds){const ich=await tg(env,'getMe',{});if(!ich.ok)return null;const s=await tg(env,'getStickerSet',{name:'heroes_of_chiemgau_by_'+ich.result.username});if(!s.ok)return null;stickerIds=s.result.stickers.map(x=>x.file_id)}
  const i=STICKER.indexOf(name);return i>=0?stickerIds[i]:null}

export async function antworte(env,msg){
  const chat=msg.chat.id,text=String(msg.text||'').trim(),m=text.match(/^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/),privat=msg.chat.type==='private';
  const cmd=m?m[1].toLowerCase():'',sende=(html,leise)=>tg(env,'sendMessage',{chat_id:chat,text:html,parse_mode:'HTML',link_preview_options:{is_disabled:true},disable_notification:!!leise});
  if(cmd==='start'||cmd==='hilfe'||cmd==='help')return sende(HILFE);
  if(/^analy/.test(cmd)||(!m&&privat&&/analy|bericht/i.test(text))){
    const art=artAus(m?m[2]:text);await tg(env,'sendChatAction',{chat_id:chat,action:'typing'});
    let b;try{b=await letzterBericht(env,art)}catch(e){return sende('🐇 Im Archiv klemmt eine Schublade – ich komme gerade nicht an die Spielberichte. Versuch es gleich noch einmal.')}
    if(!b)return sende('🐇 Dazu liegt nichts im Archiv: keine beendete Partie'+(art?' dieser Art':'')+' gefunden.');
    let nr=0;for(const t of b.teile){const r=await sende(t,nr++>0);/* nur die erste Nachricht klingelt */if(!r.ok)await tg(env,'sendMessage',{chat_id:chat,disable_notification:true,text:t.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')})}  /* notfalls ohne Auszeichnung */
    const id=await stickerId(env,b.sticker);if(id)await tg(env,'sendSticker',{chat_id:chat,sticker:id,disable_notification:true});
    return}
  if(privat&&text)return sende('🐇 Das habe ich nicht verstanden – ich bin Bote, kein Gelehrter.\n\n'+HILFE)}

export default {
  async fetch(req,env,ctx){
    const u=new URL(req.url);
    if(req.method==='POST'&&u.pathname==='/tg'){
      if(!env.TELEGRAM_BOT_TOKEN||req.headers.get('x-telegram-bot-api-secret-token')!==await hakenGeheimnis(env.TELEGRAM_BOT_TOKEN))return new Response('nein',{status:403});
      let up=null;try{up=await req.json()}catch(e){}
      const msg=up&&(up.message||up.edited_message);
      if(msg&&msg.chat&&msg.text){const p=antworte(env,msg).catch(()=>{});if(ctx&&ctx.waitUntil)ctx.waitUntil(p);else await p}
      return new Response('ok')}
    return new Response('Wolpi, der Chiemgauer Bote: '+(env.TELEGRAM_BOT_TOKEN&&env.REPORT_KEY?'im Dienst':'wartet auf seine Schlüssel'),{headers:{'content-type':'text/plain; charset=utf-8'}})}
};
