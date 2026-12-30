// Tipps zur Kampagne „Die Maibäume des Schicksals“ (Wunsch des Spielers, 12/2026; Liste von ihm abgesegnet).
// Der Code erkennt das Kapitel und sucht ein, zwei Tipps aus; nur diese bekommt das Modell zu sehen. Bei „Und sonst?“ kommen die nächsten.
// Geheim bleiben: wer den Maibaum gestohlen hat, wie Kapitel und Geschichte ausgehen, Lage des Verstecks, Fundorte, Truppenzahlen und Stärkewerte.
// t = Tipp, s = wann er zur Frage besonders passt (kommt dann zuerst). Ändert sich ein Kapitel im Spiel, hier nachziehen (test.mjs prüft die wichtigsten Angaben am Spiel).
export const TIPPS={
1:{n:'Holz vor der Hüttn',wer:'Juli',l:[
  {t:'Heinz vom Stein muss man gar nicht besiegen: Es reichen 99 Holz am Maibaum in Amerang.',s:/heinz|besieg|schlag|gewinn|muss/i},
  {t:'Heinz rückt ab Tag 3 aus. Bis dahin in Wasserburg Truppen kaufen und Juli nicht allein ins Feld schicken – die meisten verlieren, weil sie sich ihm zu früh stellen.',s:/heinz|stark|schlag|besieg|verlier/i},
  {t:'Holz gibt es bei drei Sägewerken auf der Karte und gegen Gold auf dem Marktplatz.',s:/holz|sägewerk|markt/i},
  {t:'Wasserburg nie leer stehen lassen: Fällt die Stadt, ist es meistens vorbei.',s:/wasserburg|stadt|verteidig|verlier/i},
  {t:'Eine Andeutung, mehr nicht: Wer in den ersten beiden Tagen sehr flott ist, kann in Trostberg etwas erleben.',s:/trostberg|geheim|schnell/i}]},
2:{n:'Der Frevel von Chieming',wer:'Arne',l:[
  {t:'Stefan bleibt in Gars, bis Arne den Tatort in Chieming untersucht hat. Also erst eine starke Armee aufbauen, dann zum Tatort.',s:/stefan|stark|tatort|chieming|greif|angr/i},
  {t:'Stefan ist so stark, weil er als Barbar viel Angriff mitbringt, in einer befestigten Stadt sitzt und jede Woche neue Truppen bekommt. Ewig warten hilft deshalb auch nicht.',s:/warum|wieso|weshalb|stark/i},
  {t:'Das Ziel ist nur Gars. Zieht Stefan nach dem Tatort los, ist seine Stadt schwächer besetzt – man kann an ihm vorbei und sie nehmen.',s:/gars|ziel|stefan|besieg|schlag/i},
  {t:'Auf den Wegen nach Gars stehen dicke Oger. Die kosten viele Truppen, danach erst auffüllen und nicht angeschlagen zu Stefan.',s:/oger|weg|brücke|norden/i},
  {t:'In den ersten Wochen jeden Tag bauen und Minen holen, am Wochenanfang alle Truppen kaufen und zu Arne bringen. Wer Stefan mit halber Armee trifft, verliert.',s:/bauen|truppen|gold|armee|aufbau/i}]},
3:{n:'Spurensuche mit der Axt',wer:'Stefan',l:[
  {t:'Finger weg von Wasserburg: Die Stadt ist viel zu stark besetzt, daran scheitern fast alle. Einfach daran vorbeiziehen.',s:/wasserburg|stadt|verlier|erober/i},
  {t:'Kreaturen der Horde schließen sich Stefan kostenlos an. Möglichst viele davon einsammeln, bevor es in die großen Kämpfe geht.',s:/horde|ork|goblin|wölf|wolf|truppen|armee|anschlie/i},
  {t:'Es gibt keinen Zeitdruck. Lieber in Ruhe wachsen und nur kämpfen, was als schwach angezeigt wird.',s:/zeit|tage|eile|kämpf/i},
  {t:'Vor Trostberg warten noch einmal starke Gegner. Nicht mit angeschlagener Armee hinlaufen.',s:/trostberg|amulett|wölf|wolf/i},
  {t:'In Gars kann man ab Tag 8 Truppen und Helden anheuern. Vorher ist dort niemand.',s:/gars|anheuer|kaufen|truppen/i}]},
4:{n:'Des Abtes Segen',wer:'der Abt',l:[
  {t:'Es zählen nur die Wipfel und der Hochfelln. Julis Stadt muss man nicht erobern.',s:/wasserburg|stadt|ziel|wipfel|hochfelln/i},
  {t:'Pro Tipp: Gleich in den ersten Tagen in der Taverne Helden anheuern, jeder bringt eine kleine Truppe mit. Die Truppen alle dem Abt geben, dann ist er viel früher stark genug für die Wächter.',s:/truppen|armee|anheuer|taverne|(?:mehr|viele|weitere|neue|andere) helden|schwach/i},
  {t:'Der Wächter in Eggstätt ist schwächer als der in Amerang. Also mit Eggstätt anfangen.',s:/wächter|graf|julebär|eggstätt|amerang|wipfel|zuerst/i},
  {t:'Juli wird schnell stark. Entweder früh stellen, solange er klein ist, oder ihm aus dem Weg gehen.',s:/juli|stark|schlag|besieg/i},
  {t:'Hat Juli in Kapitel 1 Diplomatie gelernt, laufen ihm hier viele Kreaturen zu. Dann besonders früh handeln.',s:/juli|warum|wieso|diplomatie|stark/i},
  {t:'15 Tage reichen, es ging auch schon in neun. In der ersten Woche aufbauen, am Anfang der zweiten Truppen kaufen und los.',s:/zeit|tage|schnell|knapp|spät/i},
  {t:'Wer einen Kampf gegen Juli verliert, kann auch Wipfel verlieren. Im Zweifel lieber ausweichen.',s:/verlier|verloren|wipfel|weg/i}]},
5:{n:'Fünf gegen das Schicksal',wer:'die fünf Freunde',l:[
  {t:'Die besten Truppen der fünf Freunde zu einer großen Armee bei einem Helden zusammenlegen. So haben es alle gemacht, die es geschafft haben.',s:/armee|truppen|abt|stark|schlag|besieg|gewinn/i},
  {t:'Den Abt früh angreifen. Er kommt nach einer Niederlage wieder und bringt jedes Mal mehr mit, je später es ist.',s:/abt|wieder|immer|kommt|besieg|schlag/i},
  {t:'Der Abt ist so stark, weil er die drei Wipfel und damit sehr viel Glück hat. Bei jeder Niederlage verliert er einen davon.',s:/warum|wieso|weshalb|glück|wipfel|stark/i},
  {t:'Wilde Bären schließen sich Julebär immer an. Mit ihm einsammeln gehen.',s:/julebär|bär|truppen|anschlie/i},
  {t:'Zum Sieg müssen auch alle Städte und Helden des Abts fallen, nicht nur er selbst.',s:/ziel|städte|stadt|fertig|sieg|ende/i},
  {t:'Die eigenen Städte sind oft leer, wenn die große Armee unterwegs ist. Ein paar Truppen daheim lassen oder schnell genug sein.',s:/verteidig|städte|überfall|verlier/i}]}};
