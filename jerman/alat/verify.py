#!/usr/bin/env python3
"""Cocokkan materi dengan sumbernya. Pakai: python3 jerman/alat/verify.py a1 [a1-3 ...] [--pengecoh]
--pengecoh mendaftar kata lain yang bisa dirangkai dari potongan gudang rakit; tinjau bahwa artinya jelas berbeda."""
import itertools,json,re,sys,sqlite3,os,subprocess,html,hashlib,urllib.request,urllib.parse
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));C=R+'/materi/'
DB=os.environ.get('KORPUS') or os.path.dirname(R)+'/.korpus/corpus.db'
if not os.path.exists(DB):sys.exit('Korpus belum ada. Jalankan dulu: bash jerman/alat/siapkan.sh korpus')
db=sqlite3.connect(f'file:{DB}?mode=ro',uri=True);CACHE=os.path.dirname(DB)+'/pages/';os.makedirs(CACHE,exist_ok=True)
bad=warn=0
def F(w,m):
    global bad;bad+=1;print('GAGAL ',w,m)
def W(w,m):
    global warn;warn+=1;print('periksa',w,m)
n=lambda s:re.sub(r'\s+',' ',re.sub(r'[^\wäöüß]+',' ',s.replace('’',"'").lower())).strip()
def page(u):
    p=CACHE+hashlib.md5(u.encode()).hexdigest()
    if not os.path.exists(p):
        q=urllib.parse.quote(u,safe=":/?=&%#(),;!*'+@")
        r=subprocess.run(['curl','-sSL','-m','25','-A','Mozilla/5.0 (compatible; content-fetch)',q],capture_output=True)
        t=r.stdout.decode('utf-8','replace')
        if len(t)<800:return ''
        t=re.sub(r'(?s)<(script|style|sup)[^>]*>.*?</\1>','',t);t=html.unescape(re.sub(r'<[^>]+>',' ',t));open(p,'w').write(t)
    return n(open(p).read())
def rangkaian(ps,k):
    return {''.join(q).lower() for q in itertools.permutations(ps,k)}
