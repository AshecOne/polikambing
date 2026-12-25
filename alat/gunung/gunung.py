"""Gunung Polikambing 3D: bentuk, warna, dan cahaya yang dihitung di sini lalu ditempel sebagai tekstur, supaya ringan di HP.
   blender -b -P alat/gunung/gunung.py -- <folder hasil> <huruf.ttf> <kambing.glb> contoh | gambar | jadi utama | jadi tentang
   contoh = gambar tiap stasiun di layar HP dan laptop; gambar = gambar diam untuk perangkat tanpa WebGL dan pratinjau link;
   jadi = hitung cahaya satu zona, lalu tulis <zona>.glb dan cahaya-<zona>.png"""
import sys, os, math, json, random
SINI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, SINI)
from bersama import *
from mathutils import Matrix, bvhtree
import bmesh
HASIL, HURUF, KAMBING, *mode = sys.argv[sys.argv.index('--') + 1:]
STASIUN = {k: v for k, v in json.load(open(os.path.join(SINI, '../../src/gunung/stasiun.json'))).items() if k != '_'}
AKAR = os.path.join(SINI, '../..')
os.makedirs(HASIL, exist_ok=True)
s = bersih(); s.cycles.transparent_max_bounces = 64; acak = random.Random(7)
huruf = bpy.data.fonts.load(HURUF)

RUMPUT, RUMPUT2, TANAH, KERTAS, BIRU, HIJAU, BATU, SALJU = '#5db26f', '#46965a', '#2f7a4b', '#fbfcfa', '#2444c8', '#0a7a52', '#8f97a8', '#f7fafc'
DER, DIE, DAS, KAYU, MENTAH, HITAM, EMAS = '#2f5fe0', '#d8361f', '#0d7a4d', '#c79f73', '#fff8f0', '#17181c', '#e8ae38'
zona = {'utama': [], 'tentang': []}; Z = 'utama'
SEL = 0.36   # besar kotak buku kotak

PENTING = 1.0   # jatah tekstur cahaya: benda di jalur kambing lebih rinci, tanah dan latar cukup kasar
def daftar(o):
    b = o.data.uv_layers.get('Bobot') or o.data.uv_layers.new(name='Bobot')
    for d in b.data: d.uv = (PENTING, 0)
    if 'Kotak' not in o.data.uv_layers:   # (0,5; 0,5) = tidak bergaris
        l = o.data.uv_layers.new(name='Kotak')
        for d in l.data: d.uv = (0.5, 0.5)
    zona[Z].append(o); return o
def baru(nama, t, m): me = bpy.data.meshes.new(nama); me.from_pydata(t, [], m); me.update(); o = bpy.data.objects.new(nama, me); s.collection.objects.link(o); return o

def kubus(c, u, putar=0, tepi=.06, warna=KERTAS, kotak=False, ruas=2):
    """c = tengah alas, u = ukuran (x, y, z). kotak = beri garis buku kotak."""
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.data.transform(Matrix.Diagonal((*u, 1))); me = o.data
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(tepi, min(u) * .4); b.segments = ruas; terapkan(o)
    warnai(o, warna); l = o.data.uv_layers.new(name='Kotak') if 'Kotak' not in o.data.uv_layers else o.data.uv_layers['Kotak']
    while len(o.data.uv_layers) > 1: o.data.uv_layers.remove([x for x in o.data.uv_layers if x.name != 'Kotak'][0])
    l = o.data.uv_layers['Kotak']
    for p in o.data.polygons:
        ax = max(range(3), key=lambda i: abs(p.normal[i])); datar = abs(p.normal[ax]) > .999; q = [i for i in range(3) if i != ax]
        for i in p.loop_indices: v = o.data.vertices[o.data.loops[i].vertex_index].co; l.data[i].uv = ((v[q[0]] + u[q[0]] / 2) / SEL, (v[q[1]] + u[q[1]] / 2) / SEL) if kotak and datar else (0.5, 0.5)
    o.data.transform(Matrix.Translation((c[0], c[1], c[2] + u[2] / 2)) @ Matrix.Rotation(math.radians(putar), 4, 'Z')); return daftar(o)

def lapis(*a, **k):
    global PENTING; lama = PENTING; PENTING = .4 if a[2] > 2.6 else 1.5; o = _lapis(*a, **k); PENTING = lama; return o
