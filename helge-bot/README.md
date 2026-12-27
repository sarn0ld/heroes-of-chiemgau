# Helge – der geheime Held aus der Taverne (Telegram-Bot mit Sprachmodell)

**Stand 12/2026: in Betrieb als @HelgeOfChiemgauBot** (von Hand aus dem Sitzungs-Zweig hochgeladen, Geheimnisse bei Cloudflare eingetragen, Webhook angemeldet). Zweiter Telegram-Bot neben Wolpi. Wolpi ist ein Stichwort-Programm, Helge antwortet über ein kleines Sprachmodell bei Cloudflare (Workers AI) auf echte Fragen zum Spiel und erzählt Auswertungen, die Wolpis Code ausrechnet. Eigener Worker `heroes-of-chiemgau-helge`, eigener Ordner, eigener Workflow. Der Ordner liegt außerhalb von `heroes-of-chiemgau/`: Änderungen hier lösen beim Spiel nichts aus.

## Figur (Wünsche des Spielers, 12/2026)

- Helge ist der geheime Gast aus der Taverne (im Spiel `HELGE`): drahtiges Echsenwesen, Flussritter vom Inn. Er ist der coolste Held und weiß das. Er redet **trocken, lustig, schräg und selbstbewusst**, ist im Herzen aber freundlich.
- **Lockeres Hochdeutsch, kein Dialekt** (Ruhrpott ausprobiert und wieder weg, Wunsch des Spielers). Die Anrede gibt der Code vor (`ANREDEN`, `anrede` in `persona.mjs`): reihum je Chat Kollege, Alter, mein Lieber, Digger, Meister, Chef, Diggie, Freundchen, Knabe, Herzchen; jede zweite Antwort ohne. Das Modell wählte sonst fast immer „Diggie“. Hängt es die Anrede in Klammern an, entfernt `glatt` sie.
- **Länge passend zur Frage (Wunsch des Spielers: nicht zu wortkarg):** Ja/Nein und Geplänkel gern nur ein Wort („Jau.“, „Nö.“, „Nie nicht.“), einfache Fakten ein kurzer Satz mit kessem Nachsatz, Erklärungen und Spielberichte zwei bis drei Sätze. Das Modell darf höchstens 220 Token (mit Notiz fürs Gedächtnis) schreiben, `glatt` kürzt auf 500 Zeichen. Das Nachdenken des Modells ist abgeschaltet (`enable_thinking:false`), das spart Zeit und rund drei Viertel der Neurons.
- **Wolpi:** Helge kennt ihn und ist ihm gegenüber ein bisschen überheblich, aber gutmütig. **Die beiden reagieren nicht aufeinander** (sonst schaukelt es sich hoch). Bots sehen sich in Telegram ohnehin nicht, und Helge schweigt außerdem auf Antworten an Wolpi und auf Sätze, die Wolpi zuerst ansprechen („Wolpi, wer ist Helge?“). Wolpi nennt Helge nicht beim Namen. Höchstens deutet er an, dass „ein gewisses Echsenwesen“ sich für klüger hält (eine Fassung von `zuSchwer` in `sprueche.mjs`).
- **Ehrlich:** Auf Nachfrage sagt Helge, dass er eine KI ist.
- **Geheimnisse (Wunsch des Spielers):** Mechanik im Prinzip ja, versteckte Einzelheiten nicht genau. Er sagt also „mit Glück in der Taverne, selten“, aber keine 0,5 %. Ebenso keine Zufallschancen, internen Formeln, Schwellen der Computer-Gegner, Fundorte oder Kampagnenlösungen, nur ungefähr. Was man im Spiel ohnehin sieht (Kosten, Werte, Zauber), nennt er genau.
- **Rückfragen:** Er versteht Nachfragen wie „und der?“, „und aufgewertet?“, „und die davor?“. Dafür merkt er sich je Chat die letzten vier Fragen und Antworten (30 Minuten), und die Suche nimmt bei kurzen Fragen die vorige dazu.
- **Rückgrat (12/2026):** Er redet niemandem nach dem Mund, hält bei Unsinn frech dagegen und gibt nur Fehler zu, die das Wissen wirklich zeigt.
- **Abwechslung (12/2026):** Dasselbe Emoji nicht in zwei Antworten hintereinander (`andresEmoji`), und für „weiß ich nicht“ gibt der Code reihum einen Vorschlag vor (`WEISSNICHT`) – nur bei Nachrichten mit Fragezeichen; auf Sprüche soll er kontern (ohne diese Trennung antwortete er am 22.12. auf jedes Geplänkel mit „weiß ich nicht“).
- **Knecht Rödrecht (Gag, Wunsch des Spielers, 12/2026):** Eine Person aus der Gruppe spricht er jedes zweite Mal so an. Wer das ist, steht nur als Nummer in seinem Gedächtnis (`knecht`), nie im Repo. Festlegen: auf eine Nachricht der Person antworten mit „Helge, das ist Knecht Rödrecht“; oder die Person sagt selbst „Helge, ich bin Knecht Rödrecht“ (nur, solange noch niemand so heißt). Kein Gerücht, keine Figur im Spiel – so will es der Spieler.

