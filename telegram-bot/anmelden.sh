#!/bin/sh
# Meldet die Adresse des Bot-Workers bei Telegram an (Webhook) – einmal nötig, und wieder nach einem neuen Bot-Schlüssel.
# Braucht TELEGRAM_BOT_TOKEN in der Umgebung. Das Kennwort, das Telegram dann bei jedem Aufruf mitschickt, entsteht aus dem
# Schlüssel (wie hakenGeheimnis in worker.mjs). Aufruf: telegram-bot/anmelden.sh [adresse]
set -e
[ -n "$TELEGRAM_BOT_TOKEN" ] || { echo "TELEGRAM_BOT_TOKEN fehlt"; exit 1; }
URL="${1:-https://heroes-of-chiemgau-bot.heroes-of-chiemgau.workers.dev}/tg"
G=$(printf 'wolpi-haken:%s' "$TELEGRAM_BOT_TOKEN" | sha256sum | cut -d' ' -f1)
curl -s "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" --data-urlencode "url=$URL" --data-urlencode "secret_token=$G" \
  --data-urlencode 'allowed_updates=["message","callback_query"]' | sed "s/$TELEGRAM_BOT_TOKEN/***/g"; echo
curl -s "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setMyCommands" -H 'content-type: application/json' \
  -d '{"commands":[{"command":"analyse","description":"Bericht zur letzten beendeten Partie (online, kampagne, tutorial, solo)"},{"command":"stand","description":"Was gerade läuft: wer ist am Zug, offene Partien"},{"command":"gespielt","description":"Wer hat gespielt? (gestern, heute, diese woche, gestern nach 20 uhr)"},{"command":"neues","description":"Was zuletzt neu ins Spiel kam"},{"command":"chiemgaubote","description":"an oder aus: Wolpi meldet in dieser Gruppe von selbst (nur Admins)"},{"command":"hilfe","description":"Was Wolpi kann"}]}' | sed "s/$TELEGRAM_BOT_TOKEN/***/g"; echo
