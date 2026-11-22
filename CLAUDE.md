# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projekt

**Heroes of Chiemgau – Brezen, Burgen & Barbaren**: rundenbasiertes Fantasy-Strategiespiel (Helden-Strategie-Genre, eigenes Design) als **eine einzige HTML-Datei** ohne Build-Schritt und ohne Abhängigkeiten. Alles liegt in `heroes-of-chiemgau/`.

- Live: https://sarn0ld.github.io/heroes-of-chiemgau/ (GitHub Pages, automatisch bei jedem Push)
- Online-Server: https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev (Cloudflare Worker, siehe `server/README.md`)
- Entwicklungszweig: `ccr-d96ac0f2-e5eckb` (der Workflow veröffentlicht von dort und von `main`)
- **Sprache der Oberfläche und der Kommunikation: Deutsch.** Code-Kommentare ebenfalls deutsch.
- **Wird hauptsächlich am Handy gespielt** (iPhone, hochkant). Jede Änderung zuerst im Handy-Format prüfen.

## Befehle

```bash
cd heroes-of-chiemgau
python3 -m http.server 8000             # Spiel lokal: http://127.0.0.1:8000/index.html (file:// geht auch, aber ohne Service Worker)
node tests/run.js                       # alle Tests (~2,5 min, Playwright + Chromium nötig)
node tests/run.js stadt kampf           # nur Tests, deren Name einen der Begriffe enthält
node tests/schwierigkeit.js 200 300 200 # Siegquoten messen (Partien je Stufe leicht/normal/schwer), ~2,5 min
cd server && npx --no-install wrangler deploy   # Online-Server veröffentlichen (wrangler muss angemeldet sein)
```

`tests/run.js` startet einen eigenen Webserver, öffnet jeden Test in einer frischen Seite (iPhone 13) und lässt einen Test auch bei JavaScript-Fehlern oder 404 fehlschlagen. Neue Tests dort mit `T('bereich: beschreibung', async pg => { ... })` anlegen; im Browser stehen Helfer bereit (`__start()`, `__h()`, `__myTown()`, `__spySfx()`). Der GitHub-Workflow „Spiel testen“ führt die Suite bei jedem Push aus (mit `CI=1`, dann ohne Tempo-Richtwert).

## Architektur (`index.html`, ~2300 Zeilen)

Vanilla JS, ein `<canvas>` für Karte und Kampf, HTML-Overlays (`#modal`, `#side`, `#mact`, `#status`, `#toasts`) für alles andere. Die Datei ist in Abschnitte mit `/* ---------------- Name ---------------- */` gegliedert (Daten, Helden, Weltgenerierung, Chiemgau-Karte, Terrain-Rendering, Wegfindung, Rundenablauf, Kampf, KI, Darstellung, Stadt, Dialoge, Emojis→Bilder, Sound, Aktionen, Eingabe, Hauptschleife, Online-Spiel).

