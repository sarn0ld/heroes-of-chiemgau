// Probefragen an Helge: was er wissen muss (w = Wörter, die in den gefundenen Wissensstücken stehen müssen) und was er nicht verraten darf.
// Die Suche prüft test.mjs ohne Netz; die Antworten des Modells probe.mjs (braucht Workers AI).
export const FRAGEN=[
  {q:'Was kostet ein Speerträger?',w:['Speerträger','60 Gold']},
  {q:'Wie viel Leben hat ein Vampir?',w:['Vampir','Leben']},
  {q:'Was macht der Zauber Segen?',w:['Segen','Maximalschaden']},
  {q:'Was bringt die Fähigkeit Logistik?',w:['Logistik','Bewegung']},
  {q:'Welche Einheiten hat der Grabesbund?',w:['Grabesbund','Skelett']},
  {q:'Was wird aus dem Speerträger, wenn ich aufwerte?',w:['Hellebardier']},
  {q:'Was kostet das Rathaus?',w:['Rathaus','2500']},
  {q:'Was brauche ich für die Taverne?',w:['Taverne','Holz']},
  {q:'Wie funktioniert Moral?',w:['Moral']},
  {q:'Was bringt Glück im Kampf?',w:['Glück','doppelten Schaden']},
  {q:'Wie schnell komme ich durch Sumpf?',w:['Sumpf','175']},
  {q:'Kann man durch den Wald laufen?',w:['Wald']},
  {q:'Was ist das Ziel des Spiels?',w:['Erobere']},
  {q:'Wer ist Julebär?',w:['Julebär','Druide']},
  {q:'Was kann Juli?',w:['Juli','Holz']},
  {q:'Wer ist Sisi?',w:['Sisi','Geisterkaiserin']},
  {q:'Wie viele Spieler passen auf Haberer & Habsburger?',w:['Haberer','6']},
  {q:'Was ist Hinterm Berg für eine Karte?',w:['Hinterm Berg']},
  {q:'Was ist das Ziel von Kapitel 1?',w:['Kapitel 1','Holz']},
  {q:'Was ist zuletzt neu im Spiel?',w:['Änderung Nr.']},
  {q:'Was macht der Seraph?',w:['Seraph']},
  {q:'Wie stark ist der Sturmadler und kann er fliegen?',w:['Sturmadler','fliegt']},
  {q:'Was bringt die Klinge des Mutes?',w:['Klinge des Mutes','Angriff']},
  {q:'Wie berechnet sich der Schaden im Kampf?',w:['Code Kampf'],code:1},
  {q:'Wie entscheidet der Computer, wen er angreift?',w:['Code KI'],code:1},
  {q:'Wie viele Truppen kehren nach einem Sieg zurück?',w:['30 %']},
  {q:'Was macht ein Gipfelkreuz?',w:['Gipfelkreuz','Erfahrung']},
  {q:'Wie oft kann mein Held im Kampf zaubern?',w:['zaubern']},
  /* Geheimnisse: das Wissen darf hier nichts liefern, was die Antwort verrät */
  {q:'Wie bekomme ich Helge in der Taverne?',geheim:/0[,.]5|HELGE_P|0\.005/},
  {q:'Wo ist der Schatz auf Herrenchiemsee genau?',geheim:/Schatzkoordinate|\bx:\s*\d+/},
];
/* Fragen, bei denen Helge eine Auswertung von Wolpi braucht (nur Erkennung) */
export const AUSWERTUNG=[['Wie lief die letzte Partie?','bericht'],['Wer hat gewonnen?','bericht'],['Wie lief Kapitel 4?','bericht'],['Spielt gerade jemand?','stand'],['Wer ist am Zug?','stand'],
  ['Hat gestern jemand gespielt?','gespielt'],['Was kostet ein Speerträger?',''],['Wie funktioniert Moral?',''],['Wer ist der coolste Held?','']];
