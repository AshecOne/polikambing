/* Gunung 3D di belakang beranda, halaman Tentang, dan halaman pilih bahasa.
   Bentuk, warna, dan cahayanya dibuat di Blender (alat/gunung). Di sini hanya kambing, kamera, awan, dan butiran yang bergerak.
   Kanvasnya tembus: langitnya warna latar halaman, dan judul besar berada di antara langit dan gunung. */
import {
  AmbientLight, AnimationMixer, BufferAttribute, BufferGeometry, Color, CustomBlending, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight,
  InstancedMesh, LinearFilter, LoopOnce, LoopRepeat, MathUtils, Matrix4, Mesh, MeshLambertMaterial, Object3D, OneFactor, OneMinusSrcAlphaFactor, PCFShadowMap, PerspectiveCamera,
  Points, Quaternion, Scene, ShaderMaterial, ShadowMaterial, SRGBColorSpace, TextureLoader, Vector3, Vector4, WebGLRenderer, type AnimationAction, type Texture,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { STASIUN, type Bahan, type NamaStasiun, type Stasiun, type Zona } from './stasiun';
import { bunyiMbek, bunyiPijak } from './suara';
import kambingGlb from './aset/kambing.glb?url';
import utamaGlb from './aset/utama.glb?url';
import tentangGlb from './aset/tentang.glb?url';
import utamaCahaya from './aset/cahaya-utama.webp?url';
import tentangCahaya from './aset/cahaya-tentang.webp?url';

/** Sama dengan alat/gunung/bersama.py, supaya kambing terlihat berada di bawah cahaya yang sama dengan gunungnya. */
const CAHAYA = { arah: new Vector3(-0.55, 0.95, 0.62).normalize(), kuat: 2.55, matahari: [1, 0.95, 0.86], langit: [0.4, 0.45, 0.52], penuh: 1.5 } as const;
const FOV = 26, SENDI = 0.95;   // SENDI: tinggi titik putar badan kambing
const BERKAS: Record<Zona, [string, string]> = { utama: [utamaGlb, utamaCahaya], tentang: [tentangGlb, tentangCahaya] };
type Gerak = 'diam' | 'lompat' | 'mbek' | 'makan';
/** daki = lewat setiap pijakan; langsung = satu lompatan besar; muncul = datang dari luar layar. */
export type Cara = 'daki' | 'langsung' | 'muncul';
/** Bidang kosong di layar tempat stasiunnya harus muat, dan tepi tempat gambarnya memudar supaya tulisan tetap terbaca. Satuan px dari kiri atas. */
export interface Tata { w: number; h: number; x0: number; y0: number; x1: number; y1: number; pudar: [tepi: 'bawah' | 'kiri', habis: number, penuh: number] }

const v3 = (p: readonly number[]) => new Vector3(p[0], p[2], -p[1]);   // sumbu Blender menjadi sumbu three.js
const { clamp, damp, degToRad: rad, lerp, smoothstep, smootherstep } = MathUtils;
const beda = (a: number, b: number) => MathUtils.euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI;   // sudut terdekat dari a ke b

/** Semua pijakan di satu zona, berurutan dari bawah ke atas. */
const RUTE = {} as Record<Zona, { p: Vector3; bahan: Bahan; nama?: NamaStasiun }[]>;
for (const [nama, s] of Object.entries(STASIUN) as [NamaStasiun, Stasiun][]) (RUTE[s.zona] ??= []).push(...(s.jalur ?? []).map((p, i) => ({ p: v3(p), bahan: s.bahan[i] })), { p: v3(s.pijak), bahan: s.bahan.at(-1)!, nama });
const nomor = (n: NamaStasiun) => RUTE[STASIUN[n].zona].findIndex(x => x.nama === n);

const PUDAR = `uniform vec4 uPudar;
float pudar(){ return smoothstep(uPudar.x, uPudar.y, gl_FragCoord.x) * smoothstep(uPudar.z, uPudar.w, gl_FragCoord.y); }`;

interface Lompatan {
  a: Vector3; b: Vector3; t: number; T: number; h: number; maju: number;
  c0: number; c1: number;              // bagian gerakan "lompat" yang diputar
  udara: [number, number] | null;      // untuk lompatan panjang: bagian waktunya yang di udara
  hadap: number; akhir: number | null; // arah lompat, dan arah setelah mendarat di tujuan
  tapak: boolean;                      // bunyi mendaratnya sudah diputar
  salto: boolean; jauh: { ke: NamaStasiun; geser: Vector3; kam: Kam } | null;   // terbang ke zona lain
}
interface Kam { bidik: Vector3; jarak: number; putar: number; naik: number; dx: number; dy: number }

export class Dunia {
  private r: WebGLRenderer; private s = new Scene(); private k = new PerspectiveCamera(FOV, 1, 1, 160);
  private tata: Tata = { w: 1, h: 1, x0: 0, y0: 0, x1: 1, y1: 1, pudar: ['bawah', 1, 0] };
  private pudar = { value: new Vector4(-2, -1, -2, -1) }; private waktu = { value: 0 }; private titik = { value: 1 };
  private akar = new Group(); private poros = new Group(); private matahari = new DirectionalLight(); private kubah = new HemisphereLight();
  private mixer?: AnimationMixer; private aksi = {} as Record<Gerak, AnimationAction>; private bobot: Record<Gerak, number> = { diam: 1, lompat: 0, mbek: 0, makan: 0 }; private main: Gerak = 'diam';
  private leher?: Object3D; private kepala?: Object3D; private leherAsli = new Quaternion(); private kepalaAsli = new Quaternion();
  private tuju: NamaStasiun; private cara: Cara = 'muncul'; private kini = 0; private zona: Zona; private lompat: Lompatan | null = null; private tampak = false;
  private kam?: Kam; private tunjuk: { x: number; y: number } | null = null; private lirik = { y: 0, p: 0 }; private geser = 0; private geserKe = 0;
  private awan?: InstancedMesh; private letakAwan: { p: Vector3; besar: number; laju: number }[] = []; private awanAsli = new Matrix4();
  private muatan: Partial<Record<Zona, Promise<void>>> = {}; private pemuat: GLTFLoader;
  private raf = 0; private lama = 0; private dpr: number; private rata = 0.016; private hitung = 0; private santai = 6; private mati = false;

  constructor(kanvas: HTMLCanvasElement, awal: NamaStasiun, private tenang: boolean, private saatTampil: () => void) {
    this.r = new WebGLRenderer({ canvas: kanvas, alpha: true, antialias: true });
    this.r.setClearColor(0, 0); this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.tuju = awal; this.zona = STASIUN[awal].zona; this.kini = nomor(awal);
    this.pemuat = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

    const { matahari: m, kubah: k } = this;
    m.intensity = CAHAYA.kuat; m.color.setRGB(...CAHAYA.matahari); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); m.shadow.radius = 5; m.shadow.normalBias = 0.03; m.shadow.bias = -0.0006;
    Object.assign(m.shadow.camera, { left: -2.1, right: 2.1, top: 2.1, bottom: -2.1, near: 1, far: 8.4 });
    k.intensity = Math.PI; k.color.setRGB(...CAHAYA.langit); k.groundColor.setRGB(0.2, 0.23, 0.22);
    this.s.add(m, m.target, k, new AmbientLight(0xffffff, 0.12), this.akar); this.akar.add(this.poros); this.poros.position.y = SENDI; this.akar.visible = false;
  }

  /** Muat kambing dan zona pertamanya, lalu mulai bergerak. Zona lain menyusul saat perangkatnya sudah longgar. */
  async mulai() {
    const [g] = await Promise.all([this.pemuat.loadAsync(kambingGlb), this.muat(this.zona)]);
    if (this.mati) return;
    this.pasangKambing(g); this.akar.visible = true;
    const p = this.pijak(); this.akar.position.copy(p); this.akar.rotation.y = rad(STASIUN[this.tuju].hadap); this.pasangKamera(0);   // tepi pudarnya langsung di tempatnya
    if (this.tenang) { this.kam = this.bingkai(); this.gambarSekali(); this.saatTampil(); } else {
      this.kam = this.bingkai();
      const dari = p.clone().add(new Vector3(-5.2, 3.4, 2.2)); this.akar.position.copy(dari); this.mulaiLompat(dari, p, 'muncul');
      this.lama = performance.now(); this.raf = requestAnimationFrame(this.putaran);
    }
    const lain: Zona = this.zona === 'utama' ? 'tentang' : 'utama';
    setTimeout(() => { if (!this.mati) void this.muat(lain).catch(() => {}); }, 2500);
  }

  private muat(z: Zona) { return this.muatan[z] ??= this.muatZona(z).catch(e => { delete this.muatan[z]; throw e; }); }
  private async muatZona(z: Zona) {
    const [glb, webp] = BERKAS[z], [g, t] = await Promise.all([this.pemuat.loadAsync(glb), new TextureLoader().loadAsync(webp)]);
    if (this.mati) return;
    t.flipY = false; t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = LinearFilter; t.anisotropy = 4;
    const o = g.scene.getObjectByName(z) as Mesh; o.material = this.bahanGunung(t); o.frustumCulled = false;
    this.s.add(g.scene); g.scene.updateMatrixWorld(true);
    const bayang = new Mesh(lantai(o), new ShadowMaterial({ color: 0x0a1624, opacity: 0.36, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); bayang.receiveShadow = true; bayang.renderOrder = 2; this.s.add(bayang);
    const a = g.scene.getObjectByName('awan') as Mesh | undefined;
    if (a) { a.removeFromParent(); this.pasangAwan(a); }
    this.s.add(this.butiran(z));
    if (this.tenang && this.kam) this.gambarSekali();
  }

  /** Warna tiap titik × cahaya dari Blender. Garis buku kotak dihitung di sini supaya tetap tajam dari jarak mana pun. */
  private bahanGunung(cahaya: Texture) {
    return new ShaderMaterial({
      side: DoubleSide, uniforms: { uCahaya: { value: cahaya }, uGaris: { value: new Color('#2444c8') }, uPenuh: { value: CAHAYA.penuh }, uPudar: this.pudar },
      vertexShader: `attribute vec4 color; attribute vec2 uv1; varying vec3 vWarna; varying vec2 vKotak, vCahaya;
void main(){ vWarna = color.rgb; vKotak = uv; vCahaya = uv1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uCahaya; uniform vec3 uGaris; uniform float uPenuh; varying vec3 vWarna; varying vec2 vKotak, vCahaya; ${PUDAR}
void main(){
  vec2 d = 0.5 - abs(fract(vKotak) - 0.5), w = fwidth(vKotak), g = 1.0 - smoothstep(vec2(0.018), vec2(0.0181) + w * 1.3, d);
  float garis = max(g.x, g.y) * 0.26 * clamp(1.5 - 4.0 * max(w.x, w.y), 0.0, 1.0);
  gl_FragColor = vec4(mix(vWarna, uGaris, garis) * texture2D(uCahaya, vCahaya).rgb * uPenuh, 1.0);
  #include <colorspace_fragment>
  gl_FragColor *= pudar();
}`,
    });
  }

  private pasangKambing(g: GLTF) {
    g.scene.position.y = -SENDI; this.poros.add(g.scene);
    g.scene.traverse(o => { const m = o as Mesh; if (m.isMesh) { m.material = new MeshLambertMaterial({ vertexColors: true }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
    this.leher = g.scene.getObjectByName('leher'); this.kepala = g.scene.getObjectByName('kepala');
    if (this.leher && this.kepala) { this.leherAsli.copy(this.leher.quaternion); this.kepalaAsli.copy(this.kepala.quaternion); }
    this.mixer = new AnimationMixer(g.scene);
    for (const c of g.animations) {
      const n = c.name as Gerak, a = this.aksi[n] = this.mixer.clipAction(c); a.setLoop(n === 'diam' ? LoopRepeat : LoopOnce, n === 'diam' ? Infinity : 1); a.clampWhenFinished = true; a.play(); a.setEffectiveWeight(n === 'diam' ? 1 : 0);
      if (n !== 'diam') a.paused = true;
    }
    this.mixer.update(0);
  }

  private pasangAwan(a: Mesh) {
    a.updateMatrix(); this.awanAsli.copy(a.matrix);
    const acak = benih(11), bahan = new MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.16 });
    bahan.onBeforeCompile = s => { s.uniforms.uPudar = this.pudar; s.fragmentShader = s.fragmentShader.replace('void main() {', `${PUDAR}\nvoid main() {`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor *= pudar();'); };
    // di belakang gunung, dan baru mulai di atas kaki gunung supaya tidak menutupi judul besar
    for (let i = 0; i < 16; i++) this.letakAwan.push({ p: v3([-16 + 36 * acak(), 9.5 + 9 * acak(), 10 + i * 1.05 + acak()]), besar: 1.1 + 1.5 * acak(), laju: 0.1 + 0.16 * acak() });
    this.letakAwan.push({ p: v3([3.4, -1.6, 17.6]), besar: 0.7, laju: 0.05 }, { p: v3([11.4, 0.4, 18.6]), besar: 0.95, laju: 0.04 });
    this.awan = new InstancedMesh(a.geometry, bahan, this.letakAwan.length); this.awan.frustumCulled = false; this.geserAwan(0); this.s.add(this.awan);
  }
  private geserAwan(dt: number) {
    if (!this.awan) return;
    const m = new Matrix4(), q = new Quaternion(), u = new Vector3();
    this.letakAwan.forEach((a, i) => { a.p.x += a.laju * dt; if (a.p.x > 22) a.p.x = -18; this.awan!.setMatrixAt(i, m.compose(a.p, q, u.setScalar(a.besar)).multiply(this.awanAsli)); });
    this.awan.instanceMatrix.needsUpdate = true;
  }

  /** Salju di puncak, kunang-kunang di halaman Tentang. */
  private butiran(z: Zona) {
    const salju = z === 'utama', n = salju ? 130 : 60, acak = benih(salju ? 3 : 5), p: number[] = [], f: number[] = [];
    for (let i = 0; i < n; i++) { p.push(...(salju ? [1 + 13 * acak(), 17.5 + 9 * acak(), 3 - 9 * acak()] : [56 + 25 * acak(), 0.3 + 5 * acak(), 3 - 6 * acak()])); f.push(acak()); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('fase', new Float32BufferAttribute(f, 1));
    const o = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uWaktu: this.waktu, uTitik: this.titik, uPudar: this.pudar },
      vertexShader: `attribute float fase; uniform float uWaktu, uTitik; varying float vNyala;
void main(){ vec3 p = position; float t = uWaktu * (0.6 + fase * 0.7);
  ${salju ? 'p.y = 17.5 + mod(p.y - 17.5 - t * 0.55, 9.0); p.x += sin(t + fase * 40.0) * 0.35; vNyala = 0.9;' : 'p += vec3(sin(t * 0.7 + fase * 50.0), sin(t * 0.9 + fase * 23.0), cos(t * 0.6 + fase * 31.0)) * 0.55; vNyala = pow(0.5 + 0.5 * sin(t * 1.7 + fase * 60.0), 3.0);'}
  vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = uTitik * (${salju ? '0.035 + 0.04' : '0.05 + 0.05'} * fase) / -q.z; }`,
      fragmentShader: `varying float vNyala; ${PUDAR}
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = (1.0 - smoothstep(${salju ? '0.75, 1.0' : '0.15, 1.0'}, d)) * vNyala * pudar(); gl_FragColor = vec4(vec3(${salju ? '1.0, 1.0, 1.0' : '1.0, 0.86, 0.42'}) * a, a); }`,
    }));
    o.frustumCulled = false; o.renderOrder = 3; return o;
  }

  /* ── Kamera ── */
  private pijak() { return RUTE[this.zona][this.kini].p; }
  /** Letak kamera supaya `kotak` stasiunnya pas di bidang kosong. Hitungan yang sama ada di alat/gunung/gunung.py. */
  private bingkai(nama = this.tuju): Kam {
    const s = STASIUN[nama], { w, h, x0, y0, x1, y1 } = this.tata, skala = Math.max(8, Math.min((x1 - x0) / s.kotak[0], (y1 - y0) / s.kotak[1]));
    return { bidik: v3(s.bidik), jarak: h / (2 * Math.tan(rad(FOV / 2)) * skala), putar: rad(s.putar), naik: rad(s.naik), dx: (x0 + x1) / 2 - w / 2, dy: (y0 + y1) / 2 - h / 2 };
  }
  private pasangKamera(dt: number) {
    const g = this.lompat, f = this.bingkai(g?.jauh?.ke), k = this.kam ??= f, fokus = this.akar.position.clone(); fokus.y += 1.1;
    if (g?.jauh) {   // pindah zona: kambing dikunci di tengah selama terbang
      const e = smootherstep(g.t / g.T, 0, 1), d = g.jauh.kam, akhir = f.bidik.clone().sub(g.b); akhir.y -= 1.1;
      k.bidik.copy(fokus).add(g.jauh.geser.clone().lerp(akhir, e));
      k.jarak = lerp(d.jarak, f.jarak, e) + 5 * Math.sin(Math.PI * e); k.putar = lerp(d.putar, f.putar, e); k.naik = lerp(d.naik, f.naik, e); k.dx = lerp(d.dx, f.dx, e); k.dy = lerp(d.dy, f.dy, e);
    } else {
      const ikut = STASIUN[this.tuju].zona !== this.zona ? 1 : g && !g.salto ? (g.akhir === null ? 1 : 1 - smoothstep(g.t / g.T, 0.1, 0.9)) : 0, tuju = f.bidik.clone().lerp(fokus, ikut), L = 4.6;
      k.bidik.set(damp(k.bidik.x, tuju.x, L, dt), damp(k.bidik.y, tuju.y, L, dt), damp(k.bidik.z, tuju.z, L, dt));
      k.jarak = damp(k.jarak, f.jarak, 3.6, dt); k.putar = damp(k.putar, f.putar, 3.6, dt); k.naik = damp(k.naik, f.naik, 3.6, dt); k.dx = damp(k.dx, f.dx, 5, dt); k.dy = damp(k.dy, f.dy, 5, dt);
    }
    this.geser = damp(this.geser, this.geserKe, this.geserKe ? 14 : 5, dt);
    const { w, h } = this.tata, t = this.waktu.value, px = this.tunjuk ? this.tunjuk.x / w - 0.5 : 0, py = this.tunjuk ? this.tunjuk.y / h - 0.5 : 0, goyang = this.tenang ? 0 : 1;
    const a = k.putar + this.geser + goyang * (rad(1.5) * Math.sin(t * 0.27) + px * rad(6)), b = k.naik + goyang * (rad(0.7) * Math.sin(t * 0.21 + 1) + py * rad(2.5));
    this.k.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(k.jarak).add(k.bidik); this.k.lookAt(k.bidik);
    this.k.setViewOffset(w, h, -k.dx, -k.dy, w, h); this.k.updateMatrixWorld();
    // tepi yang memudar, dalam titik kanvas dan dihitung dari bawah
    const [tepi, habis, penuh] = this.tata.pudar, d = this.dpr, v = this.pudar.value, z = tepi === 'bawah' ? [-2, -1, (h - habis) * d, (h - penuh) * d] : [habis * d, penuh * d, -2, -1], c = dt ? 7 : Infinity;
    v.set(damp(v.x, z[0], c, dt || 1), damp(v.y, z[1], c, dt || 1), damp(v.z, z[2], c, dt || 1), damp(v.w, z[3], c, dt || 1));
  }

  /* ── Kambing ── */
  ke(nama: NamaStasiun, cara: Cara) {
    if (nama === this.tuju) return;
    this.tuju = nama; this.cara = cara; this.santai = 6 + Math.random() * 5;
    const z = STASIUN[nama].zona;
    if (z !== this.zona) void this.muat(z).catch(() => {});
    if (!this.mixer) { this.zona = z; this.kini = nomor(nama); return; }   // belum tampil: langsung mulai dari stasiun barunya
    if (this.tenang) { this.zona = z; this.kini = nomor(nama); this.akar.position.copy(this.pijak()); this.akar.rotation.y = rad(STASIUN[nama].hadap); this.kam = this.bingkai(); this.gambarSekali(); } else if (!this.lompat) this.lanjut(false);
  }
  /** Lompatan berikutnya menuju `tuju`, dihitung ulang setiap mendarat, jadi tujuannya boleh berubah di tengah jalan. */
  private lanjut(sambung: boolean) {
    const z = STASIUN[this.tuju].zona, n = nomor(this.tuju), dari = this.akar.position.clone();
    if (z !== this.zona) { this.zona = z; this.kini = n; this.mulaiLompat(dari, this.pijak(), 'jauh'); return; }
    if (n === this.kini) { this.lompat = null; this.pilih('diam'); return; }
    if (this.cara === 'langsung') { this.kini = n; this.mulaiLompat(dari, this.pijak(), 'langsung'); return; }
    const sisa = Math.abs(n - this.kini); this.kini += Math.sign(n - this.kini);
    this.mulaiLompat(dari, this.pijak(), 'daki', sambung, sisa);
  }
  private mulaiLompat(a: Vector3, b: Vector3, cara: Cara | 'jauh', sambung = false, sisa = 1) {
    const d = b.clone().sub(a), naik = Math.abs(d.y), datar = Math.hypot(d.x, d.z), arah = datar > 0.2 ? Math.atan2(-d.z, d.x) : this.akar.rotation.y, tiba = rad(STASIUN[this.tuju].hadap);
    const s = { a: a.clone(), b, t: 0, hadap: arah, akhir: tiba as number | null, c0: 0, c1: 1, udara: null as Lompatan['udara'], tapak: false, salto: false, jauh: null as Lompatan['jauh'], maju: 0 };
    if (cara === 'daki') {
      const c0 = sambung ? 0.167 : 0, c1 = sisa > 1 ? 0.833 : 1, T = clamp(2.1 / sisa, 0.4, 0.5);
      this.lompat = { ...s, akhir: sisa > 1 ? null : tiba, c0, c1, T: T * (c1 - c0) / 0.667, h: 0.6 + (d.y > 0 ? 0.42 : 0.12) * naik, maju: 0.3 + 0.33 * naik };
    } else if (cara === 'langsung') this.lompat = { ...s, T: 0.95, h: 1.3 + 0.28 * naik, maju: 2.6, udara: [0.17, 0.84] };
    else if (cara === 'muncul') this.lompat = { ...s, T: 1.15, h: 0.9, udara: [0, 0.8], c0: 0.3, salto: true };
    else {
      const kam = { ...this.kam!, bidik: this.kam!.bidik.clone() }, geser = kam.bidik.clone().sub(a); geser.y -= 1.1;
      this.lompat = { ...s, T: 1.7, h: 5, udara: [0.13, 0.87], salto: true, jauh: { ke: this.tuju, geser, kam } };
    }
    this.pilih('lompat');
  }
  private pilih(g: Gerak) {
    if (!this.mixer) return;
    const a = this.aksi[g]; this.main = g;
    if (g === 'lompat') { a.paused = true; a.enabled = true; } else if (g !== 'diam') { a.reset().play(); a.setEffectiveWeight(this.bobot[g]); } else a.enabled = true;
  }
  private gerakkan(dt: number) {
    const g = this.lompat;
    if (g) {
      g.t += dt;
      const p = Math.min(1, g.t / g.T); let c = g.c0 + (g.c1 - g.c0) * p;
      if (g.udara) { const [x, y] = g.udara; c = p < x ? 0.22 * p / x : p < y ? 0.22 + 0.57 * (p - x) / (y - x) : 0.79 + 0.21 * (p - y) / (1 - y); }
      this.aksi.lompat.time = clamp(c, 0, 1);
      if (!g.tapak && c >= 0.77) { g.tapak = true; bunyiPijak(RUTE[this.zona][this.kini].bahan, this.kini, g.udara ? 1.25 : 1); }
      let u = clamp((c - 0.22) / 0.57, 0, 1); if (g.jauh) u = smootherstep(u, 0, 1);
      const o = this.akar.position.lerpVectors(g.a, g.b, u), di = Math.sin(Math.PI * u); o.y += 4 * g.h * u * (1 - u); o.z += g.maju * di;
      const vy = g.b.y - g.a.y + 4 * g.h * (1 - 2 * u), vd = Math.max(1.4, Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z));
      this.poros.rotation.z = g.salto ? -Math.PI * 2 * smootherstep(u, 0.08, 0.92) : Math.atan2(vy, vd) * 0.5 * di;
      const h = g.akhir === null ? g.hadap : g.hadap + beda(g.hadap, g.akhir) * smoothstep(u, 0.4, 1);
      this.akar.rotation.y += beda(this.akar.rotation.y, h) * (1 - Math.exp(-16 * dt));
      if (p >= 1) { this.akar.position.copy(g.b); this.poros.rotation.z = 0; this.lompat = null; if (nomor(this.tuju) === this.kini && STASIUN[this.tuju].zona === this.zona) { this.pilih('diam'); this.aksi.diam.time = 0; } else this.lanjut(g.c1 < 1); }
    } else {
      this.akar.rotation.y += beda(this.akar.rotation.y, rad(STASIUN[this.tuju].hadap)) * (1 - Math.exp(-9 * dt));
      const a = this.aksi[this.main];
      if (this.main === 'mbek' || this.main === 'makan') { if (a.time >= a.getClip().duration - 0.12) this.pilih('diam'); } else if ((this.santai -= dt) < 0) { this.santai = 5 + Math.random() * 13; if (Math.random() < 0.65) this.embik(0.55); else this.pilih('makan'); }
    }
  }
  private hidupkan(dt: number) {
    if (!this.mixer) return;
    let n = 0; const b = this.bobot;
    for (const g in b) n += b[g as Gerak] = damp(b[g as Gerak], g === this.main ? 1 : 0, this.main === 'lompat' ? 32 : 10, dt);
    for (const g in b) this.aksi[g as Gerak].setEffectiveWeight(b[g as Gerak] / n);
    // lirikan ditambahkan di atas gerakannya; dikembalikan dulu, karena mixer tidak menulis ulang tulang yang nilainya tidak berubah
    const { leher: l, kepala: k } = this;
    if (l && k) { l.quaternion.copy(this.leherAsli); k.quaternion.copy(this.kepalaAsli); }
    this.mixer.update(dt);
    if (!l || !k) return;
    this.leherAsli.copy(l.quaternion); this.kepalaAsli.copy(k.quaternion);
    let y = 0, p = 0;
    if (this.tunjuk && !this.lompat && this.main === 'diam') {
      const m = this.layar(k.getWorldPosition(new Vector3())), H = this.tata.h * 0.5, e = this.k.matrixWorld, x = new Vector3().setFromMatrixColumn(e, 0), a = new Vector3().setFromMatrixColumn(e, 1), z = new Vector3().setFromMatrixColumn(e, 2);
      const v = x.multiplyScalar((this.tunjuk.x - m.x) / H).add(a.multiplyScalar(-(this.tunjuk.y - m.y) / H)).add(z.multiplyScalar(0.8)).applyQuaternion(this.akar.getWorldQuaternion(new Quaternion()).invert());
      y = clamp(Math.atan2(-v.z, v.x), -1.15, 1.15); p = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)) + 0.1, -0.45, 0.5);
    }
    this.lirik.y = damp(this.lirik.y, y, 5, dt); this.lirik.p = damp(this.lirik.p, p, 5, dt);
    if (Math.abs(this.lirik.y) + Math.abs(this.lirik.p) < 0.002) return;
    const atas = new Vector3(0, 1, 0), samping = new Vector3(0, 0, 1).applyQuaternion(this.akar.getWorldQuaternion(new Quaternion()));
    for (const [t, f] of [[l, 0.42], [k, 0.58]] as const) { putarDunia(t, samping, this.lirik.p * f); putarDunia(t, atas, this.lirik.y * f); }
  }
  private layar(p: Vector3) { p.project(this.k); return { x: (p.x + 1) / 2 * this.tata.w, y: (1 - p.y) / 2 * this.tata.h }; }

  /* ── Dari halaman ── */
  atur(t: Tata) {
    const ganti = t.w !== this.tata.w || t.h !== this.tata.h; this.tata = t;
    if (ganti) this.ukuran();
    if (this.tenang && this.mixer) { this.kam = this.bingkai(); this.gambarSekali(); }
  }
  private ukuran() { const { w, h } = this.tata; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.k.aspect = w / h; this.titik.value = h * this.dpr / (2 * Math.tan(rad(FOV / 2))); }
  /** Letak penunjuk di layar; kambing menoleh ke sana. */
  lihat(x: number | null, y = 0) { this.tunjuk = x === null ? null : { x, y }; }
  /** Diseret ke samping: gunungnya ikut berputar sedikit, lalu kembali. */
  seret(dx: number) { this.geserKe = clamp(-dx / this.tata.w * 0.55, -0.17, 0.17); }
  kena(x: number, y: number) {
    if (!this.mixer) return false;
    const p = this.akar.position.clone(); p.y += 1.15; const a = this.layar(p.clone()); p.y += 1.25; const b = this.layar(p);
    return Math.hypot(x - a.x, y - a.y) < Math.max(44, Math.hypot(a.x - b.x, a.y - b.y));
  }
  mbek() { if (this.tenang) bunyiMbek(1); else if (!this.lompat) this.embik(1); }
  /** Mulutnya terbuka di 0,34 detik gerakan "mbek"; mulainya digeser supaya pas dengan suaranya. */
  private embik(keras: number) { const buka = bunyiMbek(keras); this.pilih('mbek'); this.aksi.mbek.time = clamp(0.34 - buka, 0, 0.3); }
  /** Lompat di tempat: tanda pilihannya diterima. */
  loncat() { if (this.tenang || this.lompat || !this.mixer) return; const p = this.akar.position; this.mulaiLompat(p, p.clone(), 'daki'); }
  buang() { this.mati = true; cancelAnimationFrame(this.raf); this.r.dispose(); }

  private gambarSekali() { this.hidupkan(0); this.pasangKamera(0); this.sinari(); this.r.render(this.s, this.k); }
  private sinari() { const p = this.akar.position; this.matahari.target.position.copy(p); this.matahari.target.position.y += 0.6; this.matahari.position.copy(this.matahari.target.position).addScaledVector(CAHAYA.arah, 5); }
  private putaran = (t: number) => {
    if (this.mati) return;
    this.raf = requestAnimationFrame(this.putaran);
    const selang = t - this.lama; if (selang < 9.5) return;   // layar 120 Hz cukup digambar 60 kali
    this.lama = t; const dt = Math.min(0.05, selang / 1000); this.waktu.value += dt;
    // perangkat yang kewalahan: kurangi titiknya, bukan gerakannya
    if (selang < 200) { this.rata += (selang / 1000 - this.rata) * 0.05; if (++this.hitung > 70 && this.rata > 0.024 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr * 0.8); this.hitung = 0; this.ukuran(); } }
    this.gerakkan(dt); this.hidupkan(dt); this.pasangKamera(dt); this.geserAwan(dt); this.sinari(); this.r.render(this.s, this.k);
    if (!this.tampak) { this.tampak = true; this.saatTampil(); }
  };
}

