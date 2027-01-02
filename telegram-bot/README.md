# Telegram-Bot für Heroes of Chiemgau

**Stand 12/2026:** Der Bot heißt **Wolpi, der Chiemgauer Bote** (Anzeigename „Wolpi“, @ChiemgauerBoteBot). Zwei Sticker-Sets sind angelegt (`sticker-set.py`): „Heroes of Chiemgau“ mit 30 Stickern, https://t.me/addstickers/heroes_of_chiemgau_by_ChiemgauerBoteBot, und „Wolpi“ mit 36, https://t.me/addstickers/wolpi_by_ChiemgauerBoteBot. Der Bot-Worker mit dem Spielbericht (`/analyse`) ist **in Betrieb** (12/2026 von Hand aus dem Sitzungs-Zweig hochgeladen, Geheimnisse bei Cloudflare eingetragen, Webhook angemeldet); alle Berichte öffentlich unter https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev/b. Den Online-Server erreicht er nur über die direkte Verbindung `SPIEL` in `wrangler.toml` – über die öffentliche Adresse erreichen sich zwei Worker desselben Kontos nicht (so lieferte `/b` nach dem ersten Hochladen 502). Dieser Ordner liegt absichtlich außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen weder Tests noch Vorschau noch Veröffentlichung des Spiels aus.

## Was es gibt

| Datei | Zweck |
|---|---|
| `worker.mjs` | Cloudflare Worker `heroes-of-chiemgau-bot`: nimmt Telegram-Nachrichten an (`POST /tg`), kennt `/analyse [online\|kampagne\|tutorial\|solo] [abschnitt]`, `/hilfe`, `/start` und die Knöpfe unter dem Kurzbericht |
| `analyse.mjs` | macht aus einem Spielstand Wolpis Bericht (reine Rechnung, keine KI, kein Netz) |
| `auswahl.mjs` | sucht in der Berichtsliste die letzte beendete Partie einer Art, zählt Anläufe und Vergleichswerte |
| `spieldaten.json` | Namen aus dem Spiel (Einheiten, Fraktionen, Karten, Kapitel, Aufgaben); erzeugt von `daten-bauen.js` – **nach neuen Einheiten, Kapiteln oder Tutorial-Aufgaben neu erzeugen** (`node telegram-bot/daten-bauen.js`, braucht Playwright); unbekannte Schlüssel erscheinen sonst roh |
| `sprueche.mjs` | Wolpis feste Sätze in je drei bis fünf Fassungen (`spruch(schlüssel)`); nur der Ton wechselt |
| `sticker.mjs` | Reihenfolge des Sticker-Sets „Wolpi“ und welches Wort welchen Sticker bringt |
| `neues.mjs` | liest `CHANGELOG` der veröffentlichten Seite und schreibt die Neuigkeiten mit Sprüchen |
| `geraete.mjs` | Spitznamen je Gerätekennung, Gerätenamen für die Anzeige, Geräte-Erkennung im Text |
| `wolpi-neues.mjs` | was Wolpi selbst neu kann (Liste für „Was kannst du Neues?“) |
| `zeitraum.mjs` | erkennt Zeitangaben in Fragen („gestern nach 20 Uhr“) in deutscher Zeit |
| `seite.mjs` | baut die Webseiten: ein Bericht mit Diagramm und Pfeilen, Übersicht der letzten Berichte |
| `wolpi-bild.mjs` | Wolpis Bild (192 px) als Text, für die Seiten |
| `test.mjs` | Tests ohne Netz: `node telegram-bot/test.mjs` |
| `probe.mjs` | Bericht zu einem abgerufenen Stand in der Konsole ansehen |
| `anmelden.sh` | meldet die Adresse des Workers bei Telegram an (Webhook) und setzt die Befehlsliste |
| `sticker-set.py` | legt die Sticker-Sets an und hängt neue Sticker an (`abgleichen`) |

## Der Spielbericht (`/analyse`)

- **Welche Partie:** die zuletzt **beendete**. Ohne Zusatz die neueste aus Online, Kampagne und Tutorial, egal von wem; mit `online`, `kampagne`, `tutorial` oder `solo` die neueste dieser Art. Einzelspiele nur auf Wunsch. Laufende Partien nie (würde Mitspielern etwas verraten). Online-Partien stehen mit dem Tag des Anlegens in der Liste; ob sie zu Ende sind, liest der Bot aus dem Stand (höchstens die 6 neuesten).
- **Kurzbericht (eine Nachricht):** Art, Datum, Dauer, Gerät · wer gewinnt gegen wen und warum · Wendepunkt · Kampfbilanz mit Brezen · höchstens drei auffällige Momente · ein ernster Tipp aus den Zahlen, ein doofer von Wolpi · ein Satz von Wolpi. Kein Sticker danach (war dem Spieler zu groß und trennt die Knöpfe vom aufgerufenen Abschnitt). Der ausführliche Bericht in zehn Nachrichten war dem Spieler zu viel (12/2026) – nicht wieder verlängern.
- **Einzelheiten nur auf Wunsch:** Unter dem Kurzbericht stehen Knöpfe (Verlauf, Land und Geld, Kämpfe, Helden, Momente, Ziele bzw. Aufgaben, Urteil, Alles). Die Kennung der Partie steckt im Knopf (`w:<abschnitt>:<art>:<kennung>`). **Im Einzelchat** schickt ein Tipp den ganzen Abschnitt als Nachricht. **In Gruppen** öffnet er nur ein kleines Fenster für den, der drückt (Telegram: höchstens 200 Zeichen, nur Text – `fenster` in `analyse.mjs` kürzt je Abschnitt darauf); in den Chat wird nichts geschrieben, „Momente“ und „Alles“ gibt es dort nicht (Wunsch des Spielers, 12/2026). Dasselbe geht per Zusatz: `/analyse kämpfe`, `/analyse kampagne helden`, `/analyse alles`. Die Abschnitte sind immer gleich aufgebaut und stehen in fester Reihenfolge.
- **Webseite (öffentlich, ohne Anmeldung – Entscheidung des Spielers):** `/b` listet die letzten beendeten Partien aller Arten (auch Einzelspiele) mit Filter, `/b/<art>/<kennung>` zeigt einen ganzen Bericht mit echtem Diagramm der Truppenstärke und Pfeilen „Älter“/„Neuer“. Unter jedem Kurzbericht in Telegram führt der Knopf „Ganzer Bericht“ dorthin (öffnet sich nur bei dem, der drückt). Seiten werden 2 Minuten zwischengespeichert, tragen `noindex` und enthalten kein Skript.
- **Woher die Zahlen kommen:** `G.hist` (Stärke, Gold, Besitz, Heldenpositionen je Tag), `G.blog` (Kampfprotokoll, nur offline), `G.evlog` (gefallene/geflohene Helden, Ausscheiden), `players[].st`, dazu aus der Berichtsliste die Zeitachse der Partie (`gid`), die Anläufe desselben Geräts und die Tage anderer Siege im selben Kapitel.
- **Regeln:** keine echten Namen (nur Helden), Gerät ja (bei iPhones klein/mittel/groß nach Bildschirmbreite). Fraktionen nur mit Spielnamen; **in Kampagne und Tutorial weder Fraktion noch Schwierigkeit**. Wolpi spricht Hochdeutsch, nicht Bairisch (Wunsch des Spielers). Gleiche Partie ergibt immer denselben Text (Sprüche werden über die Partie-Kennung ausgewählt).
- **Ausbaustufe (noch nicht gebaut):** eigenen Code schicken, dann nennt Wolpi die eigene letzte Partie.

