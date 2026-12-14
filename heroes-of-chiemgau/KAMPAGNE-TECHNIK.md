# Kampagne – technischer Umsetzungsplan

Gehört zu `KAMPAGNE.md` („Die Maibäume des Schicksals“, Anforderungen F01–F19). Dort stehen Geschichte, Dialoge und Wünsche; hier steht, wie das in `index.html` gebaut wird, was der Code heute schon kann und was vorher entschieden oder gemessen werden muss. Stand 12/2026, geprüft am Code von `develop` (a10fafc). Noch nichts davon ist gebaut. Die Entscheidungen des Spielers vom 03.12.2026 stehen in Abschnitt 6 und sind in den Plan eingearbeitet.

## 1. Ergebnis der Prüfung in Kürze

- **Speicherplatz ist kein Hindernis für die Kampagne.** Der Kampagnenstand selbst braucht nur wenige KB. Eng ist höchstens der Platz, den die normalen Spielstände schon heute belegen (Abschnitt 3) – das muss einmal am iPhone gemessen werden.
- **Die Karte ist heute nicht „bestehend“, sondern wird bei jedem Start neu gewürfelt** (Geländerauschen, Sägewerke, Monster, sogar die Maibäume verschieben sich um ein bis drei Felder). Für handgebaute Missionen braucht es eine feste Zufallssaat je Mission. Das ist die wichtigste technische Voraussetzung.
- **Drei Regeln des Spiels berühren den Plan:** besiegte Helden fliehen in die Taverne und werden neu angeheuert (Wächter kämen zurück – Ausnahme nötig), das Spiel endet, sobald nur noch ein Team lebt (Kapitel I endet anders – Ausnahme nötig), und der Sieger erbeutet die Hälfte der Artefakte. Letzteres gilt nach Entscheidung des Spielers auch für die Glückswipfel und braucht deshalb eine Zusatzregel, damit Kapitel IV lösbar bleibt (4.3).
- **Vieles ist schon da:** alle Porträts, die drei Maibäume, Kloster Seeon, Gipfelkreuz Hochfelln, Amulett des Magus, Glück als Fähigkeit, Dialoge als Promise (`ask`), Kamera (`centerOn`), mehrere Helden und Städte verschiedener Fraktionen je Spieler, genau 12 Städte auf der großen Karte (5 + 7 fürs Finale).

## 2. Was der Code heute kann – und was fehlt

| Thema | Stand im Code | Folge für die Kampagne |
|---|---|---|
| Karte erzeugen | `genWorld` nutzt überall `Math.random`; kein Seed | Seed einführen (4.2) |
| Orte der Geschichte | Maibaum Amerang ≈ (20,25), Eggstätt ≈ (26,46), Chieming ≈ (41,37), Kloster Seeon ≈ (31,28), Gipfelkreuz Hochfelln ≈ (45,52) – je Erzeugung ±1–3 Felder | mit Seed fest; Missionen sprechen Orte über den Namen an, nicht über Koordinaten |
| Städte große Karte | Wasserburg (15,19), Gars (25,10), Trostberg (41,22), Burghausen (65,8), Prien (23,41), Rosenheim (9,42), Traunstein (49,41), Ruhpolding (49,56), Kufstein, Walchsee, Bad Reichenhall, Salzburg | 12 Städte: Finale 5 + 7 geht auf. Amerang, Eggstätt, Chieming, Seeon sind keine Städte, nur Orte |
| Sägewerke | zufällig verteilt (je Lauf andere Stellen) | in Kapitel I von der Mission fest gesetzt |
| Startaufbau | `genWorld` vergibt Startstädte nach Teams aus festen Listen, je Spieler ein Held in der Hauptstadt | eigener Missionsaufbau nach der Erzeugung (4.3) |
| Helden | `makeHero(…,want)` baut benannte Helden; Werte = Grundwerte + Eigenheiten + Aufstiege | Entwicklung als absolute Werte speichern und setzen |
| Besiegte Helden | fliehen in `P.tav`, KI heuert sie wieder an (`rehireHero`) | Wächter (`h.stay`) verschwinden endgültig |
| Artefakt-Beute | Sieger nimmt die Hälfte, zufällig (Kampfende, Zeile ~1836); der Rest geht mit dem Verlierer in die Taverne | gilt auch für die Wipfel (Entscheidung 1); Zusatzregel für Wipfel in der Taverne (4.3) |
| Zufällige Artefakte | `Object.keys(ART)` in `genWorld` | Quest-Artefakte mit Kennzeichen `q` ausschließen |
| Glück | Fähigkeit `glueck` Stufe 1–3 (Grundlagen, Fortgeschritten, Experte), Deckel +3, Glückstreffer mit Chance Glück/16 | „meisterhaft“ = Experte (Stufe 3, 19 % doppelter Schaden); keine neue Mechanik nötig |
| Stufenaufstieg | `gainXp` ohne Grenze | Grenze einbauen (4.6) |
| Heldenzahl | Mensch höchstens 5 (`A.hire`) | passt genau zum Finale (5 Freunde, Wiederanheuern möglich) |
| Taverne | bietet Helden aus `G.names`/`DEF_NAMES` an | Figuren der Geschichte aus den Angeboten nehmen |
| Spielende | `checkEnd`: ein Team übrig → `showEnd` | Kampagnen-Zweig für eigene Sieg-/Niederlagebedingungen |
| Dialoge | `ask(titel,text,knöpfe,bild)`, mittig, dunkler Hintergrund | eigener Dialog unten am Rand mit Porträt (4.4) |
| Verbündete Stadt betreten | Meldung „gehört deinem Verbündeten“, sonst Angriff | Trostberg in Kapitel III braucht eine ruhende verbündete Partei |
| KI | je Spieler `aiTurn`; Einkommen über `AIF(p)`, auf `hh` Zuschlag bei wenigen Spielern (`bigBoost`) | Schalter `P.idle` (Partei tut nichts), `h.stay` (Held bleibt stehen), Einkommen je Mission einstellbar |
| Speichern | `kk_auto` + 5 Plätze, jeweils der ganze `G` als JSON | Kampagnenmission speichert sich von selbst mit (`G.camp`) |
| Online | eigener Zweig mit Server-Prüfung | Kampagne nur offline, Online-Code bleibt unberührt |
| Berichte | `autoReport` schickt Start/Speichern/Ende | Kapitel in die Meta-Daten, damit sich Verläufe auswerten lassen |

