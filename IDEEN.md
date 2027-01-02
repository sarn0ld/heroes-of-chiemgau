# Ideenliste – Heroes of Chiemgau

Sammlung von Ideen, was das Spiel noch bekommen könnte. Liegt bewusst außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen keine Veröffentlichung aus.

Stand: 12/2026. Ausgangspunkt war ein Vergleich mit den Klassikern des Genres – wir kupfern nicht ab, bei uns dreht sich alles um den Chiemgau.

## Grundsätze

- **Die Kampagne „Maibaum“ und das Tutorial bleiben, wie sie sind.** Jede Regeländerung dort hieße: alle Kapitel neu ausmessen und durchspielen. Das ist zu viel Arbeit.
- **Neue Regeln hängen an einem Schalter je Partie** („Regelstand“, beim Anlegen der Partie festgeschrieben). Kampagne 1, Tutorial, alte Spielstände und laufende Online-Partien behalten den alten Stand. Neue Regeln kommen mit neuen Karten, einer zweiten Kampagne oder – nach Messung – im freien Spiel.
- **Achtung Zufallsfolge:** Neue Zauber und Artefakte dürfen auf den alten Karten nicht mit ausgelost werden (wie die Einheiten mit `hb:1`), sonst verschieben sich die Kampagnenkarten.
- **Wenig Zufall.** Nichts, was eine Partie durch Würfelglück entscheidet.

## Mit hoher Priorität (Wunsch des Spielers, 12/2026) – gebaut 12/2026

Beide Punkte hatten sehr hohe Priorität – vor den großen Vorhaben. Sie nützen allen Partien und sind Voraussetzung für jede größere Karte. **Beide sind gebaut** (Stand unten jeweils unter „Umgesetzt“).

### A. Grafik-Verbesserungen für alle Geräte – am meisten nützen sie älteren iPhones (gemessen und gebaut 12/2026)

Gilt für alle Geräte (iPhone, Android, Computer), nur die Obergrenze der Geländekacheln ist auf Apple-Geräten kleiner (`CHUNK_MAX`). Spürbar wird es vor allem auf älteren iPhones, weil nur Safari eine feste Grenze für Zeichenflächen hat; anderswo sinkt der Speicherbedarf ebenso, und weniger Aufräumarbeit bedeutet auch dort weniger Ruckeln.

Anlass: Auf älteren iPhones bleibt die Karte manchmal schwarz oder es fehlen Bilder – Safari erlaubt für alle Zeichenflächen zusammen nur etwa 224–384 MB. Gemessen mit `node heroes-of-chiemgau/tools/canvas-speicher.js` in Chromium mit nachgeahmtem iPhone mini (Chiemgau, alles aufgedeckt, mehrmals gezoomt und gescrollt; mitgezählt auch verworfene, noch nicht freigegebene Zeichenflächen, die Safari bis zum Aufräumen festhält):

| Teil | nach dem Start | nach Zoomen und Scrollen |
|---|---|---|
| Umrandete Symbole (`outlined`/`IMGO`, je 256 px) | 27 MB | 59 MB |
| Alte Kartenbilder (`buildLayer`), beim Zoomen verworfen, nicht freigegeben | 0 | 48 MB |
| Geländekacheln (gedeckelt, `CHUNK_MAX`) | 40 MB | 39 MB |
| Geländeübergänge (`BLC`, nur nach Anzahl begrenzt: 700) | 6 MB | 25 MB |
| Symbole (`IMG`-Getter, 256 px) | 9 MB | 18 MB |
| Vorskalierte Texturen (`SCL`, je Zoomstufe, nie verworfen) | 3 MB | 13 MB |
| Kartenbild und Bildschirm | 14 MB | 14 MB |
| **Gesamt** | **100 MB** | **219 MB** |

Jedes Zoomen legt 30–40 MB drauf. Vorschläge (Spieler: „klingen alle gut“):

1. **Altes Kartenbild beim Zoomen sofort freigeben** (`cvFree` wie bei den Kacheln) – bis zu ~50 MB; wichtigster Punkt, kleiner Aufwand.
2. **Umrandete Symbole kleiner** (128–160 statt 256 px; auf der Karte werden sie klein gezeichnet) – 59 → etwa 15–25 MB; Schärfe der Hindernisse im Kampf prüfen.
3. **Geländeübergänge nach Fläche statt Anzahl begrenzen**, beim Wechsel der Zoomstufe leeren – 25 → etwa 6 MB.
4. **Vorskalierte Texturen nicht für alle Zoomstufen behalten** – 13 → etwa 4 MB. Einwand des Spielers: ruckelt dann das Zoomen? Antwort: Es gibt nur fünf feste Stufen (`chunkScale`: 0,5 / 0,75 / 1 / 1,5 / 2); während des Zoomens wird nur das fertige Bild skaliert, neu gezeichnet wird erst danach – und die Kacheln jeder Stufe entstehen dann ohnehin neu. Das Nachskalieren der Texturen kostet dabei nur einen kleinen Teil. **Kompromiss gegen Ruckeln: die zwei zuletzt benutzten Stufen behalten**, nur ältere verwerfen – Hin- und Herzoomen bleibt so ohne Mehrarbeit. Vorher/nachher mit dem Tempo-Test messen (auch mit 4-facher CPU-Drosselung).
5. **Symbole direkt aus dem Bild zeichnen**, wo keine eigene Zeichenfläche nötig ist – Teil der 18 MB.
6. **Sofort freigebbare Bitmaps** (`ImageBitmap` mit `close()`) für Kacheln statt auf Safaris Aufräumen zu warten.
7. **Wächter-Test:** dieselbe Zoom-und-Scroll-Runde als fester Test mit Obergrenze (z. B. 120 MB), damit sich das nicht wieder einschleicht. Messskript: `node heroes-of-chiemgau/tools/canvas-speicher.js [karte]` (zählt alle `createElement('canvas')` mit, nach Herkunft aufgeteilt) – Grundlage für den Test.

8. **Notfall-Rückfall: geringere Pixeldichte** (Wunsch des Spielers: nur als Notfall). Kartenbild und Kacheln mit 1,5-facher statt 2-facher Pixeldichte zeichnen – spart dort knapp die Hälfte, die Karte wird minimal weniger scharf. Nicht von Anfang an, sondern erst, wenn der Speicher knapp wird: z. B. wenn `getContext` null liefert (Safari-Grenze erreicht) – dann Kacheln leeren (`dropChunks`), auf 1,5 umschalten und für den Rest der Sitzung dabei bleiben. Wo heute die Pixeldichte festgelegt wird: `resize()` und `chunkScale()` (beide höchstens 2).

Mit 1–4 geschätzt von gut 220 MB auf etwa 100–110 MB. Aussehen bleibt gleich; weniger Zeichenflächen heißt auch weniger Aufräumarbeit in Safari (weniger Ruckeln). Voraussetzung für die Riesenkarte.

