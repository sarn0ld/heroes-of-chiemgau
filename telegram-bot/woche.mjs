/* Der Chiemgauer Wochenbote: Rückblick auf die beendeten Partien, sonntags um 18 Uhr in die Heimatgruppe (Wunsch des Spielers, 12/2026).
   Reine Rechnung aus der Berichtsliste, kein Netz. Geräte statt Namen, keine Rangliste, Testgeräte sind in der Liste schon aussortiert.
   Gezählt werden nur beendete Partien (Einzelspiel, Kampagne, Online); Tutorials und Abbrüche nicht. */
import {artVon} from './auswahl.mjs';
import {nenn} from './geraete.mjs';
import {spruch} from './sprueche.mjs';
import {berlin,ausBerlin} from './zeitraum.mjs';
import D from './spieldaten.json' with {type:'json'};
const WOCHE=7*864e5,NACHHOLEN=6*36e5;
const escT=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ZAHL=['null','eine','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'],zahl=n=>ZAHL[n]||String(n);
const mal=n=>n===1?'einmal':zahl(n)+'mal',mz=(n,e,v)=>n+' '+(n===1?e:v),ROEM=['I','II','III','IV','V','VI','VII','VIII'];

/* Wann ist der Wochenbote dran? merk = {bis} der letzten Ausgabe. Liefert {von, bis} oder null. Ohne gemerkte Ausgabe (allererste) sofort, mit den letzten sieben Tagen.
   Klemmt am Sonntag der Server, wird bis Mitternacht weiter versucht; danach fällt die Ausgabe aus. */
export function wocheFaellig(merk,jetzt){if(!merk||!merk.bis)return {von:jetzt-WOCHE,bis:jetzt};
  const b=berlin(jetzt);let s=ausBerlin(b.y,b.m,b.d-b.wt%7,18);if(s>jetzt)s=ausBerlin(b.y,b.m,b.d-b.wt%7-7,18);
  return merk.bis<s&&jetzt-s<NACHHOLEN?{von:Math.max(merk.bis,ausBerlin(b.y,b.m,b.d-7,18)),bis:s}:null}

/* Wann die nächste Ausgabe kommt: der kommende Sonntag, 18 Uhr */
export function wocheNaechste(jetzt){const b=berlin(jetzt),s=ausBerlin(b.y,b.m,b.d+7-b.wt,18);return s>jetzt?s:ausBerlin(b.y,b.m,b.d+14-b.wt,18)}
/* „Dienstag, 22.12.“ */
export const tagText=t=>{const b=berlin(t);return ['','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'][b.wt]+', '+b.d+'.'+b.m+'.'};

/* Beendete Partien (ohne Online, ohne Tutorial), jede einmal. sieg: true/false, null = keine Computer dabei oder Sieger unbekannt. Das Team zählt: Gewinnt ein verbündeter Computer, hat auch der Mensch gewonnen. */
export function beendetePartien(L,von,bis){const G=new Map();
  for(const r of L){const m=r.meta||{},a=artVon(m);if(m.kind!=='ende'||m.online||(a!=='solo'&&a!=='kampagne')||!(r.t>von&&r.t<=bis))continue;const key=m.gid||r.id;if(G.has(key))continue;
    const pl=m.pl||[],team=p=>p.team??'p'+pl.indexOf(p),s=pl[m.win],menschen=pl.filter(p=>!p.ai),mt=new Set(menschen.map(team));
    G.set(key,{id:key,m,art:a,t:r.t,tag:m.day|0,sieg:!s?null:pl.some(p=>p.ai&&!mt.has(team(p)))?mt.has(team(s)):a==='kampagne'&&pl.some(p=>p.ai)?!s.ai:null,   /* Kapitel ohne Gegner (Kapitel 3): gemeldet ist der Mensch oder der Verbündete */
      gegner:pl.filter(p=>p.ai&&!mt.has(team(p))),menschen})}
  return [...G.values()]}

const haeufigste=(liste,key)=>{const z=new Map();for(const x of liste){const k=key(x);if(k)z.set(k,(z.get(k)||0)+1)}return [...z].sort((a,b)=>b[1]-a[1])};
const eindeutig=z=>z.length&&(z.length===1||z[0][1]>z[1][1])?z[0]:null;   /* bei Gleichstand gibt es keinen „häufigsten“ */