**In der Gruppe ohne Befehl:** Wolpi reagiert auch auf seinen Namen mit einem Stichwort (Analyse/Bericht, eine Art, ein Abschnitt, Hilfe) – „Wolpi, Kämpfe der Kampagne“ – und auf Antworten auf seine Nachrichten. Dafür muss er in der Gruppe Admin sein (oder der Privatmodus bei @BotFather aus), sonst bekommt er nur Befehle. Sätze ohne seinen Namen ignoriert er.

## Was Wolpi sonst noch kann (12/2026)

- **Heimatgruppe (`/chiemgaubote an` in der Gruppe, nur Admins; `/chiemgaubote aus` stellt es ab; als Satz „Chiemgaubote an“ / „Wolpi aus“, wenn Wolpi dort Admin ist – Name vom Spieler gewählt):** Dorthin meldet Wolpi von selbst. Alle 5 Minuten geht er seine Runde (`runde` in `worker.mjs`, Cron in `wrangler.toml`):
  - **beendete Partien** (Online; Kampagne nur, wenn sie ganz geschafft ist – letztes Kapitel gewonnen; nur richtig beendete – keine Abbrüche, keine Einzelspiele, keine Tutorials, keine Testgeräte) als „Eilmeldung“ mit Kurzbericht und Knöpfen, höchstens 3 je Runde, jede nur einmal;
  - **Neues im Spiel:** neue Einträge aus `CHANGELOG` der veröffentlichten Seite, mit wechselnden Sprüchen (`neues.mjs`: Anfang, Schluss, Zwischenrufe nach Stichwort – `RUFE` eng fassen, der Spruch muss zum Inhalt passen, nicht nur zum Wort; ausgewählt über die Nummer des neuesten Eintrags). Kein Schritt im Workflow nötig.
  - **Wochenbote** (`woche.mjs`, 12/2026): sonntags um 18 Uhr deutscher Zeit ein Rückblick auf die beendeten Partien seit der letzten Ausgabe (Einzelspiel, Kampagne, Online; keine Abbrüche, Tutorials, Testgeräte): Siege und Niederlagen, Vergleich zur Vorwoche, schnellster Sieg, „brutal“ geschlagen, längste Partie, schwerstes Kapitel, dazu jede Woche zwei wechselnde Höhepunkte (Pechvogel, Schreck, Lieblingskarte, Volk, knapper Kampf) und der Zwischenstand Menschen gegen Computer. Geräte statt Namen, keine Rangliste (Wunsch des Spielers). Ohne Partien nur ein Spruch. Klemmt der Server, versucht er es bis Mitternacht weiter. Die allererste Ausgabe kam sofort nach dem Hochladen (22.12.2026). Gedächtnis `woche`: `{bis, m, c, text, t}`; die letzte Ausgabe steht auch unter `/log?k=…` → `woche`. Auf Nachfrage („Wolpi, wie war die Woche?“) zeigt er die letzte Ausgabe noch einmal und nennt den nächsten Termin (ohne gespeicherte Ausgabe rechnet er die letzten sieben Tage frisch). „Wie viele Spiele gab es diese Woche?“ zählt den genannten Zeitraum.
  - Beim ersten Mal merkt er sich nur den Stand und meldet nichts nach (Partien und Neuigkeiten).