**Umgesetzt (12/2026):** 226 MB → etwa 70 MB nach dem Start und höchstens etwa 110 MB beim Zoomen und Scrollen (gleiche Messung).
- 1: Das Kartenbild ist immer dieselbe Zeichenfläche (`layerCv`), statt bei jedem Zoomen eine neue anzulegen.
- 2: Umrandete Symbole haben an Handy und Tablet 160 px (`ON`), am Computer weiter 256 px (Wunsch des Spielers: dort ist der Speicher kein Problem, und bei 160 px war der Fels im Kampf minimal weicher). Ihre Hilfsflächen werden sofort freigegeben.
- 3: Übergänge sind nach Fläche begrenzt (`BLC_MAX`) und werden beim Wechsel der Zoomstufe geleert.
- 4: Vorskalierte Texturen sind nach Fläche begrenzt (`SCL_MAX`). Verworfen wird nur, was länger als 2 s nicht gebraucht wurde – so bleiben die gerade benutzten Zoomstufen erhalten. Zwischenstufen werden sofort freigegeben.
- 5: Quadratische 256er-Bilder werden direkt gezeichnet, ohne eigene Zeichenfläche.
- 6 (ImageBitmap) nicht gebaut: `cvFree` gibt Kacheln schon sofort frei, ImageBitmap brächte nichts dazu.
- 7: Wächter-Test „Canvas-Speicher“ mit Obergrenze 130 MB. Dazu `chunkTrim`: Beim schnellen Wischen durften die Kacheln über `CHUNK_MAX` wachsen (bis 90 MB) und blieben so – jetzt werden sie danach wieder freigegeben.
- 8: Notfall `gfxLow()` mit 1,5-facher Pixeldichte (`DPR_MAX`), wenn `getContext` null liefert; mit Test.

### B. Spielstände packen – lokal und online (gebaut 12/2026)

Wunsch des Spielers: alle Spielstände packen, auch online alles, was noch nicht gepackt ist. Stand 12/2026:

- **Schon gepackt:** Berichte an den Server (`statez`, gzip, ~10 statt ~130 KB) und Kampagnenstände lokal (`campPack`, kompakt).
- **Noch ungepackt lokal:** Autosave `kk_auto`, die 5 Speicherplätze `kk_save_<n>`, Online-Zwischenstände `kk_on_<id>`, offene Uploads `kk_up_<id>`, letzte Runde `kk_rep_<id>` – alles reines JSON. Am iPhone gibt es 5 MB je Adresse für alles.
- **Noch ungepackt online:** Anlegen einer Partie (außer Berichtskopien), jeder Zug (`PUT /games/:id`, ganzer Stand, wächst mit dem Rückblick) und das Abholen; der Server speichert Online-Stände ungepackt. Ob Cloudflare die Antworten unterwegs von selbst packt, prüfen – die Uploads sind es sicher nicht.
- **Umsetzung (Entwurf):** gzip über `CompressionStream` wie bei den Berichten (`gzipB64`); dazu Gelände und Nebel kompakt schreiben (ein Zeichen je Feld statt Wort bzw. Zahl mit Komma, `KAMPAGNE-TECHNIK.md` Punkt 5) – das allein halbiert den Stand. Lokal ein Kennzeichen am Anfang (gepackt/ungepackt), damit alte Stände weiter laden. Online rückwärtsverträglich: Server nimmt `state` und `statez` an und liefert, was der Client kann (alte Clients, alter Server); jede Server-Änderung mit Test in `tests/server.js`. Ohne `CompressionStream` (sehr alte Browser) ungepackt wie bisher.


**Umgesetzt (12/2026):**
- **Lokal:** Alle Spielstand-Schlüssel gehen über `lsSet`/`lsGet` und werden synchron mit `lzPack`/`lzUnpack` gepackt (eigenes LZW-Verfahren, 15 Bit je Zeichen). Synchron deshalb, weil der Autosave auch beim Verlassen der App läuft – da bleibt keine Zeit für das asynchrone gzip. Ein Chiemgau-Stand braucht etwa 18 statt 108 KB Zeichen, in Safari-Bytes etwa 1/12. Packen dauert 6 ms, bei 4-facher CPU-Drosselung 18 ms. Alte, ungepackte Stände laden weiter.
- **Online:** Der Server meldet `z:1`. Neue Clients schicken dann gzip (`statez`) beim Anlegen und bei jedem Zug und holen mit `&z=1` gepackt ab (etwa 16 statt 145 KB). Alte Clients bekommen weiter `state`, an alte Server geht weiter `state`; gemischte Partien laufen. Tests in `tests/server.js` und im Browser zusammen mit dem echten Server (auch „alter Server“).
- Gelände und Nebel kompakt schreiben war nach dem Packen nicht mehr nötig.
## Die drei großen Vorhaben

Reihenfolge noch offen. Jedes ist für sich groß und braucht einen eigenen Plan, bevor gebaut wird.

### 1. Belagerung (Mauern)

Ziel: Städte mit Mauern sind echte Festungen. Kommt frühestens mit einer zweiten Kampagne und über den Schalter.

Entschieden:

- **Kein Kriegsgerät zum Kaufen, keine Geräte als eigene Einheiten.** Wie im Vorbild gehört das Belagerungsgerät von selbst zum Angreifer.

Entwurf:

- Mauern hat nur eine Stadt mit **Zitadelle** (das Gebäude gibt es schon, heute +3 Verteidigung) und die neutralen Festungen (Burghausen, Kufstein …).
- Im Kampf steht vor dem Verteidiger eine Mauer mit einem **Tor** in der Mitte.
- Flieger kommen drüber. Fernkämpfer schießen drüber, machen hinter der Mauer aber nur halben Schaden.
- Fußtruppen müssen durchs Tor. Das Tor hat Lebenspunkte; jede Einheit kann es einschlagen.
- Der Angreifer hat **Böllerschützen** dabei: ein Schuss aufs Tor je Runde, von selbst.
- Keine Türme, kein Graben (erst einmal).

Was daran hängt:

- **Balance:** Verteidiger werden stärker, frühe Überfälle schwerer. Der Mensch greift öfter Städte an als der Computer → das Spiel wird eher schwerer. Alle Stufen neu messen (`tests/schwierigkeit.js`).
- **KI:** muss befestigte Städte stärker einschätzen und im Kampf mit Tor und Mauer umgehen können.
- **Fraktionen:** Flieger und Fernkämpfer gewinnen an Wert – Paarungen neu messen (`tests/duell.js`).

Offene Fragen:

- Mauer schon mit der Zitadelle oder als eigenes, teureres Gebäude?
- Bekommt der Verteidiger etwas Eigenes (im Vorbild schossen Türme von selbst mit)?
- Im freien Spiel als Auswahl beim Anlegen oder fest auf neuen Karten?

### 2. Neue Fraktion: Bergmagier (mit eigenen Zaubern)

Idee des Spielers: eine vierte Fraktion aus den Bergen, die die neuen Zauber mitbringt – ganz oder zum Teil.

**Stand 18.12.2026 (Spieler): Die Bergmagier kommen als „Bergelfen“ über die zweite Kampagne ins Spiel** – zuerst nur dort, nach geschaffter Kampagne auch im Einzelspiel und online. Plan, Entscheidungen und offene Fragen: `heroes-of-chiemgau/KAMPAGNE-2.md`. Dort gilt abweichend von den Notizen unten: alles eigenständige neue Einheiten (halb Elfen, halb Sagentiere, mehrere Fernkämpfer); **nicht** Wolpertinger, Percht, Venedigermandl und Tatzelwurm, auch kein Drache – der Tatzelwurm als Drache des Volkes war falsch notiert.

Entschieden:

- **Jeder Held kann die neuen Zauber lernen, aber nur die Magiergilde einer Bergmagier-Stadt bringt sie bei.** Wer sie haben will, muss also eine solche Stadt besitzen oder erobern. Die Gilden der drei alten Fraktionen bleiben unverändert – damit bleibt auch die Kampagne unberührt.

Entwurf:

- Gegenstück zur Horde (die hat nur Magiergilde I): schwächere Truppen, dafür die stärkste Magie.
- **Magiergilde in drei Stufen** (Idee des Spielers; die anderen Fraktionen haben höchstens zwei): Stufe III gibt es nur hier, mit den stärksten Zaubern.
- Truppen aus den Alpensagen. Vieles gibt es schon als neutrale Kreatur mit Bild: Wolpertinger, Weiße Gams, Percht, Tatzelwurm, Venedigermandl, Bergriese. Die **Venedigermandl** sind in der Sage zaubernde Schatzsucher im Gebirge – die geborenen Bergmagier.
- Wo sie zu Hause sind: Berchtesgaden, Reit im Winkl, Ruhpolding, Untersberg.