## Nachschlagewerk (`nachschlagewerk.js`, Wunsch des Spielers, 12/2026)

Rund 70 vorbereitete Stücke mit Regeln und Details, die weder in den Daten-Tabellen noch in der Anleitung stehen (Bewegung, Fähre, Wochenwechsel, Taverne, Flucht, Schaden, Moral, Schwierigkeit, Orte der Karten, Zauberwirkung, Online-Spiel …). Sie gehen nicht in jede Frage mit, sondern nur bei passender Frage (im Schnitt rund 600 Zeichen mehr). `wissen-bauen.js` baut sie mit ein. Neue Regel: Eintrag in `REGELN` mit Suchwörtern im Titel `t`, Text `x` und Belegen `b` – Textstellen, die in `index.html` stehen müssen. Fehlt ein Beleg, hat sich die Regel geändert und der Bau bricht ab: Text prüfen, Beleg nachziehen. Schatz- und Artefaktorte sowie versteckte Kampagnen bleiben draußen.

## Synonyme und Tippfehler (Wunsch des Spielers, 12/2026)

`synonyme.mjs`: andere Wörter für dasselbe (Dialekt, Englisch, Abkürzungen, weit entfernte Schreibweisen), eine Zeile je Begriff: `was die Leute schreiben > wonach gesucht wird`. Alltagswörter („einfach“, „heute“) dort nicht eintragen, sie verfälschen jede Frage. Einfache Tippfehler, gleich klingende und getrennt geschriebene Wörter („Vampier“, „Speer träger“) erkennt `vermutet` in `suche.mjs` selbst: Nur Wörter, die im Wissen gar nicht vorkommen, werden mit den Titelwörtern verglichen; das Modell bekommt dazu den Hinweis „Vermutlich gemeint: …“. Trifft es ein harmloses Wort, dieses in `ALLTAG` eintragen.

## Bilder schicken (`bild.mjs`, Wunsch des Spielers, 12/2026)

„Zeig mir den Vampir“, „Wie sieht der Seedrache aus?“, „ein Bild von ihm“, „zeig mal ein Bild von dir“: Der Code sucht das Bild (`bilder.mjs`, von `wissen-bauen.js` erzeugt; versteckte Völker fehlen dort), das Modell schreibt nur den Spruch. Bilder gibt es **nur auf ausdrücklichen Wunsch** (Spieler, 12/2026), nie bei gewöhnlichen Fragen („Was kostet ein Vampir?“) und beim Mitlesen nur bei eindeutiger Bitte. Geschickt wird die Adresse auf der veröffentlichten Seite per `sendSticker` (WebP mit durchsichtigem Hintergrund), sonst `sendPhoto`, sonst steht die Adresse im Text. Gebäude und Volk zusammen („Kneipe der Untoten“ = Totenschenke) löst `volksBau` auf, auch bei Fragen ohne Bild. Spitznamen schlägt er in seinem Gedächtnis für diesen Chat nach („Bild vom Knecht“ → David). Im Merkzettel: `bild:`, `bildfoto:` oder `bildfehler:` und der Name; `/frage` liefert `bild`.

