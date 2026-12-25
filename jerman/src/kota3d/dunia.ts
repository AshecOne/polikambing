/* Kota balok 3D: deretan gedung kayu di atas papan mainan, dengan kambing yang melompat ke gedung yang dipilih.
   Satu kanvas dipakai bergantian oleh semua layar (Adegan.tsx memindahkannya), jadi pindah layar tidak membuat WebGL baru. */
import {
  AnimationMixer, BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, LoopOnce, LoopRepeat, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial, MeshStandardMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Points,
  PointsMaterial, Raycaster, RGBADepthPacking, Scene, Shape, Vector2, Vector3, WebGLRenderer, type AnimationAction, type Object3D, type WebGLProgramParametersWithUniforms,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import kambingGlb from '../../../src/gunung/aset/kambing.glb?url'
import { bangunkan, bunyiMbek, bunyiPijak, siapkanSuara } from '../../../src/gunung/suara'
import { LEVELS } from '../lib/types'
import { get } from '../lib/store'
import type { Bangunan, PropsAdegan } from './Adegan'
import { bentukOf, catGedung, POLA, TEBAL } from './bentuk'
import { SUASANA } from './suasana'

const { clamp, damp, degToRad: rad, lerp, smoothstep } = MathUtils
const FOV = 26, JEDA = 4.2, MUKA = TEBAL / 2 + 3.3, KAMBING = 1.3, SENDI = 0.95
type Gerak = 'diam' | 'lompat' | 'mbek' | 'makan'
type Ruang = { kiri: number; atas: number; kanan: number; bawah: number }
const beda = (a: number, b: number) => MathUtils.euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI
const benih = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const KAYU = new Color('#efd0a2'), HITAM = new Color('#2a2b33'), CAT: Record<string, [string, number]> = { m: ['#2f5fe0', POLA.polos], f: ['#d8361f', POLA.garis], n: ['#0f8a57', POLA.bintik], p: ['#7a3db8', POLA.silang], v: ['#3a3d4a', POLA.polos], x: ['#b98455', POLA.polos] }

/* Shader balok: jatuh satu per satu saat muncul, serat kayu, dan motif cat (garis, bintik, silang) yang mengikuti sisi baloknya. */
const TITIK = `attribute vec2 balok; attribute float pola; uniform float uJam, uSorot; varying float vPola, vSorot; varying vec3 vP, vNo;`
const GERAK = `float urutan = balok.x; vSorot = 1.0 - step(0.5, abs(urutan - uSorot));
  float jatuh = clamp((uJam - urutan * 0.05) / 0.34, 0.0, 1.0); float sisa = 1.0 - jatuh;
  transformed.y += sisa * sisa * 7.0 - sin(jatuh * 3.14159) * 0.12 * step(0.001, sisa); transformed *= step(0.0001, jatuh);
  transformed.z += vSorot * 0.55;`
const POLA_GLSL = `float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); vec4 h = fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
  float tepi(float d, float r){ float w = fwidth(d); return 1.0 - smoothstep(r - w, r + w, d); }`
function bahanBalok(u: { uJam: { value: number }; uSorot: { value: number }; uPudar: { value: number }; uLangit: { value: Color } }) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, envMapIntensity: 0.55 })
  const titik = (s: WebGLProgramParametersWithUniforms) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', `${TITIK}\nvoid main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${GERAK}\nvPola = pola; vP = position; vNo = normal;`) }
  m.onBeforeCompile = s => {
    titik(s)
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vPola, vSorot; varying vec3 vP, vNo; uniform float uPudar; uniform vec3 uLangit; ${POLA_GLSL}\nfloat licin = 1.0;\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 a = abs(vNo); vec2 q = a.z > a.x && a.z > a.y ? vP.xy : a.x > a.y ? vP.zy : vP.xz;
    if (vPola < 0.5) { float s = n2(vec2(q.x * 0.55, q.y * 5.5)) * 0.6 + n2(vec2(q.x * 1.7, q.y * 17.0)) * 0.4; diffuseColor.rgb *= 0.86 + 0.2 * s; licin = 1.15; }
    else if (vPola < 1.5) licin = 0.62;
    else if (vPola < 2.5) { licin = 0.62; float d = abs(fract(q.y / 0.92) - 0.5) * 0.92; if (a.y < 0.7) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.88), tepi(d, 0.085) * 0.86); }
    else if (vPola < 3.5) { licin = 0.62; vec2 g = (fract(q / 0.92) - 0.5) * 0.92; if (a.y < 0.7) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 1.0, 0.94), tepi(length(g), 0.16) * 0.88); }
    else if (vPola < 4.5) { licin = 0.62; float d = abs(fract((q.x + q.y) / 1.2) - 0.5) * 0.85; if (a.y < 0.7) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.9, 1.0), tepi(d, 0.075) * 0.8); }
    else licin = 0.35;
    diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 1.3, vP.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.9), vSorot * 0.12); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * licin, 0.05, 1.0);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uLangit, uPudar); if (vPola > 4.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseColor.rgb, 0.45);')
  }
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); d.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', `attribute vec2 balok; uniform float uJam, uSorot; float vSorot;\nvoid main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${GERAK}`) }
  return { m, d }
}

