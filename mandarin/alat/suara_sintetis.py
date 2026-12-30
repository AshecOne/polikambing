#!/usr/bin/env python3
"""Suara sintetis untuk kata, bacaan, contoh pola, dialog Tes, dan kalimat yang tidak punya rekaman.

Mesin: Kokoro-82M v1.1-zh, bobot dan suara bawaannya berlisensi Apache 2.0 (huggingface.co/hexgrad/Kokoro-82M-v1.1-zh).
Yang diberikan ke mesin bukan hanzi, melainkan bunyi tiap suku beserta nadanya, dihitung dari pinyin di data. Jadi aksara
berbunyi ganda tidak ditebak mesin. Hasilnya diperiksa komputer (lihat periksa()), belum didengar orang.

Jalankan ulang (hanya yang belum ada atau teksnya berubah; boleh dihentikan dan dilanjutkan kapan saja):
  sumber/m-suara/venv/bin/python mandarin/alat/suara_sintetis.py [hsk12|bacaan|hsk3456|pola|dialog|kalimat]...
Sebelumnya bangun_data.py data (supaya l*.json memuat teks terbaru), sesudahnya sekali lagi (supaya petanya terpasang).
Hanya memaketkan ulang: tambahkan --kemas. Semua paket dari awal: ULANG=1.
Mencoba lagi yang gagal: --ulang-gagal. Suara dan laju yang sudah gagal tidak diulang; yang dicoba semua suara lain (LANJUT), dengan batas
pemeriksaan yang sama. Boleh dibagi ke beberapa proses: --bagian 0/3, --bagian 1/3, dst. Hasilnya digabung saat dijalankan tanpa --bagian.

Menyiapkan mesin (sekali, sekitar 12 GB, di luar git, perlu GPU):
  uv venv --python 3.10 sumber/m-suara/venv
  uv pip install --python sumber/m-suara/venv/bin/python torch torchaudio kokoro==0.9.4 "misaki[zh]" faster-whisper praat-parselmouth pypinyin
  hf download hexgrad/Kokoro-82M-v1.1-zh --revision 01e7505bd6a7a2ac4975463114c3a7650a9f7218 --local-dir sumber/m-suara/kokoro
  hf download Systran/faster-whisper-large-v3 --local-dir sumber/m-suara/whisper
  sumber/m-suara/nada.pt = pengenal nada, dilatih dari rekaman Audio-CMN dan kalimat yang sudah bersuara (sumber/m-suara/uji/model3.py)

Hasil: public/mandarin/audio/x*.mp3 dan materi/suara-sintetis.json {kunci: [paket, mulai, lama]}. Angka keempat bernilai 1
hanya pada kata yang nadanya lulus pemeriksaan ketat, jadi boleh dipakai Garis Nada dan Dikte.
"""
import collections, functools, hashlib, json, os, re, subprocess, sys, unicodedata
import numpy as np
from pypinyin import pinyin, Style, pinyin_dict
from pypinyin.contrib.tone_convert import to_finals_tone3, to_normal
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = os.path.join(os.environ.get('SUMBER', os.path.join(os.path.dirname(AKAR), 'sumber')), 'm-suara')
AUDIO = os.path.join(os.path.dirname(AKAR), 'public/mandarin/audio'); PETA_JSON = os.path.join(AKAR, 'materi/suara-sintetis.json')
os.environ.setdefault('TORCH_HOME', os.path.join(SB, 'torch'))
LJ = 24000; LAJU = os.environ.get('LAJU', '24k')
# (suara, laju bicara) yang dicoba berurutan sampai lulus
VARIAN = [(f'zf_{n}', 1) for n in '001 038 076 032 047 042 028 024 036 078 079 090 051 074 072 018 083'.split()] + [('zm_033', 1), ('zm_091', 1), ('zm_034', 1), ('zf_001', .85), ('zf_038', 1.15)]
# dialog di Tes: satu suara tetap per tokoh, tingginya berjauhan (semiton dari 100 Hz): perempuan 16 ke atas, narator 12, laki-laki 5 ke bawah
TOKOH = {'p': 'zf_077 zf_038 zf_073 zf_067 zf_085'.split(), 'l': 'zm_011 zm_034 zm_068 zm_025 zm_054 zm_100'.split(), 't': ['zf_036']}
LAJU_TOKOH = (1, .93, 1.07, .86)

