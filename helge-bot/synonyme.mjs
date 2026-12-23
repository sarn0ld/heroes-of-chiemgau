// Andere Wörter für dasselbe (Wunsch des Spielers, 12/2026): links, was die Leute schreiben (Wörter oder Wendungen, mit Komma getrennt), rechts die Wörter, nach denen gesucht wird.
// Einfache Tippfehler gehören nicht hierher – die fängt suche.mjs selbst ab (vermutet). Hier stehen nur Synonyme, Dialekt, Abkürzungen, englische Begriffe und Schreibweisen, die zu weit weg liegen.
// Ein Test prüft, dass jedes Zielwort im Wissen vorkommt.
export const SYN=`
kohle, knete, zaster, moos, moneten, geld, geldbeutel, kies, schotter, taler, münzen, money, cash, euro > Gold Einkommen
pleite, blank, geldnot, geldsorgen, kein geld > Gold Einkommen Marktplatz
bretter, balken, baumstämme, stämme, brennholz, wood > Holz
eisen, metall, stahl, ore > Erz
kristall, kristalle, crystal, salzbergwerk, salz > Salz Saline
rohstoffe, ressourcen, ressource, resourcen, resurcen, material, materialien, resis > Rohstoffe Minen
bergwerk, stollen, goldmine, goldmienen, mienen, miene, bierbrauerei, holzmine > Mine Minen
händler, laden, shop, kaufmann, umtauschen, eintauschen, handeln, handel, traden, börse, markt > Marktplatz
wirtshaus, wirtschaft, kneipe, gasthaus, gasthof, wirt, boazn, bar, beisl, tavern, taverna > Taverne
söldner, heuern, anheuern, einstellen, neuer held, neuen helden, held kaufen, helden kaufen, zweiter held, zweiten helden, mehr helden > Taverne anheuern
recke, recken, hero, heroes, anführer, feldherr, general, charakter, charaktere, figur, figuren > Held Helden
burg, festung, schloss, dorf, ort, castle, siedlung > Stadt Städte
einnehmen, stürmen, überfallen, plündern, besetzen, reinrennen, klauen > erobern Belagerung
mauer, mauern, katapult, katapulte, rammbock, belagern, siege > Belagerung
häuser, haus, bauwerk, bauwerke, bude, building, bauen, baun > Gebäude Bauen
zitatelle, citadelle, citadel, burgmauer > Zitadelle
rathaus, gemeindehaus, bürgermeister, townhall > Rathaus
kapitool, capitol, kapitoll > Kapitol
zauberschule, zaubergilde, magiergilde, magierturm, zauberturm, gilde, mage guild > Magiergilde
unterkunft, kaserne, kasernen, zwinger, stall, hütte, hütten, dwelling > Behausung Behausungen
soldaten, soldat, krieger, viecher, viech, männer, kämpfer, armee, heer, trupp, kreaturen, einheit, units, unit, mannen > Truppen Einheiten
rekrutieren, anwerben, ausbilden, nachschub, truppen kaufen > Truppen kaufen Zuwachs
upgrade, upgraden, updaten, aufleveln, aufwerten, verbessern, aufgradieren, ausbauen > Ausbau aufrüsten
abhauen, wegrennen, weglaufen, türmen, flüchten, verdrücken, verpissen, rückzug, davonlaufen, retreat, fliehn, abziehen > Flucht fliehen
aufgeben, ergeben, kapitulieren, surrender, weiße fahne, kapitulazion > Kapitulation
tot, gestorben, gefallen, verreckt, draufgegangen, krepiert, verlorener held, held verloren, held weg, gekillt, hops > Held besiegt
wiederbeleben, wiederholen, zurückholen, wiederkriegen, auferstehen > zurückholen besiegt
level, lvl, levelup, leveln, stufenaufstieg, aufsteigen, aufstieg > Stufen Erfahrung
xp, ep, exp, erfahrungspunkte, erfarung, experience > Erfahrung
sprit, reichweite, schritte, felder, laufweite, weit laufen, wie weit, bewegungspunkte, bewegungspunkt, zugweite, movement, laufen > Bewegung
boot, schiff, dampfer, überfahrt, übersetzen, überqueren, fährt, ferry, insel, inseln > Fähre
nebel, dunkel, unsichtbar, aufdecken, erkunden, sichtweite, fog > Sicht Nebel
schiessen, schießen, ballern, schützen, schütze, fernkämpfer, bogen, ranged, distanz, distanzkampf > Fernkampf
nahkämpfer, prügeln, hauen, zuhauen, melee, draufhauen > Nahkampf Angriffskunst
damage, dmg, schadn, aua, wumms, haut rein > Schaden
rüstung, abwehr, deffen, deff, defence, defense, schutz > Verteidigung
attacke, attack, angrif, att > Angriff
gegenschlag, konter, zurückhauen, vergeltung, gegenangriff, kontern > Rückschlag
stimmung, laune, motivation, angst, zögert, zögern, moralisch > Moral
massel, dusel, luck, schwein gehabt, kritisch, crit, krit, glückstreffer, pech > Glück
spell, spells, zaubersprüche, zauberspruch, hexerei, magie, zaubern, hexen > Zauber
manapunkte, zauberpunkte, zauberkraft, mana leer, kein mana > Mana
feuerball, feuer, feuerzauber, explosion, fireball > Inferno
gewitter, donner, blitz, blitze, lightning > Blitzschlag
heilen, heilung, heilzauber, gesund, heilig, wiederbelebn > Wiederbelebung
schneller machen, beschleunigen, turbo, haste > Eile
bremsen, langsamer, verlangsamung, slow > Verlangsamen
pfeil, lichtpfeil > Magischer Pfeil
skill, skills, talent, talente, begabung, perk, perks, eigenschaft > Fähigkeit Fähigkeiten
verwundete, sanitäter, arzt, doktor, lazarett, sani, lazaret > Feldscher Lazarett
späher, scout, kundschafter, fernglas > Aufklärung
artefakte, gegenstand, gegenstände, item, items, ausrüstung, loot, beute, relikt > Artefakt
stiefel, schuhe, wanderschuhe, boots > Siebenmeilenstiefel
schwert, klinge, säbel, dolch > Klinge des Mutes
truhe, kiste, schatzkiste, schatztruhe, chest > Schatztruhe
camp, feuerstelle, alm, almhütte > Lagerfeuer
kirche, kircherl, kapellen, beten, gebet, wallfahrt > Kapelle Wallfahrtskirche
kreuz, gipfel, berggipfel, bergkreuz, gipfelkreutz > Gipfelkreuz
wasserquelle, quelle, badria, therme > Brunnen Heilquelle
marterl, bildstock, wegkreuz, tempel, altar > Schrein
ausblick, aussicht, aussichtsturm, fernsicht > Aussichtspunkte Aussichtsplattform
monster, bestien, bestie, mobs, mob, viechzeug, wache, wachen, bewacher, bewacht > Kreaturen Wächter
endgegner, endboss, bossgegner, oberboss, chef gegner > Boss
überlaufen, mitkommen, beitreten, anschließen, überreden, joinen, verhandeln > Kreaturen anschließen Diplomatie
wochenbeginn, montag, neue woche, wochenwechsel, nachwachsen, wachsen, wachstum > Wochenanfang Zuwachs
steuer, einnahmen, einkommen, verdienen, pro tag, income, verdienst > Einkommen Steuern
ki, ai, cpu, bot gegner, computergegner, npc, rechner, pc > Computer
easy, babyleicht, anfängerstufe > leicht Schwierigkeit
hard, schwierig, schwerer > schwer Schwierigkeit
unschaffbar, unmöglich, brutaler, brutalo, härteste, extrem > brutal Schwierigkeit
schwierigkeitsgrad, schwierigkeitsstufe, difficulty > Schwierigkeit
anfänger, einsteiger, neuling, noob, newbie, beginner, grundlagen, erklärung, how to > Tutorial Tipps Anfang
taktik, strategie, tips, tip, tipp, tricks, trick, kniff, ratschlag, empfehlung, besser spielen > Tipps Strategie
multiplayer, mehrspieler, zusammen spielen, gegeneinander, miteinander, koop, coop, kumpel, mitspieler, gemeinsam > online Freunden
einladungslink, invite, link schicken, beitreten online > Einladung Online
hotseat, ein handy, einem handy, gleiches handy, selben handy, selbes gerät > abwechselnd Gerät
sichern, abspeichern, savegame, save, spielstände, weiterspielen > Speichern Spielstand
installieren, app, herunterladen, downloaden, download, playstore, appstore, homescreen > installieren Links
webseite, website, homepage, url, adresse > Links Adresse
changelog, neuerungen, neuerung, patch, patchnotes, update, neues, was ist neu > Neueste Änderungen
map, maps, karten, landkarte, spielfeld > Karte
zufallsmap, random, zufällig, randommap, zufallskarten > Zufallskarte
grösse, größte, riesenkarte, xxl > Größen Zufallskarte
geschichte, story, handlung, plot, kampagne, kampanje, kampangne, kapitel, mission, missionen, campaign > Kampagne Kapitel
gewinnen, siegen, sieg, gewonnen, spielende, verlieren, rausgeflogen > Spielende Ziel
zombie, zombies, untote, geister, tote, undead, gerippe > Untote Grabesbund
menschen, ritter, royal, könige, kingdom > Königreich
orks, orcs, ork, orc, grünhäute, barbaren > Horde
friedhof, grab, covenant, tote armee > Grabesbund
fraktion, volk, völker, rasse, rassen, partei, faction, fraction > Fraktion Volk
habsburger, haberer, hh, österreich, österreicher, ösis, ösi, austria > Haberer Habsburger
engel, angel, seraphim, seraf > Seraph Erzengel
adler, greif, vogel, vögel, federvieh > Sturmadler Königsadler
drache, drachen, dragon, lindwurm > Knochendrache Geisterdrache Seedrache
blutsauger, dracula, fledermaus > Vampir
gerippe, knochenmann, knochenmänner, skelete, skeleton > Skelett
einauge, einäugiger, zyklopen, cyclops, cyclop, züklop > Zyklop
bär, bären, bear, meister petz > Höhlenbär
spinne, spinnen, spider > Riesenspinne
pferd, pferde, reiter, kavallerie, gaul, rössl > Lanzenreiter Champion Einhorn
pony, unicorn > Einhorn
pater, priester, mönche, pfaffe, monk > Mönch
speer, spieß, spießer, speerwerfer, pikenier, lanzenträger > Speerträger
hellebarde, helebardier > Hellebardier
ziege, gemse, gams, gemsen > Weiße Gams
krampus, kampus, perchten, perchtn, teufel > Percht
tatzlwurm, wurm > Tatzelwurm
hase mit hörnern, wolpi tier, wolpatinger, woiperdinger, wolperdinger > Wolpertinger
haberfeld, treiber, habertreiber > Haberfeldtreiber
wilde jagt, geisterjagd > Wilde Jagd
männlein, mandl, venediger, zwerg, zwerge > Venedigermandl Kasermandl
sissi, kaiserin, elisabeth, sissy > Sisi
amadeus, wolfgang, motzart, werwolf, wehrwolf, komponist > Wolferl Mozart
könig, ludwig, luggi, kini, neuschwanstein, märchenprinz > Märchenkönig Ludwig
raubritter, heinz, heinzi, streitkolben > Heinz vom Stein
abt, mönch von seeon, pfarrer, kutte > Abt von Seeon
wilderer, wildschütz, wildschutz, girgl, jennerwein > Jennerwein
salzgräfin, gräfin, salzfrau, salzprinzessin > Salzgräfin
graf, flussritter > Graf vom Inn
herzog, thassilo, tasilo > Herzog Tassilo
hofer, tiroler, andi > Andreas Hofer
sennerin, almhexe, hexe, gwirchtalm, kräuterhexe > Sennerin Gwirchtalm
alchemist, paracelsius, parazelsus > Paracelsus
sepp, seppi, gamsjäger, kaisergebirge > Sepp Gamsjäger
holzfäller, julian, jule > Juli
paladin, arni, brillenträger > Arne
steff, steffen, stephan, stefan, schnauzbart, barbar > Stefan
dave, skateboard, skater, magier > David
druide, bärle, jules, yulebär, jul bär > Julebär
echse, eidechse, echsenwesen, helgi, reptil > Helge geheime Gast
brezn, brezel, brezeln, bretzel, bretzeln, breze, punktzahl, bewertung, note > Brezen
volpi, volpy, wolpy, wolpie, chiemgaubote, bote > Wolpi
altstadt, bars, kneipen, café, cafe, wasserburch > Wasserburg
bergkarte, täler, pass, reit im winkl > Hinterm Berg
`.trim().split('\n').map(z=>{const [l,r]=z.split('>');return {von:l.split(',').map(x=>x.trim()).filter(Boolean),zu:r.trim()}});
