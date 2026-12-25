#!/usr/bin/env python3
"""Rekam suara Jerman per unit (Piper) menjadi satu MP3 + peta waktu.
Pakai: .korpus/venv/bin/python jerman/alat/audio.py [a1 a2-3 ...] [--cek]   Hanya unit yang isinya berubah yang dibuat ulang.
Siapkan dulu suara dan paketnya: bash jerman/alat/siapkan.sh suara
Semua kata, kalimat latihan, dan ucapan pemain memakai Thorsten, suara yang paling jelas. Lawan bicara perempuan memakai Kerstin.
Lawan bicara laki-laki memakai Thorsten yang diputar lebih lambat, jadi nadanya 14% lebih dalam: bukan orang ketiga. Cukup tidaknya bedanya perlu dinilai telinga.
Kenapa bukan suara Jerman ketiga (uji Desember 2026, kata yang salah didengar pengenal suara):
  Semua 43 ucapan tokoh laki-laki (677 kata): Thorsten yang diperdalam 2,2%, Karlsson 5,6%.
  Enam kalimat pendek (50 kata): Thorsten, Thorsten yang diperdalam, dan Kerstin 0 kata; penutur terbaik dari 236 penutur MLS 16 kata.
  Lisensi: rekaman Karlsson bebas dipakai, tetapi modelnya dilatih lanjut dari suara Ryan yang datanya CC BY-NC-SA. Pavoque sendiri CC BY-NC-SA.
Thorsten dan Kerstin: data latih CC0.
Tiap kalimat (3 sampai 30 kata) dan semua ucapan lawan bicara direkam sampai 5 kali, lalu dipilih yang paling tepat
didengar oleh pengenal suara (faster-whisper). Kata tunggal tidak dinilai: terlalu pendek untuk pengenal suara. Yang tetap kurang jelas dicetak supaya bisa didengar orang.
--cek: tidak merekam, hanya mencocokkan peta suara dengan semua kalimat yang diucapkan aplikasi."""
import json,sys,os,hashlib,subprocess,re
from multiprocessing import Pool
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));C=R+'/materi/';A=os.path.dirname(R)+'/public/jerman/audio/';M=R+'/materi/suara/'
K=os.path.dirname(R)+'/.korpus';V=os.environ.get('SUARA',K+'/suara')
RATE=22050;ART={'m':'der ','f':'die ','n':'das ','p':'die ','v':'','x':''}
cap=lambda s:s[:1].upper()+s[1:]
def lines(d):
    """[(teks persis seperti dipanggil aplikasi, suara)]"""
    o=[];add=lambda t,v='t',cek=False:o.append((t,(v,cek or 2<len(t.split())<=30)))
    if 'parts' in d:
        for p in d['parts']:
            who={}
            for l in p.get('audio') or []:
                w=l.get('who','');g='k' if re.search(r'Frau|Ärztin|in$',w) else 't' if not w or re.search(r'Mann|Herr',w) else None
                add(l['de'],g or who.setdefault(w,'kt'[len(who)%2]),True)
        for x in d['out']:
            if x['skill']=='sprechen':add(x['model']) # diputar sebagai contoh; contoh menulis tidak diucapkan
        return o
    for w in d['words']:
        add(w['de']);add(ART[w['k']]+w['de'])
        if w['k'] in 'mfn' and len(w.get('pl') or '')>1:add('die '+w['pl'])
    for x in d['rule']['show']:add(x['de'])
    for x in d['satz']:
        for q in x['orders']:add(cap(' '.join(x['chunks'][k]['t'] for k in q))+x['end'])
    for x in d['endung']:
        t=x['text']
        for q,s in enumerate(x['slots']):t=t.replace('{%d}'%q,s['opts'][s['a']])
        add(t)
    for x in d['hoeren']:add(x['de'],'t',True)
    for x in d['fehler']:add(x['de'].replace(x['wrong'],x['right']) if x['wrong'] else x['de'])
    for x in d['werk']:add(ART[x['k']]+x['de'])
    for t in d['gespraech']['turns']:add(t['de'],'t' if t['who']=='du' else 'm' if pria(t['who']) else 'k',t['who']!='du')
    f=[s for p in d['lesen']['paras'] for s in p]
    for q in d['lesen']['qs']:
        if q['ev']>=0:add(f[q['ev']])
    if len(d['schreiben']['model'].split())<90:add(d['schreiben']['model'])
    return o