„Sag nochmal“ (`NOCHMAL`): Er bekommt das alte Gespräch bis zu einem Tag zurück und nennt erst die Sache, dann seinen Spruch.

## Echte Geschichte (`geschichte.js`, Wunsch des Spielers, 12/2026)

Von Hand geschriebene, nachgeprüfte Stücke zu den Vorbildern der Helden und zu Leuten aus der Gegend (`a:'geschichte'`, Titel „Echte Geschichte: …“). Neues dort eintragen, vorher nachprüfen, Sagen und Umstrittenes kennzeichnen, keine lebenden Personen. Bei Fragen ohne Bezug zur Geschichte zählen die Stücke in der Suche weniger. Nichts zu Sagengestalten der versteckten Kampagne.

## Kampagnen-Tipps (`kampagne.mjs`, Wunsch des Spielers, 12/2026)

„Wie schaffe ich Kapitel 3?“, „… als Abt?“, „Warum ist Stefan so stark?“: `tippFrage` erkennt das Kapitel (Nummer, Titel, Held) und sucht ein bis zwei Tipps aus der abgesegneten Liste `TIPPS`; das Modell sieht nur diese. „Und sonst?“ bringt die nächsten (Stand je Chat unter `tipp:<chat>`). Fragen nach Täter, Versteck oder Ende blockt er ab. Die Tipps stehen absichtlich nicht im Wissen, sonst plaudert er alles auf einmal aus. Ändert sich ein Kapitel, Liste nachziehen. Nur die erste Kampagne; bei der zweiten eigene Tipps ergänzen und Kapitelnummern unterscheiden. Im Merkzettel `tipp:<kapitel>`.

**Vorgegebene Helden:** In Kapitel 2 spielt jeder Arne, „Arne hat gewonnen“ sagt also nicht, wer gespielt hat (Wunsch des Spielers, 12/2026). `ohneHeld` schreibt Wolpis Berichte zu Kampagne und Tutorial um („Kapitel geschafft/verloren an Tag …“), `HELDFEST` sagt es dem Modell; Einzel- und Online-Spiele bleiben unverändert.

**Spieler mit Heldennamen:** „Sauber, Julebär!“ oder „Das war Arne“ nach einer Partie meint den Menschen (`spielerGemeint`): glauben und gratulieren, nicht belehren. **„Sei still“** direkt an ihn (`RUHE`): ein kurzer Satz ohne Modell, dann liest er nicht mehr mit. **Grüße** (`GRUSS`) spricht er selbst aus, sie gehen nicht an Wolpi (sonst Wunschzettel).

**Glückwünsche ohne Namen** (`GRATU`): gemeint ist die Person aus dem Gespräch, sonst nachfragen; Lob löst keine weiteren Tipps aus (`NURLOB`). **Herkunft** (`HERK`, `HERKUNFT`): abgesegnete kleine Geschichte, nur auf Nachfrage. **Zahmer** (`ZAHM`): Auf „sei nicht so frech“ ist er in diesem Chat 5 Minuten netter (`ZAHM_ZEIT`), danach wieder wie immer; „sei wieder frech“ hebt es auf.

**Aufgaben (`AUFGABEN`):** „Wo ist der Wipfel?“, „Was muss ich in Kapitel 2 machen?“ beantwortet er zuerst mit dem, was zu tun ist, wo und wer es bewacht (nur, was das Spiel selbst zeigt; Lage des Verstecks bleibt geheim). Nachfragen ohne Kapitel bleiben zwei Stunden beim letzten Kapitel. Ändern sich Ziele oder Wächter im Spiel, hier nachziehen.

