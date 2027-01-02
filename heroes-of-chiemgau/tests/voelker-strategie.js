// Spielweisen je Volk, nur für Messungen (tests/voelker-kampf.js, tests/voelker-verlauf.js, tests/duell.js über SET) – ändert nichts am Spiel.
// Der Text KI läuft im Browser. Danach gilt je Volk, was in window.__ST steht, z. B. __ST.covenant={ret:1,halten:1,bau:['d3','citadel',…]}:
//   ret    = Nahkampf richtig bewerten: kein Abzug für die Gegenwehr, wenn die Einheit keine bekommt (Todesfee, Vampirfürst), Lebensentzug als Gewinn
//   fern   = Schützen zählen ihren Nebenschaden mit (Kettenblitz, Lichtsplitter, Felswurf)
//   halten = eigene Schützen sind stärker als die des Gegners: wer niemanden erreicht, wartet vor ihnen statt vorzurücken
//   warten = wer niemanden erreicht, wartet einmal ab und rückt erst dann vor
//   bau    = eigene Reihenfolge der Gebäude (fehlende Gebäude folgen in der Reihenfolge des Spiels)
//   jagd   = schwache Kreaturen gezielt angreifen (Grabesbund: viele Skelette): [Übermacht, Grundwert, Anteil der Stärke], z. B. [5,1500,0.4] = ab fünffacher Übermacht zählt ein Trupp etwas
//            mehr als eine Truhe (1200; im Spiel gilt ab 1,6-facher Übermacht 400 + 0,4 × Stärke). Eine Zahl g steht für [g,3000,1]: etwa so viel wie eine Mine
//   preis  = beim Anwerben zuerst die Einheit mit der meisten Stärke je Gold (sonst die höchste Stufe zuerst)
// Nur für eine Seite: __ST_NUR=<Spielernummer> (die andere spielt wie im Spiel).
exports.KI=`window.__ST=window.__ST||{};(()=>{
 const st=(f,o)=>window.__ST_NUR!=null&&o!==window.__ST_NUR?{}:(window.__ST[f]||{});
 const alt=aiStack;
 aiStack=async function(s){const o=st(sideFac(s.side),C.sides[s.side].owner);if(!o.ret&&!o.fern&&!o.halten&&!o.warten)return alt(s);
  const en=C.stacks.filter(e=>e.n>0&&e.side!==s.side);if(!en.length)return;const T=U[s.t];
  const ab=(e,z)=>Math.min(z,pool(e))/U[e.t].hp*U[e.t].aiv;
  const val=(e,ranged)=>{let v=ab(e,calcDmg(s,e,ranged,'avg'))+(U[e.t].shots&&e.shots>0?U[e.t].aiv*2:0);
   if(ranged&&o.fern){if(T.splash)for(const c of hNb(e.c)){const x=stackAt(c);if(x&&x.side!==s.side&&x.n>0)v+=ab(x,calcDmg(s,x,true,'avg')*0.5)}
    if(T.chain){const nx=hNb(e.c).map(stackAt).filter(x=>x&&x.side!==s.side&&x.n>0&&x!==e).sort((x,y)=>stackVal(y)-stackVal(x))[0];if(nx)v+=ab(nx,calcDmg(s,nx,true,'avg')*0.5)}
    if(T.split)for(const x of en.filter(x=>x!==e).sort((x,y)=>hDist(x.c,e.c)-hDist(y.c,e.c)).slice(0,2))v+=ab(x,calcDmg(s,x,true,'avg')*0.5)}
   return v};
  if(canShoot(s)){let b=en[0],bv=-1;for(const e of en){const v=val(e,true);if(v>bv){bv=v;b=e}}await attack(s,b,true);return}
  const R=reach(s);let best=null,bs=-Infinity;
  for(const e of en)for(const nb of hNb(e.c)){if(nb!==s.c&&!R.has(nb))continue;
   const d=calcDmg(s,e,false,'avg');let v=val(e,false);
   if(!e.ret&&!(o.ret&&(T.noRet||e.buffs.schlaf||e.buffs.versteinern))){const left=Math.max(0,pool(e)-d);v-=Math.min(pool(s),left/U[e.t].hp*U[e.t].max*0.5)/T.hp*T.aiv*0.3}
   if(o.ret&&T.drain)v+=Math.min(s.n0*T.hp-pool(s),Math.min(d,pool(e))*0.5)/T.hp*T.aiv*0.5;
   v-=(R.get(nb)||{d:0}).d*0.01;if(v>bs){bs=v;best={e,nb}}}
  if(best){if(best.nb!==s.c)await moveStack(s,best.nb);await attack(s,best.e,false);return}
  const fk=i=>C.stacks.filter(x=>x.n>0&&x.side===i&&U[x.t].shots&&x.shots>0).reduce((t,x)=>t+stackVal(x),0);
  if(!T.shots&&(o.halten&&fk(s.side)>fk(1-s.side))){if(!s.waited)return 'wait';s.defending=true;return}
  if(!T.shots&&o.warten&&!s.waited)return 'wait';
  return alt(s)};
 const ov=objValue;objValue=(h,o,P)=>{const v=ov(h,o,P),j=st(h.f,h.owner).jagd;if(!j||!(v>0)||o.type!=='mon'||U[o.t].boss)return v;const [g,w,f]=Array.isArray(j)?j:[j,3000,1],ms=o.n*U[o.t].aiv;return armyStr(h.army,h)>ms*g?w+ms*f:v};
 const roh=aiTownTurn.toString();
 const neu=roh.replace("const pr=pDiff(t.owner)==='easy'?PRIO:PRIO_M;","const pr=window.__pr(t);").replace("for(let k=6;k>=0;k--){if(!t.b['d'+(k+1)]","for(const k of window.__rk(t)){if(!t.b['d'+(k+1)]");
 if(neu.split('window.__').length!==3)throw new Error('aiTownTurn hat sich geändert – voelker-strategie.js anpassen');
 window.__pr=t=>{const o=st(t.f,t.owner),std=pDiff(t.owner)==='easy'?PRIO:PRIO_M;return o.bau?[...o.bau,...std.filter(x=>!o.bau.includes(x))]:std};
 window.__rk=t=>{const k=[6,5,4,3,2,1,0];if(!st(t.f,t.owner).preis)return k;const w=i=>{const u=U[recUnit(t,i)];return u.aiv/(u.cost.gold+(u.cost.crystal||0)*500)};return k.sort((a,b)=>w(b)-w(a))};
 aiTownTurn=(0,eval)('('+neu+')')})();`;