# kunci: (model Piper, tempo, nomor penutur, nada)
SUARA={'t':('thorsten',1.08,None,1),'k':('kerstin',1.15,None,1),'m':('thorsten',.97,None,.86)}
# Lawan bicara laki-laki. Nama depan baru harus didaftarkan di sini atau di WANITA; kalau tidak, perekaman berhenti.
PRIA={'Pelayan','Verkäufer','Emre','Jonas','Murat','Tobias'};WANITA={'Lea','Passantin','Verkäuferin','Dr. Vogel','Nele','Lena','Nina','Petra','Katrin','Svenja','Nadine','Frieda','Pia'}
def pria(w):
    if w.startswith('Herr ') or w in PRIA:return True
    if w.startswith('Frau ') or w in WANITA:return False
    sys.exit(f'Suara untuk "{w}" belum ditentukan. Tambahkan ke PRIA atau WANITA di audio.py.')
voices={}
SATU='null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split()
PULUH=dict(zip(range(20,100,10),'zwanzig dreissig vierzig fünfzig sechzig siebzig achtzig neunzig'.split()))
kata=lambda n:SATU[n] if n<20 else PULUH.get(n) or ('ein' if n%10==1 else SATU[n%10])+'und'+PULUH[n-n%10]
urutan=lambda n:{1:'erst',3:'dritt',7:'siebt',8:'acht'}.get(n) or kata(n)+('t' if n<20 else 'st') # 30 → dreissigst
ANGKA={w:str(i) for i,w in enumerate(SATU)}|{w:str(i) for i,w in PULUH.items()}|{('ein' if e==1 else SATU[e])+'und'+w:str(i+e) for i,w in PULUH.items() for e in range(1,10)}|{urutan(i)+a:str(i) for i in range(1,32) for a in('e','en')}|{'hundert':'100','tausend':'1000','gerne':'gern'}
norm=lambda x:[ANGKA.get(w,w) for w in re.sub(r'[^\w ]','',x.lower().replace('ß','ss').replace('-',' ').replace('%',' prozent')).split()] # pengenal suara menulis "zehn" sebagai "10"
def dengar(clips,sendiri=False):
    """[(teks, gelombang)] → jumlah kata yang salah didengar per klip. Klip digabung dalam jendela ≤28 detik supaya hemat."""
    import numpy as np
    from faster_whisper import WhisperModel
    if 'asr' not in voices:voices['asr']=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1,download_root=K+'/whisper')
    out=[99]*len(clips);i=0
    while i<len(clips):
        buf=[];span=[];t0=0
        while i<len(clips) and (not buf or not sendiri and t0+len(clips[i][1])/RATE<28):
            a=clips[i][1];span.append((i,t0,t0+len(a)/RATE));buf+=[a,np.zeros(int(.9*RATE))];t0+=len(a)/RATE+.9;i+=1
        a=np.concatenate(buf);w=np.interp(np.arange(0,len(a),RATE/16000),np.arange(len(a)),a).astype('float32')
        ws=[x for g in voices['asr'].transcribe(w,language='de',beam_size=1,word_timestamps=True,condition_on_previous_text=False)[0] for x in g.words]
        for j,x,y in span:out[j]=beda(norm(clips[j][0]),norm(' '.join(q.word for q in ws if x-.45<=(q.start+q.end)/2<y+.45)))
    return out