Was daran hängt:

- Sieben Stufen mit Aufwertung, Stadtbilder, Helden, Bilder für alles.
- Jede Paarung gegen die drei anderen Fraktionen messen (`tests/duell.js`), dazu die Schwierigkeit.
- Die KI muss jeden neuen Zauber einsetzen können.
- Werden neutrale Kreaturen zu Fraktionstruppen, dürfen sich ihre Werte nicht ändern – sie stehen auch auf den Kampagnenkarten.

Idee des Spielers (12/2026): **die Bergmagier als Elfen.** Passt zu den Notizen oben (stärkste Magie, schwächere Truppen, Gilde III). Alpenländisches Vorbild: die **Saligen** („Salige Fräulein“), gute, weise Bergfeen aus Tiroler und bayerischen Sagen – Alpen-Elfen. Sie kämen zu den Sagengestalten dazu (etwa als Heilerinnen oder Zauberinnen); als eigene Chiemgauer Fassung (nicht die Völker der Vorbilder nachbauen). Der Tatzelwurm als Drache des Volkes stand hier falsch – der Spieler will ihn nicht bei den Bergelfen (18.12.2026). Name dann z. B. „Die Saligen“ oder „Bergvolk“.

Offene Fragen:

- Lehrt die Bergmagier-Gilde nur die neuen Zauber oder zusätzlich die alten?
- Welche Zauber genau? Die Stufen in der Tabelle sind ein erster Vorschlag.
- Wie heißt die Fraktion im Spiel?

Zauber zur Auswahl – jeder soll etwas können, was es noch nicht gibt (heute: Magischer Pfeil, Eile, Verlangsamen, Segen, Steinhaut · Blitzschlag, Wiederbelebung, Inferno):

| Zauber | Wirkung | Stufe |
|---|---|---|
| **Watschn** | Gegner schlägt in dieser Runde nicht zurück | I |
| **Brotzeit** | heilt einen Trupp (belebt niemanden), billig | I |
| **Starkbier** | eigener Trupp: +4 Angriff, −2 Verteidigung | I |
| **Derblecken** | Gegner wird verspottet: −2 Moral für den ganzen Kampf | I |
| **Seenebel** | gegnerische Fernkämpfer treffen nur halb so hart (einige Runden) | I |
| **Fingerhakeln** | zieht einen gegnerischen Trupp 3 Felder zu dir her (holt Schützen aus der Deckung) | II |
| **Goaßlschnalzen** | Peitschenknall springt über bis zu 3 Gegner, jedes Mal schwächer | II |
| **Vollrausch** | Gegner setzt aus, bis er getroffen wird | II |
| **Wetterläuten** | nimmt alle Zauber vom Feld, eigene Truppen nehmen eine Runde keinen Zauberschaden | II |
| **Lawine** | Schaden auf eine ganze Reihe; auf Schnee stärker | III |
| **Wolpertinger rufen** | ruft einen Trupp Wolpertinger (Zahl nach Zaubermacht), verschwindet nach dem Kampf | III |
| **Föhn** | alle eigenen Truppen +1 Tempo, alle Gegner −1 Moral (Föhnkopfweh) | III |

Für die Karte (gäbe es zum ersten Mal):

**Spieler, 18.12.2026:** Zauber, die nur auf der Karte wirken (Heimweg, Gipfelblick, dazu als neue Idee **Fliegen**), erst mit einer späteren Kampagne einführen – nicht mit den Bergelfen.

- **Heimweg:** Held steht sofort in der nächsten eigenen Stadt, der Tag ist für ihn vorbei.
- **Gipfelblick:** deckt einen großen Umkreis auf.

### 3. Karte „Chiemsee“ (nur auf dem Schiff)

Idee des Spielers: Man bewegt sich nur auf dem Wasser und nimmt die Orte rund um den See ein.

Entschieden:

- **Neue feste Karte**, berührt die Kampagne nicht.
- **Geografisch korrekt, nicht symmetrisch.**
- **Kämpfe dort, wo man gerade ist:** auf offenem See an Deck, in Ufernähe am Ufer, an einer Stadt vor der Stadt.

Entwurf:

- Eigene Funktionen wie bei „Wasserburg“ und „Hinterm Berg“.
- **Der See ist das begehbare Gelände, das Land ist gesperrt.** Helden werden als Chiemsee-Plätte gezeichnet. Kein Ein- und Aussteigen, die Wegfindung bleibt, wie sie ist.
- Orte am Ufer sind Häfen: Prien-Stock, Gstadt, Seebruck, Chieming, Übersee-Feldwies, Bernau-Felden, Rimsting, Breitbrunn.
- Mitte: Herreninsel (Schloss, großer Schatz), Fraueninsel (Kloster), Krautinsel.
- Auf dem Wasser: Treibgut (Rohstoffe), Fässer (Truhen), Fischerhütten auf Pfählen (Minen), Seeungeheuer als Wächter (Waller, Nixen, Seedrache).
- Gelände auf dem See: Schilf (bremst wie Sumpf), Untiefen (gesperrt), Mündung der Tiroler Achen, Abfluss der Alz bei Seebruck.
- Drei Kampfhintergründe: Deck, Ufer, Hafen.

Variante (eigene Idee, nicht entschieden): **Wassernetz statt nur See.** Im Chiemgau hängt das Wasser wirklich zusammen: Chiemsee → Alz (Seebruck, Altenmarkt, Trostberg) → Inn (Rosenheim, Wasserburg) → Salzach-Mündung bei Burghausen, dazu Simssee, Waginger See, Eggstätter Seen, Traun, Tiroler Achen. Flüsse wären Engstellen (wie die Pässe bei „Hinterm Berg“), Seen offene Flächen, Städte an echten Ufern. So würde eine große Wasserkarte nicht leer – ein bloß vergrößerter Chiemsee wäre viel leere Fläche. Ob die Schiffskarte groß wird, ist offen (siehe „Eine gigantische Karte“).

Offene Fragen:

- Wie viele Spieler? Vier Startorte böten sich an: Prien (West), Seebruck (Nord), Chieming (Ost), Übersee (Süd).
- Weil die Karte nicht symmetrisch ist: Fairness je Startort messen und über Startgold ausgleichen, wie bei „Wasserburg“.
- Unterscheiden sich die Kämpfe an Deck (weniger Platz, andere Hindernisse) oder ist nur der Hintergrund anders?

## Wunschliste des Spielers (12/2026)

Noch nicht besprochen, nur festgehalten. Beides ist groß und braucht wie die drei Vorhaben oben einen eigenen Plan.

### Eine gigantische Karte

**Plan (Spieler, 12/2026):**