/* In Kampagne und Tutorial ist der Held fest vorgegeben: „Arne hat gewonnen“ sagt nichts darüber, wer gespielt hat, denn in Kapitel 2 spielt jeder Arne (Wunsch des Spielers, 12/2026).
   ohneHeld schreibt Wolpis Bericht um: „Arne gewinnt gegen Stefan“ → „Kapitel geschafft“, „Stefan gewinnt gegen Arne“ → „Kapitel verloren“. Einzel- und Online-Spiele bleiben, wie sie sind (dort wählt man den Helden). */
const FIGUR={1:'Juli',2:'Arne',3:'Stefan',4:'Der Abt von Seeon',5:'Juli'};
export const STORY=/Kampagne\b|Tutorial|Kapitel [\dIV]+/;
export function ohneHeld(t){t=String(t||'');const k=t.match(/Kampagne [„·][^\n]*?Kapitel (\d)/),tut=/^\S*\s*Tutorial „/m.test(t);if(!k&&!tut)return t;
  const f=tut?'Juli':FIGUR[k[1]],was=tut?'Tutorial':'Kapitel';let weg=false;
  t=t.replace(/🏁 (.+?) gewinnt an Tag (\d+)(?: gegen (.+?))?(?= – |\n|$)/,(m,s,tag,v)=>{weg=s!==f;return '🏁 '+was+(weg?' verloren':' geschafft')+' an Tag '+tag+(weg?' (Gegner im '+was+': '+s+')':v?' (Gegner im '+was+': '+v+')':'')});
  t=t.replace(/🏁 .+? verliert an Tag (\d+)/,'🏁 '+was+' verloren an Tag $1');   /* Kapitel ohne Gegner */
  if(/🏁 Kein Sieger gemeldet/.test(t))t=t.replace(/🏁 Kein Sieger gemeldet \(Tag (\d+)\)/,'🏁 '+was+' beendet an Tag $1, Ausgang nicht gemeldet (sag nicht, dass es verloren oder gewonnen wurde)').replace(/^(?:Das war nichts\.|Verloren\.|Kopf hoch\.).*$/m,'').replace(/^▫️ .* – (?:Mensch|Computer).*\n?/gm,'');   /* alte Berichte ohne gemeldeten Sieger */
  if(weg)t=t.replace('📍 Vom ersten Tag an vorn','📍 Der Gegner war vom ersten Tag an vorn').replace(/📍 Wendepunkt an Tag (\d+): ab da durchgehend vorn/,'📍 Wendepunkt an Tag $1: ab da war der Gegner durchgehend vorn');
  return t}