## 3. Speicherplatz

**Gemessen** (Chromium, große Karte, 6 Spieler, Rückblick und Kampfprotokoll an):

| Tag | Spielstand | davon |
|---|---|---|
| 1 | 176 KB | Nebel 81, Gelände 55, Objekte 28 |
| 15 | 186 KB | dazu Rückblick 5, Kampfprotokoll 5 |
| 19 | 189 KB | Zuwachs etwa 0,7 KB je Tag |

Hochgerechnet (nicht gemessen) sind das an Tag 90 etwa 240 KB. Drei Viertel eines Spielstands sind Nebel und Gelände.

**Was heute schon im Speicher liegen kann** (rechnerisch, große Karte): Autosave + letzter Stand (`kk_last`) + 5 Plätze + bis zu 3 wartende Berichte (`kk_repq`, je ein ganzer Stand) = bis zu 10 Stände ≈ 1,9 MB, dazu je laufendem Online-Spiel einer. Chromium erlaubt gemessen 5,2 Mio. Zeichen. **Für Safari am iPhone ist die Grenze hier nicht messbar**; üblich sind 5 MB je Adresse, und falls das in Bytes zu zwei Bytes je Zeichen zählt, wären es nur etwa 2,5 Mio. Zeichen – dann ist schon das heutige Spiel mit fünf vollen Plätzen nahe an der Grenze. Der Code fängt das ab (Autosave opfert die wartenden Berichte, „Kein Platz mehr auf dem Gerät“ beim Speichern).

**Bedarf der Kampagne:**

| Was | Schlüssel | Größe |
|---|---|---|
| Fortschritt je Kampagne: erledigte Missionen + Entwicklung der Helden | `kk_camp` (ein Eintrag, je Kampagne ein Unterobjekt) | unter 3 KB je Kampagne (je Held etwa 250 Zeichen) |
| Laufende Mission, eine je Kampagne | `kk_cs_<kampagne>`, kompakt (siehe unten); dazu wie bisher `kk_auto` und die 5 Plätze | kompakt geschätzt 15–25 KB (Kapitel I–IV) bzw. etwa 60 KB (Finale) statt 40–70 bzw. 190 KB |
| „Mission neu starten“ | nichts | Mission wird aus Seed + gespeicherter Entwicklung neu aufgebaut, kein Abbild nötig (ein Abbild würde 190 KB kosten) |

**Mehrere Kampagnen (Wunsch des Spielers, 03.12.2026):** Später wird es mehrere Kampagnen geben. Je Kampagne müssen mindestens der Fortschritt und ein Spielstand der laufenden Mission sicher erhalten bleiben – unabhängig vom Autosave, der beim nächsten freien Spiel überschrieben wird. Bei Safari (Emojis im Stand, 2 Bytes je Zeichen) kostet heute ein Stand der großen Karte etwa 0,4 MB; zu den bis zu 10 Ständen, die heute schon liegen können, wären drei Kampagnen-Stände in voller Größe zu viel. Deshalb wird der Kampagnen-Stand kompakt gespeichert, was nur die Kampagne betrifft und die bestehenden Ladewege nicht anfasst:
- **Gelände nicht speichern:** Es entsteht aus Saat und Ausschnitt jedes Mal gleich und ändert sich im Spiel nicht – beim Laden neu erzeugen (spart etwa 30 %; der Fingerabdruck-Test sichert ab, dass es gleich bleibt). Ebenso `labels`.
- **Nebel als Bitfolge** (ein Zeichen je 6 Felder statt „0,“/„1,“ je Feld; spart den größten Brocken, 81 von 176 KB auf der großen Karte).
- **Nur Latin-1-Zeichen schreiben** (andere als `\uXXXX`), damit Safari 1 Byte je Zeichen zählt.
- **Vorrang beim Platz:** Ist der Speicher voll, werden zuerst `kk_repq`, dann `kk_last` geopfert; Fortschritt und Kampagnen-Stände nie stillschweigend.
- Reicht das eines Tages nicht (viele Kampagnen, mehr Plätze), ist der nächste Schritt IndexedDB für die großen Stände – mehr Platz, aber nicht sofort lesbar (Hauptmenü, Autosave beim Verlassen der App müssten umgebaut werden).

**Entscheidungen dazu:**