def _lapis(cx, cy, r, z0, z1, benih, atas=RUMPUT, sisi=TANAH, n=44, kasar=.07, tepi=.10, pipih=1.0, sudut=0):
    """Satu lapis garis ketinggian: lempeng bertepi tak beraturan."""
    a = random.Random(benih); g = [(k, a.uniform(-1, 1) * kasar / k ** .6, a.uniform(0, 6.28)) for k in (2, 3, 5, 7)]; T = []
    if sudut: S = [a.uniform(1 - kasar * 2, 1 + kasar) for _ in range(sudut)]
    for z in (z0, z1):
        for i in range(n):
            w = 2 * math.pi * i / n; f = 1 + sum(b * math.cos(k * w + h) for k, b, h in g)
            if sudut:   # batu: sudut yang lurus
                p = i / n * sudut; j = int(p); w0, w1 = 2 * math.pi * j / sudut, 2 * math.pi * (j + 1) / sudut; q = p - j
                x = (1 - q) * math.cos(w0) * S[j] + q * math.cos(w1) * S[(j + 1) % sudut]; y = (1 - q) * math.sin(w0) * S[j] + q * math.sin(w1) * S[(j + 1) % sudut]; m = 1 if z == z1 else 1.08
                T.append((cx + r * x * m, cy + r * y * m * pipih, z))
            else: T.append((cx + r * f * math.cos(w), cy + r * f * math.sin(w) * pipih, z))
    o = baru('lapis', T, [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    bm = bmesh.new(); bm.from_mesh(o.data); e = [x for x in bm.edges if all(v.co.z > z1 - 1e-4 for v in x.verts)]
    bmesh.ops.bevel(bm, geom=e, offset=tepi, segments=2, profile=.6, affect='EDGES'); bm.to_mesh(o.data); bm.free()
    warnai(o, lambda c, nn: atas if nn.z > .35 else sisi); return daftar(o)

def kurva(nama, splines, tebal, tepi, M, warna, ruas=1):
    cu = bpy.data.curves.new(nama, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = tebal / 2; cu.bevel_depth = tepi; cu.bevel_resolution = ruas
    for P in splines: sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1); sp.use_cyclic_u = True; [setattr(sp.points[i], 'co', (*p, 0, 1)) for i, p in enumerate(P)]
    return jadikan(nama, cu, M, warna)
def jadikan(nama, data, M, warna):
    o = bpy.data.objects.new(nama, data); s.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.materials.clear(); me.transform(M); q = bpy.data.objects.new(nama, me); s.collection.objects.link(q); warnai(q, warna); return daftar(q)
TEGAK = Matrix.Rotation(math.radians(90), 4, 'X')   # bidang x-y menjadi menghadap kamera
def muka(c, putar, dz, depan):   # letak di sisi depan sebuah kubus: c = tengah alas
    return Matrix.Translation((c[0], c[1], c[2])) @ Matrix.Rotation(math.radians(putar), 4, 'Z') @ Matrix.Translation((0, -depan, dz)) @ TEGAK
def teks(isi, besar, tebal, M, warna, lebar=None):
    cu = bpy.data.curves.new('teks', 'FONT'); cu.body = isi; cu.font = huruf; cu.size = besar; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = tebal / 2; cu.bevel_depth = .012; cu.bevel_resolution = 1; cu.resolution_u = 4
    polos = cu.copy(); polos.bevel_depth = polos.extrude = 0; o = bpy.data.objects.new('polos', polos); s.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    luar = bvhtree.BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons]); q = jadikan('teks', cu, Matrix(), warna)
    for v in q.data.vertices:   # bevel di lekuk huruf yang sangat rapat (seperti "d") bisa melesat menjadi duri: kembalikan ke tepi hurufnya
        p, _, _, jauh = luar.find_nearest((v.co.x, v.co.y, 0))
        if jauh > .02: v.co.x, v.co.y = p.x, p.y
    q.data.transform(M); return q

PETA = json.load(open(f'{AKAR}/public/mandarin/data/goresan/peta.json'))
def goresan(c):
    """Garis luar tiap goresan sebagai titik-titik, dalam kotak 0–1."""
    d = json.load(open(f'{AKAR}/public/mandarin/data/goresan/{PETA[c]}.json'))[c]['strokes']; H = []
    for g in d:
        t = g.replace('Z', '').split(); P, i, kini = [], 0, None
        while i < len(t):
            k = t[i]; b = {'M': 1, 'L': 1, 'Q': 2, 'C': 3}[k]; q = [(float(t[i + 1 + 2 * j]) / 1024, (float(t[i + 2 + 2 * j]) + 124) / 1024) for j in range(b)]; i += 1 + 2 * b
            if k in 'ML': P.append(q[0])
            else:
                for f in (.25, .5, .75, 1):
                    L = [kini, *q]
                    while len(L) > 1: L = [tuple(x + (y - x) * f for x, y in zip(a, c_)) for a, c_ in zip(L, L[1:])]
                    P.append(L[0])
            kini = q[-1]
        R = [p for j, p in enumerate(P) if math.dist(p, P[j - 1]) > .004]; H.append(R)
    return H
