#!/usr/bin/env node
// Stellt Helge die Probefragen über die REST-Schnittstelle von Workers AI – ohne Telegram, ohne Hochladen.
// Wolpis Teil läuft echt mit (liest die Berichtsliste über das Netz, braucht REPORT_KEY).
// Braucht CF_TOKEN mit dem Recht „Workers AI“. Kostet Neurons vom Gratis-Kontingent (~10 je Frage).
// Aufruf: node helge-bot/probe.mjs [modell] [anzahl] [gespräch]     („gespräch“ = nur die Gesprächsproben mit Rückfragen)
import {denke,frageWolpi,MODELL} from './worker.mjs';
import {FRAGEN,GESPRAECHE} from './fragen.mjs';
const KONTO=process.env.CLOUDFLARE_ACCOUNT_ID||'189faca5cb137e722341fbb177f0b08e',TOKEN=process.env.CF_TOKEN||process.env.CLOUDFLARE_API_TOKEN;
if(!TOKEN){console.error('CF_TOKEN fehlt');process.exit(1)}
const modell=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:MODELL,n=+process.argv[3]||999,nurGespraech=process.argv[4]==='gespräch';
let neurons=0;
const env={REPORT_KEY:process.env.REPORT_KEY,AI:{run:async(m,body)=>{const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+KONTO+'/ai/run/'+m,{method:'POST',headers:{authorization:'Bearer '+TOKEN,'content-type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();if(!j.success)throw new Error(JSON.stringify(j.errors));neurons+=(j.result.usage&&j.result.usage.neurons)||0;return j.result}}};
const M=(()=>{const S=new Map();return {lies:async k=>S.has(k)?S.get(k):null,schreib:async(k,v)=>{S.set(k,v)},vergiss:async k=>{S.delete(k)}}})();
console.log('Modell:',modell,'\n');
const frag=async(q,verlauf,chat)=>{const t0=Date.now();try{const wo=await frageWolpi(env,M,chat,q),r=await denke(env,q,verlauf,{modell,wolpi:wo});
  console.log('❓ '+q+'\n💬 '+r.text+'\n   ('+(Date.now()-t0)+' ms'+(wo?'; mit Wolpi':'')+'; Wissen: '+r.quellen.slice(0,2).join(' | ')+')\n');return r.text}
  catch(e){console.log('❓ '+q+'\n⚠️ '+e.message+'\n');return ''}};
if(!nurGespraech)for(const f of FRAGEN.slice(0,n))await frag(f.q,[],'p');
for(const [i,G] of GESPRAECHE.entries()){const v=[];console.log('— Gespräch '+(i+1)+' —');for(const q of G){const a=await frag(q,v.slice(-4),'g'+i);v.push({q,a})}}
console.log('Neurons gesamt:',Math.round(neurons));
