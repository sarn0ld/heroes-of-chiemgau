#!/usr/bin/env node
// Zeigt Wolpis Bericht zu einem gespeicherten Abruf: node telegram-bot/probe.mjs <liste.json> <stand.json> [art]
// liste.json = Antwort von /reports, stand.json = Antwort von /games/<id>?t=… bzw. ?k=… (nur zum Ausprobieren, nichts davon ins Repo).
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {bericht} from './analyse.mjs';import {zusatz} from './auswahl.mjs';
const D=JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'spieldaten.json'),'utf8'));
const L=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).reports,g=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const st=typeof g.state==='string'?JSON.parse(g.state):g.state,r=L.find(x=>x.id===g.id&&x.meta.kind==='ende')||L.find(x=>x.id===g.id)||{meta:{}};
const online=r.meta.kind==='online'||process.argv[4]==='online';
const b=bericht({meta:online?{online:g.id}:r.meta,st,D,extra:zusatz(L,r,online?g:null)});
console.log(b.teile.join('\n\n────────── nächste Nachricht ──────────\n\n'));console.error('\n['+b.teile.map(t=>t.length).join(', ')+' Zeichen] Sticker:',b.sticker);
