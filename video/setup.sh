#!/usr/bin/env bash
# One-time setup for the Shorts pipeline: Python packages, the voice model and the site's fonts.
# Needs Python 3.13, ffmpeg and `npm ci`. Everything lands in video/.cache, which git ignores.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .cache
[ -x .cache/venv/bin/python ] || python3.13 -m venv .cache/venv
.cache/venv/bin/pip install -q -r requirements.txt
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
get() { # name sha256
  if ! echo "$2  .cache/$1" | sha256sum -c --status 2>/dev/null; then
    curl -fL --retry 3 -o ".cache/$1.part" "$base/$1"
    echo "$2  .cache/$1.part" | sha256sum -c --status || { echo "$1: the download doesn't match its checksum" >&2; exit 1; }
    mv ".cache/$1.part" ".cache/$1"
  fi
}
get kokoro-v1.0.onnx 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5
get voices-v1.0.bin bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d
.cache/venv/bin/python - <<'P'
from fontTools.ttLib import TTFont
for out, src in (('regular', 'next-latin-400'), ('bold', 'next-latin-700'), ('mono', 'mono-latin-600')):
    f = TTFont(f'../src/app/og/fonts/atkinson-hyperlegible-{src}-normal.woff'); f.flavor = None; f.save(f'.cache/{out}.ttf')
P
echo "Ready. Next: video/.cache/venv/bin/python video/make.py archimate-in-60-seconds --stills"
