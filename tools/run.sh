#!/bin/sh
# Rebuilds all models. Usage: BLENDER=/path/to/blender tools/run.sh
cd "$(dirname "$0")/.."
"$BLENDER" -b --python-exit-code 1 -P tools/characters.py -- models/characters.glb 2>&1 | grep -E "CHAR|Error|line|Traceback" &
[ -f tools/props.py ] && "$BLENDER" -b --python-exit-code 1 -P tools/props.py -- models/props.glb 2>&1 | grep -E "PROP|Error|line|Traceback" &
wait
ls -la models