- **Gedächtnis:** Durable Object `Merker` (Bindung `MERKER`) mit `gruppe`, `zeit` (bis wohin gemeldet), `gemeldet` (letzte 200 Kennungen), `chg` (letzter Changelog-Eintrag).
- **`/stand [online|kampagne|tutorial|solo]`:** was gerade läuft. Ohne Zusatz Online, Kampagne und Tutorial; Einzelspiele nur auf Wunsch. **Online** (höchstens 6): in den letzten 7 Tagen bewegt, alle Plätze besetzt (keiner „wählt noch“), mindestens zwei Menschen noch im Spiel – liegen gelassene Partien zählen nicht (`laeuft`); zeigt Karte, Tag, die Menschen und die Zahl der Computer, wer am Zug ist und seit wann; ab zwei Tagen Wartezeit mit Spruch. **Kampagne, Tutorial, Einzelspiel** (`offene`, höchstens 8): aus der Berichtsliste je Gerät und Art nur die zuletzt begonnene Partie, ohne gemeldetes Ende oder Abbruch, in den letzten 3 Tagen gespielt; zeigt Kapitel bzw. Tutorial-Abschnitt, Tag, Helden, „zuletzt gespielt vor …“ und das Gerät (keine Namen). Auch als Frage: „Wolpi, gibt es gerade Solo-Partien?“, „Wolpi, spielt gerade jemand?“. Ebenso der Bericht: „Wolpi, wie war das letzte Spiel?“.
- **`/neues`:** die letzten fünf Changelog-Einträge mit Sprüchen; zur Kontrolle auch als Text unter `/neues` der Bot-Adresse.
- **Fragen in ganzen Sätzen** (Einzelchat oder in der Gruppe mit „Wolpi“ bzw. als Antwort auf ihn; `antworteKern` in `worker.mjs`): „wer hat gewonnen?“, „wie ist es ausgegangen?“, „Ergebnis“ → Bericht · „was ist neu?“, „was hat sich geändert?“, „neue Version“ → Neues · „Befehle“, „was machst du?“, „Anleitung“ → Hilfe · „wer bist du?“ → Vorstellung · „Sticker“ → Links zu beiden Sets · „alle Berichte“, „Archiv“, „Übersicht“ → Link zur Berichtsseite · „wo kann ich spielen?“, „Link zum Spiel“ → Spieladresse · „einen Tipp“, „Witz“, „Rat“ → ein doofer Tipp (`DOOF` in `analyse.mjs`) · „Statistik“, „wie viele Partien …?“ → Zahlen aus dem Archiv. Im Einzelchat reicht für die Analyse auch eine Art oder ein Abschnitt („Kämpfe der Kampagne“).
- **Analyse nach Gerät (`geraetAus` in `auswahl.mjs`):** „letztes Spiel auf dem Pixel 8“, „Analyse iPhone mini“, `/analyse kampagne iphone`. Android-Modelle kommen aus den Berichten selbst (`meta.m`), dazu „Samsung“, „Pixel“, „Android“, „Rechner“; iPhones melden kein Modell, nur die Breite – „mini“/„kleines iPhone“ = bis 375 Punkte, „großes iPhone“/„Max“ = ab 414. Ohne Art sucht er dann auch in Einzelspielen; Online-Partien gehen nicht (ihr Listeneintrag kennt kein Gerät).
- **Sprüche in mehreren Fassungen (`sprueche.mjs`, Wunsch des Spielers):** Jeder feste Satz (Hilfe-Einleitung, leerer Stand, Archiv klemmt, Vorstellung, Sticker, Archiv, Spiel-Link, Statistik, Zeitung fehlt, nur Gruppe/Admins, an/aus, nichts gefunden, nicht verstanden) hat drei bis fünf Fassungen; `spruch(schlüssel)` zieht sie reihum aus einem gemischten Beutel (jede einmal, bevor sich eine wiederholt, nie zweimal hintereinander; Stand unter `beutel` im Gedächtnis). Nur der Ton wechselt; Befehle, Links und Zahlen bleiben fest im Worker. Die doofen Tipps (`DOOF` in `analyse.mjs`, 50 Stück) laufen je Chat reihum durch (`naechsterTipp`).
- **Kapitel gezielt und „die davor“ (`kapAus`, `letzterBericht(…,W)`):** „Wie lief Kapitel 4?“ (auch „Kapitel IV“, „viertes Kapitel“ oder der Name „Des Abtes Segen“) zeigt die letzte beendete Partie genau dieses Kapitels. „Und die davor?“, „vorletzte“, „noch eine zurück“ blättern im Faden eine Partie zurück (gleiche Art, gleiches Gerät, gleiches Kapitel; im Faden `kap`, `zurueck`), am Ende des Archivs bleibt er stehen. Nachfragen ohne neue Angabe („und die Kämpfe?“) bleiben bei der gezeigten Partie.
- **Keine KI (Wunsch des Spielers):** Auf „Bist du eine KI / ein Bot / ein Mensch / ChatGPT?“ sagt Wolpi ehrlich, dass er ein einfaches Programm mit Stichwörtern ist (`ki` in `sprueche.mjs`). Ist eine an ihn gerichtete Frage zu lang, um verstanden zu werden (über 90 Zeichen oder 14 Wörter), sagt er dasselbe statt des üblichen „nicht verstanden“ (`zuSchwer`) – in der Gruppe dann als Satz zum Schulterzuck-Sticker.
- **Kurzbericht übersichtlicher (Wunsch des Spielers, 12/2026):** Überschrift, dann sofort das Ergebnis, Bilanz und Brezen; Auffälliges; Tipps; Wolpis Satz; die Rahmendaten (Datum ohne Jahr, Karte, Tage, Gerät ohne Systemversion) als eine kleine kursive Zeile ganz unten. In Kampagne und Tutorial ohne „(Mensch)“/„(Computer)“, im Tutorial ohne Gegner und ohne „vom ersten Tag an vorn“. Helden-Abschnitt: je Held ein Block mit Leerzeile (Name · Stufe / Werte und Fähigkeiten in einer Zeile / Armee / Laufweg) statt verschachtelter Aufzählung.
- **Kein Bericht aus Versehen:** Eine Art oder ein Abschnitt allein („Kämpfe der Kampagne“, „zeig die Helden“) gilt nur in einem kurzen Satz ohne Fragewort als Bitte um den Bericht (`stich`). 12/2026 hatte „… einen geheimen Helden, Helge. Wie findet man den?“ wegen „Helden“ einen Tutorial-Bericht samt Helden-Abschnitt ausgelöst. Fragen nach Geheimnissen, versteckten Helden, Tricks beantwortet er ausweichend (`geheim`).
- **Darstellung (Wünsche des Spielers, 12/2026):** Kurzbericht mit Brezen in eigener Zeile, Computer mit Namen „Computer (Rot)“ nur mit Stufe („Grabesbund, normal“), Leerzeile vor dem Ergebnis. Stand: Tutorial ohne Aufstellung und immer mit Abschnitt, Gerät ohne Systemversion. Neuigkeiten bis sechs Einträge mit Leerzeilen. Arten werden auch vertippt erkannt („Kampanien“, `artAus`). Der Stand erbt keine Art aus dem Faden („spielt gerade jemand?“ meint immer alles).
- **„Wer hat wann gespielt?“ (`zeitraum.mjs`, `gespieltText`; `/gespielt [Zeitraum]`):** „Hat gestern nach 20 Uhr jemand gespielt?“, „heute“, „gestern Abend“, „diese/letzte Woche“, „am Wochenende“, „am Mittwoch“, „zwischen 18 und 22 Uhr“, „in den letzten 3 Tagen“ – gerechnet in deutscher Zeit mit Sommerzeit; ohne Angabe die letzten 24 Stunden. Antwort je Gerät (ohne Namen, Wunsch des Spielers): Uhrzeit von–bis, Kapitel/Tutorial-Abschnitt/Karte, Tag, „gewonnen“/„verloren“ und der wievielte Anlauf des Geräts im Kapitel. Abbrüche werden nicht ausgewiesen (laut Spieler nicht interessant; der Abbruch-Bericht zählt auch nicht als Spielzeit), Testgeräte bleiben draußen, Online-Partien stehen am Schluss (letzter Zug im Zeitraum). Filter nur Art und Gerät. „Wie war das Spiel gestern?“ bleibt die Analyse, „spielt gerade jemand?“ der Stand.
- **Geräte-Analyse über mehrere Partien (`geraeteBericht`):** „Wie spielt das Pixel 8?“, „Überblick kleines iPhone Kampagne“, „alle Partien vom Dachs diese Woche“ – die letzten zehn beendeten Partien (nicht online) genau eines Geräts: Siege/Niederlagen, Kampagnenfortschritt, Kampfbilanz, Angriffe auf Stärkere, gefallene Helden, wann Niederlagen enden, Brezen im Schnitt, Entwicklung (neuere gegen ältere Hälfte), ein ernster und ein doofer Tipp; Knöpfe öffnen die Berichtsseiten der letzten vier Partien. Kennzahlen je Partie liefert `bericht().kenn`. Ohne Gerät fragt er nach und nennt die bekannten.
- **Gleiche Geräte unterscheiden, ohne Kennungen zu zeigen (`geraete.mjs`, Wunsch des Spielers):** Jede `meta.uid` bekommt einen festen Spitznamen aus dem Chiemgau („Dachs“, „Gams“; gemerkt unter `spitz`, ändert sich nie). Er steht nur dabei, wenn zwei Geräte sonst gleich hießen („kleines iPhone „Dachs“, als App“), und man kann damit fragen („Wie spielt der Dachs?“). Trifft eine Angabe mehrere Geräte, nimmt die Geräte-Analyse das zuletzt aktive und nennt die anderen beim Spitznamen. Kennungen und Namen der Tester erscheinen nie.
- **„Wer ist der Beste?“ (`bestmarken`, Wunsch des Spielers: keine ganze Rangliste):** Wolpi weicht aus (`besterVor`/`besterNach` in `sprueche.mjs`) und nennt reihum je Chat eine Bestmarke aus der Berichtsliste, je Gerät ohne Namen: schnellster Sieg in der Kampagne und im Einzelspiel, meiste Siege, meiste beendete Partien, meiste Partien gegen brutale Computer, meiste Anläufe in einem Kapitel, längste Partie, weitestes Kapitel. „Meiste Truppen“ gibt es noch nicht (bräuchte die Spielstände). Gezielte Fragen nennen genau die eine Marke ohne Ausweichen („Wer hat die längste Partie gespielt?“, „am schnellsten gewonnen“, „die meisten Siege/Kapitel/Anläufe“, „am meisten gespielt“, „brutal“; im Faden auch ohne „wer“: „und die meisten Siege?“). „Wer ist das mit dem Pixel?“/„Wem gehört …?“ beantwortet er nie (`werIstDas`): Er kennt nur Geräte.
- **„Was geht?“ mit Neuigkeiten (`wasLos`, Wunsch des Spielers):** In etwa sechs von zehn Fällen hängt Wolpi an den Plaudersatz eine Zeile an, reihum je Chat: gerade wird gespielt (Bericht in der letzten halben Stunde), eine Partie ging in den letzten sechs Stunden zu Ende (Gerät, Kapitel, gewonnen/verloren, Tag), im Spiel kam in den letzten zwei Tagen etwas Neues (die Runde merkt sich dafür `chgNeu`), er selbst hat in den letzten drei Tagen etwas gelernt (letzter Eintrag in `WOLPI_NEU`). Ohne Namen und Kennungen; ist nichts los, bleibt es beim Plaudersatz.
- **Plauderfragen (aus dem Merkzettel gelernt):** „Was geht?“, „Soll ich heute noch spielen?“ (mit Spiel-Link), „Magst du …?“/„Freund von …?“, „Gib mir eine echte Antwort!“/„Oh Mann“ (ehrlich: nur ein Bot), „Ist Wolpi echt?“.
- **„Was kannst du Neues?“ (`wolpi-neues.mjs`, Wunsch des Spielers: nur auf Nachfrage, nie von selbst):** Liste `WOLPI_NEU` mit dem, was Wolpi dazugelernt hat (Nummer, Datum, ein Satz in seinen Worten mit Beispiel). **Bei jeder neuen Fähigkeit, die man im Chat ausprobieren kann, einen Eintrag anhängen** – keine Kleinigkeiten. Er zeigt die letzten sechs.
- **„HoC“** versteht er als Abkürzung für das Spiel („Was ist HoC?“, „Link zu HoC“).
- **Geplauder (12/2026, Wunsch des Spielers: alles hier nur lustig, keine ernsten Ratschläge; die bisherigen Antworten und der ernste Tipp im Spielbericht bleiben):** nur wenn Wolpi angesprochen ist, Texte in `sprueche.mjs`.
  - Gruß zur Uhrzeit (deutsche Zeit: früh/tags/abends/nachts), Gute Nacht, Tschüss, Dank, Lob, Frotzeleien (gespielt beleidigt, nie patzig) – zusätzlich zum bisherigen Sticker.
  - Über sich selbst: Tier, Alter, Wohnort, Essen, Fliegen, Familie.
  - Witze (eigene Liste `witz`, „noch einen“ bringt den nächsten), „Wer ist am schlechtesten?“ (stellt niemanden bloß), Zauberkugel für Ja-Nein-Fragen (`orakel`), „Kannst du …?“ (`kannstDu`).
  - Hilfe im Spiel („Wie schaffe ich Kapitel 4?“, „Ich komme nicht weiter“): wichtigtuerischer Einstieg (`hilfeVor`) und ein doofer Tipp, nie ein ernster.
  - Gruß, Dank, Lob, Frotzelei, „Kannst du …?“ und Orakel greifen erst, wenn sonst nichts gepasst hat (später Block vor dem Sticker-Rest); lange Fragen bleiben „zu kompliziert“. Im Merkzettel stehen sie als `plauder:<art>` – auf dem Zettel „unklar“ landen sie nicht mehr.
