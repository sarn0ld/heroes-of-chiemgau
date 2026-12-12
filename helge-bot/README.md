# Helge – der geheime Held aus der Taverne (Telegram-Bot mit Sprachmodell)

**Stand 12/2026: gebaut, noch nicht in Betrieb.** Zweiter Telegram-Bot neben Wolpi. Wolpi ist ein Stichwort-Programm, Helge antwortet über ein kleines Sprachmodell bei Cloudflare (Workers AI) auf echte Fragen zum Spiel und erzählt Auswertungen, die Wolpis Code ausrechnet. Eigener Worker `heroes-of-chiemgau-helge`, eigener Ordner, eigener Workflow. Der Ordner liegt außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen beim Spiel nichts aus.

## Figur (Wünsche des Spielers, 12/2026)

- Helge ist der geheime Gast aus der Taverne (im Spiel `HELGE`): drahtiges Echsenwesen, Flussritter vom Inn. Er ist der coolste Held und weiß das. Er redet **trocken, lustig, schräg und selbstbewusst**, ist im Herzen aber freundlich.
- **Hochdeutsch mit leichtem Ruhrpott-Einschlag** („dat“, „wat“, „hömma“, „Kollege“; sparsam). **Kein Bairisch.**
- **Kurz:** höchstens drei Sätze, kein Markdown. Das Modell darf nur 260 Token schreiben, `glatt` kürzt zusätzlich.
- **Wolpi:** Helge kennt ihn und ist ihm gegenüber ein bisschen überheblich, aber gutmütig. **Die beiden reagieren nicht aufeinander** (sonst schaukelt es sich hoch). Bots sehen sich in Telegram ohnehin nicht, und Helge schweigt außerdem auf Antworten an Wolpi und auf Sätze, die Wolpi zuerst ansprechen („Wolpi, wer ist Helge?“). Wolpi darf auf Helge verweisen, ihn aber nicht auslösen.
- **Ehrlich:** Auf Nachfrage sagt Helge, dass er eine KI ist.
- **Geheimnisse:** Wie man ihn in der Taverne bekommt, Fundorte, Kampagnenlösungen verrät er nicht.

## Wann antwortet er?

Im Einzelchat auf alles. In Gruppen nur, wenn er gemeint ist: sein Name im Satz („Helge, was kostet ein Speerträger?“), `@`-Erwähnung, eine Antwort auf eine Nachricht von ihm oder `/frag …`. Damit er in Gruppen mehr als Befehle sieht, muss er dort Admin sein (oder der Privatmodus bei @BotFather aus).

## Woher er sein Wissen hat

| Datei | Zweck |
|---|---|
| `wissen-bauen.js` | baut `wissen.json` aus dem Spiel (braucht Playwright): Einheiten mit Werten und Fähigkeiten, Fraktionen, Gebäude, Behausungen, Zauber, Artefakte, Heldenfähigkeiten, Gelände, Helden, Karten, die Anleitung aus dem Spiel, alle `CHANGELOG`-Einträge, Kapitelnamen und -ziele der Kampagne, dazu Code aus den Abschnitten Daten, Helden, Rundenablauf, Bewegung, Kampf, KI, Stadt, Aktionen |
| `suche.mjs` | Stichwortsuche (BM25) im Worker selbst, also ohne Vektor-Datenbank. Sie liefert je Frage die besten Stücke bis ~7000 Zeichen. Code kommt nur bei „technischen“ Fragen dazu (Formel, berechnen, warum, Computer …), höchstens zwei Stücke |
| `persona.mjs` | Anweisung fürs Modell (`ANWEISUNG`) und feste Sätze (Begrüßung, müde, zu viele Fragen, Fehler) |
| `worker.mjs` | Telegram-Webhook `POST /tg`, Prüfung, ob er gemeint ist, Grenzen, Gesprächsfaden, Merkzettel |
| `fragen.mjs` | 30 Probefragen mit Wörtern, die im gefundenen Wissen stehen müssen, und zwei Geheimnis-Fragen |
| `test.mjs` | Tests ohne Netz und ohne Modell: `node helge-bot/test.mjs` |
| `probe.mjs` | stellt die Probefragen echt an Workers AI (braucht `CF_TOKEN` mit Recht Workers AI): `node helge-bot/probe.mjs [modell] [anzahl]` |
| `anmelden.sh` | meldet die Adresse bei Telegram an und setzt die Befehle `/frag` und `/hilfe` |