def penting(f):
    def g(*a, **k):
        global PENTING; lama = PENTING; PENTING = 2.0; o = f(*a, **k); PENTING = lama; return o
    return g
@penting
def kubus_hanzi(c, u, putar, hanzi, warna):
    """Kubus latihan menulis: bingkai, garis bantu putus-putus, dan hanzi yang timbul."""
    kubus(c, (u, u, u), putar, .07, KERTAS, True, 3); d = u / 2
    M = muka(c, putar, d, d + .004); w, r = u * .012, u * .43
    pita = lambda x0, y0, x1, y1, h: (lambda o: (o.data.transform(M), warnai(o, h), daftar(o)))(baru('pita', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)]))
    for a in (-r, r): pita(a - w, -r - w, a + w, r + w, BIRU); pita(-r + w, a - w, r - w, a + w, BIRU)
    n = 11
    for i in range(n):
        if i % 2 == 0: a, b = -r + 2 * r * (i + .14) / n, -r + 2 * r * (i + .86) / n; pita(-w * .7, a, w * .7, b, '#9db0ee'); pita(a, -w * .7, b, w * .7, '#9db0ee')
    k = u * .80
    for j, P in enumerate(goresan(hanzi)): kurva('goresan', [[((x - .5) * k, (y - .5) * k) for x, y in P]], u * .085 + j * .003, .014, M @ Matrix.Translation((0, 0, u * .04)), warna)

@penting
def balok(c, u, putar, warna, isi=None, besar=1, tinta='#ffffff'):
    kubus(c, u, putar, .07, warna, ruas=3)
    if isi: teks(isi, besar, .10, muka(c, putar, u[2] / 2 - besar * .02, u[1] / 2 + .03), tinta)
def gedung(c, u, putar, warna, kaca='#ffd977', atap=None):
    kubus(c, u, putar, .05, warna); M = lambda x, z: muka(c, putar, z, u[1] / 2 + .004) @ Matrix.Translation((x, 0, 0)); nx, nz = max(1, round(u[0] / .55)), max(1, round(u[2] / .62))
    for i in range(nx):
        for j in range(nz):
            x, z, a, b = (i + .5) / nx * u[0] - u[0] / 2, (j + .5) / nz * u[2], .13, .17
            o = baru('jendela', [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [(0, 1, 2, 3)]); o.data.transform(M(x, z)); warnai(o, kaca if acak.random() < .6 else HITAM); daftar(o)
    if atap:
        x, y, h = u[0] / 2 + .08, u[1] / 2 + .08, u[0] * .42; o = baru('atap', [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (0, -y, h), (0, y, h)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5)])
        o.data.transform(Matrix.Translation((c[0], c[1], c[2] + u[2])) @ Matrix.Rotation(math.radians(putar), 4, 'Z')); warnai(o, atap); daftar(o)
def cemara(x, y, z, t):
    for i, (a, b, r) in enumerate(((.18, .62, .34), (.44, .84, .27), (.68, 1.06, .19))):
        n = 9; o = baru('cemara', [(x + t * r * math.cos(6.283 * k / n + i), y + t * r * math.sin(6.283 * k / n + i), z + t * a) for k in range(n)] + [(x, y, z + t * b)], [(k, (k + 1) % n, n) for k in range(n)] + [tuple(range(n))[::-1]]); warnai(o, ('#1d5f3e', '#23704a', '#2b8056')[i]); daftar(o)
    kubus((x, y, z), (.09 * t, .09 * t, .24 * t), 20, .01, '#7a5537', ruas=1)
def rumput(x, y, z, b, warna='#79cc84'):
    a = random.Random(b); T, F = [], []
    for i in range(5): w, h, m = a.uniform(0, 6.28), a.uniform(.12, .26), a.uniform(-.07, .07); p = (x + a.uniform(-.09, .09), y + a.uniform(-.09, .09)); dx, dy = .022 * math.cos(w), .022 * math.sin(w); k = len(T); T += [(p[0] - dx, p[1] - dy, z - .01), (p[0] + dx, p[1] + dy, z - .01), (p[0] + m, p[1] + m * .4, z + h)]; F.append((k, k + 1, k + 2))
    o = baru('rumput', T, F); warnai(o, warna); daftar(o)
