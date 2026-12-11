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
  return {art:artVon(m),zeit,versuche,vergleich}}
