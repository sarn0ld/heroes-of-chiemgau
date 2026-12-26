// Wolpi, der Chiemgauer Bote – Telegram-Bot als eigener Cloudflare Worker (getrennt vom Online-Server des Spiels).
// Telegram ruft POST /tg auf (Webhook). Wolpi kennt: /analyse [online|kampagne|tutorial|solo] [kämpfe|helden|…|alles], /hilfe, /start
// und die Knöpfe unter seinem Kurzbericht (callback_query). Dazu die öffentliche Webseite /b (Übersicht) und /b/<art>/<kennung> (ein Bericht).
// Geheimnisse des Workers: TELEGRAM_BOT_TOKEN (von @BotFather), REPORT_KEY (Leseschlüssel der Spielberichte am Online-Server).
// Der Bot liest nur (Berichtsliste und Spielstände) und schreibt nichts ins Spiel.
import {bericht,geraet,DOOF} from './analyse.mjs';
import {kandidaten,zusatz,artVon,eigen,eigenOnline} from './auswahl.mjs';
import {geraetAus,spitznamen,nenn,SPITZ_RE} from './geraete.mjs';
import {changelogAus,neuesText} from './neues.mjs';
import {SET,STICKER,stickerZu,stickerEnde} from './sticker.mjs';
import {spruch,beutelSetzen,beutelHolen,beutelGeaendert} from './sprueche.mjs';
import {zeitAus,uhr,berlin} from './zeitraum.mjs';
import {wocheFaellig,wochenbote,beendetePartien,wocheNaechste,tagText} from './woche.mjs';
import {neuesVonWolpi,WOLPI_NEU} from './wolpi-neues.mjs';
import {seiteBericht,seiteListe} from './seite.mjs';
import WOLPI from './wolpi-bild.mjs';
import D from './spieldaten.json' with {type:'json'};

const SERVER='https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev';
const BOT='ChiemgauerBoteBot';
const SPIELSEITE='https://heroes-of-chiemgau.pages.dev/';
const BASIS='https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev';   /* eigene Adresse, für den Knopf „Ganzer Bericht“ */
const HILFE_REST='\n\n'+
  '/analyse – Kurzbericht zur letzten beendeten Partie (Online, Kampagne oder Tutorial); die Einzelheiten gibt es über die Knöpfe darunter (in Gruppen als kleines Fenster nur für dich)\n'+
  '/analyse online · kampagne · tutorial · solo – letzte Partie dieser Art\n/analyse kämpfe · helden · verlauf · alles – gleich mit diesem Abschnitt\n/stand – was gerade läuft: Online-Partien (wer ist am Zug?), Kampagne und Tutorial\n/stand online · kampagne · tutorial · solo – nur diese Art\n/gespielt gestern · heute · diese woche · gestern nach 20 uhr – wer in der Zeit gespielt hat, je Gerät\n/neues – was zuletzt neu ins Spiel kam\n/chiemgaubote an – (in der Gruppe, nur Admins) dort melde ich von selbst beendete Online-Partien und geschaffte Kampagnen, Neues im Spiel und sonntags um 18 Uhr den Wochenboten; /chiemgaubote aus stellt es ab („Wolpi, wie war die Woche?“ zeigt die letzte Ausgabe)\n/hilfe – dieser Zettel\n\nIn der Gruppe höre ich auch auf meinen Namen: „Wolpi, Analyse“, „Wolpi, wie war das letzte Spiel?“, „Wolpi, Kämpfe der Kampagne“, „Wolpi, gibt es gerade Solo-Partien?“, „Wolpi, hat gestern nach 20 Uhr jemand gespielt?“, „Wolpi, letztes Spiel auf dem Pixel 8“, „Wolpi, wie spielt das Pixel 8?“, „Wolpi, wie lief Kapitel 4?“ – und danach „und die davor?“.\nFehler oder Wünsche fürs Spiel? Sag es mir („Wolpi, ich habe einen Bug gefunden: …“), ich schreibe es für den Baumeister auf. Für Witze, Orakel und Geplauder bin ich auch zu haben.\nFragen kannst du mich auch: Wer hat gewonnen? · Was ist neu? · Wo kann ich spielen? · Wo sind alle Berichte? · Statistik · Hast du einen Tipp? · Wer bist du? · Wo gibt es deine Sticker?\n\nAlle Berichte zum Blättern: '+BASIS+'/b';

/* Das Kennwort, das Telegram bei jedem Aufruf mitschickt, entsteht aus dem Bot-Schlüssel – so braucht es kein drittes Geheimnis */
export async function hakenGeheimnis(token){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('wolpi-haken:'+token));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}

const tg=(env,m,body)=>(env.TG||fetch)('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+m,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>({ok:false}));
/* Zum Online-Server über die direkte Verbindung SPIEL (wrangler.toml): Zwei Worker desselben Kontos erreichen sich über die öffentliche Adresse nicht (Cloudflare-Fehler 1042). Ohne die Verbindung (Tests, lokal) normal übers Netz. */
const holJson=async(env,u)=>{try{const r=await (env&&env.SPIEL?env.SPIEL.fetch(u):fetch(u));return r.ok?await r.json():null}catch(e){return null}};
const stand=g=>{try{return g&&g.state?(typeof g.state==='string'?JSON.parse(g.state):g.state):null}catch(e){return null}};

/* Welche Art meint der Text? '' = neueste aus Online, Kampagne, Tutorial */
export function artAus(text){const t=String(text||'').toLowerCase();
  return /online|mehrspieler|multiplayer/.test(t)?'online':/kamp[aeo]\w*n|kapitel|campaign/.test(t)?'kampagne':/tutor|schule/.test(t)?'tutorial':/solo|einzel|singleplayer/.test(t)?'solo':''}   /* auch vertippt: „Kampanien“, „Kampange“ – „Kampf“ zählt nicht */
/* Welche Karte? (meta.map) – „mein Berg-Spiel“, „hinter dem Berg“, „in Wasserburg“, „Teams hinterm Berg“ (vor dem einfachen Berg prüfen) */
export function karteAus(text){const t=String(text||'').toLowerCase();
  return /teams? hinter(m| dem) berg|team-?berg|berg zu (acht|8)\b|berg mit teams/.test(t)?'teamberg':/\bberg\b|hinter(m| dem) berg|bergspiel|berg-?partie/.test(t)?'hinterm':/wasserburg/.test(t)?'wasserburg':/haberer|habsburg|große karte|grosse karte/.test(t)?'hh':/zufallskarte|zufällige karte/.test(t)?'random':/chiemgau-?karte|karte chiemgau|auf (der )?chiemgau/.test(t)?'chiemgau':''}
/* „das längste Spiel“, „das wo ich so lang gespielt hab“: die Partie mit den meisten Tagen */
export const LAENGSTE=/längst|am längsten|lang(e)? gespielt|meisten tage/i;
/* Welcher Abschnitt ist gemeint? '' = nur der Kurzbericht */
export function teilAus(text){const t=String(text||'').toLowerCase().replace(/längst\w*|lang(e)? gespielt/g,'');
  return /alles|ausführlich|lang/.test(t)?'alles':/kampf|kämpf/.test(t)?'kampf':/held/.test(t)?'helden':/verlauf|stärke|kurve/.test(t)?'verlauf':/land|geld|gold|städte|minen/.test(t)?'land':/moment|zeitleiste/.test(t)?'momente':/ziel|aufgabe/.test(t)?'ziele':/urteil|auszeichnung|brezen/.test(t)?'preise':''}

const holListe=async env=>{const l=await holJson(env,(env.SERVER||SERVER)+'/reports?k='+encodeURIComponent(env.REPORT_KEY||'')+'&n=3000');if(!l||!l.reports)throw new Error('Berichtsliste nicht erreichbar');return l.reports.filter(r=>!eigen(r.meta)&&(r.meta||{}).kind!=='grafik')};   /* ohne die Testgeräte des Spielers und ohne Grafik-Protokolle (nur Fehlersuche, keine Partie) */
const beendet=(g,st)=>g&&g.over&&!eigenOnline(g)&&st&&(st.hist||[]).length>2;
/* Letzte beendete Partie der Art suchen (oder genau die mit dieser Kennung) und den Bericht bauen; null = nichts gefunden */
/* Welches Kapitel der Kampagne meint der Text? „Kapitel 4“, „Kapitel IV“, „viertes Kapitel“ oder der Name („Des Abtes Segen“). Liefert die Nummer ab 0, -1 = keines, 99 = gibt es nicht */
const KAP_C='maibaum';
export function kapAus(text){const t=String(text||'').toLowerCase(),ms=D.c[KAP_C].ms,R={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8},O=['erste','zweite','dritte','vierte','fünfte','sechste','siebte','achte'];
  for(let i=0;i<ms.length;i++)if(t.includes(String(ms[i].n).toLowerCase()))return i;
  let m=t.match(/kapitel\s*(?:nr\.?\s*|nummer\s*)?(\d{1,2})(?!\d)/),n=m?+m[1]:0;
  if(!n&&(m=t.match(/kapitel\s+(viii|vii|vi|iv|v|iii|ii|i)(?![a-zäöüß])/)))n=R[m[1]];
  if(!n){const o=O.findIndex(w=>new RegExp('(^|[^a-zäöüß])'+w+'[snrm]?\\s+kapitel').test(t));if(o>=0)n=o+1}
  return !n?-1:n<=ms.length?n-1:99}
/* Der Bericht zur letzten beendeten Partie – oder, mit W.zurueck, zur soundsovielten davor; W.kap = nur dieses Kapitel der Kampagne */
export async function letzterBericht(env,art,id,L,ger,W){
  const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY||''),kap=W&&W.kap>=0?KAP_C+':'+W.kap:'';L=L||await holListe(env);if(kap)art='kampagne';
  /* Mit Gerät: nur Berichte von dort – ohne Art dann auch Einzelspiele; Online-Partien fallen weg (ihr Eintrag in der Liste kennt kein Gerät) */
  const karte=W&&W.karte||'';   /* mit Karte ohne Art: auch Einzelspiele (Hinterm Berg, Wasserburg … sind fast immer Einzelspiele) */
  const K=((ger||karte)&&!art&&!id?['kampagne','tutorial','solo',...(karte?['online']:[])].flatMap(a=>kandidaten(L,a)).sort((a,b)=>b.t-a.t):kandidaten(L,id?(art||'solo'):art)).filter(c=>(!id||c.r.id===id)&&(!ger||(!c.online&&ger.f(c.r.meta||{})))&&(!kap||(c.r.meta||{}).camp===kap)&&(!karte||(!c.online&&(c.r.meta||{}).map===karte)));
  const mit=(b,i)=>Object.assign(b,{id:i});
  /* Online-Partien stehen mit dem Tag des Anlegens in der Liste; ob und wann sie zu Ende gingen, weiß nur der Spielstand (höchstens 6 nachsehen) */
  const alle=K.filter(c=>!c.online).map(c=>({c,t:c.t}));let n=0,rest=W&&W.zurueck>0?W.zurueck:0;
  for(const c of K.filter(c=>c.online)){if(++n>6)break;const g=await holJson(env,S+'/games/'+c.r.id+'?k='+k),st=stand(g);if(beendet(g,st))alle.push({c,t:g.updated,g,st})}
  const tage=e=>(e.c.r.meta||{}).day||(e.st&&e.st.day)||0;   /* „die längste“: die meisten Tage zuerst */
  for(const e of alle.sort((a,b)=>W&&W.lang?tage(b)-tage(a)||b.t-a.t:b.t-a.t)){if(rest>0){rest--;continue}
    if(e.g)return mit(bericht({meta:{online:e.g.id},st:e.st,D,extra:zusatz(L,e.c.r,e.g)}),e.g.id);
    const g=await holJson(env,S+'/games/'+e.c.r.id+'?t='+e.c.r.token),st=stand(g);if(!st)continue;
    return mit(bericht({meta:e.c.r.meta,st,D,extra:zusatz(L,e.c.r,null)}),e.c.r.id)}
  return null}