- **Teil 1 – Zufallskarten neu (gebaut und veröffentlicht 12/2026, Changelog 160):** quadratische Stufen (fairer: zu viert hat jeder gleich weit zu den Nachbarn; passt besser in die Minikarte; im Genre-Vorbild auch quadratisch) – Winzig 36×36 (2 Spieler), Klein 48×48 (4), Mittel 64×64 (4), Groß 84×84 (6), Riesig 112×112 (8), Gigantisch 140×140 (10). Startorte gleichmäßig auf einem Ring nahe dem Rand, Verbündete nebeneinander; neutrale Städte (etwa eine je 1600 Felder) und bewachte Minen wachsen mit der Fläche, Stadtnamen eindeutig; 10 Spielerfarben, bis zu 10 Teams (auch jeder gegen jeden zu zehnt); Einrichtung mit Voreinstellungen (gleich ein paar Computergegner, „Gigantisch“ als 5 gegen 5); Server bis 10 Plätze (für 5 gegen 5 online mit Freunden, auch 10 Menschen wochenlang). Gemessen vorher (Chromium): 160×120 mit 10 Computern knapp 1 s je Tag, Spielstand gepackt ~50 KB, Zeichenspeicher am iPhone mini höchstens ~88 MB (wie die große Karte). Messung der Fairness: `node tests/fairness-zufall.js <stufe> <partien> [ffa|teams]`. Dazu Pflaster rund um die Städte, Innleite nur am Ufer (Land neben Wasser, in Abschnitten) und Winterwald, wo Wald an Schnee grenzt (Wunsch des Spielers; Häuser passen nicht). Gemessen danach: Zeichenspeicher Riesig höchstens 83 MB. Fairness (Computer gegen Computer, zufällige Helden je Platz): Groß 3 gegen 3 21:19, jeder gegen jeden je Platz ~90–110 % an Tag 15 (wie der alte Stand; Platz 1/2 leicht vorn kommt von der Zugreihenfolge); 5 gegen 5 auf Gigantisch: zieht ein Team als Block zuletzt, gewinnt es öfter (25 von 36); abwechselnd (du, Gegner, Verbündeter …) 12:8 – darum ist „Gigantisch“ abwechselnd vorbelegt. Server mit 10 Plätzen ist veröffentlicht (12/2026, von Hand über den Server-Workflow). Ohne zufällige Helden je Platz misst man vor allem die Heldenstärke.
- **Teil 2 – „Bayern gegen Tirol“ (gespiegelt, Kufstein in der Mitte):** vorerst nicht (Spieler, 12/2026).
- **„Teams hinterm Berg“ (gebaut 12/2026, Name vom Spieler):** wie „Hinterm Berg“ (vier gleiche, gedrehte Täler um eine umkämpfte Mitte), aber 113×113 und **8 Startorte, zwei je Tal** – gedacht für 4 Teams zu zweit, ohne Einschränkung bei der Aufteilung (auch allein oder zu acht jeder gegen jeden). Entscheidungen des Spielers vor dem Bau: Startorte gespiegelt mit einem Pass je Tal (jedes Tal in sich spiegelgleich, Fluss auf der Achse), bewachte Brücken zwischen den Talhälften, Boss wie bei „Hinterm Berg“, Mitte stärker (besetzte Festung, mehr Beute); in der Einrichtung zeigen Rahmen und Schild „Tal A–D“, wer zusammen startet. Aufbau, Messungen und offene Punkte: `heroes-of-chiemgau/KARTE-TEAMS-HINTERM-BERG.md`.
- **Gelände der Zufallskarten bleibt, wie es ist (Spieler, 12/2026).** Ruhigeres Gelände wurde im Kartenlabor probiert und verworfen („die Karten passen so“). Das Kartenlabor bleibt als Werkzeug (`node tools/kartenlabor-bauen.js`).

Ursprüngliche Notizen:

Heute ist „Haberer & Habsburger“ die größte Karte (86×80, bis 6 Spieler). Wunsch: deutlich größer.

Was daran hängt:

- **Handy-Speicher:** Das iPhone X (älteste Grenze) läuft schon heute an der Canvas-Grenze. Gelände-Kacheln, Nebel und Ringpuffer wachsen mit der Fläche – vorher messen, ob `CHUNK_MAX` und `dropChunks()` reichen.
- **Spielstand:** Gelände und Nebel sind drei Viertel eines Stands; bei vierfacher Fläche wird es am iPhone eng (5 MB je Adresse). Packen des Stands (`KAMPAGNE-TECHNIK.md`, Punkt 5) wäre dann nötig. Online geht der Stand bei jedem Zug über die Leitung.
- **Tempo:** Wegfindung und KI-Zug wachsen mit der Fläche; weit herausgezoomt zeichnen ist schon heute der schwierigste Fall.
- **Spielgefühl:** Lange Wege – mehr Bewegung, Fähren oder Schnellwege (Heimweg-Zauber, siehe Bergmagier) mitdenken.

Offene Fragen: Welche Gegend (ganz Oberbayern mit Tirol und Salzburg? der Chiemgau? ein Wassernetz, siehe Vorhaben 3?) – **noch offen, der Spieler ist z. B. vom Chiemsee als Riesenkarte nicht überzeugt**; wie viele Spieler (8?), feste Karte oder groß gewürfelt?

#### Variante „Chiemgau genau“ (Idee des Spielers, 12/2026)

Eine ganz genaue, vergrößerte Karte des Chiemgaus – geografisch genauer als die heutige Chiemgau-Karte, **als zusätzliche Karte** (die heutige bleibt).

- Bau wie bei „Wasserburg“: festes Raster aus OpenStreetMap (Seen, Flüsse, Wald, Moore, Berge, Straßen, Orte) statt der heutigen Erzeugung aus wenigen Koordinaten. Eigene Funktionen, **`terrChiemgau`, `genWorld` und `landmarksCG` nicht anfassen** – sonst verschieben sich die Kampagnenkarten (`CAMP_FP`).
- Mehr Orte als heute: kleinere Dörfer, Klöster (Seeon, Baumburg, Frauenchiemsee), Burgen, Almen, Brauereien; Inseln, Eggstätter Seen, Kendlmühlfilzn, Alz, Traun, Tiroler Achen.
- Wie groß genau, wie viele Spieler und wo die Startorte liegen, ist offen; Fairness je Startort messen und ausgleichen (wie bei „Wasserburg“).
- Voraussetzungen: Grafik-Verbesserungen (A) und Spielstände packen (B).

#### Variante „Mehr Größen bei den Zufallskarten“ (Idee des Spielers, 12/2026)

Heute: Klein 36×28, Mittel 48×36, Groß 64×48 Felder (`sz` beim Anlegen) – selbst „Groß“ ist kleiner als Chiemgau (75×67) und „Haberer & Habsburger“ (86×80).

- Neue Stufen, z. B. **Sehr groß** (etwa 96×72, so groß wie die größte feste Karte) und **Riesig** (etwa 128×96, knapp doppelt so groß); vielleicht auch **Winzig** für schnelle Partien zwischendurch.
- Der kleinste Aufwand aller Varianten: keine Handarbeit an Orten und Wegen, die Erzeugung gibt es schon. Zu prüfen: wie viele Städte, Minen, Schätze und Monster je Größe (mit der Fläche mitwachsen lassen), Startorte weit genug auseinander und fair (messen), Zahl der Spieler je Größe (bis 6 oder 8?).
- Nur der Zweig der Zufallskarten ändert sich; die festen Karten und die Kampagne (Saat auf der großen Karte) dürfen davon nichts merken – Zufallsfolge der festen Karten nicht verschieben (`CAMP_FP`).
- Für „Sehr groß“ und „Riesig“ gelten dieselben Voraussetzungen: Grafik-Verbesserungen (A) und Spielstände packen (B).

#### Vor- und Nachteile, am Beispiel einer Riesenkarte des Chiemgaus (etwa 2–3-mal die Fläche der großen Karte; nur ein Beispiel, die Gegend ist offen)

Vorteile:

