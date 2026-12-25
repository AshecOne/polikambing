#!/usr/bin/env python3
"""Local corpus of open German sources. Usage:
  c.py s  "<fts query>" [-l A1|A2|B1] [-u maxUnknown] [-n min-max words] [-k limit] [-id] [-re regex]   sentences (Tatoeba, CC BY 2.0 FR; native German contributors only)
        fts query examples:  'obwohl'   '"gehe ich"'   'weil AND krank'   'NEAR(steht auf, 4)'
  c.py id <tatoebaId> [...]                                              show sentence(s) by id
  c.py w  <Lemma> [...]                                                  dictionary entry (Wiktionary CC BY-SA: article, plural, id/en meanings, gloss) + estimated level
  c.py g  A1|A2|B1 [-p noun|verb|adj..] [-re regex]           common words by estimated level (own estimate: words taught in jerman/materi, then Tatoeba frequency)
Columns for s: id | level(A1/A2/B1 = highest list level found) | unknown words | German | Indonesian (if on Tatoeba) or English"""
import sqlite3,sys,re,os
DB=os.environ.get('KORPUS') or os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../../.korpus/corpus.db')
if not os.path.exists(DB):sys.exit('Korpus belum ada. Jalankan dulu: bash jerman/alat/siapkan.sh korpus')
db=sqlite3.connect(f'file:{DB}?mode=ro',uri=True)
a=sys.argv[1:]
if not a: print(__doc__);sys.exit()
def opt(k,d=None):
    if k in a:
        i=a.index(k);v=a[i+1];del a[i:i+2];return v
    return d
c=a.pop(0);LV=['A1','A2','B1']
if c=='s':
    l=opt('-l');u=int(opt('-u','0' if l else '9'));n=opt('-n','3-20').split('-');k=int(opt('-k','25'));rx=opt('-re');wid='-id' in a
    if wid:a.remove('-id')
    q=' '.join(a);w='n between ? and ? and unk<=?';p=[int(n[0]),int(n[1]),u]
    if l:w+=' and lvl<=?';p.append(LV.index(l))
    if wid:w+=' and idn is not null'
    sql=f"select id,lvl,unk,de,idn,en from sent where {w}"+(' and id in (select rowid from fts where fts match ?)' if q else '')+' order by (idn is not null) desc, abs(random())'
    if q:p.append(q)
    m=0
    for r in db.execute(sql,p):
        if rx and not re.search(rx,r[3]):continue
        print(r[0],LV[r[1]],r[2],r[3],('ID: '+r[4]) if r[4] else ('EN: '+(r[5] or '-')),sep=' | ');m+=1
        if m>=k:break
    if not m:print('no hits')
elif c=='id':
    for i in a:print(db.execute('select id,de,idn,en,user from sent where id=?',(i,)).fetchone())
elif c=='w':
    for x in a:
        lv=db.execute('select level,n from tingkat where word=?',(x,)).fetchone();print('##',x,'level:',f'{lv[0]} ({lv[1]} sentences)' if lv else 'above B1 or rare')
        for r in db.execute("select pos,gender,plural,idn,en,ipa,gloss,formof from wikt where word=? and formof='' limit 4",(x,)):print('  ',*r,sep=' | ')
elif c=='g':
    lv=a.pop(0);p=opt('-p');rx=opt('-re')
    print(', '.join((f'{r[1]} ' if r[1] else '')+r[0] for r in db.execute('select word,art from tingkat where level=?'+(' and pos=?' if p else '')+' order by n desc',(lv,p) if p else (lv,)) if not rx or re.search(rx,r[0])))