- **Fehler und Wünsche fürs Spiel (`zettel` im Gedächtnis, letzte 200):** „Wolpi, ich habe einen Bug gefunden: …“, „Das Spiel hängt“, „Ich wünsche mir …“, „Feature Request …“ – Wolpi bestätigt lustig und legt den Text (bis 500 Zeichen, Art `bug`/`wunsch`, Zeit, Chat-Art; kein Absender) auf einen Zettel. Lesen: `curl ".../log?k=$REPORT_KEY"` → `zettel`. **Regelmäßig nachsehen und dem Spieler berichten.**
- **Nicht verstanden:** kurzer Satz und drei wechselnde Fragen, die er kann (`vorschlag`, `BEISPIELE`) – auch in der Gruppe, wenn er angesprochen war; im Einzelchat statt der langen Hilfeliste (die gibt es mit `/hilfe`).
- **Gesprächsfaden (`faden:<chat>` im Gedächtnis, `FADEN` = 10 Minuten):** Wolpi merkt sich je Chat, worum es zuletzt ging (Stand oder Bericht, welche Art). Eine Nachfrage ohne Art („Wann war das letzte?“ nach „Gibt es gerade Solo-Partien?“) meint dieselbe Art; nur eine Art („und online?“) nach einem Stand meint wieder den Stand. Gilt nur für Sätze, nicht für Befehle. Nach einer Bestmarke oder einem Tipp bringen „noch eine“, „und sonst?“, „weiter“ die nächste.
- **Merkzettel (Wunsch des Spielers, `notiere`):** Was an Wolpi gerichtet war (Einzelchat, sein Name, Antwort auf ihn, Befehl) und was er daraus gemacht hat, steht im Gedächtnis unter `log` (letzte 300: Zeit `t`, Chat-Art `c` = `p`/`g`, Text `q` bis 300 Zeichen, Aktion `a`); Unverstandenes (`a:'unklar'`) zusätzlich unter `unklar` (letzte 200). **Kein Absender, kein Chat; was in der Gruppe nicht an ihn geht, wird nie aufgehoben** (auch nicht, wenn er mit einem Sticker reagiert). Lesen: `curl "https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev/log?k=$REPORT_KEY"` (`&nur=unklar` nur das Unverstandene). Aus `unklar` entstehen neue Sätze – regelmäßig nachsehen.
- **Testgeräte bleiben draußen** (`EIGENE` in `auswahl.mjs`: Test-iPhone als App und in Safari, Vorschau-Browser des Spielers): nicht in `/analyse`, nicht in der Übersicht, nicht in den Meldungen; Online-Partien nur, wenn alle bekannten Geräte Testgeräte sind. Vorschau-Partien von anderen Geräten erkennt Wolpi nicht.
- **Sticker aus dem Set „Wolpi“ (`sticker.mjs`, `klebe` in `worker.mjs`):**
  - vor seinen eigenen Meldungen (Sticker zuerst, dann der Text, damit die Knöpfe am Bericht bleiben): „Extrablatt!“ vor Neuigkeiten; vor einer Eilmeldung je nach Partie (`stickerEnde`): Niederlage „Oh mei.“, Online-Partie „Gut gespielt!“, ab dem dritten Anlauf „Na endlich!“, im schnellsten Fünftel der bisherigen Siege „Des ging schnell!“, im längsten Fünftel „Ausdauer!“ (`tempo` in `auswahl.mjs`: Maßstab sind die Siege im selben Kapitel, bei weniger als fünf alle derselben Art; ohne fünf Vergleichswerte keins von beiden), sonst „Glückwunsch!“ oder „Eilmeldung!“; vor `/stand` „Wer ist dran?“, wartet jemand über zwei Tage „Wo bleibst du?“, läuft nichts, schläft er; „Zu Diensten!“/„Bin still.“ bei Chiemgaubote an/aus; „Schublade klemmt.“, wenn das Archiv nicht erreichbar ist;
  - auf Wörter im Gruppenchat, auch ohne Ansprache (nur als Admin sieht er sie): Guten Morgen, Gute Nacht, Servus/Hallo zusammen, Pfiat di/bis morgen, Zefix/Mist, Bug/Fehler/geht nicht, Brotzeit/Mahlzeit/Hunger, Prost, „wer spielt mit?“/„neue Partie“ → „Auf geht's!“;
  - angesprochen (Name im Satz, Antwort auf ihn, Einzelchat): Danke → „Gern gschehn!“ oder Bussi, Hallo → „Servus!“, „bist du da?“ → Bin unterwegs/Sauber, Lob, Schimpfen, Feierabend → „Prost!“, sonst „Hä?“, Schulterzucken oder Grübeln.
  - **Sticker nur mit einem kurzen Satz oder ganz allein (Wunsch des Spielers, 12/2026):** Ist die Antwort lang – mehr als zwei Zeilen oder über 160 Zeichen (`zuLang`), also Berichte, Eilmeldungen, Extrablatt, Stand, Bestenliste, Hilfe mit Vorschlag –, kommt kein Sticker. `klebe(env,chat,name,direkt,text)` bekommt dazu den Text mit; die Regeln darüber zu Eilmeldung und Extrablatt gelten deshalb nicht mehr.
  - **Sticker sind ein Höhepunkt, kein Dauerzustand (Wunsch des Spielers, 12/2026 – die frühere Regel „angesprochen immer“ war viel zu viel):** zu Antworten und auf Wörter im Chat höchstens einer je Chat in drei Stunden (`SELTEN`) und auch dann nur gelegentlich (Antworten etwa jede vierte, Wörter im Chat jede zweite Gelegenheit). Verlässlich kommt er nur vor Wolpis eigenen Meldungen (Eilmeldung, Extrablatt) und beim An-/Ausschalten (`'fest'`/`'schalt'`, Bremse eine Viertelstunde). Der Text kommt immer, auch ohne Sticker. `STICKER_IMMER` in den Tests stellt das alte Verhalten her, damit die älteren Tests weiter prüfen können, welcher Sticker zu welchem Anlass gehört.
  - Die Reihenfolge in `STICKER` muss der im Set bei Telegram entsprechen (`sticker-set.py` → `SETS`, dort nur hinten anhängen); die Kennungen holt der Bot über `getStickerSet` und merkt sie sich sechs Stunden.