BULAN='Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember'
def ucap(t):
    """Teks yang dibacakan. Piper salah membaca tahun, jam, harga, tanggal, dan singkatan bila dibiarkan apa adanya."""
    t=re.sub(r'\b1([1-9])(\d\d)(er-|\b)',lambda m:kata(10+int(m[1]))+'hundert'+(' '+kata(int(m[2])) if int(m[2]) else '')+('er ' if m[3] else ''),t) # 1961
    t=re.sub(r'\b(\d{1,2})\.(\d\d) Uhr',r'\1 Uhr \2',t);t=re.sub(r'\b(\d+),(\d\d) Euro',lambda m:('ein' if m[1]=='1' else m[1])+' Euro '+m[2],t)
    t=re.sub(r'\bam (\d{1,2})\. (?=%s)'%BULAN,lambda m:'am '+urutan(int(m[1]))+'en ',t,flags=re.I)
    for a,b in(('bzw.','beziehungsweise'),('Nr.','Nummer'),('„112“','eins eins zwei')):t=t.replace(a,b)
    return t.replace('dreissig','dreißig').replace('…','.').replace('–',',')
_u=json.load(open(R+'/alat/ucapan.json'));UCAPAN={**_u['wiktionary'],**_u['disusun']}
KATA=re.compile(r"[A-Za-zÀ-ÿ'-]+")
sulit=lambda t:{w:UCAPAN[w] for w in KATA.findall(ucap(t)) if w in UCAPAN}
def benarkan(p):
    """Ganti bunyi kata yang salah dibaca (alat/ucapan.json) di hasil espeak; kata lain dan irama kalimatnya tetap."""
    import unicodedata
    asli=p.phonemize;nfc=lambda x:unicodedata.normalize('NFC',''.join(x));polos=lambda x:re.sub('[ˈˌ]','',x);baku={}
    def phonemize(t):
        S=[nfc(x).split(' ') for x in asli(t)]
        for w in dict.fromkeys(KATA.findall(t)):
            if w not in UCAPAN:continue
            if w not in baku:baku[w]={polos(nfc(asli(w)[0])),polos(nfc(asli(f'Von der {w} generierten Antworten.')[0])).split(' ')[2],{'CEO':'tseːeːoː'}.get(w,'')}-{''} # singkatan dibaca lain di dalam kalimat
            ada=False
            for k in S:
                for i,x in enumerate(k):
                    ujung=re.search(r'[.,:;?!]*$',x)[0]
                    if polos(x[:len(x)-len(ujung)]) in baku[w]:k[i]=UCAPAN[w]+ujung;ada=True
            if not ada:gagal.add((w,t))
        return [list(unicodedata.normalize('NFD',' '.join(k))) for k in S]
    p.phonemize=phonemize;return p
gagal=set()
def beda(g,h):
    if ''.join(g)==''.join(h):return 0 # hanya beda spasi, misalnya kata majemuk
    D=list(range(len(h)+1))
    for i,x in enumerate(g):
        E=[i+1]
        for j,y in enumerate(h):E.append(min(D[j+1]+1,E[j]+1,D[j]+(x!=y)))
        D=E
    return D[-1]
