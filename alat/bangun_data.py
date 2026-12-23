#!/usr/bin/env python3
"""Rakit public/data dari sumber terbuka + terjemahan di materi/.

  SUMBER=/folder/sumber python3 alat/bangun_data.py [data|audio|goresan|font]...

Isi folder SUMBER (lihat SUMBER.md untuk alamat dan lisensinya):
  repo-hsk30/  repo-sent/  repo-audio-cmn/  mmh/dictionary.txt  hanzi-writer-data/  wenkai.woff2
Pustaka: pypinyin, jieba, fonttools, brotli, numpy; ffmpeg untuk audio.
"""
import collections, csv, json, os, re, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = os.environ.get('SUMBER', os.path.join(AKAR, 'sumber'))
KE = os.path.join(AKAR, 'public')
HAN = re.compile('[\u4e00-\u9fff]')
def tsv(p): return [l.rstrip('\n').split('\t') for l in open(os.path.join(AKAR, 'materi', p), encoding='utf-8') if l.strip()]
def jtulis(p, o):
    p = os.path.join(KE, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return os.path.getsize(p)
def jbaca(*p): return json.load(open(os.path.join(*p), encoding='utf-8'))

KELAS = {'名':'kata benda','动':'kata kerja','形':'kata sifat','副':'kata keterangan','代':'kata ganti','数':'bilangan','量':'kata bantu bilangan','介':'kata depan','连':'kata sambung','助':'partikel','叹':'seruan','拟声':'tiruan bunyi','前缀':'awalan','后缀':'akhiran','数量':'bilangan + satuan'}
TEMA = [('diri','Orang & keluarga'),('fungsi','Kata kecil'),('angka','Angka & takaran'),('waktu','Waktu'),('makan','Makan & minum'),('rumah','Di rumah'),('belanja','Belanja'),('jalan','Di jalan'),('sekolah','Sekolah'),('bicara','Bicara'),('gerak','Gerak'),('sifat','Sifat'),('rasa','Perasaan & pikiran'),('tubuh','Tubuh & kesehatan'),('alam','Alam & cuaca'),('hobi','Waktu luang'),('kerja','Kerja'),('tekno','Teknologi'),('masyarakat','Masyarakat')]
NT = dict(TEMA)
GABUNG = {'tekno':'kerja','masyarakat':'kerja','kerja':'sekolah','alam':'tubuh','rasa':'sifat','gerak':'sifat','hobi':'sekolah','rumah':'belanja','tubuh':'sifat','angka':'fungsi','belanja':'makan','bicara':'sekolah','waktu':'fungsi','makan':'belanja'}
TARGET = {1:16, 2:17, 3:20, 4:22, 5:24, 6:24}

def kosakata():
    arti = {int(r[0]): r for r in tsv('arti.tsv')}
    K = []
    for r in csv.DictReader(open(os.path.join(SB, 'repo-hsk30/corpus/syllabus2025/syllabus2025_entries.tsv'), encoding='utf-8'), delimiter='\t'):
        if r['level'] not in '123456': continue
        i = int(r['index']); kel = re.split('[、,，/（）()]+', r['pos'])
        K.append(dict(i=i, l=int(r['level']), h=r['word'], p=r['pinyin'].strip(), k=', '.join(dict.fromkeys(KELAS[x] for x in kel if x in KELAS)), a=arti[i][1].strip(), t=arti[i][2].strip()))
    return K

TITIK = {',':'，','.':'。','!':'！','?':'？',';':'；',':':'：','(':'（',')':'）'}
def pecah_tanda(h, p):
    """'水。' -> [{水,shuǐ},{。,''}]"""
    h = ''.join(TITIK.get(c, c) for c in h if not c.isspace())
    out = []
    for m in re.finditer(r'[\u4e00-\u9fffA-Za-z0-9%·°]+|[^\u4e00-\u9fffA-Za-z0-9%·°]+', h):
        x = m.group()
        out.append(dict(h=x, p=p if HAN.search(x) or x.isalnum() else ''))
    if sum(1 for t in out if t['p']) > 1:  # tanda baca di tengah frasa: bagi pinyin per aksara
        s = p.split()
        for t in out:
            if t['p']:
                n = len(t['h']); t['p'] = ' '.join(s[:n]); s = s[n:]
    return out

def bangun_data():
    import jieba, pypinyin
    from pypinyin import Style
    jieba.setLogLevel(60)
    K = kosakata(); perH = {}
    for k in K: perH.setdefault(k['h'], k)
    for h in perH: jieba.add_word(h, freq=30000)
    for h in ('一个','我的','你的','他的','她的','是不是'): jieba.del_word(h)
    tunggal = collections.Counter(k['h'] for k in K)
    def anotasi(teks):
        teks = ''.join(TITIK.get(c, c) for c in teks if not c.isspace()); T = []
        for w in jieba.cut(teks):
            if not HAN.search(w): T.append(dict(h=w, p='' if not w.isalnum() else w)); continue
            if w in perH and (len(w) > 1 or tunggal[w] == 1) and w not in '不一': p = perH[w]['p']
            else: p = ''.join(x[0] for x in pypinyin.pinyin(w, style=Style.TONE))
            T.append(dict(h=w, p=p))
        GANTI = {'我', '你', '他', '她', '它', '我们', '你们', '他们', '她们', '咱们', '大家', '您', '，', '', '到', '就', '也', '都', '还', '又', '可'}
        for i, t in enumerate(T):  # aksara berbunyi ganda yang salah ditebak
            lalu, nanti = (T[i-1]['h'] if i else ''), (T[i+1]['h'] if i+1 < len(T) else '')
            if t['h'] == '得': t['p'] = 'děi' if lalu in GANTI and nanti != '了' else 'de'
            elif t['h'] == '地': t['p'] = 'dì' if lalu in {'把', '块', '的', '在', '种', '土', '', '，'} or lalu.endswith(('块', '片')) else 'de'
            elif t['h'] == '觉' and '睡' in teks: t['p'] = 'jiào'
            elif t['h'] == '长': t['p'] = 'zhǎng' if nanti in {'在', '大', '出', '出来', '得', '成', '满', '高'} else 'cháng'
        for a, b in zip(T, T[1:]):  # sandi nada 不 dan 一
            if a['h'] == '不' and b['p']: a['p'] = 'bú' if re.search('\u0300', unicodedata.normalize('NFD', b['p'])[:6]) else 'bù'
        return T

    asal = {s['id']: s for s in jbaca(SB, 'repo-sent/dist/sentences.json')}
    lv = {i: l for l, i in jbaca(AKAR, 'materi/kalimat-pilihan.json')}
    kal = []; lihat = set()
    for r in tsv('kalimat.tsv'):
        if len(r) > 2 and r[2].strip() or r[0] in lihat: continue
        lihat.add(r[0]); s = asal[r[0]]; teks = s['chinese']; T = []; pos = 0
        for t in s['tokens']:
            j = teks.find(t['word'], pos)
            if j < 0: raise SystemExit(f'token hilang {r[0]} {t}')
            if j > pos: T += pecah_tanda(teks[pos:j], '')
            p = t['pinyin']; w = perH.get(t['word'])
            if w and len(t['word']) > 1: p = w['p']
            elif not w: p = p.replace(' ', '') if len(t['word']) < 5 else p
            T.append(dict(h=t['word'], p=p)); pos = j + len(t['word'])
        if pos < len(teks): T += pecah_tanda(teks[pos:], '')
        kal.append(dict(i=r[0], l=lv[r[0]], t=T, a=r[1].strip(), s='hsa'))
    for r in jbaca(AKAR, 'materi/tatoeba.json'):
        kal.append(dict(i='t'+r['cmn_id'], l=r['level'], t=anotasi(r['zh']), a=r['id'].strip(), s='tat'))
    # frekuensi kata di korpus: urutan belajar dalam satu tema
    fr = collections.Counter(t['word'] for s in asal.values() for t in s['tokens'])
    contoh = collections.defaultdict(list)
    for s in kal:
        for h in dict.fromkeys(t['h'] for t in s['t']): contoh[h].append(s)
    for k in K:
        c = sorted((s for s in contoh[k['h']] if s['l'] <= max(k['l'], 2)), key=lambda s: (s['s'] != 'hsa', abs(s['l']-k['l']), len(s['t'])))
        if c: k['c'] = [s['i'] for s in c[:3]]

    pola = []
    for f in ('pola-1.json', 'pola-2.json'):
        if not os.path.exists(os.path.join(AKAR, 'materi', f)): print('  belum ada', f); continue
        for g in jbaca(AKAR, 'materi', f):
            pola.append(dict(id='p'+g['id'], l=g['level'], judul=g['judul'], pola=g['pola'], inti=g['inti'], awas=g.get('awas') or '', contoh=[dict(t=anotasi(c['zh']), a=c['id']) for c in g['contoh']], sumber=g['sumber']))

    baca = {}
    for n in ('hsk30_graded_readers', 'hsk30_heldout'):
        for l in open(os.path.join(SB, f'repo-hsk30/corpus/{n}.jsonl'), encoding='utf-8'): r = json.loads(l); baca[r['id']] = r
    terj = collections.defaultdict(dict); kini = None
    for r in tsv('bacaan.tsv'):
        if r[0] == '#': kini = r[1]; terj[kini]['j'] = r[2]
        else: terj[kini][int(r[0])] = r[1]
    cerita = []
    for l, ids in jbaca(AKAR, 'materi/bacaan-pilihan.json').items():
        for i in ids.split():
            r = baca[i]
            cerita.append(dict(id='c'+re.sub('[^a-z0-9]', '', i), l=int(l), j=r['title']['hz'], jp=r['title']['py'], ja=terj[i]['j'], k=[dict(t=[t for w in s['words'] for t in pecah_tanda(w['hz'], w['py'])], a=terj[i][n]) for n, s in enumerate(r['sentences'])]))

    glos = {r[0]: r[1] for r in tsv('glosarium.tsv') if r[0] not in perH}
    pau = audio_peta()
    for k in K:
        if k['i'] in pau['kata']: k['au'] = pau['kata'][k['i']]
    for s in kal:
        if s['i'] in pau['kalimat']: s['au'] = pau['kalimat'][s['i']]
    for l in range(1, 7):
        kl = [k for k in K if k['l'] == l]; per = collections.defaultdict(list)
        for k in kl: per[k['t']].append(k)
        for t, ke in GABUNG.items():
            if 0 < len(per[t]) < 8 and per[ke]: per[ke] += per.pop(t)
        bab = []
        for t, nama in TEMA:
            ks = sorted(per.get(t, []), key=lambda k: -fr[k['h']])
            if not ks: continue
            n = max(1, round(len(ks)/TARGET[l])); q = -(-len(ks)//n)
            for j in range(n):
                bagian = ks[j*q:(j+1)*q]
                if bagian: bab.append(dict(id=f'b{l}-{t}-{j+1}', l=l, judul=nama + (f' {j+1}' if n > 1 else ''), tema=t, kata=[k['i'] for k in bagian], _u=(j, )))
        # selang-seling tema: semua bagian 1 dulu, lalu bagian 2, dst.
        bab.sort(key=lambda b: b.pop('_u'))
        z = jtulis(f'data/l{l}.json', dict(l=l, kata=kl, bab=bab, kalimat=[s for s in kal if s['l'] == l], pola=[p for p in pola if p['l'] == l], cerita=[c for c in cerita if c['l'] == l]))
        print(f"  HSK {l}: {len(kl)} kata, {len(bab)} bab ({min(len(b['kata']) for b in bab)}-{max(len(b['kata']) for b in bab)}), {sum(s['l']==l for s in kal)} kalimat, {sum(p['l']==l for p in pola)} pola, {sum(c['l']==l for c in cerita)} cerita, contoh {sum('c' in k for k in kl)}, audio {sum('au' in k for k in kl)}, {z//1024} KB")
    jtulis('data/glosarium.json', glos)

# ── audio ────────────────────────────────────────────────────────────────
NADA = {'\u0304':1, '\u0301':2, '\u030c':3, '\u0300':4}
def suku_nomor(p):
    d = unicodedata.normalize('NFD', p.lower()); n = next((NADA[c] for c in d if c in NADA), 5)
    b = unicodedata.normalize('NFC', ''.join(c for c in d if c not in NADA)).replace('ü', 'v')
    return b, n
def audio_peta():
    p = os.path.join(AKAR, 'materi', 'audio-peta.json')
    if not os.path.exists(p): print('  (tanpa audio: jalankan target audio)'); return dict(kata={}, kalimat={})
    o = jbaca(p); return dict(kata={int(k): v for k, v in o['kata'].items()}, kalimat=o['kalimat'])
def bangun_audio():
    import numpy as np
    LJ = 24000; A = os.path.join(SB, 'repo-audio-cmn/64k')
    ada = set(os.listdir(A + '/hsk')); sk = set(os.listdir(A + '/syllabs'))
    def pcm(f):
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(LJ), '-f', 's16le', '-'], capture_output=True).stdout
        x = np.frombuffer(r, '<i2').astype(np.float32)/32768
        if not len(x): return x
        w = LJ//100; n = len(x)//w; e = np.sqrt((x[:n*w].reshape(n, w)**2).mean(1)); m = np.where(e > max(e.max()*0.03, 0.002))[0]
        if len(m): x = x[max(0, m[0]-3)*w:(m[-1]+7)*w]
        ucap = e[e > e.max()*0.1]; g = 0.11/(np.sqrt((ucap**2).mean())+1e-6)
        return x*min(g, 0.97/(np.abs(x).max()+1e-6))
    def paket(nama, berkas, laju):
        out = {}; potong = []; t = 0.15; potong.append(np.zeros(int(0.15*LJ), np.float32))
        for kunci, f in berkas:
            x = pcm(f)
            if len(x) < LJ*0.08: continue
            out[kunci] = [nama, round(t, 3), round(len(x)/LJ, 3)]
            potong += [x, np.zeros(int(0.12*LJ), np.float32)]; t += len(x)/LJ + int(0.12*LJ)/LJ
        os.makedirs(KE + '/audio', exist_ok=True)
        b = (np.concatenate(potong)*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(LJ), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', laju, f'{KE}/audio/{nama}.mp3'], input=b, check=True)
        return out
    kerja = []; kata = []
    for k in kosakata():
        f = None
        if len(k['h']) == 1:
            b, n = suku_nomor(k['p']); c = f'cmn-{b}{n}.mp3'
            if n < 5 and c in sk: f = f'{A}/syllabs/{c}'
        if not f and f"cmn-{k['h']}.mp3" in ada: f = f"{A}/hsk/cmn-{k['h']}.mp3"
        if f: kata.append((k['l'], k['i'], f))
    for l in range(1, 7):
        x = [(i, f) for a, i, f in kata if a == l]
        kerja += [('kata', f'k{l}-{j//50}', x[j:j+50], '32k') for j in range(0, len(x), 50)]
    lv = jbaca(AKAR, 'materi/kalimat-pilihan.json'); buang = {r[0] for r in tsv('kalimat.tsv') if len(r) > 2 and r[2].strip()}
    for l in range(1, 7):
        x = list(dict.fromkeys(i for a, i in lv if a == l and i not in buang)); x = [(i, f'{SB}/repo-sent/dist/audio/{i}.mp3') for i in x]
        kerja += [('kalimat', f's{l}-{j//25}', x[j:j+25], '32k') for j in range(0, len(x), 25)]
    s4 = collections.defaultdict(dict)
    for f in sk:
        m = re.match(r'cmn-([a-z]+)([1-4])\.mp3$', f)
        if m: s4[m[1]][m[2]] = f
    dasar = 'ma ba pa da ta ga ka fa la na bi pi di ti ni li mi ji qi xi zi ci si zhi chi shi ri bu pu du tu gu ku hu lu zhu chu shu ju qu xu yu ye wo yi wu ai ei ao bao pao mao dao tao gao kao hao zhao chao shao rao zao cao sao jiao qiao xiao liao fan tan man lan han ren men wen zhen shen chen cen jin qin xin lin zhang chang shang tang tong dong zhong chong jiang qiang xiang jie qie xie zhou chou shou guo huo duo tuo zhe che she ge ke he le jia qia xia'.split()
    x = [(b+n, f'{A}/syllabs/{s4[b][n]}') for b in dasar if len(s4.get(b, {})) == 4 for n in '1234']
    kerja += [('suku', f'n-{j//60}', x[j:j+60], '40k') for j in range(0, len(x), 60)]
    peta = dict(kata={}, kalimat={}, suku={})
    with ThreadPoolExecutor(4) as ex:
        for (j, *_), o in zip(kerja, ex.map(lambda w: paket(w[1], w[2], w[3]), kerja)): peta[j].update(o)
    jtulis('data/suku.json', peta.pop('suku'))
    json.dump(peta, open(os.path.join(AKAR, 'materi', 'audio-peta.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('  paket', len(kerja), 'kata', len(peta['kata']), 'kalimat', len(peta['kalimat']), 'MB', sum(os.path.getsize(KE+'/audio/'+f) for f in os.listdir(KE+'/audio'))/1e6)

# ── goresan & komponen ───────────────────────────────────────────────────
def aksara():
    lv = {}
    for k in kosakata():
        for c in k['h']:
            if HAN.match(c): lv[c] = min(lv.get(c, 9), k['l'])
    return sorted(lv, key=lambda c: (lv[c], c)), lv
def bangun_goresan():
    A, lv = aksara(); peta = {}; tot = 0; H = os.path.join(SB, 'hanzi-writer-data/package')
    A = [c for c in A if os.path.exists(f'{H}/{c}.json')]
    for n in range(0, len(A), 100):
        o = {}
        for c in A[n:n+100]: o[c] = jbaca(H, c+'.json'); peta[c] = n//100
        tot += jtulis(f'data/goresan/{n//100}.json', o)
    jtulis('data/goresan/peta.json', peta)
    D = {}
    for l in open(os.path.join(SB, 'mmh/dictionary.txt'), encoding='utf-8'): r = json.loads(l); D[r['character']] = r['decomposition']
    K = {}
    for c in A:
        d = D.get(c, '？')
        if len(d) == 3 and d[0] in '⿰⿱⿸⿹⿺⿵⿷⿴⿶' and '？' not in d: K[c] = dict(s=d[0], b=[d[1], d[2]])
        elif len(d) == 5 and '？' not in d and d[0] in '⿰⿱⿸⿺⿵':  # satu tingkat di dalam: cari aksara utuh untuk sisi majemuk
            for a, b in ((d[1:4], d[4]), (d[1], d[2:5])):
                x = a if len(a) == 3 else b
                u = next((q for q in D if D[q] == x), None) if x[0] in '⿰⿱⿸⿺⿵⿹⿴' else None
                if u: K[c] = dict(s=d[0], b=[u, b] if len(a) == 3 else [a, u]); break
    print('  aksara', len(peta), 'paket', len(set(peta.values())), f'{tot/1e6:.1f} MB; komponen', len(K), jtulis('data/komponen.json', K)//1024, 'KB')

def bangun_font():
    teks = set()
    for d, _, fs in os.walk(KE + '/data'):
        for f in fs:
            if 'goresan' not in d: teks |= set(open(os.path.join(d, f), encoding='utf-8').read())
    for d, _, fs in os.walk(os.path.join(AKAR, 'src')):
        for f in fs: teks |= set(open(os.path.join(d, f), encoding='utf-8').read())
    _, lv = aksara(); latin = {chr(c) for c in range(0x20, 0x250)} | set('–—‘’“”…·×✓✗→←↑↓•')
    inti = latin | {c for c in teks if not HAN.match(c) and ord(c) > 0x2000} | {c for c in lv if lv[c] <= 2} | set('全一二三四五六田字格本')
    sisa = {c for c in teks if HAN.match(c) or 0x2e80 <= ord(c) < 0x3000 or 0x31c0 <= ord(c) < 0x3200 or 0x3400 <= ord(c) < 0x4e00} - inti
    b3 = {c for c in sisa if lv.get(c, 9) <= 4}; b6 = sisa - b3; css = []
    for n, s in ((1, inti), (2, b3), (3, b6)):
        s = {c for c in s if ord(c) >= 32}; o = f'{KE}/font/wenkai-{n}.woff2'; os.makedirs(KE+'/font', exist_ok=True)
        open('/tmp/_aksara.txt', 'w').write(''.join(sorted(s)))
        subprocess.run([sys.executable, '-m', 'fontTools.subset', os.path.join(SB, 'wenkai.woff2'), '--text-file=/tmp/_aksara.txt', '--flavor=woff2', f'--output-file={o}', '--layout-features=*'], check=True)
        u = sorted(ord(c) for c in s); r = []
        for c in u:
            if r and r[-1][1] == c-1: r[-1][1] = c
            else: r.append([c, c])
        css.append("@font-face{font-family:WenKai;src:url(/font/wenkai-%d.woff2) format('woff2');font-display:swap;unicode-range:%s}" % (n, ','.join('U+%X' % a if a == b else 'U+%X-%X' % (a, b) for a, b in r)))
        print('  font', n, len(s), 'glif', os.path.getsize(o)//1024, 'KB')
    open(os.path.join(AKAR, 'src/huruf.css'), 'w').write('/* dibuat oleh alat/bangun_data.py font */\n' + '\n'.join(css) + '\n')

if __name__ == '__main__':
    for t in sys.argv[1:] or ['audio', 'data', 'goresan', 'font']:
        print(t); globals()['bangun_' + t]()