- Kein „Du bist am Zug“ (alle haben die App) und kein „Jetzt spielen“-Knopf (öffnet nur den Browser, nicht die App) – Entscheidung des Spielers.

## Einrichten und Veröffentlichen

- Workflow `.github/workflows/bot-veroeffentlichen.yml`: Push auf `main` mit Änderungen in `telegram-bot/` → Tests, dann `wrangler deploy` (wrangler aus `heroes-of-chiemgau/server`). Adresse: https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev
- Geheimnisse des Workers bei Cloudflare (Worker → Settings → Variables and Secrets, Typ „Secret“): `TELEGRAM_BOT_TOKEN` und `REPORT_KEY`. Sie bleiben beim Hochladen erhalten. Liegen sie zusätzlich als GitHub-Secrets vor, trägt der Workflow sie ein.
- Einmal `telegram-bot/anmelden.sh` (mit `TELEGRAM_BOT_TOKEN` in der Umgebung): danach schickt Telegram Nachrichten an den Worker. Das Kennwort dafür entsteht aus dem Bot-Schlüssel (`hakenGeheimnis`), ein drittes Geheimnis gibt es nicht. Nach einem neuen Bot-Schlüssel wiederholen.
- Solange ein Webhook angemeldet ist, kann `sticker-set.py` den Besitzer der Sets nicht mehr selbst erkennen (`getUpdates` geht dann nicht) – es braucht `TELEGRAM_OWNER_ID`, siehe „Sticker-Sets“ unten. Der Prüflauf ohne Zusatz geht weiter.
- In Gruppen hört Wolpi nur auf Befehle (`/analyse`), im Einzelchat auch auf „analysiere das letzte Spiel“.