def bunga(x, y, z, warna):
    kubus((x, y, z - .01), (.018, .018, .2), 0, .002, '#2f7a4b', ruas=1); bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=.055, location=(x, y, z + .21)); o = bpy.context.object; o.scale.z = .7; bpy.ops.object.transform_apply(); o.data.uv_layers.remove(o.data.uv_layers[0]); warnai(o, warna); daftar(o)

# ── Zona utama ──────────────────────────────────────────────────────────
# Kaki gunung. Gunungnya selalu di kanan kambing, supaya kiri dan atasnya langit kosong untuk tulisan.
for i, (r, z) in enumerate(((2.2, 0), (3.9, -.55), (6.2, -1.15), (9.2, -1.8), (13, -2.6))): lapis(-2.6 + i * .8, -3.4 + i * .5, r, z - .75, z, 20 + i, RUMPUT if i % 2 == 0 else '#55a868')
lapis(.9, -2.2, 1.45, -1.2, 1.2, 31, '#55a868'); lapis(3.6, -.9, 1.6, -1.2, 2.8, 33, RUMPUT); lapis(5.8, 2.6, 4.4, -2, 1.9, 34, '#55a868')
for x, y, z, t in ((-6.3, -.6, -1.15, 1.1), (-7.2, .8, -1.15, 1.5), (-5.6, 1.4, -1.15, 1.2), (4.6, -1.5, 2.78, 1.1), (1.6, -1.6, 1.18, 1.0), (-.9, -.6, -.55, 1.5), (-.2, .1, -.55, 2.0), (5.4, -2.4, -1.15, 2.2), (6.6, -1.6, -1.15, 2.9)): cemara(x, y, z, t)
for i in range(46):
    w, r = acak.uniform(0, 6.28), acak.uniform(.75, 2.0); x, y = -2.6 + r * math.cos(w), -3.4 + r * math.sin(w)
    if abs(x + 2.6) < .85 and abs(y + 3.6) < .5: continue
    (bunga(x, y, 0, acak.choice(('#f6b39d', EMAS, '#fdfdf8'))) if i % 5 == 0 else rumput(x, y, 0, i))
for i in range(12): rumput(.9 + acak.uniform(-1, 1), -2.4 + acak.uniform(-.9, .9), 1.2, 100 + i); rumput(3.6 + acak.uniform(-1.1, 1.1), -1.1 + acak.uniform(-1, 1), 2.8, 130 + i)

# Buku kotak
PENTING = .45
for i in range(15):   # tumpukan buku di belakang dan di bawah kubusnya
    z = .3 + i * .56; kubus((3.4 + acak.uniform(-.3, .3), 5.4 + acak.uniform(-.2, .2), z), (8.4 - i * .2, 6.2 - i * .12, .5), acak.uniform(-6, 6), .05, KERTAS if i % 4 else '#dfe6fb', True)
PENTING = 1.0
for i in range(9): kubus((.2 + acak.uniform(-.1, .1), .9, .4 + i * .578), (2.9, 2.9, .53), acak.uniform(-10, 10), .05, KERTAS if i % 3 else BIRU, bool(i % 3))
for i in range(5): kubus((2.95, .9, .9 + i * .62), (2.2, 2.2, .57), acak.uniform(-11, 11), .05, KERTAS if i % 3 != 1 else '#dfe6fb', True)
kubus_hanzi((5.5, .7, 2.6), 2.0, 9, '上', BIRU); kubus_hanzi((2.95, .7, 4.0), 2.3, -5, '山', '#cf2730'); kubus_hanzi((.15, .7, 5.6), 3.2, 4, '羊', HIJAU)

# Kota balok
kubus((6.2, 6.0, 8.7), (7.6, 7.0, .8), 0, .08, KAYU, ruas=2); kubus((6.6, 5.4, 9.5), (6.4, 5.6, .8), 3, .08, '#b98f63')
balok((3.4, 1.1, 9.1), (2.7, 1.9, 1.2), -5, KAYU, 'auf', 1.25, HITAM); kubus((3.5, 1.4, 8.3), (3.0, 2.2, .8), 4, .07, MENTAH)
balok((6.3, 1.3, 10.7), (3.5, 1.9, 1.4), 6, DER, 'der Berg', 1.02); kubus((6.4, 1.6, 9.3), (3.0, 2.0, 1.4), -4, .07, MENTAH)
balok((3.1, 1.4, 12.6), (5.0, 2.1, 2.0), 0, DIE, 'Ziege', 2.05); balok((1.55, 1.4, 14.6), (1.75, 1.9, 1.15), 5, DIE, 'die', 1.15)
kubus((3.0, 1.9, 11.4), (3.4, 2.2, 1.2), 5, .07, DAS); kubus((2.4, 2.0, 10.2), (2.4, 2.0, 1.2), -6, .07, MENTAH)
for c, u, p, w, a in (((3.6, 4.4, 10.2), (1.7, 1.6, 2.2), 6, MENTAH, DIE), ((5.6, 4.4, 10.2), (1.7, 1.6, 3.7), -5, DAS, None), ((7.5, 4.0, 10.3), (1.7, 1.6, 4.3), 5, MENTAH, DER), ((9.4, 4.0, 9.4), (1.6, 1.6, 4.2), -7, '#f2b41c', None), ((10.9, 4.8, 8.9), (1.5, 1.5, 3.2), 9, MENTAH, DIE)): gedung(c, u, p, w, atap=a)

