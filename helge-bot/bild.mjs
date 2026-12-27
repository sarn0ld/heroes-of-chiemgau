// „Zeig mir den Vampir“: Helge schickt das Bild aus dem Spiel (Wunsch des Spielers, 12/2026).
// Welches Bild gemeint ist, entscheidet der Code (Name, Tippfehler, Synonym, „von ihm“); das Modell liefert nur den Spruch dazu.
// Geschickt wird die Adresse auf der veröffentlichten Spielseite; Telegram holt sie selbst. Als Sticker, weil das WebP mit durchsichtigem Hintergrund dort offiziell geht.
import BILDER from './bilder.mjs';
import {vermutet,synonyme,woerter,abstand} from './suche.mjs';
export const SEITE='https://heroes-of-chiemgau.pages.dev/';
const norm=s=>String(s||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
/* Bilder nur auf ausdrücklichen Wunsch, nie von selbst (Wunsch des Spielers, 12/2026).
   Bitte um ein „Bild/Foto …“ oder „wie sieht … aus“ ist eindeutig; „zeig/schick mir …“ nur, wenn ein Name folgt und es nicht um Zahlen oder Berichte geht */
const RB=/(?:^|[^\p{L}])(?:bild(?:er|chen)?|fotos?|porträts?|portraits?|selfies?|pics?)(?![\p{L}])/iu,AUS=/(?:^|[^\p{L}])wie (?:sieht|sehen|schaut|schauen|siehst|schaust)(?![\p{L}])[^.!?]*(?:^|[^\p{L}])aus(?![\p{L}])/iu,ZEIG=/^(?:und |jetzt |dann |bitte |mal |ok(?:ay)? |na )*(?:zeig|schick|post|(?:kannst|kannste|könntest) du (?:mir |uns |mal |bitte )*[^.!?]*(?:zeigen|schicken|posten))/iu;
const NICHT=/preis|kost|werte?(?:[^\p{L}]|$)|zahlen|statistik|bericht|analyse|partie|spiele?(?:[^\p{L}]|$)|woche|liste|link|gedächtnis|karte|regel|(?:kein|ohne|nicht)[^.!?]{0,20}(?:bild|foto)|(?:um|im) bild|bild dir|bildest/iu;
/* „Bild“ allein reicht nicht („Das Bild von David ist komisch“), es muss eine Bitte sein */
const BITTE=/(?:^|[^\p{L}])(?:zeig\p{L}*|schick\p{L}*|post\p{L}*|gib|her|hast du|habt ihr|gibt(?:'s|s| es)|kannst|könntest|will|möchte|brauche?|bitte|sehen|mach|als)(?![\p{L}])|^(?:und |noch |mal )*(?:ein(?:e|en)? |das |die )?(?:bild(?:er|chen)?|fotos?|porträt|selfie) (?:von|vom|der|des|zu|zum)(?![\p{L}])(?!.*(?:^|[^\p{L}])(?:ist|war|sieht|hat|finde|gefällt|wirkt)(?![\p{L}]))[^.!]{0,40}$/iu;
/* „Wie sieht's aus, David?“ fragt nach dem Befinden */
const GEHTS=/(?:sieht|schaut)(?:['’]?s| es| das)(?![\p{L}])/iu;
export function bildWunsch(q){q=String(q||'');if(NICHT.test(q))return '';if(RB.test(q)&&BITTE.test(q)||AUS.test(q)&&!GEHTS.test(q))return 'sicher';if(RB.test(q))return '';return ZEIG.test(q)?'zeig':''}
/* Alle Namen; bei Helden auch Teile davon („Jennerwein“, „Ludwig“, „Mozart“), wenn sie nur zu einem Bild passen */
const NAMEN=[],TEIL=new Map();
for(const b of BILDER){NAMEN.push([norm(b.n),b]);if(b.a==='held')for(const w of norm(b.n).split(' '))if(w.length>3&&!/^(?:stein|vom|herzog|graf|wild|gwirchtalm)$/.test(w))TEIL.set(w,TEIL.has(w)?null:b)}
for(const [w,b] of TEIL)if(b)NAMEN.push([w,b]);
/* Kurzformen der Städte und andere Wortstellungen für Wasserburgs Bauten; „Hütte“, „Truhe“ … erledigen die Synonyme */
for(const [w,n] of Object.entries({wasserburg:'Wasserburg am Inn',prien:'Prien am Chiemsee',aschau:'Aschau im Chiemgau',reichenhall:'Bad Reichenhall',huberwirt:'Huberwirt am Kellerberg',central:'Café Central',stechl:'Stechl-Keller','rathaus in wasserburg':'Rathaus von Wasserburg','rathaus wasserburg':'Rathaus von Wasserburg','wasserburger rathaus':'Rathaus von Wasserburg','burg in wasserburg':'Burg von Wasserburg','wasserburger burg':'Burg von Wasserburg','sankt jakob':'St. Jakob',jakobskirche:'St. Jakob',truhe:'Schatztruhe',alm:'Almhütte',maibaeume:'Maibaum'})){const b=BILDER.find(x=>x.n===n);if(b)NAMEN.push([w,b])}
NAMEN.sort((x,y)=>y[0].length-x[0].length);
/* Bild zu einem im Text genannten Namen; I = Suchindex für Tippfehler */
export function bildIn(text,I,nur){let t=String(text||'');if(I)for(const g of vermutet(I,t))t=t.replace(g.war,g.w);const s=' '+norm(t)+' ';
  for(const [n,b] of NAMEN)if(new RegExp(' '+n+'(?:s|n|en|e|es)? ').test(s)&&(!nur||nur.test(b.a)))return b;return null}
/* „Rosenheim der Untoten“: Stadtbild in der Fassung des Volks */
function stadtVolk(q,I){const v=VOLK.find(x=>x[1].test(q));if(!v||v[0]==='kingdom')return null;const b=bildIn(q,I,/^stadt$/),k=v[0]==='covenant'?'grab':'ork';return b&&(b.v||'').split(',').includes(k)?{n:b.n+(k==='grab'?' des Grabesbunds':' der Horde'),p:b.p.replace('.webp','-'+k+'.webp'),a:'stadt'}:null}
/* „Kneipe der Untoten“ = Totenschenke: Gebäude (auch umgangssprachlich) und Volk zusammen ergeben den Namen bei diesem Volk (Wunsch des Spielers, 12/2026) */
const VOLK=[['covenant',/(?:^|[^\p{L}])(?:(?:un)?toten?|untoter|grabesbund(?:e?s)?|zombies?|skelette?n?|geister|vampiren?)(?![\p{L}])/iu],['stronghold',/(?:^|[^\p{L}])(?:orks?|orcs?|horde|goblins?|barbaren|grünhäuten?)(?![\p{L}])/iu],['kingdom',/(?:^|[^\p{L}])(?:menschen|königreich(?:e?s)?|ritter|royals?)(?![\p{L}])/iu]];
const BAU=BILDER.filter(b=>b.a==='gebaeude').map(b=>{const m=b.p.match(/\/([a-z0-9]+)(?:_([a-z]+))?\.webp$/);return {b,k:m[1],f:m[2]||'kingdom'}});
export function volksBau(text){const t=String(text||''),v=VOLK.find(x=>x[1].test(t));if(!v)return null;const f=v[0],S=synonyme(t);for(const w of woerter(t))S.add(w);
  /* Gebäude an seinem gewöhnlichen Namen erkennen; bei „Magiergilde I/II“ zählt das Wort ohne Nummer */
  for(const x of BAU.filter(x=>x.f==='kingdom')){const n=woerter(x.b.n.replace(/ I+$/,''));if(n.length&&n.every(y=>S.has(y))){const z=BAU.find(y=>y.k===x.k&&y.f===f);if(z)return z.b}}
  return /(?:^|[^\p{L}])(?:stadt|burg|schloss|dorf|festung)(?![\p{L}])/iu.test(t)?BILDER.find(b=>b.p==='img/orte/'+f+'.webp')||null:null}
const DAVOR=/einheit|held|artefakt|gebaeude|stadt|volk|ort/;   /* „ein Bild davon“: nicht Gold oder Glück aus der letzten Antwort */
/* Spitznamen aus Helges Gedächtnis („David hat den Spitznamen Knecht Rödrecht“ → „Bild vom Knecht“ = David; Wunsch des Spielers, 12/2026).
   Jedes bedeutsame Wort der Bitte muss in der Notiz stehen (kleine Tippfehler erlaubt), sonst träfe „Bild von der Katze von David“ irgendetwas. */
const FUELL=/^(?:bild(?:er|chen)?|fotos?|portraets?|portraits?|selfies?|pics?|zeig\w*|schick\w*|post\w*|gib|mal|mir|uns|bitte|jetzt|noch|nochmal|doch|auch|her|hier|helge|eins?|eine[nrsm]?|vom|von|der|die|das|den|dem|des|und|du|ich|kannst|koenntest|hast|habt|ihr|will|moechte|haben|sehen|wie|sieht|schaut|aus|eigentlich|denn|so|in|an|zu|zum|als|unser\w*)$/;
function ausGedaechtnis(q,L){const w=norm(q).split(' ').filter(x=>x.length>2&&!FUELL.test(x));if(!w.length||!w.some(x=>x.length>3))return null;
  for(const e of (L||[]).slice().reverse()){const x=String(e&&e.x||e),n=norm(x).split(' ');
    if(w.every(a=>n.some(b=>a===b||a.length>5&&b.length>5&&abstand(a,b,1)<=1))){const b=bildIn(x,null,/^held$/)||bildIn(x,null,DAVOR);if(b)return b}}
  return null}
/* „Schick ein Bild von einem Boss“: irgendeiner davon (Merkzettel 27.12.); test.mjs prüft die Liste am Spiel */
export const BOSSE=['Bergriese','Wilde Jagd','Seedrache','Kasermandl'];
/* Gibt es nicht („Bergdrache“): die Einheit mit dem längsten gleichen Wortende, bei Gleichstand ein Boss */
function aehnlich(q){let best=null,l=5;for(const w0 of norm(q).split(' ')){if(w0.length<8)continue;for(const w of new Set([w0,...['n','s','en','es'].filter(e=>w0.endsWith(e)).map(e=>w0.slice(0,-e.length))]))for(const b of BILDER){if(b.a!=='einheit')continue;const n=norm(b.n);let i=0;while(i<n.length&&i<w.length&&n[n.length-1-i]===w[w.length-1-i])i++;
  if(i>l||i===l&&i>5&&BOSSE.includes(b.n)&&!BOSSE.includes(best.n)){l=i;best=Object.assign({},b,{statt:w0})}}}return best}
/* „Ich meine einen Bergdrachen oder so“ direkt nach einer Bildbitte ist noch dieselbe Bitte */
export const bildNachfrage=(q,verlauf)=>{const v=(verlauf||[]).slice(-1)[0];return !!v&&/^(?:nein|ne|nee|nö)?[\s,.!]*ich mein/i.test(String(q||''))&&bildWunsch(v.q)==='sicher'};
export function bildFuer(frage,verlauf,I,gedaechtnis){if(bildNachfrage(frage,verlauf))frage='Bild von '+frage;const w=bildWunsch(frage);if(!w)return null;const q=String(frage);
  const vb=volksBau(q);let b=vb&&vb.a==='gebaeude'?vb:stadtVolk(q,I)||vb||bildIn(q,I);if(b)return b;
  b=ausGedaechtnis(q,gedaechtnis);if(b)return b;
  if(/(?:^|[^\p{L}])(?:boss(?:e|es|en)?|endgegner[ns]?)(?![\p{L}])/iu.test(q)){const L=BILDER.filter(x=>BOSSE.includes(x.n));if(L.length)return L[Math.floor(Math.random()*L.length)]}
  if(/(?:^|[^\p{L}])(?:dich|dir|du aus|siehst du|schaust du|selfie)(?![\p{L}])/iu.test(q)&&!/kannst du|könntest du/i.test(q))return BILDER.find(x=>x.n==='Helge')||null;
  /* anderes Wort dafür („Wehrwolf“, „Kini“): Name, dessen Wörter alle zu den Synonymen gehören */
  const S=synonyme(q);if(S.size){let best=null;for(const x of BILDER){const W=woerter(x.n);if(W.length&&W.every(y=>S.has(y))&&(!best||W.length>woerter(best.n).length))best=x}if(best)return best}
  b=aehnlich(q);if(b)return b;
  /* „ein Bild von ihm“: zuletzt Genanntes, erst in der Frage, dann in der Antwort */
  if(/(?:^|[^\p{L}])(?:ihm|ihn|ihr|ihnen|er|sie|es|davon|dem|der|den|das|die)(?![\p{L}])/iu.test(q))for(const v of (verlauf||[]).slice(-3).reverse()){b=bildIn(v.q,I,DAVOR)||bildIn(v.a,null,DAVOR);if(b)return b}
  return null}
export const adresse=b=>SEITE+b.p;
