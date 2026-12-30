#!/bin/sh
# Rebuilds all models. Usage: BLENDER=/path/to/blender tools/run.sh   or, with the "bpy" Python package: PYTHON=/path/to/python tools/run.sh
cd "$(dirname "$0")/.."
run() { if [ -n "$BLENDER" ]; then "$BLENDER" -b --python-exit-code 1 -P "$@"; else "${PYTHON:-python3}" "$@"; fi; }
run tools/people.py -- models/characters.glb 2>&1 | grep -E "CHAR|Error|line|Traceback" &
run tools/kuru.py -- models/war.glb 2>&1 | grep -E "Error|line|Traceback" &
run tools/hastina.py -- models/props.glb 2>&1 | grep -E "PROP|Error|line|Traceback" &
wait
ls -la models
