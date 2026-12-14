# Ideenliste – Heroes of Chiemgau

Sammlung von Ideen, was das Spiel noch bekommen könnte. Liegt bewusst außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen keine Veröffentlichung aus.

Stand: 12/2026. Ausgangspunkt war ein Vergleich mit den Klassikern des Genres – wir kupfern nicht ab, bei uns dreht sich alles um den Chiemgau.

## Grundsätze

- **Die Kampagne „Maibaum“ und das Tutorial bleiben, wie sie sind.** Jede Regeländerung dort hieße: alle Kapitel neu ausmessen und durchspielen. Das ist zu viel Arbeit.
- **Neue Regeln hängen an einem Schalter je Partie** („Regelstand“, beim Anlegen der Partie festgeschrieben). Kampagne 1, Tutorial, alte Spielstände und laufende Online-Partien behalten den alten Stand. Neue Regeln kommen mit neuen Karten, einer zweiten Kampagne oder – nach Messung – im freien Spiel.
- **Achtung Zufallsfolge:** Neue Zauber und Artefakte dürfen auf den alten Karten nicht mit ausgelost werden (wie die Einheiten mit `hb:1`), sonst verschieben sich die Kampagnenkarten.
- **Wenig Zufall.** Nichts, was eine Partie durch Würfelglück entscheidet.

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

Offene Fragen:

- Wie viele Spieler? Vier Startorte böten sich an: Prien (West), Seebruck (Nord), Chieming (Ost), Übersee (Süd).
- Weil die Karte nicht symmetrisch ist: Fairness je Startort messen und über Startgold ausgleichen, wie bei „Wasserburg“.
- Unterscheiden sich die Kämpfe an Deck (weniger Platz, andere Hindernisse) oder ist nur der Hintergrund anders?

## Wunschliste des Spielers (12/2026)

Noch nicht besprochen, nur festgehalten. Beides ist groß und braucht wie die drei Vorhaben oben einen eigenen Plan.

### Eine gigantische Karte

Heute ist „Haberer & Habsburger“ die größte Karte (86×80, bis 6 Spieler). Wunsch: deutlich größer.

Was daran hängt:

- **Handy-Speicher:** Das iPhone X (älteste Grenze) läuft schon heute an der Canvas-Grenze. Gelände-Kacheln, Nebel und Ringpuffer wachsen mit der Fläche – vorher messen, ob `CHUNK_MAX` und `dropChunks()` reichen.
- **Spielstand:** Gelände und Nebel sind drei Viertel eines Stands; bei vierfacher Fläche wird es am iPhone eng (5 MB je Adresse). Packen des Stands (`KAMPAGNE-TECHNIK.md`, Punkt 5) wäre dann nötig. Online geht der Stand bei jedem Zug über die Leitung.
- **Tempo:** Wegfindung und KI-Zug wachsen mit der Fläche; weit herausgezoomt zeichnen ist schon heute der schwierigste Fall.
- **Spielgefühl:** Lange Wege – mehr Bewegung, Fähren oder Schnellwege (Heimweg-Zauber, siehe Bergmagier) mitdenken.

Offene Fragen: Welche Gegend (ganz Oberbayern mit Tirol und Salzburg?), wie viele Spieler (8?), feste Karte oder groß gewürfelt?

### Noch mehr Völker – zum Beispiel Elfen und Drachen

Heute drei Fraktionen (Königreich, Grabesbund, Horde); die Bergmagier oben wären die vierte.

Was daran hängt (wie bei den Bergmagiern):

- Je Volk sieben Stufen mit Aufwertung, Stadtbilder, Gebäude, Helden und Bilder für alles.
- Jede Paarung gegen alle anderen Völker messen (`tests/duell.js`), dazu die Schwierigkeit; die KI muss neue Fähigkeiten (z. B. Drachenatem) nutzen können.
- Neue Einheiten dürfen auf den alten Karten nicht mit ausgelost werden (Zufallsfolge, siehe Grundsätze).

Offene Fragen:

- Wie passen sie in den Chiemgau? Elfen etwa als Waldvolk der Moore und Auwälder (Kendlmühlfilzn, Innauen), Drachen als Bergvolk (Tatzelwurm gibt es schon als neutrale Kreatur).
- Drachen als eigenes Volk oder als stärkste Stufe eines Volkes?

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