/* Liefert {text, partien, m, c}: m/c = Siege der Menschen und Computer in diesem Zeitraum. on = Zahl der im Zeitraum beendeten Online-Partien, stand = {m,c} insgesamt einschließlich dieser Woche */
export function wochenbote(L,N,{von,bis,on=0,stand}){
  const P=beendetePartien(L,von,bis),siege=P.filter(g=>g.sieg===true),nieder=P.filter(g=>g.sieg===false),n=P.length+on,erg={partien:n,m:siege.length,c:nieder.length};
  const kopf='🗞️ <b>Der Chiemgauer Wochenbote</b>\n';if(!n)return {...erg,text:kopf+spruch('wocheLeer')};
  const wer=g=>'<b>'+escT(nenn(g.m,N).replace(/,.*$/,''))+'</b>',kapNr=c=>+String(c||'').split(':')[1],kapN=c=>{const x=String(c||'').split(':'),k=D.c[x[0]],mi=k&&k.ms[+x[1]];return 'Kapitel '+(ROEM[+x[1]]||+x[1]+1)+(mi?' „'+escT(mi.n)+'“':'')};
  const wo=g=>g.art==='kampagne'?kapN(g.m.camp):escT(D.m[g.m.map]||'unbekannte Karte'),gegen=g=>g.art==='kampagne'?'':' gegen '+(g.gegner.length===1?'einen':zahl(g.gegner.length))+' Computer';
  /* Kopfzeilen */
  const z=[(bis-von<6.5*864e5?'Seit '+['','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'][berlin(von).wt]+': ':'')+mz(n,'Partie','Partien')+' zu Ende gespielt'+(P.length&&siege.length+nieder.length?': '+siege.length+' gewonnen, '+nieder.length+' verloren':'')+(on?(siege.length+nieder.length?', dazu ':', davon ')+on+' online':'')+'.'];
  if(bis-von>=WOCHE-36e5){const alt=beendetePartien(L,von-WOCHE,von).length,d=P.length-alt;if(alt&&P.length)z.push(d?zahl(Math.abs(d)).replace(/^./,c=>c.toUpperCase())+(d>0?' mehr':' weniger')+' als in der Woche davor'+(on?' (ohne Online)':'')+'.':'Genauso viele wie in der Woche davor'+(on?' (ohne Online)':'')+'.')}
  /* Feste Höhepunkte – nur, wenn es sie gab */
  const h=[],schnell=siege.filter(g=>g.tag>0).sort((a,b)=>a.tag-b.tag)[0],lang=P.filter(g=>g.tag>0).sort((a,b)=>b.tag-a.tag)[0];
  if(schnell&&siege.length>1){const frueher=beendetePartien(L,0,von).filter(g=>g.sieg&&g.tag>0&&(schnell.art==='kampagne'?g.m.camp===schnell.m.camp:g.art==='solo'&&g.m.map===schnell.m.map));
    h.push('⚡ <b>Schnellster Sieg:</b> '+wer(schnell)+', '+wo(schnell)+', in '+mz(schnell.tag,'Tag','Tagen')+gegen(schnell)+(frueher.length>=3&&frueher.every(g=>g.tag>schnell.tag)?' – neuer Rekord!':''))}
  {const b=siege.filter(g=>g.art==='solo'&&g.gegner.some(p=>p.diff==='brutal')),k=haeufigste(b,g=>wer(g));if(k.length)h.push('💪 <b>Mutprobe:</b> '+(k.length===1?k[0][0]+' hat „brutal“ '+(k[0][1]>1?mal(k[0][1])+' ':'')+'geschlagen':k.map(x=>x[0]+(x[1]>1?' ('+mal(x[1])+')':'')).join(', ')+' haben „brutal“ geschlagen'))}
  if(lang&&P.length>1&&lang!==schnell)h.push('🐌 <b>Längster Atem:</b> '+wer(lang)+', '+wo(lang)+', '+(lang.sieg?'Sieg':lang.sieg===false?'Niederlage':'Ende')+' nach '+mz(lang.tag,'Tag','Tagen'));
  {const k=eindeutig(haeufigste(nieder.filter(g=>g.art==='kampagne'),g=>g.m.camp));if(k&&k[1]>1){const s=siege.filter(g=>g.m.camp===k[0]).length;h.push('🎋 <b>Harte Nuss der Woche:</b> '+kapN(k[0])+', '+mal(k[1])+' verloren, '+(s?mal(s)+' geschafft':'nie geschafft'))}}
  {const k=siege.filter(g=>g.art==='kampagne').sort((a,b)=>kapNr(b.m.camp)-kapNr(a.m.camp))[0];if(k&&k!==schnell)h.push('🎉 <b>Geschafft:</b> '+wer(k)+' hat '+kapN(k.m.camp)+' gewonnen')}
  /* Wechselnde Höhepunkte: jede Woche zwei andere */
  const x=[],gef=L.filter(r=>{const m=r.meta||{};return r.t>von&&r.t<=bis&&(m.kind==='held'||m.kind==='camp:held')&&m.how==='fall'&&m.held&&!m.online&&!String(m.camp||'').startsWith('tut')}).map(r=>r.meta);
  {const k=eindeutig(haeufigste(gef,m=>m.held));if(k&&k[1]>1)x.push('🤕 <b>Pechvogel der Woche:</b> Held '+escT(k[0])+', '+mal(k[1])+' gefallen')}
  {const mon=gef.filter(m=>m.by==='mon'||m.by==='monster').length,k=eindeutig(haeufigste(gef.filter(m=>!['mon','monster','town'].includes(m.by)),m=>m.by));
    if(k&&k[1]>1)x.push('😈 <b>Schreck der Woche:</b> Held '+escT(k[0])+' hat '+k[1]+' Helden'+' besiegt'+(mon?', wilde Kreaturen zusammen '+mon:''));else if(mon>1)x.push('🐻 <b>Schreck der Woche:</b> Wilde Kreaturen haben '+mon+' Helden besiegt')}
  {const k=eindeutig(haeufigste(P.filter(g=>g.art==='solo'),g=>g.m.map));if(k&&k[1]>1)x.push('🗺️ <b>Lieblingskarte:</b> '+escT(D.m[k[0]]||'unbekannt')+', '+mz(k[1],'Partie','Partien'))}
  {const k=eindeutig(haeufigste(P.filter(g=>g.art==='solo').flatMap(g=>g.menschen),p=>D.f[p.f]));if(k&&k[1]>1)x.push('🚩 <b>Beliebtestes Volk:</b> '+escT(k[0])+', '+mal(k[1])+' gewählt')}
  /* Aus den letzten drei Kämpfen jeder gewonnenen Partie: [Tag, Seite A, Seite B, gewonnen, [A vorher, nachher, B vorher, nachher]] – deshalb kein „knappster der Woche“ */
  {const k=siege.flatMap(g=>((g.m.sum||{}).last||[]).filter(e=>e&&e[3]===1&&Array.isArray(e[4])).map(e=>{const s=e[4],i=s[1]>0?0:2,v=s[i],r=s[i+1];return {g,n:e[i?2:1],tag:e[0],rest:v>0?r/v:1}})).filter(e=>typeof e.n==='string'&&e.rest>0&&e.rest<=0.5).sort((a,b)=>a.rest-b.rest)[0];
    if(k)x.push('😅 <b>Ganz schön knapp:</b> '+wer(k.g)+' gewinnt mit '+escT(k.n)+' an Tag '+k.tag+' einen Kampf, danach sind noch '+Math.max(1,Math.round(k.rest*100))+' % der Armee übrig')}
  const w=Math.floor(bis/WOCHE);for(let i=0;i<Math.min(2,x.length);i++)h.push(x[(w*2+i)%x.length]);
  const ges=stand&&stand.m+stand.c?'\n\n⚖️ <b>Menschen gegen Computer</b>, alles zusammen: '+stand.m+' : '+stand.c:'';
  return {...erg,text:kopf+z.join('\n')+(h.length?'\n\n'+h.join('\n'):'')+ges+'\n\n🐰 '+spruch('wocheEnde')}}
