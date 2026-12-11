// Wolpis Sticker: welcher zu welchem Anlass passt. Reine Rechnung, kein Netz.
// Reihenfolge wie im Set „Wolpi“ bei Telegram (sticker-set.py → SETS, dort nur hinten anhängen) – darüber findet der Bot die Kennung des Stickers.
export const SET='wolpi_by_ChiemgauerBoteBot';
export const STICKER=['extrablatt','wer-ist-dran','wo-bleibst-du','na-endlich','bin-unterwegs','guten-morgen','brotzeit','glueckwunsch','sauber','ja-mei','zefix','ich-wars-nicht','bussi','pfiat-di',
  'lachen','weinen','verliebt','schlafen','verstecken','feiern','denken','aufgeben',
  /* 12/2026 angehängt (Wunschliste des Bots) */
  'oh-mei','gut-gespielt','servus','hae','guad-nacht','des-ging-schnell','ausdauer','auf-gehts','eilmeldung','schublade-klemmt','gern-gschehn','zu-diensten','bin-still','prost'];
const W='(^|[^a-zäöüß])',E='([^a-zäöüß]|$)',wort=w=>new RegExp(W+'(?:'+w+')'+E,'i');
/* Wörter im Chat → Sticker (auch ohne Ansprache; dann gilt die Bremse) */
const CHAT=[
 [wort('guten morgen|guad(?:n|en)? morg(?:en|n)|moin|gu+ten morgen'),'guten-morgen'],
 [wort('gute nacht|guad nacht|schlaf(?:t)? gut|schlaf(?:t)? schön'),'guad-nacht'],
 [wort('servus|griaß (?:eich|di)|grüß (?:gott|euch)|hallo (?:zusammen|leute|miteinander)'),'servus'],
 [wort('pfiat(?: ?di| ?eich)?|bis morgen|bis später|bis dann|tschüss|ciao|bin dann weg'),'pfiat-di'],
 [wort('zefix|kruzifix|sakra|mist|verdammt|scheiße?|so ein schmarrn'),'zefix'],
 [wort('bug|bugs|fehler|geht nicht|kaputt|abgestürzt|absturz|hängt sich auf|funktioniert nicht'),'ich-wars-nicht'],
 [wort('brotzeit|mahlzeit|hunger|mittagessen|breze[ln]?'),'brotzeit'],
 [wort('prost|feierabendbier'),'prost'],
 [wort('wer spielt mit|neue partie|neues spiel|auf geht(?:\\\'|’)?s|pack ma(?:\\\'|’)?s'),'auf-gehts']];
/* Nur wenn Wolpi gemeint ist (sein Name im Satz, Antwort auf ihn oder Einzelchat) */
const ANREDE=[
 [wort('danke(?:schön)?|merci|vergelts gott'),['gern-gschehn','bussi']],
 [wort('wie geht|bist du da|noch da|lebst du|alles klar|was machst du|wo bist du'),['bin-unterwegs','sauber']],
 [wort('hallo|hey|hi|grüß dich'),['servus']],
 [wort('guter|braver?|super|toll|klasse|lieb|bester?|gut gemacht|süß'),['verliebt','sauber']],
 [wort('blöd(?:er)?|dumm(?:er)?|doof(?:er)?|nervst?|halt(?:s)? maul|still|ruhe'),['weinen','verstecken']],
 [wort('witz|lustig|haha+|lol'),['lachen']],
 [wort('bier|feierabend'),['prost']],
 [wort('gewonnen|sieg'),['feiern']]];
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
/* Welcher Sticker passt auf diese Nachricht? gemeint = Wolpi ist angesprochen. '' = keiner. */
export function stickerZu(text,gemeint,ohneRest){const t=String(text||'');
  if(gemeint)for(const [re,l] of ANREDE)if(re.test(t))return l[hash(t)%l.length];
  for(const [re,n] of CHAT)if(re.test(t))return n;
  return gemeint&&!ohneRest?['hae','ja-mei','denken'][hash(t)%3]:''}   /* angesprochen, aber nichts erkannt: Hä?, Schulterzucken oder Grübeln */
/* Sticker vor der Eilmeldung zu einer beendeten Partie; b = Bericht (laune, art, tempo, id) */
export function stickerEnde(b){b=b||{};
  if(b.laune==='niederlage')return 'oh-mei';if(b.art==='online')return 'gut-gespielt';if(b.laune==='endlich')return 'na-endlich';
  if(b.tempo==='schnell')return 'des-ging-schnell';if(b.tempo==='lang')return 'ausdauer';   /* gemessen an den bisherigen Siegen (tempo in auswahl.mjs) */
  return ['glueckwunsch','eilmeldung'][hash(String(b.id||''))%2]}