**Bilder, wenn der Name nicht passt:** „irgendein Boss“ schickt einen zufälligen (`BOSSE`), Erfundenes wie „Bergdrache“ die Einheit mit dem ähnlichsten Wortende (`aehnlich`); „Ich meine …“ nach einer Bildbitte zählt noch dazu (`bildNachfrage`).

**Lebensgeschichte:** Der Kern (`HERKUNFT`) steht fest, beim Erzählen erfindet er jedes Mal etwas dazu; den Aufhänger lost der Code aus `EPISODEN` (persona.mjs) – neue einfach anhängen.

## Eigenes Gedächtnis (`erinnern.mjs`, Wunsch des Spielers, 12/2026)

Was ihm Leute im Chat erzählen (Spitznamen, Insider, Vorlieben, Abmachungen), merkt Helge sich selbst: Das Modell hängt an die Antwort eine Zeile „MERKE: …“, der Code trennt sie ab und speichert sie. Keine zweite Abfrage. „Helge, merk dir: …“ wird auch gespeichert, wenn das Modell die Zeile vergisst. Je Chat getrennt, höchstens 60 Einträge; mitgegeben werden alle bis 14, danach die neuesten acht und die passenden. „Was hast du dir gemerkt?“ zeigt es, „Vergiss das“, „Vergiss alles“ und „Vergiss, dass …“ löschen. Lesen für uns: `/log` → `gedaechtnis` (nur Gruppen) und `knecht` (ob die Person gemerkt ist).

**Kein Spielwissen im eigenen Gedächtnis:** Werte und Regeln kommen nur aus `wissen.json`, sonst könnte ihm jeder Falsches beibringen. Namen stehen nur in seinem Gedächtnis bei Cloudflare, nie im Repo.

## Wann antwortet er?

Im Einzelchat auf alles. In Gruppen nur, wenn er gemeint ist: sein Name im Satz („Helge, was kostet ein Speerträger?“), `@`-Erwähnung, eine Antwort auf eine Nachricht von ihm oder `/helge …`.

**Mitlesen in Gruppen (Wunsch des Spielers, 12/2026):** Helge ist in der Gruppe Admin und bekommt jede Nachricht (sonst ginge das nicht: der Privatmodus bei @BotFather ist an). Er merkt sich die letzten 8 Nachrichten der letzten 15 Minuten (`chat:<chat>`, ohne Namen; Personen nur als „Person 1, 2 …“) und gibt sie bei jeder Antwort zum Verständnis mit. **Nach jeder eigenen Antwort hört er mit:** die nächsten 3 Nachrichten, höchstens 5 Minuten lang (`nach:<chat>`, `MIT_N`, `MIT_ZEIT`), gehen ans Modell mit dem Hinweis „mitgelesen“ – greift die Nachricht seine Antwort auf, antwortet es normal (und das Fenster beginnt neu, **ungerufen aber höchstens zweimal hintereinander**, `MIT_FOLGE`), sonst nur „—“ und Helge bleibt still (Merkzettel `x:'mit still'`). Reine Reaktionen („ok“, „nice“, 😂; `NUR_REAKTION`) gehen gar nicht erst ans Modell, „Schnauze“ oder „sei still“ (`SEI_STILL`) beendet das Mithören. Nicht mitgelesen werden Nachrichten an Wolpi, Antworten an andere Leute und Befehle; mitgelesen gibt es keine Berichte von Wolpi und keine Grenz-Hinweise. Jede mitgelesene Nachricht kostet eine Modellabfrage (zählt zur Grenze). Antwortet jemand auf eine Nachricht von Wolpi und beginnt mit „Helge …“, ist Helge gemeint und bekommt Wolpis Nachricht als Bezug (Bots sehen einander sonst nie). Damit er in Gruppen mehr als Befehle sieht, muss er dort Admin sein (oder der Privatmodus bei @BotFather aus).

## Woher er sein Wissen hat

