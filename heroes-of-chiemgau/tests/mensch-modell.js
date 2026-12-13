/* Menschen-Modell für Messungen (nur Simulation, wird von tests/schwierigkeit.js mit MENSCH=<vorsicht>,<rückgabe> geladen).
   Spieler 0 spielt sonst mit der KI-Logik und verspielt seinen Vorsprung von selbst – echte Spieler tun das nicht.
   Geeicht an echten Spielverläufen (12/2026, 28 Partien 1:1): Menschen greifen Monster erst bei etwa 6-facher Übermacht an
   und verlieren je Kampf nur etwa halb so viel wie der Computer; sie haben früh einen zweiten Helden.
   MENSCH_MON: nötige Übermacht gegen Monster; MENSCH_REF: Anteil der Verluste, der nach gewonnenem Kampf zurückkommt (Kampfgeschick);
   MENSCH_H: Helden ab Tag 2. Ohne Gold-Zuschlag der Stufe (Spieler 0 gilt in der Simulation als Computer). Bewährt: MENSCH=6,0.7.
   MENSCH_BOSS: eigene Übermacht für Pass-Bosse („Hinterm Berg“) – ein Boss ist kein Gelegenheitskampf, den greift man gezielt an, sobald es sicher reicht.
   MENSCH_ALLE=1: das Modell gilt für alle Spieler (vier „Menschen“ gegeneinander, z. B. tests/fairness-hb.js). */
{const mm=p=>p===0||(window.MENSCH_ALLE&&p>=0);const _ov=objValue;objValue=function(h,o,P){if(o.type==='mon'&&U[o.t].boss&&window.MENSCH_BOSS&&mm(h.owner)){const b=o.n*U[o.t].aiv;return armyStr(h.army,h)>=b*window.MENSCH_BOSS?b*0.4+400:0}/* Pass-Boss: nur die eigene Übermacht zählt, nicht die der KI (AI_BOSS_F) */const v=_ov(h,o,P);if(!mm(h.owner)||v<=0)return v;const hs=armyStr(h.army,h);
  if(o.type==='mon'&&hs<o.n*U[o.t].aiv*(U[o.t].boss&&window.MENSCH_BOSS||window.MENSCH_MON))return 0;return v};
 const _cap=aiHeroCap;aiHeroCap=function(p){const c=_cap(p);return mm(p)&&G.day>=2?Math.max(c,window.MENSCH_H||2):c};
 const _inc=income;income=function(p){const r=_inc(p);if(mm(p)&&G.players[p].ai&&pDiff(p)==='hard')r.gold-=500;if(mm(p)&&G.players[p].ai&&pDiff(p)==='brutal')r.gold-=1000;return r};
 const _b=battle;battle=async function(a,d){const hs=[a,d].map(s=>s.kind==='hero'&&mm(s.owner)?[s.ref,JSON.parse(JSON.stringify(s.ref.army))]:null);const w=await _b(a,d);
  hs.forEach((x,i)=>{if(!x||i!==w)return;const [h,before]=x;if(!G.heroes.includes(h))return;const now={};for(const s of h.army)if(s)now[s.t]=(now[s.t]||0)+s.n;
   for(const s of before)if(s){const lost=s.n-(now[s.t]||0);if(lost>0){const back=Math.round(lost*window.MENSCH_REF);if(back>0){addUnits(h.army,s.t,back);now[s.t]=(now[s.t]||0)+back}}}});return w}}
