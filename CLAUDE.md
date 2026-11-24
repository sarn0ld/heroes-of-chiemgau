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
node tests/run.js                       # alle Tests (~2,5 min, 4 parallel; JOBS=1 für nacheinander; Playwright + Chromium nötig)
node tests/run.js stadt kampf           # nur Tests, deren Name einen der Begriffe enthält
LOG=1 node tests/run.js online         # dazu Browser-Ausgaben (console.log) anzeigen
node tests/schwierigkeit.js 200 300 200 # Siegquoten messen (Partien je Stufe leicht/normal/schwer), ~2,5 min
node tests/fairness-hh.js 12 30        # große Karte: Nord gegen Süd (1:1, 3:3), Stärke je Startort und Held an Tag 15/30
node tests/fairness-ffa.js 12 16 80    # große Karte, jeder gegen jeden (4 und 6 Spieler) und 1 gegen 1 (Wasserburg–Kufstein): Siege je Startort; 80 Duelle ≈ 1 min
cd server && npx --no-install wrangler deploy   # Online-Server veröffentlichen (wrangler muss angemeldet sein)
```

`tests/run.js` startet einen eigenen Webserver, öffnet jeden Test in einer frischen Seite (iPhone 13) und lässt einen Test auch bei JavaScript-Fehlern oder 404 fehlschlagen. Neue Tests dort mit `T('bereich: beschreibung', async pg => { ... })` anlegen; im Browser stehen Helfer bereit (`__start()`, `__h()`, `__myTown()`, `__spySfx()`). Tests laufen parallel in mehreren Seiten; zeitempfindliche (`tempo:`, `darstellung:`, `zoom:` oder `{serial:true}`) danach einzeln. Bei jedem Push führt der Workflow „Spiel veröffentlichen“ zuerst die ganze Suite aus (mit `CI=1`, dann ohne Tempo-Richtwert) und veröffentlicht nur bei Grün. Lokal reichen deshalb meist die zur Änderung passenden Tests.

## Architektur (`index.html`, ~2300 Zeilen)

Vanilla JS, ein `<canvas>` für Karte und Kampf, HTML-Overlays (`#modal`, `#side`, `#mact`, `#status`, `#toasts`) für alles andere. Die Datei ist in Abschnitte mit `/* ---------------- Name ---------------- */` gegliedert (Daten, Helden, Weltgenerierung, Chiemgau-Karte, Terrain-Rendering, Wegfindung, Rundenablauf, Kampf, KI, Darstellung, Stadt, Dialoge, Emojis→Bilder, Sound, Aktionen, Eingabe, Hauptschleife, Online-Spiel).