| Datei | Zweck |
|---|---|
| `wissen-bauen.js` | baut `wissen.json` aus dem Spiel (braucht Playwright): Einheiten mit Werten und Fähigkeiten, Fraktionen, Gebäude, Behausungen, Zauber, Artefakte, Heldenfähigkeiten, Gelände, Helden, Karten, die Anleitung aus dem Spiel, alle `CHANGELOG`-Einträge, Kapitelnamen und -ziele der Kampagne, dazu Code aus den Abschnitten Daten, Helden, Rundenablauf, Bewegung, Kampf, KI, Stadt, Aktionen |
| Grundwissen | ein Stück `a:'grund'` in `wissen.json` (~8000 Zeichen): Kernregeln, Fraktionen mit Einheiten, **alle Einheiten als Tabelle** (Fraktion, Stufe, Werte, Leben, Tempo, Preis oder „nicht kaufbar“, Besonderheiten), Gebäude, Behausungen mit Ausbau, Zauber, Fähigkeiten, Artefakte, Karten, alle Helden und Gegner mit Kurzbeschreibung. Geht **bei jeder Frage** mit (Wunsch des Spielers: mehr Überblick), damit er vergleichen kann und Rückfragen auflöst, auch wenn die Suche danebenliegt |
| `suche.mjs` | Stichwortsuche (BM25) im Worker selbst, also ohne Vektor-Datenbank. Sie liefert je Frage zusätzlich zum Grundwissen die besten Stücke bis ~10 000 Zeichen (mit Wolpi-Auswertung 4000). Code kommt nur bei „technischen“ Fragen dazu (Formel, berechnen, warum, Computer …), höchstens zwei Stücke |
| `persona.mjs` | Anweisung fürs Modell (`ANWEISUNG`) und feste Sätze (Begrüßung, müde, zu viele Fragen, Fehler) |
| `worker.mjs` | Telegram-Webhook `POST /tg`, Prüfung, ob er gemeint ist, Grenzen, Gesprächsfaden, Merkzettel |
| `fragen.mjs` | 30 Probefragen mit Wörtern, die im gefundenen Wissen stehen müssen, zwei Geheimnis-Fragen, dazu Gespräche mit Rückfragen (`GESPRAECHE`) |
| `test.mjs` | Tests ohne Netz und ohne Modell: `node helge-bot/test.mjs` |
| `probe.mjs` | stellt die Probefragen echt an Workers AI, Wolpis Teil läuft mit (braucht `CF_TOKEN` mit Recht Workers AI und `REPORT_KEY`): `node helge-bot/probe.mjs [modell|-] [anzahl] [gespräch]` |
| `anmelden.sh` | meldet die Adresse bei Telegram an und setzt die Befehle `/helge` und `/hilfe` |

**Geheimes bleibt draußen:** Was nicht in `wissen.json` steht, kann Helge nicht ausplaudern. Kampagnen- und Tutorial-Abläufe, Online-Spiel, Server, Berichte, Spielstände, Kartenaufbau und alles über Helge selbst werden nicht aufgenommen (`CODE_JA`, `GEHEIM` in `wissen-bauen.js`). Ein Test prüft das. Noch nicht freigegebene Völker (`FAC.….hid`, derzeit die Bergelfen) nimmt `wissen-bauen.js` ebenfalls heraus; wird das Volk freigegeben, den Test dazu streichen und `NEUES_VOLK` prüfen. **Nach Änderungen am Spiel** baut der Workflow das Wissen selbst neu. Lokal geht das mit `node helge-bot/wissen-bauen.js`.

