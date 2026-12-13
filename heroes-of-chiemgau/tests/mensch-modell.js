/* Menschen-Modell für Messungen (nur Simulation, wird von tests/schwierigkeit.js mit MENSCH=<vorsicht>,<rückgabe> geladen).
   Spieler 0 spielt sonst mit der KI-Logik und verspielt seinen Vorsprung von selbst – echte Spieler tun das nicht.
   Geeicht an echten Spielverläufen (12/2026, 28 Partien 1:1): Menschen greifen Monster erst bei etwa 6-facher Übermacht an
   und verlieren je Kampf nur etwa halb so viel wie der Computer; sie haben früh einen zweiten Helden.
   MENSCH_MON: nötige Übermacht gegen Monster; MENSCH_REF: Anteil der Verluste, der nach gewonnenem Kampf zurückkommt (Kampfgeschick);
   MENSCH_H: Helden ab Tag 2. Ohne Gold-Zuschlag der Stufe (Spieler 0 gilt in der Simulation als Computer). Bewährt: MENSCH=6,0.7.
   MENSCH_BOSS: eigene Übermacht für Pass-Bosse („Hinterm Berg“) – ein Boss ist kein Gelegenheitskampf, den greift man gezielt an, sobald es sicher reicht.
   MENSCH_ALLE=1: das Modell gilt für alle Spieler (vier „Menschen“ gegeneinander, z. B. tests/fairness-hb.js). */
{const mm=p=>p===0||(window.MENSCH_ALLE&&p>=0);const _ov=objValue;objValue=function(h,o,P){if(o.type==='mon'&&U[o.t].boss&&window.MENSCH_BOSS&&mm(h.owner)){const b=o.n*U[o.t].aiv;return armyStr(h.army,h)>=b*window.MENSCH_BOSS?(window.MENSCH_ARNE&&h.owner===0?20000:b*0.4+400):0}/* Pass-Boss: nur die eigene Übermacht zählt, nicht die der KI (AI_BOSS_F) */const v=_ov(h,o,P);if(!mm(h.owner)||v<=0)return v;const hs=armyStr(h.army,h);
  if(o.type==='mon'&&hs<o.n*U[o.t].aiv*(U[o.t].boss&&window.MENSCH_BOSS||window.MENSCH_MON))return 0;return v};
 const _cap=aiHeroCap;aiHeroCap=function(p){const c=_cap(p);return mm(p)&&G.day>=2?Math.max(c,window.MENSCH_H||2):c};
 const _inc=income;income=function(p){const r=_inc(p);if(mm(p)&&G.players[p].ai&&pDiff(p)==='hard')r.gold-=500;if(mm(p)&&G.players[p].ai&&pDiff(p)==='brutal')r.gold-=1000;return r};
 const _b=battle;battle=async function(a,d){const hs=[a,d].map(s=>s.kind==='hero'&&mm(s.owner)?[s.ref,JSON.parse(JSON.stringify(s.ref.army))]:null);const w=await _b(a,d);
  hs.forEach((x,i)=>{if(!x||i!==w)return;const [h,before]=x;if(!G.heroes.includes(h))return;const now={};for(const s of h.army)if(s)now[s.t]=(now[s.t]||0)+s.n;
   for(const s of before)if(s){const lost=s.n-(now[s.t]||0);if(lost>0){const back=Math.round(lost*window.MENSCH_REF);if(back>0){addUnits(h.army,s.t,back);now[s.t]=(now[s.t]||0)+back}}}});return w}}

/* MENSCH_ARNE=1 (nur Spieler 0): spielt wie Arne in seinen Partien auf „Hinterm Berg“ (12/2026): baut an Tag 1 die Taverne und heuert sofort Helden an
   (ein Mensch lässt jeden gleich hinausziehen und heuert den nächsten an), bis zu MENSCH_ARNE_H (Standard 3) zusätzliche bzw. so viele das Gold reicht, gibt deren Truppen
   dem Haupt-Helden; Nebenhelden bringen ihm auch danach alles (aiPassBoss bündelt immer), der Haupt-Held greift den Boss an, sobald es knapp reicht (MENSCH_BOSS). */
if(window.MENSCH_ARNE){
 const _pb=aiPassBoss;aiPassBoss=function(p){if(p!==0||G.map!=='hinterm')return _pb(p);const hs=G.heroes.filter(h=>h.owner===0);if(hs.length<2)return null;
  const m=hs.reduce((a,h)=>armyStr(h.army,h)*(1+0.1*h.level)>armyStr(a.army,a)*(1+0.1*a.level)?h:a);return {m,b:null}};/* immer bündeln */
 const _cap2=aiHeroCap;aiHeroCap=function(p){return p===0?5:_cap2(p)};
 const _at=aiTurn;aiTurn=async function(p){if(p===0&&G.day<=2){const P=G.players[0],t=G.objs.find(o=>o.type==='town'&&o.owner===0),main=G.heroes.find(h=>h.owner===0);
   if(t&&main){if(!t.b.tavern&&P.res.gold>=500&&P.res.wood>=5){t.b.tavern=1;t.built=true;pay(P,{gold:500,wood:5})}
    let k=0;while(t.b.tavern&&P.res.gold>=2500&&k<(window.MENSCH_ARNE_H||3)&&G.heroes.filter(h=>h.owner===0).length<5){k++;
     const free=D8.map(([dx,dy])=>idx(t.x+dx,t.y+dy)).find(i=>TER[G.terr[i]].p&&!heroAt(i)&&!objAt(i));if(free==null)break;
     const h=hireHero(t);h.mp=maxMp(h);h.x=free%G.W;h.y=(free/G.W)|0;if(Math.max(Math.abs(main.x-h.x),Math.abs(main.y-h.y))<=1)aiMerge(h,main)}}}/* hinausziehen, anheuern, Truppen übergeben */
  return _at(p)};
 /* Kampfgeschick: ein Mensch gewinnt Kämpfe, die der Computer-Autokampf mit derselben Armee verliert (Arne schlug 4 Bergriesen mit 1,7-facher Stärke, der Autokampf verliert dabei meist).
    Nachgebildet: im Kampf zählt jeder Trupp des Arne-Modells MENSCH_ARNE_SKILL-mal (Standard 1,3), danach wird auf die echte Zahl zurückgerechnet. */
 const _b2=battle;battle=async function(a,d){const k=window.MENSCH_ARNE_SKILL||1.3,s=[a,d].find(x=>x.kind==='hero'&&x.owner===0);let h=null;
  if(s&&k!==1){h=s.ref;for(const x of h.army)if(x)x.n=Math.round(x.n*k)}const w=await _b2(a,d);
  if(h&&G.heroes.includes(h))for(let i=0;i<7;i++){const x=h.army[i];if(x){x.n=Math.round(x.n/k);if(x.n<=0)h.army[i]=null}}return w};
}