/* Kapitel 3 hat keinen Gegner, nur einen Verbündeten: „Stefan mit David“ statt „gegen“ */
const nurFreunde=pl=>pl.length>1&&pl[0].team!=null&&pl.every(p=>p.team===pl[0].team),gegenWen=pl=>pl.map(p=>p.n).join(nurFreunde(pl)?' mit ':' gegen ');
/* Archiv für die Webseite: alle beendeten Partien (auch Einzelspiele), neueste zuerst – nur Kopfdaten, keine Stände außer bei Online-Partien */
export async function archiv(env,L){
  const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY||''),E=[],da=new Set();L=L||await holListe(env);
  for(const r of L){const m=r.meta||{},a=artVon(m);if(m.kind!=='ende'||a==='online'||da.has(r.id))continue;da.add(r.id);
    const c=String(m.camp||'').split(':'),kap=D.c[c[0]],mis=kap&&kap.ms[+c[1]],pl=m.pl||[];
    E.push({art:a,id:r.id,t:r.t,titel:a==='kampagne'?'Kampagne · Kapitel '+(+c[1]+1)+(mis?' „'+mis.n+'“':''):a==='tutorial'?'Tutorial':'Einzelspiel · '+(D.m[m.map]||'Karte'),
      wer:gegenWen(pl)+(m.day?' · '+m.day+' Tage':''),sieger:pl[m.win]&&!(pl[m.win].ai&&nurFreunde(pl))?pl[m.win].n:''})}
  const on=await Promise.all(L.filter(r=>(r.meta||{}).kind==='online').slice(0,6).map(async r=>{const g=await holJson(env,S+'/games/'+r.id+'?k='+k),st=stand(g);if(!beendet(g,st))return null;const P=st.players||[];
    return {art:'online',id:r.id,t:g.updated||r.t,titel:'Online-Partie · '+(D.m[st.map]||'Karte'),wer:P.map(p=>p.name).join(' gegen ')+(st.day?' · '+st.day+' Tage':''),sieger:P.filter(p=>!p.out).length<P.length?P.filter(p=>!p.out).map(p=>p.name).join(' und '):''}}));
  return E.concat(on.filter(Boolean)).sort((a,b)=>b.t-a.t)}