**Alles, was Wolpi kann (`frageWolpi`):** Jede Frage geht zuerst still an Wolpis eigenen Code (`antworte` aus `telegram-bot/worker.mjs`, als Einzelchat). Seine Antwort wird abgefangen statt gesendet (`env.TG`), Wolpi liefert dazu, was er getan hat. Zählt die Antwort (`WOLPI_JA`: Bericht, Stand, gespielt, Neues, Bestmarken, Geräte, Statistik, Archiv, Spiel-Link, „was geht“), bekommt das Modell sie direkt an der Frage mit und fasst sie kurz zusammen. Im System-Teil hatte Gemma sie übersehen. Geplauder, Witze, „nicht verstanden“ und Wolpis Sätze über sich selbst zählen nicht. Wolpis Faden („und die davor?“, „und die Kämpfe?“) und Spitznamen liegen in Helges Gedächtnis unter `w:…`, Wolpis echtes Gedächtnis bleibt unberührt. Die Zahlen rechnet also immer Wolpis Code, das Modell erzählt nur. Wolpis Regeln (keine Namen, in Kampagne und Tutorial weder Fraktion noch Schwierigkeit, Testgeräte draußen) gelten damit auch hier.

## Modell, Kosten, Grenzen

- Modell in `wrangler.toml` → `MODELL` (Start: `@cf/google/gemma-4-26b-a4b-it`). Andere zum Vergleichen: `@cf/qwen/qwen3-30b-a3b-fp8`, `@cf/openai/gpt-oss-20b`, `@cf/mistralai/mistral-small-3.1-24b-instruct`.
- Workers AI: **10 000 Neurons pro Tag gratis** (um 0 Uhr Weltzeit wieder voll: im Winter 1 Uhr, im Sommer 2 Uhr deutscher Zeit). Gemessen (12/2026): Seit dem Grundwissen kostet eine Frage bei Gemma 4 ohne Nachdenken etwa 50 Neurons (vorher 10). Gratis sind damit rund 200 Fragen am Tag. Die eigene Grenze steht bei 600 und greift also erst danach, falls das Konto bezahlt wird. Im Gratis-Tarif sagt Helge nach etwa 200 Fragen „müde“ und nennt die Zahl. Eine Antwort braucht meist 0,5 bis 1,5 Sekunden, mit Wolpis Auswertung bis 4 Sekunden.
- **Ist das Kontingent aufgebraucht:** Mit dem Gratis-Tarif schlagen weitere Anfragen fehl, ohne dass Kosten entstehen. Helge sagt dann seinen Satz „müde“ (`aufgebraucht` erkennt den Fehler 4006). Mit dem Bezahl-Tarif würde weitergerechnet (0,011 $ je 1000 Neurons).
- Eigene Grenzen (`darf`): **600 Fragen pro Tag** insgesamt (`GRENZE_TAG`), **100 pro Chat und Stunde** (volle Uhrzeit-Stunde; danach beantwortet er auf „Bitte“ einmal pro Stunde die liegengebliebene Frage, `offen:<chat>` – darauf hinweisen tut er nicht; bei beiden Grenzen nennt er die Uhrzeit, ab der es weitergeht, `weiterUm`). Ist die Tagesgrenze erreicht, nennt Helge die Zahl („Das waren heute 600 Fragen. Feierabend …“). Ist Cloudflares Kontingent schon früher leer, nennt er die bis dahin gezählten Fragen.
- Gesprächsfaden: die letzten vier Fragen und Antworten je Chat, 30 Minuten lang (`VERLAUF`, `VERLAUF_N`; für Nachfragen wie „und der Vampir?“). Fehlersätze kommen nicht hinein.

## Merkzettel und Ausprobieren

- `GET /log?k=$REPORT_KEY` liefert die letzten 300 Fragen mit Antwort und benutzten Wissensstücken (`w`), **ohne Absender**, dazu die Zähler. Daraus lernt man, wo Helge danebenliegt.
- `GET /frage?k=$REPORT_KEY&q=…[&modell=…]` stellt eine Frage ohne Telegram und liefert Antwort, Wissen, Auswertung und Dauer.

## In Betrieb nehmen (macht der Spieler)