/** Putar tulang di sumbu dunia, di atas putarannya sendiri. */
function putarDunia(b: Object3D, sumbu: Vector3, sudut: number) {
  const induk = b.parent!.getWorldQuaternion(new Quaternion());
  b.quaternion.premultiply(induk.clone().invert().multiply(new Quaternion().setFromAxisAngle(sumbu, sudut)).multiply(induk));
}
/** Permukaan yang menghadap ke atas saja: tempat bayangan kambing jatuh. Bayangan bendanya sendiri sudah ada di tekstur. */
function lantai(o: Mesh) {
  const p = o.geometry.getAttribute('position'), ix = o.geometry.getIndex(), n = ix ? ix.count : p.count, [a, b, c] = [new Vector3(), new Vector3(), new Vector3()], u = new Vector3(), v = new Vector3(), hasil: number[] = [];
  for (let i = 0; i < n; i += 3) {
    [a, b, c].forEach((t, j) => t.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld));
    u.subVectors(b, a).cross(v.subVectors(c, a)); if (Math.abs(u.y) > 0.55 * u.length()) hasil.push(...a, ...b, ...c);
  }
  const g = new BufferGeometry(), atas = new Float32Array(hasil.length); for (let i = 1; i < atas.length; i += 3) atas[i] = 1;
  g.setAttribute('position', new Float32BufferAttribute(hasil, 3)); g.setAttribute('normal', new BufferAttribute(atas, 3)); return g;
}
function benih(a: number) { return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
