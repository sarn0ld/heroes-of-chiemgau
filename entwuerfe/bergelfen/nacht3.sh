#!/bin/bash
# Dritte Runde: erst ein Versuch (hk5_lina); ist Codex gesperrt, alle 15 Minuten neu (höchstens 6-mal). Dann alle Aufträge in Dreiergruppen, nach jeder Gruppe sichern.
# Diese Datei nicht ändern, solange sie läuft.
H=/tmp/claude-0/s/433661026353/scratchpad/codex; R=/home/user/heroes-of-chiemgau
lauf() { local n="$1" z; z=$(grep -m1 "^$n " "$H/vorlagen3.txt"); [ -z "$z" ] && { echo "unbekannt: $n"; return; }
  if grep -q "generated_images.*png" "$H/logs/$n.log" 2>/dev/null && [ "$n" != "oe6_elf" ] && [ "$n" != "oe7_elf" ] && [ "$n" != "oe8_elf" ]; then echo "schon fertig: $n"; return; fi
  set -- $z; shift 2; "$H/los.sh" "$n" "$H/auftraege/$n.txt" "$@"; }
gesperrt() { grep -qE "spend cap|usage_limit_reached|usage limit" "$H/logs/$1.log" 2>/dev/null && ! grep -q "generated_images.*png" "$H/logs/$1.log"; }
sichern() { python3 "$H/sammeln.py" > "$H/logs/_sammeln.txt" 2>&1; tail -1 "$H/logs/_sammeln.txt"
  (cd "$R" && git add -A entwuerfe && git commit -q -m "Entwürfe Bergelfen: dritte Runde – $1

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01MW3DW7reyScdBix98WMZoE" && git push -q origin claude/zealous-brahmagupta-tzev4o) > /dev/null 2>&1 && echo "gesichert: $1"; }
for v in 1 2 3 4 5 6; do
  echo "$(date -u +%T) Versuch $v (hk5_lina)"; lauf hk5_lina
  if grep -q "generated_images.*png" "$H/logs/hk5_lina.log"; then echo "$(date -u +%T) Codex malt"; break; fi
  [ "$v" = "6" ] && { echo "$(date -u +%T) weiter gesperrt – nichts gemalt"; exit 3; }
  sleep 900
done
STOP=0
runde() { [ "$STOP" = "1" ] && return; local n; for n in "$@"; do lauf "$n" & done; wait
  for n in "$@"; do if gesperrt "$n"; then STOP=1; echo "$(date -u +%T) GRENZE bei $n – danach nichts mehr gestartet"; fi; done
  sichern "$*"; echo "$(date -u +%T) Runde fertig: $*"; }
runde hk6_zuzanne hk7_fenja hk8_tobis_mutter
runde eu11_eulenreiterin ok1_koenig ok2_koenig
runde ok3_koenig gc1_natur gc2_natur
runde gc3_natur oe6_elf oe7_elf
runde oe8_elf
echo "$(date -u +%T) dritte Runde zu Ende (STOP=$STOP)"
