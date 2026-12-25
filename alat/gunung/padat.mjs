// Padatkan model untuk web: node alat/gunung/padat.mjs <folder alat> <folder mentah> <folder tujuan>
//   <folder alat> = folder yang node_modules-nya berisi @gltf-transform/core, /functions, /extensions, dan meshoptimizer (lihat bangun.sh)
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [alat, mentah, ke] = process.argv.slice(2), r = createRequire(resolve(alat) + '/x.js'), muat = p => import(pathToFileURL(r.resolve(p)));
const { NodeIO } = await muat('@gltf-transform/core'), { ALL_EXTENSIONS } = await muat('@gltf-transform/extensions'), { weld, quantize, resample, meshopt, dedup, prune } = await muat('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await muat('meshoptimizer');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
for (const n of ['kambing', 'utama', 'tentang']) {
  const d = await io.read(`${mentah}/${n}.glb`), zona = n !== 'kambing';
  // cahaya gunung sudah ada di teksturnya, jadi arah mukanya tidak perlu dibawa; awan dan kambing masih memerlukannya
  if (zona) for (const x of d.getRoot().listNodes()) if (x.getMesh() && x.getName() !== 'awan') for (const p of x.getMesh().listPrimitives()) {
    if (!p.getAttribute('TEXCOORD_1')) throw new Error(`${n}: lapisan Cahaya tidak ada di ${x.getName()}`);
    p.setAttribute('NORMAL', null);
  }
  await d.transform(dedup(), weld(), ...(zona ? [] : [resample()]), quantize({ quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 12, quantizeWeight: 8 }), prune({ keepAttributes: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 14, quantizeColor: 12 }));
  await io.write(`${ke}/${n}.glb`, d);
  console.log(n, `${(statSync(`${mentah}/${n}.glb`).size / 1e3).toFixed()} KB menjadi ${(statSync(`${ke}/${n}.glb`).size / 1e3).toFixed()} KB`, d.getRoot().listNodes().filter(x => x.getMesh()).map(x => x.getName()).join(), d.getRoot().listMeshes().map(m => m.listPrimitives().map(p => p.listSemantics().join('/') + ' ' + p.getAttribute('POSITION').getCount())).join(' | '), d.getRoot().listAnimations().map(a => `${a.getName()}:${a.listChannels().length}`).join(' '));
}