1. `kk_camp` ist der wertvollste Eintrag (Wochen an Fortschritt). Schreiben mit Rückfall: schlägt es fehl, erst `kk_repq`, dann `kk_last` löschen und erneut schreiben. Nie zusammen mit einem großen Stand in einem Eintrag.
2. Jeder Spielstand einer Mission trägt die Entwicklung, mit der die Mission begann, selbst in sich (`G.camp.in`, wenige hundert Zeichen). So bleibt ein alter Spielstand auch dann stimmig, wenn der Fortschritt inzwischen weiter ist.
3. Entwicklung wird je Held abgelegt, nicht aufaddiert: Juli aus Kapitel I, Arne aus II, Stefan aus III, Abt aus IV. Wer ein Kapitel wiederholt, überschreibt den Eintrag. Damit gibt es keine mehrfach aufaddierten Vorteile (F18).
4. **Risiko außerhalb der Größe:** Safari löscht den Speicher einer Seite, die sieben Tage nicht besucht wurde, wenn sie nicht auf dem Home-Bildschirm installiert ist. Das trifft heute schon die Spielstände, bei der Kampagne täte es mehr weh. Vorschlag: den Fortschritt bei jedem Missionsabschluss still mit dem Bericht an den Server schicken (gleicher Weg wie `kind:'save'`), dann lässt er sich im Notfall von Hand zurückholen. Getrennte Adressen (pages.dev, github.io, Vorschau) haben getrennte Fortschritte.
5. **Optional, eigenes Paket:** Gelände und Nebel beim Speichern packen (ein Zeichen je Feld statt Wort bzw. Zahl mit Komma). Geschätzt wird ein Stand dadurch etwa halb so groß, mit Lauflängen noch kleiner. Nützt allen Spielständen und dem Datenverkehr, berührt aber jeden Ladeweg (Autosave, Plätze, Berichte, Fehlersuche). Für die Kampagne nicht nötig – nur angehen, wenn die Messung am iPhone es verlangt.

**Etappe 0, Stand 03.12.2026:**

- Ein iPhone oder ein Simulator stand nicht zur Verfügung (in der Cloud-Umgebung gibt es nur Chromium). Stattdessen im WebKit-Quelltext nachgelesen (`LocalStorageManager.cpp`, `SQLiteStorageArea.cpp`, `WTFString.h`): Die Grenze ist `5 * MB` **in Bytes**, gezählt werden Schlüssel und Wert. Ein Text nur aus Latin-1-Zeichen (dazu gehören ä, ö, ü, ß) kostet 1 Byte je Zeichen, ein Text mit irgendeinem anderen Zeichen 2 Bytes je Zeichen.
- Unsere Spielstände enthalten solche Zeichen (Emojis in den Eigenheiten der Helden, z. B. „🧔 Bart“; ein Test hält das fest). Nach dem Quelltext fasst Safari damit nur etwa **2,6 Mio. Zeichen** Spielstände – die vorsichtige Annahme aus der Rechnung oben trifft also vermutlich zu. Am Gerät bestätigt ist das nicht.
- **Billige Verdopplung, falls nötig:** Beim Speichern alle Zeichen außerhalb von Latin-1 als `\uXXXX` schreiben (`JSON.parse` liest das unverändert zurück, die Ladewege bleiben gleich). Dann zählte Safari 1 Byte je Zeichen. Erst bauen, wenn eine Messung am Gerät den Effekt zeigt.
- **Messknopf gebaut:** Einstellungen → „Speicherplatz messen“ (`storeProbe`, `A.storeTest`). Füllt den Speicher mit Probe-Einträgen `kk_qt_<n>` bis zum Fehler, einmal mit und einmal ohne Sonderzeichen, löscht sie wieder, zeigt Belegung und freien Platz und schickt das Ergebnis still als Bericht `kind:'quota'` (`meta.ls`: `u` belegt, `f` frei mit Sonderzeichen, `f8` frei ohne, `g` Aufteilung, `w` Spielstand enthält Sonderzeichen). Auslesen: `curl ".../reports?k=$REPORT_KEY"` und nach `kind:'quota'` mit `dev:'ios'` filtern. Chromium: 5,0 MB in beiden Durchgängen.
- **Für die Kampagne ist die Messung nicht mehr blockierend:** Der Fortschritt braucht unter 3 KB und wird mit Rückfall geschrieben (Entscheidung 1 oben). Die Gerätemessung entscheidet nur noch, ob das Packen (Punkt 5) oder die Latin-1-Schreibweise sich lohnt. Sie kommt von selbst herein, sobald jemand mit iPhone oder Mac-Safari den Knopf antippt.

## 4. Bauweise

### 4.1 Daten und Zustand

- **`CAMP`** (neue Tabelle im Abschnitt „Daten“): je Kampagne Name, Beschreibung, Bild und die Missionen. Je Mission: `seed`, Ausschnitt `rect`, Parteien, Städte (Besitzer, Fraktion, Ausbau, Garnison), Helden (Name, Ort, Armee, Vorgaben), Wächter, Orte mit Zustand, zusätzliche Objekte, Startmittel, Stufengrenze, Zeitlimit, Ziele, Auslöser mit Dialogen. Alle Texte stehen nur hier, nicht im Spielstand.
- **`G.camp`** (im Spielstand): `{c, m, in, goal, done, fired, vars}` – Kampagne, Mission, übernommene Entwicklung, aktuelles Ziel, erfüllte Teilziele, ausgelöste Ereignisse, Zähler (z. B. Tag des Bannerfunds). Nur Nummern und Kennungen, geschätzt unter 1 KB.
- **`kk_camp`** (localStorage): `{v:1, maibaum:{done:[…], dev:{Juli:{level,xp,att,def,pow,know,sk,spells,arts}, …}}}`.
- Alle neuen Funktionen heißen `camp…` (alle Funktionen sind global, Namen müssen eindeutig sein). Kampagne nur offline; `sanitizeState` und der Server bleiben unberührt.

### 4.2 Feste Karte: Seed und Ausschnitt (F02)

