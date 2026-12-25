#!/usr/bin/env python3
"""Susun kalimat Tatoeba (hanya penutur asli) dan perkiraan tingkat tiap kata ke corpus.db. Dipanggil siapkan.sh setelah parse_wikt.py.
Tingkat kata dihitung sendiri, bukan dari daftar ujian: kata yang diajarkan di jerman/materi memakai level gedungnya,
sisanya menurut seberapa sering muncul di Tatoeba. Hanya alat bantu mencari kalimat; tidak tampil di aplikasi.
Pakai: python3 -I build_sent.py /jalur/.korpus"""
import sqlite3,csv,json,re,sys,os,collections
S=sys.argv[1].rstrip('/')+'/'
MATERI=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/materi/'
db=sqlite3.connect(S+'corpus.db')
L=['A1','A2','B1'];BATAS=[800,1800,3600] # sebanyak ini kata tersering yang dianggap A1, sampai A2, sampai B1
db.executescript('drop table if exists goethe;drop table if exists tingkat;create table tingkat(word primary key,level,pos,art,n);drop table if exists sent;create table sent(id integer primary key,de,user,en,idn,n,lvl,unk);drop table if exists fts;')
tok=re.compile(r"[A-Za-zÄÖÜäöüß]+")
native={r[2] for r in csv.reader(open(S+'dl/tatoeba/deu_user_languages.tsv'),delimiter='\t',quoting=3) if len(r)>2 and r[1]=='5'}
asli=[(int(p[0]),p[2],p[3]) for p in (l.split('\t') for l in open(S+'dl/tatoeba/deu_sentences_detailed.tsv',encoding='utf-8',newline='\n')) if p[3] in native]

# Tingkat kata
kali=collections.Counter(w for _,t,_ in asli for w in {x.lower() for x in tok.findall(t)})
kata={}
for w,pos,art,f in db.execute("select word,pos,gender,forms from wikt where formof='' and pos in ('noun','verb','adj','adv','prep','conj','pron','num','particle','intj','det')"):
    if tok.fullmatch(w):
        x=kata.setdefault(w,[pos,art,{w.lower()}]);x[2]|={y.lower() for y in json.loads(f)}
dasar=lambda w:kali[w.lower()]+.01
milik=collections.Counter() # bentuk milik beberapa kata dibagi menurut seberapa sering kata dasarnya muncul, supaya kata langka tidak ikut terangkat
for w,x in kata.items():
    for f in x[2]: milik[f]+=dasar(w)
n_={w:sum(kali[f]*dasar(w)/milik[f] for f in x[2]) for w,x in kata.items()}
tingkat={w:next(i for i,b in enumerate(BATAS) if r<b) for r,w in enumerate(sorted(n_,key=n_.get,reverse=True)[:BATAS[-1]])}
for i,l in enumerate(L):
    for k in range(1,9):
        for w in json.load(open(MATERI+f'{l.lower()}-{k}.json'))['words']:
            if w['de'] in kata: tingkat[w['de']]=min(i,tingkat.get(w['de'],9))
form={}
for w,i in sorted(tingkat.items(),key=lambda x:x[1]):
    db.execute('insert into tingkat values(?,?,?,?,?)',(w,L[i],kata[w][0],kata[w][1],round(n_[w])))
    for x in kata[w][2]: form.setdefault(x,i)
for w in 'der die das den dem des ein eine einen einem einer eines ich du er sie es wir ihr mich dich sich uns euch mir dir ihm ihn ihnen ihre ihren ihrem ihrer mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner unser unsere unseren unserem unserer kein keine keinen keinem keiner im am zum zur ins ans beim vom bin bist ist sind seid war waren hat habe hast haben habt nicht'.split(): form[w]=0
form['tom']=0;form['maria']=0

# Kalimat
links={}
for fn,k in(('deu-eng','en'),('deu-ind','idn')):
    d={}
    for l in open(S+f'dl/tatoeba/{fn}_links.tsv',encoding='utf-8',newline='\n'):
        a,b=l.split();d.setdefault(int(a),int(b))
    links[k]=d
want={k:set(d.values()) for k,d in links.items()};txt={'en':{},'idn':{}}
for fn,k in(('eng','en'),('ind','idn')):
    for l in open(S+f'dl/tatoeba/{fn}_sentences.tsv',encoding='utf-8',newline='\n'):
        p=l.split('\t');i=int(p[0])
        if i in want[k]: txt[k][i]=p[2]
rows=[]
for i,t,u in asli:
    ws=tok.findall(t);n=len(ws)
    if not 2<=n<=45: continue
    lv=[form.get(w.lower()) for w in ws];unk=sum(x is None for x in lv);m=max([x for x in lv if x is not None],default=0)
    rows.append((i,t,u,txt['en'].get(links['en'].get(i)),txt['idn'].get(links['idn'].get(i)),n,m,unk))
db.executemany('insert or ignore into sent values(?,?,?,?,?,?,?,?)',rows)
db.execute("create virtual table fts using fts5(de,content='sent',content_rowid='id',tokenize='unicode61 remove_diacritics 0')");db.execute("insert into fts(fts) values('rebuild')")
db.commit()
print(len(rows),db.execute('select sum(idn is not null),sum(en is not null) from sent').fetchone())
print(db.execute('select lvl,unk,count(*) from sent where unk<3 group by 1,2').fetchall())
