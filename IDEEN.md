# Ideenliste – Heroes of Chiemgau

Sammlung von Ideen, was das Spiel noch bekommen könnte. Liegt bewusst außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen keine Veröffentlichung aus.

Stand: 12/2026. Ausgangspunkt war ein Vergleich mit den Klassikern des Genres – wir kupfern nicht ab, bei uns dreht sich alles um den Chiemgau.

## Grundsätze

- **Die Kampagne „Maibaum“ und das Tutorial bleiben, wie sie sind.** Jede Regeländerung dort hieße: alle Kapitel neu ausmessen und durchspielen. Das ist zu viel Arbeit.
- **Neue Regeln hängen an einem Schalter je Partie** („Regelstand“, beim Anlegen der Partie festgeschrieben). Kampagne 1, Tutorial, alte Spielstände und laufende Online-Partien behalten den alten Stand. Neue Regeln kommen mit neuen Karten, einer zweiten Kampagne oder – nach Messung – im freien Spiel.
- **Achtung Zufallsfolge:** Neue Zauber und Artefakte dürfen auf den alten Karten nicht mit ausgelost werden (wie die Einheiten mit `hb:1`), sonst verschieben sich die Kampagnenkarten.
- **Wenig Zufall.** Nichts, was eine Partie durch Würfelglück entscheidet.

## In Planung

### Belagerung (Mauern)

Ziel: Städte mit Mauern sind echte Festungen. Kommt frühestens mit einer zweiten Kampagne und über den Schalter.

Erster Entwurf, bewusst einfach und **ohne Kriegsgerät**:

- Mauern hat nur eine Stadt mit **Zitadelle** (das Gebäude gibt es schon, heute +3 Verteidigung) und die neutralen Festungen (Burghausen, Kufstein …).
- Im Kampf steht vor dem Verteidiger eine Mauer mit einem **Tor** in der Mitte.
- Flieger kommen drüber. Fernkämpfer schießen drüber, machen hinter der Mauer aber nur halben Schaden.
- Fußtruppen müssen durchs Tor. Das Tor hat Lebenspunkte; jede Einheit kann es einschlagen.
- Der Angreifer hat **Böllerschützen** dabei: ein Schuss aufs Tor je Runde, von selbst, nichts zu kaufen.
- Keine Türme, kein Graben (erst einmal).

Was daran hängt:

- **Balance:** Verteidiger werden stärker, frühe Überfälle schwerer. Der Mensch greift öfter Städte an als der Computer → das Spiel wird eher schwerer. Alle Stufen neu messen (`tests/schwierigkeit.js`).
- **KI:** muss befestigte Städte stärker einschätzen und im Kampf mit Tor und Mauer umgehen können.
- **Fraktionen:** Flieger und Fernkämpfer gewinnen an Wert – Paarungen neu messen (`tests/duell.js`).

Offene Fragen:

- Mauer schon mit der Zitadelle oder als eigenes, teureres Gebäude?
- Bekommt der Verteidiger etwas Eigenes (z. B. Pech vom Tor)?
- Im freien Spiel als Auswahl beim Anlegen oder fest auf neuen Karten?

### Karte „Chiemsee“ (nur auf dem Schiff)

Idee des Spielers: Man bewegt sich nur auf dem Wasser und nimmt die Orte rund um den See ein.

Erster Entwurf:

- Eigene Karte mit eigenen Funktionen (wie „Wasserburg“ und „Hinterm Berg“) – berührt weder die große Karte noch die Kampagne.
- **Der See ist das begehbare Gelände, das Land ist gesperrt.** Helden werden als Chiemsee-Plätte gezeichnet. Kein Ein- und Aussteigen, die Wegfindung bleibt, wie sie ist.
- Orte am Ufer sind Häfen: Prien-Stock, Gstadt, Seebruck, Chieming, Übersee-Feldwies, Bernau-Felden, Rimsting, Breitbrunn.
- Mitte: Herreninsel (Schloss, großer Schatz), Fraueninsel (Kloster), Krautinsel.
- Auf dem Wasser: Treibgut (Rohstoffe), Fässer (Truhen), Fischerhütten auf Pfählen (Minen), Seeungeheuer als Wächter (Waller, Nixen, Seedrache).
- Gelände auf dem See: Schilf (bremst wie Sumpf), Untiefen (gesperrt), Mündung der Tiroler Achen, Abfluss der Alz bei Seebruck.

Offene Fragen:

- Kämpfe auf Deck (eigener Hintergrund, gleiche Einheiten) oder am Ufer?
- Wie viele Spieler? Vier Startorte böten sich an: Prien (West), Seebruck (Nord), Chieming (Ost), Übersee (Süd).
- Der echte See ist nicht symmetrisch → Fairness je Startort messen wie bei den anderen Karten.

## Vorschläge zur Auswahl

### Neue Zauber

Heute: 8 Kampfzauber in zwei Stufen (Magischer Pfeil, Eile, Verlangsamen, Segen, Steinhaut · Blitzschlag, Wiederbelebung, Inferno).

Vorschläge – jeder soll etwas können, was es noch nicht gibt:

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
| **Lawine** | Schaden auf eine ganze Reihe; auf Schnee stärker | II |
| **Wolpertinger rufen** | ruft einen Trupp Wolpertinger (Zahl nach Zaubermacht), verschwindet nach dem Kampf | II |
| **Föhn** | alle eigenen Truppen +1 Tempo, alle Gegner −1 Moral (Föhnkopfweh) | II |

Für die Karte (gäbe es zum ersten Mal):

- **Heimweg:** Held steht sofort in der nächsten eigenen Stadt, der Tag ist für ihn vorbei.
- **Gipfelblick:** deckt einen großen Umkreis auf.

Zu bedenken: Die Magiergilde lost aus allen Zaubern einer Stufe aus – mehr Zauber heißt mehr Abwechslung, aber auch mehr Unterschied zwischen zwei Partien. Die KI muss jeden neuen Zauber einsetzen können. Die Horde hat nur Magiergilde I.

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
- **Vierte Fraktion „Bergvolk“** aus den Sagenwesen (Wolpertinger, Gams, Percht, Tatzelwurm, Venedigermandl, Bergriese). Im Hinterkopf behalten; jede Paarung müsste neu gemessen werden.
- **Anwerben auf der Karte:** Almhütten oder Wolpertinger-Bauten, die jede Woche Kreaturen stellen. Noch nicht entschieden.
- **Kriegsgerät** (Marketenderin, Brotzeitwagen, Böllerkanone zum Kaufen). Für die Belagerung nicht nötig; nur falls die einfache Fassung zu flach ist.
- **Aufstellung vor dem Kampf, Zustände wie Gift oder Furcht.** Noch nicht besprochen.

## Verworfen

- **Wochenereignisse:** bringen zu viel Zufall.
- **Schatzsuche** (Kartenstücke sammeln, Schatz ausgraben): gefällt nicht.
- **Bewachte Schatzorte:** gibt es im Kern schon.
- **Aufträge im freien Spiel:** gehören in die Kampagne, nicht ins freie Spiel.
- **Kreaturen über zwei Felder:** großer Umbau am Kampf, am Handy ist das Feld zu klein.
- **Mehr Rohstoffe** (7 statt 4): am Handy nur unübersichtlicher.
- **Untergrund-Ebene:** zu teuer beim Zeichnen und im Speicher.
- **Karteneditor:** riesiger Aufwand, am Handy kaum bedienbar.
