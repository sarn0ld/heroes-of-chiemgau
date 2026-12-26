// Wolpis Spielbericht: macht aus einem Spielstand einen ausführlichen, immer gleich aufgebauten Bericht (Telegram-HTML).
// Reine Rechnung ohne Netz und ohne KI – läuft im Bot-Worker genauso wie in Node (Tests, probe.mjs).
// Eingabe: bericht({meta, st, D, extra}) – meta = Kopf des Berichts (wie in /reports), st = Spielstand (G),
//   D = spieldaten.json (Namen aus dem Spiel), extra = {art, zeit:[{kind,t}], versuche, vergleich:[tage], online:{created,updated,devs}}
// Ausgabe: {kurz: Kurzbericht (eine Nachricht), abschnitte:{verlauf,land,kampf,helden,momente,ziele,preise}, fenster:{…} (dieselben, nur Text, ≤200 Zeichen), knoepfe:[[schlüssel,beschriftung]],
//           teile: alle Abschnitte in fester Reihenfolge, sticker:'gut-gespielt'|'oh-mei'|…}
// Regeln des Projekts: Fraktionen nur mit Spielnamen; in Kampagne und Tutorial weder Fraktion noch Schwierigkeit nennen; keine echten Namen.

import {tempo} from './auswahl.mjs';
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const zahl=n=>{n=Math.round(n||0);const s=String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g,'.');return (n<0?'−':'')+s};
const proz=x=>Math.round(x*100)+' %';
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const mz=(n,ein,mehr)=>n+' '+(n===1?ein:mehr);
const DIFF={easy:'leicht',normal:'normal',hard:'schwer',brutal:'brutal'};
const MINE={gold:'Goldmine',wood:'Sägewerk',ore:'Erzmine',crystal:'Kristallmine'};
const BALKEN='▁▂▃▄▅▆▇█';

/* Gerät aus dem Berichtskopf: Modell bei Android, bei iPhones klein/mittel/groß nach der Bildschirmbreite */
/* Wolpis doofe Tipps – stehen unter jeder Analyse und kommen auch auf „Wolpi, einen Tipp!“ */
export const DOOF=['Gegner, die man nicht sieht, können einen auch nicht sehen. Glaube ich.','Vor jedem Kampf eine Breze essen. Hilft nicht, schmeckt aber.','Wenn der Kampf schlecht läuft: Handy umdrehen. Dann läuft er für den anderen schlecht.','Mehr Hasen in die Armee. Ich sage das ganz uneigennützig.','Einfach nicht verlieren. Funktioniert bei mir jedes Mal.','Den Zug erst beenden, wenn man fertig ist. Klingt banal, ich habe es trotzdem aufgeschrieben.','Dem Gegner vor der Schlacht freundlich zuwinken. Verwirrt ihn. Mich jedenfalls.','Gold nicht in der Hosentasche tragen. Das zieht beim Hoppeln nach unten.','Immer bergab angreifen. Auf der Karte ist das unten. Denke ich.','Drachen meiden. Das ist kein Spieltipp, das ist Lebenserfahrung.','Nachts spielen. Da schlafen die Gegner. Der Computer leider nicht.','Bei Regen drinnen kämpfen. Nasse Federn fliegen schlecht.','Den Helden öfter loben. Er hört es nicht, aber es schadet auch nicht.','Wer zuerst zuschlägt, hat schon einmal zugeschlagen. Tiefer wird es heute nicht.','Zeitung lesen. Am besten meine.','Den stärksten Gegner zuletzt angreifen. Oder gar nicht. Gar nicht ist auch eine Reihenfolge.','Minen erobern lohnt sich. Drinnen ist es dunkel, aber man gewöhnt sich daran.','Wer am Dienstag angreift, hat am Mittwoch frei. Statistisch nicht belegt.','Bogenschützen nach hinten stellen. Vorne stehen sie nur im Weg herum, sagen die vorne.','Vor dem Zaubern die Hände waschen. Der Zauber wird nicht besser, das Zauberbüchl bleibt aber sauber.','Immer einen Notgroschen behalten. Ich habe meinen vergraben und weiß nicht mehr, wo.','Dem Computer nie in die Augen schauen. Er hat keine, das macht es so unheimlich.','Wenn zwei sich streiten, die dritte Stadt nehmen.','Helden regelmäßig lüften. Besonders die untoten.','Am Montag keine Burg belagern. Am Montag hat alles zu.','Im Zweifel links herum. Rechts herum war ich schon, da war nichts.','Truppen kaufen, bevor das Gold alle ist. Danach wird es erfahrungsgemäß schwierig.','Nicht jeden Schatz aufheben. Doch, jeden. Vergiss, was ich gesagt habe.','Vor großen Schlachten früh ins Bett. Vor kleinen auch. Schlaf wird unterschätzt.','Die Karte ab und zu drehen. Geht nicht? Dann das Handy. Bringt nichts, sieht aber beschäftigt aus.','Skelette nicht unterschätzen. Sie haben nichts zu verlieren, außer Knochen.','Ein Gegner weniger ist ein Gegner weniger. Das habe ich selbst ausgerechnet.','Nie mit vollem Mund angreifen. Brösel auf dem Schlachtfeld locken Tauben an.','Wer den Zug beendet, bekommt einen neuen Tag geschenkt. Günstiger wird es nicht.','Burgen von außen bewundern, von innen besitzen.','Dem Wolpertinger vertrauen. Er hat Flügel, ein Geweih und keinerlei Ahnung.','Wenn der Gegner „tödlich“ ist: höflich grüßen und weitergehen. So halte ich es auch mit Gänsen.','Mehr als ein Held schadet nicht. Der zweite kann dem ersten die Tasche tragen.','Rohstoffe sind zum Ausgeben da. Außer Karotten. Die bitte bei mir abgeben.','Im Nebel langsam fahren. Gilt im Chiemgau und auf der Karte.','Die Moral der Truppe hebt man mit Lob. Oder mit Brotzeit. Brotzeit wirkt schneller.','Verbündeten ab und zu danken. Sie merken sich so etwas. Ich mir auch.','Nicht ärgern, wenn es schiefgeht. Ich bin einmal gegen eine Glastür geflogen und trage trotzdem Post aus.','Wer hoch stapelt, sieht weiter. Gilt für Brezen wie für Armeen.','Den Fluss an der Brücke überqueren. Woanders wird man nass, und nasse Post liest keiner.','Jeden Tag eine gute Tat. Und eine Stadt. Die Reihenfolge ist egal.','Beim Angriff laut rufen. Bringt nichts, aber man fühlt sich wichtiger.','Geduld. Die habe ich nicht, deshalb empfehle ich sie anderen.','Wer den Bericht bis hierher gelesen hat, dem ist nicht mehr zu helfen. Willkommen im Club.','Aufgewertete Truppen sind besser als nicht aufgewertete. Für diese Erkenntnis bin ich weit geflogen.'];
export function geraet(m){
  if(!m||(!m.dev&&!m.m&&!m.scr))return '';
  const w=+(String(m.scr||'').split('x')[0])||0,wie=m.app===true?'als App':m.app===false?'im Browser':'';
  let g;
  if(m.dev==='ios')g=(w&&w<=375?'kleines iPhone':w>=414?'großes iPhone':w?'mittleres iPhone':'iPhone')+(m.os?' ('+m.os+')':'');
  else if(m.dev==='android')g=(m.m||'Android-Handy')+(m.os?' ('+m.os+')':'');
  else g=(m.m||m.os||m.dev||'Rechner')+(m.br?' ('+m.br+')':'');
  return g+(wie?', '+wie:'');
}

