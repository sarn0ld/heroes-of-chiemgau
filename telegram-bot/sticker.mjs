// Wolpis Sticker: welcher zu welchem Anlass passt. Reine Rechnung, kein Netz.
// Reihenfolge wie im Set „Wolpi“ bei Telegram (sticker-set.py → SETS, dort nur hinten anhängen) – darüber findet der Bot die Kennung des Stickers.
export const SET='wolpi_by_ChiemgauerBoteBot';
export const STICKER=['extrablatt','wer-ist-dran','wo-bleibst-du','na-endlich','bin-unterwegs','guten-morgen','brotzeit','glueckwunsch','sauber','ja-mei','zefix','ich-wars-nicht','bussi','pfiat-di',
  'lachen','weinen','verliebt','schlafen','verstecken','feiern','denken','aufgeben'];
const W='(^|[^a-zäöüß])',E='([^a-zäöüß]|$)',wort=w=>new RegExp(W+'(?:'+w+')'+E,'i');
/* Wörter im Chat → Sticker (auch ohne Ansprache; dann gilt die Bremse) */
const CHAT=[
 [wort('guten morgen|guad(?:n|en)? morg(?:en|n)|moin|gu+ten morgen'),'guten-morgen'],
 [wort('gute nacht|guad nacht|schlaf(?:t)? gut|schlaf(?:t)? schön'),'schlafen'],
 [wort('pfiat(?: ?di| ?eich)?|servus|bis morgen|bis später|bis dann|tschüss|ciao|bin dann weg'),'pfiat-di'],
 [wort('zefix|kruzifix|sakra|mist|verdammt|scheiße?|so ein schmarrn'),'zefix'],
 [wort('bug|bugs|fehler|geht nicht|kaputt|abgestürzt|absturz|hängt sich auf|funktioniert nicht'),'ich-wars-nicht'],
 [wort('brotzeit|mahlzeit|hunger|mittagessen|breze[ln]?'),'brotzeit']];
/* Nur wenn Wolpi gemeint ist (sein Name im Satz, Antwort auf ihn oder Einzelchat) */
const ANREDE=[
 [wort('danke(?:schön)?|merci|vergelts gott'),['bussi']],
 [wort('wie geht|bist du da|noch da|lebst du|alles klar|was machst du|wo bist du|hallo|hey|hi|grüß dich|griaß di'),['bin-unterwegs','sauber']],
 [wort('guter|braver?|super|toll|klasse|lieb|bester?|gut gemacht|süß'),['verliebt','sauber']],
 [wort('blöd(?:er)?|dumm(?:er)?|doof(?:er)?|nervst?|halt(?:s)? maul|still|ruhe'),['weinen','verstecken']],
 [wort('witz|lustig|haha+|lol'),['lachen']],
 [wort('prost|bier|feierabend|gewonnen|sieg'),['feiern']]];
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
/* Welcher Sticker passt auf diese Nachricht? gemeint = Wolpi ist angesprochen. '' = keiner. */
export function stickerZu(text,gemeint,ohneRest){const t=String(text||'');
  if(gemeint)for(const [re,l] of ANREDE)if(re.test(t))return l[hash(t)%l.length];
  for(const [re,n] of CHAT)if(re.test(t))return n;
  return gemeint&&!ohneRest?['ja-mei','denken'][hash(t)%2]:''}   /* angesprochen, aber nichts erkannt: Schulterzucken oder Grübeln */
/* Sticker vor Wolpis eigenen Meldungen */
export const stickerEnde=laune=>laune==='niederlage'?'weinen':laune==='endlich'?'na-endlich':'glueckwunsch';
