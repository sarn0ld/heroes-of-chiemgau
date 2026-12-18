// Kartenlabor bauen: Probierseite für das Gelände der Zufallskarten (Regler, echte Texturen und Übergänge des Spiels, Zeichenzeit im Vergleich).
// Erst im Ordner heroes-of-chiemgau: python3 -m http.server 8765 – dann: node tools/kartenlabor-bauen.js <ziel.html> (eine Datei, ~1,5 MB, läuft ohne Server; nicht einchecken).
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:800,height:800}})).newPage();
 await pg.goto('http://127.0.0.1:8765/index.html');await pg.waitForFunction(()=>window.A&&A.startWith);
 await pg.evaluate(()=>{A.startWith({w:64,h:64,diff:'normal',players:[{ai:false,fac:'kingdom',hero:'Arne',name:'Arne'},{ai:true,fac:'covenant'}]});closeModal()});
 await pg.waitForTimeout(5000);
 const d=await pg.evaluate(()=>{let src=wkSrc();src=src.slice(0,src.indexOf('\nonmessage='));
  const url=(im)=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return c.toDataURL('image/webp',0.85)};
  const full={},img={};for(const k in FULL)if(k.startsWith('g_')&&!/^g_wbg-/.test(k))full[k]=url(FULL[k]);
  for(const k of ['o_tanne','o_laubbaum','o_schneetanne','o_berg']){const v=IMG[k];if(v)img[k]=url(v)}
  return {src,full,img,noise:noise.toString()}});
 await b.close();
 const tpl=fs.readFileSync(__dirname+'/kartenlabor-vorlage.html','utf8');
 const out=tpl.replace('/*WKSRC*/',()=>d.src).replace('/*NOISE*/',()=>d.noise).replace('/*BILDER*/',()=>'const B_FULL='+JSON.stringify(d.full)+',B_IMG='+JSON.stringify(d.img)+';');
 fs.writeFileSync(process.argv[2],out);console.log(Object.keys(d.full),Object.keys(d.img),(out.length/1e6).toFixed(2)+' MB');
})();
