#!/bin/zsh
# Runs Blender headless, but never more than MAX at once (this project is built on an 8 GB machine).
# usage: models/tools/blender.sh script.py [-- args]
MAX=${RFM_BLENDER_SLOTS:-2}
BIN=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
LOCKS=${TMPDIR:-/tmp}/rfm-blender-slots; mkdir -p "$LOCKS"
slot=""
while [[ -z "$slot" ]]; do
  for i in $(seq 1 $MAX); do
    d="$LOCKS/$i"
    if mkdir "$d" 2>/dev/null; then echo $$ > "$d/pid"; slot="$d"; break; fi
    p=$(cat "$d/pid" 2>/dev/null)
    # a slot whose owner has gone is stale: free it
    if [[ -n "$p" ]] && ! kill -0 "$p" 2>/dev/null; then rm -f "$d/pid"; rmdir "$d" 2>/dev/null; fi
  done
  [[ -z "$slot" ]] && sleep 0.4
done
trap 'rm -f "$slot/pid"; rmdir "$slot" 2>/dev/null' EXIT INT TERM
"$BIN" -b --factory-startup --python-exit-code 1 -P "$@" 2>&1 | grep -v -E '^(Blender [0-9]|Read prefs|$)|Fra:|^Saved:|Time: 00|\| (INFO|Draco)'
exit ${pipestatus[1]}
