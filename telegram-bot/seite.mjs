// Wolpis Berichte als Webseite: eine Seite je Bericht (mit echtem Diagramm, ohne Längengrenze) und eine Übersicht der letzten Berichte.
// Öffentlich, ohne Anmeldung (Entscheidung des Spielers) – deshalb keine echten Namen und nichts, was nicht auch im Telegram-Bericht steht.
// Alle Texte aus analyse.mjs sind schon maskiert; hier kommt nur fester Rahmen dazu.
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const zahl=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+$)/g,'.');
export const ARTNAME={online:'Online',kampagne:'Kampagne',tutorial:'Tutorial',solo:'Einzelspiel'};
const PALETTE=['#3a7bd5','#d53a3a','#3aa555','#e08a2a','#9a4ad5','#2ab5b5'];
const CSS=`*{box-sizing:border-box}body{margin:0;background:#1a130b;color:#f3e3b5;font:16px/1.45 Georgia,'Times New Roman',serif;-webkit-text-size-adjust:100%}
main{max-width:560px;margin:0 auto;padding:10px 10px 28px}a{color:#ffd96a}
header{display:flex;align-items:center;gap:12px;margin:4px 2px 10px}header img{width:56px;height:56px;border-radius:50%;border:2px solid #ffd96a;flex:none}
header b{display:block;font-size:20px;color:#ffd96a}header span{font-size:13px;opacity:.85}
nav{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:10px 0}
nav a,nav span{display:flex;align-items:center;justify-content:center;min-height:44px;padding:6px 4px;border:1px solid #6b5332;border-radius:8px;background:linear-gradient(#94703a,#5d4420);color:#fff;text-decoration:none;font-weight:bold;font-size:15px;text-align:center}
nav span{opacity:.35}
section{background:#3a2c14;border:1px solid #6b5332;border-radius:10px;padding:10px 12px;margin:10px 0}
h2{margin:0 0 6px;font-size:17px;color:#ffd96a}p{margin:3px 0}p.e{padding-left:18px;font-size:14.5px;opacity:.92}p.l{height:6px;margin:0}
blockquote{margin:8px 0 0;padding:6px 10px;border-left:3px solid #ffd96a;background:#2a1f0e;border-radius:0 6px 6px 0;font-style:italic}
svg{display:block;width:100%;height:auto}.leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;margin:6px 0 8px}.leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.zeile{display:block;padding:9px 10px;margin:8px 0;border:1px solid #6b5332;border-radius:10px;background:#3a2c14;color:#f3e3b5;text-decoration:none}.zeile small{display:block;opacity:.8;font-size:13px}.zeile b{color:#ffd96a}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.chips a{padding:6px 12px;border:1px solid #6b5332;border-radius:16px;text-decoration:none;font-size:14px;color:#f3e3b5}.chips a.an{background:#ffd96a;color:#1a130b;font-weight:bold}
footer{text-align:center;font-size:13px;opacity:.7;margin-top:16px}`;
const rahmen=(titel,inhalt)=>`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(titel)}</title><link rel="icon" href="/wolpi.webp"><style>${CSS}</style></head><body><main>
<header><img src="/wolpi.webp" alt="" width="56" height="56"><div><b>Wolpis Spielberichte</b><span>Der Chiemgauer Bote – Heroes of Chiemgau</span></div></header>
${inhalt}
<footer>Wolpi, der Chiemgauer Bote · <a href="https://heroes-of-chiemgau.pages.dev">zum Spiel</a></footer></main></body></html>`;

/* Text im Telegram-Format (Zeilen, <b>, <i>, <code>) → Karte: Überschrift, Zeilen (eingerückte kleiner), Wolpis Satz als Zitat */
function karte(html,ohneKurve,bild){
  const z=html.split('\n');let kopf='',wolpi='';const zeilen=[];
  z.forEach((x,i)=>{const m=i===0&&x.match(/^(?:🗞️ )?<b>(.*)<\/b>$/);if(m){kopf=m[1];return}const w=x.match(/^🐰 <i>(.*)<\/i>$/);if(w){wolpi=w[1];return}
    if(ohneKurve&&/<code>/.test(x))return;zeilen.push(x===''?'<p class="l"></p>':'<p'+(/^\s/.test(x)?' class="e"':'')+'>'+x.trim()+'</p>')});
  return '<section>'+(kopf?'<h2>'+kopf+'</h2>':'')+(bild||'')+zeilen.join('')+(wolpi?'<blockquote>🐰 '+wolpi+'</blockquote>':'')+'</section>'}

