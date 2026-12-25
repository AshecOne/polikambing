#!/usr/bin/env bash
# Siapkan semua kebutuhan untuk mengubah materi Jerman ke folder .korpus/ (tidak masuk git, ±1,5 GB).
# Pakai: bash jerman/alat/siapkan.sh            aman diulang: yang sudah ada dilewati
#        bash jerman/alat/siapkan.sh korpus     hanya korpus untuk verify.py dan c.py
#        bash jerman/alat/siapkan.sh suara      hanya suara, pengenal suara, dan paket Python
# Perlu: bash, curl, bzip2, gzip, python3 (3.9 atau lebih baru), dan ffmpeg untuk suara.
set -euo pipefail
R=$(cd "$(dirname "$0")/../.." && pwd); K=$R/.korpus; D=$K/dl; ALAT=$R/jerman/alat
bagian=${1:-semua}
mkdir -p "$D/tatoeba" "$D/dwds" "$K/suara" "$K/pages"
perlu() { command -v "$1" >/dev/null || { echo "Belum ada: $1. Pasang dulu, lalu jalankan lagi." >&2; exit 1; }; }
for x in curl python3; do perlu $x; done
# ambil <url> <berkas>: unduh ke berkas sementara dulu, supaya unduhan yang putus tidak dianggap selesai
ambil() { [ -s "$2" ] && return 0; echo "unduh $(basename "$2")"; curl -fsSL --retry 3 -A 'Mozilla/5.0 (compatible; content-fetch)' -o "$2.sebagian" "$1"; mv "$2.sebagian" "$2"; }

korpus() {
  perlu bzip2; perlu gzip
  # Tatoeba (CC BY 2.0 FR): kalimat Jerman, penutur aslinya, dan terjemahan Inggris/Indonesia
  local T=https://downloads.tatoeba.org/exports/per_language x
  for x in deu/deu_sentences_detailed deu/deu_user_languages deu/deu-eng_links deu/deu-ind_links eng/eng_sentences ind/ind_sentences; do
    [ -s "$D/tatoeba/$(basename $x).tsv" ] && continue
    ambil "$T/$x.tsv.bz2" "$D/tatoeba/$(basename $x).tsv.bz2"; bunzip2 -f "$D/tatoeba/$(basename $x).tsv.bz2"
  done
  # Daftar kata ujian Goethe A1 sampai B1 di DWDS
  for x in A1 A2 B1; do ambil "https://www.dwds.de/api/lemma/goethe/$x.csv" "$D/dwds/$x.csv"; done
  # Wiktionary Jerman (CC BY-SA) olahan kaikki.org: 310 MB terkompresi, disaring sambil mengalir, tidak disimpan mentah
  if [ ! -e "$K/.wikt-selesai" ]; then
    echo 'saring Wiktionary (beberapa menit)'
    curl -fsSL --retry 3 -A 'Mozilla/5.0 (compatible; content-fetch)' https://kaikki.org/dictionary/downloads/de/de-extract.jsonl.gz | gzip -dc | python3 -I "$ALAT/corpus/parse_wikt.py" "$K/corpus.db"
    touch "$K/.wikt-selesai"; rm -f "$K/.kalimat-selesai"
  fi
  if [ ! -e "$K/.kalimat-selesai" ]; then python3 -I "$ALAT/corpus/build_sent.py" "$K"; touch "$K/.kalimat-selesai"; fi
}

suara() {
  perlu ffmpeg
  [ -x "$K/venv/bin/python" ] || python3 -m venv "$K/venv"
  "$K/venv/bin/python" -c 'import piper_tts, faster_whisper, numpy' 2>/dev/null || "$K/venv/bin/pip" install -q --disable-pip-version-check piper-tts==1.9.2 faster-whisper==1.2.1 requests numpy
  # Suara Piper. Lisensi data latihnya ada di MODEL_CARD yang ikut diunduh.
  local H=https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE x v m
  for x in thorsten/medium kerstin/medium; do
    v=${x%/*}; m=${x#*/}
    ambil "$H/$x/de_DE-$v-$m.onnx" "$K/suara/de_DE-$v-$m.onnx"
    ambil "$H/$x/de_DE-$v-$m.onnx.json" "$K/suara/de_DE-$v-$m.onnx.json"
    ambil "$H/$x/MODEL_CARD" "$K/suara/de_DE-$v-$m.MODEL_CARD"
  done
  # Pengenal suara untuk memeriksa kejelasan klip (Whisper small, ±480 MB)
  "$K/venv/bin/python" -c "from faster_whisper import WhisperModel;WhisperModel('small',device='cpu',compute_type='int8',download_root='$K/whisper')"
}

case $bagian in
  korpus) korpus ;;
  suara) suara ;;
  semua) korpus; suara ;;
  *) echo "Bagian tidak dikenal: $bagian (pakai: korpus atau suara)" >&2; exit 1 ;;
esac
echo "Siap: $K"
