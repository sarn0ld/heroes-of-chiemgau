#!/bin/sh
# Meldet Helges Worker bei Telegram an (Webhook) und setzt die Befehlsliste – einmal nötig, und wieder nach einem neuen Bot-Schlüssel.
# Braucht TELEGRAM_BOT_TOKEN (Helges Schlüssel, nicht Wolpis!) in der Umgebung. Aufruf: helge-bot/anmelden.sh [adresse]
set -e
[ -n "$TELEGRAM_BOT_TOKEN" ] || { echo "TELEGRAM_BOT_TOKEN fehlt"; exit 1; }
URL="${1:-https://heroes-of-chiemgau-helge.heroes-of-chiemgau.workers.dev}/tg"
G=$(printf 'helge-haken:%s' "$TELEGRAM_BOT_TOKEN" | sha256sum | cut -d' ' -f1)
curl -s "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" --data-urlencode "url=$URL" --data-urlencode "secret_token=$G" \
  --data-urlencode 'allowed_updates=["message"]' | sed "s/$TELEGRAM_BOT_TOKEN/***/g"; echo
curl -s "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setMyCommands" -H 'content-type: application/json' \
  -d '{"commands":[{"command":"helge","description":"Frag Helge etwas zum Spiel"},{"command":"hilfe","description":"Wer ist Helge?"}]}' | sed "s/$TELEGRAM_BOT_TOKEN/***/g"; echo
