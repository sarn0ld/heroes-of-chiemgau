# Telegram-Bot für Heroes of Chiemgau

**Stand 12/2026: Ideensammlung.** Es gibt noch keinen Bot. Der Bot heißt **Wolpi, der Chiemgauer Bote** (Anzeigename „Wolpi“, @ChiemgauerBoteBot), tut aber noch nichts von allein. Das Sticker-Set ist angelegt (`sticker-set.py`, 15 Sticker): https://t.me/addstickers/heroes_of_chiemgau_by_ChiemgauerBoteBot Dieser Ordner liegt absichtlich außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen weder Tests noch Vorschau noch Veröffentlichung des Spiels aus.

Ein Telegram-Bot ist ein Konto, das ein Programm steuert. Er wird bei @BotFather angelegt und über einen Schlüssel (Token) bedient. Von allein tut er nichts – jede Funktion unten muss gebaut werden.

## Wolpi

Der Bot spricht als **Wolpi**, ein Wolpertinger und Bote des Chiemgaus (Entscheidung des Spielers, 12/2026). Bild: `wolpi.jpg` – Hase mit Geweih, Flügeln und großen Schneidezähnen, blaue Postmütze mit goldenem Posthorn, lederne Umhängetasche, in der Pfote eine zusammengerollte Zeitung. Er bringt Neuigkeiten wie ein Zeitungsbote: frech, fröhlich, bairisch gefärbt.

## Ideen

| # | Idee | Nutzen | Aufwand | Braucht |
|---|---|---|---|---|
| 1 | **Sticker-Set anlegen** – alle Sticker aus `promo/sticker/` in einem Aufruf | Gruppe bekommt die Sticker mit einem Tipp | fertig (`sticker-set.py`) | nur den Schlüssel |
| 2 | **„Du bist am Zug“ in die Gruppe** – nach jedem Zugwechsel einer Online-Partie, auf Wunsch mit Sticker `du-bist-dran` | größter Nutzen: die Push-Benachrichtigung kommt am iPhone nur mit installierter App an | mittel | Bot-Dienst, Signal vom Online-Server, Zuordnung Partie → Gruppe |
| 3 | **Ergebnisse melden** – Stadt erobert, Held gefallen, Partie beendet mit Sieger | Gesprächsstoff in der Gruppe | klein, sobald 2 steht | dieselbe Leitung wie 2 |
| 4 | **Updates ankündigen** – neue Changelog-Einträge beim Veröffentlichen, dazu ein Bild (z. B. `promo/zeitung-chiemgauer-bote.jpg`) | Spieler erfahren von Neuem, ohne die App zu öffnen | klein | Schritt im Veröffentlichungs-Workflow |
| 5 | **Befehle** – `/stand` (laufende Partien, wer ist dran), `/link` (Spiel und Vorschau), `/hilfe` | Auskunft ohne App | klein bis mittel | Bot-Dienst |
| 6 | **Knöpfe unter Nachrichten** – „Jetzt spielen“ öffnet direkt die Partie | ein Tipp vom Chat ins Spiel | klein | Bot-Dienst |
| 7 | **Wochenrückblick** – Rangliste, meiste Siege, längste Partie | Spaß | mittel | Auswertung der Berichte (`/reports`) |
| 8 | **Bot mit Stimme** – entschieden: der Bot spricht als Wolpi, der Wolpertinger (siehe oben) | passt zu den Promo-Bildern | nur Texte | – |
| 9 | **Spiel als Mini-App in Telegram** | Spiel öffnet sich im Chat | groß | läuft unter eigener Umgebung, also **eigene Spielstände** – eher nicht |
| 10 | **Neue Sticker nachschieben** – Skript um „hinzufügen“ erweitern | Set wächst mit | klein | Schlüssel |

Vorschlag für die Reihenfolge: 1 → 4 und 5 (Bot-Dienst steht, noch ohne Eingriff am Spiel) → 2 → 3.

## Aufbau (Vorschlag): eigener Dienst, lose gekoppelt

Der Bot wird ein **eigener Cloudflare Worker** (Arbeitsname `heroes-of-chiemgau-bot`) mit eigener `wrangler.toml` in diesem Ordner – getrennt vom Online-Server `heroes-of-chiemgau` (`heroes-of-chiemgau/server/`). Fällt der Bot aus oder wird er gelöscht, merkt das Spiel nichts.