**Geheimes bleibt draußen:** Was nicht in `wissen.json` steht, kann Helge nicht ausplaudern. Kampagnen- und Tutorial-Abläufe, Online-Spiel, Server, Berichte, Spielstände, Kartenaufbau und alles über Helge selbst werden nicht aufgenommen (`CODE_JA`, `GEHEIM` in `wissen-bauen.js`). Ein Test prüft das. **Nach Änderungen am Spiel** baut der Workflow das Wissen selbst neu. Lokal geht das mit `node helge-bot/wissen-bauen.js`.

**Auswertungen:** Fragt jemand nach der letzten Partie, wer gerade spielt oder wer wann gespielt hat (`auswertungArt`), holt Helge Wolpis fertigen Text (`letzterBericht`, `standText`, `gespieltText` aus `telegram-bot/worker.mjs`) und gibt ihn dem Modell als AUSWERTUNG mit. Die Zahlen rechnet also immer Wolpis Code, das Modell erzählt nur. Wolpis Regeln (keine Namen, in Kampagne und Tutorial weder Fraktion noch Schwierigkeit, Testgeräte draußen) gelten damit auch hier.

## Modell, Kosten, Grenzen

- Modell in `wrangler.toml` → `MODELL` (Start: `@cf/google/gemma-4-26b-a4b-it`). Andere zum Vergleichen: `@cf/qwen/qwen3-30b-a3b-fp8`, `@cf/openai/gpt-oss-20b`, `@cf/mistralai/mistral-small-3.1-24b-instruct`.
- Workers AI: **10 000 Neurons pro Tag gratis** (ab 01:00 deutscher Zeit wieder voll). Eine Frage mit ~3000 Token Wissen kostet bei Gemma 4 etwa 30 Neurons, also rund 300 Fragen am Tag. Auswertungen kosten etwa das Doppelte.
- **Ist das Kontingent aufgebraucht:** Mit dem Gratis-Tarif schlagen weitere Anfragen fehl, ohne dass Kosten entstehen. Helge sagt dann seinen Satz „müde“ (`aufgebraucht` erkennt den Fehler 4006). Mit dem Bezahl-Tarif würde weitergerechnet (0,011 $ je 1000 Neurons).
- Eigene Grenzen (`darf`): **300 Fragen pro Tag** insgesamt, **20 pro Chat und Stunde**.
- Gesprächsfaden: die letzten zwei Fragen und Antworten je Chat, 15 Minuten lang (für Nachfragen wie „und der Vampir?“).

## Merkzettel und Ausprobieren

- `GET /log?k=$REPORT_KEY` liefert die letzten 300 Fragen mit Antwort und benutzten Wissensstücken (`w`), **ohne Absender**, dazu die Zähler. Daraus lernt man, wo Helge danebenliegt.
- `GET /frage?k=$REPORT_KEY&q=…[&modell=…]` stellt eine Frage ohne Telegram und liefert Antwort, Wissen, Auswertung und Dauer.

## In Betrieb nehmen (macht der Spieler)

1. Bei @BotFather einen neuen Bot anlegen (Name „Helge“, Benutzername frei wählbar) und das Profilbild setzen.
2. Den Cloudflare-Token (`CLOUDFLARE_API_TOKEN` in GitHub, für Tests hier auch `CF_TOKEN`) um das Recht **Account → Workers AI → Read** erweitern.
3. Helges Bot-Schlüssel als GitHub-Secret **`HELGE_TELEGRAM_TOKEN`** eintragen. `REPORT_KEY` steht als GitHub-Secret schon für Wolpi da.
4. Auf `main` übernehmen. Der Workflow „Helge veröffentlichen“ lädt hoch, trägt die Geheimnisse ein und meldet den Webhook an.