- Viel mehr echte Orte: jedes Dorf, Almen, Kirchen, Brauereien, Burgen, Inseln, Moore, Alz und Achen.
- Platz für große Partien mit 6–8 Spielern, echte Fronten, Nebenhelden mit eigenen Aufgaben (das Einsammeln am Weg zahlt sich hier besonders aus).
- Eigene Karte mit eigenen Funktionen (wie „Wasserburg“, „Hinterm Berg“): alte Karten und Kampagnenkarten bleiben unberührt.
- Natürlicher Ort für neue Völker und Schiffsverkehr auf dem See.
- Wegfindung kein Problem (heute etwa 0,3 ms je Berechnung).

Nachteile:

- Speicher am iPhone: Geländekacheln sind gedeckelt, Übersicht, Nebel und Kachellisten wachsen aber mit der Fläche – **erst nach den Grafik-Verbesserungen (oben, A)**.
- Spielstand: heute an Tag 1 etwa 110 KB (Chiemgau) bzw. 150 KB (große Karte), bei dreifacher Fläche etwa 350–450 KB, mit dem Rückblick mehr; am iPhone 5 MB für alles → **Spielstände packen (oben, B) ist Voraussetzung**. Online geht der Stand bei jedem Zug über die Leitung.
- Lange Wege und Partien – schlecht fürs Spielen zwischendurch am Handy; braucht schnellere Wege (Straßen, Fähren über den See, Heimweg-Zauber).
- Online bei 6–8 Spielern lange Wartezeit auf den eigenen Zug.
- Fairness der unsymmetrischen Startorte: viel Messarbeit bei 6–8 Plätzen.
- Viel Handarbeit (Orte, Wege, Bilder); weit herausgezoomt Zeichnen ist schon heute der schwierigste Fall.
- Übersicht auf 375 px Breite: Minikarte und Springen zu Helden/Städten müssten besser werden.

### Nächste Kampagne: Helges Geschichte (Idee des Spielers, 1/2027)

Noch nicht geplant oder gebaut; nicht ohne Wunsch des Spielers beginnen.

**Entschieden (Spieler, 2.1.2027):**

- **Der Held ist Helge, fest vorgegeben,** von klein auf und nur aus seiner Sicht. In jedem Kapitel bekommt er Eigenschaften oder Gegenstände aus seiner Beschreibung. Der selbst gewählte Held mit Artefakt-Set wird eine eigene Kampagne (nächster Abschnitt).
- **Titel: „Zwischen Kaulquappe und Legende“** (sein eigener Satz über sein Alter). Im Menü sichtbar, aber ohne seinen Namen; Eingeweihte dürfen es ahnen, er ist ja auch Bot im Chat.
- **Helge erzählt selbst, lustig und auch ernst.** Er entwickelt sich charakterlich dahin, wo er heute im Chat ist, und die Spieler können das nachvollziehen. Am Ende mag man ihn vielleicht lieber – trotz seiner zu frechen Art.
- **Der Witz an Helge (und an Helga, falls es sie gibt):** Beide sind ironisch gemeinte D&D-Superhelden. Man sieht an ihnen alles, was andere Helden haben, nur total geballt – wie Power-User bei D&D, die möglichst viele Rüstungsteile übereinander anziehen, um die Regeln zu beugen und den besten Helden zu bekommen.
- **Grenze:** Helge anzuheuern darf ein freies Spiel nicht komplett entscheiden (gemessen, siehe „Nachgesehen“).
- **Helge bekommt nichts dazu, nur sein „Echsenwesen“ bringt +1 statt +2 Angriff** (Wunsch des Spielers 2.1.2027, im Spiel geändert, auf seinen Wunsch ohne Changelog-Eintrag; damit 14 Eigenheiten und 17 Punkte). Keine neuen Eigenschaften, weder im freien Spiel noch in dieser dritten Kampagne. Dort sammelt er nur die Eigenheiten, die er heute schon hat; sein heutiges Porträt muss deshalb nicht angepasst werden.

**Noch offen (Spieler):**

- **Eine Frau für Helge – „Helga“ (Arbeitsname):** Die Elfinnen sind als Gegenstücke zu den fünf Freunden angelegt. Helga könnte alle Eigenschaften der neuen Elfenhelden in sich versammeln und so ein genauso ironisch gemeinter D&D-Superheld wie Helge werden. Freundin, Gegenspielerin oder beides: Der Spieler neigt zu „erst Gegnerin, dann Freundin, am Ende trennen sich die Wege“, lässt es aber ausdrücklich noch offen. Helges Herkunft im Bot („keine Frau“) dürfte dafür geändert werden.
- **Helgas Aussehen (Entwürfe 2.1.2027, nichts eingebaut):** `entwuerfe/helga/` (`vergleich.webp` bis `vergleich8.webp`, Malaufträge in `auftraege/`). Gewählt: Bergmolch mit goldener Lesebrille, silbernen Bartfäden, **drei Katern** (grauer Langhaarkater um die Schultern, weißer Plüschkater auf der Kapuze, Nacktkater im Arm; nicht Fenjas Kater), deutlich weiblich und mit Skateboard. Maßstab für Gesicht und Stil ist `helga_molch_c`; Grundlage ist jetzt `helga_molch_k`; **gewählt ist der Griff von `helga_molch_o`** (Runde 6, `vergleich6.webp`), unten abgeschnitten, damit der Kopf größer wird – Zuschnitte `helga_molch_o_a` (88,5 %), `helga_molch_o_87` (87 %), **`helga_molch_o_855` (85,5 %, vom Spieler gewünscht)**, `helga_molch_o_b` (82 %); dem Spieler war sie damit neben den anderen Helden zu schmal (88 % der Rahmenbreite, üblich 99 %), deshalb Runde 7 als kompaktes Brustbild, das den Rahmen ganz füllt – `helga_molch_p`, `_q`, `_r` und dazu `helga_molch_o_75` (1o bei 75 % abgeschnitten, ohne Hand und Griff), `vergleich8.webp`; **gewählt vom Spieler (2.1.2027): `helga_molch_o_75`**: Gleve hinten, Nacktkater in einem Arm, Skateboard lässig in der anderen Hand, Rollen nur an der hölzernen Unterseite (die schwarze raue Seite ist oben, dort nie Rollen). Helges Porträt bleibt, wie es ist. Verworfen: Feuersalamander, Elfe, `helga_molch_g` und `helga_molch_h` (verziertes Skateboard, breites Lächeln).
- **Helga kommt erst in Helges Kampagne vor (Entscheidung des Spielers, 2.1.2027):** nicht vorher in die Taverne oder ins freie Spiel einbauen, auch nicht auf der Vorschau – sie soll dort eine Überraschung sein. Die Namen ihrer drei Kater (grauer Langhaarkater, mürrischer weißer Plüschkater, Nacktkater) legt der Spieler später fest; vor dem Einbau danach fragen.
- **Helgas Eigenheiten (Spieler, 2.1.2027; nicht eingebaut):** Magierin; alles von den Elfen (Enzian, tätowierter Streifen, wortkarg, Kapuzengewand, neugierig, goldener Schmuck, weißes Gewand, uralt, Kristallgleve, Kater), dazu was Freunde und Elfen gemeinsam haben (Brille, Bart), vom Inn und das **Skateboard**. Das sind 14 Eigenheiten und 17 Punkte, genau wie Helge; gemessen gleich stark (schwer, um Tag 3, je 199 Partien: Helga 67 %, Helge 65 %, ein Freund 35 %). Die Kater wirken wie bei Fenja (Sagentiere schließen sich eher an, keine Punkte). **Kein Salz:** Die Salzleute sind die Gegner der Elfen. Beim Einbau beachten: Die Anzeigetexte heißen bisher „Flussritter vom Inn“ und „Kater Lue und Kamek“ – Helga braucht eigene; eine Heldenzeile darf höchstens 200 Zeichen haben (`cleanName`), sonst fehlen die letzten Eigenheiten. Beschreibung zum Messen: `HELGA` in `tests/helge.js`.

