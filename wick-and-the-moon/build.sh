#!/bin/sh
# Rebuild the film. LIB = the Lemo-Opuscar library (its core/ tools render and mux).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); export LIB=${LIB:-$HOME/lemo-opuscar}
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
mkdir -p "$HERE/out"; cd "$LIB"
.venv/bin/python core/audio/sampler.py --need "$HERE/score.py"
node core/render/events.mjs "$HERE"
.venv/bin/python "$HERE/score.py"; .venv/bin/python "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/wick-and-the-moon.mp4" 24 3
