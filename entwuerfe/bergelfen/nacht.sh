#!/bin/bash
# Nachtlauf (Wunsch des Spielers): ab START (UTC, 02:45 = 03:45 Uhr) jede volle Minute versuchen, bis Codex wieder malt oder SCHLUSS (03:00 = 04:00 Uhr)
# erreicht ist; danach alle Aufträge in Dreiergruppen. Nach jeder Gruppe: einsammeln, committen, pushen. Meldet Codex die Ausgabengrenze, wird nichts mehr gestartet.
# Diese Datei nicht ändern, solange sie läuft.
H=/tmp/claude-0/s/433661026353/scratchpad/codex; R=/home/user/heroes-of-chiemgau
START=${START:-024500}; SCHLUSS=${SCHLUSS:-030000}; NURPROBE=${NURPROBE:-0}
cat "$H/vorlagen.txt" "$H/vorlagen-heldinnen.txt" > "$H/vorlagen-alle.txt"
lauf() { local n="$1" z s f; z=$(grep -m1 "^$n " "$H/vorlagen-alle.txt"); [ -z "$z" ] && { echo "unbekannt: $n"; return; }
  set -- $z; s="$2"; shift 2
  for f in "$@"; do case "$f" in gen-*) [ -f "$H/refs/$f" ] || { echo "übersprungen (Vorlage fehlt): $n"; return; };; esac; done
  if [ "$s" = "SUCHE" ]; then SUCHE=1 "$H/los.sh" "$n" "$H/auftraege/$n.txt" "$@"; else "$H/los.sh" "$n" "$H/auftraege/$n.txt" "$@"; fi; }
gesperrt() { grep -qE "spend cap|usage_limit_reached|usage limit" "$H/logs/$1.log" 2>/dev/null && ! grep -q "generated_images.*png" "$H/logs/$1.log"; }
sichern() { python3 "$H/sammeln.py" > "$H/logs/_sammeln.txt" 2>&1; tail -1 "$H/logs/_sammeln.txt"
  (cd "$R" && git add -A entwuerfe && git commit -q -m "Entwürfe Bergelfen: Nachtlauf – $1

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01MW3DW7reyScdBix98WMZoE" && git push -q origin claude/zealous-brahmagupta-tzev4o) > /dev/null 2>&1 && echo "gesichert: $1"; }
while [ "$(date -u +%H%M%S)" \< "$START" ]; do sleep 5; done
while :; do
  echo "$(date -u +%T) Versuch (hk1_laura)"; lauf hk1_laura
  if grep -q "generated_images.*png" "$H/logs/hk1_laura.log"; then echo "$(date -u +%T) Codex malt wieder"; break; fi
  grep -oE "spend cap|usage_limit_reached" "$H/logs/hk1_laura.log" | sort -u | tr '\n' ' '
  if [ "$(date -u +%H%M%S)" \> "$SCHLUSS" ] || [ "$(date -u +%H%M%S)" = "$SCHLUSS" ]; then echo "$(date -u +%T) bis $SCHLUSS UTC keine Freigabe – nichts gemalt"; exit 3; fi
  sleep $((60 - 10#$(date -u +%S)))
done
[ "$NURPROBE" = "1" ] && exit 0
STOP=0
runde() { [ "$STOP" = "1" ] && return; local n; for n in "$@"; do lauf "$n" & done; wait
  for n in "$@"; do if gesperrt "$n"; then STOP=1; echo "$(date -u +%T) GRENZE bei $n – danach nichts mehr gestartet"; fi; done
  sichern "$*"; echo "$(date -u +%T) Runde fertig: $*"; }
runde hk2_lina hk3_loni hk4_zuzanne
runde hl6_fenja zw_watschn eu1_silberdistel
runde eu2_raben eu3_reiter_wetter eu4_schuetzin
runde on_berchtesgaden on_hallein on_bischofswiesen
runde on_marktschellenberg on_schoene_au on_zauberwald
python3 - <<'PY'
from PIL import Image
import os
E='/home/user/heroes-of-chiemgau/entwuerfe/bergelfen/orte/'; Z='/tmp/claude-0/s/433661026353/scratchpad/codex/refs/'
for k in ['berchtesgaden','hallein','bischofswiesen','marktschellenberg','schoene_au','zauberwald']:
    q=E+k+'_koenig.webp'
    if os.path.exists(q): Image.open(q).convert('RGBA').save(Z+'gen-'+k+'_koenig.png'); print('Vorlage für die Fassungen:',k)
PY
runde ov_berchtesgaden ov_hallein ov_bischofswiesen
runde ov_marktschellenberg ov_schoene_au ov_zauberwald
runde eu5_neu_flug eu6_neu_klingen eu7_neu_tiere
runde oe1_elf oe2_elf oe3_elf
runde oe4_elf oe5_elf oe6_elf
runde oe7_elf oe8_elf eu8_auf1
runde eu9_auf2 eu10_auf3 gb1_hell
runde gb2_hell gb3_hell
echo "$(date -u +%T) Nachtlauf zu Ende (STOP=$STOP)"