- **Globaler Zustand:** `G` (Spielstand, wird als JSON gespeichert/übertragen), `UI` (nur Anzeige), `C` (laufender Kampf, sonst `null`). Alle Bedienaktionen liegen im Objekt `A` (`onclick="A.build(...)"`). Aktionen prüfen `canAct()` (eigener Zug, Spiel läuft).
- **Alle Funktionen sind global.** Ein doppelter Funktionsname überschreibt still eine andere Funktion (so ging einmal die Zufallskarte kaputt: Sound-`noise` gegen Karten-`noise`). Ein Test prüft das; neue Hilfsfunktionen eindeutig benennen.
- **Daten-Tabellen:** `U` (Einheiten; `x2` = aufgewertete Form, `UPG`/`UPC` Ausbau), `FAC` (Fraktionen), `BLD`/`DWC` (Gebäude, Behausungen), `SP` (Zauber), `ART` (Artefakte), `SK` (Fähigkeiten), `TER` (Gelände). Helden-Boni entstehen aus Beschreibungstexten (`perksOf`, `DEF_NAMES`).
- **KI:** `aiTurn`/`aiHeroTurn`/`aiTownTurn`; Schwierigkeit über `AIF()` (Aggressivität, Einkommen, Rekrutierung). `UI.sim`/`UI.autoplay` schalten Zeichnen, Dialoge und Ton ab (für Simulationen und Tests).
- **Dialoge** sind Promises: `await ask(titel, text, [knöpfe], bild)` liefert den Knopf-Index (in Simulation sofort 0). Kämpfe mit Menschen warten auf Eingaben.
- **Karten-Rendering (performancekritisch):** Gelände wird in Kacheln (`CHK`=8 Felder) pro Zoomstufe (`chunkScale`) vorberechnet; Texturen und Übergänge werden je Zoomstufe einmal vorskaliert (`scaled`, `blendTile`). Gelände + Objekte + Nebel bilden eine zwischengespeicherte **Ebene als Ringpuffer** (`layer`, `buildLayer`, `paintRing`, `drawLayer`): beim Scrollen werden nur neue Randstreifen gezeichnet, beim Zoomen wird das Bild nur skaliert und danach scharf neu gebaut. Helden, Wegpunkte und Markierung zeichnet `drawDynamic` darüber. Neugezeichnet wird nur, wenn sich `mapSig()` ändert. Was die statische Ebene beeinflusst, muss in `layerKey()` stehen (oder `UI.fogv`/`layer=null` anstoßen). `tests/run.js` prüft pixelgenau Ebene gegen Direktzeichnung.
- **Bilder:** `img/<bereich>/<name>.webp`, geladen über `loadImg`/`loadFull`; fehlt ein Bild, erscheint das Emoji als Ersatz (`iconHtml`). **Im Text werden Emojis automatisch durch Bilder ersetzt** (`EMOI`-Tabelle + MutationObserver `emoSwap`); Bild und Text stehen zusammen in `span.emot`. CSS-Regeln für Porträts (`img{width:100%}`) müssen `:not(.emo)` tragen, sonst werden Symbole riesig. Stadtbilder nur für Namen in `TOWN_IMG`.
- **Ton:** alles synthetisch per Web Audio (`SFXR`-Rezepte, `sfx(name)`); austauschbar gegen Dateien über `SND_FILES` + `sounds/<name>.m4a`. Ton ist standardmäßig an, Schalter im Menü (`kk_snd` in localStorage).
- **Speichern:** nur automatisch (`autoSave()` → localStorage `kk_auto`, bei jedem Zugbeginn, nach Bewegungen, beim Schließen der Stadt und beim Verlassen der App); „Weiterspielen“ lädt ihn. Bewusst kein manuelles Speichern/Laden. Weitere Schlüssel: Online-Spiele `kk_online`, offene Uploads `kk_up_<id>`.
- **Online:** `server/worker.js` = Cloudflare Worker mit einem Durable Object (`GameDO`) pro Partie, versionierte PUTs, ein Token pro menschlichem Platz, Web-Push (VAPID). Der Client übernimmt fremde Stände nur über `sanitizeState`, Server nur über die Positivliste `okServer`; Benutzertexte immer mit `esc()` ausgeben. Züge der anderen werden über `G.mlog` nachgespielt (`replayMoves`).
- **PWA/Updates:** `sw.js` holt die Seite immer frisch (network-first, Cache `hoc-vN`), Bilder per stale-while-revalidate. Der Workflow ersetzt `const APP_VER='__BUILD__'` durch den Commit-Hash; daran erkennt `checkUpdate()` neue Versionen und zeigt „Neue Version verfügbar“. Den Platzhalter nicht ändern.

## Veröffentlichen

`.github/workflows/spiel-veroeffentlichen.yml` kopiert nur `index.html`, `sw.js`, Manifest, Icons und `img/` nach `_site` (Tests/Server werden nicht veröffentlicht) und stempelt `APP_VER`. Push auf den Entwicklungszweig genügt; nach 1–2 Minuten sieht der Spieler den Update-Hinweis.

## Arbeitsweise und Vorlieben des Projekts

- **Bilder statt Emojis überall.** Neue Symbole mit Codex/GPT erzeugen (mehrere Aufträge parallel, `codex exec ... < /dev/null`, Stil-Vorgaben in `heroes-of-chiemgau/BILDER.md` und `tools/codex-bilder-prompt.md`). Codex kann nicht ins Projekt schreiben; die PNGs liegen unter `~/.codex/generated_images/…` und werden mit Pillow in WebP umgewandelt (Symbole 256 px, Figuren/Objekte 512 px, Geländetexturen höchstens 512 px und nahtlos). Danach in `EMOI` bzw. den Ladelisten eintragen und `BILDER.md` ergänzen.
- **Knöpfe symmetrisch und gleich groß; Gold und Rohstoffe immer sichtbar** (auch in Dialogen: `#rbar`/`.tbar`). Bild und Text in einer Zeile, vertikal mittig.
- **Nach Balance-Änderungen Schwierigkeit messen** (`tests/schwierigkeit.js`, mindestens 200/300/200 Partien). Zielwerte Siegquote: leicht ≈ 7/8, normal ≈ 5/8, schwer ≈ 1/8.
- **Nach Änderungen am Zeichnen Tempo messen** (Richtwert-Test, bei Bedarf mit 4-facher CPU-Drosselung über CDP `Emulation.setCPUThrottlingRate`); die große Chiemgau-Karte weit herausgezoomt ist der schwierigste Fall.
- **Fehlersuche mit Spielständen des Spielers:** Im Menü „Spielstand zur Fehlersuche senden“ liefert einen Code `id-token`; abrufen mit `curl https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev/games/<id>?t=<token>` und den Stand im Browser per `localStorage.setItem('kk_save',…)` + `A.load()` nachstellen.
- Keine Spielernamen-Eingabe: Spielernamen sind die Namen der Starthelden.