export function bericht({meta,st,D,extra}){
  meta=meta||{};extra=extra||{};D=D||{u:{},f:{},m:{},a:{},sk:{},c:{}};
  const P=st.players||[],hist=st.hist||[],blog=st.blog||[],evlog=st.evlog||[],objs=st.objs||[],W=st.W||1;
  const camp=st.camp||null,art=extra.art||(camp?(camp.c==='tut'?'tutorial':'kampagne'):extra.online?'online':'solo');
  const story=art==='kampagne'||art==='tutorial';           /* dort keine Fraktion, keine Schwierigkeit */
  const key=String(meta.gid||meta.online||meta.id||'x');
  const wahl=(liste,salz)=>liste[hash(key+salz)%liste.length];
  const nm=i=>esc((P[i]||{}).name||'Spieler '+(i+1));
  const uname=t=>(D.u[t]||{}).n||t;
  const team=i=>P[i]&&P[i].team!=null?P[i].team:'p'+i;
  const menschen=P.map((p,i)=>i).filter(i=>!P[i].ai);
  const ich=art==='online'?null:(menschen.length?menschen[0]:0);   /* offline: der Mensch; online: alle gleich behandeln */
  /* Sieger: offline aus dem Bericht, online alle, die nicht ausgeschieden sind */
  let sieger=[];
  if(meta.win!=null&&meta.win>=0&&P[meta.win]){const t=team(meta.win);sieger=P.map((p,i)=>i).filter(i=>team(i)===t)}
  else sieger=P.map((p,i)=>i).filter(i=>!P[i].out);
  if(sieger.length===P.length&&P.length>1)sieger=[];           /* niemand ausgeschieden und kein Sieger gemeldet */
  /* Kapitel ohne Gegner (Kapitel 3: Stefan und der verbündete David): Das Team sagt dort nichts – gemeldet ist der Mensch = geschafft, der Verbündete = verloren (12/2026: Siege standen als „Verloren“ im Bericht) */
  const ohneGegner=!!camp&&P.length>1&&menschen.length>0&&new Set(P.map((p,i)=>team(i))).size===1&&meta.win!=null&&!!P[meta.win];
  if(ohneGegner)sieger=P[meta.win].ai?[]:menschen.slice();
  const gewonnen=i=>sieger.includes(i);
  const tage=hist.length?hist[hist.length-1].d:(st.day||meta.day||0);
  const objById=new Map(objs.map(o=>[o.id,o]));
  /* Ortsname zu einem Feld: nächste Stadt oder Beschriftung */
  const orte=objs.filter(o=>o.type==='town'&&o.name).map(o=>({t:o.name,x:o.x,y:o.y})).concat((st.labels||[]).map(l=>({t:l.t,x:l.x,y:l.y})));
  const ort=(x,y)=>{let b=null,bd=1e9;for(const o of orte){const d=Math.hypot(o.x-x,o.y-y);if(d<bd){bd=d;b=o}}return b&&bd<=12?(bd<=1.5?'in ':'bei ')+esc(b.t):''};

  /* ---------- Verlauf der Stärke ---------- */
  const S=P.map((_,p)=>hist.map(r=>(r.s||[])[p]||0));
  const spitze=S.map(a=>a.reduce((m,v)=>Math.max(m,v),0));
  const fuehrt=hist.map((r,i)=>{let b=-1,bv=0;P.forEach((_,p)=>{if(S[p][i]>bv){bv=S[p][i];b=p}});return b});
  const wechsel=[];for(let i=1;i<fuehrt.length;i++)if(fuehrt[i]>=0&&fuehrt[i-1]>=0&&team(fuehrt[i])!==team(fuehrt[i-1]))wechsel.push({d:hist[i].d,p:fuehrt[i]});
  const linie=p=>{const a=S[p],n=Math.min(14,a.length),mx=Math.max(1,...spitze);let s='';for(let k=0;k<n;k++){const v=a[n===1?0:Math.round(k*(a.length-1)/(n-1))];s+=v<=0?'·':BALKEN[Math.min(7,Math.floor(v/mx*7.999))]}return s};
  const einbruch=[];P.forEach((_,p)=>{for(let i=1;i<hist.length;i++){const a=S[p][i-1],b=S[p][i];if(a>=3000&&b>=a*0.05&&b<a*0.65)einbruch.push({d:hist[i].d,p,a,b})}});
  /* seit wann liegt der Sieger vorn? */
  let vornAb=null;if(sieger.length&&P.length>1&&!ohneGegner){const t=team(sieger[0]);let i=fuehrt.length-1;while(i>=0&&fuehrt[i]>=0&&team(fuehrt[i])===t)i--;vornAb=i<0?0:(hist[i+1]||{}).d}

  /* ---------- Städte und Minen ---------- */
  const HO=st.histO||[],besitz=(i,p,typ)=>{let n=0;const o=hist[i].o||[];for(let k=0;k<HO.length;k++){const ob=objById.get(HO[k]);if(o[k]===p&&ob&&ob.type===typ)n++}return n};
  const wechselOrt=[];                                         /* Besitzerwechsel von Städten */
  for(let i=1;i<hist.length;i++){const a=hist[i-1].o||[],b=hist[i].o||[];for(let k=0;k<HO.length;k++)if(a[k]!==b[k]&&b[k]>=0){const ob=objById.get(HO[k]);if(ob&&ob.type==='town')wechselOrt.push({d:hist[i].d,von:a[k],an:b[k],ob})}}
  const letzter=hist.length-1,staedte=p=>letzter>=0?besitz(letzter,p,'town'):objs.filter(o=>o.type==='town'&&o.owner===p).length,minen=p=>letzter>=0?besitz(letzter,p,'mine'):objs.filter(o=>o.type==='mine'&&o.owner===p).length;
  const maxBesitz=(p,typ)=>{let m=0;for(let i=0;i<hist.length;i++)m=Math.max(m,besitz(i,p,typ));return m};
  const gold=p=>hist.map(r=>r.g?r.g[p]||0:null).filter(v=>v!=null);
  const mittel=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:0;

  /* ---------- Kämpfe ---------- */
  const kaempfe=p=>blog.filter(b=>b.a[1]===p||b.b[1]===p).map(b=>{const s=b.a[1]===p?0:1,g=s?b.a:b.b,e=b.s||[0,0,0,0];
    const eig=s?b.b:b.a;return {d:b.d,x:b.x,y:b.y,sieg:b.w===s,ang:s===0,ich:eig[0]==='held'?esc(eig[3]):eig[0]==='stadt'?'die Besatzung von '+esc(eig[3]):nm(p),vor:e[s*2],nach:e[s*2+1],gvor:e[(1-s)*2],gnach:e[(1-s)*2+1],g,
      wer:g[0]==='monster'?g[3]+'× '+esc(uname(g[2])):g[0]==='stadt'?'die Stadt '+esc(g[3]):esc(g[3]),art:g[0]}});
  const verlust=k=>k.vor>0?Math.max(0,1-k.nach/k.vor):0;
  const gefallen=p=>evlog.filter(e=>e.ty==='fall'&&e.o===p),geflohen=p=>evlog.filter(e=>e.ty&&e.ty!=='fall'&&e.ty!=='out'&&e.o===p);
  const bilanz=p=>{const k=kaempfe(p),st2=(P[p]||{}).st||{};return k.length?{w:k.filter(x=>x.sieg).length,l:k.filter(x=>!x.sieg).length,k}:{w:st2.won||0,l:st2.lost||0,k:[]}};

  /* ---------- Helden ---------- */
  const HH=st.histH||{},weg={},still={},dabei={};             /* Laufleistung, Tage ohne Bewegung, Tage auf der Karte je Held */
  for(let i=1;i<hist.length;i++){const a=new Map(),h0=hist[i-1].h||[],h1=hist[i].h||[];for(let k=0;k<h0.length;k+=3)a.set(h0[k],h0[k+2]);
    for(let k=0;k<h1.length;k+=3){const id=h1[k],j=h1[k+2];dabei[id]=(dabei[id]||0)+1;if(!a.has(id))continue;const f=a.get(id),d=Math.max(Math.abs(f%W-j%W),Math.abs(((f/W)|0)-((j/W)|0)));weg[id]=(weg[id]||0)+d;if(!d)still[id]=(still[id]||0)+1}}
  const heldenMax=p=>hist.reduce((m,r)=>{let n=0;const h=r.h||[];for(let k=0;k<h.length;k+=3)if(h[k+1]===p)n++;return Math.max(m,n)},0);
  const helden=p=>(st.heroes||[]).filter(h=>h.owner===p);
  const armee=h=>{const m={};for(const x of h.army||[])if(x)m[x.t]=(m[x.t]||0)+x.n;return Object.keys(m).map(t=>({n:m[t],t,v:m[t]*((D.u[t]||{}).v||0)})).sort((a,b)=>b.v-a.v)};
  const ungenutzt=p=>{let v=0;for(const t of objs)if(t.type==='town'&&t.owner===p){const us=(D.fu||{})[t.f]||[];(t.av||[]).forEach((n,i)=>{v+=n*((D.u[us[i]]||{}).v||0)});for(const x of t.gar||[])if(x)v+=x.n*((D.u[x.t]||{}).v||0)}return v};

  /* ---------- Abschnitte ---------- */
  /* Einzelheiten je Abschnitt (kommen nur auf Wunsch, über die Knöpfe unter dem Kurzbericht): Überschrift, Zeilen, Wolpis Satz */
  const TEIL={'📈':'verlauf','🏰':'land','⚔️':'kampf','🦸':'helden','📜':'momente','🎯':'ziele','🎒':'ziele','🥨':'preise'};
  /* Dazu je Abschnitt eine Fassung fürs kleine Fenster in Gruppen (nur Text, höchstens 200 Zeichen): erst die Hauptzeilen, dann – wenn Platz bleibt – die eingerückten */
  const roh=z=>z.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')
    .replace(/ \((höchstens|am Tagesende meist) [\d.]+\)/g,'').replace(/ am Ende, höchstens \d+ zugleich/,'').replace('Größter Brocken: ','').replace('(Stärke ','(').replace(' Gold am Ende übrig)',' Gold)').replace(' eingenommen)',')')
    .replace(/\(Angriff (\d+), Abwehr (\d+), Zauber (\d+), Wissen (\d+)\)/,'(A$1 V$2 Z$3 W$4)').replace(' der eigenen Stärke verloren',' Verlust').replace('Am weitesten gelaufen: ','').replace(/ · /g,' ').replace(/\s+/g,' ').trim();   /* fürs Fenster knapper */
  const eng=zeilen=>{const z=zeilen.filter(Boolean),aus=[];let n=0;const nimm=x=>{const t=roh(x);if(!t||aus.includes(t))return;const frei=200-n-(aus.length?1:0);if(t.length<=frei){aus.push(t);n+=t.length+(aus.length>1?1:0)}else if(!aus.length){aus.push(t.slice(0,199)+'…');n=200}};
    for(const x of z)if(!/^\s/.test(x))nimm(x);for(const x of z)if(/^\s/.test(x))nimm(x);return aus.join('\n')};
  const A={},F={};const ab=(kopf,zeilen,wolpi)=>{const k=TEIL[kopf.split(' ')[0]];if(k){A[k]='<b>'+kopf+'</b>\n'+zeilen.filter(Boolean).join('\n')+(wolpi?'\n🐰 <i>'+wolpi+'</i>':'');F[k]=eng(zeilen)}};
  const PLATZ={wipfelrest:'die Wipfel',tage:'der Frist',wipfel:''},ziel=t=>esc(String(t).replace(/\{(\w+)\}/g,(m,k)=>PLATZ[k]!=null?PLATZ[k]:'…').replace(/\s+/g,' ').trim());  /* Platzhalter der Zieltexte füllt sonst das Spiel */
  const datum=t=>{try{return new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(t))+' Uhr'}catch(e){return ''}};
  const dauer=ms=>{const m=Math.round(ms/60000);return m<1?'unter einer Minute':m<90?mz(m,'Minute','Minuten'):m<48*60?(Math.round(m/6)/10+'').replace('.',',')+' Stunden':mz(Math.round(m/1440),'Tag','Tage')};
  const zeit=(extra.zeit||[]).slice().sort((a,b)=>a.t-b.t),tEnde=meta.at||(zeit.length?zeit[zeit.length-1].t:0)||(extra.online||{}).updated||0;
  const tStart=art==='online'?(extra.online||{}).created:(zeit.find(z=>z.kind==='start')||{}).t;
  const kap=camp&&D.c[camp.c]?D.c[camp.c]:null,mis=kap?kap.ms[camp.m]:null;

  /* 1 Kopf: Art, Datum, Dauer, Gerät, wer gegen wen */
  const titel=art==='online'?'Online-Partie':art==='tutorial'?'Tutorial'+(mis?' „'+esc(mis.n)+'“':''):art==='kampagne'?'Kampagne'+(kap?' „'+esc(kap.n)+'“':'')+(mis?', Kapitel '+(camp.m+1)+' „'+esc(mis.n)+'“':''):'Einzelspiel';
  const karte=story?'':'🗺️ '+esc(D.m[st.map]||D.m[meta.map]||st.map||'unbekannte Karte');
  const ger=art==='online'?Object.entries((extra.online||{}).devs||{}).map(([s,d])=>nm(+s)+': '+esc(geraet(d))).filter(x=>!/: $/.test(x)).join(' · '):esc(geraet(meta));
  const viele=new Set(P.map((_,i)=>team(i))).size<P.length;
  const grund=meta.why||(camp&&camp.why)||'',zielN=mis&&/^Ziel erreicht: (\w+)/.test(grund)?mis.goals[RegExp.$1]:'';
  const hatGewonnen=ich!=null?gewonnen(ich):null;
  const auffaellig=[];let tipps=[];
  const kurzWolpi=hatGewonnen===false?wahl(['Das war nichts. Ich sage es, weil es sonst keiner sagt.','Verloren. Aber immerhin mit Zuschauer.','Kopf hoch. Ich habe auch schon einmal ein Wettrennen gegen eine Schnecke verloren. Sie hatte Rückenwind.'],'erg'):
    tage<=10?wahl(['Das ging schnell. Ich hatte mir gerade erst eine Breze geholt.','Kurzer Prozess. Der Gegner sucht vermutlich noch seinen Helm.'],'erg'):
    tage>=35?wahl(['Das hat gedauert. Mir ist zwischendurch ein zweites Geweih gewachsen.','Eine lange Geschichte. Ich habe sie trotzdem gelesen, ich werde dafür bezahlt. In Karotten.'],'erg'):
    wahl(['Sauber zu Ende gebracht. Das kommt auf die Titelseite.','Ein Sieg ist ein Sieg. Ich schreibe trotzdem „knapp“, das verkauft sich besser.'],'erg');

  /* 4 Verlauf */
  if(hist.length>1){
    const z=[];P.forEach((p,i)=>z.push(nm(i)+' (Spitze '+zahl(spitze[i])+')','<code>'+linie(i)+'</code>'));
    if(P.length>1){
      z.push(wechsel.length?'🔀 Führungswechsel: '+wechsel.length+' (Tag '+wechsel.slice(0,5).map(w=>w.d).join(', ')+(wechsel.length>5?' …':'')+')':'🔀 Führungswechsel: keiner');
      if(sieger.length&&vornAb!=null)z.push(vornAb<=1?'📍 '+sieger.map(nm).join(' und ')+' lag vom ersten Tag an vorn':'📍 Wendepunkt: ab Tag '+vornAb+' lag '+sieger.map(nm).join(' und ')+' durchgehend vorn');
    }
    for(const e of einbruch.slice(0,3))z.push('📉 Tag '+e.d+': '+nm(e.p)+' verliert '+proz(1-e.b/e.a)+' der Stärke ('+zahl(e.a)+' → '+zahl(e.b)+')');
    ab('📈 Verlauf der Truppenstärke',z,
      P.length===1?'Die Kurve geht nach oben. Mehr verlange ich von einer Kurve nicht.':wechsel.length>=3?'Rauf, runter, rauf – mir ist vom Zuschauen schlecht geworden.':wechsel.length===0?'Spannend wie ein Fahrplan. Einer vorn, der andere hinterher.':einbruch.length?'Da ist jemandem die halbe Armee abhandengekommen. Ich habe nicht hingeschaut. Doch, habe ich.':'Einmal hin, einmal her – immerhin hat sich etwas bewegt.');
  }

  /* 5 Land und Geld */
  {const z=P.map((p,i)=>{const g=gold(i),r=p.res||{};return (p.out?'💀 ':'▫️ ')+nm(i)+': 🏰 '+staedte(i)+(hist.length>1?' (höchstens '+maxBesitz(i,'town')+')':'')+' · ⛏️ '+minen(i)+(hist.length>1?' (höchstens '+maxBesitz(i,'mine')+')':'')+' · 💰 '+zahl(r.gold)+(g.length>3?' (am Tagesende meist '+zahl(mittel(g))+')':'')});
   const erste=wechselOrt.find(w=>w.von>=0);if(erste)z.push('🚩 Erste eroberte Stadt: '+esc(erste.ob.name)+' an Tag '+erste.d+' durch '+nm(erste.an)+' (vorher '+nm(erste.von)+')');
   const reich=ich!=null?mittel(gold(ich)):0;
   ab('🏰 Land und Geld',z,reich>=6000?'So viel Gold auf dem Konto – wer soll das alles tragen? Ich nicht.':ich!=null&&minen(ich)===0&&tage>5?'Keine einzige Mine. Vom Zuschauen wird man nicht reich, ich weiß das aus Erfahrung.':wahl(['Wer die Minen hat, hat das Sagen. Wer die Brezen hat, hat mich.','Geld allein gewinnt keinen Krieg. Aber es hilft beim Verlieren ungemein.','Schöne Ländereien. Ich wohne übrigens noch zur Miete.'],'land'))}

  /* 6 Kämpfe */
  {const z=[];let teuer=null,dick=null,niederlagen=[];
   for(const i of (ich!=null?[ich]:menschen.length?menschen:P.map((_,i)=>i))){const b=bilanz(i),k=b.k,sw=k.filter(x=>x.sieg);
     z.push('⚔️ '+nm(i)+': '+b.w+' gewonnen, '+b.l+' verloren'+(b.w+b.l?' ('+proz(b.w/(b.w+b.l))+')':''));
     if(k.length){const ohne=sw.filter(x=>verlust(x)<0.02).length,mv=sw.length?sw.reduce((s,x)=>s+verlust(x),0)/sw.length:0;
       z.push('   davon '+k.filter(x=>x.art==='monster').length+' gegen Kreaturen, '+k.filter(x=>x.art==='held').length+' gegen Helden, '+k.filter(x=>x.art==='stadt').length+' um Städte');
       if(sw.length)z.push('   🧹 '+mz(ohne,'Sieg','Siege')+' fast ohne Verluste · mittlerer Verlust je Sieg '+proz(mv));
       for(const x of sw){if(!teuer||verlust(x)*x.vor>verlust(teuer)*teuer.vor)teuer=Object.assign({p:i},x);if(!dick||x.gvor>dick.gvor)dick=Object.assign({p:i},x)}
       niederlagen=niederlagen.concat(k.filter(x=>!x.sieg).map(x=>Object.assign({p:i},x)))}}
   if(dick)z.push('🐲 Größter Brocken: Tag '+dick.d+', '+dick.ich+' schlägt '+dick.wer+' '+ort(dick.x,dick.y)+' (Stärke '+zahl(dick.vor)+' gegen '+zahl(dick.gvor)+')');
   if(teuer&&verlust(teuer)>=0.05)z.push('🩸 Teuerster Sieg: Tag '+teuer.d+' gegen '+teuer.wer+' – '+proz(verlust(teuer))+' der eigenen Stärke verloren');
   for(const x of niederlagen.slice(0,4))z.push('💥 Niederlage Tag '+x.d+': '+x.ich+(x.ang?' greift '+x.wer+' an':' wird von '+x.wer+' angegriffen')+' '+ort(x.x,x.y)+' ('+zahl(x.vor)+' gegen '+zahl(x.gvor)+(x.gvor>x.vor?'':', obwohl auf dem Papier stärker')+')');
   if(niederlagen.length>4)z.push('   … und '+(niederlagen.length-4)+' weitere Niederlagen');
   const pvp=[];for(const r of hist)for(const e of r.e||[])if(e.length===7)pvp.push({d:r.d,e});
   if(!blog.length)for(const {d,e} of pvp.slice(-6)){const w=HH[e[2]],l=HH[e[3]],t=e[4]>=0?objById.get(e[4]):null;z.push('🤺 Tag '+d+': '+(w?esc(w.n):nm(e[5]))+' besiegt '+(l?esc(l.n):t?'die Besatzung':nm(e[6]))+(t?' und nimmt '+esc(t.name||'eine Stadt'):' '+ort(e[0],e[1])))}
   const b0=ich!=null?bilanz(ich):null;
   ab('⚔️ Kämpfe',z,b0&&b0.l===0&&b0.w>=5?'Kein einziger Kampf verloren. Ich bin beeindruckt, und ich bin selten beeindruckt.':niederlagen.some(x=>x.ang&&x.gvor>x.vor*1.3)?'Auf einen stärkeren Gegner loszugehen ist mutig. Das Wort, das ich eigentlich suche, ist ein anderes.':b0&&b0.w+b0.l===0?'Kein Kampf. Sehr friedlich. Ich schreibe trotzdem „Schlacht“ in die Überschrift.':wahl(['Es hat gekracht. Ich habe mitgeschrieben, so schnell meine Pfoten konnten.','Viel Getöse. Mein Geweih wackelt jetzt noch.','Wer austeilt, muss auch einstecken können. Sagt man. Ich teile lieber nur aus.'],'kampf'))}

  /* 7 Helden */
  {const z=[];let laeufer=null,faul=null;
   for(const i of P.map((_,i)=>i)){const hs=helden(i).sort((a,b)=>(b.level||0)-(a.level||0));if(!hs.length&&P[i].out)continue;
     z.push((ich===i||(!P[i].ai&&art==='online')?'🦸 ':'▫️ ')+'<b>'+nm(i)+'</b>: '+mz(hs.length,'Held','Helden')+' am Ende, höchstens '+heldenMax(i)+' zugleich'+(gefallen(i).length?', '+gefallen(i).length+'-mal gefallen':'')+(geflohen(i).length?', '+geflohen(i).length+'-mal geflohen':''));
     for(const h of hs.slice(0,P[i].ai?1:3)){const a=armee(h),sk=Object.entries(h.sk||{}).map(([k,v])=>(D.sk[k]||k)+' '+v);
       /* je Held ein kleiner Block mit Leerzeile davor: Name und Stufe, Werte in einer Zeile, dann Fähigkeiten, Armee, Laufweg (Wunsch des Spielers: übersichtlicher) */
       z.push(' ','<b>'+esc(h.name)+'</b> · Stufe '+(h.level||1)+((h.arts||[]).length?' · '+mz(h.arts.length,'Artefakt','Artefakte'):''));
       z.push('⚔️ '+(h.att|0)+' · 🛡️ '+(h.def|0)+' · ✨ '+(h.pow|0)+' · 📖 '+(h.know|0)+(!P[i].ai&&sk.length?' · '+esc(sk.join(', ')):''));
       if(!P[i].ai){if(a.length)z.push('🪖 '+a.slice(0,3).map(x=>x.n+'× '+esc(uname(x.t))).join(', ')+(a.length>3?' …':''));
         if(weg[h.id]!=null)z.push('👣 '+zahl(weg[h.id])+' Felder'+(still[h.id]?' · '+still[h.id]+' von '+dabei[h.id]+' Tagen ohne Bewegung':''))}}}
   z.push(' ');
   for(const id in weg){const m=HH[id];if(!m)continue;if(!laeufer||weg[id]>weg[laeufer])laeufer=id;if(dabei[id]>=6&&P[m.o]&&!P[m.o].ai&&(still[id]||0)/dabei[id]>=0.5&&(!faul||still[id]>still[faul]))faul=id}
   if(laeufer)z.push('🏃 Am weitesten gelaufen: '+esc(HH[laeufer].n)+' mit '+zahl(weg[laeufer])+' Feldern');
   if(faul)z.push('🛋️ Am liebsten daheim: '+esc(HH[faul].n)+' ('+still[faul]+' von '+dabei[faul]+' Tagen ohne Bewegung)');
   ab('🦸 Helden',z,faul?'Ein Held, der nur herumsteht, ist eine Statue. Statuen bekommen bei mir keine Schlagzeile.':ich!=null&&heldenMax(ich)<=1&&tage>=10?'Ein einziger Held für alles. Der arme Kerl. Ich habe ihm zugewinkt, er hatte keine Zeit.':wahl(['Tapfere Leute. Ich hätte mich an ihrer Stelle unter dem Bett versteckt.','Die Helden haben geliefert. Ich übrigens auch: diesen Bericht.','Beeindruckende Lebensläufe. In meinem steht nur „Bote“ und „kann hoppeln“.'],'held'))}

  /* 8 Schlüsselmomente */
  {const M=[];const add=(d,w,t)=>M.push({d,w,t});
   for(const w of wechselOrt)add(w.d,w.von>=0?(w.ob.cap?5:4):1,'🏰 '+nm(w.an)+' nimmt '+esc(w.ob.name)+(w.von>=0?' von '+nm(w.von):''));
   for(const e of evlog){if(e.ty==='out')add(e.day,6,'💀 '+nm(e.o)+' scheidet aus');else if(e.ty==='fall')add(e.day,3,'⚰️ '+esc(e.n)+(esc(e.n)===nm(e.o)?'':' ('+nm(e.o)+')')+' fällt gegen '+esc(String(e.by||'unbekannt').replace(/^wilden /,'wilde ')));else if(e.n)add(e.day,2,'🏳️ '+esc(e.n)+(esc(e.n)===nm(e.o)?'':' ('+nm(e.o)+')')+' flieht vor '+esc(e.by||'unbekannt'))}
   for(const w of wechsel)add(w.d,2,'🔀 '+nm(w.p)+' übernimmt die Führung');
   for(const e of einbruch)add(e.d,3,'📉 '+nm(e.p)+' verliert '+proz(1-e.b/e.a)+' der Stärke');
   if(ich!=null){const k=kaempfe(ich);const tot=new Set(evlog.filter(e=>e.ty==='fall').map(e=>e.day+'|'+esc(e.n)));for(const x of k.filter(x=>!x.sieg&&!tot.has(x.d+'|'+x.ich)))add(x.d,3,'💥 '+x.ich+' verliert gegen '+x.wer);for(const x of k.filter(x=>x.sieg&&x.art==='held'&&!tot.has(x.d+'|'+x.wer)))add(x.d,3,'🤺 '+x.ich+' besiegt '+x.wer);
     for(const x of k.filter(x=>x.sieg&&x.art==='monster').sort((a,b)=>b.gvor-a.gvor).slice(0,2))add(x.d,2,'🐲 '+x.ich+' schlägt '+x.wer)}
   const top=M.slice().sort((a,b)=>b.w-a.w||a.d-b.d).slice(0,12).sort((a,b)=>a.d-b.d);
   {const g=new Set(),sorte=new Set(),kand=M.filter(m=>m.w>=3);/* erst je Art eines (Stadt, Held, Einbruch …), dann auffüllen */
    for(const nurNeu of [1,0])for(const m of kand){const so=m.t.split(' ')[0];if(auffaellig.length>=3||g.has(m.t)||(nurNeu&&sorte.has(so)))continue;g.add(m.t);sorte.add(so);auffaellig.push(m)}auffaellig.sort((a,b)=>a.d-b.d)}
   const seen=new Set(),z=[];for(const m of top){const s='Tag '+m.d+': '+m.t;if(!seen.has(s)){seen.add(s);z.push(s)}}
   ab('📜 Schlüsselmomente',z.length?z:['Nichts, was eine Schlagzeile wert wäre.'],z.length>=8?'So viel los – ich bin mit dem Schreiben kaum hinterhergekommen.':z.length<=2?'Ruhige Partie. Ich habe nebenbei ein Kreuzworträtsel gelöst.':wahl(['Das sind die Stellen, an denen ich kurz aufgehört habe zu kauen.','Die Höhepunkte. Den Rest habe ich verschlafen, das bleibt aber unter uns.'],'moment'))}

  /* 9 Kampagne und Tutorial: Ziele, Aufgaben, Zeiten, Anläufe */
  if(story){const z=[],done=new Set(camp.done||[]);
   if(art==='kampagne'&&mis){for(const [id,t] of Object.entries(mis.goals||{}))if(done.has(id)||(camp.goal||[]).includes(id))z.push((done.has(id)||(hatGewonnen&&/^Gegner ausgeschaltet/.test(grund))?'✅ ':'⬜ ')+ziel(t));
     const lv=(meta.prog||{}).lv||{};if(Object.keys(lv).length)z.push('🎓 Heldenstufen in der Kampagne: '+Object.entries(lv).map(([n,l])=>esc(n)+' '+l).join(', '))}
   if(art==='tutorial'&&mis){const t0=(zeit.find(x=>x.kind==='start')||{}).t;let vor=t0,lahm=null;
     mis.parts.forEach((p,i)=>{const ids=p.steps.map(s=>s[0]),ok=ids.filter(id=>done.has(id)).length;let bis=null;for(const x of zeit)if(ids.includes(String(x.kind).replace('camp:',''))){bis=x.t;const dt=x.t-(vor||x.t);const s=p.steps.find(s=>'camp:'+s[0]===x.kind);if(vor&&(!lahm||dt>lahm.dt))lahm={dt,t:s?s[1]:x.kind};vor=x.t}
       z.push((ok===ids.length?'✅ ':ok?'🔶 ':'⬜ ')+'Abschnitt '+(i+1)+' „'+esc(p.n)+'“: '+ok+' von '+ids.length+' Aufgaben')});
     if(lahm&&lahm.dt>20000)z.push('🐌 Am längsten gedauert: „'+esc(lahm.t)+'“ ('+dauer(lahm.dt)+')')}
   if(extra.versuche>1)z.push(hatGewonnen?'🔁 Geschafft im '+extra.versuche+'. Anlauf':'🔁 Das war Anlauf Nr. '+extra.versuche+' – noch nicht geschafft');else if(extra.versuche===1&&hatGewonnen)z.push('🎯 Gleich im ersten Anlauf');
   const v=(extra.vergleich||[]).filter(x=>x>0);if(v.length>=3&&hatGewonnen&&art==='kampagne'){const m=mittel(v);z.push('⏱️ '+tage+' Tage – '+(tage<m?'schneller als üblich':tage>m?'langsamer als üblich':'genau wie üblich')+' (andere Siege in diesem Kapitel: meist '+m+' Tage, schnellster '+Math.min(...v)+')')}
   if(z.length)ab(art==='tutorial'?'🎒 Aufgaben':'🎯 Ziele des Kapitels',z,art==='tutorial'?'Julebär ist ein strenger Lehrer. Bei mir hätte es nach jeder Aufgabe eine Karotte gegeben.':hatGewonnen===false?'Das Kapitel läuft nicht weg. Ich übrigens auch nicht, ich warte hier.':extra.versuche>2?'Dranbleiben zahlt sich aus. Sagt meine Oma, und die hat noch jedes Rennen gewonnen.':wahl(['Auftrag erledigt? Das klären die Häkchen. Ich bin nur der Bote.','Die Geschichte geht weiter. Ich weiß schon, wie – verrate aber nichts.'],'ziel'))}

  /* 10 Urteil: Brezen und Auszeichnungen */
  const brezen=i=>{const b=bilanz(i),n=b.w+b.l,sw=b.k.filter(x=>x.sieg);let v=gewonnen(i)?3:1.5;if(n){const r=b.w/n;v+=r>=0.95?1:r>=0.85?0.5:r<0.6?-0.5:0}
    if(!gefallen(i).length)v+=0.5;if(sw.length&&sw.reduce((s,x)=>s+verlust(x),0)/sw.length<0.08)v+=0.5;return Math.max(1,Math.min(5,Math.round(v*2)/2))};
  const brezenZ=(ich!=null?[ich]:menschen).map(i=>{const v=brezen(i);return nm(i)+': '+'🥨'.repeat(Math.floor(v))+(v%1?'½':'')+' ('+String(v).replace('.',',')+' von 5 Brezen)'});
  {const z=brezenZ.slice();
   const best=(f,min)=>{let b=-1,bv=min;P.forEach((_,i)=>{const v=f(i);if(v>bv){bv=v;b=i}});return b};
   if(P.length>1){const a=best(i=>spitze[i],0),g=best(i=>(P[i].res||{}).gold||0,2000),k=best(i=>bilanz(i).w,2),j=best(i=>((P[i].st||{}).joined)||0,0),s=best(i=>((P[i].st||{}).towns)||0,0);
     if(a>=0)z.push('💪 Größte Armee: '+nm(a)+' ('+zahl(spitze[a])+')');if(k>=0)z.push('🗡️ Meiste Siege: '+nm(k)+' ('+bilanz(k).w+')');if(s>=0)z.push('🚩 Eroberer: '+nm(s)+' ('+mz(P[s].st.towns,'Stadt','Städte')+' eingenommen)');
     if(g>=0)z.push('💰 Sparstrumpf: '+nm(g)+' ('+zahl(P[g].res.gold)+' Gold am Ende übrig)');if(j>=0)z.push('🤝 Kreaturenflüsterer: '+nm(j)+' ('+P[j].st.joined+' Gruppen angeschlossen)')}
   const v0=ich!=null?brezen(ich):menschen.length?Math.max(...menschen.map(brezen)):3;
   ab('🥨 Wolpis Urteil',z,v0>=4.5?'Volle Punktzahl, oder fast. Ich ziehe die Postmütze.':v0>=3.5?'Gute Arbeit. Für die letzte Breze muss man mich bestechen.':v0>=2.5?'Ordentlich. Meine Oma sagt „ordentlich“, wenn sie etwas anderes meint.':'Die Brezen sind knapp diesmal. Ich habe schon eine davon angebissen, Entschuldigung.')}

  /* 11 Tipps: ein ernster aus den Zahlen, ein doofer von Wolpi */
  {const z=[];const tipp=i=>{const b=bilanz(i),k=b.k,nl=k.filter(x=>!x.sieg),uebermut=nl.filter(x=>x.ang&&x.gvor>x.vor),ueberfall=nl.filter(x=>!x.ang&&x.gvor>x.vor),trotz=nl.filter(x=>x.vor>=x.gvor),sw=k.filter(x=>x.sieg),hs=helden(i).concat(((P[i]||{}).tav)||[]),g=gold(i);
     const haupt=Object.keys(dabei).filter(id=>(HH[id]||{}).o===i).sort((a,b)=>dabei[b]-dabei[a])[0];
     if(uebermut.length>=1)return 'Vor dem Angriff die Stärke vergleichen: '+mz(uebermut.length,'Kampf ging','Kämpfe gingen')+' gegen einen stärkeren Gegner verloren (antippen zeigt die Einschätzung).';
     if(trotz.length>=2)return mz(trotz.length,'Kampf','Kämpfe')+' trotz Überzahl verloren – im Kampf zuerst die Schützen und Zauberer des Gegners ausschalten und die eigenen schützen.';
     if(ueberfall.length>=2)return ueberfall.length+'-mal wurde ein schwacher Held oder eine dünn besetzte Stadt überrannt. Zweithelden außer Reichweite halten und der Hauptstadt eine Besatzung lassen.';
     if(haupt&&dabei[haupt]>=8&&(still[haupt]||0)/dabei[haupt]>=0.35)return esc(HH[haupt].n)+' stand an '+still[haupt]+' von '+dabei[haupt]+' Tagen still. Jeder Tag ohne Bewegung ist verschenkt – Schätze, Minen und Kreaturen warten nicht.';
     if(heldenMax(i)<=1&&tage>=10)return 'Die ganze Partie mit nur einem Helden. Ein zweiter aus der Taverne sammelt Rohstoffe ein und bringt Nachschub – der erste kann dann kämpfen.';
     if(g.length>5&&mittel(g)>=5000)return 'Am Tagesende lagen meist rund '+zahl(mittel(g))+' Gold herum. Gold gewinnt nichts, solange es liegt: jeden Tag bauen oder Truppen kaufen.';
     if(tage>=12&&maxBesitz(i,'mine')<3)return 'Höchstens '+mz(maxBesitz(i,'mine'),'Mine','Minen')+' in der ganzen Partie. Früh Minen besetzen bringt jeden Tag Rohstoffe für den Ausbau.';
     if(sw.length>=4&&sw.reduce((s,x)=>s+verlust(x),0)/sw.length>=0.2)return 'Die Siege waren teuer: im Schnitt '+proz(sw.reduce((s,x)=>s+verlust(x),0)/sw.length)+' Verlust je Kampf. Schwächere Gegner zuerst, und Schützen aus der zweiten Reihe arbeiten lassen.';
     if(!gewonnen(i)&&ungenutzt(i)>=3000)return 'Am Ende standen noch Truppen im Wert von '+zahl(ungenutzt(i))+' in den Städten oder warteten auf Anwerbung. Die hätten beim Helden mehr geholfen.';
     if(gefallen(i).length>=2)return gefallen(i).length+'-mal ist ein Held gefallen. Schwache Zweithelden nicht in Reichweite des Gegners stehen lassen.';
     if(gewonnen(i)&&vornAb>tage*0.6)return 'Die Führung kam erst an Tag '+vornAb+'. In den ersten zehn Tagen mehr Kreaturen und Minen einsammeln, dann kippt die Partie früher.';
     return gewonnen(i)?'An den Zahlen ist nichts auszusetzen. '+(art==='tutorial'?'Die Schule ist geschafft – ab in die Kampagne.':story?'Weiter so im nächsten Kapitel.':'Nächstes Mal eine Stufe schwerer oder einen Tag schneller.'):'Aus den Zahlen sticht kein einzelner Fehler heraus – der Gegner war schlicht schneller gewachsen. Früher Minen und Kreaturen holen.'};
   const wer=ich!=null?[ich]:menschen.slice(0,4);for(const i of wer)z.push('💡 '+(wer.length>1||art==='online'?nm(i)+': ':'')+tipp(i));
   z.push('🤪 Und von mir: '+wahl(DOOF,'doof'));
   tipps=z}

  /* Kurzbericht: eine einzige Nachricht (Wunsch des Spielers: stark gekürzt); alles Weitere nur auf Wunsch */
  const rolle=i=>{const p=P[i],b=[];if(!story&&D.f[p.f])b.push(esc(D.f[p.f]));{const stufe=!story&&DIFF[p.diff||st.diff]||'';b.push(p.ai?(/^Computer/.test(p.name||'')&&stufe?stufe:'Computer'+(stufe?' '+stufe:'')):'Mensch')}   /* heißt er schon „Computer (Rot)“, reicht die Stufe */if(viele)b.push('Team '+p.team);return b.join(', ')};
  /* Aufbau (Wunsch des Spielers, 12/2026: übersichtlicher): Überschrift, dann das Ergebnis, Bilanz und Brezen; Auffälliges; Tipps; Wolpis Satz –
     und die Rahmendaten (wann, wie lang, welches Gerät) als eine kleine Zeile ganz unten statt als Block über dem Ergebnis. */
  const datumKurz=t=>datum(t).replace(/\.\d{4}/,'.'),fuss=[tEnde?'📅 '+datumKurz(tEnde):'',karte,'⏳ '+mz(tage,'Tag','Tage'),ger?'📱 '+ger.replace(/ \([^)]*\)/,''):''].filter(Boolean).join(' · ');
  const K=['🗞️ <b>'+titel+'</b>',''];
  const wegen=grund?' – '+(zielN?'Ziel erreicht: '+ziel(zielN):esc(grund)):'';
  /* In Kampagne und Tutorial stehen keine Rollen dabei („Mensch“, „Computer“ sagt dort nichts); im Tutorial auch kein Gegner (Heinz kommt erst am Schluss) */
  if(ohneGegner)K.push('🏁 <b>'+menschen.map(nm).join(' und ')+'</b> '+(sieger.length?'gewinnt':'verliert')+' an Tag '+tage+wegen);
  else if(P.length===2&&sieger.length===1){const v=sieger[0]?0:1,kl=i=>story?'':' ('+rolle(i)+')';K.push('🏁 <b>'+nm(sieger[0])+'</b>'+kl(sieger[0])+' gewinnt an Tag '+tage+(art==='tutorial'?'':' gegen <b>'+nm(v)+'</b>'+kl(v))+wegen)}
  else{P.forEach((p,i)=>K.push((gewonnen(i)?'🏆 ':p.out?'💀 ':'▫️ ')+'<b>'+nm(i)+'</b> – '+rolle(i)));K.push('',sieger.length?'🏁 '+sieger.map(nm).join(' und ')+' gewinnt an Tag '+tage+wegen:'🏁 Kein Sieger gemeldet (Tag '+tage+')')}
  if(art!=='tutorial'&&P.length>1&&sieger.length&&vornAb!=null&&hist.length>1)K.push(vornAb<=1?'📍 Vom ersten Tag an vorn':'📍 Wendepunkt an Tag '+vornAb+': ab da durchgehend vorn');
  {const wer=ich!=null?[ich]:menschen.slice(0,4);wer.forEach((i,n)=>{const b=bilanz(i),v=brezen(i);K.push('⚔️ '+(wer.length>1?nm(i)+': ':'')+mz(b.w,'Sieg','Siege')+', '+mz(b.l,'Niederlage','Niederlagen'));
    /* Brezen in einer eigenen Zeile (Wunsch des Spielers) */
    K.push((v>=1?'🥨'.repeat(Math.floor(v)):'🥨')+(v%1&&v>=1?'½':'')+' '+(wer.length>1?nm(i)+': ':'')+String(v).replace('.',',')+' von 5 Brezen')})}
  if(auffaellig.length){K.push('','<b>Auffällig</b>');for(const m of auffaellig)K.push('Tag '+m.d+': '+m.t)}
  K.push('',...tipps,'','🐰 <i>'+kurzWolpi+'</i>');if(fuss)K.push('','<i>'+fuss+'</i>');
  const kurz=K.filter((x,i)=>x!==''||K[i-1]!=='').join('\n');
  const REIHE=['verlauf','land','kampf','helden','momente','ziele','preise'],teile=REIHE.filter(k=>A[k]).map(k=>A[k]);
  const KNOPF={verlauf:'📈 Verlauf',land:'🏰 Land und Geld',kampf:'⚔️ Kämpfe',helden:'🦸 Helden',momente:'📜 Momente',ziele:art==='tutorial'?'🎒 Aufgaben':'🎯 Ziele',preise:'🥨 Urteil'};
  /* Rohdaten für das Diagramm auf der Berichtsseite */
  const daten={tage:hist.map(r=>r.d),staerke:S,namen:P.map(p=>p.name||''),farben:P.map(p=>/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:null),sieger};
  /* Kennzahlen des Menschen (offline) für Auswertungen über mehrere Partien */
  const kenn=(()=>{const i=ich!=null?ich:menschen[0];if(i==null)return null;const b=bilanz(i);return {sieg:hatGewonnen,tage,w:b.w,l:b.l,brezen:brezen(i),gefallen:gefallen(i).length,
    uebermut:b.k.filter(x=>!x.sieg&&x.ang&&x.gvor>x.vor*1.3).length,held:(P[i]||{}).name||''}})();
  return {kenn,kurz,daten,abschnitte:A,fenster:F,knoepfe:REIHE.filter(k=>A[k]).map(k=>[k,KNOPF[k]]),
teile,laune:hatGewonnen===false?'niederlage':(extra&&extra.versuche>=3)?'endlich':'sieg',tempo:hatGewonnen===false?'':tempo((meta&&meta.day)||daten.tage.length,extra&&extra.vergleich,extra&&extra.vergleichArt),sticker:hatGewonnen===false?'oh-mei':hatGewonnen===true?'gut-gespielt':art==='online'?'gut-gespielt':'passt',art,titel};
}