# Puncak
for i, (x, y, r, z) in enumerate(((9.0, 8.2, 5.2, 11.5), (8.8, 7.6, 4.7, 13.4), (8.6, 7.0, 4.1, 15.0), (8.3, 6.2, 3.6, 16.2), (8.0, 5.6, 3.0, 17.5), (7.7, 5.0, 2.4, 18.9))): lapis(x, y, r, z - 2.2, z, 60 + i, SALJU, BATU, 40, .09, .12, .8, 8)
lapis(7.0, 2.2, 1.3, 14.4, 16.4, 71, SALJU, BATU, 40, .06, .10, 1, 7); lapis(9.7, 2.8, 1.35, 14.4, 18.5, 72, SALJU, BATU, 40, .06, .10, 1, 7); lapis(7.05, 3.2, 1.45, 17.4, 20.6, 73, SALJU, BATU, 40, .06, .10, 1, 7)
lapis(5.2, 4.4, .8, 15.6, 18.3, 74, SALJU, BATU, 40, .06, .08, 1, 6); lapis(9.3, 4.4, .9, 17.6, 19.7, 75, SALJU, BATU, 40, .06, .08, 1, 6)
BX, BY = 8.02, 3.5
kubus((BX, BY, 20.5), (.075, .075, 2.6), 0, .02, HITAM, ruas=1)
N = 12; T = [(BX + .04 + 1.35 * i / N, BY + .10 * math.sin(i * .95) * (i / N) ** .5, z + .05 * math.sin(i * .8)) for z in (22.15, 23.0) for i in range(N + 1)]
bendera = baru('bendera', T, [(i, i + 1, N + 2 + i, N + 1 + i) for i in range(N)]); warnai(bendera, EMAS); m = bendera.modifiers.new('t', 'SOLIDIFY'); m.thickness = .03; terapkan(bendera); daftar(bendera)

# ── Zona Tentang ────────────────────────────────────────────────────────
Z = 'tentang'
for i, (r, z) in enumerate(((2.2, 0), (4.2, -.5), (7.0, -1.1))): lapis(59.8 + i * .9, .2 + i * .6, r, z - .7, z, 80 + i, RUMPUT if i % 2 == 0 else '#55a868')
lapis(67.2, 1.0, 5.2, -1.6, -.3, 84, '#55a868', pipih=.62); lapis(75.0, .9, 4.4, -1.6, -.2, 85, RUMPUT, pipih=.7)
for i in range(40):
    w, r = acak.uniform(0, 6.28), acak.uniform(.7, 2.0); x, y = 59.8 + r * math.cos(w), .2 + r * math.sin(w)
    if abs(x - 60) < .8 and abs(y) < .55: continue
    (bunga(x, y, 0, acak.choice(('#f6b39d', EMAS, '#fdfdf8'))) if i % 5 == 0 else rumput(x, y, 0, 300 + i))
for x, y, z, t in ((57.2, 1.4, -.5, 2.4), (58.4, 2.6, -.5, 1.8), (62.0, 2.6, -.5, 2.6), (63.2, 3.6, -1.1, 2.0), (71.4, 2.6, -.3, 2.3), (66.0, 3.0, -.3, 2.2), (78.2, 1.8, -.2, 2.4), (72.6, 2.2, -.2, 1.5)): cemara(x, y, z, t)
PENTING = 1.8
for i, (x, w) in enumerate(((63.6, KERTAS), (65.5, DER), (67.4, DIE), (69.3, DAS))):   # empat langkah belajar
    t = 1.0 + i; kubus((x, .2, -.6), (1.62, 1.62, t + .6), (3, -4, 4, -3)[i], .08, w, i == 0, 3); teks(str(i + 1), 1.15, .10, muka((x, .2, -.6), (3, -4, 4, -3)[i], t + .6 - .82, .81 + .03), BIRU if i == 0 else '#ffffff')