- `campSeeded(seed, fn)`: ersetzt `Math.random` für die Dauer von `genWorld` durch einen kleinen Zufallsgenerator mit Saat (`genWorld` läuft synchron, danach wird zurückgestellt). Gleiche Saat = gleiche Karte.
- **Folge:** Jede Änderung an `genWorld`, `terrChiemgau` oder `landmarksCG` (auch eine Balance-Änderung der freien Karte) verschiebt die Kampagnenkarten. Ein Test hält je Mission einen Fingerabdruck fest (Gelände-Prüfsumme und Lage der Missionsorte); schlägt er an, wird die Mission bewusst neu geprüft. Sollte das zu oft stören, lässt sich die Karte später als feste Datei einfrieren.
- `campCrop(x0,y0,w,h)` nach der Erzeugung: Gelände, Nebel, Objekte, Beschriftungen und Helden auf das Rechteck zuschneiden und verschieben, Fähren ohne Gegenstück entfernen, danach `fixReach()` (bindet Abgeschnittenes an). `G.W`/`G.H` schrumpfen wirklich – keine unsichtbaren Mauern, Kamera, Rückblick und Ebenen-Zwischenspeicher rechnen ohnehin mit `G.W`/`G.H`.
- `G.map` bleibt `'hh'` (Texturen, Kampfhintergründe). Zur Laufzeit hängen daran nur `bigBoost` und `aiHeroCap`; beides stellt die Mission selbst ein.

Ausschnitte (Kachelkoordinaten der großen Karte; mit dem Spieler am Kartenbild abgestimmt, gelten als Ausgangspunkt – beim Bau jeder Mission wird mit der Saat fein nachgeschoben und ein Bild zur Freigabe gezeigt):

| Kapitel | Rechteck x / y | Größe | Enthält |
|---|---|---|---|
| I | 10–47 / 13–33 | 38×21 | Wasserburg, Amerang, Kloster Seeon, Trostberg (Heinz, neben seiner Höhlenburg Stein). Oben und links gekürzt; Gars liegt außerhalb (Stefans Festung soll nicht schon hier erobert werden) |
| II | 20–70 / 3–40 | 51×38 | Burghausen, Gars, Trostberg, Chieming; Traunstein knapp außerhalb |
| III | 10–46 / 5–31 | 37×27 | Gars (neutral, Horde, leer; erst ab Tag 8 Truppen und Helden anheuerbar), Wasserburg (neutral, Königreich, Garnison ×1,3), Trostberg. Stefan startet oben links neben Gars am Westufer, zieht am Inn entlang nach Süden an Wasserburg vorbei zum Versteck und dann nach Osten nach Trostberg |
| IV | 11–54 / 14–55 | 44×42 | Wasserburg, Traunstein, Prien, Trostberg, drei Maibäume, Seeon, Hochfelln; Rosenheim und Ruhpolding außerhalb |
| V | ganze Karte | 86×80 | alle 12 Städte |

### 4.3 Missionsaufbau (F03, F12, F13, F15, F16, F17)

Ablauf von `campStart(c,m)`: Welt mit Saat erzeugen → zuschneiden → `campSetup` → `G.camp` anlegen → `startTurn` → Auslöser „Missionsbeginn“.

- `genWorld` bekommt nur eine kleine Erweiterung: ein Platz darf seine Startstadt nennen (`slot.town`), damit Wächterstärken und Minen zur Mission passen. Alles Weitere macht `campSetup` danach: Parteien, Stadtbesitz und Fraktion (Garnison und Verfügbarkeit neu aufbauen wie in `applyPick`), Helden setzen, Armeen, Startmittel, zusätzliche Objekte (Sägewerke, Versteck), Orte kennzeichnen.
- **Entwicklung übernehmen** (`campDevApply`): Stufe, Erfahrung, vier Grundwerte, Fähigkeiten, Zauber, ausdrücklich genannte Artefakte – als absolute Werte, auch für KI-Helden (Juli in IV). Danach die Vorgabe der Mission (Abt: Glück mindestens Stufe 2 in IV, Stufe 3 in V).
- **Ruhende Partei** `P.idle`: `aiTurn` überspringt sie (David in Trostberg, Kapitel III). Ihre Stadt lässt sich betreten, aber nicht angreifen und nicht nutzen.
- **Wasserburg in Kapitel III** ist neutral und damit eroberbar. Vorgabe „kurze Mission ohne Wiederaufbau“: die Garnison so stark setzen (Festung), dass Stefans kleine Armee sie nicht nimmt – beim Bau der Mission mit dem Spieler klären, ob die Eroberung als Bonus möglich sein soll.
- **Wächter** `h.stay`: `aiHeroTurn` überspringt sie, sie fliehen und kapitulieren nicht, nach der Niederlage kommen sie nicht in die Taverne. Sie gehören einer vorhandenen Partei (Julebär zu Julis Partei in IV).
- **Quest-Artefakte**: drei Einträge in `ART` mit `q:1`, ohne Werte. Nicht zufällig auf der Karte. Den Wipfel gibt der Maibaum beim Besuch, sobald der Wächter besiegt ist; steht der Wächter noch, löst der Besuch Dialog und Kampf aus.
- **Wipfel sind erbeutbar wie jedes Artefakt** (Entscheidung 1): Verliert der Abt gegen einen Helden, nimmt der Sieger zufällig die Hälfte seiner Artefakte, Wipfel eingeschlossen. Gegen Garnisonen und Kreaturen gibt es wie bisher keine Beute. Damit die Mission lösbar bleibt, braucht es eine Zusatzregel, denn ein Wipfel bei einem Helden in der Taverne wäre unerreichbar: **Wird ein Computer-Held besiegt, gehen alle seine Wipfel an den Sieger** (nicht nur die Hälfte, keiner wandert in die Taverne). Die Zielanzeige nennt, welcher Held gerade welchen Wipfel trägt, und der Träger ist auf der Karte auch im Nebel markiert – sonst sucht der Spieler bei 21 Tagen blind. Das Amulett des Magus (Kapitel III) ist das vorhandene Artefakt, als bewachtes Objekt von der Mission gesetzt.
- **Ortszustände**: Maibaum mit `o.img` (alter Baum, leerer Ständer – der Bildwechsel über `o.img` existiert schon bei den Wasserburg-Wahrzeichen) und `o.off` (kein Glücksbonus). Zustand steht beim Missionsstart fest; ein Wechsel im Spiel (I.4) setzt `layer=null`.
- **Taverne**: Figuren der Geschichte tauchen in keinem Angebot auf (`hirePool`, `tavOffer`).