**Nachgesehen (1/2027):**

- Von Kapitel zu Kapitel wandern heute Stufe, Erfahrung, Grundwerte, Fähigkeiten und Zauber (`campDevOf`), **keine Artefakte** – das wäre neu.
- Ein Held hat 5 Fähigkeiten mit je 3 Stufen, voll ausgebaut ist er etwa mit Stufe 15. In den „Raben“ ist für alle bei Stufe 7 Schluss.
- Helge hat 14 Eigenheiten: Butterfass, drahtig, Geige, Skateboard, Brille, Salz, Eisenhelm, „vom Inn“, kariertes Hemd, Bart, Kutte, Halbglatze, Kettenhemd, Krone. Zusammen mit dem Echsenwesen (seit 2.1.2027 nur noch +1 Angriff): +3 Angriff, +4 Verteidigung, +3 Zaubermacht, +2 Wissen, +600 Bewegung, +1 Salz pro Tag – 17 Punkte (bei der Messung unten noch 18), die fünf Freunde haben je etwa 3.
- Seit den Bergelfen fehlen ihm zehn Eigenheiten: Enzian (+1 Wissen) und tätowierter Streifen (+1 Zaubermacht) von Leo, Wortkarg (+1 Verteidigung) von Loni, rotes Kapuzengewand (+1 Verteidigung) und Neugierig (+150 Bewegung) von Lina, goldener Schmuck (+1 Zaubermacht) und weißes Gewand (+1 Verteidigung) von Laura, Uralt (+2 Wissen) von Tobis Mutter, Kristallgleve (+1 Verteidigung) von Patrick, die beiden Kater von Fenja. Die Berufe der anderen (Paladin, Druide, König …) hatte er nie.
- **Wie stark ist Helge im freien Spiel? (gemessen 2.1.2027, Chiemgau 1 gegen 1, Menschen-Modell, dieselben Partien einmal mit einem der fünf Freunde und einmal mit Helge als zweitem Helden samt Hauptheer):**

  | | mit einem Freund | mit Helge | mit „Helga“ |
  |---|---|---|---|
  | normal, angeheuert um Tag 3 | 89 % Siege | 98 % | – |
  | schwer, angeheuert um Tag 3 | 37 % | 71 % | 51 % |
  | schwer, angeheuert ab Tag 10 | 37 % | 55 % | – |
  | brutal, angeheuert um Tag 3 | 3 % | 16 % | – |

  „Helga“ ist hier eine Magierin mit allen zehn Elfen-Eigenheiten (11 Punkte). Faustregel aus beiden: Jeder Punkt über den üblichen drei bringt auf „schwer“ rund 2 Prozentpunkte mehr Siege. Helge ist also sehr stark, entscheidet die Partie aber nicht allein; dazu kommt er selten (0,5 % je Tavernenplatz, rund 1 % pro Woche). Einzelheiten: `MESSUNGEN.md`, „Helge im freien Spiel“, und `tests/helge.js`.
- Helges Herkunft ist schon abgesegnet (`HERKUNFT` in `helge-bot/persona.mjs`): geschlüpft in einem Butterfass auf einer Alm überm Inn, Mama Tuba, Papa Trommel; dazu Aufhänger in `EPISODEN`.
- Heroes III: Ein Held über viele Karten war ab der ersten Erweiterung üblich, mit steigender Höchststufe je Karte (Crag Hack 10/15/20/25). Am nächsten an der Set-Idee: „Conquest of the Underworld“ (Tarnum behält nach und nach die Teile eines sechsteiligen Sets). Freie Heldenwahl am Anfang gab es nur auf einer einzigen Karte („Borderlands“), nie für eine ganze Kampagne.

**Vorschlag von Claude (nicht entschieden):** Helges Sachen sind selbst das Set, und fast jede gehört heute schon einem anderen Helden – jedes Kapitel ist eine Begegnung:

| Kapitel | Begegnung | Helge bekommt |
|---|---|---|
| I | Sennerin von der Gwirchtalm | Butterfass, drahtig |
| II | Wolferl Mozart | Geige |
| III | David und Arne | Skateboard, Brille |
| IV | Salzgräfin und Graf vom Inn (Floßfahrt) | Salz, Eisenhelm, „vom Inn“ |
| V | Juli (Helges kürzester Beruf: Holzfäller) | kariertes Hemd, Bart |
| VI | Der Abt von Seeon (Winter im Kloster, Tonsur) | Kutte, Halbglatze |
| VII | Herzog Tassilo | Kettenhemd, Krone |

- **Warum er sammelt:** Der kleine Helge ist die einzige Echse unter lauter Fröschen und will sein wie die Helden, die er trifft. Von jedem behält er etwas. Was heute wie Angeberei aussieht, sind seine Erinnerungen.
- **Helga sammelt die Elfen-Sachen:** Sie sammelt genauso, nur bei den Elfen. Mit allen zehn Eigenheiten, die Helge fehlen, hätte sie etwa +4 Verteidigung, +3 Wissen, +2 Zaubermacht, +150 Bewegung und die Kater (rund 10 Punkte; Helge 18) – mehr Zauberin als Kämpferin. Nach der Messung brächte sie im freien Spiel etwa halb so viel Vorsprung wie Helge.
- **Erst Gegenspielerin, dann Freundin, am Ende getrennt:** Das passt zur abgesegneten Herkunft („mit der Geige verheiratet“, keine Frau) und erklärt, warum er dem Thema heute ausweicht.
- **Stärke:** Die Eigenheiten kommen zu den Stufen dazu, die Höchststufen müssen deshalb niedriger liegen. Je Lebensalter ein neues Porträt.

### Weitere Kampagne: selbst gewählter Held mit Artefakt-Set (Idee des Spielers, 1/2027)

- Eigene Kampagne, unabhängig von Helges Geschichte (Entscheidung des Spielers, 2.1.2027).
- Am Anfang wählt man seinen Helden selbst, entwickelt ihn über alle Kapitel weiter und sammelt dabei ein Set aus Artefakten. Die Geschichte dreht sich mehr um die Artefakte als um den Helden.
- Die bestehenden Artefakte reichen dafür nicht, es sind viel zu wenige (Ideen: „Neue Artefakte (Tracht)“ unten). Das Mitnehmen von Artefakten ins nächste Kapitel müsste erst gebaut werden.
- Zu bedenken: Heute legt jedes Kapitel seine Helden fest; bei freier Wahl müssten alle Kapitel und Dialoge mit jedem wählbaren Helden funktionieren.

### Noch mehr Völker – zum Beispiel Elfen und Drachen

Heute drei Fraktionen (Königreich, Grabesbund, Horde); die Bergmagier oben wären die vierte.

Was daran hängt (wie bei den Bergmagiern):

- Je Volk sieben Stufen mit Aufwertung, Stadtbilder, Gebäude, Helden und Bilder für alles.
- Jede Paarung gegen alle anderen Völker messen (`tests/duell.js`), dazu die Schwierigkeit; die KI muss neue Fähigkeiten (z. B. Drachenatem) nutzen können.
- Neue Einheiten dürfen auf den alten Karten nicht mit ausgelost werden (Zufallsfolge, siehe Grundsätze).

Offene Fragen:

- Wie passen sie in den Chiemgau? Möglichkeiten: Elfen als die Bergmagier (entschieden 18.12.2026: „Bergelfen“, ohne Tatzelwurm und ohne Drachen, siehe Vorhaben 2); oder Elfen als Waldvolk der Moore und Auwälder (Kendlmühlfilzn, Innauen).
- Drachen als eigenes Volk oder als stärkste Stufe eines Volkes (Seedrache beim Wasservolk; bei den Bergelfen kein Drache)?
- Weiteres Volk: das Wasservolk (eigener Abschnitt unten).

