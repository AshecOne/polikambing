#!/bin/bash
# Bangun ulang aset 3D dari skrip Blender-nya, lalu simpan ke src/gunung/aset.
#   bash alat/gunung/bangun.sh            kambing, kedua zona, dan gambar diam (sekitar satu menit dengan GPU)
#   bash alat/gunung/bangun.sh contoh     gambar tiap layar di HP dan laptop saja, tanpa mengubah aset (10 detik)
#   bash alat/gunung/bangun.sh gambar     gambar diam dan bahan pratinjau link saja
# Perlu: blender 3.0 ke atas, python3 dengan Pillow, node. Alat lainnya dipasang sekali ke ~/.cache/polikambing-gunung.
set -euo pipefail
cd "$(dirname "$0")"; A=../../src/gunung/aset; C=~/.cache/polikambing-gunung; M=$C/mentah; mkdir -p "$M" "$C/rt"; chmod 700 "$C/rt"
[ -d "$C/node_modules/meshoptimizer" ] || npm i --silent --prefix "$C" @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer
[ -x "$C/venv/bin/python" ] || { python3 -m venv --system-site-packages "$C/venv"; "$C/venv/bin/pip" -q install fonttools brotli skia-pathops pillow; }
"$C/venv/bin/python" - "$C/huruf.ttf" <<'P'
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont, OverlapMode
f = TTFont('../../node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2'); f.flavor = None
instantiateVariableFont(f, {'wght': 850, 'wdth': 85}, overlap=OverlapMode.REMOVE).save(sys.argv[1])
P
# XDG_RUNTIME_DIR sendiri: Blender memindai folder jaringan (gvfs) di sana dan bisa menggantung kalau ada yang tidak menjawab
bl() { XDG_RUNTIME_DIR="$C/rt" blender -b -P "$@" < /dev/null 2>&1 | grep -E "Error:|Traceback|^Jadi" || true; }
bl kambing.py -- "$M/kambing.glb" "$M"
G=(gunung.py -- "$M" "$C/huruf.ttf" "$M/kambing.glb")
if [ "${1:-}" = contoh ]; then bl "${G[@]}" contoh; exit; fi
bl "${G[@]}" gambar &
if [ "${1:-}" != gambar ]; then bl "${G[@]}" jadi utama & bl "${G[@]}" jadi tentang & fi
wait
"$C/venv/bin/python" - "$M" "$A" "${1:-}" <<'P'
import sys
from PIL import Image
m, a, cara = sys.argv[1:]
if cara != 'gambar':
    for z in ('utama', 'tentang'): Image.open(f'{m}/cahaya-{z}.png').convert('RGB').save(f'{a}/cahaya-{z}.webp', quality=84, method=6)
d = Image.open(f'{m}/diam.png'); d.resize((800, round(800 * d.height / d.width)), Image.LANCZOS).save(f'{a}/diam.webp', quality=82, method=6)
for n in ('pratinjau', 'fitur'): Image.open(f'{m}/{n}.png').save(f'{n}.webp', quality=88, method=6)
P
[ "${1:-}" = gambar ] || node padat.mjs "$C" "$M" "$A" 2> /dev/null | grep KB
