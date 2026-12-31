#!/bin/zsh
# After changing a size: tools/build.sh <id> [<id> ...]   or   tools/build.sh all
# Rebuilds the machine, the reef scene that contains it, the web files and the review page, then checks everything.
cd "$(dirname "$0")/.." || exit 1
ids=("$@"); [[ "$1" == all || -z "$1" ]] && ids=(canister-hw303b skimmer-rdc250 dosing-mcd3 wavemaker-jvp102 uv-h36)
log=$(mktemp -d)
for id in $ids; do f="assemblies/${id//-/_}.py"; [[ -f $f ]] || { echo "No model called $id"; exit 1; }; tools/blender.sh $f -- export > "$log/$id" 2>&1 & done
tools/blender.sh scenes/reef_cutaway.py -- export > "$log/reef-cutaway" 2>&1 & wait
grep -h -E "EXPORTED|INSIDE OUT|Error|error:" $log/*; for id in $ids reef-cutaway; do grep -q EXPORTED "$log/$id" || { echo "FAILED: $id"; tail -5 "$log/$id"; exit 1; }; done; rm -rf "$log"
node tools/pack.mjs $ids reef-cutaway | grep PACKED && node bench/build-gallery.mjs && node tools/check.mjs
