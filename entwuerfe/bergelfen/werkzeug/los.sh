#!/bin/bash
# Einen Bildauftrag an Codex schicken: los.sh <name> <auftragsdatei> <vorlage.png>...   (SUCHE=1: Codex darf im Netz suchen)
# Protokoll: logs/<name>.log – Codex nennt die PNG-Pfade am Ende im Format NAME: PFAD.
H=/tmp/claude-0/s/433661026353/scratchpad/codex
n="$1"; a="$2"; shift 2
img=(); for f in "$@"; do [ -f "$H/refs/$f" ] && img+=(--image "$H/refs/$f"); done
such=(); [ "$SUCHE" = "1" ] && such=(--search)
cd "$H" && codex "${such[@]}" exec --skip-git-repo-check "${img[@]}" -- "$(cat "$a")" < /dev/null > "$H/logs/$n.log" 2>&1
echo "fertig: $n ($(grep -c 'generated_images.*png' "$H/logs/$n.log") Pfadzeilen)"