/* Diagramm der Truppenstärke je Tag als SVG */
export function diagramm(d){
  if(!d||!d.tage||d.tage.length<2)return '';
  const B=340,H=170,l=6,r=6,o=8,u=22,n=d.tage.length,mx=Math.max(1,...d.staerke.map(a=>Math.max(0,...a)));
  const x=i=>l+(B-l-r)*i/(n-1),y=v=>o+(H-o-u)*(1-v/mx),farbe=i=>d.farben[i]||PALETTE[i%PALETTE.length];
  let s=`<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Truppenstärke je Tag"><rect x="${l}" y="${o}" width="${B-l-r}" height="${H-o-u}" fill="#2a1f0e" stroke="#6b5332"/>`;
  for(const f of [0.25,0.5,0.75])s+=`<line x1="${l}" x2="${B-r}" y1="${y(mx*f).toFixed(1)}" y2="${y(mx*f).toFixed(1)}" stroke="#6b5332" stroke-width=".5" stroke-dasharray="3 3"/>`;
  d.staerke.forEach((a,i)=>{s+=`<polyline fill="none" stroke="${farbe(i)}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${a.map((v,k)=>x(k).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/>`});
  s+=`<text x="${l}" y="${H-6}" fill="#f3e3b5" font-size="11">Tag ${d.tage[0]}</text><text x="${B-r}" y="${H-6}" fill="#f3e3b5" font-size="11" text-anchor="end">Tag ${d.tage[n-1]}</text><text x="${l+4}" y="${o+12}" fill="#f3e3b5" font-size="11">${zahl(mx)}</text></svg>`;
  return s+'<div class="leg">'+d.namen.map((nm,i)=>`<span><i style="background:${farbe(i)}"></i>${esc(nm)}${(d.sieger||[]).includes(i)?' 🏆':''}</span>`).join('')+'</div>'}

const leiste=nav=>'<nav>'+(nav.aelter?`<a href="${esc(nav.aelter)}" rel="prev">← Älter</a>`:'<span>← Älter</span>')+'<a href="/b">Alle Berichte</a>'+(nav.neuer?`<a href="${esc(nav.neuer)}" rel="next">Neuer →</a>`:'<span>Neuer →</span>')+'</nav>';

/* Seite eines Berichts. nav: {aelter, neuer} = Adressen der Nachbarn oder null */
export function seiteBericht(b,nav){
  const ohneTitel=b.titel?b.titel.replace(/<[^>]+>/g,''):'Spielbericht';
  return rahmen('Wolpi: '+ohneTitel.replace(/&\w+;/g,' '),leiste(nav)+karte(b.kurz)+b.teile.map(t=>karte(t,true,t.startsWith('<b>📈')?diagramm(b.daten):'')).join('')+leiste(nav))}   /* das Diagramm steht im Abschnitt „Verlauf“, statt der Blockkurve */

/* Übersicht. eintraege: [{art,id,t,titel,wer,sieger}] neueste zuerst; filter = gewählte Art oder '' */
export function seiteListe(eintraege,filter){
  const dat=t=>{try{return new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(t))+' Uhr'}catch(e){return ''}};
  const chips='<div class="chips">'+[['','Alle']].concat(Object.entries(ARTNAME)).map(([k,n])=>`<a href="/b${k?'?art='+k:''}"${k===(filter||'')?' class="an"':''}>${n}</a>`).join('')+'</div>';
  const z=eintraege.filter(e=>!filter||e.art===filter).map(e=>`<a class="zeile" href="/b/${e.art}/${esc(e.id)}"><b>${esc(e.titel)}</b><small>${esc(dat(e.t))}</small>${esc(e.wer)}${e.sieger?' · 🏆 '+esc(e.sieger):''}</a>`).join('');
  return rahmen('Wolpis Spielberichte',chips+(z||'<section><p>Dazu liegt nichts im Archiv.</p></section>'))}
