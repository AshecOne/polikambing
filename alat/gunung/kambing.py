"""Kambing Polikambing 3D: bentuk, tulang, dan gerakannya.
   blender -b -P alat/gunung/kambing.py -- <kambing.glb> [folder contoh gambar]
   Menghadap +x. Titik nol di tanah, di antara keempat kakinya. Gerakan: diam, lompat, mbek, makan."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bersama import *
from mathutils import Matrix, Quaternion
import bmesh

BULU, TANDUK, TELINGA, GELAP, KAKI = '#fffdf6', '#e0a63a', '#e7c9a4', '#1b1c20', '#f1e9d8'
s = bersih(); s.render.fps = 30
kol = s.collection

# ── Bentuk ──────────────────────────────────────────────────────────────
def objek(nama, titik, muka):
    me = bpy.data.meshes.new(nama); me.from_pydata(titik, [], muka); me.update(); o = bpy.data.objects.new(nama, me); kol.objects.link(o); return o

def pipa(nama, jalur, n=20):
    """Tabung berpenampang lonjong. jalur: (x, y, z, jari-jari samping, jari-jari tegak lurus jalur di bidang x-z)."""
    P = [Vector(p[:3]) for p in jalur]; t, m = [], []
    for i, p in enumerate(P):
        a = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        u = Vector((0, 1, 0)); u = (u - a * u.dot(a)).normalized(); v = a.cross(u)
        for k in range(n):
            w = 2 * math.pi * k / n; c, d = math.cos(w), math.sin(w)
            c, d = (math.copysign(abs(q) ** 0.8, q) for q in (c, d))   # sedikit persegi, seperti bentuk di ikonnya
            t.append(p + u * c * jalur[i][3] + v * d * jalur[i][4])
    for i in range(len(P) - 1):
        for k in range(n): m.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    m += [tuple(range(n))[::-1], tuple((len(P) - 1) * n + k for k in range(n))]
    o = objek(nama, t, m); return o

def gabung(nama, daftar):
    pilih(*daftar); bpy.ops.object.join(); o = bpy.context.object; o.name = nama; return o

def lebur(o, u, halus, pangkas):
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = u
    m = o.modifiers.new('h', 'SMOOTH'); m.factor = 0.5; m.iterations = halus
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = pangkas
    terapkan(o); return o

DEPAN, BELAKANG, SISI = 0.36, -0.37, 0.165
POROS, BESAR = Vector((0.60, 0, 1.58)), 1.22   # kepalanya dibesarkan supaya wajahnya terbaca di layar kecil
HK = lambda p: tuple(POROS + (Vector(p) - POROS) * BESAR)
MK4 = Matrix.Translation(POROS) @ Matrix.Scale(BESAR, 4) @ Matrix.Translation(-POROS)
def kepala(o): o.data.transform(MK4); return o
badan = [
    pipa('b', [(-0.60, 0, 1.00, 0.13, 0.14), (-0.55, 0, 0.99, 0.225, 0.25), (-0.40, 0, 0.98, 0.275, 0.30), (-0.05, 0, 0.96, 0.285, 0.30), (0.28, 0, 0.98, 0.28, 0.31), (0.44, 0, 1.03, 0.225, 0.26), (0.52, 0, 1.06, 0.13, 0.16)]),
    pipa('l', [(0.22, 0, 1.02, 0.20, 0.23), (0.44, 0, 1.24, 0.185, 0.225), (0.60, 0, 1.50, 0.165, 0.20), (0.68, 0, 1.68, 0.16, 0.18)]),
    kepala(pipa('k', [(0.50, 0, 1.72, 0.12, 0.12), (0.56, 0, 1.72, 0.185, 0.185), (0.70, 0, 1.70, 0.195, 0.195), (0.88, 0, 1.61, 0.165, 0.165), (1.04, 0, 1.52, 0.135, 0.125), (1.15, 0, 1.465, 0.115, 0.105), (1.20, 0, 1.44, 0.07, 0.065)])),
    pipa('e', [(-0.54, 0, 1.12, 0.085, 0.085), (-0.68, 0, 1.24, 0.075, 0.085), (-0.77, 0, 1.38, 0.05, 0.06), (-0.80, 0, 1.47, 0.02, 0.025)], 14),
    kepala(pipa('j', [(1.03, 0, 1.42, 0.075, 0.07), (0.99, 0, 1.31, 0.062, 0.07), (0.955, 0, 1.19, 0.035, 0.042), (0.94, 0, 1.10, 0.012, 0.014)], 14)),
]
for y in (SISI, -SISI):
    badan.append(pipa('kd', [(DEPAN - .02, y * .72, 0.94, 0.10, 0.13), (DEPAN, y * .96, 0.74, 0.108, 0.125), (DEPAN + .01, y, 0.62, 0.095, 0.105), (DEPAN + .02, y, 0.42, 0.072, 0.076), (DEPAN, y, 0.20, 0.064, 0.066), (DEPAN, y, 0.10, 0.066, 0.068)], 14))
    badan.append(pipa('kb', [(BELAKANG + .02, y * .70, 0.96, 0.11, 0.17), (BELAKANG + .02, y * .96, 0.76, 0.118, 0.165), (BELAKANG + .03, y, 0.62, 0.10, 0.125), (BELAKANG + .03, y, 0.46, 0.078, 0.088), (BELAKANG - .03, y, 0.22, 0.064, 0.068), (BELAKANG - .02, y, 0.10, 0.066, 0.068)], 14))
def luar(o):   # semua muka menghadap keluar; kalau terbalik, web tidak menggambarnya
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
kulit = luar(lebur(gabung('kulit', badan), 0.022, 14, 0.17))
# kaki bagian bawah sedikit lebih gelap daripada bulunya, seperti di ikon
warnai(kulit, BULU); _v = kulit.data.vertex_colors['Col'].data; _w = lambda h: Vector([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
for l in kulit.data.loops: a = max(0, min(1, (kulit.data.vertices[l.vertex_index].co.z - 0.34) / 0.36)); _v[l.index].color = (*_w(KAKI).lerp(_w(BULU), a * a * (3 - 2 * a)), 1)

keras = []   # (objek, tulang) yang menempel pada satu tulang saja
def tempel(o, warna, tulang, halus=True):
    luar(o); warnai(o, warna); keras.append((o, tulang)); return o
for sisi, y in (('L', SISI), ('R', -SISI)):
    for t, x in (('kd', DEPAN), ('kb', BELAKANG - .02)):
        o = pipa('kuku', [(x + .012, y, 0.125, 0.070, 0.072), (x + .015, y, 0.11, 0.078, 0.082), (x + .03, y, 0.012, 0.088, 0.10), (x + .03, y, 0.0, 0.080, 0.092)], 14); tempel(o, GELAP, f'{t}2.{sisi}')
    k = 1 if sisi == 'L' else -1
    J = []
    for i in range(27):
        f = i / 26; ruas = 1 + (0.07 if i % 3 == 1 and i < 22 else -0.02); w = math.radians(96 + 128 * f); r = 0.30 + 0.05 * f
        J.append((0.335 + r * math.cos(w - math.radians(90)) * 0.93 - 0.02, k * (0.082 + 0.17 * f ** 1.5), 1.80 + r * math.sin(w - math.radians(90)) * 1.12 + 0.02, 0.072 * (1 - 0.80 * f ** 1.9) * ruas, 0.082 * (1 - 0.80 * f ** 1.9) * ruas))
    J.append((J[-1][0] - .012, J[-1][1], J[-1][2] - .012, 0.004, 0.004)); tempel(kepala(pipa('tanduk', J, 12)), TANDUK, 'kepala')
    # telinga: daun yang agak cekung, mendatar ke samping
    T, M, n, l = [], [], 9, 7
    for i in range(n):
        f = i / (n - 1); a = math.sin(math.pi * min(1, f * 0.86 + 0.14)) ** 0.8 * 0.088 + 0.004
        for q in range(l):
            g = q / (l - 1) * 2 - 1
            T.append((0.555 - 0.10 * f + g * a, k * (0.15 + 0.34 * f), 1.735 - 0.09 * f ** 1.4 + 0.045 * g * g * math.sin(math.pi * f)))
    for i in range(n - 1):
        for q in range(l - 1): a = i * l + q; M.append((a, a + 1, a + l + 1, a + l)[::k])
    o = objek('telinga', T, M); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = 0.034; m.offset = 0; m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; terapkan(o); kepala(o); tempel(o, TELINGA, f'telinga.{sisi}')
    # mata: palang mendatar seperti di ikon, dengan setitik cahaya
    def palang(x, z, p, t, tebal, d, warna):
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (p, tebal, t); bpy.ops.object.transform_apply(location=False, rotation=False)
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(t, tebal) * 0.42; b.segments = 2; terapkan(o)
        R = Matrix.Rotation(math.radians(-13 * k), 4, 'Z') @ Matrix.Rotation(math.radians(14 * k), 4, 'X') @ Matrix.Rotation(math.radians(8), 4, 'Y')
        o.data.transform(Matrix.Translation((x, k * d, z)) @ R); return tempel(kepala(o), warna, 'mata')
    palang(0.805, 1.706, 0.142, 0.082, 0.06, 0.163, GELAP); palang(0.842, 1.725, 0.032, 0.029, 0.06, 0.1715, BULU)
    # senyum dan lubang hidung
    S = [(1.165, 0.080, 1.408), (1.12, 0.103, 1.402), (1.06, 0.118, 1.412), (0.99, 0.130, 1.436), (0.945, 0.136, 1.470)]
    tempel(pipa('senyum', [(x, k * y, z, 0.0115, 0.0115) for x, y, z in S], 6), GELAP, 'kepala'); kepala(keras[-1][0])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.017, location=(1.188, k * 0.045, 1.472)); o = bpy.context.object; bpy.ops.object.transform_apply(); tempel(kepala(o), GELAP, 'kepala')
# mulut yang terbuka saat mengembik: sembunyi di dalam moncong sampai tulangnya membesar
MULUT = (1.10, 0, 1.425)
for warna, r, dz in ((GELAP, (0.085, 0.082, 0.085), 0), ('#e58a7a', (0.062, 0.058, 0.032), -0.050)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=1, location=(MULUT[0] + (0.035 if dz else 0.02), 0, MULUT[2] + dz)); o = bpy.context.object; o.scale = r; bpy.ops.object.transform_apply(); tempel(kepala(o), warna, 'mulut')

# ── Tulang ──────────────────────────────────────────────────────────────
TULANG = {   # nama: (pangkal, ujung, induk)
    'akar': ((0, 0, 0), (0, 0, 0.3), None),
    'badan': ((0, 0, 0.97), (0, 0, 1.27), 'akar'),
    'pinggul': ((-0.02, 0, 0.97), (-0.50, 0, 0.98), 'badan'), 'dada': ((0.02, 0, 0.97), (0.44, 0, 1.03), 'badan'),
    'leher': ((0.38, 0, 1.16), (0.64, 0, 1.62), 'dada'), 'kepala': ((0.64, 0, 1.66), HK((1.16, 0, 1.46)), 'leher'),
    'mata': (HK((0.80, 0, 1.706)), HK((0.80, 0.2, 1.706)), 'kepala'), 'mulut': (HK(MULUT), HK((MULUT[0], 0.1, MULUT[2])), 'kepala'), 'ekor': ((-0.56, 0, 1.12), (-0.80, 0, 1.45), 'pinggul'),
}
for sisi, y in (('L', SISI), ('R', -SISI)):
    k = 1 if sisi == 'L' else -1
    TULANG[f'telinga.{sisi}'] = (HK((0.555, 0.15 * k, 1.735)), HK((0.45, 0.49 * k, 1.65)), 'kepala')
    TULANG[f'kd1.{sisi}'] = ((DEPAN, y, 0.86), (DEPAN + .02, y, 0.44), 'dada'); TULANG[f'kd2.{sisi}'] = ((DEPAN + .02, y, 0.44), (DEPAN, y, 0.0), f'kd1.{sisi}')
    TULANG[f'kb1.{sisi}'] = ((BELAKANG, y, 0.88), (BELAKANG + .035, y, 0.46), 'pinggul'); TULANG[f'kb2.{sisi}'] = ((BELAKANG + .035, y, 0.46), (BELAKANG - .02, y, 0.0), f'kb1.{sisi}')
ar = bpy.data.armatures.new('tulang'); rangka = bpy.data.objects.new('kambing', ar); kol.objects.link(rangka); pilih(rangka); bpy.ops.object.mode_set(mode='EDIT')
for n, (a, b, i) in TULANG.items(): e = ar.edit_bones.new(n); e.head, e.tail = a, b; e.parent = ar.edit_bones[i] if i else None
bpy.ops.object.mode_set(mode='OBJECT')
for n in ('akar', 'mata', 'mulut', 'telinga.L', 'telinga.R'): ar.bones[n].use_deform = False
pilih(kulit); rangka.select_set(True); bpy.context.view_layer.objects.active = rangka; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
tanpa = sum(1 for v in kulit.data.vertices if not v.groups); print('titik tanpa bobot:', tanpa); assert tanpa == 0
for n in ('akar', 'mata', 'mulut', 'telinga.L', 'telinga.R'): ar.bones[n].use_deform = True
for o, t in keras: o.vertex_groups.new(name=t).add(range(len(o.data.vertices)), 1, 'REPLACE')
mod = kulit.modifiers['tulang'] if 'tulang' in kulit.modifiers else kulit.modifiers[0]
pilih(kulit, *[o for o, _ in keras]); bpy.context.view_layer.objects.active = kulit; bpy.ops.object.join()
pilih(kulit); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.object.shade_smooth(); kulit.data.use_auto_smooth = True; kulit.data.auto_smooth_angle = math.radians(50)
kulit.data.materials.clear(); kulit.data.materials.append(bahan())
print('muka:', len(kulit.data.polygons), 'titik:', len(kulit.data.vertices))

# ── Gerakan ─────────────────────────────────────────────────────────────
# Semua sudut dalam derajat di bidang samping: positif = ujung depan naik. Kaki dihitung dari letak kukunya, jadi kuku yang menapak tidak bergeser.
SB = {n: ar.bones[n].matrix_local.to_quaternion().inverted() for n in TULANG}
def putar(n, y=0, z=0, x=0):   # sudut lokal terhadap induknya, di sumbu dunia
    q = Quaternion((0, 1, 0), math.radians(-y)) @ Quaternion((0, 0, 1), math.radians(z)) @ Quaternion((1, 0, 0), math.radians(x)); a = SB[n]; return a @ q @ a.inverted()
KAKI2 = {}
for t in ('kd', 'kb'):
    a, b, c = (Vector(v) for v in (TULANG[t + '1.L'][0], TULANG[t + '1.L'][1], TULANG[t + '2.L'][1])); KAKI2[t] = (a, b, c, (b - a).length, (c - b).length)
sudut = lambda v: math.degrees(math.atan2(v.z, v.x))
def rot(v, d, p):
    r = math.radians(d); w = v - p; return Vector((p.x + w.x * math.cos(r) - w.z * math.sin(r), v.y, p.z + w.x * math.sin(r) + w.z * math.cos(r)))

def pose(f, dx=0, dz=0, badan=0, dada=0, pinggul=0, leher=0, kepala=0, noleh=0, miring=0, telinga=(0, 0), ekor=0, kibas=0, mata=1, mulut=.02, kd=(0, 0), kb=(0, 0), kd2=None, kb2=None, tanah=True):
    """kd dan kb: geseran kuku depan dan belakang (x, z) dari letak berdirinya, terhadap tanah."""
    P = rangka.pose.bones
    def tulis(n, q=None, loc=None, sc=None):
        b = P[n]; b.rotation_mode = 'QUATERNION'
        b.rotation_quaternion = q or Quaternion(); b.keyframe_insert('rotation_quaternion', frame=f)
        if loc is not None: b.location = SB[n] @ Vector(loc); b.keyframe_insert('location', frame=f)
        if sc is not None: b.scale = sc; b.keyframe_insert('scale', frame=f)
    tulis('akar'); tulis('badan', putar('badan', badan), (dx, 0, dz)); tulis('dada', putar('dada', dada)); tulis('pinggul', putar('pinggul', pinggul))
    tulis('leher', putar('leher', leher, noleh * .45, miring * .4)); tulis('kepala', putar('kepala', kepala, noleh * .55, miring * .6)); tulis('ekor', putar('ekor', ekor, 0, kibas))
    tulis('telinga.L', putar('telinga.L', 0, 0, telinga[0])); tulis('telinga.R', putar('telinga.R', 0, 0, -telinga[1])); tulis('mata', None, None, (1, 1, 1) if mata == 1 else (1, mata, mata)); tulis('mulut', None, None, (mulut,) * 3)
    pus = Vector(TULANG['badan'][0]); G = Vector((dx, 0, dz))
    for t, bagian, sb, tuju, tuju2 in (('kd', 'dada', dada, kd, kd2), ('kb', 'pinggul', pinggul, kb, kb2)):
        a, b, c, l1, l2 = KAKI2[t]; pb = Vector(TULANG[bagian][0])
        for sisi, w in (('L', tuju), ('R', tuju2 or tuju)):
            p = rot(rot(a, sb, pb), badan, pus) + G; k = Vector((c.x + w[0], a.y, c.z + w[1])); d = k - p; d.y = 0; j = min(d.length, (l1 + l2) * 0.9995)
            arah = sudut(d); q = math.degrees(math.acos(max(-1, min(1, (l1 * l1 + j * j - l2 * l2) / (2 * l1 * j)))))
            s1 = arah + q; lutut = p + Vector((math.cos(math.radians(s1)), 0, math.sin(math.radians(s1)))) * l1; ujung = p + d.normalized() * j; s2 = sudut(ujung - lutut)
            r1, r2 = s1 - sudut(b - a), s2 - sudut(c - b); norm = lambda z: (z + 180) % 360 - 180
            tulis(f'{t}1.{sisi}', putar(f'{t}1.{sisi}', norm(r1 - badan - sb))); tulis(f'{t}2.{sisi}', putar(f'{t}2.{sisi}', norm(r2 - r1)))

def aksi(nama, kunci):
    a = bpy.data.actions.new(nama); a.use_fake_user = True; rangka.animation_data_create(); rangka.animation_data.action = a
    for f, k in kunci: pose(f, **k)
    for c in a.fcurves:
        for k in c.keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
    return a

D = dict
aksi('diam', [   # 5 detik, berulang
    (0, D(telinga=(0, 0))), (18, D(dz=-.010, leher=-2, kepala=1, ekor=4, kibas=10)), (24, D(dz=-.012, leher=-2, kepala=1, ekor=6, kibas=-14)), (30, D(dz=-.012, leher=-2.5, kepala=1, ekor=4, kibas=14)), (36, D(dz=-.010, leher=-2, kepala=1.5, kibas=0, telinga=(0, 0))),
    (52, D(dz=0, noleh=9, leher=1, kepala=2, telinga=(0, 0))), (55, D(noleh=9, leher=1, kepala=2, mata=.08, telinga=(24, 0))), (59, D(noleh=9, leher=1, kepala=2, telinga=(-14, 0))), (64, D(noleh=9, leher=1, kepala=2, telinga=(18, 0))), (70, D(noleh=9, leher=1, kepala=2)),
    (88, D(dz=-.012, noleh=2, leher=-2, kepala=-1, miring=4)), (104, D(dz=-.010, noleh=-4, leher=-1, kepala=0, miring=5)), (108, D(dz=-.008, noleh=-4, leher=-1, mata=.08, miring=5)), (112, D(dz=-.006, noleh=-4, leher=-1, miring=4, telinga=(0, 20))), (117, D(noleh=-4, leher=0, miring=3, telinga=(0, -10))), (124, D(noleh=-3, miring=2)), (150, D(telinga=(0, 0)))])
aksi('lompat', [  # 1 detik; web memutarnya mengikuti lengkung lompatannya. 0–6 ancang-ancang, 9–22 di udara, 24 mendarat
    (0, D()), (5, D(dz=-.23, dx=-.05, badan=9, leher=-20, kepala=10, telinga=(-22, -22), ekor=-14)),
    (9, D(dz=.10, dx=.12, badan=15, dada=5, pinggul=-4, leher=6, kepala=-7, telinga=(-34, -34), ekor=-10, kd=(.10, .44), kd2=(.18, .36), kb=(-.20, .05), kb2=(-.16, .05))),
    (13, D(dz=.12, dx=.05, badan=9, dada=4, pinggul=4, leher=8, kepala=-9, telinga=(-42, -42), ekor=16, kd=(.13, .46), kd2=(.25, .40), kb=(-.36, .30), kb2=(-.28, .26))),
    (18, D(dz=.09, dx=0, badan=-4, dada=-2, pinggul=5, leher=6, kepala=-9, telinga=(-20, -20), ekor=26, kd=(.30, .20), kd2=(.24, .26), kb=(-.10, .44), kb2=(-.02, .42))),
    (22, D(dz=.03, dx=-.02, badan=-10, dada=-3, pinggul=3, leher=6, kepala=-3, telinga=(20, 20), ekor=20, kd=(.10, .0), kd2=(.05, .0), kb=(.12, .30), kb2=(.16, .26))),
    (25, D(dz=-.21, dx=.03, badan=-6, leher=-16, kepala=12, telinga=(34, 34), ekor=-8, mata=.35)), (28, D(dz=.012, badan=1.5, leher=5, kepala=-4, telinga=(-12, -12), ekor=8)), (30, D(telinga=(0, 0)))])
aksi('mbek', [   # 1,2 detik: mendongak, badan bergetar
    (0, D()), (6, D(dz=-.05, leher=-14, kepala=-8, telinga=(10, 10))), (11, D(dz=.012, badan=2, leher=13, kepala=22, telinga=(-30, -30), mata=.12, mulut=.9, ekor=18)),
    *[(13 + i * 2, D(dz=.006 * (-1) ** i, badan=2, leher=13, kepala=22 + 3 * (-1) ** i, miring=4 * (-1) ** i, mulut=1 + .14 * (-1) ** i, telinga=(-30 + 12 * (-1) ** i, -30 - 12 * (-1) ** i), mata=.12, ekor=18, kibas=14 * (-1) ** i)) for i in range(7)],
    (30, D(leher=-4, kepala=-2, telinga=(16, 16))), (36, D(telinga=(0, 0)))])
MK = D(dz=-.035, badan=-5, dada=-6, leher=-66, kepala=20, kd=(.05, 0), kd2=(-.03, 0))
aksi('makan', [  # 4 detik: menunduk makan rumput, lalu melihat lagi
    (0, D()), (6, D(leher=6, kepala=2, telinga=(-10, -10))), (24, MK), *[(30 + i * 7, D(MK, kepala=20 + (6 if i % 2 else -3), noleh=(4 if i % 4 < 2 else -4), telinga=((14, 0) if i == 3 else (0, 12) if i == 6 else (0, 0)), kibas=(12 if i % 2 else -12), ekor=6)) for i in range(9)],
    (102, D(leher=4, kepala=4, mata=.1)), (108, D(leher=2, kepala=1, telinga=(-14, -14))), (120, D(telinga=(0, 0)))])

arg = sys.argv[sys.argv.index('--') + 1:]
if len(arg) > 1:   # lembar contoh
    os.makedirs(arg[1], exist_ok=True)
    tanah = objek('tanah', [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)]); warnai(tanah, '#4f9a5f'); tanah.data.materials.append(bahan())
    A = lambda n, f: (setattr(rangka.animation_data, 'action', bpy.data.actions[n]), s.frame_set(f))
    A('diam', 0); ks = [kamera((0.1, -6.2, 1.3), (0.1, 0, 1.12), 72), kamera((5.0, -4.2, 2.3), (0.15, 0, 1.1), 78), kamera((6.4, 0, 1.8), (0, 0, 1.15), 78), kamera((-4.6, -4.6, 3.0), (0.1, 0, 1.1), 78)]
    simpan(np.concatenate([jepret(k, 460, 520, 40, '#1f6b45') for k in ks], 1), arg[1] + '/bentuk.png')
    k = kamera((1.2, -7.0, 1.9), (0.1, 0, 1.1), 66); B = []
    for n, fs in (('lompat', (0, 5, 9, 13, 18, 22, 25, 28)), ('mbek', (6, 12, 17, 30)), ('makan', (12, 30, 60, 102))):
        for f in fs: A(n, f); B.append(jepret(k, 300, 300, 16, '#1f6b45'))
    simpan(np.concatenate([np.concatenate(B[i:i + 8], 1) for i in (0, 8)], 0), arg[1] + '/gerak.png')
    bpy.data.objects.remove(tanah)

rangka.animation_data.action = None
for b in rangka.pose.bones: b.matrix_basis = Matrix()
for n in ('diam', 'lompat', 'mbek', 'makan'):   # satu jalur NLA per gerakan: begitulah pengekspor glTF memisahkannya
    j = rangka.animation_data.nla_tracks.new(); j.name = n; j.strips.new(n, 0, bpy.data.actions[n])
pilih(rangka, kulit); bpy.context.view_layer.objects.active = rangka
bpy.ops.export_scene.gltf(filepath=arg[0], export_format='GLB', use_selection=True, export_animations=True, export_nla_strips=True, export_force_sampling=True, export_frame_range=False, export_texcoords=False, export_colors=True, export_materials='EXPORT', export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(arg[0]), 'kambing.blend')) if '--blend' in arg else None
print('Jadi:', arg[0], os.path.getsize(arg[0]))