/* Webseite: /b = Übersicht, /b/<art>/<kennung> = ein Bericht mit Pfeilen zum älteren und neueren */
const html=(t,status)=>new Response(t,{status:status||200,headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=120','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"}});
export async function seite(env,u){
  if(!env.REPORT_KEY)return html(seiteListe([],''),503);
  const m=u.pathname.match(/^\/b\/(online|kampagne|tutorial|solo)\/([\w-]{1,40})$/);let L;try{L=await holListe(env)}catch(e){return html(seiteListe([],''),502)}
  const E=await archiv(env,L);
  if(!m){const f=u.searchParams.get('art');return html(seiteListe(E.slice(0,60),['online','kampagne','tutorial','solo'].includes(f)?f:''))}
  const b=await letzterBericht(env,m[1],m[2],L);if(!b)return html(seiteListe(E.slice(0,60),''),404);
  const i=E.findIndex(e=>e.id===m[2]&&e.art===m[1]),adr=e=>e?'/b/'+e.art+'/'+e.id:null;
  return html(seiteBericht(b,{aelter:i>=0?adr(E[i+1]):null,neuer:i>0?adr(E[i-1]):null}))}

/* ---- Gedächtnis: ein Durable Object mit ein paar Werten (Gruppe, bis wohin gemeldet, letzter Changelog-Eintrag) ---- */
export class Merker{constructor(state){this.s=state.storage}
  async fetch(req){const k=new URL(req.url).searchParams.get('k')||'';if(req.method==='PUT'){await this.s.put(k,await req.json());return new Response('ok')}
    if(req.method==='DELETE'){await this.s.delete(k);return new Response('ok')}return Response.json((await this.s.get(k))??null)}}
/* In Tests steht env.MERK schon da (Nachbildung); sonst über das Durable Object */
const merk=env=>{if(env.MERK)return env.MERK;if(!env.MERKER)return null;const o=env.MERKER.get(env.MERKER.idFromName('wolpi')),u=k=>'https://merker/?k='+encodeURIComponent(k);
  return {lies:async k=>(await o.fetch(u(k))).json(),schreib:(k,v)=>o.fetch(u(k),{method:'PUT',body:JSON.stringify(v)}),vergiss:k=>o.fetch(u(k),{method:'DELETE'})}};

/* ---- Sticker aus dem Set „Wolpi“ ----
   Bremse (Wunsch des Spielers): von sich aus höchstens ein Sticker je Viertelstunde und Chat; ist Wolpi direkt angesprochen, auch öfter.
   Die Kennungen der Sticker holt er bei Telegram und merkt sie sich sechs Stunden. Geht etwas schief, bleibt der Sticker einfach weg. */
const BREMSE=15*60000,FADEN=10*60000,SELTEN=3*36e5;
async function stickerKennung(env,name){const i=STICKER.indexOf(name);if(i<0)return null;const M=merk(env),jetzt=Date.now();
  let c=M&&await M.lies('sticker');
  if(!c||jetzt-c.t>6*3600e3||!c.ids[i]){const r=await tg(env,'getStickerSet',{name:SET});if(!r.ok||!r.result||!r.result.stickers)return c&&c.ids[i]||null;
    c={t:jetzt,ids:r.result.stickers.map(x=>x.file_id)};if(M)await M.schreib('sticker',c)}
  return c.ids[i]||null}
/* Zu langen Antworten (Berichte, Listen, Eilmeldungen) kein Sticker – Sticker nur mit einem kurzen Satz oder ganz allein (Wunsch des Spielers, 12/2026) */
export const zuLang=t=>{const p=String(t||'').replace(/<[^>]+>/g,'').trim();return p.length>160||p.split('\n').filter(x=>x.trim()).length>2};
export async function klebe(env,chat,name,direkt,text){try{if(!name||(text!=null&&zuLang(text)))return false;const M=merk(env),k='kleb:'+chat,jetzt=Date.now();
    /* Sticker sind ein Höhepunkt, kein Dauerzustand (Wunsch des Spielers, 12/2026): zu Antworten und auf Wörter im Chat nur noch selten –
       höchstens einer je Chat in drei Stunden (SELTEN) und auch dann nur gelegentlich (Antworten etwa jede vierte, Wörter im Chat jede zweite Gelegenheit).
       Nur vor Wolpis eigenen Meldungen (Eilmeldung, Extrablatt) und beim An- und Ausschalten kommt er verlässlich ('fest', Bremse eine Viertelstunde).
       env.STICKER_IMMER stellt für ältere Tests das frühere Verhalten her (angesprochen immer, sonst Viertelstunde). */
    if(env.STICKER_IMMER){if(direkt!==true&&direkt!=='schalt'){if(!M)return false;const zuletzt=await M.lies(k);if(zuletzt&&jetzt-zuletzt<BREMSE)return false}}
    else{if(!M)return false;const zuletzt=await M.lies(k),fest=direkt==='fest'||direkt==='schalt';if(zuletzt&&jetzt-zuletzt<(fest?BREMSE:SELTEN))return false;if(!fest&&Math.random()>=(direkt?0.25:0.5))return false}
    const id=await stickerKennung(env,name);if(!id)return false;if(M)await M.schreib(k,jetzt);
    return !!(await tg(env,'sendSticker',{chat_id:chat,sticker:id,disable_notification:true})).ok}catch(e){return false}}

/* ---- /stand: laufende Online-Partien, wer am Zug ist und wie lange schon ---- */
const escT=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const dauer=ms=>{const m=Math.max(0,Math.round(ms/60000));return m<60?m+' Min.':m<2880?Math.round(m/60)+' Std.':Math.round(m/1440)+' Tagen'};
const WARTEN=['Der schläft wohl im Heu.','Ich klopfe gleich mal mit dem Geweih an.','Vielleicht in einen Brunnen gefallen?','So lange brauche nicht einmal ich für einen Brief.','Die Truppen stehen sich schon die Beine in den Bauch.'];
/* Läuft die Partie wirklich? Liegen gelassene zählen nicht (12/2026: /stand zeigte vier davon, 8–14 Tage alt):
   in den letzten 7 Tagen bewegt, alle Plätze besetzt (keiner „wählt noch“), mindestens zwei Menschen noch im Spiel */
const STAND_TAGE=7;
const laeuft=(st,seit)=>{const P=(st.players||[]).filter(p=>!p.out);return seit<STAND_TAGE*864e5&&!(st.players||[]).some(p=>/wählt noch/.test(p.name||''))&&P.filter(p=>!p.ai).length>=2};
const aufstellung=P=>{const M=P.filter(p=>!p.out&&!p.ai).map(p=>p.name),c=P.filter(p=>!p.out&&p.ai).length;return M.join(', ')+(c?' · '+(c===1?'ein Computer':c+' Computer'):'')};
/* Offene Partien ohne Online-Server (Kampagne, Tutorial, Einzelspiel) aus der Berichtsliste: je Gerät und Art nur die zuletzt begonnene
   (ein Gerät hat je Art nur einen Stand; ältere ohne Ende sind überschrieben), kein Ende und kein Abbruch gemeldet, in den letzten 3 Tagen gespielt */
const OFFEN_TAGE=3,ARTWORT={online:'keine Online-Partie',kampagne:'keine Kampagnen-Partie',tutorial:'keine Tutorial-Partie',solo:'kein Einzelspiel'};
export function offene(L,arten,jetzt){const G=new Map();
  for(const r of L){const m=r.meta||{},a=artVon(m);if(!m.gid||a==='online')continue;let g=G.get(m.gid);if(!g)G.set(m.gid,g={art:a,uid:m.uid||'',erst:r.t,letzt:r,zu:false,teil:0});
    if(r.t<g.erst)g.erst=r.t;if(r.t>g.letzt.t)g.letzt=r;if(m.kind==='ende'||m.kind==='abort')g.zu=true;const t=String(m.kind||'').match(/^camp:teil(\d+)$/);if(t)g.teil=Math.max(g.teil,+t[1])}
  const neu=new Map();for(const g of G.values()){if(!g.uid)continue;const k=g.uid+'|'+g.art+'|'+String((g.letzt.meta.camp||'').split(':')[0]),a=neu.get(k);if(!a||g.erst>a.erst)neu.set(k,g)}
  return [...neu.values()].filter(g=>!g.zu&&arten.includes(g.art)&&jetzt-g.letzt.t<OFFEN_TAGE*864e5).sort((a,b)=>b.letzt.t-a.letzt.t).slice(0,8)}
const offenZeile=(g,jetzt,N)=>{const m=g.letzt.meta,c=String(m.camp||'').split(':'),kap=D.c[c[0]],mis=kap&&kap.ms[+c[1]],pl=m.pl||[];
  const kopf=g.art==='kampagne'?'📜 <b>Kampagne · Kapitel '+(+c[1]+1)+(mis?' „'+escT(mis.n)+'“':'')+'</b>':g.art==='tutorial'?'🎒 <b>Tutorial</b>'+(mis&&mis.parts?' · Abschnitt '+(g.teil||1)+(mis&&mis.parts?' von '+(Array.isArray(mis.parts)?mis.parts.length:mis.parts):''):''):'⚔️ <b>Einzelspiel · '+escT(D.m[m.map]||'Karte')+'</b>';
  /* Im Tutorial sagt die Aufstellung nichts (immer Juli, Heinz kommt erst am Schluss); das Gerät ohne Systemversion, damit die Zeile am Handy nicht umbricht */
  const wer=g.art==='tutorial'?'':g.art==='solo'?aufstellung(pl.map(p=>({name:p.n,ai:p.ai}))):gegenWen(pl),ger=nenn(m,N);
  return kopf+' · Tag '+(m.day||1)+(wer?'\n'+escT(wer):'')+'\nZuletzt gespielt vor '+dauer(jetzt-g.letzt.t)+(ger?' · '+escT(ger):'')};
/* art: '' = Online, Kampagne und Tutorial (Einzelspiele nur auf Wunsch, wie bei /analyse) */
export async function standText(env,jetzt,art){
  const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY||''),L=await holListe(env);jetzt=jetzt||Date.now();
  const arten=art?[art]:['online','kampagne','tutorial'],N=await geraeteNamen(env,L),off=offene(L,arten,jetzt).map(g=>offenZeile(g,jetzt,N));
  const G=!arten.includes('online')?[]:(await Promise.all(L.filter(r=>(r.meta||{}).kind==='online').sort((a,b)=>b.t-a.t).slice(0,12).map(r=>holJson(env,S+'/games/'+r.id+'?k='+k))))
    .map(g=>({g,st:stand(g)})).filter(x=>x.g&&!x.g.over&&x.st&&!eigenOnline(x.g)&&laeuft(x.st,jetzt-(x.g.updated||0))).sort((a,b)=>b.g.updated-a.g.updated).slice(0,6);
  if(!G.length&&!off.length)return {text:'🐰 <b>Stand der Dinge</b>\nGerade läuft '+(art?ARTWORT[art]:'keine Partie')+'. '+spruch('friedlich'),sticker:'schlafen'};
  let lahm=false;
  const z=G.map(({g,st})=>{const P=st.players||[],dran=P[st.cur]||{},seit=jetzt-(g.updated||jetzt),faul=seit>2*864e5&&!dran.ai;if(faul)lahm=true;
    return '🗺️ <b>'+escT(D.m[st.map]||'Karte')+'</b> · Tag '+(st.day||1)+'\n'+escT(aufstellung(P))+'\n'+(dran.ai?'Der Computer rechnet.':'Am Zug: <b>'+escT(dran.name||'?')+'</b>, seit '+dauer(seit)+'.')+(faul?' <i>'+WARTEN[Math.floor(seit/864e5)%WARTEN.length]+'</i>':'')});
  return {text:'🐰 <b>Stand der Dinge</b>\n\n'+z.concat(off).join('\n\n'),sticker:!G.length?'bin-unterwegs':lahm?'wo-bleibst-du':'wer-ist-dran'}}

/* Spitznamen der Geräte: Zuordnung aus dem Gedächtnis holen, neue Geräte ergänzen und merken */
async function geraeteNamen(env,L){const M=merk(env);let g={};try{g=(M&&await M.lies('spitz'))||{}}catch(e){}const r=spitznamen(L,g);if(r.neu&&M)try{await M.schreib('spitz',r.gemerkt)}catch(e){}return r.namen}

/* ---- „Wolpi, was geht?“ – ab und zu erzählt er dazu, was gerade los ist (Wunsch des Spielers) ----
   Mögliche Zusätze: gerade wird gespielt (Bericht in der letzten halben Stunde), eine Partie ging in den letzten sechs Stunden zu Ende,
   im Spiel kam in den letzten zwei Tagen etwas Neues, Wolpi selbst hat in den letzten drei Tagen etwas gelernt. Ohne Namen und Kennungen. */
export async function wasLos(env,jetzt){jetzt=jetzt||Date.now();const out=[];let L=[],N=null;try{L=await holListe(env);N=await geraeteNamen(env,L)}catch(e){}
  const off=L.filter(r=>{const m=r.meta||{};return artVon(m)!=='online'&&(m.dev||m.m||m.scr)}).sort((a,b)=>b.t-a.t),ger=m=>nenn(m,N).replace(/,.*$/,'');
  const was=m=>{const a=artVon(m),c=String(m.camp||'').split(':');return a==='kampagne'?'Kapitel '+(+c[1]+1)+' der Kampagne':a==='tutorial'?'das Tutorial':'ein Einzelspiel'};
  const live=off.find(r=>jetzt-r.t<30*60000&&r.meta.kind!=='ende'&&r.meta.kind!=='abort');if(live)out.push('Gerade wird gespielt: auf <b>'+escT(ger(live.meta))+'</b> läuft '+escT(was(live.meta))+'.');
  const ende=off.find(r=>r.meta.kind==='ende'&&jetzt-r.t<6*36e5);if(ende){const m=ende.meta,sieg=(m.pl||[])[m.win]&&!m.pl[m.win].ai;
    out.push('Vor '+dauer(jetzt-ende.t)+' ist auf <b>'+escT(ger(m))+'</b> '+escT(was(m))+' zu Ende gegangen – '+(sieg?'gewonnen':'verloren')+', an Tag '+(m.day||1)+'.')}
  try{const M=merk(env),c=M&&await M.lies('chgNeu');if(c&&c.text&&jetzt-c.t<2*864e5)out.push('Im Spiel gibt es etwas Neues: '+escT(c.text.length>140?c.text.slice(0,137)+'…':c.text))}catch(e){}
  {const e=WOLPI_NEU[WOLPI_NEU.length-1],d=String(e[1]).match(/^(\d+)\.(\d+)\./),j=new Date(jetzt);if(d){let t=Date.UTC(j.getUTCFullYear(),+d[2]-1,+d[1]);if(t>jetzt+864e5)t=Date.UTC(j.getUTCFullYear()-1,+d[2]-1,+d[1]);
      if(jetzt-t<3*864e5)out.push('Ich habe übrigens etwas Neues gelernt: '+escT(e[2]))}}
  return out}

/* ---- „Wer ist der Beste?“ – ausweichen und eine Bestmarke nennen (Wunsch des Spielers: keine ganze Rangliste) ----
   Einzelne Bestmarken aus der Berichtsliste, je Gerät (ohne Namen und Kennungen): schnellster Sieg, meiste Siege, meiste beendete Partien, meiste Partien
   gegen brutale Computer, meiste Anläufe in einem Kapitel, längste Partie, weitestes Kapitel. Bei jeder Frage kommt die nächste (reihum je Chat). */
export function bestmarken(L,N,karte){if(karte)L=L.filter(r=>(r.meta||{}).map===karte);const G=new Map(),kap=c=>{const x=String(c||'').split(':'),k=D.c[x[0]],mi=k&&k.ms[+x[1]];return x[0]==='tut'?'das Tutorial':'Kapitel '+(+x[1]+1)+(mi?' „'+mi.n+'“':'')};
  for(const r of L){const m=r.meta||{},a=artVon(m);if(!m.gid||!m.uid||a==='online'||!(m.dev||m.m||m.scr))continue;let g=G.get(m.gid);if(!g)G.set(m.gid,g={uid:m.uid,art:a,camp:m.camp||'',m,ende:null,brutal:false});
    if((m.pl||[]).some(p=>p.ai&&p.diff==='brutal'))g.brutal=true;if(m.kind==='ende'){g.ende=m;g.sieg=!!((m.pl||[])[m.win]&&!m.pl[m.win].ai)}}
  const spiele=[...G.values()],name=uid=>{const g=spiele.find(x=>x.uid===uid);return nenn(g.m,N).replace(/,.*$/,'')},zaehl=(liste,key)=>{const z=new Map();for(const g of liste){const k=key(g);z.set(k,(z.get(k)||0)+1)}return [...z].sort((a,b)=>b[1]-a[1])};
  const out=[],zu=(k,t)=>out.push({k,t}),siege=spiele.filter(g=>g.ende&&g.sieg),fertig=spiele.filter(g=>g.ende);
  {const k=siege.filter(g=>g.art==='kampagne'&&g.ende.day>0).sort((a,b)=>a.ende.day-b.ende.day)[0];if(k)zu('schnellK','Den schnellsten Sieg in der Kampagne hat <b>'+escT(name(k.uid))+'</b> geholt: '+escT(kap(k.camp))+' in '+k.ende.day+' Tagen.')}
  {const k=siege.filter(g=>g.art==='solo'&&g.ende.day>0).sort((a,b)=>a.ende.day-b.ende.day)[0];if(k)zu('schnellS','Das schnellste gewonnene Einzelspiel kommt von <b>'+escT(name(k.uid))+'</b>: '+escT(D.m[k.ende.map]||'Karte')+' in '+k.ende.day+' Tagen.')}
  {const z=zaehl(siege,g=>g.uid)[0];if(z&&z[1]>1)zu('siege','Die meisten Siege stehen bei <b>'+escT(name(z[0]))+'</b>: '+z[1]+'.')}
  {const z=zaehl(fertig,g=>g.uid)[0];if(z&&z[1]>1)zu('fleiss','Am fleißigsten ist <b>'+escT(name(z[0]))+'</b>: '+z[1]+' Partien zu Ende gespielt.')}
  {const z=zaehl(siege.filter(g=>g.brutal),g=>g.uid);const v=zaehl(spiele.filter(g=>g.brutal),g=>g.uid)[0];
    const ak=karte?' auf '+(D.m[karte]||'dieser Karte'):'';
    zu('brutalSieg',z.length?'Gegen brutale Computer'+ak+' gewonnen '+(z.length===1?'hat bisher nur <b>'+escT(name(z[0][0]))+'</b>'+(z[0][1]>1?' ('+z[0][1]+'-mal)':'')+'.':'haben schon '+z.length+' Geräte: '+z.map(x=>'<b>'+escT(name(x[0]))+'</b>'+(x[1]>1?' ('+x[1]+'-mal)':'')).join(', ')+'.'):v?'Gegen brutale Computer'+ak+' hat noch keiner gewonnen'+' – <b>'+escT(name(v[0]))+'</b> hat es '+v[1]+'-mal versucht.':'Gegen brutale Computer'+ak+' hat noch keiner gespielt'+'.')}
  {const z=zaehl(spiele.filter(g=>g.brutal),g=>g.uid)[0];if(z)zu('brutal','Die meisten Partien gegen brutale Computer hat <b>'+escT(name(z[0]))+'</b> gewagt: '+z[1]+'.')}
  {const z=zaehl(spiele.filter(g=>g.art==='kampagne'),g=>g.uid+'|'+g.camp)[0];if(z&&z[1]>2){const [u,c]=z[0].split('|');zu('zaeh','Am hartnäckigsten ist <b>'+escT(name(u))+'</b>: '+z[1]+' Anläufe in '+escT(kap(c))+'.')}}
  {const k=fertig.filter(g=>g.ende.day>0).sort((a,b)=>b.ende.day-a.ende.day)[0];if(k)zu('lang','Die längste Partie hat <b>'+escT(name(k.uid))+'</b> durchgestanden: '+k.ende.day+' Tage.')}
  {const k=siege.filter(g=>g.art==='kampagne').sort((a,b)=>+String(b.camp).split(':')[1]-+String(a.camp).split(':')[1])[0],ms=D.c.maibaum.ms.length;
    if(k){const i=+String(k.camp).split(':')[1],wer=[...new Set(siege.filter(g=>g.art==='kampagne'&&+String(g.camp).split(':')[1]===i).map(g=>g.uid))];zu('weit',i+1>=ms?'Die ganze Kampagne geschafft '+(wer.length===1?'hat bisher nur <b>'+escT(name(wer[0]))+'</b>.':'haben schon '+wer.length+' Geräte: '+wer.map(u=>'<b>'+escT(name(u))+'</b>').join(', ')+'.'):'Am weitesten in der Kampagne ist <b>'+escT(name(k.uid))+'</b>: Kapitel '+(i+1)+' geschafft.')}}
  return out}

/* ---- „Wie spielt das Pixel 8?“ – Auswertung über mehrere Partien eines Geräts ----
   Die letzten zehn beendeten Partien (nicht online) genau eines Geräts: Bilanz, Kämpfe, gefallene Helden, wann Niederlagen enden, ob es besser wird, ein Tipp.
   Trifft die Angabe mehrere Geräte („iPhone“), nimmt er das zuletzt aktive und nennt die anderen beim Spitznamen. Keine Namen, keine Kennungen. */
const mittelw=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,komma=v=>(Math.round(v*10)/10+'').replace('.',',');
export async function geraeteBericht(env,L,N,ger,art,z,tipp){
  const S=env.SERVER||SERVER,ARTN={kampagne:'Kampagne',tutorial:'Tutorial',solo:'Einzelspiel'};
  let E=L.filter(r=>{const m=r.meta||{},a=artVon(m);return m.kind==='ende'&&a!=='online'&&ger.f(m)&&(!art||a===art)&&(!z||(r.t>=z.von&&r.t<z.bis))}).sort((a,b)=>b.t-a.t);
  const uids=[...new Set(E.map(r=>r.meta.uid).filter(Boolean))];let andere=[];
  if(!ger.uid&&uids.length>1){const u=uids[0];andere=uids.slice(1).map(x=>N.get(x)).filter(Boolean).map(e=>e.spitz);E=E.filter(r=>r.meta.uid===u)}
  const wo=(art?' · '+ARTN[art]:'')+(z?' · '+escT(z.n):'');
  if(!E.length)return {text:'🐰 '+spruch('nichts')+' keine beendete Partie von diesem Gerät ('+escT(ger.n)+')'+(art||z?' mit dieser Einschränkung':'')+' gefunden.',knoepfe:null};
  const name=nenn(E[0].meta,ger.uid||andere.length?new Map([[E[0].meta.uid,{...(N.get(E[0].meta.uid)||{spitz:''}),zeig:!!N.get(E[0].meta.uid)}]]):N),alle=E.length;E=E.slice(0,10);
  const B=(await Promise.all(E.map(async r=>{const g=await holJson(env,S+'/games/'+r.id+'?t='+r.token),st=stand(g);if(!st)return null;try{const b=bericht({meta:r.meta,st,D,extra:zusatz(L,r,null)});return b.kenn?{r,k:b.kenn,art:b.art}:null}catch(e){return null}}))).filter(Boolean);
  if(!B.length)throw new Error('keine Stände');
  const n=B.length,sg=B.filter(x=>x.k.sieg).length,w=B.reduce((a,x)=>a+x.k.w,0),l=B.reduce((a,x)=>a+x.k.l,0),ueb=B.reduce((a,x)=>a+x.k.uebermut,0),gef=B.reduce((a,x)=>a+x.k.gefallen,0),gefP=B.filter(x=>x.k.gefallen).length;
  const verl=B.filter(x=>x.k.sieg===false).map(x=>x.k.tage).sort((a,b)=>a-b),br=mittelw(B.map(x=>x.k.brezen)),datum=t=>{const d=new Date(t+36e5);return String(d.getUTCDate()).padStart(2,'0')+'.'+String(d.getUTCMonth()+1).padStart(2,'0')+'.'};
  const Z=['🐰 <b>Wie spielt: '+escT(name)+'</b>'+wo,(n===1?'Eine beendete Partie':'Die letzten '+n+' beendeten Partien')+(alle>n?' von '+alle:'')+' · '+datum(B[n-1].r.t)+(n>1?' bis '+datum(B[0].r.t):''),''];
  Z.push('🏆 '+sg+' gewonnen, '+(n-sg)+' verloren');
  {const kap=L.filter(r=>{const m=r.meta||{};return m.kind==='ende'&&m.uid===E[0].meta.uid&&artVon(m)==='kampagne'&&(m.pl||[])[m.win]&&!m.pl[m.win].ai}).map(r=>+String(r.meta.camp).split(':')[1]).filter(x=>x>=0);
    if(kap.length&&(!art||art==='kampagne'))Z.push('📜 Kampagne: bis Kapitel '+(Math.max(...kap)+1)+' geschafft')}
  if(w+l)Z.push('⚔️ Kämpfe: '+w+' gewonnen, '+l+' verloren ('+Math.round(100*w/(w+l))+' %)'+(ueb?' · '+ueb+'-mal einen Stärkeren angegriffen und verloren':''));
  Z.push(gef?'⚰️ Held gefallen: '+gef+'-mal, in '+gefP+' von '+n+' Partien':'🛡️ Kein Held gefallen');
  if(verl.length>=2)Z.push('🏁 Niederlagen enden meist um Tag '+verl[verl.length>>1]+(verl[0]!==verl[verl.length-1]?' (Tag '+verl[0]+' bis '+verl[verl.length-1]+')':''));
  Z.push('🥨 Im Schnitt '+komma(br)+' von 5 Brezen');
  if(n>=4){const h=n>>1,neu2=mittelw(B.slice(0,h).map(x=>x.k.brezen)),alt2=mittelw(B.slice(n-h).map(x=>x.k.brezen)),d=neu2-alt2;
    Z.push('📈 Entwicklung: '+(d>=0.4?'wird besser':d<=-0.4?'lässt nach':'bleibt gleich')+' – zuletzt '+komma(neu2)+', davor '+komma(alt2)+' Brezen')}
  const ernst=l&&ueb>=Math.max(2,l*0.4)?'Vor dem Angriff die Stärke vergleichen – viele der verlorenen Kämpfe gingen gegen Stärkere.':gef>=n?'Der Held fällt zu oft. Erst Truppen sammeln, dann losziehen – und schwache Zweithelden nicht in Reichweite stehen lassen.':verl.length>=2&&verl[verl.length>>1]<=8?'Die Partien kippen früh. In der ersten Woche lieber Minen und Truppen holen als den Gegner suchen.':sg===n?'An den Zahlen ist nichts auszusetzen. Zeit für die nächste Stufe.':w+l&&w/(w+l)<0.7?'Zu viele Kämpfe gehen verloren. Lieber einen weniger führen und den mit voller Armee.':'Solide. Wer jetzt noch Verluste in gewonnenen Kämpfen drückt, holt die letzte Breze.';
  Z.push('','💡 '+ernst);if(tipp)Z.push('🤪 Und von mir: '+escT(tipp));
  if(andere.length)Z.push('','<i>Davon gibt es mehrere. Das war das zuletzt aktive; die anderen: '+andere.map(x=>'„'+escT(x)+'“').join(', ')+'.</i>');
  const B0=env.BASIS||BASIS,kn=B.slice(0,4).map(x=>{const c=String(x.r.meta.camp||'').split(':');return {text:(x.art==='kampagne'?'Kap. '+(+c[1]+1):x.art==='tutorial'?'Tutorial':'Einzelspiel')+' · '+datum(x.r.t)+(x.k.sieg?' 🏆':''),url:B0+'/b/'+x.art+'/'+x.r.id}}),reihen=[];
  for(let i=0;i<kn.length;i+=2)reihen.push(kn.slice(i,i+2));
  return {text:Z.join('\n'),knoepfe:reihen,name}}

/* ---- „Hat gestern nach 20 Uhr jemand gespielt?“ ----
   Alle Partien, zu denen im Zeitraum ein Bericht kam, je Gerät (ohne Namen – Wunsch des Spielers): von wann bis wann, was, welcher Tag, wie es steht.
   Abbrüche werden nicht eigens ausgewiesen (laut Spieler nicht interessant); bei Kampagne und Tutorial steht der wievielte Anlauf des Geräts im Kapitel es war.
   Online-Partien kennen kein Gerät: Sie stehen am Schluss, wenn im Zeitraum zuletzt gezogen wurde. */
export async function gespieltText(env,z,art,ger,jetzt){
  const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY||''),L=await holListe(env),G=new Map(),N=await geraeteNamen(env,L);jetzt=jetzt||Date.now();
  for(const r of L){const m=r.meta||{},a=artVon(m);if(!m.gid||a==='online')continue;let g=G.get(m.gid);if(!g)G.set(m.gid,g={gid:m.gid,art:a,uid:m.uid||'',camp:m.camp||'',erst:r.t,von:0,bis:0,letzt:null,ende:null,teil:0});
    if(r.t<g.erst)g.erst=r.t;if(m.kind==='ende')g.ende=r;const t=String(m.kind||'').match(/^camp:teil(\d+)$/);if(t)g.teil=Math.max(g.teil,+t[1]);
    if(m.kind!=='abort'&&r.t>=z.von&&r.t<z.bis){if(!g.von||r.t<g.von)g.von=r.t;if(r.t>g.bis)g.bis=r.t;if(!g.letzt||r.t>g.letzt.t)g.letzt=r}}
  /* der wievielte Anlauf: Partien desselben Geräts im selben Kapitel, nach Beginn gezählt */
  const reihe=new Map();for(const g of [...G.values()].sort((a,b)=>a.erst-b.erst)){if(!g.uid||!g.camp)continue;const key=g.uid+'|'+g.camp,n=(reihe.get(key)||0)+1;reihe.set(key,n);g.anlauf=n}
  const da=[...G.values()].filter(g=>g.letzt&&(!art||g.art===art)&&(!ger||ger.f(g.letzt.meta||{}))),mehrTage=z.bis-z.von>26*36e5;
  const zeile=g=>{const m=(g.ende&&g.ende.t<z.bis?g.ende:g.letzt).meta,c=String(g.camp).split(':'),kap=D.c[c[0]],mis=kap&&kap.ms[+c[1]],pl=m.pl||[];
    const was=g.art==='kampagne'?'📜 Kapitel '+(+c[1]+1)+(mis?' „'+escT(mis.n)+'“':''):g.art==='tutorial'?'🎒 Tutorial'+(mis&&mis.parts?' · Abschnitt '+(g.teil||1):''):'⚔️ Einzelspiel · '+escT(D.m[m.map]||'Karte');
    const aus=g.ende&&g.ende.t<z.bis?(pl[m.win]&&!pl[m.win].ai?' · <b>gewonnen</b>':' · verloren'):'';
    return uhr(g.von,mehrTage)+(g.bis-g.von>5*60000?'–'+uhr(g.bis):'')+' · '+was+' · Tag '+(m.day||1)+aus+(g.anlauf>1?' · '+g.anlauf+'. Anlauf':'')};
  const jeGeraet=new Map();for(const g of da.sort((a,b)=>a.von-b.von)){const key=g.uid||geraet(g.letzt.meta);if(!jeGeraet.has(key))jeGeraet.set(key,{n:nenn(g.letzt.meta,N),l:[],bis:0});const e=jeGeraet.get(key);e.l.push(g);e.bis=Math.max(e.bis,g.bis)}
  const B=[...jeGeraet.values()].sort((a,b)=>b.bis-a.bis).slice(0,8).map(e=>'📱 <b>'+escT(e.n)+'</b>\n'+e.l.slice(-6).map(zeile).join('\n')+(e.l.length>6?'\n… und '+(e.l.length-6)+' frühere':''));
  let on=[];if((!art||art==='online')&&!ger)on=(await Promise.all(L.filter(r=>(r.meta||{}).kind==='online').sort((a,b)=>b.t-a.t).slice(0,12).map(r=>holJson(env,S+'/games/'+r.id+'?k='+k))))
    .map(g=>({g,st:stand(g)})).filter(x=>x.g&&x.st&&!eigenOnline(x.g)&&x.g.updated>=z.von&&x.g.updated<z.bis&&(x.st.players||[]).filter(p=>!p.ai).length>=2).sort((a,b)=>b.g.updated-a.g.updated).slice(0,4)
    .map(({g,st})=>uhr(g.updated,mehrTage)+' · 🗺️ Online · '+escT(D.m[st.map]||'Karte')+' · Tag '+(st.day||1)+(g.over?' · <b>beendet</b>':'')+'\n'+escT(aufstellung(st.players||[])));
  if(on.length)B.push('🌐 <b>Online</b> (letzter Zug)\n'+on.join('\n'));
  const wo=(art?' ('+{online:'Online',kampagne:'Kampagne',tutorial:'Tutorial',solo:'Einzelspiel'}[art]+')':'')+(ger?' auf '+escT(ger.n):'');
  if(!B.length)return {text:'🐰 <b>Gespielt '+escT(z.n)+'</b>'+wo+'\nNiemand. '+spruch('friedlich'),sticker:'schlafen'};
  return {text:'🐰 <b>Gespielt '+escT(z.n)+'</b>'+wo+'\n\n'+B.join('\n\n'),sticker:'bin-unterwegs'}}