1. Bei @BotFather einen neuen Bot anlegen (Name „Helge“, Benutzername frei wählbar) und das Profilbild setzen.
2. Den Cloudflare-Token (`CLOUDFLARE_API_TOKEN` in GitHub, für Tests hier auch `CF_TOKEN`) um das Recht **Account → Workers AI → Read** erweitern.
3. Helges Bot-Schlüssel als GitHub-Secret **`HELGE_TELEGRAM_TOKEN`** eintragen. `REPORT_KEY` steht als GitHub-Secret schon für Wolpi da.
4. Auf `main` übernehmen. Der Workflow „Helge veröffentlichen“ lädt hoch, trägt die Geheimnisse ein und meldet den Webhook an.

## Neuerungen und Datum

- `wissen-bauen.js` holt das Datum jeder `CHANGELOG`-Nummer aus dem Git-Verlauf (erster Commit, der den Eintrag hinzufügt). Braucht die volle Geschichte (`git fetch --unshallow`; im Workflow `fetch-depth: 0`), sonst fehlt das Datum.
- Helge bekommt jedes Mal das heutige Datum und kann so „gestern“ oder „am 11.12.“ sagen. Bei Fragen nach Neuem sind die neuesten Änderungen immer im Wissen dabei.
- Was Helge selbst neu kann, steht in `HELGE_NEU` (`persona.mjs`) – er nennt es nur auf Nachfrage („Was kannst du Neues?“). Neues oben eintragen.
- Kurze Rückfragen: findet Wolpi zu „Und Kampagnen?“ nichts, fragt Helge ihn mit der Frage davor zusammen; „Wie stark ist der?“ nach mehreren Namen meint die zuerst genannte Einheit.

## Merkzettel

`/log?k=$REPORT_KEY` liefert `log` (Fragen und Antworten ohne Absender), `zettel` (Fehler und Wünsche fürs Spiel, die jemand Helge gesagt hat – erkannt von Wolpis Code) und `zaehler`. Bekannte Grenze: Zähler und Merkzettel werden gelesen und dann geschrieben; kommen zwei Nachrichten genau gleichzeitig, kann ein Eintrag verloren gehen (für einen Chat-Bot dieser Größe hingenommen).

## Sparsam testen

Der Spieler will beim Gratis-Tarif bleiben (12/2026). Tests mit dem echten Modell verbrauchen dasselbe Tageskontingent wie die Spieler (etwa 50 Neurons je Frage, rund 200 Fragen am Tag). Deshalb: zuerst `node helge-bot/test.mjs` (offline, kostenlos), danach live nur wenige gezielte Fragen; `probe.mjs` mit allen Probefragen (~40 Fragen ≈ 2000 Neurons) nur, wenn wirklich nötig.

## Ersatz: Groq

Ist Cloudflares Gratis-Kontingent für den Tag leer (Fehler 4006), fragt Helge Groq (https://console.groq.com, kostenlos, ohne Karte; Wunsch des Spielers 12/2026, kein Notbetrieb ohne Modell). Modelle der Reihe nach (`GROQ` in `worker.mjs`): `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b` – jedes hat eigene Limits: etwa 1000 Anfragen, aber nur rund 8000 Tokens pro Minute und 200 000 pro Tag. Weil Helges Auftrag lang ist, kürzt `groq()` das Wissen zur Frage auf etwa 2000 Zeichen (rund 4000 Tokens je Frage): grob eine Frage pro Minute und Modell, zusammen etwa 150 Fragen am Tag. Sind alle leer, sagt Helge „Feierabend“ mit Uhrzeit. Der Schlüssel liegt als Cloudflare-Geheimnis `GROQ_API_KEY` beim Worker (`printf '%s' "$GROQ_API_KEY" | npx wrangler secret put GROQ_API_KEY --config ../../helge-bot/wrangler.toml`), fehlt er, gibt es keinen Ersatz. Im Merkzettel steht dann bei `x` z. B. `groq:qwen/qwen3.8-27b`. Probe ohne Cloudflare-Verbrauch: `/frage?k=…&q=…&groq=1`. Groq speichert Anfragen standardmäßig nicht (Server in den USA).
