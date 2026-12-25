"""Dipakai kambing.py dan gunung.py: warna, cahaya, dan render contoh. Dijalankan di dalam Blender 3.0 ke atas."""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector

# Cahaya yang sama dipakai di sini dan di src/gunung/dunia.ts (CAHAYA). Kalau salah satunya diubah, ubah juga yang lain.
MATAHARI = Vector((-0.55, -0.62, 0.95)).normalized()   # arah ke matahari (Blender: z ke atas, kamera melihat ke +y)
KUAT, WARNA_MATAHARI = 2.55, (1.0, 0.95, 0.86)
LANGIT = (0.40, 0.45, 0.52)

def lin(h):
    """'#rrggbb' menjadi warna linear."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)

def bersih():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type = 'CUDA'; p.get_devices()
        for d in p.devices: d.use = d.type == 'CUDA'
        s.cycles.device = 'GPU'
    except Exception as e: print('Tanpa GPU:', e)
    s.cycles.max_bounces = 5; s.cycles.use_denoising = False
    s.view_settings.view_transform = s.view_settings.view_transform
    w = bpy.data.worlds.new('langit'); s.world = w; w.use_nodes = True
    b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*LANGIT, 1); b.inputs[1].default_value = 1
    l = bpy.data.lights.new('matahari', 'SUN'); l.energy = KUAT; l.color = WARNA_MATAHARI; l.angle = math.radians(9)
    o = bpy.data.objects.new('matahari', l); s.collection.objects.link(o)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = MATAHARI.to_track_quat('Z', 'Y')
    return s

def bahan(nama='warna', atribut='Col'):
    """Warna tiap titik, tanpa kilap: persis yang ditampilkan di web."""
    m = bpy.data.materials.get(nama)
    if m: return m
    m = bpy.data.materials.new(nama); m.use_nodes = True; n = m.node_tree.nodes; n.clear()
    a = n.new('ShaderNodeVertexColor'); a.layer_name = atribut
    d = n.new('ShaderNodeBsdfDiffuse'); o = n.new('ShaderNodeOutputMaterial')
    m.node_tree.links.new(a.outputs[0], d.inputs[0]); m.node_tree.links.new(d.outputs[0], o.inputs[0])
    return m

def warnai(o, warna):
    """Satu warna untuk seluruh objek, atau fungsi (titik tengah muka, arah muka) -> warna '#rrggbb'."""
    me = o.data; v = me.vertex_colors.get('Col') or me.vertex_colors.new(name='Col')
    for p in me.polygons:
        h = warna(p.center, p.normal) if callable(warna) else warna
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] + [1]
        for i in p.loop_indices: v.data[i].color = c

def pilih(*os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]

def terapkan(o):
    pilih(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def jepret(kamera, w, h, sampel=48, latar=None):
    """Render dan kembalikan larik (h, w, 4) sRGB, baris pertama di atas."""
    s = bpy.context.scene; s.camera = kamera; r = s.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.film_transparent = True; s.cycles.samples = sampel
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '32'
    f = os.path.join(bpy.app.tempdir, 'j.exr'); r.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)[::-1]; al = np.clip(a[..., 3:], 0, 1)
    if latar is None:   # tembus: warna dipisah dari alfa
        return np.concatenate([srgb(np.where(al > 0, a[..., :3] / np.maximum(al, 1e-4), 0)), al], 2)
    return np.concatenate([srgb(a[..., :3]) + (1 - al) * np.array([int(latar[i:i + 2], 16) / 255 for i in (1, 3, 5)]), np.ones_like(al)], 2)

def simpan(a, ke):
    h, w = a.shape[:2]; im = bpy.data.images.new('s', w, h, alpha=True)
    im.pixels.foreach_set(np.ascontiguousarray(a[::-1], np.float32).ravel()); im.filepath_raw = ke; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im); print('Jadi:', ke)

def kamera(dari, ke, lensa=50, geser=(0, 0)):
    c = bpy.data.cameras.new('k'); c.lens = lensa; c.shift_x, c.shift_y = geser; c.clip_end = 500; o = bpy.data.objects.new('k', c)
    bpy.context.scene.collection.objects.link(o); o.location = dari
    o.rotation_euler = (Vector(ke) - Vector(dari)).to_track_quat('-Z', 'Y').to_euler(); return o
