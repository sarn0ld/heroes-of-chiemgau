# Online-Server für Heroes of Chiemgau

Cloudflare Worker (`worker.js`) mit einem Durable Object pro Partie. Er speichert den Spielstand, prüft, wer am Zug ist,
und verschickt Web-Push-Nachrichten („Du bist dran“).

## API

| Methode | Pfad | Zweck |
|---|---|---|
| GET | `/vapid` | öffentlicher VAPID-Schlüssel für Push |
| POST | `/games` | neues Spiel `{state, cur, slots:[{name,human}]}` → `{id, tokens}` (ein geheimer Token je menschlichem Platz); Berichtskopien (alle Plätze `bericht`) dürfen statt `state` den gzip-gepackten Stand als Base64 `statez` schicken (gepackt gespeichert, beim Lesen entpackt) |
| GET | `/games/:id?t=TOKEN[&since=VERSION]` | Spielstand (oder `unchanged:true`) |
| PUT | `/games/:id?t=TOKEN` | Zug hochladen `{base, state, cur, over}` – nur wer dran ist, nur auf den aktuellen Stand |
| POST | `/games/:id/push?t=TOKEN` | Push-Abo des Spielers speichern |
| POST | `/reports` | Spielverlauf einer Offline-Partie melden `{id, token, meta}` (vorher per POST `/games` angelegt); die letzten 100 000 werden gemerkt (je Eintrag ein eigener Schlüssel) |
| GET | `/reports/lost?uid=KENNUNG` | „Verlorene Spiele“: letzte ersetzte Offline-Spiele eines Geräts (höchstens 10, je Partie der letzte `abort`; keine beendeten, keine Online-Partien), ohne Schlüssel; sucht in den neuesten 5000 Berichten (`LOST_SCAN`) |
| GET | `/reports?k=SCHLÜSSEL` | Liste der Spielverläufe – nur mit dem geheimen `REPORT_KEY` (`npx wrangler secret put REPORT_KEY`); neueste 1000, `&n=` bis 20000, `&since=<ms>` nur neuere, `&until=<ms>` nur ältere |
| GET | `/games/:id?k=SCHLÜSSEL` | Stand einer Partie zur Auswertung (nur lesen, mit `REPORT_KEY`), dazu `devs` = Gerät je Spielerplatz. Online-Partien stehen ab dem Anlegen in der Liste (`kind:'online'`) |
| POST | `/games/:id/live?t=TOKEN` | Live-Ereignisse des Spielers am Zug `{v, at, ev:[[…Zahlen]]}` – nur im Arbeitsspeicher, verfallen mit dem nächsten Zug |
| GET | `/games/:id/live?t=TOKEN&v=VERSION&since=N` | Live-Ereignisse ab Nr. N abholen (`{n, ev}`, oder `stale:true`, wenn der Zug schon zu Ende ist) |

## Veröffentlichen (einmalig)

Voraussetzungen in der Cloud-Umgebung: Umgebungsvariablen `CLOUDFLARE_API_TOKEN` (Vorlage „Edit Cloudflare Workers“)
und `CLOUDFLARE_ACCOUNT_ID`. Im Cloudflare-Dashboard muss unter „Workers & Pages“ einmal eine workers.dev-Subdomain angelegt sein.

```bash
cd heroes-of-chiemgau/server
npm install
node make-vapid.mjs > /tmp/vapid.txt                      # neues Schlüsselpaar, NICHT committen
grep VAPID_PUBLIC_KEY /tmp/vapid.txt | cut -d= -f2- | npx wrangler secret put VAPID_PUBLIC_KEY
grep VAPID_PRIVATE_JWK /tmp/vapid.txt | cut -d= -f2- | npx wrangler secret put VAPID_PRIVATE_JWK
npx wrangler deploy                                       # gibt https://heroes-of-chiemgau.<subdomain>.workers.dev aus
rm /tmp/vapid.txt
```

Im Alltag lädt der Workflow `server-veroeffentlichen.yml` den Server bei jedem Push auf `main` mit Änderungen an `worker.js`/`wrangler.toml` hoch – vorher laufen die Server-Tests (`node tests/server.js`).

Danach in `heroes-of-chiemgau/index.html` die Konstante `DEFAULT_SERVER` auf diese Adresse setzen, committen und pushen.

**Aktuell veröffentlicht:** https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev
Die Website (https://heroes-of-chiemgau.pages.dev) aktualisiert sich über GitHub Actions (`.github/workflows/spiel-veroeffentlichen.yml`); der Worker lässt sich dort über den Job `server` von Hand veröffentlichen.

Hinweis: `wrangler secret put` legt den Worker beim ersten Mal an, falls er noch nicht existiert.

## Lokal testen

```bash
node make-vapid.mjs > .dev.vars
npx wrangler dev --port 8787
# Spiel lokal ausliefern (Service Worker braucht http):
python3 -m http.server 8000 --directory ..
# im Browser: http://127.0.0.1:8000/index.html?server=http://127.0.0.1:8787
```
