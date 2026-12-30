#!/usr/bin/env python3
"""Rakit public/mandarin/data dari sumber terbuka + terjemahan di materi/.

  mandarin/alat/ambil_sumber.sh                 # sekali: unduh sumber mentah dan pustakanya ke sumber/
  sumber/.venv/bin/python mandarin/alat/bangun_data.py [audio|data|goresan|font]...

Tanpa pilihan, keempatnya dikerjakan berurutan. Pakai folder sumber lain: SUMBER=/folder/lain.
Isi folder sumber (alamat dan lisensinya di SUMBER.md):
  repo-hsk30/  repo-sent/  repo-audio-cmn/  mmh/dictionary.txt  hanzi-writer-data/  wenkai.woff2
Pustaka: pypinyin, jieba, fonttools, brotli, numpy; ffmpeg untuk audio.
"""
import collections, csv, json, os, re, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = os.environ.get('SUMBER', os.path.join(os.path.dirname(AKAR), 'sumber'))
KE = os.path.join(os.path.dirname(AKAR), 'public/mandarin')
HAN = re.compile('[\u4e00-\u9fff]')
def tsv(p): return [l.rstrip('\n').split('\t') for l in open(os.path.join(AKAR, 'materi', p), encoding='utf-8') if l.strip()]
def jtulis(p, o):
    p = os.path.join(KE, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return os.path.getsize(p)
def jbaca(*p): return json.load(open(os.path.join(*p), encoding='utf-8'))
def datar(p):
    """pinyin tanpa spasi, apostrof, dan huruf besar, untuk membandingkan bacaan"""
    return re.sub("[\\s'’·-]", '', unicodedata.normalize('NFC', p.lower()))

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
def rapikan(tokens):
    """terapkan RAPI pada [{word, pinyin}]; suku kata pinyin dibagikan ulang per aksara"""
    s = '/' + '/'.join(t['word'] for t in tokens) + '/'
    for a, b in RAPI.items(): s = s.replace(f'/{a}/', f'/{b}/')
    s = CAINENG.sub('/才/能/', s)
    kata = s.strip('/').split('/')
    if kata == [t['word'] for t in tokens]: return tokens
    suku = [x for t in tokens for x in (t['pinyin'].split() if len(t['pinyin'].split()) == len(t['word']) else [t['pinyin']] + [''] * (len(t['word']) - 1))]
    out = []
    for w in kata: out.append(dict(word=w, pinyin=' '.join(suku[:len(w)]).strip())); suku = suku[len(w):]
    return out
def pecah_tanda(h, p):
    """'水。' -> [{水,shuǐ},{。,''}]"""
    h = ''.join(TITIK.get(c, c) for c in h if not c.isspace())
    out = []
    for m in re.finditer(r'[\u4e00-\u9fffA-Za-z0-9%·°]+|[^\u4e00-\u9fffA-Za-z0-9%·°]+', h):
        x = m.group()
        out.append(dict(h=x, p=p if HAN.search(x) or x.isalnum() else ''))
    if sum(1 for t in out if t['p']) > 1:  # tanda baca di tengah frasa: bagi pinyin per aksara
        s = p.split(); suku = lambda w: len(re.findall('[aeiou]+', unicodedata.normalize('NFD', re.sub('[\u0300-\u036f]', '', unicodedata.normalize('NFD', w.lower()))))) or 1
        for t in out:
            if t['p']:
                x = []
                while s and sum(map(suku, x)) < len(t['h']): x.append(s.pop(0))
                t['p'] = ' '.join(x)
    return out

# ── pemenggalan kata untuk teks tanpa anotasi (Tatoeba dan contoh pola) ──
ANGKA = {c: n for n, c in enumerate('零一二三四五六七八九')} | {'〇': 0, '两': 2}
SATUAN = {'十': 10, '百': 100, '千': 1000, '万': 10000}
def nilai(s):
    """'二十五' -> 25, '一九六二' -> 1962; None kalau bukan bilangan yang wajar (两三, 一一)"""
    if all(c in ANGKA for c in s): return int(''.join(str(ANGKA[c]) for c in s)) if len(s) == 4 and '两' not in s else None
    if s[-1:] == '万' and len(s) > 1: x = nilai(s[:-1]) if len(s) > 2 else ANGKA.get(s[0], SATUAN.get(s[0])); return x and x * 10000
    tot = 0; kini = None; batas = 10**9
    for c in s:
        if c in SATUAN:
            if SATUAN[c] >= batas or kini == 0 or (kini is None and c != '十'): return None
            tot += (1 if kini is None else kini) * SATUAN[c]; batas = SATUAN[c]; kini = None
        elif c in ANGKA:
            if kini: return None
            kini = ANGKA[c] or None
        else: return None
    # 五百八 = 580, 一万二 = 12.000: angka terakhir tanpa satuan dan tanpa 零 memakai satuan di bawahnya
    return tot + (kini or 0) * (batas // 10 if s[-2:-1] in ('百', '千', '万') else 1)
def sebut(n):
    """bilangan dalam bahasa Indonesia; tahun ditulis dengan angka"""
    S = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']
    if n < 12: return S[n]
    if n < 20: return S[n-10] + ' belas'
    for b, nama in ((1000000, 'juta'), (1000, 'ribu'), (100, 'ratus'), (10, 'puluh')):
        if n >= b:
            q, r = divmod(n, b); return ('se' + nama if q == 1 and b < 1000000 else sebut(q) + ' ' + nama) + (' ' + sebut(r) if r else '')

# Gabungan di glosarium yang berasal dari bacaan: tetap punya arti saat diketuk, tetapi tidak dipakai untuk memenggal kalimat lain
LEPAS = re.compile(r'(一|两|三|四|几|每|每一|这|那)(个|只|本|条|辆|座|份|位|句|家|种|套|棵|场|项|壶|声|级|次|幅|墙|碗|站)|[一二三四五六七八九十几两]+点|很.|.*[^真爱]的|.+了|[去做考走]过|一年|(一|两)个(小时|月)|两个人|两块钱|小时内|这个词|的人|得多|年前|[那也]是|(就|都|还)[会要]|不[好冷热贵远到]|不太好|最[低大快忙窄]|住在|[站背倒举]着|[车山家]里|[车桌山树]上|在家里|落下|个月|远不远|是不是|好找|球员|[^从]*不[想算准停清住难]|半个|一(层|号|面|早|心)|第一轮|好几|真是|没什么|总有|本期|往前|传来|千年|二十多|五十')
# Penggalan keliru di anotasi bawaan hsk-sentences-audio (diawali dan diakhiri batas kata)
RAPI = {'老/虎': '老虎', '国有': '国/有', '把手/机': '把/手机', '这位/老师/傅': '这/位/老/师傅', '百米': '百/米', '万名': '万/名', '几分/钟': '几/分钟',
    '分钱': '分/钱', '三门': '三/门', '他用': '他/用', '美的': '美/的', '见过': '见/过', '受过': '受/过', '五颗星': '五/颗/星', '摇/了/摇头': '摇/了/摇/头',
    '化/干戈/为/玉/帛': '化干戈为玉帛', '重/归于/好': '重归于好', '不/客气': '不客气', '后/年': '后年', '他/老/是': '他/老是', '扫/码': '扫码', '五十/万': '五十万', '得/了/十分': '得/了/十/分',
    '公/交': '公交', '特/地带/着': '特地/带/着', '增/设': '增设', '出新/的': '出/新/的', '转/过身': '转/过/身', '把手/里': '把/手/里', '新手/机': '新/手机',
    '古建/筑': '古/建筑', '小女/孩': '小/女孩', '主/动向/老师': '主动/向/老师', '极/大地': '极大/地', '一/回事': '一回事', '这位': '这/位', '两国': '两/国', '三代': '三/代',
    '几天': '几/天', '一周': '一/周', '最高': '最/高', '一遍': '一/遍', '一块/空地': '一/块/空地', '不下/雨': '不/下雨', '不了': '不/了', '十分/钟': '十/分钟', '入/职': '入职',
    '理/应': '理应', '主/路': '主路', '新/作': '新作', '原/作': '原作', '变/故': '变故', '算/法': '算法', '新/任': '新任', '桌/上': '桌上', '新品/发布会': '新/品/发布会', '一部分': '一/部分', '变得': '变/得', '爬上': '爬/上',
    '去/报/到': '去/报到', '出毛病': '出/毛病', '公共场所': '公共/场所', '大/于/五': '大于/五', '二手车': '二手/车', '改/天/去': '改天/去', '每隔': '每/隔', '泪/水': '泪水',
    '轻/重/缓/急': '轻重/缓急', '天天/排长/队': '天天/排/长队', '标/识': '标识', '向/上/爬': '向上/爬', '由此可见': '由此/可见', '旧版/本': '旧/版本', '倒/是/他': '倒是/他', '跟/随着/主人': '跟随/着/主人',
    '一系列/优惠': '一/系列/优惠', '颈椎病': '颈椎/病', '上班族': '上班/族', '游泳池': '游泳/池', '雷声': '雷/声', '胸前': '胸/前', '有/的/人/喝': '有的/人/喝', '海底': '海/底',
    '个人/人/夸': '个/人人/夸', '换/乘': '换乘'}
CAINENG = re.compile('/才能/(?=[\u4e00-\u9fff])(?![的和很]/)')   # "baru bisa", bukan kata benda 才能 "bakat", kalau masih ada kata sesudahnya
TETAP = {'怎么了', '极了', '受够了', '太好了', '是的', '很多'}
PENGGAL = {'分之一': '分之/一',   # penggalan yang tidak bisa ditebak dari kekerapan kata saja
    '我学中文学了': '我/学/中文/学/了', '跟我一起来唱': '跟/我/一起/来/唱', '老师的话': '老师/的/话', '说的话': '说/的/话',
    '一只眼看不见': '一/只/眼/看不见', '往回收': '往/回/收', '什么大不了的': '什么/大不了/的', '我得了': '我/得/了',
    '这几天下': '这/几/天/下', '植物园': '植物/园', '幽默感': '幽默/感', '方向感': '方向/感', '广为人知': '广/为人知', '很有才。': '很/有/才/。', '有的人': '有的/人', '用肉眼看到': '用/肉眼/看到',
}
# 儿 yang melebur dengan suku di depannya, dan 着 yang berarti berhasil
LEBUR = {'玩儿': 'wánr', '点儿': 'diǎnr', '快点儿': 'kuàidiǎnr', '早点儿': 'zǎodiǎnr', '老师傅': 'lǎoshīfu', '一下儿': 'yíxiàr', '好好儿': 'hǎohāor', '睡不着': 'shuìbuzháo',
         '的时候': 'de shíhou', '添麻烦': 'tiān máfan', '长城': 'Chángchéng'}
BUNYI = {('鞋带', '散'): 'sǎn', ('刀', '还'): 'huán', ('眼镜', '落'): 'là', ('伞', '落'): 'là', ('两', '卷'): 'juàn', ('五', '卷'): 'juàn', ('擦', '干'): 'gān', ('自己', '为'): 'wéi', ('没', '倒'): 'dǎo', ('太阳', '转'): 'zhuàn', ('你', '转'): 'zhuàn',
    ('两', '行'): 'háng', ('一', '行'): 'háng', ('他', '重'): 'chóng', ('半天', '假'): 'jià', ('心里', '数'): 'shǔ', ('怎么', '种'): 'zhòng', ('', '啊'): 'ā', ('', '长野'): 'Chángyě'}  # (kata sebelumnya, aksara): bacaan yang benar di sana
NAMA = re.compile(r'\((nama|kota|ibu kota|negara|provinsi)|^(bahasa|orang|masakan) [A-Z]|^(Jepang|Kanada|Ukraina|Prancis|Jerman|Latvia|Amerika|Gunung|Samudra|Universitas|Sungai)')
class Pemenggal:
    """Memenggal hanya menjadi kata yang punya arti: kata silabus atau glosarium."""
    def __init__(self, perH, glos):
        import jieba, pypinyin
        jieba.setLogLevel(60)
        self.py = lambda w: [x[0] for x in pypinyin.pinyin(w, style=pypinyin.Style.TONE)]
        self.perH, self.glos, self.tunggal = perH, glos, collections.Counter(k['h'] for k in perH.semua)
        kenal = set(perH) | {w for w in glos if w in TETAP or not LEPAS.fullmatch(w)}
        self.j = j = jieba.Tokenizer(); j.initialize()
        for w in j.FREQ:
            if w not in kenal: j.FREQ[w] = 0
        for w in kenal:  # kata glosarium selalu utuh; kata silabus memakai kekerapan bawaan jieba
            if not j.FREQ.get(w) or w in glos and len(w) > 1: j.add_word(w)
    def penggal(self, teks):
        for a, b in PENGGAL.items():
            if a in teks:
                x, y = teks.split(a, 1); return (self.penggal(x) if x else []) + b.split('/') + (self.penggal(y) if y else [])
        W = []; lari = []
        def tutup():
            g = ''.join(lari)
            if len(lari) > 1 and nilai(g) is not None: W.append(g); self.glos.setdefault(g, f'(tahun) {nilai(g)}' if len(g) == 4 and all(c in ANGKA for c in g) else sebut(nilai(g)))
            else: W.extend(lari)
            lari.clear()
        potong = list(self.j.cut(teks, HMM=False))
        for i in range(len(potong) - 1):
            if potong[i:i+2] == ['十分', '钟']: potong[i:i+2] = ['十', '分钟']   # 二十分钟, bukan 十分 "sangat"
        for w in potong:
            if all(c in ANGKA or c in SATUAN for c in w) and w not in ('万一', '一一'): lari.append(w)
            else:
                tutup()
                if w == '个人' and W and (W[-1] in ('几', '多少') or W[-1] in ANGKA or nilai(W[-1]) is not None): W += ['个', '人']
                elif w == '得了' and W and self.kerja(W[-1]): W += ['得', '了']   # 来得了
                else: W.append(w)
        tutup(); return CAINENG.sub('/才/能/', '/' + '/'.join(W) + '/')[1:-1].split('/') if '才能' in W else W
    def kerja(self, w): return w in self.perH and 'kata kerja' in self.perH[w]['k']
    def bunyi(self, w):
        if w in self.perH and (len(w) > 1 or self.tunggal[w] == 1) and w not in '不一': return self.perH[w]['p'].split('/')[0]
        p = ''.join(("'" if i and re.match('[aāáǎàoōóǒòeēéěè]', x) else '') + x for i, x in enumerate(self.py(w)))
        return p[0].upper() + p[1:] if NAMA.search(self.glos.get(w, '')) else p
    def __call__(self, teks):
        teks = ''.join(TITIK.get(c, c) for c in teks if not c.isspace())
        T = [dict(h=w, p=self.bunyi(w) if HAN.search(w) else w if w.isalnum() else '') for w in self.penggal(teks)]
        GANTI = {'我', '你', '他', '她', '它', '我们', '你们', '他们', '她们', '咱们', '大家', '您', '，', '', '到', '就', '也', '都', '还', '又', '可'}
        for i, t in enumerate(T):  # aksara berbunyi ganda yang salah ditebak
            lalu, nanti = (T[i-1]['h'] if i else ''), (T[i+1]['h'] if i+1 < len(T) else '')
            if t['h'] in LEBUR: t['p'] = LEBUR[t['h']]
            elif (lalu, t['h']) in BUNYI: t['p'] = BUNYI[lalu, t['h']]
            elif t['h'] == '得': t['p'] = 'de' if lalu not in GANTI else 'dé' if nanti == '了' else 'děi'
            elif t['h'] == '了' and lalu in ('不', '得') and i > 1 and self.kerja(T[i-2]['h']): t['p'] = 'liǎo'   # 来不了
            elif t['h'] == '过': t['p'] = 'guò' if lalu in ('', '，', '。') or nanti in ('生日', '安静') else 'guo'
            elif t['h'] == '地': t['p'] = 'dì' if lalu in {'把', '块', '的', '在', '种', '土', '', '，'} or lalu.endswith(('块', '片')) else 'de'
            elif t['h'] == '觉' and '睡' in teks: t['p'] = 'jiào'
            elif t['h'] == '长': t['p'] = 'zhǎng' if nanti in {'在', '大', '出', '出来', '得', '成', '满', '高'} else 'cháng'
            elif t['h'] == '只': t['p'] = 'zhī' if lalu in {'这', '那', '几', '每', '半'} or lalu and all(c in ANGKA or c in SATUAN or c.isdigit() for c in lalu) else 'zhǐ'
        for a, b in zip(T, T[1:]):  # sandi nada 不
            if a['h'] == '不' and b['p']: a['p'] = 'bú' if re.search('\u0300', unicodedata.normalize('NFD', b['p'])[:6]) else 'bù'
        return T

class Kamus(dict):
    """kata silabus menurut hanzinya (yang levelnya paling rendah); .semua = seluruh entri"""
    def __init__(self, K):
        super().__init__(); self.semua = K
        for k in K: self.setdefault(k['h'], k)

def periksa_dialog(D, perH, glos, anotasi):
    """soal dialog dan monolog di Tes: berhenti kalau bentuknya rusak, jawabannya tidak tunggal, atau katanya di atas level"""
    def salah(d, pesan): raise SystemExit(f"dialog {d.get('id', '?')}: {pesan}")
    level = {}
    for k in perH.semua: level[k['h']] = min(k['l'], level.get(k['h'], 9))
    def terurai(w, l):   # 地铁站 = 地铁 + 站
        ok = [True] + [False] * len(w)
        for i in range(1, len(w) + 1): ok[i] = any(ok[j] and level.get(w[j:i], 9) <= l for j in range(i))
        return ok[-1]
    lihat = set()
    for d in D:
        m = re.fullmatch(r'([dm])([1-6])-(\d\d)', d.get('id', ''))
        if not m or int(m[2]) != d.get('level'): salah(d, 'id harus d/m + level + nomor dua angka, misalnya d3-07')
        if d['id'] in lihat: salah(d, 'id ganda')
        lihat.add(d['id']); l = d['level']; tokoh = [x['s'] for x in d['baris']]
        if set(tokoh) - {'p', 'l'}: salah(d, 'tokoh harus p atau l')
        if m[1] == 'd' and not (2 <= len(tokoh) <= 4 and all(a != b for a, b in zip(tokoh, tokoh[1:]))): salah(d, 'dialog harus 2 sampai 4 giliran, bergantian antara p dan l')
        if m[1] == 'm' and not (l >= 5 and len(tokoh) >= 2 and len(set(tokoh)) == 1): salah(d, 'monolog hanya untuk HSK 5 dan 6, satu tokoh, minimal dua baris')
        if len(d['o']) != (3 if l <= 3 else 4): salah(d, f"pilihannya {len(d['o'])}, seharusnya {3 if l <= 3 else 4}")
        if any(len({datar(o[x]) for o in d['o']}) != len(d['o']) for x in ('zh', 'id')): salah(d, 'ada pilihan yang sama')
        if type(d['b']) is not int or not 0 <= d['b'] < len(d['o']): salah(d, 'b tidak menunjuk salah satu pilihan')
        for x in [*d['baris'], d['tanya'], *d['o']]:
            if not x['zh'].strip() or not x['id'].strip(): salah(d, 'ada teks atau terjemahan kosong')
            for w in anotasi.penggal(x['zh']):
                if not HAN.search(w) or level.get(w, 9) <= l or nilai(w) is not None or all(c in ANGKA for c in w): continue
                if w in level: salah(d, f'{w} kata HSK {level[w]}')
                if w not in glos: salah(d, f'{w} tidak punya arti; ganti katanya atau tambahkan ke materi/glosarium.tsv')
                if w not in DIALOG_BOLEH and not NAMA.search(glos[w]) and '(marga)' not in glos[w] and not terurai(w, l): salah(d, f'{w} di luar silabus')
# di luar daftar silabus, tetapi bentuk lain dari kata HSK 1: 没(有), 一点儿, 玩, 说话
DIALOG_BOLEH = {'没', '点儿', '早点儿', '快点儿', '玩儿', '话', '没用', '没想到', '一眼'}

# ── halaman-halaman pola: materi/urai-pola/<level>.json ──
POLOS = re.compile(r'[^\w]|_')
def urai_pola(g, u, T, perH, anotasi):
    """Satu entri urai-pola diperiksa terhadap contoh polanya, lalu dijadikan isi halaman. Hasil: (urai, catat, sorot, kasus, daftar masalah). T = potongan kata tiap contoh."""
    x = []; polos = lambda t: POLOS.sub('', t); C = g['contoh']; nol = (None, [], [], None)
    lebih = set(u) - {'contoh', 'bagian', 'catat', 'sorot', 'kasus'}; kurang = {'contoh', 'bagian', 'catat', 'sorot', 'kasus'} - set(u)
    if lebih or kurang: return *nol, [f'kunci asing {sorted(lebih)} atau kurang {sorted(kurang)}']
    def teks(nama, t, maks):
        if not isinstance(t, str) or not t.strip(): x.append(f'{nama} kosong')
        elif len(t) > maks: x.append(f'{nama} {len(t)} huruf, paling banyak {maks}: {t}')
        elif re.search('[—–]', t): x.append(f'{nama} memakai tanda pisah panjang: {t}')
    ke = u['contoh']
    if type(ke) is not int or not 0 <= ke < len(C): return *nol, [f'contoh {ke} tidak ada']
    B = u['bagian']
    if not 2 <= len(B) <= 7: x.append(f'{len(B)} bagian, seharusnya 2 sampai 7')
    if ''.join(polos(b['zh']) for b in B) != polos(C[ke]['zh']): x.append(f"bagian {'|'.join(b['zh'] for b in B)} tidak sama dengan {C[ke]['zh']}")
    for b in B: teks(f"nama {b['zh']}", b.get('nama'), 26); teks(f"guna {b['zh']}", b.get('guna'), 60)
    slot = {h for q in g['pola'] for h in re.findall('[\u4e00-\u9fff]+', q)}; punya = ''.join(b['zh'] for b in B)
    if slot and not any(h in punya or any(c in punya for c in h) for h in slot): x.append(f'tidak ada kata polanya ({slot}) di contoh yang diurai')
    # potongan kata tiap bagian: ikut pemenggalan contohnya kalau batasnya cocok
    urai = []; sisa = [t for t in T[ke] if t['p']]
    for b in B:
        a = []; perlu = polos(b['zh'])
        while sisa and perlu.startswith(sisa[0]['h']): a.append(sisa.pop(0)); perlu = perlu[len(a[-1]['h']):]
        if perlu:   # batasnya di tengah sebuah kata: bunyi tiap aksara diambil sendiri
            a = [dict(h=polos(b['zh']), p=anotasi.bunyi(polos(b['zh'])))]
            if sisa:
                lepas = ''.join(t['h'] for t in sisa); n = len(perlu)
                sisa = [t for t in anotasi(lepas[n:]) if t['p']] if len(lepas) > n else []
        urai.append(dict(t=a, n=b['nama'], g=b['guna']))
    for nama in ('catat', 'sorot'):
        if len(u[nama]) != len(C): x.append(f"{nama} {len(u[nama])} isi, contohnya {len(C)}"); return *nol, x
    for i, c in enumerate(u['catat']):
        if i != ke or c: teks(f'catat {i}', c, 110)
    for i, a in enumerate(u['sorot']):
        if not a or any(h not in C[i]['zh'] for h in a): x.append(f"sorot {i} {a} tidak ada di {C[i]['zh']}")
    k = u['kasus']; kasus = None
    if k is None:
        if g.get('awas') and re.search('bukan|jangan|tidak pernah', g['awas'], re.I): x.append('kasus kosong padahal catatan `awas` menyebut bentuk yang salah')
    else:
        if set(k) - {'salah', 'benar', 'arti', 'kenapa', 'tanda'}: x.append(f'kunci kasus asing: {sorted(k)}')
        for n, m in (('salah', 40), ('benar', 40), ('arti', 90), ('kenapa', 190)): teks('kasus.' + n, k.get(n), m)
        if polos(k['salah']) == polos(k['benar']): x.append('kasus: salah sama dengan benar')
        tanda = k.get('tanda') or ['', '']
        if len(tanda) != 2 or tanda[0] not in k['salah'] or tanda[1] not in k['benar']: x.append(f'kasus.tanda {tanda} tidak ada di kalimatnya')
        boleh = ''.join([*g['pola'], g.get('awas', ''), g['inti'], *(c['zh'] for c in C)])
        for n in ('salah', 'benar'):
            for t in anotasi(k[n]):
                w = t['h']
                if not HAN.search(w) or w in boleh or nilai(w) is not None: continue
                if w not in perH and w not in anotasi.glos: x.append(f'kasus.{n}: {w} tidak punya arti di silabus maupun glosarium')
                elif w in perH and perH[w]['l'] > g['level']: x.append(f"kasus.{n}: {w} kata HSK {perH[w]['l']}, polanya HSK {g['level']}")
        kasus = dict(s=anotasi(k['salah']), b=anotasi(k['benar']), a=k['arti'], k=k['kenapa'], **({'t': tanda} if any(tanda) else {}))
    return dict(ke=ke, b=urai), u['catat'], u['sorot'], kasus, x
def muat_urai():
    d = os.path.join(AKAR, 'materi/urai-pola'); return {i: u for f in sorted(os.listdir(d)) if f.endswith('.json') for i, u in jbaca(d, f).items()}
def bangun_urai():
    """hanya memeriksa materi/urai-pola, tidak menulis apa pun"""
    K = kosakata(); perH = Kamus(K); glos = {r[0]: r[1] for r in tsv('glosarium.tsv') if r[0] not in perH}; anotasi = Pemenggal(perH, glos)
    G = {g['id']: g for f in ('pola-1.json', 'pola-2.json') for g in jbaca(AKAR, 'materi', f)}; d = os.path.join(AKAR, 'materi/urai-pola'); rusak = 0
    for l in range(1, 7):
        p = os.path.join(d, f'{l}.json'); U = jbaca(p) if os.path.exists(p) else {}; perlu = [i for i, g in G.items() if g['level'] == l]
        for i in [i for i in U if i not in perlu]: rusak += 1; print(f'  HSK {l} {i}: bukan pola level ini')
        for i in perlu:
            if i not in U: continue
            *_, x = urai_pola(G[i], U[i], [anotasi(c['zh']) for c in G[i]['contoh']], perH, anotasi)
            for m in x: rusak += 1; print(f'  HSK {l} {i}: {m}')
        kurang = [i for i in perlu if i not in U]; print(f"  HSK {l}: {len(perlu) - len(kurang)} dari {len(perlu)} pola" + (f", belum: {' '.join(kurang)}" if kurang else ''))
    if rusak: raise SystemExit(f'{rusak} masalah')

def bangun_data():
    K = kosakata(); perH = Kamus(K); glos = {r[0]: r[1] for r in tsv('glosarium.tsv') if r[0] not in perH}
    anotasi = Pemenggal(perH, glos)

    asal = {s['id']: s for s in jbaca(SB, 'repo-sent/dist/sentences.json')}
    lv = {i: l for l, i in jbaca(AKAR, 'materi/kalimat-pilihan.json')}
    kal = []; lihat = set()
    for r in tsv('kalimat.tsv'):
        if len(r) > 2 and r[2].strip() or r[0] in lihat: continue
        lihat.add(r[0]); s = asal[r[0]]; teks = s['chinese']; T = []; pos = 0
        for t in rapikan(s['tokens']):
            j = teks.find(t['word'], pos)
            if j < 0: raise SystemExit(f'token hilang {r[0]} {t}')
            if j > pos: T += pecah_tanda(teks[pos:j], '')
            p = t['pinyin']; w = perH.get(t['word'])
            if w and len(t['word']) > 1: p = next((k['p'] for k in perH.semua if k['h'] == t['word'] and k['p'] == p.replace(' ', '')), w['p'])   # 地方 dìfang "tempat" dan dìfāng "daerah"
            elif not w: p = p.replace(' ', '') if len(t['word']) < 5 else p
            T.append(dict(h=t['word'], p=p)); pos = j + len(t['word'])
        if pos < len(teks): T += pecah_tanda(teks[pos:], '')
        kal.append(dict(i=r[0], l=lv[r[0]], t=T, a=r[1].strip(), s='hsa'))
    for r in jbaca(AKAR, 'materi/tatoeba.json'):
        if 'buang' in r: continue
        kal.append(dict(i='t'+r['cmn_id'], l=r['level'], t=anotasi(r['zh']), a=r['id'].strip(), s='tat'))
    # frekuensi kata di korpus: urutan belajar dalam satu tema
    fr = collections.Counter(t['word'] for s in asal.values() for t in s['tokens'])
    contoh = collections.defaultdict(dict)
    for s in kal:
        for t in s['t']: contoh[t['h']].setdefault(s['i'], (s, set()))[1].add(datar(t['p']))
    bacaan = collections.defaultdict(set)   # 还 hái dan 还 huán: contohnya harus berbunyi sama
    for k in K: bacaan[k['h']].add(datar(k['p']))
    khusus = {int(r[0]): r[1].split() for r in tsv('contoh-khusus.tsv') if r[0] != '#'}
    for k in K:
        pas = [s for s, bunyi in contoh[k['h']].values() if len(bacaan[k['h']]) < 2 or datar(k['p']) in bunyi]
        if k['i'] in khusus: c = sorted((s for s in pas if s['i'] in khusus[k['i']]), key=lambda s: khusus[k['i']].index(s['i']))
        else:  # yang setara levelnya dulu; kalimat dari level lebih tinggi hanya kalau tidak ada yang lain
            c = sorted((s for s in pas if s['l'] <= max(k['l'], 2)), key=lambda s: (s['s'] != 'hsa', abs(s['l']-k['l']), len(s['t'])))[:3] \
                or sorted(pas, key=lambda s: (s['l'], s['s'] != 'hsa', len(s['t'])))[:3]
        if c: k['c'] = [s['i'] for s in c]
    # kalimat yang disusun untuk aplikasi ini: hanya untuk kata yang tetap kosong, dan tidak menjadi contoh kata lain (满足 artinya bukan 足 yang ini)
    nomor = {k['i']: k for k in K}
    for r in tsv('kalimat-susun.tsv'):
        if r[0] == '#': continue
        k = nomor[int(r[0])]; T = []
        if k.get('c'): print(f"  {k['h']} sudah punya contoh dari sumber; baris {r[0]} di kalimat-susun.tsv dilewati"); continue
        for x in r[1].split('/'):
            h, _, p = x.partition(':'); T.append(dict(h=h, p=p or (anotasi.bunyi(h) if HAN.search(h) else '')))
        if not any(t['h'] == k['h'] and datar(t['p']) == datar(k['p']) for t in T): raise SystemExit(f"kalimat susunan {r[0]} tidak memuat {k['h']} {k['p']}")
        kal.append(dict(i=f"s{k['i']}", l=k['l'], t=T, a=r[2].strip(), s='sus')); k['c'] = [f"s{k['i']}"]

    pola = []; uraian = muat_urai()
    for f in ('pola-1.json', 'pola-2.json'):
        if not os.path.exists(os.path.join(AKAR, 'materi', f)): print('  belum ada', f); continue
        for g in jbaca(AKAR, 'materi', f):
            pola.append(dict(id='p'+g['id'], l=g['level'], judul=g['judul'], pola=g['pola'], inti=g['inti'], **{x: g[x] for x in ('awas', 'awasDari', 'level2025', 'catatanLevel') if g.get(x)}, contoh=[dict(t=anotasi(c['zh']), a=c['id']) for c in g['contoh']], sumber=g['sumber']))
            if g['id'] in uraian:
                q = pola[-1]; urai, catat, sorot, kasus, x = urai_pola(g, uraian[g['id']], [c['t'] for c in q['contoh']], perH, anotasi)
                if x: raise SystemExit(f"urai-pola {g['id']}: {x[0]}")
                q['urai'] = urai
                if kasus: q['kasus'] = kasus
                for c, n, h in zip(q['contoh'], catat, sorot): c.update(**({'c': n} if n else {}), s=h)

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
            cerita.append(dict(id='c'+re.sub('[^a-z0-9]', '', i), l=int(l), j=r['title']['hz'], jp=r['title']['py'], ja=terj[i]['j'], k=[dict(t=[t for w in s['words'] for x in ([('才', 'cái'), ('能', 'néng')] if w['py'] == 'cái néng' else [(w['hz'], w['py'])]) for t in pecah_tanda(*x)], a=terj[i][n]) for n, s in enumerate(r['sentences'])]))

    soal = jbaca(AKAR, 'materi/soal-bacaan.json')
    for c in cerita:
        for q in soal.get(c['id'], []):
            if len(set(q['o'])) != 4 or not 0 <= q['b'] < 4 or not 0 <= q['k'] < len(c['k']): raise SystemExit(f"soal bacaan rusak: {c['id']} {q['t']}")
    asing = set(soal) - {c['id'] for c in cerita}
    if asing: raise SystemExit(f'soal untuk bacaan yang tidak ada: {asing}')
    jtulis('data/soal-bacaan.json', soal)

    dialog = []; p = os.path.join(AKAR, 'materi', 'dialog.json')
    if os.path.exists(p):
        D = jbaca(p); periksa_dialog(D, perH, glos, anotasi)
        dialog = [dict(i=d['id'], l=d['level'], k=[dict(s=x['s'], t=anotasi(x['zh']), a=x['id'].strip()) for x in d['baris']], q=dict(t=anotasi(d['tanya']['zh']), a=d['tanya']['id'].strip()), o=[dict(h=x['zh'], a=x['id'].strip()) for x in d['o']], b=d['b']) for d in D]
    else: print('  belum ada dialog.json')

    pau = audio_peta()
    for k in K:
        if k['i'] in pau['kata']: k['au'] = pau['kata'][k['i']]
    for s in kal:
        if s['i'] in pau['kalimat']: s['au'] = pau['kalimat'][s['i']]
    teks = lambda x: ''.join(t['h'] for t in x['t'])
    rekaman = {teks(s): s['au'] for s in kal if 'au' in s}
    for c in (c for p in pola for c in p['contoh']):   # contoh pola yang juga kalimat hsk-sentences-audio memakai audionya
        if teks(c) in rekaman: c['au'] = rekaman[teks(c)]
    kasus = {f"pola:{p['id']}:kasus": p['kasus'] for p in pola if 'kasus' in p}   # kalimat benarnya; yang sama dengan contohnya meminjam suara contoh itu di aplikasi
    for k in kasus.values():
        if teks(dict(t=k['b'])) in rekaman: k['au'] = rekaman[teks(dict(t=k['b']))]
    # suara sintetis (paket x*) hanya mengisi yang belum punya rekaman; tandanya `sin`
    isi = kasus | {f"kata:{k['i']}": k for k in K} | {f"kal:{s['i']}": s for s in kal} | {f"cerita:{c['id']}:{n}": k for c in cerita for n, k in enumerate(c['k'])} | {f"pola:{p['id']}:{n}": c for p in pola for n, c in enumerate(p['contoh'])} \
        | {f"dialog:{d['i']}:{n}": k for d in dialog for n, k in enumerate(d['k'])} | {f"dialog:{d['i']}:t": d['q'] for d in dialog}
    sin = sintetis(); usang = [k for k in sin if k not in isi]
    if usang: print(f'  {len(usang)} suara sintetis tanpa isi, dilewati:', *usang[:5])
    for k, v in sin.items():
        if k in isi and 'au' not in isi[k]: isi[k].update(au=v[:3], sin=1)   # angka keempat (lulus nada ketat) hanya catatan pembuatnya; Garis Nada dan Dikte tidak memakai suara sintetis sama sekali
    tanpa = collections.Counter(t['h'] for t in (t for b in [s['t'] for s in kal] + [c['t'] for p in pola for c in p['contoh']] + [t for p in pola for t in ([p['kasus']['s'], p['kasus']['b']] if 'kasus' in p else [])] + [k['t'] for c in cerita for k in c['k']] + [x['t'] for d in dialog for x in [*d['k'], d['q']]] for t in b) if HAN.search(t['h']) and t['h'] not in perH and t['h'] not in glos)
    if tanpa: raise SystemExit(f'{len(tanpa)} potongan kata tanpa arti; tambahkan ke materi/glosarium.tsv: ' + ' '.join(tanpa))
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
    z = jtulis('data/dialog.json', dialog); bersuara = sum(all('au' in x for x in [*d['k'], d['q']]) for d in dialog)
    print(f"  dialog: {sum(d['i'][0] == 'd' for d in dialog)} percakapan, {sum(d['i'][0] == 'm' for d in dialog)} monolog, {bersuara} bersuara lengkap, {z//1024} KB")
    jtulis('data/glosarium.json', glos)
    # kontributor Tatoeba untuk halaman Sumber: [nama, id kalimat Mandarin...] dan [nama, id kalimat Indonesia...]
    orang = dict(zh=collections.defaultdict(list), id=collections.defaultdict(list)); sunting = 0
    for r in jbaca(AKAR, 'materi/tatoeba.json'):
        if 'buang' in r: continue
        orang['zh'][r['cmn_user']].append(int(r['cmn_id'])); sunting += r.get('disunting', False)
        if 'ind_id' in r: orang['id'][r['ind_user']].append(int(r['ind_id']))   # tanpa ind_id: terjemahannya disusun untuk aplikasi ini
    rapi = {b: sorted(([n, *sorted(set(i))] for n, i in o.items()), key=lambda x: (-len(x), x[0].lower())) for b, o in orang.items()}
    suara = collections.defaultdict(list)   # rekaman Lingua Libre: [nama, lisensi, [hanzi, nama berkas di Commons]...]
    for r in jbaca(AKAR, 'materi/rekaman-wiki.json'): suara[r['oleh'], r['lisensi']].append([r['h'], r['berkas']])
    jtulis('data/kontributor.json', dict(kalimat=sum(s['s'] == 'tat' for s in kal), disunting=sunting, **rapi, rekaman=[[*o, *x] for o, x in sorted(suara.items(), key=lambda x: -len(x[1]))]))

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
def sintetis():
    """peta suara sintetis {kunci: [paket x*, mulai, lama]}; nomor pola boleh ditulis 1-36 atau p1-36"""
    p = os.path.join(AKAR, 'materi', 'suara-sintetis.json')
    return {re.sub('^pola:p?', 'pola:p', k): v for k, v in jbaca(p).items()} if os.path.exists(p) else {}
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
    # Paket lama dipakai lagi apa adanya: hanya rekaman yang belum ada di peta yang dirakit, jadi berkas
    # yang tidak berubah tidak ikut berganti di git. Rakit semuanya dari awal: ULANG=1
    peta = audio_peta() if not os.environ.get('ULANG') else dict(kata={}, kalimat={})
    punya = {f[:-4] for f in os.listdir(KE + '/audio')} if os.path.isdir(KE + '/audio') else set()
    kerja = []; kata = []
    def bagi(jenis, awal, x, isi):
        """x = [(kunci, berkas)]; yang sudah ada di paket dilewati, sisanya masuk paket bernomor baru"""
        lama = {i: v for i, v in peta[jenis].items() if v[0].startswith(awal + '-')}; ada_x = dict(x)
        for i in lama:
            if lama[i][0] not in punya or i not in ada_x: del peta[jenis][i]
        baru = [(i, f) for i, f in x if i not in peta[jenis]]
        n = max([int(v[0].split('-')[1]) for v in lama.values()], default=-1) + 1
        kerja.extend((jenis, f'{awal}-{n + j//isi}', baru[j:j+isi], '32k') for j in range(0, len(baru), isi))
    for k in kosakata():
        f = None
        if len(k['h']) == 1:
            b, n = suku_nomor(k['p']); c = f'cmn-{b}{n}.mp3'
            if n < 5 and c in sk: f = f'{A}/syllabs/{c}'
        if not f and f"cmn-{k['h']}.mp3" in ada: f = f"{A}/hsk/cmn-{k['h']}.mp3"
        if f: kata.append((k['l'], k['i'], f))
    for l in range(1, 7): bagi('kata', f'k{l}', [(i, f) for a, i, f in kata if a == l], 50)
    # kata yang tidak ada di Audio-cmn: rekaman relawan Lingua Libre di Wikimedia Commons, di paket tersendiri (ll-*)
    punya_kata = {i for _, i, _ in kata}; wiki = [(r['i'], f"{SB}/commons/{r['berkas']}") for r in jbaca(AKAR, 'materi/rekaman-wiki.json') if r['i'] not in punya_kata]
    if not all(os.path.exists(f) for _, f in wiki):  # berkas mentahnya tidak diunduh (REKAMAN=1): paket ll yang ada dipertahankan
        peta['kata'].update({i: v for i, v in audio_peta()['kata'].items() if v[0].startswith('ll-')})
        kurang = [f for i, f in wiki if i not in peta['kata'] and not os.path.exists(f)]
        if kurang: raise SystemExit(f'{len(kurang)} rekaman belum diunduh; jalankan REKAMAN=1 mandarin/alat/ambil_sumber.sh')
    bagi('kata', 'll', wiki, 50)
    lv = jbaca(AKAR, 'materi/kalimat-pilihan.json'); buang = {r[0] for r in tsv('kalimat.tsv') if len(r) > 2 and r[2].strip()}
    for l in range(1, 7):
        x = list(dict.fromkeys(i for a, i in lv if a == l and i not in buang))
        bagi('kalimat', f's{l}', [(i, f'{SB}/repo-sent/dist/audio/{i}.mp3') for i in x], 25)
    s4 = collections.defaultdict(dict)
    for f in sk:
        m = re.match(r'cmn-([a-z]+)([1-4])\.mp3$', f)
        if m: s4[m[1]][m[2]] = f
    dasar = 'ma ba pa da ta ga ka fa la na bi pi di ti ni li mi ji qi xi zi ci si zhi chi shi ri bu pu du tu gu ku hu lu zhu chu shu ju qu xu yu ye wo yi wu ai ei ao bao pao mao dao tao gao kao hao zhao chao shao rao zao cao sao jiao qiao xiao liao fan tan man lan han ren men wen zhen shen chen cen jin qin xin lin zhang chang shang tang tong dong zhong chong jiang qiang xiang jie qie xie zhou chou shou guo huo duo tuo zhe che she ge ke he le jia qia xia'.split()
    x = {b+n: f'{A}/syllabs/{s4[b][n]}' for b in dasar if len(s4.get(b, {})) == 4 for n in '1234'}
    # tombol pembanding di Dikte: suku yang sering muncul di kalimat, dan semua suku ber-ü. Di nama berkas sumbernya ü ditulis v.
    dipakai = {i for _, i in lv} - buang
    pakai = collections.Counter(suku_nomor(s) for r in jbaca(SB, 'repo-sent/dist/sentences.json') if r['id'] in dipakai for t in r['tokens'] for s in t['pinyin'].split())
    for (b, n), kali in sorted(pakai.items(), key=lambda y: -y[1]):
        if kali >= 10 and str(n) in s4.get(b, {}): x.setdefault(f"{b.replace('v', 'ü')}{n}", f'{A}/syllabs/{s4[b][str(n)]}')
    for b in ('lv', 'nv', 'lve', 'nve'):
        for n, f in s4[b].items(): x.setdefault(b.replace('v', 'ü') + n, f'{A}/syllabs/{f}')
    if os.path.exists(f'{A}/hsk/cmn-句.mp3'): x.setdefault('ju4', f'{A}/hsk/cmn-句.mp3')   # tidak ada di folder syllabs
    peta['suku'] = jbaca(KE, 'data/suku.json') if os.path.exists(KE + '/data/suku.json') and not os.environ.get('ULANG') else {}
    bagi('suku', 'n', list(x.items()), 60)
    with ThreadPoolExecutor(4) as ex:
        for (j, *_), o in zip(kerja, ex.map(lambda w: paket(w[1], w[2], w[3]), kerja)): peta[j].update(o)
    pakai = {v[0] for o in peta.values() for v in o.values()}
    for f in os.listdir(KE + '/audio'):  # paket yang tidak dirujuk lagi; x* milik suara_sintetis.py
        if f.endswith('.mp3') and f[:-4] not in pakai and f[0] != 'x': os.remove(f'{KE}/audio/{f}')
    jtulis('data/suku.json', peta.pop('suku'))
    json.dump(peta, open(os.path.join(AKAR, 'materi', 'audio-peta.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('  paket baru', len(kerja), 'dari', len(pakai), 'kata', len(peta['kata']), 'kalimat', len(peta['kalimat']), 'MB', sum(os.path.getsize(KE+'/audio/'+f) for f in os.listdir(KE+'/audio') if f[0] != 'x')/1e6)

# ── huruf ────────────────────────────────────────────────────────────────
def huruf_dasar():
    """(berkas ttf, aksara yang dipunyainya). woff2 dibuka sekali saja: memotong huruf langsung darinya makan beberapa menit per paket"""
    from fontTools.ttLib import TTFont
    d = os.path.join(SB, 'wenkai.ttf')
    if not os.path.exists(d):
        f = TTFont(os.path.join(SB, 'wenkai.woff2')); f.flavor = None; f.save(d + '.sebagian'); os.replace(d + '.sebagian', d)
    return d, set(TTFont(d, lazy=True).getBestCmap())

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
    punya = huruf_dasar()[1]; K = {c: k for c, k in K.items() if all(ord(b) in punya for b in k['b'])}  # uraian yang memakai aksara di luar huruf buku ini dibuang
    print('  aksara', len(peta), 'paket', len(set(peta.values())), f'{tot/1e6:.1f} MB; komponen', len(K), jtulis('data/komponen.json', K)//1024, 'KB')

def bangun_font():
    dasar, punya = huruf_dasar(); teks = set()
    for d, _, fs in os.walk(KE + '/data'):
        for f in fs:
            if 'goresan' not in d and f != 'kontributor.json': teks |= set(open(os.path.join(d, f), encoding='utf-8').read())
    for d, _, fs in os.walk(os.path.join(AKAR, 'src')):
        for f in fs: teks |= set(open(os.path.join(d, f), encoding='utf-8').read())
    _, lv = aksara(); latin = {chr(c) for c in range(0x20, 0x250)} | set('–—‘’“”…·×✓✗→←↑↓•')
    inti = latin | {c for c in teks if not HAN.match(c) and ord(c) > 0x2000} | {c for c in lv if lv[c] <= 2} | set('全一二三四五六田字格本')
    sisa = {c for c in teks if HAN.match(c) or 0x2e80 <= ord(c) < 0x3000 or 0x31c0 <= ord(c) < 0x3200 or 0x3400 <= ord(c) < 0x4e00} - inti
    b3 = {c for c in sisa if lv.get(c, 9) <= 4}; b6 = sisa - b3; css = []
    for n, s in ((1, inti), (2, b3), (3, b6)):
        s = {c for c in s if ord(c) in punya}; o = f'{KE}/font/wenkai-{n}.woff2'; os.makedirs(KE+'/font', exist_ok=True)
        subprocess.run([sys.executable, '-m', 'fontTools.subset', dasar, '--unicodes=' + ','.join('%X' % ord(c) for c in sorted(s)), '--flavor=woff2', f'--output-file={o}', '--layout-features=*'], check=True)
        u = sorted(ord(c) for c in s); r = []
        for c in u:
            if r and r[-1][1] == c-1: r[-1][1] = c
            else: r.append([c, c])
        css.append("@font-face{font-family:WenKai;src:url(/mandarin/font/wenkai-%d.woff2) format('woff2');font-display:swap;unicode-range:%s}" % (n, ','.join('U+%X' % a if a == b else 'U+%X-%X' % (a, b) for a, b in r)))
        print('  font', n, len(s), 'glif', os.path.getsize(o)//1024, 'KB')
    open(os.path.join(AKAR, 'src/huruf.css'), 'w').write('/* dibuat oleh alat/bangun_data.py font */\n' + '\n'.join(css) + '\n')

if __name__ == '__main__':
    for t in sys.argv[1:] or ['audio', 'data', 'goresan', 'font']:
        print(t); globals()['bangun_' + t]()