interface Rumah { b: Bangunan; mesh: Mesh; alas: Mesh; x: number; lebar: number; tinggi: number; u: Parameters<typeof bahanBalok>[0]; mulai: number; pudar: number }
interface Loncat { a: Vector3; b: Vector3; t: number; T: number; h: number; sisa: number; hadap: number; tapak: boolean }

export class Dunia {
  readonly kanvas = document.createElement('canvas')
  private r: WebGLRenderer; private s = new Scene(); private k = new PerspectiveCamera(FOV, 1, 1, 260)
  private matahari = new DirectionalLight(); private kubah = new HemisphereLight()
  private kota = new Group(); private taman = new Group(); private rumah: Rumah[] = []; private kunciKota = ''; private kunciTaman = ''
  private akar = new Group(); private poros = new Group(); private mixer?: AnimationMixer; private aksi = {} as Record<Gerak, AnimationAction>; private bobot: Record<Gerak, number> = { diam: 1, lompat: 0, mbek: 0, makan: 0 }; private main: Gerak = 'diam'
  private lompat: Loncat | null = null; private santai = 5; private hadapAkhir = rad(212)
  private p: PropsAdegan = { sky: 'a1', gedung: [], pilih: 0 }; private ruang: Ruang = { kiri: 0, atas: 0, kanan: 0, bawah: 0 }; private w = 1; private h = 1
  private kam = { x: 0, y: 5, z: 0, jarak: 60, putar: rad(14), naik: rad(8), dx: 0, dy: 0 }; private baru = true
  private geser = 0; private laju = 0; private diseret = false; private putarTangan = 0; private tunjuk: Vector2 | null = null
  private raf = 0; private lama = 0; private jam = 0; private dpr = Math.min(devicePixelRatio || 1, 2); private rata = 0.016; private hitung = 0
  private tenang = matchMedia('(prefers-reduced-motion:reduce)').matches; private langit = new Color('#f6b39d'); private gelap = 1; private awan: { o: Object3D; laju: number }[] = []
  /** Letak penanda tiap gedung di layar, dipanggil setiap bingkai. */
  saatLetak: ((t: { x: number; y: number }[]) => void) | null = null

