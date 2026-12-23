// „Zeig mir den Vampir“: Helge schickt das Bild aus dem Spiel (Wunsch des Spielers, 12/2026).
// Welches Bild gemeint ist, entscheidet der Code (Name, Tippfehler, Synonym, „von ihm“); das Modell liefert nur den Spruch dazu.
// Geschickt wird die Adresse auf der veröffentlichten Spielseite; Telegram holt sie selbst. Als Sticker, weil das WebP mit durchsichtigem Hintergrund dort offiziell geht.
import BILDER from './bilder.mjs';
import {vermutet,synonyme,woerter} from './suche.mjs';
export const SEITE='https://heroes-of-chiemgau.pages.dev/';
const norm=s=>String(s||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
/* Bilder nur auf ausdrücklichen Wunsch, nie von selbst (Wunsch des Spielers, 12/2026).
   Bitte um ein „Bild/Foto …“ oder „wie sieht … aus“ ist eindeutig; „zeig/schick mir …“ nur, wenn ein Name folgt und es nicht um Zahlen oder Berichte geht */
const RB=/(?:^|[^\p{L}])(?:bild(?:er|chen)?|fotos?|porträts?|portraits?|selfies?|pics?)(?![\p{L}])/iu,AUS=/(?:^|[^\p{L}])wie (?:sieht|sehen|schaut|schauen|siehst|schaust)(?![\p{L}])[^.!?]*(?:^|[^\p{L}])aus(?![\p{L}])/iu,ZEIG=/^(?:und |jetzt |dann |bitte |mal |ok(?:ay)? |na )*(?:zeig|schick|post|(?:kannst|kannste|könntest) du (?:mir |uns |mal |bitte )*[^.!?]*(?:zeigen|schicken|posten))/iu;
const NICHT=/preis|kost|werte?(?:[^\p{L}]|$)|zahlen|statistik|bericht|analyse|partie|spiele?(?:[^\p{L}]|$)|woche|liste|link|gedächtnis|karte|regel|(?:kein|ohne|nicht)[^.!?]{0,20}(?:bild|foto)|(?:um|im) bild|bild dir|bildest/iu;
/* „Bild“ allein reicht nicht („Das Bild von David ist komisch“), es muss eine Bitte sein */
const BITTE=/(?:^|[^\p{L}])(?:zeig\p{L}*|schick\p{L}*|post\p{L}*|gib|her|hast du|habt ihr|gibt(?:'s|s| es)|kannst|könntest|will|möchte|brauche?|bitte|sehen|mach)(?![\p{L}])|^(?:und |noch |mal )*(?:ein(?:e|en)? |das |die )?(?:bild(?:er|chen)?|fotos?|porträt|selfie) (?:von|vom|der|des|zu|zum)(?![\p{L}])(?!.*(?:^|[^\p{L}])(?:ist|war|sieht|hat|finde|gefällt|wirkt)(?![\p{L}]))[^.!]{0,40}$/iu;
/* „Wie sieht's aus, David?“ fragt nach dem Befinden */
const GEHTS=/(?:sieht|schaut)(?:['’]?s| es| das)(?![\p{L}])/iu;
export function bildWunsch(q){q=String(q||'');if(NICHT.test(q))return '';if(RB.test(q)&&BITTE.test(q)||AUS.test(q)&&!GEHTS.test(q))return 'sicher';if(RB.test(q))return '';return ZEIG.test(q)?'zeig':''}
/* Alle Namen; bei Helden auch Teile davon („Jennerwein“, „Ludwig“, „Mozart“), wenn sie nur zu einem Bild passen */
const NAMEN=[],TEIL=new Map();
for(const b of BILDER){NAMEN.push([norm(b.n),b]);if(b.a==='held')for(const w of norm(b.n).split(' '))if(w.length>3&&!/^(?:stein|vom|herzog|graf|wild|gwirchtalm)$/.test(w))TEIL.set(w,TEIL.has(w)?null:b)}
for(const [w,b] of TEIL)if(b)NAMEN.push([w,b]);
NAMEN.sort((x,y)=>y[0].length-x[0].length);
/* Bild zu einem im Text genannten Namen; I = Suchindex für Tippfehler */
export function bildIn(text,I){let t=String(text||'');if(I)for(const g of vermutet(I,t))t=t.replace(g.war,g.w);const s=' '+norm(t)+' ';
  for(const [n,b] of NAMEN)if(new RegExp(' '+n+'(?:s|n|en|e|es)? ').test(s))return b;return null}
export function bildFuer(frage,verlauf,I){const w=bildWunsch(frage);if(!w)return null;const q=String(frage);
  let b=bildIn(q,I);if(b)return b;
  if(/(?:^|[^\p{L}])(?:dich|dir|du aus|siehst du|schaust du|selfie)(?![\p{L}])/iu.test(q)&&!/kannst du|könntest du/i.test(q))return BILDER.find(x=>x.n==='Helge')||null;
  /* anderes Wort dafür („Wehrwolf“, „Kini“): Name, dessen Wörter alle zu den Synonymen gehören */
  const S=synonyme(q);if(S.size){let best=null;for(const x of BILDER){const W=woerter(x.n);if(W.length&&W.every(y=>S.has(y))&&(!best||W.length>woerter(best.n).length))best=x}if(best)return best}
  /* „ein Bild von ihm“: zuletzt Genanntes, erst in der Frage, dann in der Antwort */
  if(/(?:^|[^\p{L}])(?:ihm|ihn|ihr|ihnen|er|sie|es|davon|dem|der|den|das|die)(?![\p{L}])/iu.test(q))for(const v of (verlauf||[]).slice(-3).reverse()){b=bildIn(v.q,I)||bildIn(v.a,null);if(b)return b}
  return null}
export const adresse=b=>SEITE+b.p;