- **Globaler Zustand:** `G` (Spielstand, wird als JSON gespeichert/übertragen), `UI` (nur Anzeige), `C` (laufender Kampf, sonst `null`). Alle Bedienaktionen liegen im Objekt `A` (`onclick="A.build(...)"`). Aktionen prüfen `canAct()` (eigener Zug, Spiel läuft).
- **Code steht oft in langen Einzeilern.** Beim Einfügen von Kommentaren mitten in eine Zeile nur `/* … */` verwenden – ein `//` schneidet den Rest der Zeile ab (so war das Spiel einmal kaputt). Der Test „JavaScript ist fehlerfrei übersetzbar“ und der Workflow-Schritt „Spielcode prüfen“ fangen das ab.
- **Alle Funktionen sind global.** Ein doppelter Funktionsname überschreibt still eine andere Funktion (so ging einmal die Zufallskarte kaputt: Sound-`noise` gegen Karten-`noise`). Ein Test prüft das; neue Hilfsfunktionen eindeutig benennen.
- **Karten:** `chiemgau` (75×67, bis 4 Spieler), `hh` = „Haberer & Habsburger“ (86×80, bis 6 Spieler) und Zufallskarten. Beide festen Karten entstehen in `terrChiemgau(isl,big)` aus echten Koordinaten (`PLACES`, `RIV`, `PEAKS`); die große Karte ergänzt Orte in Kachel-Koordinaten (`HPL`, `HPEAKS`, mit `tl()` markieren – sonst gilt x>40 als Breitengrad). Startorte der großen Karte werden in `genWorld` nach Teams vergeben (erstes Team Bayern, zweites Österreich, drittes Rosenheim/Traunstein; jeder gegen jeden weit verteilt). Ausgleich für den Süden: `HH_SUED`, Minen/Wahrzeichen in `landmarksCG` (Zweig `K.big`).
- **Daten-Tabellen:** `U` (Einheiten; `x2` = aufgewertete Form, `UPG`/`UPC` Ausbau), `FAC` (Fraktionen), `BLD`/`DWC` (Gebäude, Behausungen), `SP` (Zauber), `ART` (Artefakte), `SK` (Fähigkeiten), `TER` (Gelände). Helden-Boni entstehen aus Beschreibungstexten (`perksOf`, `TRAITS`, `DEF_NAMES` mit `ally`, `enemy` und `austria` – die untoten Österreicher; `AT_START` ordnet ihnen Startorte zu).
- **Teams:** `G.players[i].team` (gleiche Nummer = verbündet, ohne Angabe ist jeder sein eigenes Team). Immer `ally(a,b)` statt `a===b` prüfen, wenn es um Feind/Freund geht (Angriff, Städte, Minen, KI-Ziele, Infoleiste). `reveal()` deckt für alle Verbündeten auf (gemeinsame Sicht). `checkEnd()` beendet das Spiel, sobald nur noch ein Team lebt; `showEnd()` zeigt den Sieg fürs ganze Team.
- **KI:** `aiTurn`/`aiHeroTurn`/`aiTownTurn`; Schwierigkeit je Computerspieler über `pDiff(p)` und `AIF(p)` (Aggressivität, Einkommen, Rekrutierung); `G.diff` ist nur noch der Standard für alte Spielstände. `UI.sim`/`UI.autoplay` schalten Zeichnen, Dialoge und Ton ab (für Simulationen und Tests).
- **Dialoge** sind Promises: `await ask(titel, text, [knöpfe], bild)` liefert den Knopf-Index (in Simulation sofort 0). Kämpfe mit Menschen warten auf Eingaben.
- **Karten-Rendering (performancekritisch):** Gelände wird in Kacheln (`CHK`=8 Felder) pro Zoomstufe (`chunkScale`) vorberechnet; Texturen und Übergänge werden je Zoomstufe einmal vorskaliert (`scaled`, `blendTile`). Gelände + Objekte + Nebel bilden eine zwischengespeicherte **Ebene als Ringpuffer** (`layer`, `buildLayer`, `paintRing`, `drawLayer`): beim Scrollen werden nur neue Randstreifen gezeichnet, beim Zoomen wird das Bild nur skaliert und danach scharf neu gebaut. Helden, Wegpunkte und Markierung zeichnet `drawDynamic` darüber. Neugezeichnet wird nur, wenn sich `mapSig()` ändert. Was die statische Ebene beeinflusst, muss in `layerKey()` stehen (oder `UI.fogv`/`layer=null` anstoßen). `tests/run.js` prüft pixelgenau Ebene gegen Direktzeichnung.
- **Bilder:** `img/<bereich>/<name>.webp`, geladen über `loadImg`/`loadFull`; fehlt ein Bild, erscheint das Emoji als Ersatz (`iconHtml`). **Im Text werden Emojis automatisch durch Bilder ersetzt** (`EMOI`-Tabelle + MutationObserver `emoSwap`); Bild und Text stehen zusammen in `span.emot`. CSS-Regeln für Porträts (`img{width:100%}`) müssen `:not(.emo)` tragen, sonst werden Symbole riesig. Stadtbilder nur für Namen in `TOWN_IMG`.
- **Ton:** alles synthetisch per Web Audio (`SFXR`-Rezepte, `sfx(name)`); austauschbar gegen Dateien über `SND_FILES` + `sounds/<name>.m4a`. Ton ist standardmäßig an, Schalter im Menü (`kk_snd` in localStorage).
- **Speichern:** nur automatisch (`autoSave()` → localStorage `kk_auto`, bei jedem Zugbeginn, nach Bewegungen, beim Schließen der Stadt und beim Verlassen der App); „Weiterspielen“ lädt ihn. Bewusst kein manuelles Speichern/Laden. Weitere Schlüssel: Online-Spiele `kk_online`, offene Uploads `kk_up_<id>`.
- **Online:** `server/worker.js` = Cloudflare Worker mit einem Durable Object (`GameDO`) pro Partie, versionierte PUTs, ein Token pro menschlichem Platz, Web-Push (VAPID). Der Client übernimmt fremde Stände nur über `sanitizeState`, Server nur über die Positivliste `okServer`; Benutzertexte immer mit `esc()` ausgeben. Züge der anderen werden über `G.mlog` (Schritte) und `G.elog` (Eroberung, Kampf, Aufheben, Anheuern, gefallene Helden; gleiche Nummern `s`) nachgespielt (`replayMoves` → `playMoves` auf einer Anzeige-Kopie, die zuerst auf den Stand vor der Runde zurückgedreht wird). „Wiederholen“ merkt sich die letzte Runde nur lokal (`kk_rep_<id>`). Live-Zuschauen: der Spieler am Zug schickt alle 5 s nur neue Ereignisse als Zahlenlisten an `/games/:id/live` (nur im Arbeitsspeicher des Servers), Wartende holen sie im „Karte ansehen“-Modus ab; live Gesehenes merkt `kk_live_<id>`, damit es beim Zugbeginn nicht doppelt kommt.
- **Rückblick:** `histRec()` zeichnet am Ende jedes Tages (in `newDay`, beim Spielstart und in `showEnd`) Heldenpositionen, Besitzer von Städten/Minen (`G.histO`), Truppenstärke je Spieler (`playerStr`) und die Kämpfe des Tages (`G.histEv`) in `G.hist` auf (~0,2 KB/Tag), Namen in `G.histH`. Im Endbildschirm startet „Rückblick“ (`A.rbStart`) die Wiedergabe ohne Nebel mit Leiste `#rbbar`; `A.rbEnd` stellt den echten Stand wieder her. In Simulationen (`UI.sim`) wird nichts aufgezeichnet.
- **Kampfprotokoll (nur Fehlersuche, nur offline):** `battleLogStart`/`battleLogEnd` schreiben jeden Kampf nach `G.blog` (Tag, Ort, Seiten `[Art,Besitzer,Id/Einheit,Name/Anzahl]`, Sieger, Stärke beider Seiten vorher/nachher; höchstens 3000). Nicht angezeigt, online nicht aufgezeichnet (Datenverkehr). Mit einem gesendeten Spielstand lässt sich so jede Niederlage nachvollziehen.
- **PWA/Updates:** `sw.js` holt die Seite immer frisch (network-first, Cache `hoc-vN`), Bilder per stale-while-revalidate. Der Workflow ersetzt `const APP_VER='__BUILD__'` durch den Commit-Hash; daran erkennt `checkUpdate()` neue Versionen und zeigt „Neue Version verfügbar“. Den Platzhalter nicht ändern.