z = -.2; buku = (('Tatoeba', DAS, '#ffffff', .78, 3.6), ('Wiktionary', MENTAH, HITAM, .92, 3.9), ('CC-CEDICT', DIE, '#ffffff', .80, 3.5), ('Wikipedia', '#f2b41c', HITAM, .86, 3.8), ('Klexikon', DER, '#ffffff', .72, 3.3), ('Wikibooks', KERTAS, BIRU, .62, 3.0))
for i, (j, w, t, h, l) in enumerate(buku):   # tumpukan buku: sumber materinya
    p = (-3, 5, -4, 3, -5, 4)[i]; x = 75.1 + (-.08, .1, -.05, .06, -.04, 0)[i]; h = h if i < 5 else 4.5 - z
    kubus((x, .3, z), (l, 2.5, .07), p, .02, w, ruas=1); kubus((x, .3, z + h - .07), (l, 2.5, .07), p, .02, w, ruas=1)   # sampul
    kubus((x, .34, z + .06), (l - .12, 2.36, h - .12), p, .01, '#f3ecdc', ruas=1); kubus((x, .3, z), (l, .16, h), p, .05, w); o = zona[Z][-1]
    R = Matrix.Translation((x, .3, 0)) @ Matrix.Rotation(math.radians(p), 4, 'Z'); o.data.transform(R @ Matrix.Translation((0, -1.2, 0)) @ R.inverted())
    teks(j, h * .74, .05, muka((x, .3, z), p, h / 2 - .01, 1.29), t); z += h
PENTING = 1.0
lapis(72.2, .1, 1.15, -1.2, 2.6, 90, SALJU, BATU, 40, .06, .10, 1, 7)

# ── Awan ────────────────────────────────────────────────────────────────
bola = []
for x, y, z, r in ((0, 0, 0, .62), (.72, .08, -.06, .48), (-.70, .05, -.08, .46), (1.22, 0, -.2, .30), (-1.2, 0, -.2, .28), (.3, -.2, .28, .42), (-.34, .1, .22, .40)): bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=(x, y, z)); bola.append(bpy.context.object)
pilih(*bola); bpy.ops.object.join(); awan = bpy.context.object; awan.name = 'awan'; bpy.ops.object.transform_apply()
m = awan.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .06; m = awan.modifiers.new('h', 'SMOOTH'); m.iterations = 10; m = awan.modifiers.new('d', 'DECIMATE'); m.ratio = .12; terapkan(awan)
for v in awan.data.vertices: v.co.z = max(v.co.z, -.34)
while awan.data.uv_layers: awan.data.uv_layers.remove(awan.data.uv_layers[0])
warnai(awan, '#ffffff'); pilih(awan); bpy.ops.object.shade_smooth(); awan.location = (0, 0, -80)

# ── Bahan contoh: garis buku kotak dihitung seperti di web ──────────────
def bahan_gunung():
    m = bahan('gunung'); t = m.node_tree; n, L = t.nodes, t.links; d = [x for x in n if x.type == 'BSDF_DIFFUSE'][0]; a = [x for x in n if x.type == 'VERTEX_COLOR'][0]
    uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'Kotak'; p = n.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], p.inputs[0]); g = []
    def hit(op, x, y=0.0):
        q = n.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    for i in (0, 1): f = hit('FRACT', p.outputs[i]); g.append(hit('LESS_THAN', hit('MINIMUM', f, hit('SUBTRACT', 1.0, f)), .035))
    x = n.new('ShaderNodeMixRGB'); L.new(hit('MULTIPLY', hit('MAXIMUM', *g), .24), x.inputs[0]); L.new(a.outputs[0], x.inputs[1]); x.inputs[2].default_value = (*lin(BIRU), 1); L.new(x.outputs[0], d.inputs[0])
    g = n.new('ShaderNodeNewGeometry'); z = n.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], z.inputs[0]); r = n.new('ShaderNodeMapRange'); r.name = 'kabut'; r.interpolation_type = 'SMOOTHSTEP'; L.new(z.outputs[2], r.inputs[0]); r.inputs[1].default_value = -99; r.inputs[2].default_value = -98
    k = n.new('ShaderNodeMixShader'); b = n.new('ShaderNodeBsdfTransparent'); o = [q for q in n if q.type == 'OUTPUT_MATERIAL'][0]; L.new(r.outputs[0], k.inputs[0]); L.new(b.outputs[0], k.inputs[1]); L.new(d.outputs[0], k.inputs[2]); L.new(k.outputs[0], o.inputs[0]); return m
