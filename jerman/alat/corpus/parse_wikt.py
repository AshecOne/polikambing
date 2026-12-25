#!/usr/bin/env python3
"""Saring Wiktionary Jerman (kaikki.org, satu JSON per baris lewat stdin) ke tabel wikt di corpus.db.
Dipanggil siapkan.sh: curl ... | gzip -dc | python3 -I parse_wikt.py .korpus/corpus.db
Kata dasar disimpan lengkap. Halaman bentuk berubah ("Häuser" = jamak Haus) hanya disimpan kata dan rujukannya (kolom formof)."""
import json,sys,sqlite3
from itertools import islice
from multiprocessing import Pool
G={'masculine':'der','feminine':'die','neuter':'das'}
def work(ls):
    out=[]
    for l in ls:
        if b'"lang_code": "de"' not in l:continue
        try:d=json.loads(l)
        except ValueError:continue
        if d.get('lang_code')!='de' or not d.get('word'):continue
        w=d['word'];tags=set(d.get('tags') or []);senses=d.get('senses') or []
        formof=[(x.get('word') if isinstance(x,dict) else x) for s in senses for x in (s.get('form_of') or [])]
        if formof:out.append((w,d.get('pos',''),'','','','','','',','.join(y for y in formof if y)[:80],'[]'));continue
        tr={'id':[],'en':[]}
        for t in d.get('translations') or []:
            c=t.get('lang_code')
            if c in tr and t.get('word') and t['word'] not in tr[c] and len(tr[c])<4:tr[c].append(t['word'])
        pl=[];fs=set()
        for x in d.get('forms') or []:
            tg=set(x.get('tags') or []);fo=x.get('form','')
            if d.get('pos')=='noun' and 'plural' in tg and 'nominative' in tg and fo not in pl:pl.append(fo)
            last=fo.split(' ')[-1].strip('!.')
            if last and last!=w:fs.add(last)
        ipa=[s['ipa'] for s in d.get('sounds') or [] if s.get('ipa')][:1]
        gl=[(s.get('glosses') or [''])[-1] for s in senses][:3]
        out.append((w,d.get('pos',''),','.join(G[t] for t in('masculine','feminine','neuter') if t in tags),' / '.join(pl[:2]),'; '.join(tr['id']),'; '.join(tr['en']),(ipa or [''])[0],' | '.join(gl)[:400],'',json.dumps(sorted(fs),ensure_ascii=False)))
    return out
if __name__=='__main__':
    db=sqlite3.connect(sys.argv[1]);db.execute('drop table if exists wikt')
    db.execute('create table wikt(word,pos,gender,plural,idn,en,ipa,gloss,formof,forms)')
    with Pool(3) as p:
        for r in p.imap_unordered(work,iter(lambda:list(islice(sys.stdin.buffer,2000)),[])):db.executemany('insert into wikt values(?,?,?,?,?,?,?,?,?,?)',r)
    db.execute('create index w1 on wikt(word)');db.commit()
    n=db.execute('select count(*) from wikt').fetchone()[0];print('kata Wiktionary:',n)
    if n<100000 or not db.execute("select 1 from wikt where word='Haus' and gender='das' and formof=''").fetchone():sys.exit('Hasil saringan terlalu sedikit; unduhan mungkin terputus atau bentuk datanya berubah.')
