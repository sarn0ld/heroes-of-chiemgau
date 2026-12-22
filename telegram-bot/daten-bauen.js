#!/usr/bin/env node
// Zieht die Namen, die Wolpi für seine Berichte braucht (Einheiten, Fraktionen, Karten, Kapitel, Aufgaben), aus dem Spiel
// und schreibt sie nach spieldaten.json. Braucht Playwright + Chromium (wie die Spieltests).
// Aufruf: node telegram-bot/daten-bauen.js        (der Bot-Workflow ruft es vor jedem Veröffentlichen auf)
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(),pg=await b.newPage();
  await pg.goto('file://'+path.join(__dirname,'..','heroes-of-chiemgau','index.html'));
  const d=await pg.evaluate(()=>{
    const txt=s=>{const e=document.createElement('i');e.innerHTML=s;return e.textContent};
    const u={};for(const k in U)u[k]={n:U[k].n,t:U[k].tier,f:U[k].f,v:Math.round(U[k].aiv||0)};
    const f={};for(const k in FAC)f[k]=FAC[k].n;
    const fu={};for(const k in FAC)fu[k]=FAC[k].units;   /* Einheiten je Fraktion in Stufenfolge (für unangeworbene Truppen) */
    const m={};for(const k in MAPN)m[k]=txt(MAPN[k]);
    const a={};for(const k in ART)a[k]=ART[k].n;
    const sk={};for(const k in SK)sk[k]=SK[k].n;
    const c={};for(const k in CAMP)if(!CAMP[k].hid)/* noch nicht freigegebene Kampagnen kennt Wolpi nicht */c[k]={n:CAMP[k].n,ms:CAMP[k].ms.map(x=>({n:x.n,
      goals:typeof x.goals==='object'&&x.goals?Object.fromEntries(Object.entries(x.goals).map(([k,v])=>[k,String(v)])):{},
      parts:(x.parts||[]).map(p=>({n:p.n,steps:(p.steps||[]).map(s=>[s.id,s.t||s.n||''])}))}))};
    return {u,f,fu,m,a,sk,c};
  });
  await b.close();
  fs.writeFileSync(path.join(__dirname,'spieldaten.json'),JSON.stringify(d));
  console.log('spieldaten.json:',Object.keys(d.u).length,'Einheiten,',Object.keys(d.c).length,'Kampagnen');
})();