G = bahan_gunung()
gab = {}
for z_, os_ in zona.items():
    for o in os_: o.data.materials.clear(); o.data.materials.append(G)
    pilih(*os_); bpy.ops.object.join(); o = bpy.context.object; o.name = z_; gab[z_] = o; print(z_, 'muka', len(o.data.polygons), 'titik', len(o.data.vertices))

# ── Kamera: hitungan yang sama dengan bingkai() di src/gunung/dunia.ts ──
FOV = math.radians(26)
def arah(a, b): a, b = math.radians(a), math.radians(b); return Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
def bingkai(st, W, H, area):
    x0, y0, x1, y1 = area; w, h = st['kotak']; skala = min((x1 - x0) / w, (y1 - y0) / h); d = H / (2 * math.tan(FOV / 2) * skala)
    dx, dy = (x0 + x1) / 2 - W / 2, (y0 + y1) / 2 - H / 2; m = max(W, H); p = Vector(st['bidik'])
    k = kamera(p + arah(st['putar'], st['naik']) * d, p, geser=(-dx / m, dy / m)); k.data.sensor_fit = 'VERTICAL' if H > W else 'HORIZONTAL'
    k.data.angle = FOV if H > W else 2 * math.atan(math.tan(FOV / 2) * W / H); return k, d, p.z - (y1 - y0) / 2 / skala   # yang terakhir: tepi bawah bidang gambar, dalam satuan dunia
LAYAR = {'hp': (390, 844, (14, 70, 376, 470)), 'laptop': (1440, 900, (640, 70, 1400, 860))}

def pasang_kambing():
    bpy.ops.import_scene.gltf(filepath=KAMBING)
    for m in bpy.data.materials:
        if m.name.startswith('warna'): m.name = 'impor'   # bahan bawaan GLB dianggap logam
    R = [o for o in bpy.context.selected_objects if o.type == 'ARMATURE'][0]
    for o in bpy.context.selected_objects:
        if o.type == 'MESH':
            c = o.data.vertex_colors; c[0].name = 'Col'; o.data.materials.clear(); o.data.materials.append(bahan())
    if R.animation_data:
        for j in R.animation_data.nla_tracks: j.mute = True
        R.animation_data.action = [a for a in bpy.data.actions if a.name.startswith('diam')][0]; s.frame_set(0)
    return R
def taruh(R, st): R.location = st['pijak']; R.rotation_mode = 'XYZ'; R.rotation_euler = (0, 0, math.radians(st['hadap']))
def kabut(a, b): r = G.node_tree.nodes['kabut']; r.inputs[1].default_value, r.inputs[2].default_value = a, b
if 'contoh' in mode:
    R = pasang_kambing(); awan.location = (0, 0, -200); pilihan = [m for m in mode if m in STASIUN] or list(STASIUN)
    for nm, (W, H, area) in LAYAR.items():
        B = []
        for n in pilihan:
            st = STASIUN[n]; taruh(R, st); k, d, dasar = bingkai(st, W, H, area); kabut(dasar - 1.5, dasar + .5); print(n, nm, 'jarak', round(d, 1))
            f = .62 if nm == 'laptop' else .8; k2 = jepret(k, int(W * f), int(H * f), 24, st['langit']); B.append(k2)
        q = 4 if nm == 'hp' else 2; B += [np.zeros_like(B[0])] * (-len(B) % q) if len(B) > q else []; simpan(np.concatenate([np.concatenate(B[i:i + q], 1) for i in range(0, len(B), q)], 0), f'{HASIL}/stasiun-{nm}.png')

if 'gambar' in mode:
    R = pasang_kambing(); st = STASIUN['dasar']; taruh(R, st); awan.location = (0, 0, -200); kabut(-1.1, .15)
    k, *_ = bingkai({**st, 'kotak': [4.4, 3.6], 'bidik': [-2.6, -3.6, .95]}, 1100, 900, (0, 0, 1100, 900)); simpan(jepret(k, 1100, 900, 400), HASIL + '/diam.png')
    kabut(-3, -1.2)
    for n, W, H, area in (('pratinjau', 1200, 630, (430, 226, 970, 606)), ('fitur', 1024, 500, (438, 186, 802, 484))): k, *_ = bingkai(st, W, H, area); simpan(jepret(k, W, H, 400), f'{HASIL}/{n}.png')