# ── pinyin -> bunyi mesin ────────────────────────────────────────────────
HAN=re.compile('[\u4e00-\u9fff]')
PETA={"b":"ㄅ","p":"ㄆ","m":"ㄇ","f":"ㄈ","d":"ㄉ","t":"ㄊ","n":"ㄋ","l":"ㄌ","g":"ㄍ","k":"ㄎ","h":"ㄏ","j":"ㄐ","q":"ㄑ","x":"ㄒ","zh":"ㄓ","ch":"ㄔ","sh":"ㄕ","r":"ㄖ","z":"ㄗ","c":"ㄘ","s":"ㄙ","a":"ㄚ","o":"ㄛ","e":"ㄜ","ie":"ㄝ","ai":"ㄞ","ei":"ㄟ","ao":"ㄠ","ou":"ㄡ","an":"ㄢ","en":"ㄣ","ang":"ㄤ","eng":"ㄥ","er":"ㄦ","i":"ㄧ","u":"ㄨ","v":"ㄩ","ii":"ㄭ","iii":"十","ve":"月","ia":"压","ian":"言","iang":"阳","iao":"要","in":"阴","ing":"应","iong":"用","iou":"又","ong":"中","ua":"穵","uai":"外","uan":"万","uang":"王","uei":"为","uen":"文","ueng":"瓮","uo":"我","van":"元","vn":"云"}
SUKU={to_normal(x) for v in pinyin_dict.pinyin_dict.values() for x in v.split(',')} | {'lv','nv','lve','nve','lüe','nüe','lü','nü'}
SUKU={s for s in (x.replace('v','ü') for x in SUKU) if re.fullmatch('[a-zü]+',s) and not re.fullmatch('[bcdfghjklmnpqrstwxyz]+',s)}|{'n','ng'}-{'n','ng'}
NADA={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4}
def lepas(s):
    d=unicodedata.normalize('NFD',s.lower()); n=[NADA[c] for c in d if c in NADA]
    return unicodedata.normalize('NFC',''.join(c for c in d if c not in NADA)), (n[0] if n else 5), len(n)
def belah(p,n):
    """semua cara membelah pinyin jadi n suku"""
    p=unicodedata.normalize('NFC',p.lower()); bag=[b for b in re.split("[\\s'’·\\-/]+",p) if b]
    hasil=[]
    def jalan(i,pos,out):
        if len(out)>n: return
        if i==len(bag):
            if len(out)==n: hasil.append(list(out))
            return
        b=bag[i]
        if pos==len(b): jalan(i+1,0,out); return
        for e in range(min(len(b),pos+7),pos,-1):
            pol,t,m=lepas(b[pos:e])
            if m<=1 and pol in SUKU: out.append((pol,t)); jalan(i,e,out); out.pop()
    jalan(0,0,[]); return hasil
def belah1(h,p):
    """[(suku, nada, erhua)] untuk satu potongan kata"""
    p=p.split('/')[0]; n=len(HAN.findall(h))
    def pilih(p,n):
        r=belah(p,n)
        if len(r)>1:
            bag=re.split("[\\s'’·\\-/]+",p.lower()); awal={0}
            r2=[x for x in r if not any(s[0] in 'aeo' for s in _dalam(x,bag))]; r=r2 or r
        return r[0] if r else None
    def _dalam(x,bag):
        out=[];b=0;pos=0;L=[len(unicodedata.normalize('NFC',y)) for y in bag if y]
        for s,_ in x:
            if pos: out.append(s)
            pos+=len(s)
            if b<len(L) and pos>=L[b]: pos=0;b+=1
        return out
    if h=='嗯': return [('en',4,False)]
    r=pilih(p,n); er=False
    # 儿 di akhir kata melebur ke suku sebelumnya, kecuali kata yang memang berarti anak
    if h[-1:]=='儿' and len(h)>1 and h not in ANAK:
        if r and r[-1][0]=='er' and r[-1][1] in (2,5): r=r[:-1]; er=True
        elif not r: r=pilih(re.sub('r$','',p),n-1); er=bool(r)
    if not r: return None
    return [(s,t,er and i==len(r)-1) for i,(s,t) in enumerate(r)]
ANAK={'女儿','婴儿','少儿','幼儿','孤儿','儿','男儿','新生儿','混血儿'}
ANGKA='〇零一二三四五六七八九十百千万亿两'
def bilangan(s,nanti=''):
    if s in('119','110','120','114') : return s.replace('1','幺').replace('2','二').replace('9','九').replace('0','零').replace('4','四')
    n=int(s); D='零一二三四五六七八九'
    if len(s)==4 and nanti.startswith('年'): return ''.join(D[int(c)] for c in s)
    def kecil(n,dalam=False):
        o='';nol=False
        for v,u in((1000,'千'),(100,'百'),(10,'十'),(1,'')):
            q,n=divmod(n,v)
            if q: o+=('零' if nol and o else '')+('' if v==10 and q==1 and not o and not dalam else D[q])+u; nol=False
            elif o or dalam: nol=True
        return o
    if n==0: return '零'
    a,b=divmod(n,10000); return (kecil(a)+'万' if a else '')+(kecil(b,bool(a)) if b else '')
