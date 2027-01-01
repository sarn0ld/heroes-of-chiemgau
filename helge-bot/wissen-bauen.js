#!/usr/bin/env node
// Baut Helges Wissen (wissen.json) aus dem Spiel: Daten-Tabellen, Anleitung, Changelog und ausgewählte Code-Abschnitte.
// Nur, was hier steht, kann Helge wissen – und damit auch nur das ausplaudern. Was geheim bleibt, kommt gar nicht erst hinein:
// Kampagnen- und Tutorial-Abläufe, Online-Spiel, Server, Berichte, Spielstände, Kartenaufbau (Schatzorte) und alles über Helge selbst.
// Braucht Playwright + Chromium (wie die Spieltests). Aufruf: node helge-bot/wissen-bauen.js
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
const DATEI=path.join(__dirname,'..','heroes-of-chiemgau','index.html');

/* Code-Abschnitte, die Helge lesen darf (Überschriften aus index.html); alles andere bleibt draußen */
const CODE_JA=['Daten','Helden','Rundenablauf','Bewegung & Interaktion','Kampf','KI','Stadtbildschirm','Aktionen'];
/* Suchwörter je Abschnitt (der Code selbst ist englisch-knapp und enthält die Wörter der Fragen nicht) */
const CODE_WORT={'Daten':'Werte Tabellen','Helden':'Held Erfahrung Stufe Eigenschaften','Rundenablauf':'Runde Tag Woche Einkommen Wachstum Zug','Bewegung & Interaktion':'Bewegung laufen Karte Objekte aufheben Mine Stadt erobern',
  'Kampf':'Kampf Schaden Angriff Verteidigung Rückschlag Moral Glück Fernkampf Zauber','KI':'Computer Gegner KI entscheidet Ziel angreifen rekrutieren','Stadtbildschirm':'Stadt bauen Gebäude rekrutieren','Aktionen':'kaufen bauen anwerben aufwerten'};
/* Zeilen mit diesen Wörtern fliegen raus, auch in erlaubten Abschnitten */
const GEHEIM=/[Hh]elge|HELGE|REPORT|token|workers\.dev|localStorage|autoReport|repMeta|devInfo|uid\b|kk_|tutOn|tut[A-Z]|camp[A-Z]|CAMP|G\.camp/;