def main(lv,only):
    sp=C+f'src-{lv}.json';S=json.load(open(sp)) if os.path.exists(sp) else {}
    used=set();seenw={};seens={}
    def src(w,s,de=None,free=False,adapted=False):
        if s=='app': return None if free else W(w,'src app: '+(de or '')[:60])
        if s.startswith('tatoeba:'):
            r=db.execute('select de from sent where id=?',(int(s[8:]),)).fetchone()
            if not r:return F(w,f'{s} tidak ada di korpus penutur asli')
            if de and n(r[0])!=n(de):F(w,f'beda dari {s}\n    kita  : {de}\n    sumber: {r[0]}')
        elif s.startswith('ref:'):
            k=s[4:];used.add(k)
            if k not in S:return F(w,f'{s} tidak ada di src-{lv}.json')
            if de and not adapted:
                t=page(S[k]['url'])
                if not t:W(w,'halaman sumber tidak terbaca: '+S[k]['url'])
                elif n(de) not in t:F(w,f'tidak ditemukan di {S[k]["url"]}: {de[:90]}')
        elif s.startswith(('dwds:','wikt:')):pass
        else:F(w,'src tidak dikenal: '+s)
    def dup(w,de):
        k=n(de)
        if k in seens:W(w,f'kalimat sama dengan {seens[k]}: {de[:60]}')
        seens[k]=w
    G={'m':'der','f':'die','n':'das'}
    for i in range(1,9):
        u=f'{lv}-{i}'
        if only and u not in only:continue
        if not os.path.exists(C+u+'.json'):print('belum ada',u);continue
        try:d=json.load(open(C+u+'.json'))
        except Exception as e:F(u,f'JSON rusak: {e}');continue
        if d.get('id')!=u or d.get('level')!=lv or d.get('n')!=i:F(u,'id/level/n salah')
        for k in('de','idn','goal'):
            if not d.get(k):F(u,k+' kosong')
        if len(d.get('words',[]))!=16:F(u,f'words: {len(d.get("words",[]))}, harus 16')
        for k,c in dict(satz=7,endung=7,hoeren=5,fehler=6,werk=6).items(): # satu ronde; kolamnya boleh lebih besar
            if len(d.get(k,[]))<c:F(u,f'{k}: {len(d.get(k,[]))}, paling sedikit {c}')
        kc={}
        for w in d['words']:
            a=f'{u} kata {w["de"]}';kc[w['k']]=kc.get(w['k'],0)+1
            if w['de'] in seenw:F(a,'sudah dipakai di '+seenw[w['de']])
            seenw[w['de']]=u;src(a,w['src'])
            if not w.get('id'):F(a,'tanpa arti')
            g=db.execute("select gender,plural from wikt where word=? and pos='noun' and formof='' and gender<>''",(w['de'],)).fetchall()
            if w['k'] in G:
                gs={x for r in g for x in r[0].split(',')}|{r[0] for r in db.execute('select art from goethe where word=?',(w['de'],)) if r[0]}
                if not gs:W(a,'tidak ada di kamus lokal')
                elif G[w['k']] not in gs:F(a,f'{G[w["k"]]} ≠ kamus {gs}')
                ps={p for r in g for p in r[1].split(' / ') if p}
                if w.get('pl') and w['pl'] not in('—','-') and ps and w['pl'] not in ps:W(a,f'jamak {w["pl"]} ≠ {ps}')
            if w['src'].startswith('dwds:') and not db.execute('select 1 from goethe where word=?',(w['src'][5:],)).fetchone():F(a,'tidak ada di daftar Goethe DWDS; pakai wikt:')
        if sum(kc.get(k,0) for k in 'mfnp')<8:W(u,f'kata benda sedikit {kc}')
        r=d['rule']
        if not r.get('refs'):F(u,'rule.refs kosong')
        for x in r.get('refs',[]):src(u+' rule',x)
        for x in r['show']:
            src(u+' rule.show',x['src'],x['de'])
            for h in x['hi']:
                if h not in x['de']:F(u,f'hi "{h}" tidak ada di "{x["de"]}"')
        re2=0
        for j,x in enumerate(d['satz']):
            a=f'{u} satz[{j}]';N=len(x['chunks'])
            if not 3<=N<=9:F(a,f'{N} potongan')
            for o in x['orders']:
                if sorted(o)!=list(range(N)):F(a,f'orders bukan permutasi: {o}')
            t=' '.join(x['chunks'][k]['t'] for k in x['orders'][0])+x['end'];src(a,x['src'],t);dup(a,t)
            if x['rail'] not in('v2','v1','vend') or any(c['k'] not in 'mfnpvx' for c in x['chunks']):F(a,'rail/k salah')
            if x['rail']=='v2':
                for o in x['orders']:
                    if x['chunks'][o[1]]['k']!='v':F(a,f'v2 tapi posisi 2 bukan verba: {" ".join(x["chunks"][k]["t"] for k in o)}')
            re2+=len({o[0] for o in x['orders']})>1
        if re2<(4 if lv<'b1' else 3):W(u,f'hanya {re2} satz yang bisa dibangun ulang')
        for j,x in enumerate(d['endung']):
            a=f'{u} endung[{j}]';t=x['text']
            for q,s in enumerate(x['slots']):
                if '{%d}'%q not in t:F(a,'slot tidak ada di text')
                if len(set(s['opts']))!=len(s['opts']) or not 0<=s['a']<len(s['opts']) or len(s['opts'])<3:F(a,'opts/a salah')
                else:t=t.replace('{%d}'%q,s['opts'][s['a']])
                if not s.get('why'):F(a,'why kosong')
            src(a,x['src'],t);dup(a,t)
        for j,x in enumerate(d['hoeren']):
            a=f'{u} hoeren[{j}]';src(a,x['src'],x['de']);dup(a,x['de'])
            if any(n(e) in n(x['de']).split() for e in x['extra']):F(a,'extra sama dengan kata di kalimat')
        g=d['gespraech'];du=[t for t in g['turns'] if t['who']=='du']
        if len(du)<4 or sum('pick' in t for t in du)<2:F(u,f'gespraech: giliran du {len(du)}, pick {sum("pick" in t for t in du)}')
        for t in g['turns']:
            s=t.get('src',g['src']);src(u+' gespraech',s,None if s=='app' else t['de'],free=True)
            if 'pick' in t and len(t['pick'])!=2:F(u,'pick harus 2')
            if 'alt' in t:
                kata=lambda s:sorted(n(s).split())
                if t['who']!='du' or 'pick' in t:F(u,'alt hanya untuk jawaban yang dirakit: '+t['de'])
                for x in t['alt']:
                    if kata(x)!=kata(t['de']):F(u,f'alt memakai kata yang berbeda: {t["de"]} | {x}')
                if len({n(x) for x in [t['de'],*t['alt']]})!=len(t['alt'])+1:F(u,'alt kembar: '+t['de'])
            if t['who']=='du' and 'pick' not in t and len(t['de'].split())>9:W(u,'giliran rakit terlalu panjang: '+t['de'])
        if 'duAb' in g and not(g['formal'] and 0<g['duAb']<len(g['turns'])):F(u,'duAb hanya untuk obrolan formal dan harus di dalam obrolan')
        for j,x in enumerate(d['fehler']):
            a=f'{u} fehler[{j}]'
            if x['wrong'] is None:t=x['de']
            elif x['de'].count(x['wrong'])!=1:F(a,f'wrong "{x["wrong"]}" muncul {x["de"].count(x["wrong"])}×');continue
            else:t=x['de'].replace(x['wrong'],x['right'])
            src(a,x['src'],t);dup(a,t)
        ok=sum(x['wrong'] is None for x in d['fehler'])
        if not 1<=ok<=1+len(d['fehler'])//6:W(u,f'kalimat yang memang benar di fehler: {ok}')
        for x in d['werk']:
            a=f'{u} werk {x["de"]}';src(a,x['src'])
            if ''.join(x['parts']).lower()!=x['de'].lower():F(a,'parts ≠ de')
            g=db.execute("select gender from wikt where word=? and gender<>'' and formof=''",(x['de'],)).fetchall()
            if x['k'] in G and g and G[x['k']] not in ','.join(q[0] for q in g):F(a,f'gender ≠ {g}')
            elif not db.execute('select 1 from wikt where word=?',(x['de'],)).fetchone():F(a,'tidak ada di Wiktionary')
            for z in rangkaian([*x['parts'],*x['extra']],len(x['parts'])) if PENGECOH else (): # kata lain yang juga bisa dirangkai; boleh ada asal artinya jelas beda dari `id`
                if z!=x['de'].lower() and db.execute("select 1 from wikt where word in (?,?) and formof=''",(z,z.capitalize())).fetchone():W(a,f'potongannya juga bisa jadi "{z}"')
        l=d['lesen'];fl=[s for p in l['paras'] for s in p]
        for s in fl:src(u+' lesen',l['src'],s,adapted=l.get('adapted',False),free=l['src']=='app')
        print(f'  {u}: {sum(len(s.split()) for s in fl)} kata bacaan, gender {kc}')
        for q in l['qs']:
            if not -1<=q['ev']<len(fl):F(u,'ev di luar teks')
        for k in l['gloss']:
            if k.lower() not in ' '.join(fl).lower():W(u,f'gloss "{k}" tidak ada di teks')
        for k in('task','points','model','src'):
            if not d['schreiben'].get(k):F(u,'schreiben.'+k)
    tp=C+f'{lv}-tes.json'
    if os.path.exists(tp) and not only:
        d=json.load(open(tp));cn={}
        for p in d['parts']:
            cn[p['skill']]=cn.get(p['skill'],0)+len(p['items'])
            for x in p['items']:
                if len(set(x['opts']))!=len(x['opts']) or not 0<=x['a']<len(x['opts']):F('tes','opts/a: '+x['q'][:50])
            if p['skill']=='hoeren' and not p.get('audio'):F('tes','hoeren tanpa audio')
            a='tes '+p['title'];ss=[p['src']] if isinstance(p['src'],str) else p['src'];[src(a,s,free=True) for s in ss]
            if (p.get('asal') in('utuh','ringkas','rangkai'))==(ss==['app']):F(a,'asal harus utuh, ringkas, atau rangkai; kosong hanya untuk src app')
            if p.get('asal')=='utuh': # tiap kalimat sumber harus muncul persis, dan tiap kalimat tes harus berasal dari sumber itu
                t=n(' '.join([p.get('text',''),*(y['de'] for y in p.get('audio') or []),*(x['q'].replace('___',x['opts'][x['a']]) for x in p['items'])]))
                for s in ss:
                    r=s.startswith('tatoeba:') and db.execute('select de from sent where id=?',(int(s[8:]),)).fetchone()
                    if not r or n(r[0]) not in t:F(a,f'ditandai utuh, tapi {s} tidak muncul persis: {r and r[0]}')
        print('  tes:',cn,[o['skill'] for o in d['out']]);[src('tes',r) for r in d.get('refs',[])]
    for k in S:
        if not all(S[k].get(q) for q in('title','url','lic')):F('src',k+' tidak lengkap')
        if k not in used:W('src',k+' tidak dipakai')
    print(f'{lv}: {bad} gagal, {warn} perlu diperiksa');sys.exit(bad>0)
PENGECOH='--pengecoh' in sys.argv;ar=[x for x in sys.argv[1:] if x[:2]!='--'];main(ar[0],ar[1:])
