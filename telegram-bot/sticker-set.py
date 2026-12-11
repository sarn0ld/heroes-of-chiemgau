#!/usr/bin/env python3
# Legt aus promo/sticker/*.png ein Telegram-Sticker-Set an (alle Sticker in einem Aufruf, Bot-Schnittstelle createNewStickerSet).
# Braucht: Umgebungsvariable TELEGRAM_BOT_TOKEN (Bot von @BotFather, nie ins Repo oder in den Chat);
#          der Besitzer des Sets muss dem Bot vorher „Start“ geschickt haben (daran wird er erkannt).
# Aufruf:  python3 telegram-bot/sticker-set.py                 nur prüfen: Bot erreichbar? Wer hat ihm geschrieben?
#          python3 telegram-bot/sticker-set.py anlegen [setname] [titel]
# Ergebnis: Link https://t.me/addstickers/<setname>_by_<botname>
import os,sys,json,requests
T=os.environ.get('TELEGRAM_BOT_TOKEN') or sys.exit('TELEGRAM_BOT_TOKEN fehlt')
API='https://api.telegram.org/bot%s/'%T
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','promo','sticker')
# Reihenfolge im Set und Emojis je Sticker (darüber findet man ihn in Telegram)
EMO=[('du-bist-dran',['👉','⏳']),('bin-am-zug',['📱']),('passt',['👍']),('oh-mei',['🤦']),('i-seh-di',['👀']),('attacke',['⚔️']),('laeuft',['😎']),
     ('gut-gespielt',['👏']),('revanche',['😤']),('aua',['🤕']),('hehe',['😏']),('danke',['🙏']),('servus',['👋']),('prost',['🍻']),('gute-nacht',['😴'])]
def ruf(m,**kw):
    r=requests.post(API+m,timeout=120,**kw).json()
    if not r.get('ok'): sys.exit('%s: %s'%(m,r.get('description')))
    return r['result']
ich=ruf('getMe'); print('Bot:',ich['username'])
ups=ruf('getUpdates'); leute={}
for u in ups:
    f=(u.get('message') or {}).get('from')
    if f and not f.get('is_bot'): leute[f['id']]=f.get('first_name','')
print('Wer hat dem Bot geschrieben:',len(leute))
if len(sys.argv)<2 or sys.argv[1]!='anlegen': sys.exit(0)
if len(leute)!=1: sys.exit('Besitzer nicht eindeutig (genau eine Person muss dem Bot /start geschickt haben)')
uid=list(leute)[0]
name=(sys.argv[2] if len(sys.argv)>2 else 'heroes_of_chiemgau')+'_by_'+ich['username']
titel=sys.argv[3] if len(sys.argv)>3 else 'Heroes of Chiemgau'
st=[];files={}
for i,(n,e) in enumerate(EMO):
    files['s%d'%i]=(n+'.png',open(os.path.join(D,n+'.png'),'rb'),'image/png')
    st.append({'sticker':'attach://s%d'%i,'format':'static','emoji_list':e})
ruf('createNewStickerSet',data={'user_id':uid,'name':name,'title':titel,'stickers':json.dumps(st)},files=files)
print('Fertig: https://t.me/addstickers/'+name)