## Wolpi

Der Bot spricht als **Wolpi**, ein Wolpertinger und Bote des Chiemgaus (Entscheidung des Spielers, 12/2026). Bild: `wolpi.jpg` – Hase mit Geweih, Flügeln und großen Schneidezähnen, blaue Postmütze mit goldenem Posthorn, lederne Umhängetasche, in der Pfote eine zusammengerollte Zeitung. Er bringt Neuigkeiten wie ein Zeitungsbote: frech und fröhlich, auf Hochdeutsch.

Ein Telegram-Bot ist ein Konto, das ein Programm steuert. Er wird bei @BotFather angelegt und über einen Schlüssel (Token) bedient. Von allein tut er nichts – jede Funktion unten muss gebaut werden.

## Ideen

| # | Idee | Nutzen | Aufwand | Braucht |
|---|---|---|---|---|
| 1 | **Sticker-Set anlegen** – alle Sticker aus `promo/sticker/` in einem Aufruf | Gruppe bekommt die Sticker mit einem Tipp | erledigt | – |
| 1b | **Spielbericht** – `/analyse` zur letzten beendeten Partie | Gesprächsstoff, Tipps | in Betrieb | – |
| 2 | **„Du bist am Zug“ in die Gruppe** – nach jedem Zugwechsel einer Online-Partie, auf Wunsch mit Sticker `du-bist-dran` | größter Nutzen: die Push-Benachrichtigung kommt am iPhone nur mit installierter App an | mittel | Bot-Dienst, Signal vom Online-Server, Zuordnung Partie → Gruppe |
| 3 | **Ergebnisse melden** – Stadt erobert, Held gefallen, Partie beendet mit Sieger | Gesprächsstoff in der Gruppe | klein, sobald 2 steht | dieselbe Leitung wie 2 |
| 4 | **Updates ankündigen** – neue Changelog-Einträge beim Veröffentlichen, dazu ein Bild (z. B. `promo/zeitung-chiemgauer-bote.jpg`) | Spieler erfahren von Neuem, ohne die App zu öffnen | klein | Schritt im Veröffentlichungs-Workflow |
| 5 | **Befehle** – `/stand` (laufende Partien, wer ist dran), `/link` (Spiel und Vorschau), `/hilfe` | Auskunft ohne App | klein bis mittel | Bot-Dienst |
| 6 | **Knöpfe unter Nachrichten** – „Jetzt spielen“ öffnet direkt die Partie | ein Tipp vom Chat ins Spiel | klein | Bot-Dienst |
| 7 ✔ | **Wochenrückblick** (gebaut 12/2026, ohne Rangliste) – Rangliste, meiste Siege, längste Partie | Spaß | mittel | Auswertung der Berichte (`/reports`) |
| 8 | **Bot mit Stimme** – entschieden: der Bot spricht als Wolpi, der Wolpertinger (siehe oben) | passt zu den Promo-Bildern | nur Texte | – |
| 9 | **Spiel als Mini-App in Telegram** | Spiel öffnet sich im Chat | groß | läuft unter eigener Umgebung, also **eigene Spielstände** – eher nicht |
| 10 | **Neue Sticker nachschieben** – `sticker-set.py abgleichen` | Set wächst mit | erledigt (12/2026: 15 Monster angehängt, Set „Wolpi“ angelegt und um 14 Sticker von der Wunschliste des Bots erweitert) | Schlüssel, Nutzerkennung des Besitzers |
| 11 | **Weitere Ideen (12/2026 vorgeschlagen, noch nicht beauftragt):** Rangliste („wer führt?“), Rekorde je Kapitel/Karte, Vergleich zweier Partien, Glückwunsch zu Meilensteinen, wechselnde Überschriften bei Stand und Eilmeldung. | Spaß | klein bis mittel | Berichte (`/reports`) |