export const HELDFEST='In Kampagne und Tutorial ist der Held fest vorgegeben, jeder spielt denselben (Kapitel 1 und Tutorial Juli, 2 Arne, 3 Stefan, 4 der Abt, 5 alle fünf Freunde). Nenne den Helden dort nie als den, der gespielt, gewonnen oder verloren hat. Sag „jemand“ oder das Gerät, wenn es dasteht („auf dem großen iPhone wurde Kapitel 2 geschafft“). Als Figuren im Kapitel („Stefan nahm Burghausen ein“) dürfen Helden vorkommen.';
/* Spieler nennen sich gern wie Helden: „Das war der große Julebär!“, „Sauber, Julebär!“ meint dann den Menschen (12/2026: Helge widersprach und verdarb das Lob).
   Nur bei Lob oder „das war …“, nicht bei „Wer ist Julebär?“; „das war …“ zählt nur, wenn es gerade um Kampagne oder Partie ging. */
const HELDNAME=/(?:^|[^\p{L}])(?:juli|arne|stefan|david|juleb(?:ä|ae)r|heinz|sepp)(?![\p{L}])/iu,LOB=/(?:^|[^\p{L}])(?:sauber|bravo|respekt|gl(?:ü|ue)ckwunsch|gratul\p{L}*|hut ab|gut gemacht|stark gemacht|super gemacht|weiter so|prost auf)(?![\p{L}])/iu,WARS=/(?:^|[^\p{L}])(?:(?:das|es) war(?:en)?|war(?:en)? (?:das|es)|(?:hat|haben) (?:es|das|kapitel)[^.!?]*(?:geschafft|gewonnen|gespielt))(?![\p{L}])/iu;
export const spielerGemeint=(q,davor)=>HELDNAME.test(q)&&!/wer (?:ist|war) /i.test(q)&&(LOB.test(q)||WARS.test(q)&&/kapitel|kampagne|gewonnen|geschafft|partie|siege/i.test(q+' '+(davor||'')));
export const SPIELERNAME='Hier ist mit dem Namen ein Mensch gemeint, der spielt und sich so nennt wie ein Held – nicht die Figur. Glaub, was man dir über ihn sagt, widersprich nicht und erklär nicht, dass der Held im Kapitel fest vorgegeben ist. Bei einem Erfolg gratulierst du in deinem Ton.';
/* Was in jedem Kapitel zu tun ist, wo und wer es bewacht – nur, was das Spiel in Aufgaben und Hinweisen selbst zeigt (abgesegnet 12/2026; vorher sagte er „Belohnung einer Aufgabe, weiß nicht wo“). Die Lage des Verstecks in Kapitel 3 bleibt geheim. */
export const AUFGABEN={
1:'Ziel: 99 Holz zum Maibaum in Amerang bringen. Amerang liegt zwischen Wasserburg und dem Chiemsee. Wenn mindestens 99 Holz im Vorrat sind, mit einem Helden den Maibaum in Amerang besuchen. Niemand bewacht ihn, aber Heinz vom Stein zieht ab Tag 3 los.',
2:'Erst den Tatort untersuchen: Das ist der Maibaum in Chieming am Ostufer vom Chiemsee, und nur Arne selbst kann das. Danach Kloster Gars erobern, dort sitzt Stefan.',
3:'Erst das bewachte Versteck untersuchen und das Amulett holen. Wo es liegt, verrätst du nicht: Zu Beginn zeigt das Spiel den Ort kurz und deckt ihn auf der Karte auf. Danach mit dem Amulett nach Trostberg.',
4:'Der Abt braucht drei Wipfel, den aus Chieming hat er schon. Die anderen beiden bekommt man an den Maibäumen auf der Karte. Maibaum in Amerang (zwischen Wasserburg und dem Chiemsee): Julebär bewacht ihn, erst ihn besiegen, dann den Maibaum besuchen, dann hat man den Wipfel. Maibaum in Eggstätt (nordwestlich vom Chiemsee, südlich von Amerang): genauso, dort steht der Graf vom Inn. Der Wächter steht direkt beim Maibaum, nicht im Ort. Steht dort niemand mehr, einfach den Maibaum besuchen. Zum Schluss mit allen drei Wipfeln zum Gipfelkreuz auf dem Hochfelln (in den Bergen südlich vom Chiemsee), innerhalb von 15 Tagen.',
5:'Ziel: den Abt und seine Armeen besiegen, also alle seine Helden und Städte. Wo er gerade steckt, muss man selbst herausfinden.'};
const WASWO=/(?:^|[^\p{L}])(?:wo(?:hin|her)?|was (?:muss|soll|mach|tu|ist zu|ist (?:das|mein) ziel|ist die aufgabe|sind die (?:ziele|aufgaben))\p{L}*|(?:welche|die|meine|der) (?:aufgaben?|ziele?)|das ziel|wie (?:bekomm|krieg|komm|find|hol)\p{L}*|bekomm\p{L}*|krieg\p{L}*|muss ich)(?![\p{L}])/iu,
  SACHE=[[4,/wipfel|hochfelln|gipfelkreuz/i],[2,/tatort/i],[1,/99 holz|holz[^.!?]*(?:maibaum|amerang)|(?:maibaum|amerang)[^.!?]*holz/i]],WASIST=/(?:^|[^\p{L}])(?:was (?:ist|sind|bringt|bringen|kann|macht|bewirkt)|wie viel glück)[^.!?]*wipfel/iu;
