# Entwürfe für die Bergelfen (zweite Kampagne)

Bilder, die Codex in der Nacht vom 18. auf den 19.12.2026 gemalt hat – **nur Entwürfe zum Aussuchen, nichts davon ist ins Spiel eingebaut.**
Plan der Kampagne: `heroes-of-chiemgau/KAMPAGNE-2.md`.

- `einheiten/`, `helden/`, `orte/`, `objekte/`, `zauber/`: die Entwürfe als WebP (512 px, zugeschnitten wie im Spiel).
- `uebersicht-<gruppe>.jpg`: alle Entwürfe einer Gruppe auf einem Blatt.
- `gebaeude/`: Gebäude der Bergelfen für den Stadtbildschirm und ein allgemeines Stadtbild (`ort_bergelfen`).
- `vergleich-voelker.jpg`: Bergelfen neben Königreich, Grabesbund und Horde in Kampfgröße, unten nur die Umrisse. `vergleich-farben.jpg`: erste Farbgebung (Moosgrün, Grau) gegen die helle Fassung (Weiß, Silber, Türkis; Dateien `…_hell`).
- `heldinnen.py`: Aufträge für die fünf Heldinnen Leo, Zuzanne, Lina, Loni und Laura (je zwei Fassungen `…_a`, `…_b`).
- `werkzeug/`: `los.sh` (ein Auftrag an Codex), `sammeln.py` (PNGs einsammeln und wandeln), Auftragsskripte; `auftraege/` enthält alle Auftragstexte.
- **Welche Entwürfe gewählt sind, steht in `heroes-of-chiemgau/KAMPAGNE-2-PLAN.md`** (Abschnitte 2 bis 4).
- `auftraege.py` (jetzt in `werkzeug/`): die Aufträge an Codex mit der Stilvorgabe und der Beschreibung des Volkes (Farben, Gewand, Magie) – für weitere Bilder im selben Stil wiederverwenden.

Wo zwei Fassungen vorliegen (`…_a`, `…_b`), soll der Spieler eine wählen. Die Liste der Einheiten ist noch nicht entschieden; fest steht nur
der Berggeist als stärkste Einheit. Eingebaut wird erst nach Freigabe (`tools/bild-einbau.py`, danach `tools/bilder-klein.py`).
Die Originale (PNG, 1254 px) liegen nur im Container der Sitzung und werden nicht gesichert.

## Stand am Ende der Nacht

76 Entwürfe: 26 Einheiten (davon 4 in der hellen Farbfassung, dazu der Kaiser und ein Ritter aus dem Berg), 16 Porträts, 9 Stadtbilder,
6 Kartenobjekte, 10 Zaubersymbole, 9 Gebäude. Beim vorletzten Auftrag meldete Codex, dass das Kontingent des Kontos erschöpft ist
(Rücksetzung laut Meldung am 19.12.2026 gegen 03:47 Uhr) – danach wurde nichts mehr gestartet. Es fehlen deshalb nur die helle Fassung
von Kräuterzauberin und Wetterruferin. Vorgaben des Spielers für die Auswahl: Die Farben müssen sich von den anderen Völkern abheben;
die Einheiten sollen einander ähnlich, auf dem Schlachtfeld aber leicht zu unterscheiden sein (Umriss und Größe variieren).