Vorschlag für die Reihenfolge: 1 → 4 und 5 (Bot-Dienst steht, noch ohne Eingriff am Spiel) → 2 → 3.

## Aufbau (Vorschlag): eigener Dienst, lose gekoppelt

Der Bot wird ein **eigener Cloudflare Worker** (Arbeitsname `heroes-of-chiemgau-bot`) mit eigener `wrangler.toml` in diesem Ordner – getrennt vom Online-Server `heroes-of-chiemgau` (`heroes-of-chiemgau/server/`). Fällt der Bot aus oder wird er gelöscht, merkt das Spiel nichts.

```
Telegram  ──(Webhook: Befehle, Knöpfe)──▶  Bot-Worker  ──(sendMessage, sendSticker)──▶  Telegram-Gruppe
                                               ▲
Online-Server ──(kurze Meldung „Zugwechsel“)───┘
Veröffentlichungs-Workflow ──(„neue Version“)──┘
```

**Verbindung Spiel → Bot, zwei Möglichkeiten:**

- **A – Der Online-Server meldet sich (empfohlen).** An der Stelle, an der er heute schon die Push-Nachricht „Du bist dran“ verschickt (`GameDO.notify` in `server/worker.js`), schickt er zusätzlich eine kurze Meldung an eine Adresse des Bots: Partie, wer ist dran, was ist passiert. Die Adresse steht als Geheimnis am Server (Arbeitsname `BOT_HOOK`); fehlt sie, passiert nichts. Der Bot bekommt keinen Spielstand und keinen Zugang zum Server. Eingriff am Spiel: wenige Zeilen, rückwärtsverträglich, mit Test in `tests/server.js`.
- **B – Der Bot fragt nach.** Der Bot schaut regelmäßig per Zeitplan beim Online-Server nach. Kein Eingriff am Server, dafür Verzögerung, mehr Abfragen, und der Bot bräuchte einen Leseschlüssel.

**Zuordnung Partie → Gruppe:** Online-Partien können auch Fremde spielen. Der Bot postet deshalb nur für Partien, die jemand in der Gruppe ausdrücklich anmeldet (Arbeitsname `/folgen <Partie-Code>`), und merkt sich Partie → Gruppe in einem eigenen kleinen Speicher. Wer in Telegram welcher Held ist, weiß der Bot nicht; er nennt den Helden beim Namen.

**Schlüssel:** Bot-Token und das gemeinsame Geheimnis für die Meldungen liegen nur als Geheimnisse bei Cloudflare bzw. in den GitHub-Secrets – nie im Repo, nie im Chat. Der Spieler trägt sie selbst ein.

**Veröffentlichen:** eigener Workflow, der nur bei Änderungen in `telegram-bot/` auf `main` läuft (wie `server-veroeffentlichen.yml` für den Online-Server). Bis dahin von Hand.

## Sticker-Sets (`sticker-set.py`)

Zwei Sets, beide gehören dem Spieler; Sticker, Reihenfolge und Emojis stehen oben im Skript (`SETS`), die Bilder in `promo/sticker/`:

| Set | Link | Ordner | Stand 12/2026 |
|---|---|---|---|
| Heroes of Chiemgau (Helden, Einheiten, Monster) | https://t.me/addstickers/heroes_of_chiemgau_by_ChiemgauerBoteBot | `promo/sticker/` | vollständig bei Telegram (30), über die Schnittstelle nachgeprüft |
| Wolpi (der Bote, mit und ohne Text) | https://t.me/addstickers/wolpi_by_ChiemgauerBoteBot | `promo/sticker/wolpi/` | vollständig bei Telegram (36), über die Schnittstelle nachgeprüft; Position 23–36 = Wunschliste des Bots (12/2026), in `sticker.mjs` noch einzutragen |

- `python3 telegram-bot/sticker-set.py` prüft nur: Bot erreichbar, Dateien vollständig, wie viele Sticker je Set bei Telegram liegen. Ändert nichts.
- `python3 telegram-bot/sticker-set.py abgleichen` legt fehlende Sets an und hängt fehlende Sticker hinten an. Es vergleicht allein die Anzahl – **in den Listen neue Sticker nur hinten anhängen**, nie umsortieren oder mittendrin einfügen. Löschen und Umsortieren geht in Telegram selbst über @Stickers.
- Braucht `requests`, `TELEGRAM_BOT_TOKEN` und die **Nutzerkennung des Besitzers** (eine Zahl): Telegram verlangt sie bei jedem neuen Set und jedem neuen Sticker. Das Skript nimmt sie aus `TELEGRAM_OWNER_ID`; fehlt die, sucht es sie in den letzten Nachrichten an den Bot (`getUpdates`) – das geht nur, solange kein Webhook angemeldet ist, also seit dem Start des Bot-Dienstes nicht mehr.
- **Woher die Kennung nehmen:** Der Spieler hat sie 12/2026 selbst nachgesehen (Telegram zeigt sie nicht an; er hat dafür @userinfobot gefragt) und im Chat genannt. Sie steht absichtlich nicht im Repo. Für das nächste Mal: den Spieler danach fragen oder ihn bitten, sie als `TELEGRAM_OWNER_ID` in der Cloud-Umgebung abzulegen. Den Webhook dafür abzumelden wollte er nicht. Sauberer auf Dauer: Wolpi nennt dem Besitzer die Kennung auf Nachfrage selbst.

