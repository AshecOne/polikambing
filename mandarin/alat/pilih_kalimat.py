#!/usr/bin/env python3
"""Pilih kalimat contoh untuk kata silabus yang belum punya contoh selevel, dari hsk-sentences-audio.

  sumber/.venv/bin/python mandarin/alat/pilih_kalimat.py [level tertinggi] [aksara terbanyak untuk HSK 5-6] [kosong] > calon.tsv

Dengan `kosong`, hanya kata yang belum punya contoh sama sekali; tanpa itu juga kata yang contohnya baru dari level di atasnya.

Dijalankan setelah `bangun_data.py data`: kata yang masih kosong dibaca dari public/mandarin/data.
Keluarannya satu baris per kalimat: level, id, kata yang dibantu, kalimat, terjemahan Inggris dari sumbernya.
Kalimat yang lolos dibaca satu per satu, diterjemahkan ke materi/kalimat.tsv, dan dicatat di materi/kalimat-pilihan.json.

Aturan memilih: kosakata lain di kalimat itu tidak lebih tinggi dari level katanya, pendek, dan
kalimat yang membantu beberapa kata kosong sekaligus didahulukan. Kalimat yang pernah dibuang
(kolom ketiga kalimat.tsv) tidak ditawarkan lagi.
"""
import collections, json, os, sys
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = os.environ.get('SUMBER', os.path.join(os.path.dirname(AKAR), 'sumber'))
KE = os.path.join(os.path.dirname(AKAR), 'public/mandarin')
sys.path.insert(0, os.path.join(AKAR, 'alat'))
from bangun_data import HAN, datar, jbaca, tsv  # noqa: E402

def utama(batas=6, panjang=99, kosong=False):
    K = [k for l in range(1, 7) for k in jbaca(KE, f'data/l{l}.json')['kata']]
    lvl = {}
    for k in K: lvl[k['h']] = min(k['l'], lvl.get(k['h'], 9))
    asal = jbaca(SB, 'repo-sent/dist/sentences.json')
    dibuang = {r[0] for r in tsv('kalimat.tsv') if len(r) > 2 and r[2].strip()}
    ganda = collections.defaultdict(set)
    for k in K: ganda[k['h']].add(datar(k['p']))
    sudah = {s[1] for s in jbaca(AKAR, 'materi/kalimat-pilihan.json')}
    calon = []
    for s in asal:
        if s['id'] in dibuang or s['id'] in sudah: continue
        w = {}; berat = 0; lv = 1
        for t in s['tokens']:
            h = t['word']
            if not HAN.search(h): continue
            w.setdefault(h, set()).add(datar(t['pinyin']))
            if h in lvl: lv = max(lv, lvl[h])
            else: berat += 1; lv = max([lv] + [lvl.get(c, 7) for c in h] if len(h) < 4 else [lv, 6])
        calon.append(dict(id=s['id'], w=w, l=lv, asing=berat, n=sum(1 for c in s['chinese'] if HAN.match(c)), zh=s['chinese'], en=s['translation']['en'], hsk=s['hsk_level']))
    cari = collections.defaultdict(list)
    for s in calon:
        for h in s['w']: cari[h].append(s)
    def cocok(k, s): return len(ganda[k['h']]) < 2 or datar(k['p']) in s['w'][k['h']]
    lkal = {s['i']: s['l'] for l in range(1, 7) for s in jbaca(KE, f'data/l{l}.json')['kalimat']}
    butuh = {k['i']: k for k in K if k['l'] <= batas and (not k.get('c') if kosong else all(lkal[i] > max(k['l'], 2) for i in k.get('c', [])))}
    hasil = {}
    for longgar in (0, 1, 2, 9):           # putaran pertama ketat, lalu boleh sedikit lebih tinggi
        for k in sorted(butuh.values(), key=lambda k: (k['l'], len(cari[k['h']]))):
            if k['i'] not in butuh: continue
            pas = [s for s in cari[k['h']] if s['l'] <= max(k['l'], 2) + longgar and cocok(k, s) and (k['l'] < 5 or s['n'] <= panjang)]
            if not pas: continue
            def biaya(s):
                bantu = sum(1 for x in butuh.values() if x['h'] in s['w'] and s['l'] <= max(x['l'], 2) and cocok(x, s))
                return max(0, s['n'] - 9) * 2 + max(0, 5 - s['n']) * 2 + s['asing'] * 5 + max(0, s['l'] - k['l']) * 3 - (bantu - 1) * 8
            s = min(pas, key=lambda s: (biaya(s), s['id'])); hasil[s['id']] = s; s['untuk'] = []
            for x in list(butuh.values()):
                if x['h'] in s['w'] and s['l'] <= max(x['l'], 2) + longgar and cocok(x, s): s['untuk'].append(x); del butuh[x['i']]
    for s in sorted(hasil.values(), key=lambda s: (s['l'], s['id'])):
        print(s['l'], s['id'], ' '.join(k['h'] for k in s['untuk']), s['zh'], s['en'], sep='\t')
    print(len(hasil), 'kalimat;', sum(s['n'] for s in hasil.values()), 'aksara; masih kosong:', dict(collections.Counter(k['l'] for k in butuh.values())), file=sys.stderr)
    for l in range(1, 7): print(l, ' '.join(k['h'] for k in butuh.values() if k['l'] == l), file=sys.stderr)

if __name__ == '__main__': utama(*map(int, sys.argv[1:3]), 'kosong' in sys.argv)
