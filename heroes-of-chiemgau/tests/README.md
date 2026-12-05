# Tests

```
node tests/run.js              # alle Tests (gut 2 Minuten)
node tests/run.js stadt kampf  # nur Tests, deren Name einen der Begriffe enthält
node tests/server.js           # Online-Server (server/worker.js) ohne Browser, unter 1 s
```

Voraussetzung: Node.js und Playwright mit Chromium (`npm i playwright && npx playwright install chromium`).

Der Lauf startet einen eigenen kleinen Webserver und öffnet jede Prüfung in einer frischen Browserseite in iPhone-Größe.
Eine Prüfung schlägt auch dann fehl, wenn dabei ein JavaScript-Fehler auftritt oder eine Datei fehlt (404).

Bereiche: Quelltext (doppelte Namen, fehlende Bilder/Sounds), Start und Karten (Chiemgau, Zufallskarten, Erreichbarkeit),
Bilder statt Emojis und Layout, Sicherheit, Bewegung und Kartenobjekte, Nächster-Knopf, Stadt (Bauen, Rekrutieren, Ausbau, Markt, Taverne),
Kampf (Auto-Kampf, Zauber, Kapitulation), Moral/Glück/Fähigkeiten, Heldentreffen, Speichern/Laden, Rundenende, Spielende,
komplette KI-Partien, Ton, Zoom, pixelgenaue Kartendarstellung und Tempo.

Auf GitHub laufen die Tests bei jedem Hochladen automatisch (Workflow „Spiel testen“). Der Tempo-Richtwert wird dort übersprungen,
weil fremde Rechner unterschiedlich schnell sind.