def record(L):
    """Rekam semua; yang ditandai cek dan salah didengar diulang sampai 5 kali dan diambil yang paling jelas."""
    out={t:say(t,v) for t,(v,_) in L};todo=[t for t,(_,c) in L if c];v=dict((t,v) for t,(v,_) in L)
    best=dict(zip(todo,dengar([(t,out[t]) for t in todo]))) if todo else {}
    for _ in range(4):
        again=[t for t in todo if best[t]]
        if not again:break
        new=[(t,say(t,v[t])) for t in again]
        for (t,a),m in zip(new,dengar(new,True)):
            if m<best[t]:best[t]=m;out[t]=a
    for t in todo:
        if best[t]>max(1,len(norm(t))//5):print(f'   kurang jelas ({best[t]} kata, {v[t]}): {t}',flush=True)
    return out
def say(t,v):
    import numpy as np
    from piper_tts import PiperVoice,SynthesisConfig
    if v not in voices:
        import onnxruntime as ort # satu utas per proses; tanpa ini empat proses saling berebut inti
        if not hasattr(ort,'_asli'):
            ort._asli=ort.InferenceSession
            def satu(*a,sess_options=None,**k):
                o=sess_options or ort.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;return ort._asli(*a,sess_options=o,**k)
            ort.InferenceSession=satu
        voices[v]=benarkan(PiperVoice.load(f'{V}/de_DE-{SUARA[v][0]}-medium.onnx'))
    p=voices[v];_,tempo,penutur,nada=SUARA[v];cfg=SynthesisConfig(length_scale=tempo,speaker_id=penutur)
    r=p.config.sample_rate;jeda=np.zeros(int(.25*r)) # jeda antar kalimat dalam satu teks
    a=np.concatenate([y for c in p.synthesize(ucap(t),cfg) for y in (c.audio_float_array,jeda)] or [np.zeros(1)])
    on=np.flatnonzero(np.abs(a)>.012);a=a[max(0,on[0]-int(.03*r)):on[-1]+int(.09*r)] if len(on) else a
    a=a/max(.05,np.abs(a).max())*.85;r=r*nada # nada<1: diputar lebih lambat, jadi suaranya lebih dalam
    if r!=RATE:n=int(len(a)*RATE/r);a=np.interp(np.linspace(0,len(a)-1,n),np.arange(len(a)),a)
    return a
def unit(f):
    import numpy as np
    d=json.load(open(C+f+'.json'));L=list(dict(reversed(lines(d))).items());h=hashlib.md5(json.dumps([[(t,v,ucap(t),sulit(t)) for t,(v,_) in L],{v:SUARA[v] for v in sorted({v for _,(v,_) in L})}]).encode()).hexdigest()
    jp,mp=M+f+'.json',A+f+'.mp3'
    if os.path.exists(jp) and os.path.exists(mp) and json.load(open(jp)).get('#',[0])[0]==h:return f+' tetap'
    m={'#':[h,0]};buf=[np.zeros(int(.15*RATE))];pos=len(buf[0])
    R=record(L)
    for t,_ in L:
        a=R[t];m[t]=[round(pos/RATE,3),round(len(a)/RATE,3)];z=np.zeros(int(.35*RATE));buf+=[a,z];pos+=len(a)+len(z)
    pcm=(np.concatenate(buf)*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0',mp],input=pcm,check=True)
    json.dump(m,open(jp,'w'),ensure_ascii=False,separators=(',',':'));return f'{f} {len(L)} klip {pos/RATE:.0f} dtk {os.path.getsize(mp)//1000} KB'
def cek(fs):
    """Tiap kalimat yang diucapkan aplikasi harus punya potongan suara yang sah di MP3-nya."""
    buruk=0
    for f in fs:
        mp=A+f+'.mp3';m=json.load(open(M+f+'.json')) if os.path.exists(M+f+'.json') else {}
        lama=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp],capture_output=True,text=True).stdout or 0) if os.path.exists(mp) else 0
        hilang=[t for t in dict(lines(json.load(open(C+f+'.json')))) if t not in m]
        rusak=[t for t,(a,b) in ((t,x) for t,x in m.items() if t!='#') if b<.15 or a+b>lama+.1]
        if hilang or rusak:buruk+=1;print(f'{f}: {len(hilang)} tanpa suara, {len(rusak)} potongan rusak',(hilang+rusak)[:3])
    besar=sum(os.path.getsize(A+x) for x in os.listdir(A) if x.endswith('.mp3'))/1e6
    print(f'{len(fs)} berkas diperiksa, {buruk} bermasalah, total {besar:.1f} MB');sys.exit(buruk>0)
if __name__=='__main__':
    os.environ['OMP_NUM_THREADS']='1';os.makedirs(A,exist_ok=True);os.makedirs(M,exist_ok=True)
    fs=sorted(x[:-5] for x in os.listdir(C) if re.match(r'^[abc][12]-(\d|tes)\.json$',x));w=[x for x in sys.argv[1:] if x!='--cek']
    fs=[f for f in fs if not w or any(f==x or f.startswith(x+'-') for x in w)]
    if '--cek' in sys.argv:cek(fs)
    with Pool(int(os.environ.get('PROSES','4'))) as p:
        for r in p.imap_unordered(unit,fs):print(r,flush=True)
