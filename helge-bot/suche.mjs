// Helges Gedächtnis: Stichwortsuche (BM25) über wissen.json – ohne Vektor-Datenbank, ohne Netz, im Worker selbst.
// Liefert zu einer Frage die passendsten Stücke, bis ein Zeichenbudget voll ist.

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
  const avg=docs.reduce((s,d)=>s+d.n,0)/Math.max(1,docs.length);return {docs,df,avg,N:docs.length,roh}}
/* Erweitert die Suchwörter um Komposita, die das Wort enthalten (nur ab 4 Buchstaben, höchstens 4 je Wort) */
function erweitert(I,frage){const q=new Set(woerter(frage));
  for(const r of (String(frage).match(/[a-zäöüß]{4,}/gi)||[])){const k=r.toLowerCase().replace(/(n|en|s)$/,'');if(STOP.has(k)||k.length<4)continue;let n=0;
    for(const [w,st] of I.roh)if(w!==k&&w.length>k.length+2&&(w.endsWith(k)||w.endsWith(k+'n')||w.endsWith(k+'en'))&&!q.has(st)){q.add(st);if(++n>=4)break}}
  return [...q]}

/* Die besten Stücke zur Frage; budget = höchstens so viele Zeichen Wissen */
export function suche(I,frage,budget=7000,opt={}){
  const q=I.roh?erweitert(I,frage):[...new Set(woerter(frage))],code=opt.code!=null?opt.code:technisch(frage);if(!q.length)return [];
  const k1=1.2,b=0.75,S=[];
  for(const d of I.docs){if(d.e.a==='code'&&!code||d.e.a==='grund')continue;let s=0;   /* Grundwissen kommt immer, nicht über die Suche */
    for(const w of q){const f=d.tf.get(w);if(!f)continue;const idf=Math.log(1+(I.N-I.df.get(w)+0.5)/(I.df.get(w)+0.5));
      s+=idf*f*(k1+1)/(f+k1*(1-b+b*d.n/I.avg));if(d.tt.has(w))s+=idf*1.5}   /* Treffer im Titel zählen extra */
    if(d.e.a==='code')s*=0.7;if(d.e.a==='neu'&&!/neu|geändert|änderung|version|update|seit wann/i.test(frage))s*=0.6;
    if(s>0)S.push([s,d.e])}
  S.sort((a,b)=>b[0]-a[0]);const out=[];let n=0,codeN=0;
  for(const [s,e] of S){if(s<S[0][0]*0.25)break;if(e.a==='code'&&++codeN>2)continue;if(n+e.x.length>budget)continue;out.push(e);n+=e.x.length;if(out.length>=18)break}
  return out}