const FERTIG='Mehr verrate ich zu diesem Kapitel nicht. Hilft alles nichts: Im Seitenmenü kann man die Mission neu starten, was die Helden in früheren Kapiteln gelernt haben, bleibt.';
const ZAHL={eins:1,erste:1,i:1,zwei:2,zweite:2,ii:2,drei:3,dritte:3,iii:3,vier:4,vierte:4,iv:4,'fünf':5,'fünfte':5,v:5,letzte:5};
const P='(?:^|[^\\p{L}])',Q='(?![\\p{L}])',re=x=>new RegExp(P+'(?:'+x+')'+Q,'iu');
/* Kapitelnummer aus der Frage: 0 = keine, 9 = gibt es nicht */
export function kapitelIn(q){q=String(q||'');let m=q.match(/(?:kap(?:it+el)?\.?|mission|level)\s*(?:nr\.?|nummer)?\s*(\d+|iii|ii|iv|i|v|eins|zwei|drei|vier|fünf)(?![\p{L}\d])/iu)||q.match(/(?:^|[^\p{L}\d])(\d+)\.\s*(?:kapit+el|mission|level)/iu)||q.match(/(erste|zweite|dritte|vierte|fünfte|letzte)[nrsm]?\s+(?:kapit+el|mission|level)/iu);
  if(m){const z=m[1].toLowerCase(),n=/^\d/.test(z)?+z:ZAHL[z];return n>=1&&n<=5?n:9}
  for(const k in TIPPS)if(q.toLowerCase().includes(TIPPS[k].n.toLowerCase()))return +k;
  if(re('finale').test(q))return 5;return 0}