### 4.4 Dialog und Kamera (F07, F08)

- `campSay(schritte)`: je Schritt Sprecher, Text, optional Kameraziel. Eigenes Fenster am unteren Rand ohne Abdunkeln, damit die Karte sichtbar bleibt; Porträt über `heroIcon`/`iconHtml('h_…')`, Nebenfiguren (Kundschafter, Goblin, Habertreiber) mit ihrem Einheitenbild, Erzähler ohne Bild, Briefe mit eigener Aufmachung. Ein Knopf „Weiter“. Baut auf `modal()` auf, damit Emoji-Ersatz und Zurück-Taste wie gewohnt arbeiten.
- Kamera: `centerOn` auf den sprechenden eigenen Helden oder das genannte Ziel (Held, Stadt, Ort). Liegt das Ziel im Nebel, deckt der Schritt einen kleinen Umkreis auf, sonst sähe man nur Schwarz.
- In Simulation und Tests (`UI.sim`, `UI.autoplay`) läuft der Dialog sofort durch, wie `ask`.

### 4.5 Auslöser, Ziele, Sieg und Niederlage (F04–F06, F09, F14, F19)

Eine Funktion `campEv(art, daten)` prüft die Auslöser der Mission (einmalig, mit Bedingungen) und führt Folgen aus: Dialog, nächstes Ziel, Artefakt geben, Sieg, Niederlage. Aufgerufen wird sie an wenigen Stellen:

| Ereignis | Stelle im Code |
|---|---|
| Missionsbeginn, Tagesbeginn, Zeitlimit | `startTurn` (im `go`) |
| Ort besucht (auch mit Rohstoff- oder Artefaktprüfung) | Anfang von `interact` |
| Artefakt aufgenommen | `interact`, Fall `art` |
| Stadt erobert | `townAssault` nach dem Besitzerwechsel |
| verbündete Stadt betreten (Trostberg) | `interact`, Fall `town` |
| Begegnung mit Wächter vor dem Kampf | vor dem Heldenkampf |
| Held besiegt | Kampfende (dort auch die Ausnahmen für Wächter und Quest-Artefakte) |
| Spielende | `checkEnd` und `showEnd` mit Kampagnen-Zweig |

- `checkEnd` in der Kampagne: Die Mission endet nur dann durch „ein Team übrig“, wenn das ihr Ziel ist (Finale). Sonst läuft sie weiter, auch wenn der Gegner schon ausgeschieden ist. Die reguläre Niederlage (keine Helden, keine Städte) bleibt; dazu Zeitlimit.
- `campEnd(sieg)`: Abschlussdialog, Entwicklung nach `kk_camp`, nächste Mission freischalten, Bericht schicken, dann Abschlussbild mit „Nächste Mission“, „Mission wiederholen“, „Hauptmenü“. Nach dem Finale der Epilog.
- **Zielanzeige (F05):** aktuelles Ziel und verbleibende Tage dauerhaft in der Statuszeile, alle Ziele mit Haken im Seitenmenü.

### 4.6 Stufengrenze (F11)

In `gainXp`: ab der Grenze der Mission kein Aufstieg mehr, Erfahrung bleibt knapp unter der nächsten Stufe stehen (Vorschlag – sonst gäbe es in der Folgemission mehrere Aufstiege auf einmal). Anzeige in der Heldeninfo.

### 4.7 Menü und Speichern (F01, F18)

- **Sichtbarkeit:** Bis 06.12.2026 nur auf der Vorschau; seitdem veröffentlicht, Knopf „Kampagne“ im Hauptmenü auf allen Adressen. Nur der Knopf „Speicherplatz messen“ bleibt hinter `isPreview()`.
- Hauptmenü: Knopf „Kampagne“ → Kampagnenseite (Bild, Beschreibung, Missionen mit Haken oder Schloss) → Missionsbeschreibung → Start. Dazu „Mission neu starten“ im Seitenmenü und „Kampagne neu beginnen“ mit Rückfrage.
- Speichern und Laden bleiben wie sie sind; die Kurzinfo eines Platzes zeigt zusätzlich das Kapitel. Autosave und „Weiterspielen“ arbeiten unverändert. Wie bei jedem neuen Spiel ersetzt der Start einer Mission den Autosave eines laufenden freien Spiels.

## 5. Reihenfolge

Jede Etappe wird auf dem Sitzungs-Zweig gebaut und getestet und geht erst fertig nach `develop`. Der Menüknopf bleibt verborgen, bis Kapitel I rund ist.