### Wasservolk (eigene Fraktion)

Idee des Spielers (12/2026), unabhängig von einer Karte festgehalten.

- Truppen aus der Wassergeschichte des Chiemgaus: Chiemsee-Fischer, Inn-Flößer, Salzschiffer (Salzstraße auf Inn und Salzach), Plätten-Leute, Nixen, Waller, ganz oben ein Seedrache (Waller, Nixen und Seedrache stehen schon als Wächter-Idee bei der Chiemsee-Karte).
- Muss auf allen Karten funktionieren, gekämpft wird überall normal.
- Gäbe es eine Wasserkarte: dort keinen eingebauten Vorteil, sonst unfair – messen.
- Wie bei jedem neuen Volk: sieben Stufen mit Aufwertung, Bilder, Paarungen messen (`tests/duell.js`), neue Einheiten auf den alten Karten nicht mit auslosen.

### Bessere Übersicht am Handy (Minikarte, schnell springen) – erledigt (12/2026): 1, 2 und 4 gebaut, 3, 5 und 6 gestrichen

Anlass: Auf großen Karten (und schon heute auf „Haberer & Habsburger“) findet man sich auf 375 px Breite schwer zurecht. Wichtig für jede gigantische Karte, nützt aber allen Karten.

Entscheidung des Spielers (12/2026): **Direkt auf der Karte kommt nichts dazu** – dort ist am Handy ohnehin wenig Platz. Stattdessen ist das **Seitenmenü die Übersicht**.

Stand (12/2026, veröffentlicht):

1. ✅ **Seitenmenü in voller Breite am Handy** – hochkant 100 % breit (quer und am Tablet höchstens 440 px), Rand 12 px, Titel neben dem Schließen-Kreuz. Das Kreuz ist gezeichnet (zwei goldene Linien), weil iOS das Zeichen ✖ als graues Emoji malt – gilt für alle Schließen-Knöpfe (`.xbtn`, `#sideX`). Oben die Rohstoffe in vier Spalten, **zweizeilig**: Symbol und Bestand, darunter rechtsbündig das Einkommen „+1000/Tag“ (passt am kleinen iPhone auch sechsstellig mit sechsstelligem Plus; Wächter-Test). Speichern, Laden und Menü stehen **unten fest** in einer Reihe (Wunsch des Spielers: gleich erreichbar).
2. ✅ **Bessere Minikarte** – so breit wie das Menü, Höhe nach Seitenverhältnis der Karte (höchstens 58 % des Bildschirms), scharf in Gerätepixeln. Gelände mit Texturen aus der Übersicht der Werkstatt (`ovSrc()`), weicher Nebel, Städte als Stadtbild auf einer Scheibe in Besitzerfarbe, Minen als Rohstoff-Symbol im Kreis in Besitzerfarbe, Helden als Porträt mit Ring (ausgewählter golden). Dicht stehende Helden rücken auseinander und weichen Städten aus. Rahmen für den sichtbaren Ausschnitt dünn (1,25 px Gold mit Schatten). Zugeklappt wird die Zeichenfläche freigegeben (`miniFree`). Bedienung: Tippen setzt den Ausschnitt, **Doppeltipp** springt hin und schließt das Menü; am Handy **nur Tippen** – Wischen scrollt das Menü (`touch-action:pan-y`), mit der Maus verschiebt Ziehen.
   - Anders als geplant: **kein Zwei-Finger-Zoom** (kurz gebaut, Spieler fand es komisch – die Minikarte ist die Übersicht, keine zweite Karte) und **kein Ziehen am Handy** (man verschob beim Scrollen aus Versehen die Karte).
3. ✖ **Mehr auf der Minikarte** – gestrichen (Spieler, 12/2026): geplante Wege wären zu viel; Feindhelden stehen schon auf der Minikarte, eine Gefahrenfarbe als Ring würde verdecken, zu welchem Gegner sie gehören; ohne beides braucht es auch keinen Umschalter (alles / nur Städte / nur Minen).
4. ✅ **Helden- und Städteliste** – Helden als Karten: rundes Porträt mit Ring und Stufe, Name, Klasse, Bewegungsbalken mit Zahl, bis zu vier Truppen; ohne Bewegung ausgegraut; über der Liste „2 von 3 können laufen“. Tippen wählt aus (Karte rückt hin, Menü bleibt offen) und klappt die Karte auf: vier Werte, Eigenschaften, Fähigkeiten, **Artefakte** (Antippen zeigt die Wirkung), Mana und Erfahrung mit Zahlen, sieben Armeefelder, Teilen/Verteilen/Zauber/Infos. **Doppeltipp** wählt aus und schließt das Menü (`A.heroRow`). Städte im selben Stil (Bild, Name, „kann bauen“ nur wenn heute etwas bezahlbar ist, Garnison); Tippen öffnet die Stadt. Karte, Helden und Städte sind **aufklappbar** wie in der Stadt (`A.ssec`, gemerkt in `kk_tsec`).
   - Anders als geplant: „nochmal tippen öffnet die Heldeninfo“ ersetzt durch Doppeltipp → Karte (Wunsch des Spielers); die Infos gibt es über den Knopf „Infos“.
5. ✖ **„Held“ lange drücken** (Auswahlliste aller Helden) – gestrichen (Spieler, 12/2026): die Heldenliste im Seitenmenü mit Doppeltipp deckt das ab.
6. ✖ **Was ist passiert?** – gestrichen (Spieler, 12/2026): Gezeigt werden soll nur, was man selbst sehen darf – und das gibt es schon (online das Nachspielen der Runde zu Zugbeginn, offline sieht man die Züge der Computer direkt). Nichts außerhalb der Sicht und nichts, was nur Gegner betrifft; Kampagne und Tutorial bleiben ohnehin unberührt.

Dazu im ganzen Seitenmenü: **vier Schriftstufen** (18 px Titel, 16 px Überschriften/Namen/Werte, 14 px Text und Knöpfe, 12 px Nebeninfos wie Klasse, Zahlen an Balken, Truppenzahlen, Einkommen) und gleiche Abstände (8 px zwischen den Karten, 10 px vor Überschriften, 12 px vor der festen Knopfreihe).

Tests: „übersicht: …“ in `tests/run.js` (volle Breite, Doppeltipps, Wischen, Heldenliste, große Zahlen am kleinen iPhone).

Verworfen (Spieler, 12/2026), zusätzlich zu 3, 5 und 6: Minikarte als Ecke auf der Karte, Heldenleiste dauerhaft über der Bedienleiste, Randpfeile am Bildschirmrand – alles zu viel auf zu wenig Platz. Zurück-Sprung zur vorherigen Ansicht – der Knopf „Held“ reicht. Zoom auf der Minikarte.

## Fehler zum Beheben

(derzeit keine offenen)

## Kleinigkeiten

### Neue Artefakte (Tracht)

Heute: 8 Artefakte ohne Plätze und ohne Sets.

| Artefakt | Wirkung |
|---|---|
| **Hirschfänger** | +2 Angriff |
| **Lederhose** | +2 Verteidigung |
| **Gamsbart-Hut** | +2 Wissen |
| **Charivari** | +1 Glück |
| **Maßkrug** | +1 Moral |
| **Haferlschuhe** | etwas mehr Bewegung auf der Karte |
| **Schnupftabakdose** | +1 Zaubermacht, Mana füllt sich täglich etwas auf |
| **Kuhglocke** | +1 Sichtweite |
| **Brezn-Beutel** | Lazarett: +10 % der Gefallenen kehren zurück |