/* ---- Changelog der veröffentlichten Seite ---- */
const holChangelog=async env=>{try{const r=await fetch(env.SPIELSEITE||SPIELSEITE);return r.ok?changelogAus(await r.text()):[]}catch(e){return []}};

/* ---- Runde des Boten (alle 5 Minuten, wrangler.toml → crons): meldet in die Heimatgruppe, was neu ist ----
   1. beendete Partien (Online; Kampagne nur, wenn sie ganz geschafft ist – letztes Kapitel gewonnen; kein Tutorial, keine Einzelspiele, nur richtig beendete, keine Abbrüche, keine Testgeräte), höchstens 3 je Runde
   2. neue Changelog-Einträge der veröffentlichten Seite
   3. der Wochenbote, sonntags um 18 Uhr (woche.mjs)
   Beim ersten Mal wird bei 1 und 2 nur der Stand gemerkt und nichts nachgemeldet. */
/* Wochenbote schicken, wenn er dran ist. Unter „woche“ steht {bis, m, c, text}: bis wohin erzählt ist und der Zwischenstand Menschen gegen Computer (zählt weiter, auch wenn alte Berichte aus der Liste fallen).
   Gemerkt wird erst nach gelungenem Senden – sonst versucht es die nächste Runde noch einmal. */
/* Wie viele Online-Partien im Zeitraum zu Ende gingen (das Ende steht nur im Stand) */
async function onlineBeendet(env,L,w){const S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY);return (await Promise.all(L.filter(r=>(r.meta||{}).kind==='online'&&w.bis-r.t<90*864e5).sort((a,b)=>b.t-a.t).slice(0,12).map(async r=>{const g=await holJson(env,S+'/games/'+r.id+'?k='+k);return beendet(g,stand(g))&&g.updated>w.von&&g.updated<=w.bis}))).filter(Boolean).length}
/* Auf Nachfrage („Wie war die Woche?“): die letzte Ausgabe noch einmal; gibt es noch keine (oder fragt Helge, der Wolpis Gedächtnis nicht kennt), frisch aus den letzten sieben Tagen. */
async function wocheZeigen(env,M,jetzt){let w=null;try{w=M&&await M.lies('woche')}catch(e){}
  if(w&&w.text)return '<i>Ausgabe vom '+tagText(w.t||w.bis)+'</i>\n'+w.text;
  const L=await holListe(env),z={von:jetzt-7*864e5,bis:jetzt};return wochenbote(L,await geraeteNamen(env,L),{...z,on:await onlineBeendet(env,L,z)}).text}
async function wocheSenden(env,M,L,gruppe,jetzt){const alt=await M.lies('woche'),w=wocheFaellig(alt,jetzt);if(!w)return 0;
  const on=await onlineBeendet(env,L,w);
  const seit=beendetePartien(L,alt&&alt.bis||0,w.bis),st={m:(alt&&alt.m||0)+seit.filter(g=>g.sieg===true).length,c:(alt&&alt.c||0)+seit.filter(g=>g.sieg===false).length};
  const b=wochenbote(L,await geraeteNamen(env,L),{...w,on,stand:st});await klebe(env,gruppe,'extrablatt','fest',b.text);const r=await sender(env,gruppe)(b.text,false,[[{text:'🗞️ Alle Berichte',url:(env.BASIS||BASIS)+'/b'}]]);
  if(!r||!r.ok)return 0;await M.schreib('woche',{bis:w.bis,...st,text:b.text,t:jetzt});return 1}
