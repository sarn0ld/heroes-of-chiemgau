// Helges Gedächtnis: Stichwortsuche (BM25) über wissen.json – ohne Vektor-Datenbank, ohne Netz, im Worker selbst.
// Dazu Synonyme (synonyme.mjs) und Tippfehler: Ein unbekanntes Wort wird mit ähnlich geschriebenen oder gleich klingenden Titelwörtern verglichen.
// Liefert zu einer Frage die passendsten Stücke, bis ein Zeichenbudget voll ist.

import {SYN} from './synonyme.mjs';
const STOP=new Set('der die das den dem des ein eine einen einem einer eines und oder aber wie was wer wo wann warum wieso weshalb ist sind war waren wird werden hat haben hab habe kann können kannst muss musst soll sollte ich du er sie es wir ihr mir mich dir dich man mal noch schon auch nur nicht kein keine im in am an auf aus bei mit nach von vor zu zum zur für über unter um bis so dass da denn dann gibt gib es helge bitte eigentlich genau mehr viel viele welche welcher welches dieser diese dieses jetzt hier dort sag sagen erklär erklären macht bringt bringen kostet kosten koste'.split(' '));

/* Wörter vereinfachen: klein, Umlaute ausschreiben, gängige Endungen ab – „Speerträgern“ = „Speerträger“ */
export function wort(w){w=w.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
  if(w.length>5&&w.endsWith('s')&&!w.endsWith('ss'))w=w.slice(0,-1);   /* Mehrzahl auf -s zuerst: „Goblins“ = „Goblin“ */
  for(const e of ['ungen','innen','ern','en','er','es','em','e','n','s'])if(w.length>e.length+3&&w.endsWith(e))return w.slice(0,-e.length);return w}
export const woerter=t=>(String(t||'').match(/[a-zäöüß0-9]+/gi)||[]).filter(w=>(w.length>1||/\d/.test(w))&&!STOP.has(w.toLowerCase())).map(wort);

/* Fragt jemand nach dem Innenleben (Formel, Berechnung, Code)? Nur dann darf Quellcode ins Wissen */
export const technisch=t=>/code|quelltext|formel|berechn|rechne|warum|wieso|wie genau|intern|algorithm|\bki\b|computer|zufall|wahrscheinlich|chance|entscheid/i.test(t);

export function index(W){
  const docs=W.map(e=>{const tf=new Map(),tt=new Set(woerter(e.t));for(const w of woerter(e.t+' '+e.x))tf.set(w,(tf.get(w)||0)+1);let n=0;for(const v of tf.values())n+=v;return {e,tf,tt,n}});
  const df=new Map();for(const d of docs)for(const w of d.tf.keys())df.set(w,(df.get(w)||0)+1);
  /* Zusammengesetzte Wörter: „Adler“ soll „Sturmadler“ finden – dafür die ungekürzten Wörter mit ihrer gekürzten Form merken */
  const roh=new Map();for(const e of W)for(const w of (String(e.t+' '+e.x).match(/[a-zäöüß]{5,}/gi)||[]))roh.set(w.toLowerCase(),wort(w));
  /* Ziele für Tippfehler: nur Wörter aus Titeln (Namen und Begriffe) – im ganzen Text fände sonst „heute“ die „Beute“ */
  const ziel=new Map();for(const e of W)if(e.a!=='code'&&e.a!=='neu')for(const w of (String(e.t).match(/[a-zäöüß]{4,}/gi)||[])){const n=norm(w);if(!STOP.has(w.toLowerCase())&&!ziel.has(n))ziel.set(n,{w,st:wort(w),k:klang(n)})}
  const avg=docs.reduce((s,d)=>s+d.n,0)/Math.max(1,docs.length);return {docs,df,avg,N:docs.length,roh,ziel,syn:SYNW}}
