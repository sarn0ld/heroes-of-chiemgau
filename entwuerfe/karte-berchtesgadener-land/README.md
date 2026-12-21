# Karte „Berchtesgadener Land“ – Planung und Raster der Spielkarte

Für die zweite Kampagne (`heroes-of-chiemgau/KAMPAGNE-2-PLAN.md`, Abschnitt 4). Der Spieler hat **Grobentwurf 4** als Grundlage freigegeben (20.12.2026).

- `rahmen-auf-echter-karte.jpg` – Kartenrahmen auf der echten Karte (Breite 47,505–47,815, Länge 12,815–13,115; hochkant).
- `lage-zum-chiemsee.jpg` – Lage zur heutigen Chiemgau-Karte (Westrand 20 km vom Chiemsee).
- `gelaende-vorschau.jpg` – Höhengrenze 1250 m gegen 1600 m (gewählt: Mittelweg ~1400 m, Untersberg ab 1050 m).
- `karte-grobentwurf-4.jpg` – der freigegebene Entwurf, 50 × 77 Felder.
- `entwurf4.py` – erzeugt Grobentwurf 4 aus Kacheln (Höhen: Mapzen/SRTM „terrarium“, Flächen: OpenStreetMap-Kacheln) und misst Wegzeiten/Gebiete mit den
  Bewegungsregeln des Spiels. Es erwartet die Kacheln im Unterordner `kacheln/` (werden von `vorschau.py` geladen: `python3 vorschau.py <ordner>`).
  `karte.py` zeichnet den Rahmen auf OpenTopoMap. Pfade in den Skripten zeigen noch auf den Arbeitsordner der Sitzung – vor Gebrauch anpassen.

Noch zu tun beim Bau (Wunsch des Spielers): Süden dichter bewalden mit schmalen Waldwegen (vor allem Zauberwald), zwei Brücken über die Salzach,
kein begehbares Feld ohne Zugang (Pfade zu jeder Lichtung). Die Spielkarte wird wie „Wasserburg“ als festes Raster in `index.html` gebaut, mit eigenen
Funktionen; alte Karten und `CAMP_FP` dürfen sich nicht ändern. Kartendaten: © OpenStreetMap-Mitwirkende; OpenTopoMap (CC-BY-SA).

**Gebaut (21.12.2026):** `raster-bauen.py` macht aus `grobentwurf4.json` (Ausgabe von `entwurf4.py`) das Raster `bgl-raster.json` und `bgl-vorschau.png`;
Zeilen und Orte stehen als `BGL` in `index.html` (Karte `bgl`). `bgl-spielkarte.jpg` = Bild aus dem Spiel mit Namen. Raster nur hier ändern und neu einsetzen.

**Freigegeben (21.12.2026).** Für Kapitel der Kampagne darf die Karte leicht angepasst werden, wenn dort etwas platziert werden muss (Zusage des Spielers).