ANGKA_PY=dict(zip('零一二三四五六七八九十百千万幺','líng yī èr sān sì wǔ liù qī bā jiǔ shí bǎi qiān wàn yāo'.split()))
JEDA={'，':', ','。':'. ','？':'? ','！':'! ','、':', ','；':'; ','：':': '}
def bunyikan(T, percaya=frozenset()):
    """[{h,p}] -> (fonem, suku). suku = dict(h, s, t0 nada kamus, t nada terdengar, lentur, kata, a, b posisi fonem)"""
    S=[]; urut=[]   # urut: ('s',idx) atau ('t',tanda)
    for n,t in enumerate(T):
        h,p=t['h'],t['p']
        if re.fullmatch(r'\d+',h):
            h=bilangan(h,T[n+1]['h'] if n+1<len(T) else ''); p="'".join(ANGKA_PY[c] for c in h)
        if not p or not HAN.search(h):
            if re.search('[A-Za-z0-9]',h): return None
            j=next((JEDA[c] for c in h if c in JEDA),None)
            if j: urut.append(('t',j))
            continue
        r=belah1(h,p)
        if r is None: return None
        H=HAN.findall(h)
        for i,(s,nada,er) in enumerate(r):
            urut.append(('s',len(S))); S.append(dict(h=H[i]+('儿' if er else ''),s=s,t=nada,er=er,kata=n,i=i,n=len(r),lentur=False,percaya=h in percaya and h not in('一','不')))
    # batas frasa
    frasa=[];kini=[]
    for j,x in urut:
        if j=='s': kini.append(x)
        elif kini: frasa.append(kini);kini=[]
    if kini: frasa.append(kini)
    for a,b in zip(S,S[1:]):   # 睡不着: zháo, bukan partikel zhe
        if a['h']=='不' and b['h']=='着': b.update(s='zhao',t=2)
    for F in frasa:
        for q in range(len(F)-1,-1,-1):   # sandi 一 dan 不, dari belakang
            s=S[F[q]]; d=S[F[q-1]] if q else None; b=S[F[q+1]] if q+1<len(F) else None
            if s['h']=='一' and s['t']==1 and not s['percaya']:
                if d and b and d['h']==b['h'] and d['h'] not in ANGKA: s['t']=5
                elif not b or b['h'] in '〇零一二三四五六七八九月号楼' or d and (d['h'] in ANGKA+'第初周期唯统专' or d['h']=='不'): pass
                else: s['t']=2 if b['t']==4 or b['h']=='个' else 4
            if s['h']=='不' and s['t'] in(2,4) and not s['percaya']:
                if d and b and d['h']==b['h']: s['t']=5
                else: s['t']=2 if b and b['t']==4 else 4
    for s in S: s['t0']=s['t']
    for F in frasa:   # sandi nada 3
        kel={}
        for x in F: kel.setdefault(S[x]['kata'],[]).append(x)
        for K in kel.values():   # di dalam kata
            if len(K)==3 and all(S[x]['t']==3 for x in K) and S[K[0]]['h'] in '小老纸总女好有很两几每想买我你': S[K[1]]['t']=2
            else:
                for a,b in zip(K,K[1:]):
                    if S[a]['t']==3 and S[b]['t0']==3: S[a]['t']=2
            for a,b in zip(K,K[1:]):
                if S[a]['t']==3 and S[b]['t']==5 and (S[a]['h']==S[b]['h'] and S[a]['h'] not in '姐奶姥' or S[a]['h']+S[b]['h'] in('哪里','小姐','手里','老鼠')): S[a]['t']=2
        W=list(kel.values()); q=0
        while q+1<len(W):   # dua kata satu suku yang berurutan
            a,b=W[q],W[q+1]
            if len(a)==len(b)==1 and S[a[0]]['t']==S[b[0]]['t']==3: S[a[0]]['t']=2; S[a[0]]['lentur']=True; q+=2
            else: q+=1
        for a,b in zip(W,W[1:]):   # sisa pertemuan nada 3 antarkata
            if S[a[-1]]['t']==3 and S[b[0]]['t']==3: S[a[-1]]['t']=2; S[a[-1]]['lentur']=True
    out='';lalu=None
    for j,x in urut:
        if j=='t':
            if out: out=out.rstrip(' ,.?!;:')+x
            lalu=None; continue
        s=S[x]
        if lalu is not None and s['kata']!=lalu: out+='/'
        lalu=s['kata']; ini,fin=fonem(s['s'])
        if s['er']: fin='er' if fin=='e' else fin
        s['a']=len(out); out+=PETA.get(ini,'')+PETA[fin]+('R' if s['er'] and fin!='er' else '')+str(s['t']); s['b']=len(out)
    return out.strip(),S