| Etappe | Inhalt | Umfang | Fertig, wenn |
|---|---|---|---|
| 0 | Speichergrenze am iPhone messen; Ausschnitte mit Kartenbild festlegen; Entscheidungen aus Abschnitt 6 | klein | Zahlen und Antworten liegen vor |
| 1 ✔ | Seed, Ausschnitt, Missionsaufbau, `kk_camp`, Entwicklung übernehmen, kompakter Stand, Stufengrenze – noch ohne Oberfläche (erledigt 03.12.2026, siehe unten) | groß | Tests: gleiche Saat = gleiche Karte, alle Missionsorte erreichbar, Fortschritt übersteht Laden und Wiederholen ohne Aufaddieren |
| 2 ✔ | Dialog, Kamera, Auslöser, Ziele, Sieg/Niederlage, Stufengrenze, Menü; **Kapitel I spielbar** (Bilder alter Maibaum und leerer Ständer) – erledigt 03.12.2026, auf der Vorschau | groß | Kapitel I von Start bis Abschlussbild auf dem Handy durchgespielt; erste Vorschau |
| 3 ✔ | Kapitel II und III: Ziele nacheinander, leerer Ständer, ruhende Partei, Amulett – alle Texte, Erzählerbilder `tatort`, `gars-durchsucht`, `amulett-versteck`; neue Auslöser-Bedingungen `afterDays` (Tage nach einem Ereignis) und `own` (Stadt gehört dem Spieler), gemeinsame Dialoge über `says` (erledigt 12/2026, noch nicht probegespielt) | mittel | beide Kapitel durchspielbar |
| 4 ✔ | Kapitel IV: Abt spielbar, drei Wipfel (`ART.wipfel_*`, `q:1`), Wächter mit Dialog vor dem Kampf (`meet`) und ohne Taverne, Beuteregel (Computer-Held gibt alle Wipfel ab), Zähler/Träger in der Zielanzeige (`{wipfel}`), Ereignisse `have`/`give`/`noHero`, Ritual, Zeitlimit mit Abschlussdialog (`lateSay`). Wege zusammen etwa 5 Tagesmärsche, Wächter 12 800 / 7 600 Stärke gegen 2 800 beim Abt (12/2026, noch nicht probegespielt) | groß | Zeitlimit nachweislich schaffbar (Wegezeit gemessen) |
| 5 ✔ | Kapitel V und Epilog: Texte, Bilder `feldzug`, `abt-ende`, `epilog`; Abschlussdialoge über `winSay`/`loseSay` und `CAMP.epi` (in `campEnd`). Balance vorläufig (Menschen-Modell, je 20 Partien): ohne Vorgaben ist der Abt viel zu schwach (Tag 14: 91 000 zu 36 000), mit „brutal“ + Stufe 10 + großer Armee viel zu stark; gewählt „schwer“, Rathäuser, Abt und zwei Untoten-Helden Stufe 6 mit Armee → Tag 14: 52 500 zu 62 200 (`SET=…` in `tests/kampagne-sim.js` für Varianten). Noch nicht probegespielt | mittel, vor allem Balance | Siegquote gemessen |
| 6 | Feinschliff, Changelog, Berichte der ersten Spieler auswerten, veröffentlichen | klein | Spieler gibt frei |

**Stand Etappe 1 (03.12.2026):** Abschnitt „Kampagne“ in `index.html`. `CAMP` (Missionsdaten aller fünf Kapitel als Entwurf: Saat, Ausschnitt, Parteien, Städte, Helden, Wächter, Orte; Armeen und Balance noch offen), `campBuild(c,m,dev)` baut eine Mission (Saat → `genWorld` mit `camp:1` und Startstadt je Platz → `campCrop` → `campSetup` → `fixReach`), `campStart` startet sie wie ein neues Spiel (noch ohne Menü), `campFinish(sieg)` speichert Entwicklung und Fortschritt, `campCheckEnd` ersetzt das Spielende (Niederlage regulär, Sieg durch Vernichtung nur mit `elim`), `campLvCap` in `gainXp`. Spielstände einer Mission sind kompakt (`stateStr`/`parseState`, gilt für Autosave, Plätze und `kk_cs_<kampagne>`): Finale 123 KB → 35 KB, Kapitel I 16 KB → 6 KB (Simulation, wenig Nebel). `P.idle` (Partei tut nichts), `h.stay` (Wächter), `o.off` (leerer Ständer), Tavernen ohne Figuren der Geschichte. Noch nicht: Wächter verschwinden nach der Niederlage (Etappe 4), Bilder `maibaum-alt`/`maibaum-leer` (bis dahin das normale Maibaum-Bild). Fingerabdrücke der Karten in `tests/run.js` (`CAMP_FP`).

**Stand Etappe 2 (03.12.2026):** `campSay` (Dialog unten, Karte sichtbar, Brief-Aufmachung, Porträt aus `img/helden`, Kamera über `campCam`), Ereignisse je Mission in `ev` (Felder siehe Kommentar über `campCam`), ausgewertet von `campEv` an den Stellen Zugbeginn (`campTurn`: start, day, Zeitlimit), `interact` (visit, take) und `townAssault` (town). Ziele in `goals`, aktuelle in `G.camp.goal`, angezeigt in der Kopfzeile am Handy und oben im Seitenmenü. Endbildschirm `campEndScreen` (Nächste Mission / Nochmal / Rückblick / Kampagne) – Bild aus `campEndPics(M,hs,best,maxW)` (Kapitel: `.endpic`, Hauptheld als Hintergrund mit Masken-Verlauf, Helfer davor; Finale `wipfelEins`: Reihe gleich großer Porträts); `campEndScreen` rendert einmal, misst den Überstand und rendert mit kleinerem `maxW` neu, Kampagnenseite `campPage`, Missionsseite, „Weiterspielen“ aus `kk_cs_<kampagne>`, „Mission neu starten“ im Seitenmenü, „Kampagne neu beginnen“. Hauptmenü-Knopf nur mit `isPreview()`. Kapitel I hat alle Texte aus `KAMPAGNE.md`; Kapitel II–V haben noch keine Ereignisse.