/* Ganze Kampagne geschafft: letztes Kapitel vom Menschen gewonnen (nur das meldet Wolpi von selbst, Wunsch des Spielers 12/2026) */
export const kampagneGeschafft=m=>{const x=String(m.camp||'').split(':'),k=D.c[x[0]];return !!(k&&x[0]!=='tut'&&+x[1]===k.ms.length-1&&(m.pl||[])[m.win]&&!m.pl[m.win].ai)};
export async function runde(env,jetzt){
  const M=merk(env);if(!M||!env.TELEGRAM_BOT_TOKEN||!env.REPORT_KEY)return 'aus';const gruppe=await M.lies('gruppe');if(!gruppe)return 'keine Gruppe';
  const sende=sender(env,gruppe),S=env.SERVER||SERVER,k=encodeURIComponent(env.REPORT_KEY);jetzt=jetzt||Date.now();let n=0;
  try{const L=await holListe(env);let zeit=await M.lies('zeit');const gemeldet=(await M.lies('gemeldet'))||[];
    if(!zeit){await M.schreib('zeit',jetzt)}
    else{const neu=[];
      for(const r of L){const m=r.meta||{},a=artVon(m);if(m.kind==='ende'&&a==='kampagne'&&kampagneGeschafft(m)&&r.t>zeit&&!gemeldet.includes(r.id))neu.push({art:a,id:r.id,t:r.t})}
      /* Online-Partien stehen mit dem Tag des Anlegens in der Liste – das Ende steht nur im Stand */
      const on=await Promise.all(L.filter(r=>(r.meta||{}).kind==='online'&&jetzt-r.t<90*864e5&&!gemeldet.includes(r.id)).sort((a,b)=>b.t-a.t).slice(0,12).map(async r=>{const g=await holJson(env,S+'/games/'+r.id+'?k='+k);return beendet(g,stand(g))&&g.updated>zeit?{art:'online',id:r.id,t:g.updated}:null}));
      neu.push(...on.filter(Boolean));neu.sort((a,b)=>a.t-b.t);
      for(const e of neu.slice(0,3)){const b=await letzterBericht(env,e.art,e.id,L);
        if(b){const t='📯 <b>Eilmeldung:</b> Soeben ist eine Partie zu Ende gegangen.\n\n'+b.kurz;await klebe(env,gruppe,stickerEnde(b),'fest',t);await sende(t,false,tasten(b,false,env.BASIS));n++}
        gemeldet.push(e.id);zeit=Math.max(zeit,e.t)}
      if(neu.length){await M.schreib('gemeldet',gemeldet.slice(-200));await M.schreib('zeit',zeit)}}
    n+=await wocheSenden(env,M,L,gruppe,jetzt);
  }catch(e){}
  try{const c=await holChangelog(env);if(c.length){const top=c[c.length-1][0],alt=await M.lies('chg');
      if(!alt)await M.schreib('chg',top);else if(top>alt){const t=neuesText(c.filter(x=>x[0]>alt));await klebe(env,gruppe,'extrablatt','fest',t);await sende(t);await M.schreib('chg',top);await M.schreib('chgNeu',{t:jetzt||Date.now(),text:String((c.find(x=>x[0]===top)||[])[1]||'')});n++}}}catch(e){}
  return n}