  constructor() {
    this.r = new WebGLRenderer({ canvas: this.kanvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.r.setClearColor(0, 0); this.r.toneMapping = NoToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap
    const pm = new PMREMGenerator(this.r); this.s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose()
    const m = this.matahari; m.castShadow = true; m.shadow.mapSize.set(2048, 2048); m.shadow.radius = 4; m.shadow.normalBias = 0.06; m.shadow.bias = -0.0004
    this.akar.add(this.poros); this.poros.position.y = SENDI * KAMBING; this.akar.visible = false
    this.s.add(m, m.target, this.kubah, this.kota, this.taman, this.akar)
    siapkanSuara()
  }
  /** Muat kambingnya. Kotanya sudah bisa tampil sebelum ini selesai. */
  async muat() {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(kambingGlb)
    g.scene.position.y = -SENDI * KAMBING; g.scene.scale.setScalar(KAMBING); this.poros.add(g.scene)
    g.scene.traverse(o => { const m = o as Mesh; if (m.isMesh) { m.material = new MeshLambertMaterial({ vertexColors: true }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false } })
    this.mixer = new AnimationMixer(g.scene)
    for (const c of g.animations) { const n = c.name as Gerak, a = (this.aksi[n] = this.mixer.clipAction(c)); a.setLoop(n === 'diam' ? LoopRepeat : LoopOnce, n === 'diam' ? Infinity : 1); a.clampWhenFinished = true; a.play(); a.setEffectiveWeight(n === 'diam' ? 1 : 0); if (n !== 'diam') a.paused = true }
    this.mixer.update(0); this.akar.visible = true; const p = this.pijak(); this.akar.position.copy(p); this.akar.rotation.y = this.hadapAkhir
    if (!this.tenang && this.w > 1) { this.akar.position.set(p.x - 7, p.y, p.z + 2); this.loncatKe(p) }
    this.gambarDiam()
  }

  /* ── Isi ── */
  atur(p: PropsAdegan, warna: { langit: string; gelap: boolean }) {
    const dulu = this.p; this.p = p; this.ruang = { kiri: 0, atas: 0, kanan: 0, bawah: 0, ...p.ruang }
    this.langit.set(warna.langit); this.gelap = warna.gelap ? 0.72 : 1
    const kunci = p.gedung.map(b => b.id + (b.dark ? 'd' : '')).join() + p.jarak
    if (kunci !== this.kunciKota) { this.kunciKota = kunci; this.susunKota(); this.baru = true } else p.gedung.forEach((b, i) => { const r = this.rumah[i], a = r.b; r.b = b; if (this.sidik(a) !== this.sidik(b)) this.warnai(r) })
    const kt = p.sky + (p.jarak ?? 'jalan') + p.gedung.length + kunci; if (kt !== this.kunciTaman) { this.kunciTaman = kt; this.susunTaman() }
    this.sinari()
    this.rumah.forEach((r, i) => { r.u.uSorot.value = p.balok != null && i === p.pilih ? p.balok : -1 })
    if (this.baru) { this.akar.position.copy(this.pijak()); this.lompat = null; this.poros.rotation.z = 0; if (this.mixer) this.pilihGerak('diam') } else if (p.pilih !== dulu.pilih) { this.geser = 0; if (this.tenang) this.akar.position.copy(this.pijak()); else this.loncatKe(this.pijak()) }
    if ((p.senang ?? 0) !== (dulu.senang ?? 0) && p.senang) this.gembira()
    this.gambarDiam()
  }
  private sidik = (b: Bangunan) => `${b.kunci ? 1 : 0}${b.lit ? 1 : 0}${b.slots?.map(s => (s.b ? s.k : '-')).join('') ?? ''}`
  private susunKota() {
    for (const r of this.rumah) { r.mesh.geometry.dispose(); (r.mesh.material as MeshStandardMaterial).dispose(); r.mesh.customDepthMaterial?.dispose(); r.alas.geometry.dispose() }
    this.kota.clear(); let x = 0
    this.rumah = this.p.gedung.map((b, i) => {
      const f = bentukOf(b.plan), lebar = f.kanan - f.kiri, u = { uJam: { value: 9 }, uSorot: { value: -1 }, uPudar: { value: b.kunci ? 0.5 : 0 }, uLangit: { value: this.langit } }, { m, d } = bahanBalok(u)
      if (i) x += lebar / 2 + JEDA
      const mesh = new Mesh(new BufferGeometry(), m); mesh.customDepthMaterial = d; mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(x, 0.3, 0); mesh.userData.i = i
      const alas = new Mesh(papan(lebar + 1.6, TEBAL + 2.2, 0.3, 0.7), new MeshLambertMaterial({ color: '#f7ead6' })); alas.position.set(x, 0, 0); alas.receiveShadow = true
      this.kota.add(mesh, alas); const r: Rumah = { b, mesh, alas, x, lebar, tinggi: f.tinggi + 0.3, u, mulai: this.tenang ? -99 : this.jam + 0.12 + Math.abs(i - this.p.pilih) * 0.16, pudar: b.kunci ? 0.5 : 0 }
      x += lebar / 2; this.warnai(r); return r
    })
  }
  private warnai(r: Rumah) {
    const f = bentukOf(r.b.plan), kaca = new Color(r.b.lit ? '#ffd87a' : r.b.dark ? '#565a6b' : '#8a6a4d'), ada = r.mesh.geometry.getAttribute('color') ? r.mesh.geometry : undefined
    r.mesh.geometry = catGedung(f.geo, i => { const s = r.b.slots?.[i]; if (r.b.dark) return { c: HITAM, pola: POLA.polos }; if (!s?.b) return { c: KAYU, pola: POLA.kayu }; const [c, pola] = CAT[s.k]; return { c: new Color(c), pola } }, kaca, ada)
    r.pudar = r.b.kunci ? 0.5 : 0
  }
  /** Papan alas, jalan setapak, pohon, dan awan. Letaknya tetap untuk tiap level supaya terasa satu tempat. */
  private susunTaman() {
    this.taman.traverse(o => { const m = o as Mesh; if (m.isMesh || (o as Points).isPoints) m.geometry.dispose() }); this.taman.clear(); this.awan = []
    const S = SUASANA[this.p.sky], a = this.rumah[0], z = this.rumah.at(-1); if (!a || !z) return
    const x0 = a.x - a.lebar / 2 - 9, x1 = z.x + z.lebar / 2 + 9, m = (x0 + x1) / 2, acak = benih(7 + LEVELS.indexOf(this.p.sky) * 31 + this.rumah.length), kena = (x: number) => this.rumah.some(r => Math.abs(x - r.x) < r.lebar / 2 + 1.7)
    const tambah = (g: BufferGeometry, warna: string, x: number, y: number, zz: number, bayang = true) => { const o = new Mesh(g, new MeshLambertMaterial({ color: warna })); o.position.set(x, y, zz); o.receiveShadow = true; o.castShadow = bayang; this.taman.add(o); return o }
    tambah(papan(x1 - x0, 19, 1.5, 4), S.tanah, m, -1.5, 0.6, false); tambah(papan(x1 - x0 + 0.02, 19.02, 0.8, 4), S.tepi, m, -1.62, 0.6, false)
    tambah(papan(x1 - x0 - 5, 3, 0.12, 1.4), S.jalan, m, 0, MUKA, false)
    // batu pijakan dari jalan ke tiap pintu
    for (const r of this.rumah) for (const k of [0, 1]) tambah(papan(1.5, 0.6, 0.1, 0.28), S.jalan, r.x + (k ? 0.12 : -0.1), 0, TEBAL / 2 + 1.35 + k * 0.05 - (k ? 0 : 0), false).visible = k === 0
    const pohon = (x: number, zz: number, b: number) => {
      const c = S.daun[acak() < 0.5 ? 0 : 1]
      tambah(new CylinderGeometry(0.16 * b, 0.22 * b, 1.2 * b, 10), '#8a5a3a', x, 0.6 * b, zz)
      if (acak() < 0.55) for (const [y, w, h] of [[1.5, 1.35, 1.9], [2.6, 1.05, 1.7], [3.6, 0.72, 1.5]]) tambah(new ConeGeometry(w * b, h * b, 9), c, x, (y + 0.1) * b, zz)
      else { tambah(new IcosahedronGeometry(1.25 * b, 2), c, x, 2.2 * b, zz); tambah(new IcosahedronGeometry(0.8 * b, 2), c, x + 0.75 * b, 1.75 * b, zz + 0.3 * b) }
    }
    for (let x = x0 + 2.5; x < x1 - 2; x += 2.6 + acak() * 2.6) { if (!kena(x)) pohon(x, -0.5 - acak() * 2, 0.85 + acak() * 0.35); if (acak() < 0.75) pohon(x + acak(), -6.4 - acak() * 1.2, 1.1 + acak() * 0.7) }
    // bunga kecil di pinggir depan
    const n = 46, batang = new InstancedMesh(new CylinderGeometry(0.035, 0.045, 0.5, 5), new MeshLambertMaterial({ color: S.tepi }), n), kuntum = new InstancedMesh(new IcosahedronGeometry(0.17, 0), new MeshLambertMaterial({ color: '#ffffff', flatShading: true }), n), M = new Matrix4()
    for (let i = 0; i < n; i++) { const x = lerp(x0 + 1.5, x1 - 1.5, acak()), zz = acak() < 0.72 ? MUKA + 1.9 + acak() * 1.5 : MUKA - 1.9 - acak() * 0.2, b = zz > MUKA && this.rumah.some(r => Math.abs(x - r.x - 2.2) < 3.6) ? 0 : 0.8 + acak() * 0.7; batang.setMatrixAt(i, M.makeScale(b && 1, b, b && 1).setPosition(x, 0.25 * b, zz)); kuntum.setMatrixAt(i, M.makeScale(b && 1, b && 0.75, b && 1).setPosition(x, 0.54 * b, zz)); kuntum.setColorAt(i, new Color(['#ffffff', '#ffd98a', '#ffb5a3'][i % 3])) }
    kuntum.castShadow = true; this.taman.add(batang, kuntum)
    // siluet kota jauh
    const jauh = new Color(this.langit).lerp(new Color(S.malam ? '#0d1430' : S.pantul), S.malam ? 0.3 : 0.26), J = new MeshBasicMaterial({ color: jauh })
    for (let x = x0 - 40; x < x1 + 40; ) { const w = 4 + acak() * 7, h = 5 + acak() * 13, o = new Mesh(new BoxGeometry(w, h, 1), J); o.position.set(x + w / 2, h / 2 - 5, -34); this.taman.add(o); if (acak() < 0.4) { const t = new Mesh(new ConeGeometry(w * 0.55, 3 + acak() * 4, 4, 1), J); t.rotation.y = Math.PI / 4; t.position.set(x + w / 2, h - 3.2, -34); this.taman.add(t) } x += w + acak() * 2 }
    // awan
    const A = new MeshLambertMaterial({ color: S.malam ? '#9fb0e0' : '#ffffff', emissive: S.malam ? '#1d2750' : '#ffffff', emissiveIntensity: S.malam ? 0.5 : 0.22 })
    for (let i = 0; i < 9; i++) { const o = new Group(); for (const [x, y, r] of [[0, 0, 1.5], [1.6, -0.25, 1.15], [-1.6, -0.3, 1.05], [0.7, 0.55, 1]]) { const b = new Mesh(new IcosahedronGeometry(r, 3), A); b.position.set(x, y, 0); b.scale.y = 0.72; o.add(b) } o.position.set(lerp(x0 - 12, x1 + 12, (i + acak()) / 9), 17 + acak() * 9, -20 - acak() * 8); o.scale.setScalar(0.9 + acak() * 0.9); this.taman.add(o); this.awan.push({ o, laju: 0.25 + acak() * 0.4 }) }
    if (S.malam) { const p: number[] = []; for (let i = 0; i < 150; i++) p.push(lerp(x0 - 40, x1 + 40, acak()), 6 + acak() * 40, -38); const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); this.taman.add(new Points(g, new PointsMaterial({ color: '#fff6d8', size: 0.34, map: titik(), transparent: true, depthWrite: false }))) }
  }
  private sinari() {
    const S = SUASANA[this.p.sky], m = this.matahari, k = this.kubah
    m.color.set(S.matahari); m.intensity = S.kuat * this.gelap; k.color.set(S.langit); k.groundColor.set(S.pantul); k.intensity = S.kubah * this.gelap; this.s.environmentIntensity = (S.malam ? 0.3 : 0.28) * this.gelap
  }

  /* ── Kambing ── */
  private pijak() {
    const r = this.rumah[this.p.pilih]; if (!r) return new Vector3(0, 0.12, MUKA)
    return this.p.jarak === 'kambing' ? new Vector3(r.x + 1.2, 0.12, MUKA + 0.4) : new Vector3(r.x + clamp(r.lebar * 0.27, 1.6, 4.2), 0.12, MUKA)
  }
  private loncatKe(b: Vector3) {
    if (!this.mixer) { this.akar.position.copy(b); return }
    const a = this.akar.position.clone(), d = Math.hypot(b.x - a.x, b.z - a.z), n = clamp(Math.round(d / 7), 1, 4), c = a.clone().lerp(b, 1 / n)
    this.lompat = { a, b: c, t: 0, T: d < 0.5 ? 0.6 : n > 1 ? 0.42 : 0.62, h: d < 0.5 ? 1 : 1.5, sisa: n - 1, hadap: d < 0.5 ? this.hadapAkhir : Math.atan2(-(b.z - a.z), b.x - a.x), tapak: false }
    this.pilihGerak('lompat')
  }
  gembira() { if (this.tenang || !this.mixer) return; if (!this.lompat) this.loncatKe(this.pijak()); if (!get().mute) { bangunkan(); bunyiMbek(0.8) } }
  private pilihGerak(g: Gerak) { if (!this.mixer) return; const a = this.aksi[g]; this.main = g; if (g === 'lompat') { a.paused = true; a.enabled = true } else if (g !== 'diam') { a.reset().play(); a.setEffectiveWeight(this.bobot[g]) } else a.enabled = true }
  private gerakkan(dt: number) {
    const g = this.lompat
    if (g) {
      g.t += dt; const p = Math.min(1, g.t / g.T), u = clamp((p - 0.22) / 0.57, 0, 1); this.aksi.lompat.time = p
      if (!g.tapak && p >= 0.77) { g.tapak = true; if (!get().mute) bunyiPijak('balok', this.p.pilih, 0.8) }
      this.akar.position.lerpVectors(g.a, g.b, u); this.akar.position.y += 4 * g.h * u * (1 - u)
      const h = g.sisa ? g.hadap : g.hadap + beda(g.hadap, this.hadapAkhir) * smoothstep(u, 0.45, 1); this.akar.rotation.y += beda(this.akar.rotation.y, h) * (1 - Math.exp(-16 * dt))
      if (p >= 1) { this.akar.position.copy(g.b); this.lompat = null; if (this.akar.position.distanceTo(this.pijak()) > 0.4) this.loncatKe(this.pijak()); else { this.pilihGerak('diam'); this.aksi.diam.time = 0 } }
    } else if (this.mixer) {
      this.akar.rotation.y += beda(this.akar.rotation.y, this.hadapAkhir) * (1 - Math.exp(-9 * dt)); const a = this.aksi[this.main]
      if (this.main === 'mbek' || this.main === 'makan') { if (a.time >= a.getClip().duration - 0.12) this.pilihGerak('diam') } else if ((this.santai -= dt) < 0) { this.santai = 5 + Math.random() * 9; this.pilihGerak(Math.random() < 0.4 ? 'mbek' : 'makan') }
    }
    if (!this.mixer) return
    let n = 0; const b = this.bobot; for (const x in b) n += b[x as Gerak] = damp(b[x as Gerak], x === this.main ? 1 : 0, this.main === 'lompat' ? 32 : 10, dt)
    for (const x in b) this.aksi[x as Gerak].setEffectiveWeight(b[x as Gerak] / n); this.mixer.update(dt)
  }

  /* ── Kamera ── */
  /** Yang harus muat di layar: titik tengah dan ukurannya, menurut jaraknya. */
  private bidik() {
    const r = this.rumah[this.p.pilih], j = this.p.jarak ?? 'jalan'; if (!r) return { x: 0, y: 5, z: 0, w: 16, h: 14, putar: 14, naik: 8 }
    if (j === 'kambing') return { x: r.x + 1, y: 2.5, z: MUKA, w: 8.4, h: 6.6, putar: 16, naik: 6 }
    if (j === 'dekat') return { x: r.x, y: r.tinggi / 2 - 0.5, z: 1.2, w: r.lebar + 4.6, h: r.tinggi + 4.4, putar: 17, naik: 7 }
    const h = lerp(r.tinggi, 17.5, 0.55); return { x: r.x, y: h / 2 - 0.1, z: 1, w: Math.max(r.lebar + 3.5, 14), h: h + 7, putar: 13, naik: 8 }
  }
  private pasangKamera(dt: number) {
    const { w, h, ruang: q, kam: k } = this, f = this.bidik(), lw = Math.max(80, w - q.kiri - q.kanan), lh = Math.max(80, h - q.atas - q.bawah), skala = Math.min(lw / f.w, lh / f.h), jarak = h / (2 * Math.tan(rad(FOV / 2)) * skala)
    const L = dt ? 5.2 : Infinity, d = (a: number, b: number, l = L) => (dt && !this.baru ? damp(a, b, l, dt) : b)
    k.x = d(k.x, f.x + this.geser, this.diseret ? 30 : L); k.y = d(k.y, f.y); k.z = d(k.z, f.z); k.jarak = d(k.jarak, jarak); k.putar = d(k.putar, rad(f.putar) + this.putarTangan, this.putarTangan ? 14 : L); k.naik = d(k.naik, rad(f.naik))
    k.dx = d(k.dx, (q.kiri - q.kanan) / 2); k.dy = d(k.dy, (q.atas - q.bawah) / 2); this.baru = false
    const g = this.tenang ? 0 : 1, px = this.tunjuk ? this.tunjuk.x / w - 0.5 : 0, py = this.tunjuk ? this.tunjuk.y / h - 0.5 : 0, a = k.putar + g * (rad(1.2) * Math.sin(this.jam * 0.27) + px * rad(5)), b = k.naik + g * py * rad(2.5)
    const c = new Vector3(k.x, k.y, k.z); this.k.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(k.jarak).add(c); this.k.near = Math.max(1, k.jarak - 40); this.k.far = k.jarak + 120; this.k.lookAt(c); this.k.setViewOffset(w, h, -k.dx, -k.dy, w, h); this.k.updateMatrixWorld()
    // matahari mengikuti kamera supaya bayangannya tajam di bagian yang sedang dilihat
    const m = this.matahari, S = SUASANA[this.p.sky], R = clamp((h / skala) * 0.8 * Math.max(1, w / h), 12, 46), s = m.shadow.camera; m.target.position.set(k.x, 4, 0); m.position.copy(m.target.position).addScaledVector(new Vector3(...S.arah).normalize(), 50)
    if (Math.abs(s.right - R) > 0.5) { Object.assign(s, { left: -R, right: R, top: R, bottom: -R, near: 5, far: 110 }); s.updateProjectionMatrix() }
  }
  private layar(p: Vector3) { p.project(this.k); return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h } }
  private laporkan() { this.saatLetak?.(this.rumah.map(r => this.layar(new Vector3(r.x, r.tinggi + 1.5, 0)))) }

  /* ── Sentuhan ── */
  lihat(x: number | null, y = 0) { this.tunjuk = x === null ? null : new Vector2(x, y) }
  /** Diseret ke samping sejauh dx piksel dari awal sentuhan. Di jalan: kotanya ikut tergeser. Dari dekat: gedungnya berputar. */
  seret(dx: number, laju: number) {
    this.diseret = true; this.laju = laju
    if ((this.p.jarak ?? 'jalan') === 'jalan') { const f = this.bidik(), s = Math.min((this.w - this.ruang.kiri - this.ruang.kanan) / f.w, (this.h - this.ruang.atas - this.ruang.bawah) / f.h), a = this.rumah[0]?.x ?? 0, z = this.rumah.at(-1)?.x ?? 0; this.geser = clamp(f.x - dx / s, a - 4, z + 4) - f.x } else this.putarTangan = clamp((-dx / this.w) * 1.6, -0.75, 0.75)
    this.gambarDiam()
  }
  /** Dilepas: gedung terdekat ke tengah, ditambah dorongan jarinya. */
  lepas(): number {
    this.diseret = false; this.putarTangan = 0; if ((this.p.jarak ?? 'jalan') !== 'jalan') { this.gambarDiam(); return this.p.pilih }
    const f = this.bidik(), x = f.x + this.geser, dekat = this.rumah.reduce((a, r, i) => (Math.abs(r.x - x) < Math.abs(this.rumah[a].x - x) ? i : a), this.p.pilih)
    this.geser = 0; const i = dekat === this.p.pilih && Math.abs(this.laju) > 0.35 ? clamp(this.p.pilih - Math.sign(this.laju), 0, this.rumah.length - 1) : dekat; this.gambarDiam(); return i
  }
  /** Gedung dan balok di titik ini. */
  kena(x: number, y: number): { gedung: number; balok: number } | 'kambing' | null {
    const a = this.layar(this.akar.position.clone().add(new Vector3(0, 1.5 * KAMBING, 0))), b = this.layar(this.akar.position.clone().add(new Vector3(0, 2.6 * KAMBING, 0))); if (this.akar.visible && Math.hypot(x - a.x, y - a.y) < Math.max(26, Math.hypot(a.x - b.x, a.y - b.y) * 1.2)) return 'kambing'
    const s = new Raycaster(); s.setFromCamera(new Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.k)
    const t = s.intersectObjects(this.rumah.map(r => r.mesh), false)[0]; if (t?.face) return { gedung: t.object.userData.i, balok: Math.round((t.object as Mesh).geometry.getAttribute('balok').getX(t.face.a)) }
    const i = this.rumah.findIndex(r => { const q = s.ray.intersectBox(r.mesh.geometry.boundingBox!.clone().translate(r.mesh.position), new Vector3()); return !!q }); return i < 0 ? null : { gedung: i, balok: -1 }
  }

  /* ── Putaran ── */
  ukuran(w: number, h: number) { if (w < 2 || h < 2) return; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.k.aspect = w / h; this.gambarDiam() }
  jalan() { cancelAnimationFrame(this.raf); this.baru = true; this.tunjuk = null; if (this.tenang) { this.gambarDiam(); return } this.lama = performance.now(); this.raf = requestAnimationFrame(this.putaran) }
  henti() { cancelAnimationFrame(this.raf); this.raf = 0; this.saatLetak = null }
  private gambarDiam() { if (!this.tenang || this.w < 2) return; this.rumah.forEach(r => { r.u.uPudar.value = r.pudar }); this.mixer?.update(0); this.pasangKamera(0); this.r.render(this.s, this.k); this.laporkan() }
  private putaran = (t: number) => {
    this.raf = requestAnimationFrame(this.putaran); const selang = t - this.lama; if (selang < 9.5) return
    this.lama = t; const dt = Math.min(0.05, selang / 1000); this.jam += dt
    // perangkat yang kewalahan: kurangi titiknya, bukan gerakannya
    if (selang < 200) { this.rata += (selang / 1000 - this.rata) * 0.05; if (++this.hitung > 80 && this.rata > 0.024 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr * 0.8); this.hitung = 0; this.ukuran(this.w, this.h) } }
    for (const r of this.rumah) { r.u.uJam.value = this.jam - r.mulai; r.u.uPudar.value = damp(r.u.uPudar.value, r.pudar, 4, dt) }
    for (const a of this.awan) { a.o.position.x += a.laju * dt; if (a.o.position.x > (this.rumah.at(-1)?.x ?? 0) + 40) a.o.position.x = (this.rumah[0]?.x ?? 0) - 40 }
    this.gerakkan(dt); this.pasangKamera(dt); this.r.render(this.s, this.k); this.laporkan()
  }
}

/** Papan datar bersudut bulat, permukaan atasnya di y = tebal. */
function papan(w: number, d: number, tebal: number, r: number) {
  const s = new Shape(), a = w / 2, b = d / 2; r = Math.min(r, a - 0.01, b - 0.01)
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false)
  const e = Math.min(0.08, tebal / 3), g = new ExtrudeGeometry(s, { depth: tebal - e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g
}
function titik() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fill(); return new CanvasTexture(c) }