**Tests** (`tests/run.js`, Bereich `kampagne:`): Karte je Mission unverändert (Fingerabdruck), Missionsorte erreichbar, jeder Auslöser feuert genau einmal, Ziel-Reihenfolge (erst Tatort, dann Gars), Wächter kehrt nicht zurück, Wipfel wechseln bei Niederlage nach der Beute-Regel und kommen vollständig zurück, wenn ihr Träger besiegt wird, Wipfel nie in einer Computer-Taverne und nicht zufällig auf freien Karten, Stufengrenze, Zeitlimit, Speichern/Laden mitten in der Mission, Wiederholen ohne Aufaddieren, freies Spiel unverändert (kein `G.camp`).

**Balance messen:** Die vorhandenen Messungen lassen Computer gegeneinander bis zur Vernichtung spielen; Missionen mit Zielen messen sie nicht. Geplant ist ein eigenes Skript `tests/kampagne.js`, das die Menschenseite mit dem Menschen-Modell (`tests/mensch-modell.js`) und einem einfachen Zieltreiber spielt und je Mission Siegquote und Dauer liefert – als Richtwert, wie üblich in 100er-Etappen von Haiku-Subagenten. Für das Finale (reine Eroberung) geht das direkt, für IV zählt vor allem die gemessene Wegezeit. Den Rest zeigen Probespiele auf der Vorschau und die Berichte.

**KI-Regeln aus dem freien Spiel gelten nicht automatisch in der Kampagne:** Umweg und Zielabsprache (`aiSmart`, 12/2026) machten Heinz in Kapitel I und Juli in Kapitel IV deutlich stärker (Zahlen in `MESSUNGEN.md`); auf Wunsch des Spielers sind die bestehenden Kampagnen (`AI_UMWEG_OHNE`: Maibäume, Tutorial) davon ausgenommen – neue Kampagnen bekommen die Regel und werden mit ihr abgestimmt. Neue KI-Regeln vorher mit `SET=…` in `tests/kampagne-sim.js` bzw. `kampagne-iv-sim.js` gegenmessen (beide zählen jetzt auch den Ausgang der Mission).

**Achtung bei Messungen mit `tests/kampagne-sim.js` (12/2026):** Kampagnen-Ereignisse laufen im Spiel nur in `campTurn`, und das nur am Zug eines Menschen (`myTurn`). In der Simulation ist Spieler 0 ein Computer – bis 07.12.2026 wurden dort deshalb keine Tagesereignisse ausgelöst, und Parteien mit `hold` blieben für immer daheim (Heinz in Kapitel I seit 05.12., Stefan in Kapitel II). Messungen dieser Kapitel aus dieser Zeit taugen nicht. Jetzt führt das Skript vor dem Zug von Spieler 0 `campTurn` aus. Das Menschen-Modell lässt außerdem gern seine Schützen in der Stadt (Juli zieht in Kapitel I mit 5.959 statt 8.405 los) – es spielt Kapitel I deutlich schwächer als ein Mensch.

**Kapitel I, Stärke (gerechnet 07.12.2026):** Heinz bricht nach seiner Bekanntmachung (Tag 3) mit 9.287 auf; auf „schwer“ (`agg` 0,98) greift er jeden Helden unter etwa 9.480 an, auf „normal“ (1,5) nur unter 6.190. Juli: Start 4.251, alles gekauft an Tag 1 6.443, dazu Adler-Behausung 8.281, dazu Armbrust-Ausbau an Tag 2 8.405 (danach bis zur neuen Woche nichts mehr zu kaufen).
Messung mit reparierter Simulation (je 100 Partien, Menschen-Modell): Heinz „schwer“ 19/100 Missionen geschafft, Juli immer geschlagen; „normal“ 51/100. Das Modell spielt Kapitel I zu schwach (greift kaum Monster an, lässt Schützen daheim) – echte Versuche: 2 von 5 gewonnen. **Entscheidung des Spielers (07.12.2026): Heinz bleibt auf „schwer“** – nach eigenem Probespiel kommt man auch nach einer Niederlage gut zurück ins Spiel. Nicht wieder vorschlagen, ihn zu entschärfen.

**Bilder** (Codex, danach `tools/bilder-klein.py`): alter morscher Maibaum, leerer Ständer, drei Glückswipfel. Optional Titelbild, Maibaumfest, Ritual.

## 6. Entscheidungen des Spielers (03.12.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| 1 | Wipfel bei einer Niederlage | **Erbeutbar wie normal** (Sieger nimmt die Hälfte der Artefakte). Folge: Zusatzregel und Anzeige des Trägers, siehe 4.3 |
| 2 | Besiegte Wächter | **Endgültig weg**, keine Taverne, kein Wiederanheuern |
| 3 | Trostberg in Kapitel III | **Verbündete, untätige Partei** (David); „hinbringen“ heißt die Stadt betreten |
| 4 | Heinz in Kapitel I | **Trostberg**; Sägewerke setzt die Mission fest |
| 5 | Erfahrung über der Stufengrenze | **Verfällt** (bleibt knapp unter der nächsten Stufe stehen) |
| 6 | Schwierigkeit | **Fest je Mission**, von Hand abgestimmt; Auswahl lässt sich später nachrüsten |
| 7 | Fortschritt sichern | **Still mit dem Bericht an den Server** bei jedem Missionsabschluss; kein eigener Knopf |
| 8 | Kartenausschnitte | Vorschläge gelten **als Ausgangspunkt**, je Mission Bild zur Freigabe. Änderungen: Kapitel I oben und links kürzer; Kapitel III größer mit Wasserburg als neutraler Stadt, Start oben links neben Gars, Weg am Inn entlang nach Süden (Tabelle in 4.2) |