### Sticker aktualisieren – so geht es ab 12/2026

**Neue Sticker dazu (der Normalfall):**

1. **Malen lassen** (Codex), je Sticker ein quadratisches Bild mit Vorlage aus dem Spiel; Vorgaben in `promo/README.md` → „Sticker“ → „Neue Sticker“. Für Wolpi immer das Profilbild `promo/telegram-bot-profilbild.jpg` als Vorlage mitgeben (Briefträgermütze, Taschenriemen). Mit Text oder ohne – beides ist erprobt.
2. **Freistellen:** `python3 promo/sticker/freistellen.py <codex-bild.png> promo/sticker/<name>.png`, für Wolpi nach `promo/sticker/wolpi/<name>.png`. Dateiname klein, ohne Umlaute, mit Bindestrich. Ergebnis ansehen: Schrift fehlerfrei, kein Farbsaum, längere Seite 512 px, unter 500 KB.
3. **Eintragen:** in `sticker-set.py` in der Liste des Sets (`SETS`) **hinten** anhängen, mit ein bis zwei Emojis, über die man den Sticker in Telegram findet.
4. **Prüfen:** `python3 telegram-bot/sticker-set.py` – zeigt je Set „bei Telegram: n, Liste: m“ und meldet fehlende Dateien. Ändert nichts.
5. **Dem Spieler zeigen und freigeben lassen** (Übersichtsbogen, siehe 7) – erst dann hochladen.
6. **Hochladen:** `TELEGRAM_OWNER_ID=<Kennung> python3 telegram-bot/sticker-set.py abgleichen`. Danach noch einmal Schritt 4: beide Zahlen müssen gleich sein.
7. **Übersicht und Doku:** `python3 telegram-bot/sticker-set.py uebersicht` baut je Set `uebersicht.jpg` neu; die Tabellen in `promo/README.md` ergänzen; committen und nach Freigabe auf `develop` pushen. Auf `develop` löst das nichts aus; kommt es später nach `main`, läuft wegen `telegram-bot/` der Workflow „Bot veröffentlichen“ (lädt den unveränderten Bot neu hoch, harmlos).

Wer ein Set schon hinzugefügt hat, bekommt neue Sticker darin von selbst (kann einige Minuten dauern). Nur ein neues Set muss jeder einmal über seinen Link hinzufügen.

**Neues Set:** in `SETS` einen Eintrag ergänzen (Kurzname, Titel, Unterordner von `promo/sticker/`, Liste) – `abgleichen` legt es an. Der Link heißt `https://t.me/addstickers/<kurzname>_by_ChiemgauerBoteBot`; der Kurzname ist danach fest.

**Ersetzen, löschen, umsortieren:** kann das Skript absichtlich nicht (es zählt nur). Das macht der Besitzer in Telegram beim Bot @Stickers (`/replacesticker`, `/delsticker`, `/ordersticker`) oder man baut es über die Schnittstelle (`replaceStickerInSet`, `deleteStickerFromSet`, `setStickerPositionInSet`) – Befehle und Methoden aus dem Gedächtnis, vor Gebrauch nachlesen. **Danach die Liste in `SETS` an Telegram angleichen** (gleiche Anzahl, gleiche Reihenfolge), sonst hängt der nächste Abgleich falsch an oder bricht ab. Ein ersetztes Bild unter gleichem Namen im Repo ablegen.

**Grenzen:** höchstens 120 Sticker je Set, je Sticker 1–20 Emojis, PNG oder WebP mit einer Seite genau 512 px.

So wurde das erste Set angelegt (vor dem Bot-Dienst): Bot bei @BotFather anlegen, ihm „Start“ schicken, Schlüssel als `TELEGRAM_BOT_TOKEN` in die Cloud-Umgebung, Skript ausführen.

## Was Telegram vorgibt

Nachgelesen (12/2026, core.telegram.org):
- Statische Sticker: PNG oder WebP, eine Seite genau 512 px, die andere höchstens 512; beim Import höchstens 512 KB.
- `createNewStickerSet` nimmt 1–50 Sticker auf einmal; der Name des Sets muss auf `_by_<botname>` enden; je Sticker 1–20 Emojis. Ein Set fasst höchstens 120 Sticker.
- Ein ZIP nimmt Telegram nirgends an, weder @Stickers noch der Editor in der App.
- Jeder kann ein Set übernehmen, indem er einen Sticker daraus antippt und „Hinzufügen“ wählt.

Aus dem Gedächtnis, vor dem Bauen nachlesen:
- In Gruppen sieht ein Bot standardmäßig nur Befehle und Antworten an ihn, nicht den ganzen Chat.
- Einzelnen Personen kann er nur schreiben, wenn sie ihn selbst gestartet haben.
- Es gibt Obergrenzen, wie viele Nachrichten ein Bot je Minute in eine Gruppe schicken darf – bei vielen Zügen Meldungen bündeln.

## Offen (entscheidet der Spieler)

- In welche Gruppe(n) er postet, und ob jede Partie einzeln angemeldet wird.
- Welche Ereignisse gemeldet werden (nur „du bist dran“ oder auch Eroberungen und Kämpfe) – und wie viel davon Mitspielern etwas verrät, das sie im Spiel nicht sehen würden.