@functools.lru_cache(None)
def fonem(s):
    ini=re.match('zh|ch|sh|[bpmfdtnlgkhjqxrzcs]|',s)[0]
    f=re.sub(r'\d','',to_finals_tone3(s,strict=True,neutral_tone_with_five=True)).replace('ü','v')
    if f=='i' and ini in('z','c','s'): f='ii'
    elif f=='i' and ini in('zh','ch','sh','r'): f='iii'
    return ini,f

# ── isi yang perlu suara ─────────────────────────────────────────────────
def isi():
    """(golongan, kelompok paket, kunci, potongan kata) menurut urutan kerja"""
    L = {l: json.load(open(os.path.join(os.path.dirname(AKAR), f'public/mandarin/data/l{l}.json'), encoding='utf-8')) for l in range(1, 7)}
    silabus = {k['h'] for d in L.values() for k in d['kata']}
    perlu = lambda x: 'au' not in x or x['au'][0][0] == 'x'
    teks = lambda t: ''.join(x['h'] for x in t)
    kata = lambda gol, ls: [(gol, f'kata{l}', f"kata:{k['i']}", [k]) for l in ls for k in L[l]['kata'] if perlu(k)]
    return silabus, [*kata('hsk12', (1, 2)),
        *(('bacaan', c['id'], f"cerita:{c['id']}:{n}", k['t']) for d in L.values() for c in d['cerita'] for n, k in enumerate(c['k']) if perlu(k)),
        *kata('hsk3456', (3, 4, 5, 6)),
        *(('pola', f'pola{l}', f"pola:{p['id']}:{n}", c['t']) for l, d in L.items() for p in d['pola'] for n, c in enumerate(p['contoh']) if perlu(c)),
        *(('pola', f'kasus{l}', f"pola:{p['id']}:kasus", p['kasus']['b']) for l, d in L.items() for p in d['pola'] if 'kasus' in p and perlu(p['kasus']) and teks(p['kasus']['b']) not in {teks(c['t']) for c in p['contoh']}),
        *((('dialog', f"dialog{d['l']}", f"dialog:{d['i']}:{n}", k['t']) for d in dialog() for n, k in [*enumerate(d['k']), ('t', d['q'])])),
        *(('kalimat', f'kal{l}', f"kal:{s['i']}", s['t']) for l, d in L.items() for s in d['kalimat'] if perlu(s))]
