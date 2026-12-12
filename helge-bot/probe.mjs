#!/usr/bin/env node
// Stellt Helge die Probefragen über die REST-Schnittstelle von Workers AI – ohne Telegram, ohne Hochladen.
// Braucht CF_TOKEN mit dem Recht „Workers AI“ (Account → Workers AI → Read). Kostet Neurons vom Gratis-Kontingent (~30–60 je Frage).
// Aufruf: node helge-bot/probe.mjs [modell] [anzahl]      z. B. node helge-bot/probe.mjs @cf/qwen/qwen3-30b-a3b-fp8 10
import {denke,MODELL} from './worker.mjs';
import {FRAGEN} from './fragen.mjs';
const KONTO=process.env.CLOUDFLARE_ACCOUNT_ID||'189faca5cb137e722341fbb177f0b08e',TOKEN=process.env.CF_TOKEN||process.env.CLOUDFLARE_API_TOKEN;
if(!TOKEN){console.error('CF_TOKEN fehlt');process.exit(1)}
const modell=process.argv[2]||MODELL,n=+process.argv[3]||FRAGEN.length;
const env={AI:{run:async(m,body)=>{const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+KONTO+'/ai/run/'+m,{method:'POST',headers:{authorization:'Bearer '+TOKEN,'content-type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();if(!j.success)throw new Error(JSON.stringify(j.errors));return j.result}}};
console.log('Modell:',modell,'\n');
for(const f of FRAGEN.slice(0,n)){const t0=Date.now();
  try{const r=await denke(env,f.q,[],{modell,ausw:''});console.log('❓ '+f.q+'\n💬 '+r.text+'\n   ('+(Date.now()-t0)+' ms; Wissen: '+r.quellen.slice(0,3).join(' | ')+')\n')}
  catch(e){console.log('❓ '+f.q+'\n⚠️ '+e.message+'\n')}}
