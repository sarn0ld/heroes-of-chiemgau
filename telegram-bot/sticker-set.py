#!/usr/bin/env python3
# Legt die Telegram-Sticker-Sets des Spiels an und hält sie aktuell (Bot-Schnittstelle createNewStickerSet / addStickerToSet).
# Braucht: Umgebungsvariable TELEGRAM_BOT_TOKEN (Bot von @BotFather, nie ins Repo oder in den Chat);
#          der Besitzer der Sets muss dem Bot „Start“ geschickt haben (daran wird er erkannt; Telegram merkt sich
#          Nachrichten nur etwa einen Tag – notfalls dem Bot noch einmal schreiben oder TELEGRAM_OWNER_ID setzen).
# Aufruf:  python3 telegram-bot/sticker-set.py              nur prüfen: Bot erreichbar? Was liegt bei Telegram, was fehlt?
#          python3 telegram-bot/sticker-set.py abgleichen   fehlende Sets anlegen, fehlende Sticker hinten anhängen
#          python3 telegram-bot/sticker-set.py uebersicht   je Set promo/sticker/<ordner>/uebersicht.jpg neu bauen (ohne Netz und Schlüssel, braucht Pillow)
# Regel:   In den Listen unten neue Sticker NUR HINTEN anhängen. Das Skript vergleicht allein die Anzahl:
#          Hat ein Set bei Telegram n Sticker, gelten die ersten n der Liste als vorhanden.
# Ergebnis: Links https://t.me/addstickers/<setname>_by_<botname>
import os,sys,json
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','promo','sticker')
# Je Set: Kurzname, Titel, Ordner unter promo/sticker, Sticker in Reihenfolge mit Emojis (darüber findet man sie in Telegram)
SETS=[
 ('heroes_of_chiemgau','Heroes of Chiemgau','',[
  ('du-bist-dran',['👉','⏳']),('bin-am-zug',['📱']),('passt',['👍']),('oh-mei',['🤦']),('i-seh-di',['👀']),('attacke',['⚔️']),('laeuft',['😎']),
  ('gut-gespielt',['👏']),('revanche',['😤']),('aua',['🤕']),('hehe',['😏']),('danke',['🙏']),('servus',['👋']),('prost',['🍻']),('gute-nacht',['😴']),
  # Monster (12/2026)
  ('zisch-ab',['😾','🐍']),('i-wart',['⏳','🕷']),('hae',['🤨','❓']),('augenblick',['☝️','👁']),('buh',['👹']),('donnerwetter',['😲','⚡']),
  ('zauberhaft',['🦄','✨']),('auuuu',['🐺','😢']),('obacht',['🤫','⚠️']),('hab-dich',['🕸','😈']),('hunger',['🤤','🍽']),
  ('umarmung',['🤗']),('schnurren',['😌','😻']),('zuschauen',['🍿']),('zwinkern',['😉'])]),
 ('wolpi','Wolpi','wolpi',[
  ('extrablatt',['📰','📣']),('wer-ist-dran',['⏰','❓']),('wo-bleibst-du',['😒']),('na-endlich',['🙌']),('bin-unterwegs',['🏃']),
  ('guten-morgen',['☕','🥱']),('brotzeit',['🥨']),('glueckwunsch',['🎉']),('sauber',['👌','😉']),('ja-mei',['🤷']),('zefix',['😡','🤬']),
  ('ich-wars-nicht',['😇']),('bussi',['😘']),('pfiat-di',['👋']),
  # ohne Text
  ('lachen',['😂']),('weinen',['😭']),('verliebt',['😍']),('schlafen',['😴']),('verstecken',['🙈']),('feiern',['🥳','🍺']),('denken',['🤔']),('aufgeben',['🏳','😩']),
  # 12/2026, Wunschliste des Bots (Anlässe in sticker.mjs) – mit Text
  ('oh-mei',['🤦']),('gut-gespielt',['👏']),('servus',['👋','😀']),('hae',['❓','😕']),('guad-nacht',['🌙','😴']),
  ('des-ging-schnell',['⏱','💨']),('ausdauer',['🧓','💪']),('auf-gehts',['📯','👉']),('eilmeldung',['📯','📰']),('schublade-klemmt',['🗄','😖']),
  ('gern-gschehn',['🙇','😊']),('zu-diensten',['🫡']),('bin-still',['🤐','🤫']),('prost',['🍻'])]),
]
if len(sys.argv)>1 and sys.argv[1]=='uebersicht':
    from PIL import Image
    for kurz,titel,ordner,liste in SETS:
        sp,c=6,330; bog=Image.new('RGB',(sp*c,((len(liste)+sp-1)//sp)*c),(24,34,45))   # dunkler Chat-Hintergrund
        for i,(n,_) in enumerate(liste):
            im=Image.open(os.path.join(P,ordner,n+'.png')); im.thumbnail((300,300),Image.LANCZOS)
            bog.paste(im,((i%sp)*c+(c-im.width)//2,(i//sp)*c+(c-im.height)//2),im)
        z=os.path.join(P,ordner,'uebersicht.jpg'); bog.save(z,quality=88); print(os.path.normpath(z),len(liste))
    sys.exit(0)
import requests
T=os.environ.get('TELEGRAM_BOT_TOKEN') or sys.exit('TELEGRAM_BOT_TOKEN fehlt')
API='https://api.telegram.org/bot%s/'%T
def roh(m,**kw): return requests.post(API+m,timeout=180,**kw).json()
def ruf(m,**kw):
    r=roh(m,**kw)
    if not r.get('ok'): sys.exit('%s: %s'%(m,r.get('description')))
    return r['result']
def eintrag(ordner,n,e,i):
    return {'sticker':'attach://s%d'%i,'format':'static','emoji_list':e},('s%d'%i,(n+'.png',open(os.path.join(P,ordner,n+'.png'),'rb'),'image/png'))
ich=ruf('getMe'); print('Bot:',ich['username'])
stand=[]
for kurz,titel,ordner,liste in SETS:
    name=kurz+'_by_'+ich['username']
    fehlt=[n for n,_ in liste if not os.path.exists(os.path.join(P,ordner,n+'.png'))]
    if fehlt: sys.exit('Dateien fehlen in promo/sticker/%s: %s'%(ordner,', '.join(fehlt)))
    r=roh('getStickerSet',data={'name':name}); da=len(r['result']['stickers']) if r.get('ok') else None
    print('%-45s %s, Liste: %d'%(name,'fehlt bei Telegram' if da is None else 'bei Telegram: %d'%da,len(liste)))
    if da is not None and da>len(liste): sys.exit('Bei Telegram liegen mehr Sticker als in der Liste – von Hand klären.')
    stand.append((name,titel,ordner,liste,da))
if len(sys.argv)<2 or sys.argv[1]!='abgleichen': sys.exit(0)
uid=os.environ.get('TELEGRAM_OWNER_ID')
if not uid:
    leute={}
    for u in ruf('getUpdates'):
        f=(u.get('message') or {}).get('from')
        if f and not f.get('is_bot'): leute[f['id']]=1
    if len(leute)!=1: sys.exit('Besitzer nicht eindeutig: %d Personen haben dem Bot zuletzt geschrieben (genau eine muss es sein).'%len(leute))
    uid=list(leute)[0]
for name,titel,ordner,liste,da in stand:
    if da is None:
        # neues Set: bis zu 50 Sticker in einem Aufruf, der Rest wird unten angehängt
        st=[];files={}
        for i,(n,e) in enumerate(liste[:50]):
            s,(k,f)=eintrag(ordner,n,e,i); st.append(s); files[k]=f
        ruf('createNewStickerSet',data={'user_id':uid,'name':name,'title':titel,'stickers':json.dumps(st)},files=files)
        da=len(st); print('angelegt:',name,da)
    for n,e in liste[da:]:
        s,(k,f)=eintrag(ordner,n,e,0)
        ruf('addStickerToSet',data={'user_id':uid,'name':name,'sticker':json.dumps(s)},files={k:f}); print('  +',n)
    print('https://t.me/addstickers/'+name)