/* Erweitert die Suchwörter um Komposita, die das Wort enthalten (nur ab 4 Buchstaben, höchstens 4 je Wort) */
function erweitert(I,frage){const q=new Set(woerter(frage));
  for(const r of (String(frage).match(/[a-zäöüß]{4,}/gi)||[])){const k=r.toLowerCase().replace(/(n|en|s)$/,'');if(STOP.has(k)||k.length<4)continue;let n=0;
    for(const [w,st] of I.roh)if(w!==k&&w.length>k.length+2&&(w.endsWith(k)||w.endsWith(k+'n')||w.endsWith(k+'en'))&&!q.has(st)){q.add(st);if(++n>=4)break}}
  return [...q]}

const norm=w=>w.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
/* Wie klingt es? Grob vereinfacht, damit Vampier = Vampir, Wehrwolf = Werwolf, Citadelle = Zitadelle, Volpertinger = Wolpertinger */
export function klang(n){return n.replace(/sch/g,'S').replace(/ph|v|w/g,'f').replace(/th|dt|d/g,'t').replace(/tz|ts|c(?=[eiy])|z/g,'s').replace(/ck|c|g|q/g,'k').replace(/x/g,'ks').replace(/b/g,'p').replace(/y/g,'i').replace(/ie|ih/g,'i').replace(/([aeou])h/g,'$1').replace(/ae|ai|ei/g,m=>m==='ae'?'e':'E').replace(/oe/g,'o').replace(/ue/g,'u').replace(/(.)\1+/g,'$1')}
/* Abstand zweier Wörter: fehlende, falsche, zusätzliche oder vertauschte Buchstaben; bricht über max ab */
export function abstand(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let v2=null,v1=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const v=[i];let m=i;for(let j=1;j<=b.length;j++){let x=Math.min(v1[j]+1,v[j-1]+1,v1[j-1]+(a[i-1]===b[j-1]?0:1));if(v2&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])x=Math.min(x,v2[j-2]+1);v[j]=x;if(x<m)m=x}if(m>max)return max+1;v2=v1;v1=v}
  return v1[b.length]}
/* Alltagswörter, die nur zufällig wie ein Spielbegriff aussehen */
const ALLTAG=new Set('heute gestern morgen immer wieder alter alles meine deine seine unsere eure keiner jemand warte warten leider lieber besser schlecht spielen spielt gespielt machen macht sagen sagst schreib antwort frage fragen genau danke bitte vielleicht eigentlich wirklich stelle stellen meinst meinen denken denkst glaube glaubst finden findest bringen kommen kommt lassen laufen gehen steht stehen weiter wissen weisst kennen kennst wollen wollte sollte koennte wuerde haette waere besten beste erste letzte naechste andere anderen gerade irgendwie leute hallo servus gruess scheisse geil krass witzig lustig langweilig endlich ruhe hoeren sachen dinge namen heisst nochmal grade schoen schoene schuppen freundchen freunde tatsaechlich einfach'.split(' '));
/* Was war gemeint? Unbekannte Wörter der Frage → ähnlichste Titelwörter: [{war,w,st}] */
export function vermutet(I,frage){const R=[];if(!I.ziel)return R;const L=String(frage).match(/[a-zäöüß]+/gi)||[];
  /* getrennt geschrieben: „Speer träger“, „Todes ritter“ */
  for(let i=0;i+1<L.length;i++){const z=I.ziel.get(norm(L[i]+L[i+1]));if(z&&L[i].length>2&&L[i+1].length>2)R.push({war:L[i]+' '+L[i+1],...z})}
  for(const w of new Set(L)){const n=norm(w);if(w.length<4||STOP.has(w.toLowerCase())||ALLTAG.has(n)||I.df.has(wort(w))||I.syn.has(wort(w)))continue;
    const k=klang(n),max=n.length>=9?2:1;let b=null,bs=9;
    for(const [zn,z] of I.ziel){let d=n[0]===zn[0]||n.length>=7?abstand(n,zn,max):9;if(d>max)d=9;if(k.length>3&&z.k===k)d=Math.min(d,0.5);
      if(d>max&&n.length>=8&&abstand(k,z.k,1)<=1)d=2.5;   /* klingt fast gleich */
      if(d<bs||d===bs&&b&&Math.abs(zn.length-n.length)<Math.abs(norm(b.w).length-n.length)){bs=d;b=z}}
    if(b&&bs<9)R.push({war:w,...b})}
  return R}
