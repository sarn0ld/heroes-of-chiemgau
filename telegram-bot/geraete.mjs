/* Geräte auseinanderhalten, ohne Kennungen zu zeigen (Wunsch des Spielers): Jede Gerätekennung (meta.uid) bekommt einen festen Spitznamen
   aus dem Chiemgau („Dachs“, „Gams“). Er erscheint nur, wenn zwei Geräte sonst gleich hießen („kleines iPhone, als App“), und man kann
   mit ihm fragen („Wie spielt der Dachs?“). Die Zuordnung Kennung → Spitzname merkt sich Wolpi, damit sie sich nie ändert. */
import {geraet} from './analyse.mjs';
import {geraetAus as geraetGrob} from './auswahl.mjs';
export const SPITZ=['Dachs','Gams','Luchs','Biber','Otter','Uhu','Kauz','Specht','Hirsch','Murmel','Igel','Marder','Reiher','Hecht','Forelle','Falke','Storch','Steinbock','Auerhahn','Eichkatzl','Kuckuck','Renke','Saibling','Wiesel','Habicht','Dohle','Hummel','Gimpel','Zeisig','Molch','Unke','Bussard','Fasan','Iltis','Karpfen','Libelle'];
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
/* „kleines iPhone, als App“ – ohne Systemversion */
export const kurz=m=>geraet(m||{}).replace(/ \([^)]*\)/,'');
/* gemerkt: {uid: Spitzname} (wird ergänzt). Liefert {namen: Map uid → {spitz, kurz, zeig, t}, neu: ob etwas dazukam} */
export function spitznamen(L,gemerkt){const G=new Map();gemerkt=gemerkt||{};
  for(const r of L||[]){const m=r.meta||{};if(!m.uid||!(m.dev||m.m||m.scr))continue;const g=G.get(m.uid);if(!g)G.set(m.uid,{erst:r.t,t:r.t,m});else{if(r.t<g.erst)g.erst=r.t;if(r.t>g.t){g.t=r.t;g.m=m}}}
  const vergeben=new Set(Object.values(gemerkt));let neu=false;
  for(const [uid,g] of [...G].sort((a,b)=>a[1].erst-b[1].erst||(a[0]<b[0]?-1:1))){if(gemerkt[uid])continue;let i=hash(uid)%SPITZ.length,n=0;while(vergeben.has(SPITZ[i])&&n++<SPITZ.length)i=(i+1)%SPITZ.length;
    const name=n>SPITZ.length?SPITZ[i]+' '+(vergeben.size+1):SPITZ[i];gemerkt[uid]=name;vergeben.add(name);neu=true}
  const zahl=new Map();for(const g of G.values()){const k=kurz(g.m);zahl.set(k,(zahl.get(k)||0)+1)}
  const namen=new Map();for(const [uid,g] of G){const k=kurz(g.m);namen.set(uid,{spitz:gemerkt[uid],kurz:k,zeig:zahl.get(k)>1,t:g.t})}
  return {namen,gemerkt,neu}}
/* Name eines Geräts für die Anzeige: mit Spitznamen nur, wenn es sonst verwechselbar wäre */
export function nenn(m,N){const k=kurz(m)||'unbekanntes Gerät',e=N&&m&&m.uid&&N.get(m.uid);if(!e||!e.zeig)return k;const i=k.indexOf(',');return i<0?k+' „'+e.spitz+'“':k.slice(0,i)+' „'+e.spitz+'“'+k.slice(i)}
/* Welches Gerät meint der Text? Erst der Spitzname (genau ein Gerät), sonst Modell oder Größe wie bisher (kann mehrere treffen) */
export function geraetAus(text,L,N){const t=String(text||'').toLowerCase();
  if(N)for(const [uid,e] of N)if(new RegExp('(^|[^a-zäöüß])'+e.spitz.toLowerCase()+'([^a-zäöüß]|$)').test(t))return {n:nenn({...( [...(L||[])].find(r=>(r.meta||{}).uid===uid)||{}).meta,uid},new Map([[uid,{...e,zeig:true}]])).replace(/,.*$/,''),f:m=>m.uid===uid,uid};
  return geraetGrob(text,L)}
export const SPITZ_RE=new RegExp('(^|[^a-zäöüß])(?:'+SPITZ.join('|')+')([^a-zäöüß]|$)','i');