const hilfe=()=>'🐰 <b>Wolpi, der Chiemgauer Bote</b>\n'+spruch('hilfe')+HILFE_REST,klemmt=()=>'🐰 '+spruch('klemmt');
const sender=(env,chat)=>async(html,leise,knoepfe)=>{const b={chat_id:chat,text:html,parse_mode:'HTML',link_preview_options:{is_disabled:true},disable_notification:!!leise};if(knoepfe)b.reply_markup={inline_keyboard:knoepfe};
  const r=await tg(env,'sendMessage',b);if(r.ok)return r;delete b.parse_mode;b.text=html.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');return tg(env,'sendMessage',b)};  /* notfalls ohne Auszeichnung */
/* Knöpfe unter dem Kurzbericht, zwei je Reihe; die Kennung der Partie steckt im Knopf (w:<abschnitt>:<art>:<kennung>, höchstens 64 Zeichen) */
/* In Gruppen öffnet ein Knopf nur ein kleines Fenster für den, der drückt (höchstens 200 Zeichen) – dort gibt es „Momente“ (stehen schon im Kurzbericht) und „Alles“ nicht */
export function tasten(b,privat,basis){const k=(privat?b.knoepfe:b.knoepfe.filter(x=>x[0]!=='momente')).map(([t,n])=>({text:n,callback_data:'w:'+t+':'+b.art+':'+b.id})),z=[];for(let i=0;i<k.length;i+=2)z.push(k.slice(i,i+2));
  z.push([{text:'🗞️ Ganzer Bericht',url:(basis||BASIS)+'/b/'+b.art+'/'+b.id}]);return z}   /* öffnet die Seite mit Diagramm – nur bei dem, der drückt */
async function schicke(env,sende,b,teil){
  if(teil==='alles'){for(const t of b.teile)await sende(t,true);return}
  if(teil)return sende(b.abschnitte[teil]||'🐰 '+spruch('nichtsDrin'),true)}

export const HELGE_AN=/^[\s"„“'(]*(?:(?:hey|hi|hallo|na|hömma|ey)[\s,]+)?@?helge\w*[\s,!?:.;–-]+[a-zäöüß0-9]/i;   /* wie ANGERUFEN in helge-bot/worker.mjs */
async function antworteKern(env,msg,P){
  const chat=msg.chat.id,text=String(msg.text||'').trim(),m=text.match(/^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/),privat=msg.chat.type==='private';
  const cmd=m?m[1].toLowerCase():'',sende=sender(env,chat);
  /* Beginnt die Nachricht mit „Helge“ („Helge? Erklär diesen Witz“), ist Helge gemeint – auch als Antwort auf Wolpi: dann still, kein Sticker */
  if(!m&&!privat&&HELGE_AN.test(text)){P.a='helge';return}
  /* In der Gruppe ohne Befehl nur, wenn Wolpi angesprochen ist: sein Name im Satz oder eine Antwort auf seine Nachricht – und dazu ein Stichwort, das er kennt (Analyse/Bericht, eine Art, ein Abschnitt, Hilfe). „alles“ allein zählt nicht („Wolpi ist alles egal“). Dafür muss er in der Gruppe Admin sein, sonst bekommt er solche Sätze gar nicht. */
  const rm=msg.reply_to_message,ruf=!m&&!privat&&(/(^|[^a-zäöüß])wolpi([^a-zäöüß]|$)/i.test(text)||!!(rm&&rm.from&&rm.from.is_bot&&rm.from.username===BOT));
  /* „Stand“ geht vor: „Wolpi, Stand der Kampagne“ ist keine Analyse – außer es steht ausdrücklich Analyse oder Bericht da */
  /* Auch als Frage: „gibt es gerade Solo-Partien?“, „spielt gerade jemand?“ → Stand; „wie war das letzte Spiel?“ → Bericht */
  const DAVOR=/davor|vorletzt|vorherige|vorige|(?:eine[ns]?|noch) (?:weiter )?zurück/i;
  const ANALYSE=/analy|bericht|wie spiel(?:t|en) (?:das|der|die|dein|mein|unser)|spielweise|davor|vorletzt|vorherige|vorige|(?:eine[ns]?|noch) (?:weiter )?zurück|wie (?:war|lief|ging)|wann (?:war|lief|endete)|(?:das|die|der) letzte[nrs]?(?:[^a-zäöüß]|$)|wer hat (?:gewonnen|verloren|gesiegt)|sieger|gewinner|ausgegangen|ergebnis|letzte[snr]? (?:spiel|partie|runde|kapitel|kampagne|online|tutorial|einzel|solo)|zuletzt gespielt/i;
  const standW=/(^|[^a-zäöüß])stand([^a-zäöüß]|$)|wer ist dran|am zug|was läuft|läuft (?:gerade|grad|was)|laufen (?:gerade|grad)|laufende|gibt es (?:gerade|grad|aktuell|laufende|offene)|(?:spielt|spielen) (?:gerade|grad)|wer spielt(?!e)|offene partien|(?:gerade|grad|aktuell)[^.!?]{0,30}(?:partien?|spiele?)([^a-zäöüß]|$)/i.test(text)&&!ANALYSE.test(text);
  const GERAET={test:t=>/iphone|pixel|samsung|galaxy|android|sm-[a-z]?\d/i.test(t)||SPITZ_RE.test(t)};
  /* Auswertung über mehrere Partien eines Geräts: „Wie spielt …?“, „Überblick“, „alle Partien“, „insgesamt“ */
  const GESAMT=/wie spiel(?:t|en)|spielweise|gesamt|insgesamt|überblick|übersicht|über mehrere|alle (?:spiele|partien)|mehrere (?:spiele|partien)|letzten (?:\d+|[a-zäöüß]+) (?:spiele|partien)|profil/i;
  /* Eine Art oder ein Abschnitt allein („Kämpfe der Kampagne“) zählt nur in einem kurzen Satz ohne Fragewort als Bitte um den Bericht –
     sonst löst jede Frage, in der „Helden“ oder „Gold“ vorkommt, eine Analyse aus (12/2026 passiert: „… einen geheimen Helden, Helge. Wie findet man den?“). */
  const kernS=text.replace(/^[\s,!.:]*wolpi[\s,!.:]*/i,'').trim(),stich=(!!artAus(text)||(teilAus(text)&&teilAus(text)!=='alles'))&&kernS.split(/\s+/).length<=6&&!/(^|[^a-zäöüß])(?:wie|warum|wieso|weshalb|wo|woher|wohin|wann|wer|gibt|gibts|gibt's|findet|finde|kann|soll|darf|muss|ist|sind|hat|haben)([^a-zäöüß]|$)/i.test(kernS);
  const wort=ruf&&!standW&&(ANALYSE.test(text)||GERAET.test(text)||GESAMT.test(text)||kapAus(text)>=0||stich);
  const sonst=ruf&&!wort,gem=!m&&(privat||ruf),frei=sonst||(!m&&privat);
  /* Faden: Wolpi merkt sich je Chat zehn Minuten lang, worum es zuletzt ging (Stand oder Bericht, welche Art). Eine Nachfrage ohne Art („Wann war das letzte?“ nach „Gibt es Solo-Partien?“)
     meint dann dieselbe Art; nur eine Art („und online?“) nach einem Stand meint wieder den Stand. Gilt nur für Sätze, nicht für Befehle. */
  const M0=gem?merk(env):null;let fad=null;try{fad=M0&&await M0.lies('faden:'+chat)}catch(e){}if(!fad||Date.now()-fad.t>FADEN)fad=null;
  const fart=fad&&fad.art||'',nurArt=gem&&!!fad&&fad.weg==='stand'&&!!artAus(text)&&!ANALYSE.test(text)&&!standW;
  /* In der Gruppe richtet /start Wolpi dort ein (wie /zuhause), /stop stellt es ab – im Einzelchat ist /start die Hilfe */
  /* Ein- und Ausschalten der Meldungen: „/chiemgaubote an“ und „/chiemgaubote aus“ – auch als Satz ohne Schrägstrich („Chiemgaubote an“, „Wolpi aus“), wenn Wolpi in der Gruppe Admin ist */
  const satz=!m&&text.match(/^(?:chiemgau(?:er)?[ -]?bote|wolpi)[,:]?\s+(an|aus)[.! ]*$/i),schalt=satz?satz[1].toLowerCase():/^(chiemgaubote|bote|zuhause)$/.test(cmd)?(/^\s*(aus|weg|stop)/i.test(m[2]||'')?'aus':/^\s*an\b/i.test(m[2]||'')||cmd==='zuhause'?'an':'?'):'';
  /* Was Wolpi selbst dazugelernt hat – nur auf Nachfrage, nie von selbst (Wunsch des Spielers); geht vor Hilfe („was kannst du“) und Spiel-Neuigkeiten („neues“) */
  if(gem&&/was kannst du (?:jetzt |denn |inzwischen )?(?:neues|neu|alles neues)|was hast du (?:neues |neu |dazu ?|so )?gelernt|dazugelernt|neue (?:tricks|kunststücke|fähigkeiten)|was (?:ist|gibt(?:'s| es)) (?:neu(?:es)?) (?:bei|von|an) (?:dir|wolpi)|was kann wolpi neues|kannst du (?:was|etwas) neues/i.test(text)){P.a='wolpi-neues';await klebe(env,chat,'sauber',true);return sende(neuesVonWolpi('🐰 '+spruch('wolpiNeu'),6))}
  if(cmd==='start'||cmd==='hilfe'||cmd==='help'||(frei&&/hilfe|help|was kannst|was machst du|befehle|anleitung|wie funktionierst|wie geht das/i.test(text))){P.a='hilfe';return sende(hilfe())}
  /* Kleine Fragen an Wolpi selbst – gehen vor, weil ihre Wörter sonst als Bericht oder Stand gelesen würden („alle Berichte“, „Link zum Spiel“) */
  if(gem){const B=env.BASIS||BASIS,SP=env.SPIELSEITE||SPIELSEITE;
    /* Fehler und Wünsche fürs Spiel: lustig bestätigen und auf einen eigenen Zettel legen (wie der Merkzettel ohne Absender; lesen über /log → zettel) */
    {const bug=/(^|[^a-zäöüß])bugs?([^a-zäöüß]|$)|fehler (?:gefunden|entdeckt|im spiel|gemeldet|melden)|abgestürzt|absturz|stürzt (?:dauernd |immer |ständig )?ab|hängt sich auf|(?:spiel|app|es|hoc) (?:hängt|spinnt|ist kaputt|geht nicht|lädt nicht|funktioniert nicht)|funktioniert nicht|(^|[^a-zäöüß])kaputt/i.test(text);
      const wunsch=!bug&&/feature|(^|[^a-zäöüß])w[uü]nsch|ich hätte gerne?|bitte einbauen|einbauen|vorschlag|idee fürs? (?:das )?spiel|verbesserung|es wäre (?:cool|toll|schön|super|praktisch)|was (?:noch )?fehlt|sollte es geben|könnt(?:et)? ihr/i.test(text);
      if(bug||wunsch){P.a=bug?'bug':'wunsch';const M=merk(env);try{if(M){const Z=(await M.lies('zettel'))||[];Z.push({t:Date.now(),c:privat?'p':'g',art:P.a,q:text.slice(0,500)});await M.schreib('zettel',Z.slice(-200))}}catch(e){}
        {const t='🐰 '+spruch(P.a);await klebe(env,chat,bug?'ich-wars-nicht':'sauber',true,t);return sende(t)}}}
    /* Wochenbote auf Nachfrage (aus dem Merkzettel gelernt, 12/2026): letzte Ausgabe noch einmal, dazu wann die nächste kommt */
    if(!GERAET.test(text)&&/wochen(?:bote|rückblick|blatt|zeitung|bericht)|rückblick|(?:pechvogel|schreck|nuss) der woche|(?:wie|was) (?:war|lief|ging)(?: denn)? (?:(?:in )?(?:die|der|diese|dieser|deine|eure|unsere) )?(?:letzte |letzten |vergangene |vergangenen )?woche(?:[^a-zäöüß]|$)/i.test(text)){
      const jetzt=Date.now(),nae='Die nächste Ausgabe kommt am '+tagText(wocheNaechste(jetzt))+' um 18 Uhr.';
      if(/(^|[^a-zäöüß])wann([^a-zäöüß]|$)|nächste/i.test(text)){P.a='woche:wann';return sende('🐰 '+nae+' '+spruch('wocheWann'))}
      P.a='woche';let t;try{t=await wocheZeigen(env,merk(env),jetzt)}catch(e){await klebe(env,chat,'schublade-klemmt',true);return sende(klemmt())}
      return sende(t+'\n\n'+nae,false,[[{text:'🗞️ Alle Berichte',url:B+'/b'}]])}
    /* Mitgefühl: „Der arme Wolpi! Geht's wieder?“ */
    if(/arme[rs]? (?:kleine[rs]? )?(?:wolpi|hase|wolpertinger|kerl|bote)|geht(?:'s|’s|s| es)? (?:dir |ihm )?(?:schon |jetzt )?(?:wieder|besser)(?! (?:los|weiter|um|an|ab|auf))|alles (?:gut|okay|ok|in ordnung) (?:bei dir|mit dir|wolpi)|nicht traurig|(?:nicht|nix|nichts) draus/i.test(text)){P.a='trost';const t='🐰 '+spruch('trost');await klebe(env,chat,'verliebt',true,t);return sende(t)}
    /* Spielwissen (stärkste Einheit, was kostet …) weiß Wolpi nicht – er verweist auf das Echsenwesen, ohne es beim Namen zu nennen */
    if(/(?:stärkste|schwächste|beste|teuerste|billigste|schnellste|größte)[nrs]? (?:einheit|einheiten|truppen?|monster|kreatur|zauber|artefakt|fraktion|volk|gebäude|fähigkeit)|(?:einheit|truppe|monster|kreatur|zauber|artefakt|fraktion|volk)[^.!?]{0,20}(?:ist|sind)[^.!?]{0,15}(?:stärkste|am stärksten|beste|am besten|teuerste|schnellste|am schnellsten)|was kostet|was kosten|wie ?viel (?:kostet|kosten|leben|schaden|angriff)|(?:was|wie) (?:macht|wirkt|bewirkt|bringt) (?:der|die|das|ein|eine) (?:zauber|artefakt|fähigkeit)/i.test(text)){P.a='wissen';return sende('🐰 '+spruch('wissen'))}
    /* Ehrlich bleiben: Wolpi ist keine KI, sondern ein einfaches Programm mit Stichwörtern (Wunsch des Spielers) */
    if(/(^|[^a-zäöüß])(ki|ai|k\.i\.)([^a-zäöüß]|$)|künstliche intelligenz|chat ?gpt|(^|[^a-zäöüß])gpt|claude|gemini|sprachmodell|roboter|maschine|bist du (?:ein(?:e|er)? )?(?:bot|mensch|echt|programm|computer)|(?:ein )?echter? (?:mensch|hase|wolpertinger)|(?:bist du|ist wolpi|ist er|du bist|bist) (?:\w+ )?echt|gibt es dich|wer (?:hat dich|steuert|schreibt)|lebst du/i.test(text)){P.a='ki';await klebe(env,chat,'ich-wars-nicht',true);return sende('🐰 '+spruch('ki'))}
    /* Aus dem Merkzettel gelernt (12/2026): Plauderfragen aus der Gruppe */
    if(/echte antwort|richtige antwort|gescheite antwort|vernünftige antwort|oh mann|oh man(?:[^a-zäöüß]|$)|du verstehst (?:nichts|nix|gar nichts|mich nicht)|verstehst du (?:nichts|nix|überhaupt)|🤦/i.test(text)){P.a='frust';const t='🐰 '+spruch('frust');await klebe(env,chat,'weinen',true,t);return sende(t)}
    if(/was geht|wie geht(?:'s|s| es)|alles klar|was machst du (?:gerade|grad|so)|na du|wie läuft(?:'s|s) bei dir/i.test(text)){P.a='wasgeht';let z=[];if(Math.random()<0.6)try{z=await wasLos(env)}catch(e){}
      /* reihum je Chat, damit nicht immer dieselbe Neuigkeit kommt */
      let i=0;if(z.length){const M=merk(env);try{i=((M&&await M.lies('los:'+chat))||0)%z.length;if(M)await M.schreib('los:'+chat,i+1)}catch(e){}P.a='wasgeht:+'}
      return sende('🐰 '+spruch('wasGeht')+(z.length?'\n\n'+z[i]:''))}
    /* Gezielt nach einer Bestmarke gefragt („Wer hat die längste Partie gespielt?“, im Faden auch „und die meisten Siege?“): genau die nennen, ohne Ausweichen */
    {const wer=/(^|[^a-zäöüß])(?:wer|welche[rs]?|wem)([^a-zäöüß]|$)/i.test(text)||(fad&&fad.weg==='bester');
      const mk=!wer?'':/längste|am längsten/i.test(text)?'lang':/schnellste|am schnellsten/i.test(text)?(/einzel|solo/i.test(text)?'schnellS':'schnellK'):/brutal/i.test(text)?(/gepackt|geschafft|gewonnen|gewinnt|besiegt|geknackt|geschlagen|gepackt|sieg/i.test(text)||(fad&&fad.mk==='brutalSieg')?'brutalSieg':'brutal'):/anl[aä]uf|versuche|hartnäck/i.test(text)?'zaeh':/am weitesten|meisten kapitel|kampagne (?:geschafft|durch)|durchgespielt/i.test(text)?'weit':/meisten siege|(?:am meisten|am häufigsten|am öftesten) gewonnen/i.test(text)?'siege':/meisten (?:partien|spiele|runden)|am meisten gespielt|spielt am meisten|fleißig/i.test(text)?'fleiss':'';
      if(mk){P.a='marke:'+mk;P.weg='bester';P.mk=mk;let B=[];try{const L=await holListe(env);B=bestmarken(L,await geraeteNamen(env,L),karteAus(text))}catch(e){}
        const t=B.find(x=>x.k===mk)||(mk==='schnellK'&&B.find(x=>x.k==='schnellS'));return sende('🐰 '+(t?t.t:spruch('markeFehlt')))}}
    /* „Und wer ist das mit dem Pixel?“ – wer hinter einem Gerät steckt, verrät Wolpi nicht (er weiß es auch nicht) */
    if(!/gespielt|gezockt/i.test(text)&&/wer (?:ist|war|steckt)[^.!?]{0,40}(?:pixel|iphone|samsung|handy|gerät|android|sm-)|wem gehört|wer ist das(?:[^a-zäöüß]|$)|wer ist (?:der|die) (?:mit|am|vom)|wer steckt dahinter|welcher spieler ist/i.test(text)||(SPITZ_RE.test(text)&&/wer ist|wem gehört/i.test(text))){P.a='werIstDas';return sende('🐰 '+spruch('werIstDas'))}
    if(/schlechteste|am schlechtesten|größte (?:niete|lusche|flasche)|verliert am meisten|wer ist (?:die|der) (?:niete|lusche|flasche)/i.test(text)){P.a='schlechtester';return sende('🐰 '+spruch('schlechtester'))}
    /* Nachfrage im Faden: „noch eine“, „und sonst?“, „weiter“ nach einer Bestmarke oder einem Tipp bringt die nächste */
    const NOCH=/noch (?:eine[nrs]?|was|mehr|etwas)|und (?:sonst|weiter|wer noch|was noch|noch)|(?:^|[^a-zäöüß])(?:weiter|mehr|nächste[rs]?|sonst noch|was noch|wer noch)(?:[^a-zäöüß]|$)/i,nach=fad&&NOCH.test(text)&&!ANALYSE.test(text)&&!standW?fad.weg:'';
    if(nach==='bester'||/(?:wer|welcher)[^.!?]{0,30}(?:beste|stärkste|bester|stärkster)[^.!?]{0,20}(?:spieler|held)?|rangliste|bestenliste|wer führt|wer ist vorn/i.test(text)){P.a='bester';P.weg='bester';let B=[];try{const L=await holListe(env);B=bestmarken(L,await geraeteNamen(env,L))}catch(e){}
      if(!B.length)return sende('🐰 '+spruch('bester'));B=B.map(x=>x.t);const M=merk(env);let i=0;try{i=((M&&await M.lies('marke:'+chat))||0)%B.length;if(M)await M.schreib('marke:'+chat,i+1)}catch(e){}
      return sende('🐰 '+spruch('besterVor')+'\n\n'+B[i]+'\n\n<i>'+spruch('besterNach')+'</i>')}
    if(/soll(?:en)? (?:ich|wir)[^.!?]{0,30}(?:spielen|zocken|runde)|lust auf (?:eine )?(?:runde|partie)|(?:spielen|zocken) wir/i.test(text)){P.a='spielen';await klebe(env,chat,'auf-gehts',true);return sende('🐰 '+spruch('spielen')+'\n'+SP)}
    if(/(?:ein )?freund von|magst du|mag wolpi|was hältst du von|was hält wolpi von|findest du|lieblings/i.test(text)){P.a='meinung';return sende('🐰 '+spruch('meinung'))}
    /* Fragen über Wolpi selbst */
    {const k=/was für ein tier|welches tier|was bist du für|bist du ein (?:hase|hirsch|vogel|reh)/i.test(text)?'tier':/wie alt|dein alter|wann (?:bist du|wurdest du) geboren|geburtstag/i.test(text)?'alter':/wo wohnst|wo lebst|woher kommst|wo kommst du her|dein zuhause|wo schläfst/i.test(text)?'wohnen':/was (?:isst|frisst|futterst|magst du essen)|lieblingsessen|dein leibgericht|hast du hunger|magst du (?:karotten|brezen)/i.test(text)?'essen':/kannst du (?:wirklich |echt |denn )?fliegen|fliegst du/i.test(text)?'fliegen':/hast du (?:eine )?(?:familie|freunde|kinder|geschwister|eltern|frau|freundin)|deine (?:familie|oma|eltern)/i.test(text)?'familie':'';
      if(k){P.a='selbst:'+k;return sende('🐰 '+spruch(k))}}
    if(/wer bist du|was bist du|stell dich (?:mal )?vor|wie hei(?:ß|ss)t du/i.test(text)){P.a='wer';await klebe(env,chat,'servus',true);return sende('🐰 '+spruch('wer')+'\nWas ich alles kann: /hilfe')}
    if(/sticker|aufkleber/i.test(text)){P.a='sticker-sets';return sende('🐰 '+spruch('sticker')+'\n<a href="https://t.me/addstickers/'+SET+'">Wolpi</a>\n<a href="https://t.me/addstickers/heroes_of_chiemgau_by_'+BOT+'">Heroes of Chiemgau</a>')}
    if(!GERAET.test(text)&&/alle berichte|archiv|übersicht|webseite|internetseite|wo (?:finde|stehen|sind|gibt)[^.!?]{0,30}berichte/i.test(text)){P.a='archiv';return sende('🐰 '+spruch('archiv')+'\n'+B+'/b')}
    /* „HoC“ = Heroes of Chiemgau: die Abkürzung steht überall für „das Spiel“; „Was ist HoC?“ erklärt es */
    const HOC=/(^|[^a-zäöüß])(?:hoc|heroes(?: of chiemgau)?)([^a-zäöüß]|$)/i;
    if(HOC.test(text)&&/was ist|was bedeutet|was heißt|wofür steht|worum geht|kennst du|erklär/i.test(text)){P.a='hoc';return sende('🐰 '+spruch('hoc')+'\n'+SP)}
    if(HOC.test(text)&&/link|adresse|wo (?:ist|gibt|finde)|öffnen|starten|zeig|her damit/i.test(text)&&!/bericht|analy/i.test(text)){P.a='spiel';await klebe(env,chat,'auf-gehts',true);return sende('🐰 '+spruch('spiel')+'\n'+SP)}
    if(/wo (?:kann|können)[^.!?]{0,20}spielen|link[^.!?]{0,20}spiel|spiel[^.!?]{0,20}link|adresse[^.!?]{0,20}spiel|wie komm[^.!?]{0,20}spiel|wo (?:ist|gibt)[^.!?]{0,20}das spiel|spiel (?:öffnen|starten)|mitspielen/i.test(text)){P.a='spiel';await klebe(env,chat,'auf-gehts',true);return sende('🐰 '+spruch('spiel')+'\n'+SP)}
    if(/erkl[äa]r|versteh|kapier|check/i.test(text)&&/witz|pointe/i.test(text)){P.a='witzErklaeren';return sende('🐰 '+spruch('witzErklaeren'))}
    if(nach==='witz'||/witz|bring mich zum lachen|(?:erzähl|sag) (?:mir )?(?:et)?was lustiges|was zum lachen/i.test(text)){P.a='witz';P.weg='witz';await klebe(env,chat,'lachen',true);return sende('🐰 '+spruch('witz'))}
    /* Geheimnisse des Spiels (versteckte Helden, Tricks, Cheats) verrät er nicht */
    if(/geheim|versteckt|easter ?egg|cheat|(?:gibt es|gibts|gibt's|kennst du) (?:einen |ein(?:en)? )?(?:trick|kniff)|verrat/i.test(text)){P.a='geheim';return sende('🐰 '+spruch('geheim'))}
    /* Hilfe im Spiel gibt es von Wolpi nur als doofen Tipp (Wunsch des Spielers: keine ernsten Ratschläge im Geplauder) */
    if(/wie (?:schaff|gewinn|besieg|schlag|pack|überleb|find|bekomm|krieg|erreich|hol)[a-zäöüß]*|wo (?:find|bekomm|krieg|gibt)[a-zäöüß]* (?:ich|man|es)|komm[et]? (?:ich |da |hier )?nicht weiter|(?:ist |viel )?zu schwer|keine chance|was soll ich (?:bauen|kaufen|machen|tun|zuerst)|welche (?:fraktion|einheit|einheiten|truppen?|stadt)|wie (?:geht|funktioniert) (?:das |der |die )?(?:kampf|kämpfen|bauen|zaubern|spiel)|hilf mir|ich verliere (?:immer|dauernd|ständig)/i.test(text)){P.a='spielhilfe';P.weg='tipp';const t='🐰 '+spruch('hilfeVor')+'\n\n🤪 '+DOOF[await naechsterTipp(env,chat)];await klebe(env,chat,'denken',true,t);return sende(t)}
    if(nach==='tipp'||/weisheit|ratschlag|einen? (?:guten |klugen |doofen )?tipp|tipp von dir|dein(?:en)? (?:bester |besten )?tipp|tipp für mich|(?:^|[^a-zäöüß])(?:einen )?rat(?:[^a-zäöüß]|$)/i.test(text)){P.a='tipp';P.weg='tipp';const t='🤪 '+DOOF[await naechsterTipp(env,chat)];await klebe(env,chat,'denken',true,t);return sende(t)}
    if(/statistik|wie ?viele|wie oft|zahlen/i.test(text)&&!standW&&!/(^|[^a-zäöüß])(held|helden|helge|einheit|einheiten|zauber|artefakt)/i.test(text)){P.a='statistik';let E;try{E=await archiv(env)}catch(e){E=null}if(!E){await klebe(env,chat,'schublade-klemmt',true);return sende(klemmt())}
      const zr=zeitAus(text);if(zr){P.a+=':'+zr.n;E=E.filter(e=>e.t>=zr.von&&e.t<zr.bis)}   /* „Wie viele Spiele gab es diese Woche?“: nur dieser Zeitraum */
      const z=a=>E.filter(e=>e.art===a).length,tage=E.length?Math.max(1,Math.round((Date.now()-Math.min(...E.map(e=>e.t)))/864e5)):0;
      return sende('🐰 <b>'+spruch('statistik')+'</b>\n'+(zr?(E.length||'Keine')+' beendete Partie'+(E.length===1?' ':'n ')+zr.n:E.length+' beendete Partien'+(tage?' in '+tage+' Tagen':''))+':\n⚔️ Online: '+z('online')+'\n📜 Kampagne: '+z('kampagne')+'\n🎓 Tutorial: '+z('tutorial')+'\n🗺️ Einzelspiel: '+z('solo')+'\n\nAlles zum Nachlesen: '+B+'/b')}}
  /* Wer hat wann gespielt? Zeitangabe + „gespielt/jemand/los“ – oder /gespielt [Zeitraum] (ohne Angabe: die letzten 24 Stunden). Geht vor Stand und Bericht, außer es ist ausdrücklich nach einer Analyse gefragt. */
  {const zt=m?m[2]||'':text,zr=(m||gem)?zeitAus(zt):null,GESP=/gespielt|gezockt|(?:spielt|spielte|spielten)(?:[^a-zäöüß]|$)|jemand|(?:^|[^a-zäöüß])los(?:[^a-zäöüß]|$)|aktiv|partien|runden?(?:[^a-zäöüß]|$)|unterwegs/i;
    if(cmd==='gespielt'||(gem&&!/analy|bericht|wie (?:war|lief|ging)/i.test(text)&&!(GESAMT.test(text)&&GERAET.test(text))&&((zr&&GESP.test(text))||(!standW&&/(?:hat|haben|wer hat)[^.!?]{0,40}(?:gespielt|gezockt)|wer (?:spielte|zockte)/i.test(text))))){
      let z=zr||{von:Date.now()-864e5,bis:Date.now(),n:'in den letzten 24 Stunden'};const ga=artAus(zt);P.a='gespielt:'+z.n+(ga?':'+ga:'');
      let s;try{const L=await holListe(env);
        if(!zr&&/zuletzt|spielte|zockte/i.test(zt)&&!L.some(r=>r.t>=z.von)){z={von:z.bis-7*864e5,bis:z.bis,n:'in den letzten 7 Tagen'};P.a='gespielt:'+z.n+(ga?':'+ga:'')}   /* „Wer spielte zuletzt?“ nach einem stillen Tag: weiter zurückschauen */
        const gg=geraetAus(zt,L,await geraeteNamen(env,L));if(gg)P.a+=':@'+gg.n;s=await gespieltText(env,z,ga,gg)}catch(e){await klebe(env,chat,'schublade-klemmt',true);return sende(klemmt())}
      await klebe(env,chat,s.sticker,true,s.text);return sende(s.text)}}
  if(cmd==='stand'||(frei&&standW)||nurArt){const sa=artAus(m?m[2]:text);   /* der Stand erbt keine Art aus dem Faden: „spielt gerade jemand?“ meint immer alles */P.weg='stand';P.art=sa;P.a='stand'+(sa?':'+sa:'');let s;try{s=await standText(env,0,sa)}catch(e){await klebe(env,chat,'schublade-klemmt',true);return sende(klemmt())}await klebe(env,chat,s.sticker,true,s.text);return sende(s.text)}
  if(cmd==='neues'||cmd==='neu'||(frei&&/neues|neuigkeit|neuerung|update|was ist neu|neue version|changelog|geändert|ändert/i.test(text))){P.a='neues';const c=await holChangelog(env);
    return sende(c.length?neuesText(c.slice(-5),'Zuletzt neu im Spiel'):'🐰 '+spruch('zeitung'))}
  if(schalt){P.a='schalt:'+schalt;const M=merk(env);if(privat)return sende('🐰 '+spruch('nurGruppe'));
    if(schalt==='?')return sende('🐰 „/chiemgaubote an“ – ich melde hier von selbst beendete Online-Partien und geschaffte Kampagnen und Neues im Spiel.\n„/chiemgaubote aus“ – ich melde nichts mehr von selbst.');
    const wer=msg.from&&await tg(env,'getChatMember',{chat_id:chat,user_id:msg.from.id}),admin=wer&&wer.ok&&['creator','administrator'].includes(wer.result.status);
    if(!admin)return sende('🐰 '+spruch('nurAdmins'));if(!M)return sende(klemmt());
    await klebe(env,chat,schalt==='aus'?'bin-still':'zu-diensten','schalt');
    if(schalt==='aus'){if(await M.lies('gruppe')===chat)await M.vergiss('gruppe');return sende('🐰 <b>Chiemgaubote aus.</b>\n'+spruch('aus'))}
    await M.schreib('gruppe',chat);return sende('🐰 <b>Chiemgaubote an.</b>\n'+spruch('an')+'\nAbstellen: /chiemgaubote aus · Was ich sonst kann: /hilfe')}
  if(/^analy/.test(cmd)||(!m&&privat&&(ANALYSE.test(text)||GERAET.test(text)||GESAMT.test(text)||kapAus(text)>=0||stich||((karteAus(text)||LAENGSTE.test(text))&&/\bmein|gespielt|partie|\d+ tage|letzt/i.test(text))))||wort){   /* „mein Berg-Spiel“, „das wo ich so lang gespielt hab“ */   /* im Einzelchat reicht wie in der Gruppe eine Art oder ein Abschnitt („Kämpfe der Kampagne“) */
    const arg=m?m[2]:text,teil=teilAus(arg);let art=artAus(arg),karte=karteAus(arg)||(!m&&fad&&fad.weg==='analyse'&&!artAus(arg)&&fad.karte)||'';const lang=LAENGSTE.test(arg);P.weg='analyse';await tg(env,'sendChatAction',{chat_id:chat,action:'typing'});
    /* Faden: ohne eigene Angabe gelten Art und Gerät von eben; wer ein Gerät neu nennt, fängt bei der Art neu an („auf dem Pixel“ meint alle Arten) */
    let b,ger=null,L=null;try{L=await holListe(env)}catch(e){}
    /* „Kapitel 4“ meint die Kampagne; „und die davor?“ blättert im Faden eine Partie zurück (gleiche Art, gleiches Gerät, gleiches Kapitel), „vorletzte“ geht auch ohne Faden */
    let kap=kapAus(arg);const weiter=!m&&DAVOR.test(text),fa=fad&&fad.weg==='analyse'?fad:null,neuArt=!!art,neuKap=kap>=0;if(kap>=0)art='kampagne';let neuGer=false;
    if(kap===99)return sende('🐰 So viele Kapitel hat die Kampagne nicht – es sind '+D.c[KAP_C].ms.length+'.');
    const N=L?await geraeteNamen(env,L):null,gesamt=GESAMT.test(arg||'');
    if(L){ger=geraetAus(arg,L,N);neuGer=!!ger;if(!m&&!ger){if(!art&&!gesamt)art=fart;if(fad&&fad.ger)ger=geraetAus(fad.ger,L,N)}}else if(!m&&!art)art=fart;
    if(L&&gesamt){P.weg='analyse';P.art=art;P.ger=ger?ger.n:'';
      if(!ger){P.a='geraet:?';const liste=[...N.entries()].sort((a,b)=>b[1].t-a[1].t).slice(0,8).map(([uid,e])=>nenn({...(L.find(r=>(r.meta||{}).uid===uid)||{}).meta},N).replace(/,.*$/,''));
        return sende('🐰 Von welchem Gerät? Zum Beispiel: „Wie spielt '+escT(liste[0]||'das Pixel 8')+'?“\n\nIch kenne gerade: '+[...new Set(liste)].map(escT).join(' · '))}
      P.a='geraet:'+ger.n+(art?':'+art:'');let g;try{g=await geraeteBericht(env,L,N,ger,art,zeitAus(arg||''),DOOF[await naechsterTipp(env,chat)])}catch(e){await klebe(env,chat,'schublade-klemmt',true);return sende(klemmt())}
      if(g.name)P.ger=g.name.replace(/,.*$/,'');return sende(g.text,false,g.knoepfe&&g.knoepfe.length?g.knoepfe:undefined)}
    if(!m&&kap<0&&fa&&fa.kap>=0&&!neuArt&&art==='kampagne')kap=fa.kap;
    /* eine Nachfrage ohne neue Angabe bleibt bei der Partie, die gerade gezeigt wird („und die Kämpfe?“ nach „die davor“) */
    const zurueck=weiter?(fa?(fa.zurueck||0)+1:1):!m&&fa&&!neuArt&&!neuKap&&!neuGer&&!/letzte|neueste|zuletzt/i.test(text)?(fa.zurueck||0):0;
    P.art=art;P.ger=ger?ger.n:'';P.kap=kap;P.zurueck=zurueck;P.karte=karte;P.a='analyse'+(art?':'+art:'')+(kap>=0?':k'+(kap+1):'')+(karte?':karte='+karte:'')+(lang?':laengste':'')+(zurueck?':-'+zurueck:'')+(teil?':'+teil:'')+(ger?':@'+ger.n:'');
    try{if(!L)throw 0;b=await letzterBericht(env,art,null,L,ger,{kap,zurueck,karte,lang})}catch(e){await klebe(env,chat,'schublade-klemmt',true);return sende(klemmt())}
    if(!b&&zurueck){P.zurueck=zurueck-1;return sende('🐰 '+spruch('ende'))}
    if(!b)return sende('🐰 '+spruch('nichts')+' keine beendete Partie'+(kap>=0?' in Kapitel '+(kap+1):art?' dieser Art':'')+(karte?' auf dieser Karte':'')+(ger?' von diesem Gerät ('+ger.n+')':'')+' gefunden.'+(ger&&art==='online'?' Bei Online-Partien kann ich nicht nach Gerät suchen.':''));
    await sende(b.kurz,false,tasten(b,privat,env.BASIS));
    return schicke(env,sende,b,teil)}
  /* Geplauder: erst wenn sonst nichts gepasst hat. Gruß zur Uhrzeit, Dank, Lob, Frotzelei, „Kannst du …?“ und die Zauberkugel für Ja-Nein-Fragen. Lange Fragen bleiben „zu kompliziert“. */
  const schwer=text.length>90||text.split(/\s+/).length>14;
  if(!m&&text&&(privat||ruf)&&!schwer){const h=berlin(Date.now()).h,kern=text.replace(/^[\s,!.:]*(?:(?:hey|he|ach|oh|na)[\s,]+)?wolpi[\s,!.:]*/i,'');let k='';
    if(/gute nacht|guad nacht|schlaf (?:gut|schön)|geh(?:e)? (?:jetzt |dann )?(?:ins bett|schlafen)/i.test(text))k='guteNacht';
    else if(/tschüss|tschau|ciao|pfiat|bis (?:morgen|später|bald|dann|gleich)|mach.?s gut|bin (?:dann )?(?:mal )?weg|auf wiedersehen|servus beinand/i.test(text))k='tschuess';
    else if(/danke|dankschön|dankeschön|merci|vergelt/i.test(text))k='danke';
    else if(/(^|[^a-zäöüß])(?:hallo|hi|hey|servus|moin|huhu|grüß (?:gott|dich|euch)|griaß|guten (?:morgen|tag|abend)|guad moing|morgen)([^a-zäöüß]|$)/i.test(text)&&kern.split(/\s+/).length<=4)k=h>=5&&h<10?'grussFrueh':h>=18&&h<22?'grussAbend':h>=22||h<5?'grussNacht':'gruss';
    else if(/guter bot|gut gemacht|super|toll|klasse|spitze|(^|[^a-zäöüß])brav|bist der beste|du bist (?:so )?(?:gut|cool|lustig|witzig|süß|lieb|nett|schlau|klug)|mag dich|hab dich lieb|sei lieb|respekt|bravo|sauber|❤|👍|😍/i.test(text))k='lob';
    else if(/doof|blöd|dumm|depp|nervst|nervig|halt (?:die|den|dein(?:e|en)?) (?:klappe|mund|schnabel|maul)|schlechter bot|idiot|trottel|langweilig|nutzlos|kannst (?:nix|nichts|gar nichts)|hässlich|stinkst|bist (?:so )?(?:schlecht|lahm|unnütz)/i.test(text))k='frech';
    else if(/^(?:kannst du|kann wolpi|könntest du|kann er)([^a-zäöüß]|$)/i.test(kern))k='kannstDu';
    else if(/\?\s*$/.test(text)&&/^(?:und |aber |ob )?(?:soll|sollen|sollte|kann|darf|wird|werde|werden|ist|sind|bin|hat|habe|haben|gewinne|gewinnt|schaffe|schafft|muss|gibt|glaubst|meinst|lohnt|wäre|würde|klappt|geht|bist|hast|magst|willst|kommt|war|wars|stimmt)([^a-zäöüß]|$)/i.test(kern))k='orakel';
    if(k){P.a='plauder:'+k;const s=stickerZu(text,true,true);const t='🐰 '+spruch(k);if(s)await klebe(env,chat,s,true,t);return sende(t)}}
  /* Kein Befehl, kein Stichwort: mit einem Sticker reagieren – angesprochen immer, sonst nur auf bestimmte Wörter und mit Bremse */
  if(!m&&text){
    if(privat){const s=stickerZu(text,true,true);if(s&&await klebe(env,chat,s,true)){P.a='sticker:'+s;return}}   /* im Einzelchat nur bei erkanntem Wort; sonst die Hilfe unten */
    else{const s=stickerZu(text,ruf);if(ruf)P.a=stickerZu(text,true,true)?'sticker:'+s:'unklar';if(s)await klebe(env,chat,s,ruf);
      /* angesprochen und zu kompliziert: zum Schulterzucken ein Satz, damit keiner auf eine kluge Antwort wartet */
      if(P.a==='unklar')await sende('🐰 '+spruch(schwer?'zuSchwer':'unklar')+'\n'+vorschlag(false));return}}   /* nicht an Wolpi gerichtet: P.a bleibt leer, nichts wird aufgehoben */
  if(privat&&text){P.a='unklar';const t='🐰 '+spruch(schwer?'zuSchwer':'unklar')+'\n'+vorschlag(true)+'\n\nAlles, was ich kann: /hilfe';await klebe(env,chat,'hae',true,t);return sende(t)}
  if(m&&new RegExp('^/\\w+@'+BOT+'(\\s|$)','i').test(text))P.a='unklar'}

/* Statt der langen Hilfe: drei wechselnde Fragen, die Wolpi sicher beantworten kann */
const BEISPIELE=['Stand','wer hat gewonnen?','hat heute jemand gespielt?','wie spielt das Pixel 8?','was gibt es Neues?','hast du einen Tipp?','erzähl einen Witz','wer ist der Beste?','was kannst du Neues?','wie lief Kapitel 4?'];
const vorschlag=privat=>{const a=BEISPIELE.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return spruch('probier')+' '+a.slice(0,3).map(x=>'„'+(privat?x[0].toUpperCase()+x.slice(1):'Wolpi, '+x)+'“').join(' · ')};

/* Tipps rotieren (Wunsch des Spielers): je Chat eine gemischte Reihe, die erst ganz durchläuft, bevor sich einer wiederholt – und der erste der neuen Reihe ist nie der letzte der alten */
async function naechsterTipp(env,chat){const M=merk(env),zufall=()=>Math.floor(Math.random()*DOOF.length);if(!M)return zufall();
  try{let r=await M.lies('tipp:'+chat);if(!r||!Array.isArray(r.rest)||!r.rest.length||r.n!==DOOF.length){const a=DOOF.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
      if(r&&a[a.length-1]===r.zuletzt)[a[0],a[a.length-1]]=[a[a.length-1],a[0]];r={n:DOOF.length,rest:a}}
    const i=r.rest.pop();r.zuletzt=i;await M.schreib('tipp:'+chat,r);return i}catch(e){return zufall()}}

/* ---- Merkzettel (Wunsch des Spielers) ----
   Was an Wolpi gerichtet war (Einzelchat, sein Name, Antwort auf ihn, Befehl) und was er daraus gemacht hat: die letzten 300 Einträge unter „log“;
   was er nicht verstanden hat, zusätzlich unter „unklar“ (letzte 200) – daraus lernt er neue Sätze. Nur Text, Uhrzeit, Chat-Art (p = Einzelchat, g = Gruppe),
   kein Absender, kein Chat. Was in der Gruppe nicht an ihn geht, wird in keinem Fall aufgehoben. Lesen: GET /log?k=<REPORT_KEY> (&nur=unklar). */
async function notiere(env,msg,a){const M=merk(env);if(!M||!a)return;const e={t:Date.now(),c:msg.chat.type==='private'?'p':'g',q:String(msg.text||'').trim().slice(0,300),a};
  try{const L=(await M.lies('log'))||[];L.push(e);await M.schreib('log',L.slice(-300));
    if(a==='unklar'){const U=(await M.lies('unklar'))||[];U.push(e);await M.schreib('unklar',U.slice(-200))}}catch(x){}}
export async function antworte(env,msg){const P={a:''},MB=merk(env);try{beutelSetzen(MB&&await MB.lies('beutel'))}catch(e){beutelSetzen(null)}
  try{await antworteKern(env,msg,P);return P.a}finally{   /* liefert, was Wolpi getan hat (Helge braucht das) */
  if(MB&&beutelGeaendert())try{await MB.schreib('beutel',beutelHolen())}catch(e){}
  if(P.weg){const M=merk(env);try{if(M)await M.schreib('faden:'+msg.chat.id,{t:Date.now(),weg:P.weg,art:P.art||'',ger:P.ger||'',kap:P.kap>=0?P.kap:-1,zurueck:P.zurueck||0,karte:P.karte||'',mk:P.mk||''})}catch(e){}}
  await notiere(env,msg,P.a)}}

/* Tipp auf einen Knopf unter dem Kurzbericht. Einzelchat: der ganze Abschnitt als Nachricht. Gruppe: Kurzfassung des Abschnitts
   in einem Fenster, das nur sieht, wer gedrückt hat – der Chat bleibt sauber (Wunsch des Spielers). */
export async function knopf(env,cq){
  const m=String(cq.data||'').match(/^w:(\w+):(\w+):([\w-]{1,40})$/),ch=cq.message&&cq.message.chat,privat=ch&&ch.type==='private';
  const fenster=text=>tg(env,'answerCallbackQuery',{callback_query_id:cq.id,text:String(text).slice(0,200),show_alert:true});
  if(!m||!ch){await tg(env,'answerCallbackQuery',{callback_query_id:cq.id});return}
  if(privat)await tg(env,'answerCallbackQuery',{callback_query_id:cq.id});
  const sende=sender(env,ch.id);let b;
  try{b=await letzterBericht(env,m[2],m[3])}catch(e){return privat?sende(klemmt(),true):fenster('Im Archiv klemmt eine Schublade. Versuch es gleich noch einmal.')}
  if(!b)return privat?sende('🐰 '+spruch('weg'),true):fenster(spruch('weg'));
  if(privat)return schicke(env,sende,b,m[1]);
  return fenster(b.fenster[m[1]]||'Dazu steht in dieser Partie nichts im Archiv.')}

export default {
  async scheduled(ev,env,ctx){ctx.waitUntil(runde(env))},
  async fetch(req,env,ctx){
    const u=new URL(req.url);
    if(req.method==='POST'&&u.pathname==='/tg'){
      if(!env.TELEGRAM_BOT_TOKEN||req.headers.get('x-telegram-bot-api-secret-token')!==await hakenGeheimnis(env.TELEGRAM_BOT_TOKEN))return new Response('nein',{status:403});
      let up=null;try{up=await req.json()}catch(e){}
      const msg=up&&up.message,cq=up&&up.callback_query;
      const p=cq?knopf(env,cq).catch(()=>{}):msg&&msg.chat&&msg.text?antworte(env,msg).catch(()=>{}):null;
      if(p){if(ctx&&ctx.waitUntil)ctx.waitUntil(p);else await p}
      return new Response('ok')}
    /* Zur Kontrolle: die letzten Neuigkeiten als reiner Text (zeigt auch, ob Wolpi die Spielseite erreicht) */
    if(req.method==='GET'&&u.pathname==='/log'){const k=u.searchParams.get('k')||'';if(!env.REPORT_KEY||k!==env.REPORT_KEY)return new Response('nein',{status:403});
      const M=merk(env),nur=u.searchParams.get('nur')==='unklar';return Response.json({unklar:M&&await M.lies('unklar')||[],zettel:M&&await M.lies('zettel')||[],woche:M&&await M.lies('woche')||null,log:nur||!M?[]:await M.lies('log')||[]},{headers:{'cache-control':'no-store'}})}
    if(req.method==='GET'&&u.pathname==='/neues'){const c=await holChangelog(env);return new Response(c.length?neuesText(c.slice(-5),'Zuletzt neu im Spiel').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'):'Die Zeitung ist heute nicht gekommen.',{status:c.length?200:502,headers:{'content-type':'text/plain; charset=utf-8'}})}
    if(req.method==='GET'&&u.pathname==='/wolpi.webp')return new Response(Uint8Array.from(atob(WOLPI),c=>c.charCodeAt(0)),{headers:{'content-type':'image/webp','cache-control':'public, max-age=604800'}});
    if(req.method==='GET'&&(u.pathname==='/b'||u.pathname.startsWith('/b/'))){
      /* Seiten kurz zwischenspeichern: beendete Partien ändern sich nicht, nur die Pfeile und die Übersicht */
      const cache=typeof caches!=='undefined'&&caches.default,treffer=cache&&await cache.match(req);if(treffer)return treffer;
      const antwort=await seite(env,u);if(cache&&antwort.status===200&&ctx&&ctx.waitUntil)ctx.waitUntil(cache.put(req,antwort.clone()));return antwort}
    return new Response('Wolpi, der Chiemgauer Bote: '+(env.TELEGRAM_BOT_TOKEN&&env.REPORT_KEY?'im Dienst':'wartet auf seine Schlüssel'),{headers:{'content-type':'text/plain; charset=utf-8'}})}
};