/* Kapitel am Helden erkennen: „als“/„mit“ = man spielt ihn, „gegen“/„so stark“ = er ist der Gegner */
export function kapitelHeld(q){const als=n=>re('(?:als|mit|spiele?|bin)\\s+(?:de[nmr]\\s+|dem\\s+)?'+n).test(q),da=n=>re(n+'s?').test(q);
  if(als('abt'))return 4;if(als('stefan'))return 3;if(als('arne'))return 2;if(als('juli'))return 1;if(re('fünf freunden?').test(q))return 5;
  if(da('heinz'))return 1;if(da('abt'))return 5;if(da('stefan'))return 2;if(da('juli')&&re('gegen|besiegen?|schlagen?|stark|starker?').test(q))return 4;
  if(da('arne'))return 2;if(da('juli'))return 1;
  if(re('tatort').test(q))return 2;if(re('amulett|versteck').test(q))return 3;if(re('wipfeln?|hochfelln').test(q))return 4;return 0}
const HILFE=/(?:^|[^\p{L}])(?:wie (?:schaff|gewinn|besieg|schlag|komm|mach|geh|krieg|pack|soll|kann|spiel|löse|bekomm)\p{L}*|schaffe? (?:ich|es|das|wir)|tipps?|tricks?|hilfe|hilf|helfen|rat|komm\p{L}*[^.!?]{0,40}nicht (?:mehr )?weiter|hänge?|stecke?|festgefahren|keine chance|unschaffbar|(?:so|zu|viel zu) (?:stark|schwer)\p{L}*|(?:warum|wieso|weshalb)[^.!?]*(?:stark|schwer|verlier)\p{L}*|verliere?n?|wie (?:am besten|geht))(?![\p{L}])/iu;
/* indirekt gefragt: „Erklär mal, wie ich Stefan besiege“, „… damit ich Kapitel 2 schaffe“; mit genanntem Kapitel reicht jedes „wie ich/man …“ */
const INDIREKT=/(?:^|[^\p{L}])(?:wie|damit|so ?dass) (?:ich|man|wir)(?![\p{L}])[^.!?]*?(?:besieg|schaff|schlag|gewinn|überleb)/iu,WIEICH=/(?:^|[^\p{L}])wie (?:ich|man|wir)(?![\p{L}])/iu;
/* Lob oder Glückwunsch ohne Frage („Ja der passende Tipp zur rechten Zeit 👍“) ist keine Bitte um den nächsten Tipp (Merkzettel 26.12.) */
const NURLOB=/👍|(?:^|[^\p{L}])(?:danke\p{L}*|passende[rn]?|(?:guter?|super|toller?|klasse|bester?) tipps?|gratul\p{L}*|gl(?:ü|ue)ckw\p{L}*|hat geholfen|geschafft|gewonnen)(?![\p{L}])/iu;
const RUECKSCHAU=/gestern|heute|letzte[nrs]? (?:woche|partie|spiel)|partie|bericht|analys|wer (?:hat|ist|war|spielt)|wie oft|wie viele|bestenliste|online|tutorial|einheit/i;
export const WEITER=/^[^\p{L}]*(?:helge[\s,]*)?(?:und |ja |ok(?:ay)?,? |gut,? |danke[,!.]* )*(?:sonst|was noch|noch was|noch (?:ein(?:en)?|mehr)|mehr(?: tipps?)?|weiter|weitere|nächste[rn]?|der nächste|was sonst|hast du noch|gib mir noch|und dann)(?![\p{L}])/iu;
const SPOILER=/(?:wer (?:hat|ist|war|steckt)|verrat|wie (?:geht|endet))[^.!?]*(?:maibaum[^.!?]*(?:gestohlen|geklaut)|gestohlen|geklaut|dieb|geschichte|kampagne[^.!?]*(?:aus|ende)|dahinter|ausgeht|endet)|wo (?:ist|liegt|finde ich)[^.!?]*(?:versteck|amulett)/iu;
/* Frage → was das Modell dazu wissen darf: null (keine Kampagnenfrage) oder {k,h,z}; letzt = Stand dieses Chats {k,z:[schon verratene Nummern],t} */
export function tippFrage(q,letzt,jetzt){q=String(q||'').trim();const frisch=letzt&&TIPPS[letzt.k]&&jetzt-letzt.t<2*36e5?letzt:null;
  if(SPOILER.test(q))return {k:frisch?frisch.k:0,z:frisch?frisch.z:[],h:'Hier will jemand die Auflösung der Kampagne wissen. Verrate nichts: weder Täter noch Versteck noch Ende, auch nicht als Vermutung. Sag frech, dass man das selbst erspielen muss, und biete Tipps zum Kapitel an.'};
  let k=kapitelIn(q);const hilf=(HILFE.test(q)||INDIREKT.test(q)||k>0&&k<9&&WIEICH.test(q))&&!RUECKSCHAU.test(q);
  if(NURLOB.test(q)&&!/\?/.test(q)&&!/nicht geschafft|nicht (?:mehr )?weiter|noch (?:einen|ein|mehr)|gib|brauch/i.test(q))return null;
  /* „Wo ist der Wipfel?“, „Was muss ich in Kapitel 2 machen?“, „Und wo finde ich die Aufgabe?“: erst die Aufgabe selbst, Tipps auf Nachfrage */
  if(k<9&&!RUECKSCHAU.test(q.replace(/einheit/gi,''))&&!WASIST.test(q)&&!/tipp|trick/i.test(q)&&!/worum/i.test(q)){const s=SACHE.find(x=>x[1].test(q)),ort=/amerang|eggst(?:ä|ae)tt|maibaum|w(?:ä|ae)chter|amulett|versteck/i.test(q),af=/aufgabe|(?:^|[^\p{L}])ziele?(?![\p{L}])/iu.test(q),
    kk=k||(s?(frisch&&frisch.k===5&&s[0]===4?5:s[0]):frisch&&(ort||af||/^(?:und |aber |also )?(?:wo(?:hin)?|was) (?:muss|soll|genau|finde|ist|steht|hol)[^.!?]*(?:ich|da|der|das|die|er|es)(?: (?:hin|jetzt|denn|machen|tun))*[?!. ]*$/iu.test(q)&&q.split(/\s+/).length<=6)?frisch.k:0);
    if(kk&&WASWO.test(q)&&(k||s||ort||af||frisch)&&!(hilf&&!s&&!af&&!/(?:^|[^\p{L}])wo(?:hin)?(?![\p{L}])/iu.test(q)))return {k:kk,z:letzt&&letzt.k===kk?letzt.z:[],h:'Hier geht es um die Aufgabe in Kapitel '+kk+' „'+TIPPS[kk].n+'“. Das stimmt sicher: '+AUFGABEN[kk]+' Beantworte daraus genau das Gefragte, bei einer Ja-oder-Nein-Frage zuerst Ja oder Nein, in höchstens drei kurzen Sätzen. Erfinde keine Orte, Wege oder Zahlen dazu. Tipps gibst du erst, wenn jemand danach fragt.'}}
  if(k===9)return hilf||/tipp/i.test(q)?{k:0,z:[],h:'Die Kampagne „Die Maibäume des Schicksals“ hat fünf Kapitel, die genannte Nummer gibt es nicht. Sag das knapp und frag, welches gemeint ist.'}:null;
  if(k&&!hilf&&!(/^[^.!?]{0,30}\?*$/.test(q)&&(/\?/.test(q)||!/(?:^|\s)(?:auch|ebenfalls|genauso)(?![\p{L}])/iu.test(q))))return null;   /* „Und zum Kapitel 3 auch“ (Glückwunsch) ist keine Frage */   /* „Worum geht es in Kapitel 3 …“ beantwortet das Wissen */
  if(k&&!hilf&&/worum|geht es|heiß|name|titel|nenn|geschichte|ziel|(?:^|\s)(?:wen|wer|welche[nrs]?|aussuchen|auswählen|wählen|nehmen)(?![\p{L}])/iu.test(q))return null;
  if(!k&&hilf)k=kapitelHeld(q);
  if(!k&&frisch&&(WEITER.test(q)||hilf||/\?\s*$/.test(q)&&q.split(/\s+/).length<=10&&TIPPS[frisch.k].l.some(x=>x.s.test(q.replace(/(?:warum|wieso|weshalb)/gi,'')))&&!/kost|wert|zauber/i.test(q)))k=frisch.k;
  if(!k)return hilf&&/kampagne|kapit+el|mission|nicht (?:mehr )?weiter/i.test(q)?{k:0,z:[],h:'Hier braucht jemand Hilfe in der Kampagne, sagt aber nicht, wo. Frag kurz zurück, welches Kapitel (1 bis 5) oder mit welchem Helden. Gib noch keinen Tipp.'}:null;
  const T=TIPPS[k],war=letzt&&letzt.k===k?letzt.z:[],offen=T.l.map((x,i)=>i).filter(i=>!war.includes(i)),passt=i=>{const p=q.search(T.l[i].s);return p<0?0:1e4-p},mehr=WEITER.test(q);
  if(!offen.length)return {k,z:[],h:'Zu Kapitel '+k+' hast du schon alle Tipps verraten. Sag sinngemäß: '+FERTIG};
  /* genauer gefragt („Warum ist Stefan so stark?“): das Passende zuerst, auch wenn es schon einmal kam */
  const genau=/warum|wieso|weshalb/i.test(q)?T.l.findIndex(x=>/warum/.test(x.s.source)&&x.s.test(q)):-1;
  const w=[...(genau>=0?[genau]:[]),...offen.filter(i=>i!==genau).sort((a,b)=>mehr?a-b:passt(b)-passt(a)||a-b)].slice(0,2),z=[...new Set([...war,...w])],rest=T.l.length-z.length;
  return {k,z,h:'Tipps zu Kapitel '+k+' „'+T.n+'“ der Kampagne (man spielt '+T.wer+'). Gib genau diese weiter, in deinen Worten, in höchstens drei kurzen Sätzen: '+w.map(i=>'• '+T.l[i].t).join(' ')+(w.some(i=>T.l[i].t.startsWith('Pro Tipp:'))?' Die Worte „Pro Tipp:“ bleiben vor diesem Tipp stehen.':'')+' Erfinde keine weiteren Tipps, Zahlen oder Orte und verrate nichts von der Geschichte.'+(rest>0?' Du hast noch mehr auf Lager: Deute am Ende kurz an, dass man nachfragen kann.':'')}}