def dialog():
    p = os.path.join(os.path.dirname(AKAR), 'public/mandarin/data/dialog.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else []

# ── mesin ────────────────────────────────────────────────────────────────
@functools.lru_cache(None)
def alat():
    import torch, torchaudio
    from kokoro import KModel
    from faster_whisper import WhisperModel
    M = []
    for q in torch.load(f'{SB}/nada.pt'):
        L = torch.nn.Linear; D = lambda: torch.nn.Dropout(.15); G = torch.nn.GELU
        m = torch.nn.Sequential(L(45, 192), G(), D(), L(192, 192), G(), D(), L(192, 5)).cuda().eval(); m.load_state_dict(q); M.append(m)
    B = torchaudio.pipelines.MMS_FA
    return dict(kokoro=KModel(repo_id='hexgrad/Kokoro-82M-v1.1-zh', config=f'{SB}/kokoro/config.json', model=f'{SB}/kokoro/kokoro-v1_1-zh.pth').cuda().eval(),
        whisper=WhisperModel(f'{SB}/whisper', device='cuda', compute_type='float16'), nada=M, selaras=B.get_model().cuda().eval(), label={c: i for i, c in enumerate(B.get_labels())})
@functools.lru_cache(None)
def suara(v):
    import torch
    return torch.load(f'{SB}/kokoro/voices/{v}.pt', weights_only=True)
def ucap(f, v, laju):
    m = alat()['kokoro']; asing = [c for c in f if c not in m.vocab]
    if asing: raise SystemExit(f'bunyi tidak dikenal mesin: {asing} di {f}')
    r = suara(v); return m(f, r[min(len(r), len(f)) - 1], laju).numpy()
def rapi(x):
    """potong hening dan samakan kerasnya; rumusnya sama dengan pcm() di bangun_data.py"""
    w = LJ//100; n = len(x)//w; e = np.sqrt((x[:n*w].reshape(n, w)**2).mean(1)); m = np.where(e > max(e.max()*0.03, 0.002))[0]
    if len(m): x = x[max(0, m[0]-3)*w:(m[-1]+7)*w]
    ucap = e[e > e.max()*0.1]; g = 0.11/(np.sqrt((ucap**2).mean())+1e-6)
    return x*min(g, 0.97/(np.abs(x).max()+1e-6))

# ── pemeriksaan ──────────────────────────────────────────────────────────
def selaras(x, suku):
    """batas waktu tiap suku (detik) lewat penyelarasan paksa"""
    import torch, torchaudio.functional as F
    A = alat()
    with torch.inference_mode(): em = torch.log_softmax(A['selaras'](torch.from_numpy(x)[None].cuda())[0], -1)
    tok = [A['label'][c] for s in suku for c in s.replace('ü', 'u')]
    if em.shape[1] < len(tok)*1.3+2: return None
    try: a, sk = F.forced_align(em, torch.tensor([tok], device='cuda'))
    except RuntimeError: return None
    sp = F.merge_tokens(a[0], sk[0].exp()); r = len(x)/em.shape[1]/16000; out = []; q = 0
    for s in suku: g = sp[q:q+len(s)]; q += len(s); out.append([g[0].start*r, g[-1].end*r])
    for i in range(len(out)-1): t = (out[i][1]+out[i+1][0])/2; out[i][1] = out[i+1][0] = t
    out[0][0] = max(0, out[0][0]-.03); out[-1][1] = min(len(x)/16000, out[-1][1]+.25)
    return out
def f0(x, sr):
    import parselmouth
    p = parselmouth.Sound(x.astype(np.float64), sr).to_pitch_ac(time_step=.005, pitch_floor=75, pitch_ceiling=500, voicing_threshold=.35, octave_jump_cost=.6, voiced_unvoiced_cost=.1)
    f = p.selected_array['frequency']; t = p.xs(); w = int(sr*.0125)
    e = np.array([np.sqrt((x[max(0, int(a*sr)-w):int(a*sr)+w]**2).mean()) if int(a*sr) < len(x) else 0 for a in t]); ok = (f > 0) & (e > e.max()*.04)
    return t, np.where(ok, 12*np.log2(np.maximum(f, 1)/100), np.nan)
def skala(z): return np.median(z), max(1.5, (np.percentile(z, 90)-np.percentile(z, 15))/2)
def peluang_nada(x, S, jangkau):
    """peluang nada yang seharusnya, per suku, menurut garis tinggi suaranya; 0 kalau tidak terlacak"""
    import torch
    sg = selaras(x, [s['s'] for s in S]); t, st = f0(x, 16000); T = [s['t'] for s in S]
    if sg is None or (~np.isnan(st)).sum() < 5: return [0.]*len(S)
    p, l = jangkau; K = []
    for a, b in sg:
        m = (t >= a) & (t < b) & ~np.isnan(st)
        if m.sum() < 5: K.append(None); continue
        tt, y = t[m], (st[m]-p)/l; y = np.array([np.median(y[max(0, i-2):i+3]) for i in range(len(y))]); K.append((np.interp(np.linspace(tt[0], tt[-1], 9), tt, y), tt[-1]-tt[0], b-a))
    satu = lambda ok, t: [float(ok and t == q) for q in range(1, 6)]; out = []
    for i, y in enumerate(K):
        if y is None: out.append(0.); continue
        a = K[i-1] if i else None; b = K[i+1] if i+1 < len(K) else None
        v = [*y[0], *(a[0] if a else [0]*9), *(b[0] if b else [0]*9), bool(a), bool(b), y[1]*4, y[2]*4, (a[1]*4 if a else 0), (b[1]*4 if b else 0), *satu(i, T[i-1]), *satu(i+1 < len(T), T[i+1] if i+1 < len(T) else 0), i == 0, i == len(T)-1]
        with torch.no_grad(): out.append(float(torch.stack([m(torch.tensor([v], dtype=torch.float32, device='cuda')).softmax(-1) for m in alat()['nada']]).mean(0)[0, T[i]-1]))
    return out
@functools.lru_cache(None)
def jangkauan(v):
    """tengah dan lebar nada pembicara, dari beberapa kata ukur"""
    z = np.concatenate([f0(ke16(rapi(ucap(f, v, 1))), 16000)[1] for f in ('ㄔㄠ1ㄕ十4', 'ㄇㄣ2ㄆ要4', 'ㄋㄞ3ㄔㄚ2', 'ㄅㄞ2ㄙㄜ4', 'ㄗㄡ3ㄌㄨ4', 'ㄍㄠ1ㄊㄝ3', 'ㄅ应1ㄒ阳1', 'ㄐㄝ3ㄇㄟ4', 'ㄕㄡ1ㄉㄠ4', 'ㄔㄨ1ㄍ我2')])
    return skala(z[~np.isnan(z)])
def ke16(x):
    import torch, torchaudio.functional as F
    return F.resample(torch.from_numpy(np.asarray(x, np.float32)), LJ, 16000).numpy()
def dengar(x, S):
    """whisper menulis yang didengarnya; kembalikan (tulisan, bagian suku yang bunyi dan nadanya cocok)"""
    r, _ = alat()['whisper'].transcribe(x, language='zh', beam_size=5, condition_on_previous_text=False, initial_prompt='以下是普通话的句子。')
    teks = re.sub(r'(\d+)[%％]', r'百分之\1', ''.join(q.text for q in r)); H = HAN.findall(re.sub(r'\d+', lambda m: bilangan(m[0], teks[m.end():]) if len(m[0]) < 9 else '', teks).replace('幺', '一'))
    baca = [{(lepas(p)[0], lepas(p)[1]) for p in pinyin(h, style=Style.TONE, heteronym=True)[0]} | ({('yao', 1)} if h == '一' else set()) for h in H]
    mau = [(s['h'][0], s['s'], {s['t'], s['t0'], 3 if s['lentur'] else s['t']}) for s in S]
    H2 = [(h, b) for h, b in zip(H, baca) if h != '儿' or any(m[0] == '儿' for m in mau)]
    cocok = lambda m, q: m[0] == q[0] or any(b == m[1] and (n in m[2] or 5 in m[2] or n == 5) for b, n in q[1])
    d = np.zeros((len(mau)+1, len(H2)+1)); d[:, 0] = range(len(mau)+1); d[0] = range(len(H2)+1)
    for i, m in enumerate(mau):
        for j, q in enumerate(H2): d[i+1, j+1] = min(d[i, j]+(not cocok(m, q)), d[i, j+1]+1, d[i+1, j]+1)
    return teks, max(0., 1-d[-1, -1]/len(mau))
def periksa(x, S, v, kata):
    """(lulus, nada ketat, nilai, catatan)
    Kata: whisper harus menulis kata yang bunyi dan nadanya sama, dan tidak ada suku yang garis nadanya jelas nada lain (peluang < 0,1).
    Nada netral tidak ikut syarat ini: pada rekaman manusia pun pengenalnya hanya benar sekitar separuh.
    Ketat: ditambah tiap suku, termasuk yang netral, berpeluang >= 0,8. Kalimat: paling sedikit 90% sukunya terdengar benar (salah satu suku boleh keliru kalau panjang)."""
    y = ke16(x); teks, c = dengar(y, S)
    if not kata: return c >= .9, False, c, teks
    p = peluang_nada(y, S, jangkauan(v)); jelas = [q for q, s in zip(p, S) if s['t'] < 5] or [1.]; return c == 1 and min(jelas) >= .1, c == 1 and min(p) >= .8, c+min(p), f"{teks} {' '.join(f'{q:.2f}' for q in p)}"

# ── kerja ────────────────────────────────────────────────────────────────
CATAT = f'{SB}/sidik.json'
def simpan(p, o):
    with open(p+'.baru', 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(p+'.baru', p)
def rekam(gol, Q, silabus, catatan, ulang):
    """catatan (sidik.json): kunci -> dict(sidik, teks, lulus, ketat, nilai, suara, dengar)"""
    n = 0; hit = collections.Counter()
    for _, kel, kunci, T in Q:
        r = bunyikan(T, silabus); teks = ''.join(t['h'] for t in T)
        if not r: print('  tidak bisa dibunyikan:', kunci, teks, flush=True); hit['tanpa bunyi'] += 1; continue
        f, S = r; f += '' if f[-1] in '.,?!;:' else '.'; sidik = hashlib.sha1(f.encode()).hexdigest()[:16]; c = catatan.get(kunci)
        if c and c['sidik'] == sidik and (c['lulus'] and os.path.exists(f'{SB}/wav/{sidik}.npy') or not c['lulus'] and not ulang): hit['sudah ada'] += 1; continue
        baik = None; kata = kunci.startswith('kata:'); coba = VARIAN if kata else VARIAN[:5]
        if c and c['sidik'] == sidik and not c['lulus']:   # pernah gagal: suara yang sama hasilnya sama, jadi langsung ke yang lain
            coba = [] if kata else VARIAN[5:]; baik = lanjut(f, S) if kata else None
            if kata and not baik: hit['tetap gagal'] += 1; print('  tetap gagal:', kunci, teks, '|', c['dengar'], flush=True); continue
        for v, laju in coba:
            x = rapi(ucap(f, v, laju)); lulus, ketat, nilai, dgr = periksa(x, S, v, kata)
            if baik is None or (lulus, ketat, nilai) > baik[0]: baik = ((lulus, ketat, nilai), x, v, laju, dgr)
            if ketat or lulus and (not kata or nilai >= 1.6) and nilai >= 1: break
        (lulus, ketat, nilai), x, v, laju, dgr = baik; lulus, ketat = bool(lulus), bool(ketat)
        if lulus: np.save(f'{SB}/wav/{sidik}.npy', (x*32767).astype('<i2'))
        catatan[kunci] = dict(sidik=sidik, teks=teks, lulus=lulus, ketat=ketat, nilai=round(float(nilai), 3), suara=f'{v} x{laju}', dengar=dgr); hit['lulus' if lulus else 'gagal'] += 1; hit['ketat'] += ketat; n += 1
        if not lulus: print('  gagal:', kunci, teks, '|', dgr, flush=True)
        if n % 20 == 0: simpan(CATAT, catatan); print(f'  {gol}: {sum(hit[k] for k in ("lulus", "gagal", "sudah ada"))}/{len(Q)} {dict(hit)}', flush=True)
    simpan(CATAT, catatan); print(f'{gol}: selesai, {dict(hit)}', flush=True)
def lanjut(f, S):
    """semua suara lain pada tiga laju. Nadanya diperiksa dulu karena paling sering gagal di sana; pengenal kata hanya untuk yang nadanya lulus.
    Syaratnya sama dengan periksa(). Yang dipakai nada terbaiknya, bukan yang pertama lulus."""
    lolos = []
    for v in sorted(x[:-3] for x in os.listdir(f'{SB}/kokoro/voices') if x[0] == 'z'):
        for laju in (1, .85, 1.15):
            if (v, laju) in VARIAN: continue
            p = peluang_nada(ke16(rapi(ucap(f, v, laju))), S, jangkauan(v)); m = min([q for q, s in zip(p, S) if s['t'] < 5] or [1.])
            if m >= .1: lolos.append((m, v, laju))
    for m, v, laju in sorted(lolos, reverse=True):
        x = rapi(ucap(f, v, laju)); lulus, ketat, nilai, dgr = periksa(x, S, v, True)
        if lulus: return (lulus, ketat, nilai), x, v, laju, dgr
def rekam_dialog(Q, silabus, catatan, ulang):
    """tiap tokoh satu suara dari baris pertama sampai terakhir; kalau ada baris yang gagal, seluruh barisnya diulang dengan suara lain"""
    isi_ = {k: t for _, _, k, t in Q}; hit = collections.Counter()
    for no, d in enumerate(dialog()):
        peran = collections.defaultdict(list)
        for n, k in [*enumerate(d['k']), ('t', dict(d['q'], s='t'))]: peran[k['s']].append(f"dialog:{d['i']}:{n}")
        for s, kunci in peran.items():
            r = {k: bunyikan(isi_[k], silabus) for k in kunci}
            if not all(r.values()): print('  tidak bisa dibunyikan:', [k for k in kunci if not r[k]], flush=True); hit['tanpa bunyi'] += 1; continue
            f = {k: x[0]+('' if x[0][-1] in '.,?!;:' else '.') for k, x in r.items()}; sidik = lambda k, v: hashlib.sha1(f'{f[k]}|{v}'.encode()).hexdigest()[:16]
            lama = [catatan.get(k) for k in kunci]; v0 = lama[0] and lama[0]['suara'].split(' ')[0]
            if v0 and all(c and c['suara'].split(' ')[0] == v0 and c['sidik'] == sidik(k, v0) and (os.path.exists(f"{SB}/wav/{c['sidik']}.npy") if c['lulus'] else not ulang) for k, c in zip(kunci, lama)): hit['sudah ada'] += len(kunci); continue
            baik = None; q = no % len(TOKOH[s])
            for v in TOKOH[s][q:]+TOKOH[s][:q]:
                hasil = {}
                for k in kunci:
                    for laju in LAJU_TOKOH:
                        x = rapi(ucap(f[k], v, laju)); lulus, _, nilai, dgr = periksa(x, r[k][1], v, False)
                        if k not in hasil or (lulus, nilai) > hasil[k][0]: hasil[k] = ((bool(lulus), nilai), x, laju, dgr)
                        if lulus: break
                skor = (sum(h[0][0] for h in hasil.values()), sum(h[0][1] for h in hasil.values()))
                if baik is None or skor > baik[0]: baik = (skor, v, hasil)
                if skor[0] == len(kunci): break
            _, v, hasil = baik
            for k, ((lulus, nilai), x, laju, dgr) in hasil.items():
                if lulus: np.save(f'{SB}/wav/{sidik(k, v)}.npy', (x*32767).astype('<i2'))
                else: print('  gagal:', k, ''.join(t['h'] for t in isi_[k]), '|', dgr, flush=True)
                catatan[k] = dict(sidik=sidik(k, v), teks=''.join(t['h'] for t in isi_[k]), lulus=lulus, ketat=False, nilai=round(float(nilai), 3), suara=f'{v} x{laju}', dengar=dgr); hit['lulus' if lulus else 'gagal'] += 1
        if no % 10 == 9: simpan(CATAT, catatan); print(f'  dialog {no+1}: {dict(hit)}', flush=True)
    simpan(CATAT, catatan); print(f'dialog: selesai, {dict(hit)}', flush=True)
def kemas(Q, catatan):
    """paket yang isinya masih sama dipertahankan; sisanya dirakit ke nomor yang kosong, dikelompokkan menurut level atau bacaan"""
    peta = json.load(open(PETA_JSON, encoding='utf-8')) if os.path.exists(PETA_JSON) and not os.environ.get('ULANG') else {}
    jejak_p = f'{SB}/paket.json'; jejak = json.load(open(jejak_p)) if os.path.exists(jejak_p) else {}   # kunci -> sidik saat dipaketkan
    boleh = {k: catatan[k] for _, _, k, _ in Q if k in catatan and catatan[k]['lulus']}
    rusak = {v[0] for k, v in peta.items() if k not in boleh or jejak.get(k) != boleh[k]['sidik'] or not os.path.exists(f'{AUDIO}/{v[0]}.mp3')}
    peta = {k: v for k, v in peta.items() if v[0] not in rusak}; baru = collections.OrderedDict()
    for _, kel, k, _ in Q:
        if k in boleh and k not in peta: baru.setdefault(kel, []).append(k)
    pakai = {v[0] for v in peta.values()}; n = 0
    for kel, ks in baru.items():
        muat = 50 if kel.startswith('kata') else 25
        for j in range(0, len(ks), muat):
            while f'x{n}' in pakai: n += 1
            nama = f'x{n}'; pakai.add(nama); t = .15; b = [np.zeros(int(.15*LJ), '<i2')]; hening = np.zeros(int(.12*LJ), '<i2')
            for k in ks[j:j+muat]:
                x = np.load(f"{SB}/wav/{boleh[k]['sidik']}.npy"); peta[k] = [nama, round(t, 3), round(len(x)/LJ, 3)]+[1]*boleh[k]['ketat']
                b += [x, hening]; t += (len(x)+len(hening))/LJ; jejak[k] = boleh[k]['sidik']
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(LJ), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', LAJU, f'{AUDIO}/{nama}.mp3'], input=np.concatenate(b).tobytes(), check=True)
    for f in os.listdir(AUDIO):
        if re.fullmatch(r'x\d+\.mp3', f) and f[:-4] not in pakai: os.remove(f'{AUDIO}/{f}')
    simpan(PETA_JSON, peta); simpan(jejak_p, {k: v for k, v in jejak.items() if k in peta})
    print(f"paket: {len(pakai)}, {len(peta)} potongan, {sum(len(v) > 3 for v in peta.values())} kata bernada ketat, {sum(os.path.getsize(f'{AUDIO}/{p}.mp3') for p in pakai)/1e6:.1f} MB", flush=True)

if __name__ == '__main__':
    import torch
    if not torch.cuda.is_available(): raise SystemExit('GPU tidak terpakai; suara tidak dibuat di CPU')
    os.makedirs(f'{SB}/wav', exist_ok=True); silabus, Q = isi(); arg = sys.argv[1:]
    bagian = arg.pop(arg.index('--bagian')+1) if '--bagian' in arg else ''
    catatan = json.load(open(CATAT, encoding='utf-8')) if os.path.exists(CATAT) else {}
    kerja = [a for a in arg if a[0] != '-'] or ['hsk12', 'bacaan', 'hsk3456', 'pola', 'dialog', 'kalimat']
    if bagian:   # sebagian isi di proses tersendiri: hasilnya ke berkas sendiri, tanpa memaketkan
        if 'dialog' in kerja: raise SystemExit('dialog tidak bisa dibagi: suara tokohnya dipilih per dialog')
        a, b = map(int, bagian.split('/')); CATAT = f'{SB}/sidik-bagian-{a}.json'
        Q = [q for gol in kerja for q in [x for x in Q if x[0] == gol][a::b]]; catatan = {q[2]: catatan[q[2]] for q in Q if q[2] in catatan}
        for gol in kerja: rekam(gol, [q for q in Q if q[0] == gol], silabus, catatan, '--ulang-gagal' in arg)
        raise SystemExit
    for f in sorted(x for x in os.listdir(SB) if x.startswith('sidik-bagian-')): catatan.update(json.load(open(f'{SB}/{f}', encoding='utf-8'))); simpan(CATAT, catatan); os.remove(f'{SB}/{f}')
    if '--kemas' not in arg:
        for gol in kerja:
            (rekam_dialog if gol == 'dialog' else functools.partial(rekam, gol))([q for q in Q if q[0] == gol], silabus, catatan, '--ulang-gagal' in arg); kemas(Q, catatan)
    else: kemas(Q, catatan)
