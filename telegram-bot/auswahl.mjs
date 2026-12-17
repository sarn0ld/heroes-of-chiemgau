// Sucht in der Berichtsliste des Online-Servers die letzte beendete Partie einer Art und sammelt, was der Bericht dazu braucht.
// art: 'online' | 'kampagne' | 'tutorial' | 'solo' | '' (= neueste aus Online, Kampagne, Tutorial; Einzelspiele nur auf Wunsch)
export const ARTEN=['online','kampagne','tutorial','solo'];
export const artVon=m=>m.online||m.kind==='online'?'online':String(m.camp||'').startsWith('tut')?'tutorial':m.camp?'kampagne':'solo';
/* Kandidaten aus der Liste, neueste zuerst: beendete Offline-Partien (kind 'ende') und angelegte Online-Partien (kind 'online') */
export function kandidaten(L,art){
  const out=[];for(const r of L){const m=r.meta||{},a=artVon(m);if(art?a!==art:a==='solo')continue;
    if(m.kind==='ende'&&a!=='online')out.push({r,art:a,t:r.t});else if(m.kind==='online')out.push({r,art:a,t:r.t,online:1})}
  return out.sort((a,b)=>b.t-a.t)}
/* Zusatzangaben: Zeitachse der Partie, Anläufe desselben Geräts im selben Kapitel, Tage anderer Siege im selben Kapitel */
export function zusatz(L,r,spiel){
  const m=r.meta||{};if(spiel)return {art:'online',online:{created:spiel.created,updated:spiel.updated,devs:spiel.devs||{}}};
  const zeit=m.gid?L.filter(x=>(x.meta||{}).gid===m.gid).map(x=>({kind:x.meta.kind,t:x.t})):[];
  let versuche=0,vergleich=[];
  if(m.camp){const selbe=L.filter(x=>(x.meta||{}).camp===m.camp&&x.t<=r.t).sort((a,b)=>b.t-a.t);
    const gids=new Set();for(const x of selbe){if(m.uid&&x.meta.uid!==m.uid)continue;if(x!==r&&x.meta.kind==='ende'&&x.meta.win===0)break;if(x.meta.gid)gids.add(x.meta.gid)}
    versuche=Math.max(1,gids.size);
    vergleich=L.filter(x=>(x.meta||{}).camp===m.camp&&x.meta.kind==='ende'&&x.meta.win===0&&x.meta.gid!==m.gid).map(x=>x.meta.day)}
  /* Tage aller anderen Siege derselben Art – Maßstab für „schnell“ und „lang“, solange es im selben Kapitel zu wenige gibt */
  const a=artVon(m),vergleichArt=L.filter(x=>{const y=x.meta||{};return y.kind==='ende'&&y.win===0&&y.day>0&&artVon(y)===a&&y.gid!==m.gid}).map(x=>x.meta.day);
  return {art:a,zeit,versuche,vergleich,vergleichArt}}
/* War ein Sieg in tage Tagen schnell oder lang? Maßstab sind die bisherigen Siege (mindestens 5; zuerst im selben Kapitel, sonst alle derselben Art):
   'schnell' = unter dem schnellsten Fünftel, 'lang' = im längsten Fünftel, sonst ''. Die Grenzen wandern also mit den Partien der Spieler mit. */
export function tempo(tage,vergleich,vergleichArt){const V=[vergleich,vergleichArt].map(v=>(v||[]).filter(x=>x>0)).find(v=>v.length>=5);if(!V||!(tage>0))return '';
  const n=V.length;return V.filter(x=>x<=tage).length/n<=0.2?'schnell':V.filter(x=>x>=tage).length/n<=0.2?'lang':''}

/* Geräte, deren Berichte Wolpi übergeht (Wunsch des Spielers, 12/2026): das Test-iPhone (App und Safari, dazu die App der Vorschau) und der Browser, in dem die Vorschau läuft.
   Die Kennungen stehen schon in heroes-of-chiemgau/MESSUNGEN.md → „Wer spielt?“; es sind Zufallswerte je Gerät, keine Namen. */
export const EIGENE=['265zohaded','mynppp8udn','bhozkk3c9a','ecor1besw9'];
export const eigen=m=>!!(m&&m.uid&&EIGENE.includes(m.uid));
/* Online-Partie nur von Testgeräten? (alle bekannten Geräte gehören dazu; ohne Kennungen bleibt die Partie drin) */
export const eigenOnline=g=>{const d=Object.values((g&&g.devs)||{}).filter(x=>x&&x.uid);return d.length>0&&d.every(x=>EIGENE.includes(x.uid))};

/* Welches Gerät meint der Text? („letztes Spiel auf dem Pixel 8“, „Analyse iPhone mini“.) Liefert {n: Name für die Antwort, f: Prüfung der Berichtsangaben} oder null.
   iPhones melden kein Modell, nur die Bildschirmbreite – „mini“ heißt hier wie im Bericht „kleines iPhone“ (bis 375 Punkte). Android-Modelle kommen aus den Berichten selbst. */
export function geraetAus(text,L){
  const t=String(text||'').toLowerCase(),w=m=>+(String(m.scr||'').split('x')[0])||0,ios=m=>m.dev==='ios';
  if(/iphone\s*mini|mini[- ]?iphone|klein\w*\s+iphone/.test(t))return {n:'kleines iPhone',f:m=>ios(m)&&w(m)>0&&w(m)<=375};
  if(/gro(?:ß|ss)\w*\s+iphone|iphone\s*(?:pro\s*)?(?:max|plus)/.test(t))return {n:'großes iPhone',f:m=>ios(m)&&w(m)>=414};
  if(/mittler\w*\s+iphone/.test(t))return {n:'mittleres iPhone',f:m=>ios(m)&&w(m)>375&&w(m)<414};
  if(/iphone|(^|[^a-z])ios([^a-z]|$)|ipad/.test(t))return {n:'iPhone',f:ios};
  const modelle=[...new Set((L||[]).map(r=>String((r.meta||{}).m||'')).filter(x=>x.length>=3))].sort((a,b)=>b.length-a.length);
  for(const x of modelle)if(t.includes(x.toLowerCase())||t.replace(/[\s-]/g,'').includes(x.toLowerCase().replace(/[\s-]/g,'')))return {n:x,f:m=>m.m===x};
  if(/samsung|galaxy/.test(t))return {n:'Samsung',f:m=>/^sm-/i.test(m.m||'')};
  if(/pixel/.test(t))return {n:'Pixel',f:m=>/pixel/i.test(m.m||'')};
  if(/android/.test(t))return {n:'Android-Handy',f:m=>m.dev==='android'};
  if(/(^|[^a-zäöüß])(pc|rechner|laptop|desktop|windows)([^a-zäöüß]|$)/.test(t))return {n:'Rechner',f:m=>!!m.dev&&m.dev!=='ios'&&m.dev!=='android'};
  return null}