/* Codezeilen über ein noch verstecktes Volk */
const NEUES_VOLK=/elves|[Ee]lfe|\bel:1|\.el\b|berg(?:Zauber|ritter|elf|geist)|aiBerg|SPE\b|mage3|raben|Raben|zirbe|gamsbart|enzian|Untersberg/;
(async()=>{
  const b=await chromium.launch(),pg=await b.newPage();
  await pg.goto('file://'+DATEI);
  /* Wann kam welche Neuerung? Datum des Commits, der genau diesen Eintrag (Nummer und Text) eingeführt hat – nicht das erste Auftreten der Nummer: gestrichene Nummern werden neu vergeben (Nr. 164).
     Es ist das Commit-Datum, nicht der Tag der Veröffentlichung: „main“ wird nur vorgespult (fast-forward), im Verlauf steht deshalb nicht, wann ein Commit dorthin kam. Braucht die volle Geschichte, sonst ohne Datum */
  const DAT={};try{const log=require('child_process').execSync(`git log --reverse --format=@@%cs -p -U0 -G'\\[[0-9]+,"' -- heroes-of-chiemgau/index.html`,{cwd:path.join(__dirname,'..'),maxBuffer:1<<28}).toString();
    let d=null,weg=new Set(),neu=new Set();const fertig=()=>{for(const k of neu)if(!weg.has(k))DAT[k]=d;weg=new Set();neu=new Set()};   /* steht ein Eintrag in alter und neuer Zeile, war er schon da */
    for(const l of log.split('\n')){if(l.startsWith('@@20')){fertig();d=l.slice(2,12);continue}if(!/^[+-]/.test(l)||/^(\+\+\+|---) /.test(l))continue;for(const m of l.matchAll(/\[(\d+),("(?:[^"\\]|\\.)*")\]/g))(l[0]==='+'?neu:weg).add(m[1]+'|'+JSON.parse(m[2]))}
    fertig()}catch(e){console.warn('ohne Datum:',e.message)}
  /* Noch nicht freigegebene Völker (FAC.….hid, 12/2026: Bergelfen aus Kampagne 2) kennt Helge nicht: Einheiten, Bergzauber, Gilde III und Aufgaben-Fundstücke vorher aus der (weggeworfenen) Seite nehmen.
     Fällt „hid“ im Spiel weg, kommen sie von selbst ins Wissen. */
  const VERSTECKT=await pg.evaluate(()=>{const H=Object.keys(FAC).filter(f=>FAC[f].hid);if(!H.length)return false;
    for(const f of H){delete FAC[f];if(typeof BLD_F!=='undefined')delete BLD_F[f]}for(const T of [U,SP])for(const k in T)if(T[k].el)delete T[k];
    if(!Object.values(FAC).some(F=>F.mageMax===3))delete BLD.mage3;for(const k of ['gamsbart','enzian','marmor'])delete ART[k];return true});
  const W=await pg.evaluate((DAT)=>{
    const txt=s=>{const e=document.createElement('div');e.innerHTML=String(s);return e.textContent.replace(/\s+/g,' ').trim()};
    const kost=c=>Object.entries(c||{}).map(([k,v])=>v+' '+((typeof RNAME==='object'&&RNAME[k])||k)).join(', ');
    const out=[],add=(t,x,a)=>out.push({t,x:a==='grund'?x:txt(x),a:a||'daten'});   /* Grundwissen behält seine Zeilen (Tabelle) */
    /* Einheiten */
    const SPD=T=>typeof bspd==='function'?bspd(T):T.spd;   /* das Spiel zeigt das Kampftempo bspd, nicht spd */
    const BASIS={};for(const k in UPG)BASIS[UPG[k]]=k;
    for(const k in U){const T=U[k],F=FAC[T.f];
      const fa=T.hb?'kommt nur auf der Karte „Hinterm Berg“ vor (neutral)':F?'Fraktion '+F.n:'neutral';
      let s=`${T.n}: Einheit der Stufe ${T.tier}, ${fa}${T.boss?', Boss':''}. Angriff ${T.att}, Verteidigung ${T.def}, Schaden ${T.min}–${T.max}, Leben ${T.hp}, Tempo ${SPD(T)}`;
      if(T.shots)s+=`, ${T.shots} Schuss`;
      /* Kaufbar? Nur Einheiten einer Fraktion, in deren Städten; neutrale Wesen und Bosse nie (ihr Preis ist nur ein Rechenwert) */
      if(F){const st=F.units.indexOf(BASIS[k]||k)+1;s+=`. Kaufbar in Städten der Fraktion ${F.n} (auch eroberten) ${BASIS[k]?'nach dem Ausbau der Behausung der Stufe '+st:'in der Behausung der Stufe '+st+(st<=2?' (die steht in jeder Stadt von Anfang an)':'')} für ${kost(T.cost)}, Zuwachs ${T.grow} pro Woche`;if(UPG[k])s+=`. Ist die Behausung in einer Stadt ausgebaut, gibt es dort nur noch ${U[UPG[k]].n}`}
      else if(T.boss)s+='. Nicht kaufbar: ein Boss, der einen Weg bewacht; schließt sich nie an und flieht nie';
      else s+='. Nicht kaufbar (in keiner Stadt): ein neutrales Wesen, das auf der Karte lebt; manchmal schließt es sich einem Helden an (teils gegen Gold) oder flieht';
      const ab=typeof abil==='function'?abil(T):'';if(ab)s+='. Besonderheiten: '+ab;
      if(UPG[k])s+=`. Aufgewertet wird daraus: ${U[UPG[k]].n}`;if(BASIS[k])s+=`. Aufgewertete Form von: ${U[BASIS[k]].n}`;
      add('Einheit '+T.n,s+'.')}
    /* Überblick: die stärksten Einheiten, getrennt nach kaufbar und nicht kaufbar */
    {const st=k=>U[k].aiv||0,kauf=Object.keys(U).filter(k=>FAC[U[k].f]).sort((a,b)=>st(b)-st(a)),neu=Object.keys(U).filter(k=>!FAC[U[k].f]).sort((a,b)=>st(b)-st(a));
     add('Stärkste Einheiten – beste, stärkste, kaufbar, neutral, Boss',`Die stärksten Einheiten, die man kaufen kann: ${kauf.slice(0,8).map(k=>U[k].n+' ('+FAC[U[k].f].n+')').join(', ')}. Die stärkste kaufbare je Fraktion: ${Object.keys(FAC).map(f=>{const k=kauf.find(k=>U[k].f===f);return FAC[f].n+': '+U[k].n}).join('; ')}. Nicht kaufbar und am stärksten (neutral oder Boss): ${neu.slice(0,6).map(k=>U[k].n+(U[k].boss?' (Boss)':'')).join(', ')}.`)}
    /* Fraktionen */
    for(const k in FAC){const F=FAC[k];add('Fraktion '+F.n,`Fraktion ${F.n}. Einheiten (Stufe 1 bis 7): ${F.units.map(u=>U[u].n).join(', ')}. Aufgewertet: ${F.units.map(u=>UPG[u]?U[UPG[u]].n:'').filter(Boolean).join(', ')}. Heldenklassen: ${Object.values(F.cls||{}).map(c=>c.n).join(' und ')}. Städte heißen zum Beispiel ${(F.towns||[]).join(', ')}.${F.warcry?' Besonderheit: Kriegsgeschrei – in den ersten '+(F.warcry===2?'zwei':F.warcry)+' Kampfrunden hat die ganze Armee eines Helden dieses Volks +2 Angriff (es zählt das Volk des Helden, nicht das der Einheiten).':''}${F.mageMax===1?' Ihre Zaubergilde hat nur eine Stufe und lehrt nur 1 Zauber.':''}${typeof BLD_F!=='undefined'&&BLD_F[k]?' Gebäude heißen hier anders: '+Object.entries(BLD_F[k]).map(([id,n])=>n+' (= '+BLD[id].n+')').join(', ')+'.':''}`)}
    /* Gebäude und Behausungen */
    for(const k in BLD){const B=BLD[k];const alias=typeof BLD_F!=='undefined'?Object.keys(BLD_F).filter(f=>BLD_F[f][k]&&FAC[f]).map(f=>FAC[f].n+': '+BLD_F[f][k]):[];
      add('Gebäude '+B.n+(alias.length?' – '+alias.map(a=>a.split(': ')[1]).join(', '):''),`Gebäude ${B.n}${alias.length?' (heißt '+alias.join('; ')+')':''}: ${B.d||''}${k==='mage2'&&Object.values(FAC).some(F=>F.mageMax===1)?' (nicht bei der Horde)':''}${k==='mage1'&&Object.values(FAC).some(F=>F.mageMax===1)?' (bei der Horde nur 1 Zauber)':''}. Kosten: ${kost(B.cost)}${B.req&&B.req.length?'. Braucht vorher: '+B.req.map(r=>BLD[r]?BLD[r].n:r).join(', '):''}.`)}
    if(typeof DWC!=='undefined')add('Behausungen',`Behausungen gibt es je Einheitenstufe 1 bis 7. Stufe 1 und 2 stehen in jeder Stadt von Anfang an. Bauen kosten: ${DWC.map((c,k)=>k<2?'':'Stufe '+(k+1)+': '+kost(c)).filter(Boolean).join('; ')}. Jede Behausung braucht die der Stufe davor, Stufe 5 zusätzlich die Zaubergilde I, Stufe 7 die Zitadelle. Pro Tag kann in einer Stadt ein Gebäude gebaut werden. Der Ausbau einer Behausung erlaubt die aufgewertete Einheit.`);
    /* Behausungen je Fraktion mit Einheitennamen (im Spiel heißen sie „Behausung: <Einheit>“) */
    for(const f in FAC){const F=FAC[f],altG=G;if(!G)G={camp:null,players:[]};/* ohne laufendes Spiel gefragt: townBuilds schaut nach der Kampagne */let L;try{L=townBuilds({f,b:{}})}finally{G=altG}const nm=id=>{if(/^d\d$/.test(id))return 'Behausung '+U[F.units[+id[1]-1]].n;const x=L.find(y=>y.id===id);return x?x.n.replace(/^Behausung: /,'Behausung '):id};
      add('Behausungen '+F.n,`Behausungen der Fraktion ${F.n} (im Spiel heißen sie „Behausung:“ und dann der Name der Einheit): ${F.units.map((u,i)=>{const d=i<2?null:L.find(x=>x.id==='d'+(i+1)),up=L.find(x=>x.id==='u'+(i+1));
        return 'Stufe '+(i+1)+' '+U[u].n+' – '+(d?'bauen kostet '+kost(d.cost)+(d.req&&d.req.length?', braucht '+d.req.map(nm).join(' und '):''):'steht von Anfang an')+(up?', Ausbau für '+U[UPG[u]].n+' kostet zusätzlich '+kost(up.cost):'')}).join('; ')}. Jede Woche wachsen neue Einheiten nach.`)}
    /* Brezen: Wolpis Note im Spielbericht (stammt aus telegram-bot/analyse.mjs, nicht aus dem Spiel) */
    add('Brezen – Wolpis Urteil, Note, Bewertung im Spielbericht, Punkte',`Brezen (🥨) gibt es im Spiel selbst nicht: Sie sind Wolpis Note am Ende eines Spielberichts, von 1 bis 5 Brezen, auch halbe. Viele gibt es für einen Sieg, eine hohe Siegquote in den Kämpfen, keinen gefallenen Helden und wenig Verluste bei den Siegen. 5 von 5 Brezen heißt: fast perfekt gespielt. Das gilt für jede Partie – Einzelspiel, Online, Kampagne und Tutorial.`);
    /* Minen und Markt – Zahlen direkt aus dem Spiel (mineName, mineInc, MKT, RNAME) */
    const MINEN=['gold','wood','ore','crystal'].filter(k=>typeof mineName==='function'&&mineName(k)).map(k=>mineName(k)+': '+parseInt(mineInc(k))+' '+RNAME[k]+' pro Tag');
    if(MINEN.length)add('Minen – Erträge, Einkommen, '+['gold','wood','ore','crystal'].map(mineName).join(', '),`Minen bringen ihrem Besitzer jeden Tag Rohstoffe: ${MINEN.join('; ')}. Man erobert eine Mine, indem ein Held sie betritt (bewachte Minen erst nach einem Kampf); Gegner können sie zurückerobern. Manche Minen tragen Ortsnamen, z. B. „Saline Traunstein“.`);
    if(typeof MKT!=='undefined')add('Marktplatz – Preise, kaufen, verkaufen, tauschen',`Am Marktplatz (Gebäude in der Stadt) tauscht man Rohstoffe gegen Gold: ${Object.entries(MKT).map(([k,[kauf,verk]])=>RNAME[k]+' kaufen '+kauf+' Gold, verkaufen '+verk+' Gold je Stück').join('; ')}. Verkaufen bringt also deutlich weniger, als Kaufen kostet.`);
    /* Was Truppen stärker macht (allgemein, ohne interne Formeln) */
    add('Was Truppen stärker macht – stärker, verbessern, Tipps',`Truppen werden stärker durch: höhere Einheitenstufen und aufgewertete Einheiten (Behausung ausbauen, vorhandene Truppen in der Stadt gegen den Preisunterschied aufrüsten); die Werte des Helden – Angriff erhöht den Schaden aller Truppen, Verteidigung senkt den erlittenen Schaden; Heldenfähigkeiten wie ${['angriff','ruestung','schiessen','fuehrung','glueck'].filter(k=>SK[k]).map(k=>SK[k].n).join(', ')}; Artefakte, die Angriff, Verteidigung, Moral oder Glück geben; gute Moral (ein Heer aus nur einem Volk) und Glück; Zauber wie Segen, Eile oder Steinhaut im Kampf; und schlicht mehr Truppen im Stapel. Stark gemischte Heere verlieren Moral.`);
    /* Zauber, Artefakte, Fähigkeiten, Gelände */
    for(const k in SP){const S=SP[k];add('Zauber '+S.n,`Zauber ${S.n} (Zauberstufe ${S.l}, kostet ${S.cost} Mana, Ziel: ${({enemy:'Gegner',ally:'eigene Einheit',all:'alle',area:'ein Feld und seine Nachbarn'}[S.tg]||S.tg)}): ${S.d}.`)}
    for(const k in ART){const a=ART[k];add('Artefakt '+a.n,`Artefakt ${a.n}: ${typeof artDesc==='function'?artDesc(k):''}${a.q?(/^wipfel_/.test(k)?' (Kampagne, Kapitel 4: bekommt man am Maibaum des Ortes, wenn der Wächter besiegt ist; den Chieminger hat der Abt schon)':' (Kampagne: gehört zu einer Aufgabe)'):''}.`)}
    for(const k in SK){const S=SK[k];let d='';try{d=[1,2,3].map(l=>['Grundlagen','Fortgeschritten','Experte'][l-1]+': '+(typeof S.d==='function'?S.d(l):S.d)).join('; ')}catch(e){}add('Fähigkeit '+S.n,`Heldenfähigkeit ${S.n}. ${d}.`)}
    add('Gelände',`Bewegungskosten je Gelände auf der Karte (Wiese = 100): ${Object.values(TER).map(T=>T.n+' '+(T.p===0?'unpassierbar':T.cost)).join(', ')}.`);
    /* Helden und ihre Eigenschaften (ohne den geheimen Gast) */
    const PR=typeof perksOf==='function'?perksOf:()=>({list:[]});
    for(const g of ['ally','enemy','austria'])for(const h of DEF_NAMES[g]||[]){const n=h.split(' – ')[0];
      add('Held '+n,`Held ${h}. ${g==='austria'?'Gehört zu den untoten Österreichern (Karte „Haberer & Habsburger“). ':''}Eigenschaften: ${PR(h).list.join('; ')||'keine besonderen'}.`)}
    /* Helge selbst: dass es ihn gibt und wo, aber nicht, wie oft (keine Chance, keine Prozente) */
    {const h=typeof HELGE==='string'?HELGE:'';add('Helge, der geheime Gast – Echse, Kröte, Eidechse mit Geige und Skateboard',`Helge ist der geheime Held des Spiels: ${h.split(' – ').slice(1).join(' – ')}. Man kann ihn nicht auswählen; er taucht nur selten als Gast in einer Taverne auf und lässt sich dort anheuern. Eigenschaften: ${PR(h).list.join('; ')}. Zusammengezählt: ${(()=>{const S={};for(const x of PR(h).list){const r=String(x).match(/([+-]\d+) ([^;]+)$/);if(r)S[r[2]]=(S[r[2]]||0)+ +r[1]}return Object.entries(S).map(([k,v])=>(v>0?'+':'')+v+' '+k).join(', ')})()}. Wie oft er schon angeheuert wurde, zählt niemand mit.`)}
    /* Adressen, nach denen gefragt wird */
    add('Links – Spiel, Archiv, Berichte, Adresse, spielen, installieren',`Das Spiel läuft im Browser unter https://heroes-of-chiemgau.pages.dev (am iPhone über Teilen → „Zum Home-Bildschirm“ als App installieren). Alle Spielberichte von Wolpi zum Blättern (Archiv): https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev/b. Wolpi in Telegram: @ChiemgauerBoteBot.`);
    /* Karten */
    const KB={chiemgau:'Der Chiemgau zwischen Inn, Chiemsee und Alpen mit Städten wie Wasserburg, Traunstein, Rosenheim, Prien und der Festung Burghausen; Fähren zu den Chiemsee-Inseln.',
      hh:'Die große Karte: Bayern im Norden gegen die untoten Österreicher im Süden, mit Bergen, Salzbergwerken und Fähren.',
      wasserburg:'Die Stadt Wasserburg am Inn im Kleinen: Altstadt in der Innschleife, Gassen und Pflaster, die Städte sind Bars und Wirtshäuser; über den Inn geht es nur über Brücken und Fähre.',
      hinterm:'Vier gleich gebaute Täler der Chiemgauer Alpen; jedes Tal ist nur über einen schmalen Pass mit Wächter mit der verschneiten Mitte verbunden, wo eine leere Festung und viele Schätze warten. Eigene Wesen wie Gams, Percht und Venedigermandl.',
      teamberg:'Wie „Hinterm Berg“, nur größer und für Teams: vier gleiche Täler der Chiemgauer Alpen mit je zwei Startorten, getrennt durch einen Fluss mit bewachten Brücken. Verbündete starten im selben Tal; jedes Tal hat einen Pass mit Boss zur verschneiten Mitte, wo die Festung Reit im Winkl mit starker Besatzung und noch mehr Schätzen wartet. Gedacht für vier Teams zu zweit, geht aber auch jeder gegen jeden zu acht.',
      random:'Jedes Mal neu erzeugt.'};
    for(const k in MAPN)add('Karte '+txt(MAPN[k]),`Karte „${txt(MAPN[k])}“ – Spieler: ${{chiemgau:'bis 4',hh:'bis 6',wasserburg:'bis 4',hinterm:'bis 4',teamberg:'bis 8',random:'bis 10'}[k]||'?'}. ${KB[k]||''}`);
    /* Anleitung aus dem Spiel, Absatz für Absatz */
    const hp=document.createElement('div');try{const alt=window.modal;window.modal=h=>{hp.innerHTML=h};A.help();window.modal=alt}catch(e){}
    hp.querySelectorAll('p,li').forEach(p=>{const x=txt(p.innerHTML);if(x.length>20)add('Anleitung: '+x.split(':')[0].slice(0,40),x,'anleitung')});
    /* Changelog: was wann neu kam */
    const wann=(n,x)=>{const d=DAT[n+"|"+x];return d?' (am '+(+d.slice(8))+'.'+(+d.slice(5,7))+'.'+d.slice(0,4)+')':''};
    for(const [n,x] of CHANGELOG)add('Neu Nr. '+n,`Änderung Nr. ${n}${wann(n,x)}: ${x}`,'neu');
    add('Neueste Änderungen – zuletzt neu im Spiel, aktuell, Update',`Zuletzt neu im Spiel (neueste zuerst): ${CHANGELOG.slice(-6).reverse().map(([n,x])=>'Nr. '+n+wann(n,x)+': '+x).join(' · ')}`,'daten');
    /* Kampagne: nur Kapitelnamen und Ziele, keine Abläufe */
    for(const k in CAMP){if(k==='tut'||CAMP[k].hid)continue;/* noch nicht freigegebene Kampagnen kennt Helge nicht */const c=CAMP[k];(c.ms||[]).forEach((m,i)=>{const z=typeof m.goals==='object'&&m.goals?Object.values(m.goals).map(x=>String(x).replace(/\{tage\}/g,'wenigen Tagen').replace(/\{wipfelrest\}/g,'die übrigen Wipfel').replace(/\s*\{[^}]*\}/g,'')).join('; '):'';
      add('Kampagne Kapitel '+(i+1),`Kampagne „${txt(c.n)}“, Kapitel ${i+1}: „${txt(m.n)}“${z?'. Ziele: '+z:''}.`,'kampagne')})}
    /* Grundwissen: der Überblick, den Helge bei jeder Frage mitbekommt (kompakt, ~8000 Zeichen) */
    {const ab=T=>[T.fly?'fliegt':'',T.shots?'Fernkampf':'',T.dbl?'2×':'',T.drain?'Lebensentzug':'',T.undead?'untot':'',T.noRet?'ohne Rückschlag':''].filter(Boolean).join(' ');
     const zeile=k=>{const T=U[k],F=FAC[T.f];return `${T.n}|${F?F.n:T.boss?'Boss':'neutral'}|${T.tier}|${T.att}/${T.def}|${T.min}-${T.max}|${T.hp}|${SPD(T)}|${F?kost(T.cost):'nicht kaufbar'}${ab(T)?'|'+ab(T):''}`};
     const fr=Object.keys(FAC).map(f=>`${FAC[f].n}: `+FAC[f].units.map(u=>U[u].n+(UPG[u]?'→'+U[UPG[u]].n:'')).join(', ')).join('\n');
     add('Grundwissen',[
      'ZIEL: Alle feindlichen Städte erobern und alle gegnerischen Helden besiegen. Rundenbasiert: Helden ziehen über die Karte, sammeln Rohstoffe, erobern Minen und Städte; Städte bauen pro Tag ein Gebäude, Truppen wachsen wöchentlich nach. Kampf auf einem Feld: Einheiten handeln nach Tempo, Fernkämpfer schießen, jeder Trupp schlägt einmal pro Runde zurück, der Held zaubert einmal pro Runde. Moral (ein Heer aus nur einem Volk +1, ab drei Völkern weniger, Untote in einem lebenden Heer −1; Untote selbst kennen keine Moral) lässt manchmal nochmal handeln, Glück macht manchmal doppelten Schaden. Nach einem Sieg kehren 10 % der Gefallenen zurück (Feldscher: mehr).',
      'HELDENWERTE: Angriff – alle Truppen treffen härter; Verteidigung – alle Truppen nehmen weniger Schaden; Zaubermacht – stärkere Zauber (mehr Schaden und Heilung, Segen-Zauber halten länger); Wissen – mehr Mana (10 je Punkt), also mehr Zauber pro Kampf. Beim Stufenaufstieg wählt man einen Wert und neue Fähigkeiten.',
      'FRAKTIONEN (Einheiten Stufe 1–7, → = aufgewertet):\n'+fr,
      'EINHEITEN (Name|Fraktion|Stufe|Angriff/Verteidigung|Schaden|Leben|Tempo|Preis|Besonderes); kaufbar in Städten der Fraktion der Einheit (auch eroberten) in der Behausung der Stufe, aufgewertete erst nach Ausbau (danach dort nur noch die aufgewertete); neutrale Wesen schließen sich manchmal an, Bosse nie:\n'+Object.keys(U).map(zeile).join('\n'),
      'GEBÄUDE: '+Object.values(BLD).map(B=>B.n+' ('+kost(B.cost)+')').join(', ')+'. Behausungen: Stufe 1 und 2 stehen von Anfang an, Stufe 3–7 kosten '+DWC.slice(2).map(kost).join(' / ')+' (Stufe 5 braucht die Zaubergilde I, Stufe 7 die Zitadelle); Ausbau Stufe 1–7: '+(typeof UPC!=='undefined'?UPC.map(kost).join(' / '):'')+'.',
      'MINEN pro Tag: '+MINEN.join(', ')+'. MARKT (Gold je Stück, kaufen/verkaufen): '+Object.entries(MKT).map(([k,[x,y]])=>RNAME[k]+' '+x+'/'+y).join(', ')+'.',
      'ZAUBER: '+Object.values(SP).map(S=>S.n+' (Stufe '+S.l+', '+S.cost+' Mana)').join(', ')+'.',
      'FÄHIGKEITEN: '+Object.values(SK).map(S=>S.n).join(', ')+'. ARTEFAKTE: '+Object.values(ART).filter(a=>!a.q).map(a=>a.n).join(', ')+'.',
      'KARTEN: '+Object.keys(MAPN).map(k=>txt(MAPN[k])).join(', ')+'. '+
       'HELDEN zum Auswählen: '+(DEF_NAMES.ally||[]).join('; ')+'. GEGNER: '+(DEF_NAMES.enemy||[]).join('; ')+'. UNTOTE ÖSTERREICHER (Karte „Haberer & Habsburger“): '+(DEF_NAMES.austria||[]).join('; ')+'.'
     ].join('\n\n'),'grund')}
    return out},DAT);
  W.push(...await require('./nachschlagewerk.js')(b,DATEI,fs.readFileSync(DATEI,'utf8')));
  W.push(...require('./geschichte.js')());   /* echte Geschichte zu den Vorbildern der Helden */
  /* Bilder, die Helge schicken kann (bild.mjs): Name → Datei auf der Spielseite; nur was es gibt und was kein verstecktes Volk verrät (oben schon entfernt) */
  const BL=await pg.evaluate(()=>{const R=[],add=(n,p,a)=>R.push({n,p:'img/'+p+'.webp',a}),nm=h=>h.split(' – ')[0];
    for(const k in U)add(U[k].n,'einheiten/'+k,'einheit');for(const g of ['ally','enemy','austria'])for(const h of DEF_NAMES[g])add(nm(h),'helden/'+slug(nm(h)),'held');add('Helge','helden/helge','held');for(const f of ['kingdom','covenant','stronghold'])add('Stadt '+({kingdom:'des Königreichs',covenant:'des Grabesbunds',stronghold:'der Horde'})[f],'orte/'+f,'volk');
    for(const k in ART)add(ART[k].n,'artefakte/'+k,'artefakt');for(const k in BLD)add(BLD[k].n,'gebaeude/'+k,'gebaeude');for(const f in BLD_F)for(const k in BLD_F[f])add(BLD_F[f][k],'gebaeude/'+k+'_'+f,'gebaeude');
    for(const k in SP)add(SP[k].n,'symbole/'+k,'zauber');
    /* Orte und Dinge auf der Karte, Wasserburg, Rohstoffe, Fähigkeiten (Wunsch des Spielers, 12/2026); Burgstallhof, Einödhof und Drei Linden fehlen mit Absicht (Schatzorte) */
    for(const k in SK)add(SK[k].n,'faehigkeiten/'+k,'faehigkeit');for(const [n,k] of [['Gold','gold'],['Holz','wood'],['Erz','ore'],['Salz','salz']])add(n,'symbole/'+k,'rohstoff');
    for(const [n,k] of [['Maibaum','maibaum'],['Kapelle','kapelle'],['Kloster','kloster'],['Schatztruhe','truhe'],['Lagerfeuer','lagerfeuer'],['Almhütte','almhuette'],['Brunnen','brunnen'],['Gipfelkreuz','gipfelkreuz'],['Fähre','faehre'],['Brauerei','brauerei'],['Sägewerk','saegewerk'],['Erzmine','erzmine'],['Saline','saline'],
      ['Rathaus von Wasserburg','wbg-rathaus'],['Brucktor','wbg-brucktor'],['Hungerturm','wbg-hungerturm'],['St. Jakob','wbg-st-jakob'],['Badria','wbg-badria'],['Schöne Aussicht','wbg-schoene-aussicht'],['Burg von Wasserburg','wbg-burg']])add(n,'objekte/'+k,'ort');const T=new Set();for(const m of document.documentElement.innerHTML.matchAll(/["'`]([A-ZÄÖÜ][^"'`<>{}]{3,40})["'`]/g))if(TOWN_IMG.has(slug(m[1])))T.add(m[1]);for(const n of T)add(n,'orte/'+slug(n),'stadt');return R}),da=new Set();
  const BEK=W.filter(e=>e.a!=='code').map(e=>e.t+' '+e.x).join('\n');   /* Städte nur, wenn sie im öffentlichen Wissen stehen (versteckte Karten nicht) */
  const BO=BL.filter(b=>!da.has(b.n)&&(b.a!=='stadt'||new RegExp('(?<!bergwerk )(?<![\\p{L}])'+b.n+'(?![\\p{L}])','u').test(BEK))&&fs.existsSync(path.join(__dirname,'..','heroes-of-chiemgau',b.p))&&da.add(b.n));if(BO.length<100)throw new Error('zu wenige Bilder: '+BO.length);
  /* Städte je Volk: grab = Grabesbund, ork = Horde */
  for(const b of BO)if(b.a==='stadt'){const v=['grab','ork'].filter(x=>fs.existsSync(path.join(__dirname,'..','heroes-of-chiemgau',b.p.replace('.webp','-'+x+'.webp'))));if(v.length)b.v=v.join()}
  fs.writeFileSync(path.join(__dirname,'bilder.mjs'),'// erzeugt von wissen-bauen.js – nicht von Hand ändern\nexport default '+JSON.stringify(BO).replace(/\},/g,'},\n')+';\n');console.log('bilder.mjs:',BO.length,'Bilder, ohne Datei:',BL.filter(b=>!BO.includes(b)&&!da.has(b.n)).map(b=>b.n).join(', ')||'keine');
  await b.close();
  /* Code: erlaubte Abschnitte, Zeile für Zeile zu Stücken bis ~1500 Zeichen */
  const src=fs.readFileSync(DATEI,'utf8'),zeilen=src.split('\n');let ab='',stueck=[],n=0;const code=[];
  const weg=()=>{if(!stueck.length)return;const x=stueck.join('\n'),fn=[...x.matchAll(/function (\w+)|^\s*(\w+)\(\)?[^)]*\)\s*\{/gm)].map(m=>m[1]||m[2]).filter(f=>f&&!/^(if|for|while|switch|return|else|catch|function)$/.test(f)).slice(0,4);
    code.push({t:'Code '+ab+(fn.length?': '+fn.join(', '):'')+' ('+(CODE_WORT[ab]||'')+')',x,a:'code'});stueck=[];n=0};
  for(const z of zeilen){const m=z.match(/^\/\* -{5,} (.+?) -{5,}/);if(m){weg();ab=m[1].trim();continue}
    if(!CODE_JA.includes(ab)||GEHEIM.test(z)||(VERSTECKT&&NEUES_VOLK.test(z))||!z.trim())continue;
    for(let i=0;i<z.length;i+=1500){const t=z.slice(i,i+1500);if(n+t.length>1500)weg();stueck.push(t);n+=t.length}}
  weg();
  const alle=W.concat(code);
  fs.writeFileSync(path.join(__dirname,'wissen.json'),JSON.stringify(alle));
  const z=a=>alle.filter(e=>e.a===a).length,g=alle.find(e=>e.a==='grund');
  console.log('wissen.json:',alle.length,'Stücke,',Math.round(JSON.stringify(alle).length/1024),'KB – Daten',z('daten'),'Anleitung',z('anleitung'),'Neu',z('neu'),'Kampagne',z('kampagne'),'Nachschlagewerk',z('regel'),'Code',z('code'),'– Grundwissen',g?g.x.length:0,'Zeichen');
})();
