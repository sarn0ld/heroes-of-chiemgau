/* Zeitangaben in Fragen an Wolpi: „gestern nach 20 Uhr“, „heute Abend“, „diese Woche“, „am Wochenende“, „in den letzten 3 Tagen“.
   Gerechnet wird in deutscher Zeit (Europe/Berlin, mit Sommerzeit). Liefert {von, bis, n} (Millisekunden, bis höchstens jetzt; n = Wortlaut für die Antwort) oder null. */
const ZONE='Europe/Berlin',FMT=new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'});
const WT={Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6,Sun:7};
/* Uhrzeit und Datum in Deutschland zu einem Zeitpunkt */
export function berlin(t){const o={};for(const p of FMT.formatToParts(new Date(t)))o[p.type]=p.value;return {y:+o.year,m:+o.month,d:+o.day,h:+o.hour,mi:+o.minute,wt:WT[o.weekday]}}
/* Zeitpunkt zu einem deutschen Datum mit Stunde (Stunden über 24 laufen in den nächsten Tag, Tage über das Monatsende in den nächsten Monat) */
export function ausBerlin(y,m,d,h){const roh=Date.UTC(y,m-1,d,h||0,0);let t=roh;
  for(let i=0;i<3;i++){const b=berlin(t),ist=Date.UTC(b.y,b.m-1,b.d,b.h,b.mi);t+=roh-ist}return t}
const TZ=[['nacht',22,30],['vormittag',8,12],['nachmittag',12,18],['mittag',11,14],['abend',18,27],['früh|morgens|in der früh',5,11]];
const TAGE=['montag','dienstag','mittwoch','donnerstag','freitag','samstag','sonntag'],ZAHL={ein:1,eine:1,einem:1,einer:1,zwei:2,drei:3,vier:4,fünf:5,sechs:6,sieben:7,acht:8,zehn:10,zwölf:12};
const zahl=s=>/^\d+$/.test(s)?+s:ZAHL[s]||0;
export function zeitAus(text,jetzt){jetzt=jetzt||Date.now();const t=' '+String(text||'').toLowerCase().replace(/[.,!?;:]/g,' ')+' ',b=berlin(jetzt);
  const tag=(ab,h1,h2)=>({von:ausBerlin(b.y,b.m,b.d+ab,h1),bis:ausBerlin(b.y,b.m,b.d+ab,h2)}),fertig=(z,n)=>z.von>=jetzt?null:{von:z.von,bis:Math.min(z.bis,jetzt),n};
  let m;
  if((m=t.match(/(?:in den |die |der )?letzten? (\d+|[a-zäöüß]+) (stunden?|tagen?|wochen?)/))&&zahl(m[1])){const n=zahl(m[1]),e=m[2][0]==='s'?36e5:m[2][0]==='t'?864e5:7*864e5;
    return {von:jetzt-n*e,bis:jetzt,n:'in den letzten '+n+' '+(m[2][0]==='s'?'Stunden':m[2][0]==='t'?'Tagen':'Wochen')}}
  if(/(diese|dieser|die|der) woche|seit montag/.test(t))return fertig({von:ausBerlin(b.y,b.m,b.d-(b.wt-1),0),bis:jetzt},'diese Woche');
  if(/(letzte|letzter|vorige|voriger|vergangene) woche/.test(t))return fertig({von:ausBerlin(b.y,b.m,b.d-(b.wt-1)-7,0),bis:ausBerlin(b.y,b.m,b.d-(b.wt-1),0)},'letzte Woche');
  if(/wochenende/.test(t)){const ab=b.wt>=6?-(b.wt-6):-(b.wt+1);return fertig({von:ausBerlin(b.y,b.m,b.d+ab,0),bis:ausBerlin(b.y,b.m,b.d+ab+2,0)},'am Wochenende')}
  /* Tag: heute, gestern, vorgestern, Wochentag (der letzte, heute eingeschlossen), „letzte Nacht“ */
  let ab=null,name='';
  if(/ vorgestern /.test(t)){ab=-2;name='vorgestern'}else if(/ gestern /.test(t)){ab=-1;name='gestern'}else if(/ heute | heut /.test(t)){ab=0;name='heute'}
  else{const i=TAGE.findIndex(w=>new RegExp(' (?:am |letzten |vom )?'+w+'(?:abend|nachmittag|vormittag|morgen|nacht)? ').test(t));if(i>=0){ab=-((b.wt-(i+1)+7)%7);name='am '+TAGE[i][0].toUpperCase()+TAGE[i].slice(1)}}
  if(/(letzte|heute|vergangene) nacht/.test(t)&&ab!==-1&&ab!==-2)return fertig(tag(-1,22,30),'letzte Nacht');
  /* Uhrzeiten: „zwischen 18 und 22 Uhr“, „von 18 bis 22 Uhr“, „nach/ab/seit 20 Uhr“, „vor/bis 12 Uhr“ */
  let h1=null,h2=null,zus='';
  if((m=t.match(/(?:zwischen|von) (\d{1,2})(?: uhr)? (?:und|bis) (\d{1,2}) uhr/))){h1=+m[1];h2=+m[2];if(h2<=h1)h2+=24;zus=' zwischen '+m[1]+' und '+m[2]+' Uhr'}
  else if((m=t.match(/(?:nach|ab|seit) (\d{1,2})(?::\d\d)? ?uhr/))){h1=+m[1];h2=h1>=12?27:24;zus=' nach '+m[1]+' Uhr'}
  else if((m=t.match(/(?:vor|bis) (\d{1,2})(?::\d\d)? ?uhr/))){h1=0;h2=+m[1];zus=' vor '+m[1]+' Uhr'}
  else for(const [w,a,e] of TZ)if(new RegExp('(?:'+w+')(?: |$)').test(t.replace(/ morgen /,' ').trim()+' ')&&!(w==='nacht'&&/gute nacht/.test(t))){h1=a;h2=e;zus=' '+(w.startsWith('früh')?'früh':w==='nacht'?'Nacht':w[0].toUpperCase()+w.slice(1));if(w==='nacht'&&ab===0){ab=-1;name='letzte';}break}
  if(h1!==null&&(h1>29||h2>48))return null;
  if(ab===null&&h1===null)return null;
  if(ab===null){ab=0;name='heute';if(ausBerlin(b.y,b.m,b.d,h1)>jetzt){ab=-1;name='gestern'}}   /* nur eine Uhrzeit: heute – liegt sie noch vor uns, gestern */
  return fertig(tag(ab,h1===null?0:h1,h2===null?24:h2),name+zus)}
/* „18:42“ oder mit Wochentag „Do 18:42“ */
const KURZ=['','Mo','Di','Mi','Do','Fr','Sa','So'];
export const uhr=(t,mitTag)=>{const b=berlin(t);return (mitTag?KURZ[b.wt]+' ':'')+String(b.h).padStart(2,'0')+':'+String(b.mi).padStart(2,'0')};