## Veröffentlichen

`.github/workflows/spiel-veroeffentlichen.yml` testet zuerst (Job `tests`; schlägt einer fehl, wird nicht veröffentlicht), kopiert dann nur `index.html`, `sw.js`, Manifest, Icons und `img/` nach `_site` (Tests/Server werden nicht veröffentlicht) und stempelt `APP_VER`. Push auf den Entwicklungszweig genügt; nach etwa 4–5 Minuten (Tests + Veröffentlichen) sieht der Spieler den Update-Hinweis. „Spiel testen“ läuft nur noch von Hand.

## Arbeitsweise und Vorlieben des Projekts

- **Bilder statt Emojis überall.** Neue Symbole mit Codex/GPT erzeugen (mehrere Aufträge parallel, `codex exec ... < /dev/null`, Stil-Vorgaben in `heroes-of-chiemgau/BILDER.md` und `tools/codex-bilder-prompt.md`). Codex kann nicht ins Projekt schreiben; die PNGs liegen unter `~/.codex/generated_images/…` und werden mit Pillow in WebP umgewandelt (Symbole 256 px, Figuren/Objekte 512 px, Stadtbilder 512 px mit WebP-Qualität 72, Geländetexturen höchstens 512 px und nahtlos). Danach in `EMOI` bzw. den Ladelisten eintragen und `BILDER.md` ergänzen.
- **Knöpfe symmetrisch und gleich groß; Gold und Rohstoffe immer sichtbar** (auch in Dialogen: `#rbar`/`.tbar`). Bild und Text in einer Zeile, vertikal mittig.
- **Messungen:** vorher sagen, wie lange sie dauern; höchstens 5 Minuten am Stück, längere in Etappen und dazwischen auf Nachrichten des Spielers achten. Die Skripte warten auf das Rundenende (`endTurn()`-Promise) statt aufs Zeitlimit – eine Partie auf der großen Karte rechnet sich in etwa 1 s.
- **Nach Balance-Änderungen Schwierigkeit messen** (`tests/schwierigkeit.js`, mindestens 200/300/200 Partien). Zielwerte Siegquote: leicht ≈ 7/8, normal ≈ 5/8, schwer ≈ 1/8, brutal ≈ 1/20 (`node tests/schwierigkeit.js 0 0 0 chiemgau 100`, fünfte Zahl = brutal). „Brutal“ spielt wie „schwer“ (`hardish(p)`), nur mit mehr Einkommen, Startmitteln und Helden.
- **Nach Änderungen am Zeichnen Tempo messen** (Richtwert-Test, bei Bedarf mit 4-facher CPU-Drosselung über CDP `Emulation.setCPUThrottlingRate`); die große Chiemgau-Karte weit herausgezoomt ist der schwierigste Fall.
- **Fehlersuche mit Spielständen des Spielers:** Im Menü „Spielstand zur Fehlersuche senden“ liefert einen Code `id-token`; abrufen mit `curl https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev/games/<id>?t=<token>` und den Stand im Browser per `localStorage.setItem('kk_auto',…)` + `A.resume()` nachstellen.
- **Spielverläufe auswerten:** Offline-Partien melden sich am Ende still beim Server (`autoReport`, abschaltbar in der Anleitung; lokal/Tests nur mit `UI.reportServer`). Liste: `curl "https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev/reports?k=$REPORT_KEY"` – der Schlüssel liegt als Umgebungsvariable `REPORT_KEY` in den Einstellungen der Cloud-Umgebung (steht nicht im Repo; fehlt er, den Spieler bitten, ihn dort einzutragen); jeder Eintrag hat `id`/`token` wie ein gesendeter Spielstand.
- **Nach jedem Push den Workflow prüfen:** etwa 4–5 Minuten später „Spiel veröffentlichen“ abfragen (GitHub-MCP `actions_list`, Repo `sarn0ld/claude-playground-`, `list_workflow_runs`). Ist er rot: Protokoll holen (`get_job_logs`, `failed_only`), Ursache beheben, neu pushen und dem Spieler kurz Bescheid geben. Erst dann eine Änderung als „live“ melden. Wird eine gerade gepushte Änderung zurückgenommen, den noch laufenden Workflow dieser Version abbrechen (GitHub-MCP `actions_run_trigger`, `cancel_workflow_run`), damit sie nicht kurz live geht.
- **Changelog:** Jede für Spieler sichtbare Änderung bekommt einen Eintrag in `CHANGELOG` (index.html, fortlaufende Nummer, ein kurzer Halbsatz). Der Update-Hinweis zeigt ausklappbar „Was ist neu?“ mit den Einträgen, die die laufende Version noch nicht hat.
- Keine Spielernamen-Eingabe: Spielernamen sind die Namen der Starthelden.
- **Einrichtung eines neuen Spiels:** Held → Karte → Mitspieler (Typ, Held, Stufe, Team je Platz). Die Karte bestimmt die Zahl der Plätze (`nSlots()`).
- **Fairness neuer Karten/Startorte messen** (`tests/fairness-hh.js`, `tests/fairness-ffa.js`): Nord/Süd etwa 50:50, an Tag 15 jeder Startort etwa 100 % des Teamdurchschnitts. Ungleiche Teams (4:2) dürfen unfair sein. Mit kleinen Läufen (12 Partien) Tendenzen prüfen, dann groß bestätigen.