if 'jadi' in mode:
    Z = mode[-1]; assert Z in gab, 'sebut zonanya: utama atau tentang'
    for z_ in [x for x in gab if x != Z]: bpy.data.objects.remove(gab.pop(z_))
    kabut(-99, -98)   # tanpa kabut saat menghitung cahaya
    from mathutils import geometry
    pohon = {}
    for z_, o in gab.items(): bm = bmesh.new(); bm.from_mesh(o.data); pohon[z_] = bvhtree.BVHTree.FromBMesh(bm, epsilon=0); bm.free()
    mata = {z_: [] for z_ in gab}   # semua letak kamera: tiap stasiun, dan di antara dua stasiun
    for z_ in gab:
        daf = [st for st in STASIUN.values() if st['zona'] == z_]
        for nm, (W, H, area) in LAYAR.items():
            L = []
            for st in daf: k, d, _ = bingkai(st, W, H, area); L.append((k.location.copy(), d)); bpy.data.objects.remove(k)
            for i, (p, d) in enumerate(L):
                mata[z_].append(p); mata[z_] += [p + Vector((a, 0, b)) * d * .16 for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                if i: mata[z_] += [L[i - 1][0].lerp(p, f) for f in (.25, .5, .75)]
    for z_, o in gab.items():
        # buang muka yang tidak pernah terlihat dari kamera mana pun; yang dibuang tetap ikut menghalangi cahaya
        me = o.data; T = pohon[z_]; lihat = set()
        for p in me.polygons:
            n = p.normal; c = p.center; pts = [c] + [c.lerp(me.vertices[i].co, .92) for i in p.vertices][:8]
            for m in mata[z_]:
                if p.area > 1e-6 and p.normal.dot(m - c) < 0 and p.area > .02: continue
                for q in pts:
                    d = m - q; j = d.length; h = T.ray_cast(q + d / j * .012, d / j, j)
                    if h[0] is None: lihat.add(p.index); break
                if p.index in lihat: break
        print(z_, 'terlihat', len(lihat), 'dari', len(me.polygons))
        pilih(o); bpy.ops.object.duplicate(); sisa = bpy.context.object; sisa.name = z_ + '-sembunyi'
        for x, buang in ((o, lambda i: i not in lihat), (sisa, lambda i: i in lihat)):
            bm = bmesh.new(); bm.from_mesh(x.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if buang(f.index)], context='FACES'); bm.to_mesh(x.data); bm.free()
        UK = {'utama': 2048, 'tentang': 1536}[z_]; l = o.data.uv_layers.new(name='Cahaya'); o.data.uv_layers.active = l; l.active_render = True
        pilih(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0016, area_weight=0, correct_aspect=True); bpy.ops.object.mode_set(mode='OBJECT')
        l = o.data.uv_layers['Cahaya']; b = o.data.uv_layers['Bobot'].data
        for i, d in enumerate(l.data): d.uv = d.uv * b[i].uv.x
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.0014); bpy.ops.object.mode_set(mode='OBJECT')
        o.data.uv_layers.remove(o.data.uv_layers['Bobot'])
        im = bpy.data.images.new('cahaya-' + z_, UK, UK, float_buffer=True); t = G.node_tree; n = t.nodes.get('panggang') or t.nodes.new('ShaderNodeTexImage'); n.name = 'panggang'; n.image = im; t.nodes.active = n
        s.cycles.samples = 600; s.render.bake.margin = 6; s.render.bake.use_clear = True; pilih(o)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6)
        a = np.empty(UK * UK * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(UK, UK, 4)[::-1, :, :3]; print(z_, 'cahaya terbesar', a.max(), 'persentil 99,5:', np.percentile(a[a > 0], 99.5), 'terisi', float((a.max(2) > 0).mean()))
        q = srgb(a / 1.5); simpan(np.concatenate([q, np.ones((UK, UK, 1))], 2), f'{HASIL}/cahaya-{z_}.png')
        u = o.data.uv_layers['Kotak'].data; print('kotak', len(u)); bpy.data.objects.remove(sisa)
        t.nodes.remove(n)
        # glTF menulis lapisan UV menurut urutannya: Kotak = TEXCOORD_0, Cahaya = TEXCOORD_1
        print([x.name for x in o.data.uv_layers])
    awan.location = (0, 0, 0); pilih(gab[Z], *([awan] if Z == 'utama' else []))
    bpy.ops.export_scene.gltf(filepath=f'{HASIL}/{Z}.glb', export_format='GLB', use_selection=True, export_animations=False, export_texcoords=True, export_normals=True, export_colors=True, export_materials='NONE', export_yup=True, export_apply=False)
    print('Jadi:', f'{HASIL}/{Z}.glb', os.path.getsize(f'{HASIL}/{Z}.glb'))