/* Synonyme: Wörter nach Stamm, Wendungen als Ganzes */
const SYNW=new Map(),SYNP=[];for(const {von,zu} of SYN)for(const v of von){const z=woerter(zu);if(/\s/.test(v))SYNP.push([' '+norm(v)+' ',z]);else{const s=wort(v);SYNW.set(s,(SYNW.get(s)||[]).concat(z))}}
/* Umgangssprache fürs Modell übersetzen: nur Wörter, die im Wissen gar nicht vorkommen („Boazn“ = Taverne) – sonst findet die Suche das Richtige, das Modell sieht aber den Zusammenhang nicht */
const ORIG=new Map();for(const {von,zu} of SYN)for(const v of von)if(!/\s/.test(v)&&!ORIG.has(wort(v)))ORIG.set(wort(v),zu);
export function uebersetzt(I,frage){const R=[];for(const w of new Set(String(frage).match(/[a-zäöüß]{2,}/gi)||[])){const s=wort(w);if(ORIG.has(s)&&!I.df.has(s)&&!STOP.has(w.toLowerCase()))R.push({war:w,w:ORIG.get(s)})}return R}
/* Fragt jemand nach echter Geschichte? Sonst gehen Spielwerte vor */
const HISTOR=/histor|geschicht|echt|wirklich|in wahrheit|vorbild|geboren|gestorben|gelebt|starb|tod|früher|jahrhundert|wann|wer (?:ist|war)|gab es|gab's|erzähl|weißt du (?:über|von|zu)|person/i;
export function synonyme(frage){const S=new Set(),t=' '+norm(String(frage)).replace(/[^a-z0-9]+/g,' ').trim()+' ';for(const w of (String(frage).match(/[a-zäöüß]{2,}/gi)||[]))for(const z of SYNW.get(wort(w))||[])S.add(z);for(const [p,z] of SYNP)if(t.includes(p))z.forEach(x=>S.add(x));return S}

/* Die besten Stücke zur Frage; budget = höchstens so viele Zeichen Wissen */
export function suche(I,frage,budget=7000,opt={}){
  const q0=I.roh?erweitert(I,frage):[...new Set(woerter(frage))],G=new Map(q0.map(w=>[w,1]));
  for(const z of synonyme(frage))if(!G.has(z))G.set(z,0.7);for(const z of vermutet(I,frage))if(!G.has(z.st))G.set(z.st,0.9);   /* Synonyme zählen etwas weniger als das Wort selbst */
  const q=[...G.keys()],code=opt.code!=null?opt.code:technisch(frage);if(!q.length)return [];
  const k1=1.2,b=0.75,S=[];
  for(const d of I.docs){if(d.e.a==='code'&&!code||d.e.a==='grund')continue;let s=0;   /* Grundwissen kommt immer, nicht über die Suche */
    for(const w of q){const f=d.tf.get(w);if(!f)continue;const idf=Math.log(1+(I.N-I.df.get(w)+0.5)/(I.df.get(w)+0.5));
      const g=G.get(w);s+=g*idf*f*(k1+1)/(f+k1*(1-b+b*d.n/I.avg));if(d.tt.has(w))s+=g*idf*1.5}   /* Treffer im Titel zählen extra */
    if(d.e.a==='code')s*=0.7;if(d.e.a==='geschichte'&&!HISTOR.test(frage))s*=0.6;if(d.e.a==='neu'&&!/neu|geändert|änderung|version|update|seit wann/i.test(frage))s*=0.6;
    if(s>0)S.push([s,d.e])}
  S.sort((a,b)=>b[0]-a[0]);const out=[];let n=0,codeN=0;
  for(const [s,e] of S){if(s<S[0][0]*0.25)break;if(e.a==='code'&&++codeN>2)continue;if(n+e.x.length>budget)continue;out.push(e);n+=e.x.length;if(out.length>=18)break}
  return out}
