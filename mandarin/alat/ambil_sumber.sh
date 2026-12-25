#!/usr/bin/env bash
# Unduh sumber mentah yang dibutuhkan bangun_data.py ke sumber/ (di luar git).
#
#   mandarin/alat/ambil_sumber.sh            # aman diulang; yang sudah ada dilewati
#   SUMBER=/folder/lain mandarin/alat/ambil_sumber.sh
#   REKAMAN=1 mandarin/alat/ambil_sumber.sh  # juga rekaman Lingua Libre (lama); hanya perlu untuk merakit ulang paket ll-*
#
# Hanya berkas yang dipakai yang diunduh (±250 MB, bukan ±1,5 GB), pada versi yang tetap.
# Rekaman kalimat diambil menurut materi/kalimat-pilihan.json: jalankan lagi setelah menambah kalimat.
# Perlu: git 2.27+, curl, tar, sha256sum, python3, uv (atau python3-venv); ffmpeg untuk target audio.
# Isi unduhan adalah data. Tidak ada skrip di dalamnya yang dijalankan.
set -euo pipefail
ALAT=$(cd "$(dirname "$0")" && pwd)
MATERI=$(dirname "$ALAT")/materi
SB=${SUMBER:-$(dirname "$(dirname "$ALAT")")/sumber}
mkdir -p "$SB"; SB=$(cd "$SB" && pwd)

repo() { # nama, alamat, commit; pola berkas dibaca dari stdin
  local d="$SB/$1" pola; pola=$(cat)
  if [ ! -d "$d/.git" ]; then
    git init -q "$d"; git -C "$d" remote add origin "$2"
  fi
  if ! git -C "$d" cat-file -e "$3^{commit}" 2>/dev/null; then
    git -C "$d" config remote.origin.promisor true
    git -C "$d" config remote.origin.partialclonefilter blob:none
    git -C "$d" fetch -q --depth 1 --filter=blob:none origin "$3"
  fi
  # klon biasa yang sudah lengkap (dibuat dengan cara lain) dibiarkan
  if [ "$(git -C "$d" rev-parse -q --verify HEAD || true)" != "$3" ] || [ "$(git -C "$d" config core.sparseCheckout || true)" = true ]; then
    printf '%s\n' "$pola" | git -C "$d" sparse-checkout set --no-cone --stdin
    git -C "$d" checkout -q "$3"
  fi
  echo "ok $1"
}
berkas() { # tujuan, alamat, sha256
  local f="$SB/$1"; mkdir -p "$(dirname "$f")"
  if ! echo "$3  $f" | sha256sum -c --status 2>/dev/null; then
    curl -fsSL --retry 3 -o "$f.sebagian" "$2"
    echo "$3  $f.sebagian" | sha256sum -c --status || { echo "sidik berkas tidak cocok: $2" >&2; exit 1; }
    mv "$f.sebagian" "$f"
  fi
  echo "ok $1"
}
goresan() {
  if [ ! -f "$SB/hanzi-writer-data/package/一.json" ]; then
    berkas hanzi-writer-data/paket.tgz https://registry.npmjs.org/hanzi-writer-data/-/hanzi-writer-data-2.0.1.tgz 72baf3d82b114e60d6e40ea05f24d2262a05cd39d544e2f322ba2fceb7beff15
    tar -xzf "$SB/hanzi-writer-data/paket.tgz" -C "$SB/hanzi-writer-data"
  fi
  echo "ok hanzi-writer-data"
}
rekaman() { # rekaman relawan di Wikimedia Commons; servernya hanya mau dilayani pelan, jadi satu berkas tiap 15 detik
  mkdir -p "$SB/commons"
  python3 -I - "$MATERI/rekaman-wiki.json" <<'PY' | while IFS=$'\t' read -r nama alamat; do
import json, sys, urllib.parse
for r in json.load(open(sys.argv[1])): print(r['berkas'], 'https://commons.wikimedia.org/wiki/Special:FilePath/' + urllib.parse.quote(r['berkas']), sep='\t')
PY
    [ -s "$SB/commons/$nama" ] && continue
    curl -fsSL --retry 5 --retry-delay 20 -A 'Mozilla/5.0 (X11; Linux x86_64) audio-lookup/1.0' -o "$SB/commons/$nama.sebagian" "$alamat" </dev/null
    mv "$SB/commons/$nama.sebagian" "$SB/commons/$nama"; sleep 15
  done
  echo "ok commons"
}
pustaka() {
  if [ ! -x "$SB/.venv/bin/python" ]; then
    if command -v uv >/dev/null; then uv venv -q "$SB/.venv"; else python3 -m venv "$SB/.venv"; fi
  fi
  if ! "$SB/.venv/bin/python" -c 'import pypinyin, jieba, fontTools, brotli, numpy' 2>/dev/null; then
    local isi=(pypinyin==0.56.0 jieba==0.42.1 fonttools==4.65.0 brotli==1.2.1 numpy==2.2.6)
    if command -v uv >/dev/null; then uv pip install -q --python "$SB/.venv/bin/python" "${isi[@]}"; else "$SB/.venv/bin/python" -m pip install -q "${isi[@]}"; fi
  fi
  echo "ok .venv"
}

kerja=()
printf '%s\n' /LICENSE /README.md /corpus/README.md /corpus/syllabus2025/syllabus2025_entries.tsv /corpus/hsk30_graded_readers.jsonl /corpus/hsk30_heldout.jsonl |
  repo repo-hsk30 https://github.com/harukicoder/hsk30 90c82a2f77ed8b75c989e613374b207809ea2ae8 & kerja+=($!)
printf '%s\n' /README.md /64k/hsk/ /64k/syllabs/ |
  repo repo-audio-cmn https://github.com/hugolpz/audio-cmn 3b48e380c5eb5d23c1d3d815d52c182a812c81c8 & kerja+=($!)
python3 -I - "$MATERI/kalimat-pilihan.json" <<'PY' |
import json, re, sys
print('/LICENSE', '/ATTRIBUTION.md', '/dist/sentences.json', sep='\n')
for i in sorted({i for _, i in json.load(open(sys.argv[1]))}):
    if re.fullmatch(r'hsk\d-\d+', i): print(f'/dist/audio/{i}.mp3')
PY
  repo repo-sent https://github.com/no7z/hsk-sentences-audio 593509c64a8a052f9f30538ca4c4f5b3a2cef281 & kerja+=($!)
{ berkas mmh/dictionary.txt https://raw.githubusercontent.com/skishore/makemeahanzi/bddc96d41bef78427ed0e034e9f7e31d71fd1b92/dictionary.txt 744bb05d5b0742e9ee35c37791f94d56a173349b3367569e7ca11e510364d203
  # LXGW WenKai Regular 1.311 (di paket ini diberi nama 500)
  berkas wenkai.woff2 https://cdn.jsdelivr.net/npm/@fontsource/lxgw-wenkai@5.3.1/files/lxgw-wenkai-latin-500-normal.woff2 013fa90e3e7c3b30aeb0a5311ef92d9aee0d3def5817bc27c357198796d34306
  goresan; } & kerja+=($!)
if [ -n "${REKAMAN:-}" ]; then rekaman & kerja+=($!); fi
pustaka & kerja+=($!)
gagal=0; for p in "${kerja[@]}"; do wait "$p" || gagal=1; done
[ $gagal = 0 ] || { echo 'Ada unduhan yang gagal; jalankan lagi.' >&2; exit 1; }
du -sh "$SB" | cut -f1
