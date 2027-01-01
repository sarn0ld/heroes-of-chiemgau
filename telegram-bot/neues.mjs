// Wolpi kündigt Neuigkeiten aus dem Changelog des Spiels an – jedes Mal mit anderen Sprüchen (ausgewählt über die Nummer des neuesten Eintrags,
// also bei gleicher Meldung immer gleich). Reine Rechnung, kein Netz.
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ANFANG=[
 'Extrablatt! Ich habe am Schwarzen Brett gelauscht – das ist neu im Chiemgau:',
 'Hört, hört! Die Schreiber haben wieder die ganze Nacht gekritzelt:',
 'Frisch aus der Druckerei, die Tinte ist noch feucht (meine Pfoten auch):',
 'Ich bin extra über drei Berge gehoppelt, um euch das zu bringen:',
 'Der Bote ist da! Und er bringt mehr als nur Rechnungen:',
 'Achtung, Neuigkeiten! Bitte festhalten, bei mir hat es das Geweih verbogen:',
 'Im Wirtshaus redet man von nichts anderem:',
 'Amtliche Bekanntmachung – mit Siegel und Hasenpfotenabdruck:',
 'Ich sollte es eigentlich nicht verraten. Ich verrate es trotzdem:',
 'Neues aus der Werkstatt, heimlich durchs Schlüsselloch gesehen:',
 'Die Glocken läuten nicht umsonst – es gibt Neues:',
 'Eine Brieftaube war schneller. Ich habe sie überredet, mir die Nachricht zu lassen:'];
const ENDE=[
 'Ausprobieren müsst ihr selbst – ich habe nur Pfoten, keine Daumen.',
 'Wer zuerst neu lädt, bekommt eine Breze. Von wem, ist noch nicht geklärt.',
 'Beschwerden bitte an den Julebär. Lob gern an mich.',
 'Ich habe nichts davon verstanden, aber es klingt großartig.',
 'Mehr weiß ich nicht. Mehr hat mir auch keiner gesagt.',
 'So, jetzt muss ich weiter – die Österreicher bekommen dieselbe Post.',
 'Wenn etwas nicht geht: Ich war es nicht. Ich trage nur aus.',
 'Das war die ganze Zeitung. Den Wetterbericht habe ich unterwegs gegessen.',
 'Bitte weitersagen. Aber leise, die Untoten schlafen schlecht.',
 'Trinkgeld nehme ich in Karotten.',
 'Und jetzt alle zurück an die Arbeit. Also ans Spiel.',
 'Ende der Durchsage. Mein Geweih juckt.'];
/* Zwischenrufe zu einzelnen Einträgen, nach Stichwort; je Meldung höchstens zwei. Eng fassen: Der Spruch muss zum Inhalt passen, nicht nur zum Wort –
   zu „Verlorene Spiele“ kam wegen „Kampagnen“ einmal „Mehr zu lesen“ (01.01.2027). Genaues steht vor Allgemeinem. */
const RUFE=[
 [/verlorene spiele|zurückholen|wiederherstell/i,['Ich verliere auch ständig etwas. Meistens Briefe.','Wiedergefunden! Nur meine Karotten bleiben verschollen.']],
 [/abfrage|rückfrage|fragt (?:das spiel |jetzt )?nach|aus versehen|neu beginnen/i,['Lieber einmal zu viel gefragt. Ich klingle auch immer zweimal.','Mit Pfoten vertippt man sich leicht. Ich weiß, wovon ich rede.']],
 [/fehler|behoben|nicht mehr|absturz|schwarz|hängt|korrigiert/i,['Der Fehler war ich nicht.','Darüber habe ich mich auch schon beschwert. Bei mir selbst.','Das fiel nur dem auf, der hingeschaut hat.']],
 [/neue[sn]? (?:kampagne|kapitel|mission)/i,['Ich habe das Ende gelesen. Ich verrate nichts.','Mehr zu lesen. Ich lese ja nur die Überschriften.']],
 [/neu[^:]*: tutorial|julebär zeigt/i,['Der Julebär erklärt es geduldiger als ich.']],
 [/schneller|tempo|flüssig|ruckel|speicher|lädt/i,['Schneller als ich? Das will ich sehen.','Endlich hält das Spiel mit meinen Hinterläufen mit.']],
 [/neue karte|zufallskarten/i,['Da war ich schon. Schöne Gegend, schlechte Karotten.','Ich kenne eine Abkürzung. Die sage ich aber nicht.']],
 [/computer|gegner|schwer|brutal|ki\b/i,['Der Computer schummelt nicht. Sagt der Computer.']],
 [/held|heldin/i,['Helden. Immer nur Helden. Über Boten schreibt keiner.']],
 [/online|live|mitspieler|zuschau/i,['Zusammen spielen – dann streitet wenigstens keiner allein.']],
 [/bild|symbol|grafik|zeichn|farbe/i,['Mich hat wieder keiner gemalt.','Hübsch. Fast so hübsch wie ich.']],
 [/gold|rohstoff|mine|schatz|schätze/i,['Gold! Wo? Nur aus beruflichem Interesse.']],
 [/zauber|magie|magier/i,['Zaubern kann ich auch: Karotte da – Karotte weg.']],
 [/geb\u00e4ude|ausbau|\bbauen/i,['Bauen, bauen, bauen. Und wer trägt die Post die Treppen hoch?']],
 [/ton|musik|klang/i,['Ich habe mitgesungen. Man hat mich gebeten aufzuhören.']],
 [/einheit|truppe|armee|kreatur/i,['Wolpertinger kann man immer noch nicht anheuern. Skandal.']]];
/* CHANGELOG aus der ausgelieferten Seite lesen (so wie das Spiel selbst): Liste [Nummer, Text], aufsteigend */
export function changelogAus(html){try{const c=String(html).match(/const CHANGELOG=(\[[\s\S]*?\]);\/\*CHANGELOG-ENDE\*\//);return c?JSON.parse(c[1]).filter(x=>Array.isArray(x)&&+x[0]>0&&typeof x[1]==='string').map(x=>[+x[0],x[1]]).sort((a,b)=>a[0]-b[0]):[]}catch(e){return []}}
/* Meldung zu den Einträgen (aufsteigend); höchstens 12 Zeilen, der Rest wird gezählt */
export function neuesText(eintraege,kopf){
  if(!eintraege.length)return '';const top=eintraege[eintraege.length-1][0],w=(l,salz)=>l[hash(top+':'+salz)%l.length];
  const zeig=eintraege.slice(-12),mehr=eintraege.length-zeig.length;let rufe=0;const benutzt=new Set();
  const zeilen=zeig.map(([n,t])=>{let z='• '+esc(/^iP(hone|ad)/.test(t)?t:t.charAt(0).toUpperCase()+t.slice(1));
    if(rufe<2)for(let i=0;i<RUFE.length;i++){if(benutzt.has(i)||!RUFE[i][0].test(t))continue;if(hash(n+':ruf')%3===0)break;   /* nicht zu jedem Treffer etwas sagen */
      benutzt.add(i);rufe++;z+='\n   <i>– '+esc(w(RUFE[i][1],'r'+i))+'</i>';break}
    return z});
  return '🐰 <b>'+esc(kopf||'Neues im Spiel')+'</b>\n'+esc(w(ANFANG,'a'))+'\n\n'+zeilen.join(zeilen.length<=6?'\n\n':'\n')+(mehr>0?'\n… und '+mehr+' weitere Kleinigkeiten.':'')+'\n\n<i>'+esc(w(ENDE,'e'))+'</i>'}