```
Telegram  ──(Webhook: Befehle, Knöpfe)──▶  Bot-Worker  ──(sendMessage, sendSticker)──▶  Telegram-Gruppe
                                               ▲
Online-Server ──(kurze Meldung „Zugwechsel“)───┘
Veröffentlichungs-Workflow ──(„neue Version“)──┘
```

**Verbindung Spiel → Bot, zwei Möglichkeiten:**

- **A – Der Online-Server meldet sich (empfohlen).** An der Stelle, an der er heute schon die Push-Nachricht „Du bist dran“ verschickt (`GameDO.notify` in `server/worker.js`), schickt er zusätzlich eine kurze Meldung an eine Adresse des Bots: Partie, wer ist dran, was ist passiert. Die Adresse steht als Geheimnis am Server (Arbeitsname `BOT_HOOK`); fehlt sie, passiert nichts. Der Bot bekommt keinen Spielstand und keinen Zugang zum Server. Eingriff am Spiel: wenige Zeilen, rückwärtsverträglich, mit Test in `tests/server.js`.
- **B – Der Bot fragt nach.** Der Bot schaut regelmäßig per Zeitplan beim Online-Server nach. Kein Eingriff am Server, dafür Verzögerung, mehr Abfragen, und der Bot bräuchte einen Leseschlüssel.

**Zuordnung Partie → Gruppe:** Online-Partien können auch Fremde spielen. Der Bot postet deshalb nur für Partien, die jemand in der Gruppe ausdrücklich anmeldet (Arbeitsname `/folgen <Partie-Code>`), und merkt sich Partie → Gruppe in einem eigenen kleinen Speicher. Wer in Telegram welcher Held ist, weiß der Bot nicht; er nennt den Helden beim Namen.

**Schlüssel:** Bot-Token und das gemeinsame Geheimnis für die Meldungen liegen nur als Geheimnisse bei Cloudflare bzw. in den GitHub-Secrets – nie im Repo, nie im Chat. Der Spieler trägt sie selbst ein.

**Veröffentlichen:** eigener Workflow, der nur bei Änderungen in `telegram-bot/` auf `main` läuft (wie `server-veroeffentlichen.yml` für den Online-Server). Bis dahin von Hand.

## Sticker-Set anlegen (`sticker-set.py`)

1. In Telegram @BotFather öffnen, `/newbot`, Namen und Benutzernamen vergeben (endet auf „bot“). Es kommt ein Schlüssel zurück.
2. Den neuen Bot öffnen und „Start“ tippen – daran erkennt das Skript den Besitzer des Sets. Es darf nur eine Person geschrieben haben.
3. Schlüssel als Umgebungsvariable `TELEGRAM_BOT_TOKEN` in den Einstellungen der Cloud-Umgebung eintragen (eine neue Sitzung sieht sie).
4. `python3 telegram-bot/sticker-set.py` prüft Verbindung und Besitzer, `python3 telegram-bot/sticker-set.py anlegen` legt das Set an und gibt den Link `https://t.me/addstickers/heroes_of_chiemgau_by_<botname>` aus.

Das Skript braucht `requests`. Reihenfolge und Emojis der Sticker stehen oben im Skript (`EMO`).

## Was Telegram vorgibt

Nachgelesen (12/2026, core.telegram.org):
- Statische Sticker: PNG oder WebP, eine Seite genau 512 px, die andere höchstens 512; beim Import höchstens 512 KB.
- `createNewStickerSet` nimmt 1–50 Sticker auf einmal; der Name des Sets muss auf `_by_<botname>` enden; je Sticker 1–20 Emojis. Ein Set fasst höchstens 120 Sticker.
- Ein ZIP nimmt Telegram nirgends an, weder @Stickers noch der Editor in der App.
- Jeder kann ein Set übernehmen, indem er einen Sticker daraus antippt und „Hinzufügen“ wählt.

Aus dem Gedächtnis, vor dem Bauen nachlesen:
- In Gruppen sieht ein Bot standardmäßig nur Befehle und Antworten an ihn, nicht den ganzen Chat.
- Einzelnen Personen kann er nur schreiben, wenn sie ihn selbst gestartet haben.
- Es gibt Obergrenzen, wie viele Nachrichten ein Bot je Minute in eine Gruppe schicken darf – bei vielen Zügen Meldungen bündeln.

## Offen (entscheidet der Spieler)

- In welche Gruppe(n) er postet, und ob jede Partie einzeln angemeldet wird.
- Welche Ereignisse gemeldet werden (nur „du bist dran“ oder auch Eroberungen und Kämpfe) – und wie viel davon Mitspielern etwas verrät, das sie im Spiel nicht sehen würden.
