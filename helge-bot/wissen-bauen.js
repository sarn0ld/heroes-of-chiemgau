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

(async()=>{
  const b=await chromium.launch(),pg=await b.newPage();
  await pg.goto('file://'+DATEI);
  /* Wann kam welche Neuerung? Erste Zeile im Git-Verlauf, die den CHANGELOG-Eintrag hinzufügt (braucht die volle Geschichte, sonst ohne Datum) */
  const DAT={};try{let d=null;const log=require('child_process').execSync(`git log --reverse --format=@@%as -p -U0 -G'\\[[0-9]+,"' -- heroes-of-chiemgau/index.html`,{cwd:path.join(__dirname,'..'),maxBuffer:1<<28}).toString();
    for(const l of log.split('\n')){if(l.startsWith('@@20')){d=l.slice(2,12);continue}if(l[0]==='+'&&!l.startsWith('+++'))for(const m of l.matchAll(/\[(\d+),"/g))if(!DAT[m[1]])DAT[m[1]]=d}}catch(e){console.warn('ohne Datum:',e.message)}
  const W=await pg.evaluate((DAT)=>{
    const txt=s=>{const e=document.createElement('div');e.innerHTML=String(s);return e.textContent.replace(/\s+/g,' ').trim()};
    const kost=c=>Object.entries(c||{}).map(([k,v])=>v+' '+({gold:'Gold',wood:'Holz',ore:'Erz',crystal:'Kristall',salt:'Salz',gem:'Edelsteine',sulfur:'Schwefel',merc:'Quecksilber'}[k]||k)).join(', ');
    const out=[],add=(t,x,a)=>out.push({t,x:a==='grund'?x:txt(x),a:a||'daten'});   /* Grundwissen behält seine Zeilen (Tabelle) */
    /* Einheiten */
    const BASIS={};for(const k in UPG)BASIS[UPG[k]]=k;
    for(const k in U){const T=U[k],F=FAC[T.f];
      const fa=T.hb?'kommt nur auf der Karte „Hinterm Berg“ vor (neutral)':F?'Fraktion '+F.n:'neutral';
      let s=`${T.n}: Einheit der Stufe ${T.tier}, ${fa}${T.boss?', Boss':''}. Angriff ${T.att}, Verteidigung ${T.def}, Schaden ${T.min}–${T.max}, Leben ${T.hp}, Tempo ${T.spd}`;
      if(T.shots)s+=`, ${T.shots} Schuss`;
      /* Kaufbar? Nur Einheiten einer Fraktion, in deren Städten; neutrale Wesen und Bosse nie (ihr Preis ist nur ein Rechenwert) */
      if(F){const st=F.units.indexOf(BASIS[k]||k)+1;s+=`. Kaufbar in Städten der Fraktion ${F.n} ${BASIS[k]?'nach dem Ausbau der Behausung der Stufe '+st:'in der Behausung der Stufe '+st} für ${kost(T.cost)}, Zuwachs ${T.grow} pro Woche`}
      else if(T.boss)s+='. Nicht kaufbar: ein Boss, der einen Weg bewacht; schließt sich nie an und flieht nie';
      else s+='. Nicht kaufbar (in keiner Stadt): ein neutrales Wesen, das auf der Karte lebt; manchmal schließt es sich einem Helden an (teils gegen Gold) oder flieht';
      const ab=typeof abil==='function'?abil(T):'';if(ab)s+='. Besonderheiten: '+ab;
      if(UPG[k])s+=`. Aufgewertet wird daraus: ${U[UPG[k]].n}`;if(BASIS[k])s+=`. Aufgewertete Form von: ${U[BASIS[k]].n}`;
      add('Einheit '+T.n,s+'.')}
    /* Überblick: die stärksten Einheiten, getrennt nach kaufbar und nicht kaufbar */
    {const st=k=>U[k].aiv||0,kauf=Object.keys(U).filter(k=>FAC[U[k].f]).sort((a,b)=>st(b)-st(a)),neu=Object.keys(U).filter(k=>!FAC[U[k].f]).sort((a,b)=>st(b)-st(a));
     add('Stärkste Einheiten – beste, stärkste, kaufbar, neutral, Boss',`Die stärksten Einheiten, die man kaufen kann: ${kauf.slice(0,8).map(k=>U[k].n+' ('+FAC[U[k].f].n+')').join(', ')}. Die stärkste kaufbare je Fraktion: ${Object.keys(FAC).map(f=>{const k=kauf.find(k=>U[k].f===f);return FAC[f].n+': '+U[k].n}).join('; ')}. Nicht kaufbar und am stärksten (neutral oder Boss): ${neu.slice(0,6).map(k=>U[k].n+(U[k].boss?' (Boss)':'')).join(', ')}.`)}
    /* Fraktionen */
    for(const k in FAC){const F=FAC[k];add('Fraktion '+F.n,`Fraktion ${F.n}. Einheiten (Stufe 1 bis 7): ${F.units.map(u=>U[u].n).join(', ')}. Aufgewertet: ${F.units.map(u=>UPG[u]?U[UPG[u]].n:'').filter(Boolean).join(', ')}. Heldenklassen: ${Object.values(F.cls||{}).map(c=>c.n).join(' und ')}. Städte heißen zum Beispiel ${(F.towns||[]).join(', ')}.`)}
    /* Gebäude und Behausungen */
    for(const k in BLD){const B=BLD[k];add('Gebäude '+B.n,`Gebäude ${B.n}: ${B.d||''}. Kosten: ${kost(B.cost)}${B.req&&B.req.length?'. Braucht vorher: '+B.req.map(r=>BLD[r]?BLD[r].n:r).join(', '):''}.`)}
    if(typeof DWC!=='undefined')add('Behausungen',`Behausungen (eine je Einheitenstufe 1 bis 7) kosten: ${Object.keys(DWC).map(k=>'Stufe '+(+k+1)+': '+kost(DWC[k])).join('; ')}. Pro Tag kann in einer Stadt ein Gebäude gebaut werden. Ausbau einer Behausung erlaubt die aufgewertete Einheit.`);
    /* Behausungen je Fraktion mit Einheitennamen (im Spiel heißen sie „Behausung: <Einheit>“) */
    for(const f in FAC){const F=FAC[f];add('Behausungen '+F.n,`Behausungen der Fraktion ${F.n} (im Spiel heißen sie „Behausung:“ und dann der Name der Einheit): ${F.units.map((u,i)=>'Stufe '+(i+1)+' '+U[u].n+' – Behausung bauen kostet '+kost(DWC[i])+(UPG[u]&&typeof UPC!=='undefined'?', danach Ausbau für '+U[UPG[u]].n+' kostet zusätzlich '+kost(UPC[i]):'')).join('; ')}. Jede Woche wachsen neue Einheiten nach.`)}
    /* Was Truppen stärker macht (allgemein, ohne interne Formeln) */
    add('Was Truppen stärker macht – stärker, verbessern, Tipps',`Truppen werden stärker durch: höhere Einheitenstufen und aufgewertete Einheiten (Behausung ausbauen, vorhandene Truppen in der Stadt gegen den Preisunterschied aufrüsten); die Werte des Helden – Angriff erhöht den Schaden aller Truppen, Verteidigung senkt den erlittenen Schaden; Heldenfähigkeiten wie ${['angriff','ruestung','schiessen','fuehrung','glueck'].filter(k=>SK[k]).map(k=>SK[k].n).join(', ')}; Artefakte, die Angriff, Verteidigung, Moral oder Glück geben; gute Moral (ein Heer aus nur einem Volk) und Glück; Zauber wie Segen, Eile oder Steinhaut im Kampf; und schlicht mehr Truppen im Stapel. Stark gemischte Heere verlieren Moral.`);
    /* Zauber, Artefakte, Fähigkeiten, Gelände */
    for(const k in SP){const S=SP[k];add('Zauber '+S.n,`Zauber ${S.n} (Zauberstufe ${S.l}, kostet ${S.cost} Mana, Ziel: ${({enemy:'Gegner',ally:'eigene Einheit',all:'alle'}[S.tg]||S.tg)}): ${S.d}.`)}
    for(const k in ART){const a=ART[k];add('Artefakt '+a.n,`Artefakt ${a.n}: ${typeof artDesc==='function'?artDesc(k):''}${a.q?' (Belohnung einer Aufgabe)':''}.`)}
    for(const k in SK){const S=SK[k];let d='';try{d=[1,2,3].map(l=>['Grundlagen','Fortgeschritten','Experte'][l-1]+': '+(typeof S.d==='function'?S.d(l):S.d)).join('; ')}catch(e){}add('Fähigkeit '+S.n,`Heldenfähigkeit ${S.n}. ${d}.`)}
    add('Gelände',`Bewegungskosten je Gelände auf der Karte (Wiese = 100): ${Object.values(TER).map(T=>T.n+' '+(T.p===0?'unpassierbar':T.cost)).join(', ')}.`);
    /* Helden und ihre Eigenschaften (ohne den geheimen Gast) */
    const PR=typeof perksOf==='function'?perksOf:()=>({list:[]});
    for(const g of ['ally','enemy','austria'])for(const h of DEF_NAMES[g]||[]){const n=h.split(' – ')[0];
      add('Held '+n,`Held ${h}. ${g==='austria'?'Gehört zu den untoten Österreichern (Karte „Haberer & Habsburger“). ':''}Eigenschaften: ${PR(h).list.join('; ')||'keine besonderen'}.`)}
    /* Helge selbst: dass es ihn gibt und wo, aber nicht, wie oft (keine Chance, keine Prozente) */
    {const h=typeof HELGE==='string'?HELGE:'';add('Helge, der geheime Gast – Echse, Kröte, Eidechse mit Geige und Skateboard',`Helge ist der geheime Held des Spiels: ${h.split(' – ').slice(1).join(' – ')}. Man kann ihn nicht auswählen; er taucht nur selten als Gast in einer Taverne auf und lässt sich dort anheuern. Eigenschaften: ${PR(h).list.join('; ')}.`)}
    /* Adressen, nach denen gefragt wird */
    add('Links – Spiel, Archiv, Berichte, Adresse, spielen, installieren',`Das Spiel läuft im Browser unter https://heroes-of-chiemgau.pages.dev (am iPhone über Teilen → „Zum Home-Bildschirm“ als App installieren). Alle Spielberichte von Wolpi zum Blättern (Archiv): https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev/b. Wolpi in Telegram: @ChiemgauerBoteBot.`);
    /* Karten */
    const KB={chiemgau:'Der Chiemgau zwischen Inn, Chiemsee und Alpen mit Städten wie Wasserburg, Traunstein, Rosenheim, Prien und der Festung Burghausen; Fähren zu den Chiemsee-Inseln.',
      hh:'Die große Karte: Bayern im Norden gegen die untoten Österreicher im Süden, mit Bergen, Salzbergwerken und Fähren.',
      wasserburg:'Die Stadt Wasserburg am Inn im Kleinen: Altstadt in der Innschleife, Gassen und Pflaster, die Städte sind Bars und Wirtshäuser; über den Inn geht es nur über Brücken und Fähre.',
      hinterm:'Vier gleich gebaute Täler der Chiemgauer Alpen; jedes Tal ist nur über einen schmalen Pass mit Wächter mit der verschneiten Mitte verbunden, wo eine leere Festung und viele Schätze warten. Eigene Wesen wie Gams, Percht und Venedigermandl.',
      random:'Jedes Mal neu erzeugt.'};
    for(const k in MAPN)add('Karte '+txt(MAPN[k]),`Karte „${txt(MAPN[k])}“ – Spieler: ${{chiemgau:'bis 4',hh:'bis 6',wasserburg:'bis 4',hinterm:'bis 4',random:'bis 4'}[k]||'?'}. ${KB[k]||''}`);
    /* Anleitung aus dem Spiel, Absatz für Absatz */
    const hp=document.createElement('div');try{const alt=window.modal;window.modal=h=>{hp.innerHTML=h};A.help();window.modal=alt}catch(e){}
    hp.querySelectorAll('p,li').forEach(p=>{const x=txt(p.innerHTML);if(x.length>20)add('Anleitung: '+x.split(':')[0].slice(0,40),x,'anleitung')});
    /* Changelog: was wann neu kam */
    const wann=n=>{const d=DAT[n];return d?' (am '+(+d.slice(8))+'.'+(+d.slice(5,7))+'.'+d.slice(0,4)+')':''};
    for(const [n,x] of CHANGELOG)add('Neu Nr. '+n,`Änderung Nr. ${n}${wann(n)}: ${x}`,'neu');
    add('Neueste Änderungen – zuletzt neu im Spiel, aktuell, Update',`Zuletzt neu im Spiel (neueste zuerst): ${CHANGELOG.slice(-6).reverse().map(([n,x])=>'Nr. '+n+wann(n)+': '+x).join(' · ')}`,'daten');
    /* Kampagne: nur Kapitelnamen und Ziele, keine Abläufe */
    for(const k in CAMP){if(k==='tut')continue;const c=CAMP[k];(c.ms||[]).forEach((m,i)=>{const z=typeof m.goals==='object'&&m.goals?Object.values(m.goals).map(String).join('; '):'';
      add('Kampagne Kapitel '+(i+1),`Kampagne „${txt(c.n)}“, Kapitel ${i+1}: „${txt(m.n)}“${z?'. Ziele: '+z:''}.`,'kampagne')})}
    /* Grundwissen: der Überblick, den Helge bei jeder Frage mitbekommt (kompakt, ~8000 Zeichen) */
    {const ab=T=>[T.fly?'fliegt':'',T.shots?'Fernkampf':'',T.dbl?'2×':'',T.drain?'Lebensentzug':'',T.undead?'untot':'',T.noRet?'ohne Rückschlag':''].filter(Boolean).join(' ');
     const zeile=k=>{const T=U[k],F=FAC[T.f];return `${T.n}|${F?F.n:T.boss?'Boss':'neutral'}|${T.tier}|${T.att}/${T.def}|${T.min}-${T.max}|${T.hp}|${T.spd}|${F?kost(T.cost):'nicht kaufbar'}${ab(T)?'|'+ab(T):''}`};
     const fr=Object.keys(FAC).map(f=>`${FAC[f].n}: `+FAC[f].units.map(u=>U[u].n+(UPG[u]?'→'+U[UPG[u]].n:'')).join(', ')).join('\n');
     add('Grundwissen',[
      'ZIEL: Alle feindlichen Städte erobern und alle gegnerischen Helden besiegen. Rundenbasiert: Helden ziehen über die Karte, sammeln Rohstoffe, erobern Minen und Städte; Städte bauen pro Tag ein Gebäude, Truppen wachsen wöchentlich nach. Kampf auf einem Feld: Einheiten handeln nach Tempo, Fernkämpfer schießen, jeder Trupp schlägt einmal pro Runde zurück, der Held zaubert einmal pro Runde. Moral (ein Heer aus einem Volk +1, gemischte Heere weniger, Untote egal) lässt manchmal nochmal handeln, Glück macht manchmal doppelten Schaden. Nach einem Sieg kehren 30 % der Gefallenen verwundet zurück.',
      'FRAKTIONEN (Einheiten Stufe 1–7, → = aufgewertet):\n'+fr,
      'EINHEITEN (Name|Fraktion|Stufe|Angriff/Verteidigung|Schaden|Leben|Tempo|Preis|Besonderes); kaufbar nur in Städten der eigenen Fraktion in der Behausung der Stufe, aufgewertete erst nach Ausbau; neutrale Wesen schließen sich manchmal an, Bosse nie:\n'+Object.keys(U).map(zeile).join('\n'),
      'GEBÄUDE: '+Object.values(BLD).map(B=>B.n+' ('+kost(B.cost)+')').join(', ')+'. Behausungen Stufe 1–7: '+DWC.map(kost).join(' / ')+'; Ausbau: '+(typeof UPC!=='undefined'?UPC.map(kost).join(' / '):'')+'.',
      'ZAUBER: '+Object.values(SP).map(S=>S.n+' (Stufe '+S.l+', '+S.cost+' Mana)').join(', ')+'.',
      'FÄHIGKEITEN: '+Object.values(SK).map(S=>S.n).join(', ')+'. ARTEFAKTE: '+Object.values(ART).filter(a=>!a.q).map(a=>a.n).join(', ')+'.',
      'KARTEN: '+Object.keys(MAPN).map(k=>txt(MAPN[k])).join(', ')+'. HELDEN zum Auswählen: '+(DEF_NAMES.ally||[]).map(h=>h.split(' – ')[0]).join(', ')+'; Gegner u. a. '+(DEF_NAMES.enemy||[]).map(h=>h.split(' – ')[0]).join(', ')+'.'
     ].join('\n\n'),'grund')}
    return out},DAT);
  await b.close();
  /* Code: erlaubte Abschnitte, Zeile für Zeile zu Stücken bis ~1500 Zeichen */
  const src=fs.readFileSync(DATEI,'utf8'),zeilen=src.split('\n');let ab='',stueck=[],n=0;const code=[];
  const weg=()=>{if(!stueck.length)return;const x=stueck.join('\n'),fn=[...x.matchAll(/function (\w+)|^\s*(\w+)\(\)?[^)]*\)\s*\{/gm)].map(m=>m[1]||m[2]).filter(f=>f&&!/^(if|for|while|switch|return|else|catch|function)$/.test(f)).slice(0,4);
    code.push({t:'Code '+ab+(fn.length?': '+fn.join(', '):'')+' ('+(CODE_WORT[ab]||'')+')',x,a:'code'});stueck=[];n=0};
  for(const z of zeilen){const m=z.match(/^\/\* -{5,} (.+?) -{5,}/);if(m){weg();ab=m[1].trim();continue}
    if(!CODE_JA.includes(ab)||GEHEIM.test(z)||!z.trim())continue;
    for(let i=0;i<z.length;i+=1500){const t=z.slice(i,i+1500);if(n+t.length>1500)weg();stueck.push(t);n+=t.length}}
  weg();
  const alle=W.concat(code);
  fs.writeFileSync(path.join(__dirname,'wissen.json'),JSON.stringify(alle));
  const z=a=>alle.filter(e=>e.a===a).length,g=alle.find(e=>e.a==='grund');
  console.log('wissen.json:',alle.length,'Stücke,',Math.round(JSON.stringify(alle).length/1024),'KB – Daten',z('daten'),'Anleitung',z('anleitung'),'Neu',z('neu'),'Kampagne',z('kampagne'),'Code',z('code'),'– Grundwissen',g?g.x.length:0,'Zeichen');
})();