Weiter offen sind die Punkte aus `KAMPAGNE.md` (Startarmeen, Stärke von Heinz, Lage des Verstecks, Wächter in Eggstätt, Startwerte im Finale, Balance, endgültige Stufengrenzen). Neu dazugekommen: ob Wasserburg in Kapitel III eroberbar sein soll (4.3) und wem Gars in Kapitel III gehört (nach Kapitel II hält Arne es – als Gegner, der Stefan jagt, oder nur als Kulisse).

## 7. Risiken

- **Zeitlimit in IV** (15 Tage, vorher 21 – Spieler war an Tag 12 fertig; drei Wipfel, zwei Wächter, Gipfel): ob das zu Fuß reicht, ist ungeprüft. Früh in Etappe 4 die Wegezeiten messen, sonst Limit oder Startort ändern.
- **Erbeutbare Wipfel in IV:** Eine Niederlage gegen Juli kostet neben Armee, Gold und Tagen auch Wipfel, die erst zurückerobert werden müssen. Der Computer weiß nichts vom Wert der Wipfel: Juli kann sich damit in Wasserburg hinter die Mauern stellen. Das Zeitlimit muss diesen Fall einmal verkraften, sonst ist eine einzige Niederlage das Ende der Mission – beim Messen eigens prüfen. Die KI-Regeln selbst werden dafür nicht angefasst.
- **Finale:** eine KI-Partei mit sieben Städten und mehreren Armeen gegen fünf Städte in einer Hand gab es noch nie; die KI-Regeln für „brutal“ dürfen dafür nicht angefasst werden (`MESSUNGEN.md`). Stellschrauben sind Stufe, Einkommen, Startarmeen und Ausbau.
- **Saat und Kartenänderungen:** siehe 4.2; der Fingerabdruck-Test macht es sichtbar, verhindert es aber nicht.
- **Dateigröße:** Dialoge und Missionsdaten machen `index.html` um geschätzt 30–40 KB größer (heute 424 KB). Unkritisch; auslagern in eine eigene Datei wäre möglich, widerspricht aber „eine einzige Datei“.
- **Lange Einzeiler:** Die Einstiegspunkte liegen mitten in langen Zeilen (`interact`, Kampfende). Kommentare dort nur mit `/* … */`.


## Nachträge 06.12.2026

- **Monster je Mission anpassen:** `add` (neue Objekte, Weltkoordinaten `at`, je Mission nur **ein** `add`-Eintrag – ein zweiter Schlüssel überschreibt den ersten still), `monX:[[x0,y0,x1,y1,faktor]]` (Monster im Bereich vervielfachen, vor `add`), `monSet:[{at,to,n}]` (einzelnes Monster umstellen und/oder Anzahl setzen). Jede solche Änderung verschiebt den Fingerabdruck (`CAMP_FP`) der Mission.
- **Kapitel III:** 40 Ghule auf der Brücke westlich von Wasserburg, 45 Bogenschützen südlich der Mühlen vor Gars, 50 Wölfe vor Trostberg, 50 Speerträger neben der Mühle (sperren die Straßenecke; Umweg nur lang über die Nordwiese). **Finale:** Bär vom unteren Kartenrand ein Feld nach oben.
- **Kleine iPhones:** Erzähldialoge mit großem Bild (`.saybig`) setzen das Bild absolut in einen Rahmen mit `overflow:hidden` (Safari lief sonst über den Text). Tests `kleines iPhone 375×635` prüfen alle Erzähldialoge, Briefe und „Neues Ziel“-Dialoge (72), Kampagnen-, Kapitel-, Sieg- und Niederlageseiten sowie allgemeine Bilddialoge – jeweils auch mit nachgeahmtem Safari.
- **Veröffentlicht** am 06.12.2026 (Changelog 128, 129).

## Messung Kapitel IV mit Arnes Heldenstand (10.12.2026)

`DEV=tests/kampagne-dev-iv-arne.json node tests/kampagne-iv-sim.js 100` (Juli Stufe 6 mit Diplomatie 2, Abt wie im Kapitel), je Variante 200 Partien; `NOJOIN=1` = Juli schließen sich keine Monster an. Der Abt spielt nach dem Menschen-Modell, spart aber nicht bis zur neuen Woche wie Arne (Arne an Tag 8: 26k, Modell: 9k) – Siegquoten sind deshalb zu niedrig, der Vergleich der Varianten gilt.

| Variante | Abt gewinnt (Ritual bis Tag 15) | Abt gefallen | Graf / Julebär geschlagen | Julis Armee T5 / T7 / T10 / T15 (Median) | Julis Seite gesamt T7 / T15 |
|---|---|---|---|---|---|
| wie im Spiel (Ø 14,5 Anschlüsse, zusammen 34k) | 0/200 | 195/200, Median Tag 9 | 29 / 5 | 25k / 30k / 37k / 55k | 58k / 108k |
| ohne Anschluss bei Juli | 7/200 (bis Tag 21: 63/200) | 93/200 | 137 / 83 | 3k / 10k / 6k / 12k | 33k / 43k |

**Entscheidung des Spielers (10.12.2026): bleibt so.** Wer Juli in Kapitel I Diplomatie gibt, macht sich Kapitel IV schwerer (Juli wächst durch Anschlüsse stark), es bleibt aber schaffbar (Stefan mit Diplomatie-Juli: Sieg an Tag 13 nach Niederlage an Tag 5; ohne Diplomatie Siege an Tag 7 und 9). Dafür hilft Julis Diplomatie im Finale, wo der Spieler Juli selbst führt.
