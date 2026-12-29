# Dialoge der zweiten Kampagne

- **`GEWAEHLT.md` – die gültigen Texte** (alle 56 Stellen entschieden, Stand 21.12.2026).
- `dialoge.json` – alle Fassungen je Stelle (Quelle der Auswahlseite); `dialoge-bauen.py` hat sie erzeugt, `dialoge-anpassen-*.py` haben sie nach den Rückmeldungen ergänzt
  (neue Fassungen immer hinten angehängt, damit gewählte Nummern gültig bleiben).
- `index.html` – die Auswahlseite (Artefakt https://claude.ai/artifact/475mcgY4CEgAXLxyfyctTg, nur für den Spieler). Die Wahl liegt in ihrer Datenbank, Sammlung `auswahl`
  (Dokument je Stelle: `w` = Nummer der Fassung ab 0, `"e"` = eigener Text in `t`, `null` = offen; `n` = Anmerkung).
- `auswahl-stand-20-12.txt` – ein früherer Zwischenstand der Auswahl.

## Durchsicht aller Dialoge mit Bild (29.12.2026)

- `durchsicht/` – Aufnahme-Skript `aufnehmen.js`, Seite `index.html`, eigene `README.md`. Die Ausgabe (232 Bilder, `daten.json`) liegt nicht im Repo, sondern wird mit dem Skript
  neu erzeugt.
- Artefakt (nur für den Spieler): https://claude.ai/artifact/1aV1fPwSuriJJrbZhdU71r, Kennung `04acce9b-49b1-4482-af19-b1474c54dc81`. Haken und Kommentare liegen in seiner
  Datenbank, Sammlung `durchsicht` (Dokument je Eintrag: `id`, `ok`, `n` = Kommentar, `t`). Eintrags-ids: `k<kapitel>-<ereignis>-<schritt>`.
