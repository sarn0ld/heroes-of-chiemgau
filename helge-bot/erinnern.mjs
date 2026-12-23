// Helges eigenes Gedächtnis (Wunsch des Spielers, 12/2026): Was ihm Leute im Chat erzählen (Spitznamen, Insider, Vorlieben, Abmachungen), merkt er sich selbst.
// Das Modell hängt dafür an seine Antwort eine Zeile „MERKE: …“, der Code trennt sie ab und speichert sie – ohne zweite Modellabfrage.
// Je Chat getrennt (nichts aus einem Einzelchat landet in der Gruppe). Spielwissen gehört nicht hinein: Das kommt nur aus wissen.json, sonst könnte ihm jeder falsche Werte beibringen.
import {index,suche} from './suche.mjs';
export const MERK_MAX=60,MERK_LANG=180;
const key=chat=>'erinnern:'+chat,worte=s=>new Set(String(s).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]);
/* „MERKE: …“ von der Antwort trennen */
export function merkeAus(s){const N=[],t=String(s||'').replace(/(?:^|\s)[*_[(]*MERKE[*_]*\s*:[*_]*\s*([^\n]*)/g,(m,x)=>{N.push(x);return ''}).trim();return {text:t,merke:N.map(sauber).filter(Boolean)}}
/* Was nicht ins Gedächtnis darf: leere Notizen, Adressen, lange Nummern, Spielwerte */
export function sauber(x){x=String(x||'').replace(/\s+/g,' ').replace(/^[„"“\s–—-]+|[\])”"“\s]+$/g,'').slice(0,MERK_LANG).trim();
  if(x.length<6||/^(?:nichts|nix|keine?s?|leer|—)(?:[\s.!]|$)/i.test(x)||/https?:|www\.|@\w|\d[\d\s/-]{6,}\d|passwor|kennwort/i.test(x)||/\d+\s*(?:gold|holz|erz|salz|kristall|angriff|verteidigung|leben|mana|schaden)/i.test(x))return '';return x}
/* „Merk dir: …“ wird auch dann gespeichert, wenn das Modell die Notiz vergisst */
export const AUFTRAG=/(?:^|[^\p{L}])merk(?:e|s)?(?: es)? dir(?![\p{L}])/iu;
export function ausAuftrag(q){const m=String(q).match(/(?:^|[^\p{L}])merk(?:e|s)?(?: es)? dir(?:\s+(?:mal|bitte|das|jetzt|gut|endlich))*\s*[:,–-]?\s*(?:dass\s+)?([\s\S]+)/iu);return m&&!/\?\s*$/.test(q)?sauber(m[1]):''}
/* Erklärt jemand etwas? Dann bekommt das Modell einen deutlichen Hinweis */
export const ERKLAERT=/(?:ist|sind) (?:das ?selbe|der ?selbe|die ?selbe|das gleiche|der gleiche|ein anderer name|der spitzname)|(?:heißt|nennen wir|nennt man|spitzname|gemeint ist|damit (?:du|ihr) (?:es |das )?(?:weißt|wisst))|verstehst du|(?:ich|wir) (?:hab|habe|haben)(?:'s|’s| es| dir)? .{0,20}(?:erklärt|gesagt)/i;
export async function lade(M,chat){return (M&&await M.lies(key(chat)))||[]}
export async function speichere(M,chat,neu,jetzt){if(!M||!neu.length)return 0;let L=await lade(M,chat),n=0;
  for(const x of neu.slice(0,2)){const w=worte(x);
    L=L.filter(e=>{const a=worte(e.x),g=[...a].filter(y=>w.has(y)).length;return g/Math.max(1,Math.min(a.size,w.size))<0.8});   /* fast dasselbe: die neue Fassung ersetzt die alte */
    L.push({t:jetzt,x});n++}
  await M.schreib(key(chat),L.slice(-MERK_MAX));return n}
/* Mitgeben: die neuesten acht und was sonst zur Frage passt – so bleibt der Auftrag auch mit vollem Gedächtnis klein */
export function passend(L,frage){if(L.length<=14)return L.map(e=>e.x);const neu=L.slice(-8).map(e=>e.x),alt=L.slice(0,-8).map(e=>({t:'',x:e.x,a:'daten'}));
  return suche(index(alt),frage,800).slice(0,6).map(e=>e.x).concat(neu)}
/* „Vergiss das“ (das Letzte), „vergiss alles“, „vergiss, dass …“ – „vergiss es“ und „vergiss nicht“ sind keine Aufträge. null = kein Auftrag, sonst Zahl der gelöschten Einträge */
export async function vergiss(M,chat,q){const m=String(q).match(/^\s*(?:bitte )?vergiss(?:\s+(?:bitte|mal|wieder))*[\s:,]+([\s\S]+?)[\s.!]*$/i);if(!m||/^(?:es|nicht|nie|mal|bloß nicht)(?:\s|$)/i.test(m[1])||/\?\s*$/.test(q))return null;
  const L=await lade(M,chat);let R;if(/^(?:alles|alle)(?:\s|$)/i.test(m[1]))R=[];else if(/^(?:das|den|die)(?: letzte)?(?: wieder)?$/i.test(m[1]))R=L.slice(0,-1);
  else{const w=[...worte(m[1])].filter(y=>!/^(?:dass|das|der|die|den|was|ist|mit|von|und|über|sache|ich|dir)$/.test(y));if(!w.length)return null;R=L.filter(e=>{const a=worte(e.x);return w.filter(y=>a.has(y)).length/w.length<0.6})}
  await M.schreib(key(chat),R);return L.length-R.length}
export const ZEIG=/was (?:hast du dir|hast du dir (?:alles|so))[^.!?]{0,15} ?gemerkt|was weißt du (?:alles |so )?(?:über uns|von uns)|zeig[^.!?]{0,12} gedächtnis|was steht in deinem gedächtnis/i;
