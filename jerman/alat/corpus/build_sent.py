#!/usr/bin/env python3
"""Susun kalimat Tatoeba (hanya penutur asli) dan daftar Goethe ke corpus.db. Dipanggil siapkan.sh setelah parse_wikt.py.
Pakai: python3 -I build_sent.py /jalur/.korpus"""
import sqlite3,csv,json,re,sys
S=sys.argv[1].rstrip('/')+'/'
db=sqlite3.connect(S+'corpus.db')
L=['A1','A2','B1']
form={}
db.executescript('drop table if exists goethe;create table goethe(word,level,pos,art,url);drop table if exists sent;create table sent(id integer primary key,de,user,en,idn,n,lvl,unk);drop table if exists fts;')
for i,l in enumerate(L):
    for r in csv.DictReader(open(S+f'dl/dwds/{l}.csv')):
        db.execute('insert into goethe values(?,?,?,?,?)',(r['Lemma'],l,r['Wortart'],r['Artikel'],r['URL']))
        form.setdefault(r['Lemma'].lower(),i)
        for (f,) in db.execute('select forms from wikt where word=?',(r['Lemma'],)):
            for x in json.loads(f): form.setdefault(x.lower(),i)
for w in 'der die das den dem des ein eine einen einem einer eines ich du er sie es wir ihr mich dich sich uns euch mir dir ihm ihn ihnen ihre ihren ihrem ihrer mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner unser unsere unseren unserem unserer kein keine keinen keinem keiner im am zum zur ins ans beim vom bin bist ist sind seid war waren hat habe hast haben habt nicht'.split(): form[w]=0
form['tom']=0;form['maria']=0
native={r[2] for r in csv.reader(open(S+'dl/tatoeba/deu_user_languages.tsv'),delimiter='\t',quoting=3) if len(r)>2 and r[1]=='5'}
need=set();links={};
for fn,k in(('deu-eng','en'),('deu-ind','idn')):
    d={};
    for l in open(S+f'dl/tatoeba/{fn}_links.tsv',encoding='utf-8',newline='\n'):
        a,b=l.split();d.setdefault(int(a),int(b))
    links[k]=d
want={k:set(d.values()) for k,d in links.items()};txt={'en':{},'idn':{}}
for fn,k in(('eng','en'),('ind','idn')):
    for l in open(S+f'dl/tatoeba/{fn}_sentences.tsv',encoding='utf-8',newline='\n'):
        p=l.split('\t');i=int(p[0])
        if i in want[k]: txt[k][i]=p[2]
rows=[];tok=re.compile(r"[A-Za-zÄÖÜäöüß]+")
for l in open(S+'dl/tatoeba/deu_sentences_detailed.tsv',encoding='utf-8',newline='\n'):
    p=l.split('\t');i=int(p[0]);u=p[3]
    if u not in native: continue
    t=p[2];ws=tok.findall(t);n=len(ws)
    if not 2<=n<=45: continue
    lv=[form.get(w.lower()) for w in ws];unk=sum(x is None for x in lv);m=max([x for x in lv if x is not None],default=0)
    rows.append((i,t,u,txt['en'].get(links['en'].get(i)),txt['idn'].get(links['idn'].get(i)),n,m,unk))
db.executemany('insert or ignore into sent values(?,?,?,?,?,?,?,?)',rows)
db.execute("create virtual table fts using fts5(de,content='sent',content_rowid='id',tokenize='unicode61 remove_diacritics 0')");db.execute("insert into fts(fts) values('rebuild')")
db.commit()
print(len(rows),db.execute('select sum(idn is not null),sum(en is not null) from sent').fetchone())
print(db.execute('select lvl,unk,count(*) from sent where unk<3 group by 1,2').fetchall())
