/* Was Wolpi selbst dazugelernt hat – nur auf Nachfrage („Wolpi, was kannst du Neues?“), nie von selbst (Wunsch des Spielers).
   Bei jeder neuen Fähigkeit, die man im Chat ausprobieren kann, hinten einen Eintrag anhängen: fortlaufende Nummer, Datum, ein Satz in Wolpis Worten
   mit einem Beispiel zum Nachmachen. Keine Kleinigkeiten (umformulierte Sätze, Fehlerbehebungen). */
export const WOLPI_NEU=[
  [1,'11.12.','Ich verstehe ganze Fragen: „Wer hat gewonnen?“, „Was ist neu?“, „Wo kann ich spielen?“, „Hast du einen Tipp?“'],
  [2,'11.12.','Ich merke mir, worum es gerade ging: Nach „Gibt es Solo-Partien?“ meint „Wann war die letzte?“ das letzte Einzelspiel.'],
  [3,'11.12.','Berichte nach Gerät: „Letztes Spiel auf dem Pixel 8“ oder „Analyse iPhone mini“.'],
  [4,'11.12.','Gezielt ein Kapitel: „Wie lief Kapitel 4?“ – und mit „und die davor?“ blättere ich zurück.'],
  [5,'11.12.','Wer wann gespielt hat: „Hat gestern nach 20 Uhr jemand gespielt?“, „diese Woche“, „am Wochenende“.'],
  [6,'11.12.','Wie ein Gerät über mehrere Partien spielt: „Wie spielt das Pixel 8?“ – mit Bilanz, Brezen und einem Tipp.'],
  [7,'11.12.','Fünfzig doofe Tipps statt fünfzehn, und keiner kommt zweimal hintereinander.'],
  [8,'11.12.','Bestmarken: „Wer ist der Beste?“ (ich weiche aus), „Wer hat die längste Partie gespielt?“, „Wer hat am schnellsten gewonnen?“'],
  [9,'11.12.','Ich plaudere ein bisschen: „Was geht?“, „Soll ich heute noch spielen?“ – und ich weiß, dass HoC das Spiel ist.'],
  [10,'12.12.','Diese Liste hier: „Wolpi, was kannst du Neues?“'],
  [11,'12.12.','Fehler und Wünsche fürs Spiel schreibe ich auf: „Wolpi, ich habe einen Bug gefunden: …“ oder „Wolpi, ich wünsche mir …“'],
  [12,'12.12.','Mehr Geplauder: Witze, Orakel für Ja-Nein-Fragen („Gewinne ich heute?“) und Fragen über mich („Was für ein Tier bist du?“)'],
  [13,'12.12.','Ich weiß, wer schon gegen brutale Computer gewonnen hat – auch je Karte: „Hat es schon wer auf brutal gepackt?“, „Auch hinterm Berg?“'],
  [14,'22.12.','Der Wochenbote auf Nachfrage: „Wie war die Woche?“, „Wann kommt der nächste Wochenbote?“ – und „Wie viele Spiele gab es diese Woche?“']];
export const neuesVonWolpi=(kopf,n)=>{const l=WOLPI_NEU.slice(-(n||6)).reverse(),mehr=WOLPI_NEU.length-l.length;
  return kopf+'\n\n'+l.map(e=>'• '+e[2]).join('\n\n')+(mehr>0?'\n\n… und '+mehr+' ältere Kunststücke. Alles, was ich kann: /hilfe':'')};
