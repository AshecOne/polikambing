"""Suara kambing: embikan dari rekaman, bunyi pijakan dan nadanya dibuat di sini.
   python3 alat/gunung/suara.py [folder hasil]        perlu numpy, scipy, ffmpeg

Rekaman (kambing-kinoton.mp3): "Single Goat Bleating 2x" oleh Kinoton, https://freesound.org/s/581240/, CC0 (bebas dipakai).
Pijakan: dua kuku yang mendarat berurutan, bunyinya menurut bahan yang diinjak. Nada: bilah kayu yang naik mengikuti pijakannya (tinggi nada diatur suara.ts)."""
import os, subprocess, sys
import numpy as np
from scipy import signal

SR = 44100; acak = np.random.default_rng(7)
SINI = os.path.dirname(os.path.abspath(__file__)); HASIL = sys.argv[1] if len(sys.argv) > 1 else f'{SINI}/../../src/gunung/aset'
def simpan(nama, y, puncak):
    y = y / np.max(np.abs(y)) * puncak; n = int(.004 * SR); y[-n:] *= np.linspace(1, 0, n)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f'{HASIL}/{nama}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
    print(f'{nama}.mp3', f'{len(y) / SR:.2f} dtk', os.path.getsize(f'{HASIL}/{nama}.mp3'), 'bita')

# ── Embikan ─────────────────────────────────────────────────────────────
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SINI}/kambing-kinoton.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
x = signal.sosfiltfilt(signal.butter(2, 90, 'highpass', fs=SR, output='sos'), x)
for nama, a, b in (('mbek1', 2.06, 3.02), ('mbek2', .36, 1.22)):
    y = x[int(a * SR):int(b * SR)].copy(); m, k = int(.015 * SR), int(.09 * SR)
    y[:m] *= np.linspace(0, 1, m); y[-k:] *= np.linspace(1, 0, k) ** 2; simpan(nama, y, .85)

# ── Pijakan ─────────────────────────────────────────────────────────────
def t(d): return np.arange(int(d * SR)) / SR
def desis(d, lo, hi, tau):   # bising yang disaring, lalu meluruh
    w = t(d); return signal.sosfilt(signal.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), acak.standard_normal(len(w))) * np.exp(-w / tau)
def dum(d, f0, f1, tau):     # pukulan yang nadanya turun
    w = t(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-w / .018)) / SR) * np.exp(-w / tau)
def bilah(d, f, ragam):      # benda padat yang berdenting: (kelipatan, keras, luruh)
    w = t(d); return sum(k * np.sin(2 * np.pi * f * r * w) * np.exp(-w / tau) for r, k, tau in ragam)
def rata(y): return y / np.max(np.abs(y))
D = .22
def rumput(s): return .9 * rata(dum(D, 150 * s, 62 * s, .045)) + .38 * rata(desis(D, 900, 5200, .035))
def kertas(s): return .75 * rata(dum(D, 260 * s, 120 * s, .035)) + .5 * rata(desis(D, 500, 2600, .022)) + .25 * rata(desis(D, 3500, 9000, .012))
def balok(s): return .9 * rata(bilah(D, 540 * s, ((1, 1, .045), (2.57, .5, .022), (4.9, .22, .010)))) + .35 * rata(dum(D, 210 * s, 110 * s, .04)) + .2 * rata(desis(D, 1500, 7000, .006))
def salju(s):
    w = t(D); butir = np.zeros(len(w)); i = (acak.random(70) ** 1.6 * .12 * SR).astype(int); butir[i] = acak.uniform(-1, 1, 70)   # butir es yang patah satu per satu
    return .55 * rata(dum(D, 120 * s, 60 * s, .05)) + .8 * rata(signal.sosfilt(signal.butter(2, [1400, 6500], 'bandpass', fs=SR, output='sos'), butir + .12 * acak.standard_normal(len(w)) * np.exp(-w / .05)))
for f in (rumput, kertas, balok, salju):
    y = np.zeros(int(.30 * SR))
    for mulai, keras, s in ((0, 1, 1), (.052, .72, 1.12)): i = int(mulai * SR); z = f(s); y[i:i + len(z)] += keras * z   # kaki belakang menyusul
    m = int(.0015 * SR); y[:m] *= np.linspace(0, 1, m); y *= np.minimum(1, np.linspace(1, 0, len(y)) * 5); simpan(f.__name__, y, .8)

# ── Nada: marimba kecil di do (C5) ──────────────────────────────────────
y = bilah(.7, 523.25, ((1, 1, .16), (3.93, .28, .045), (9.2, .06, .015))); m = int(.002 * SR); y[:m] *= np.linspace(0, 1, m); y *= np.minimum(1, np.linspace(1, 0, len(y)) * 4); simpan('nada', y, .8)