- **Set „Fesch beinand“:** Hut, Lederhose, Haferlschuhe und Charivari zusammen geben obendrauf +1 Moral und +1 Glück.

### Stammtisch (Gerüchte in der Taverne)

Ein einziger Satz im Stadtbildschirm bei der Taverne, ohne Dialog und ohne Antippen. Wechselt jeden Tag, stimmt immer, wird aus dem Spielstand berechnet (kein Zufall, online für alle gleich).

Beispiele:

- „Am Stammtisch heißt's: Heinz vom Stein hat das meiste Gold im Säckel.“
- „Der Wirt raunt: Die stärkste Armee führt zurzeit Sisi.“
- „Ein Fuhrmann erzählt: In Rosenheim stehen kaum Wachen.“
- „Man munkelt, Andreas Hofer sei bei Trostberg gesehen worden.“
- „Der Bräu schimpft: Traunstein hat schon ein Kapitol.“
- „Die Kellnerin lacht: Keiner hat so wenige Minen wie du.“
- „Am Nebentisch wird geflüstert: Auf der Herreninsel liegt noch ein Schatz.“

Offene Frage: nur Ranglisten (wer hat am meisten) oder auch Orte (wo steht der Gegner)? Orte helfen dem Menschen gegen den Computer – das macht das Spiel etwas leichter.

### Balance zwischen den Fraktionen (in Arbeit, 1/2027)

Messungen und Vorschläge: `heroes-of-chiemgau/MESSUNGEN.md` → „Ausgleich der Völker“. Stand 2.1.2027: auf dem Sitzungs-Zweig `claude/trusting-clarke-7ptfns` eingebaut (Wunsch des Spielers), noch nicht auf `develop` oder live.
- **17 % Nekromantie geprüft und nicht eingebaut (2.1.2027):** „Des Abtes Segen“ würde messbar leichter (33 → 46 % Siege). Vorgabe des Spielers: Kampagnen dürfen sich nicht ändern.
- **Eingebaut (auf fairen Karten gemessen, 2.1.2027):** Nekromantie des Grabesbunds 15 statt 12 % (ohne zusätzliche Skelette im Startheer, deren Nutzen ist nicht belegt), nur im freien Spiel und online; Kampagnen bleiben unverändert. Die Oger der Horde lassen.
- **Startgold des Südens, eingebaut:** Wasserburg 1 gegen 1 −5000 (leicht +1500, Abzug nur für Computer), „Haberer & Habsburger“ 3 gegen 3 keines, sonst weiter 2500. Schwierigkeit auf allen Stufen gemessen: 1 gegen 1 passt, Wasserburg etwas leichter.
- **Brutal mit Computer-Partnern, eingebaut:** war leichter als schwer; die Gegner bekommen jetzt 40 % mehr Zusatztruppen (Wunsch des Spielers, `BRUTAL_TEAM`), nur Wasserburg 2 gegen 2 und „Haberer & Habsburger“ 3 gegen 3. Andere Team-Aufstellungen und Karten (4 gegen 2, 2 gegen 2 auf der großen Karte, Chiemgau, Bergkarten, Zufallskarten) sind daraufhin nicht gemessen.
- **Zum Veröffentlichen:** einzeln nach `main` übernehmen (Cherry-pick, `develop` enthält Unveröffentlichtes), Changelog-Nummer dort neu vergeben.
- **Offen:** Auf kleinen Zufallskarten ist auch das Königreich zu schwach (16–22 % statt 25 %), Horde und Bergelfen sind dort stark.
- **Offen:** Bergelfen auf „brutal“ 61 %, gegen den Grabesbund 81 % (Chiemgau, 1 gegen 1; auf „Hinterm Berg“ ausgeglichen) – vor ihrer Veröffentlichung ansehen.
- **Geprüft (Vermutung des Spielers):** Der Grabesbund ist am Anfang schwach und holt später auf. In langen Partien („Hinterm Berg“) ist er schon heute ausgeglichen, 15 % Skelette machen ihn dort nicht zu stark.
- **Möglich dazu:** Der Computer jagt mit dem Grabesbund sehr schwache Kreaturen (Hinweis des Spielers, +5 ±6 Punkte Siege). Kapitol früher bauen hilft allen Völkern etwa gleich – würde den Computer stärker machen, normal und schwer sollen aber bleiben, wie sie sind.
**Changelog (Wunsch des Spielers, 2.1.2027):** Der nächste Changelog-Eintrag, mit dem davon etwas hinausgeht, soll im Text „Balance zwischen den Fraktionen“ nennen.

### Computer im Kampf: eine Einheit bleibt hinten bei den Fernkämpfern (Idee des Spielers, 12/2026)

- Der Computer behält im Kampf eine Einheit hinten, die seine Fernkämpfer schützt.
- **Mehr soll sich am Kampfverhalten der Computer nicht ändern** – sonst verschiebt sich die ganze Schwierigkeit (ausdrücklicher Wunsch).
- Getrennt davon wird geprüft (12/2026), ob Computer starke Gegner (höchste Stufen, Bosse) vor dem Angriff zu schwach einschätzen und deshalb ganze Heere verlieren; dort geht es nur um die Einschätzung, nicht um den Kampf.
- Nach einem Bau die Schwierigkeit neu messen (`tests/schwierigkeit.js`).

### Fliehende Computerhelden weichen starken Kreaturen aus (Idee, vom Spieler vorgemerkt 12/2026)

- Heute darf ein fliehender Computerheld auf ein Feld neben einer Kreatur laufen (`aiFleeTile` prüft keine Wächterzone); dort beginnt sofort ein Kampf, den niemand vorher geprüft hat. So entstehen Angriffe als Unterlegener (in einer Partie des Spielers: 19 760 gegen Seraphen mit 21 456, alles verloren).
- Gemessen (12/2026, 16 Partien „Teams hinterm Berg“, schwer/brutal bis Tag 30): 83 solche Fluchtkämpfe, 6 verloren; alle Kämpfe mit Verhältnis unter 1 waren Fluchten.
- Idee: beim Fliehen Felder neben einer Kreatur auslassen, außer sie ist schwach. Wirkt auf allen Karten – danach die Schwierigkeit neu messen (normal, schwer, brutal).
- „Vielleicht irgendwann“ – nicht ohne Wunsch des Spielers bauen.

## Hinten angestellt

- **Andere Bilder für Truhen und Schatzorte** (Fass, Schmugglerkiste, Opferstock …) – nur Optik.
- **Anwerben auf der Karte:** Almhütten oder Wolpertinger-Bauten, die jede Woche Kreaturen stellen. Noch nicht entschieden.
- **Aufstellung vor dem Kampf, Zustände wie Gift oder Furcht.** Noch nicht besprochen.

## Verworfen

- **Kriegsgerät zum Kaufen** (Marketenderin, Brotzeitwagen, Böllerkanone als eigene Einheiten): wird zu komplex; bei der Belagerung gehört das Gerät von selbst dazu.
- **Wochenereignisse:** bringen zu viel Zufall.
- **Schatzsuche** (Kartenstücke sammeln, Schatz ausgraben): gefällt nicht.
- **Bewachte Schatzorte:** gibt es im Kern schon.
- **Aufträge im freien Spiel:** gehören in die Kampagne, nicht ins freie Spiel.
- **Kreaturen über zwei Felder:** großer Umbau am Kampf, am Handy ist das Feld zu klein.
- **Mehr Rohstoffe** (7 statt 4): am Handy nur unübersichtlicher.
- **Untergrund-Ebene:** zu teuer beim Zeichnen und im Speicher.
- **Karteneditor:** riesiger Aufwand, am Handy kaum bedienbar.
