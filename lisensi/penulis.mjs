// Kumpulkan nama penulis kalimat Tatoeba yang dipakai ruang Jerman. CC BY 2.0 FR meminta nama penulisnya disebut.
// Pakai: node lisensi/penulis.mjs [deu_sentences_detailed.tsv]     (dari https://downloads.tatoeba.org/exports/per_language/deu/)
// Penulis untuk ruang Mandarin sudah tercatat di mandarin/materi/tatoeba.json, jadi tidak perlu berkas ini.
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { nomorJerman, sidikNomor } from './nomor.mjs';

const akar = new URL('..', import.meta.url).pathname, tsv = process.argv[2] ?? `${akar}.korpus/dl/tatoeba/deu_sentences_detailed.tsv`;
const perlu = nomorJerman(), sidik = sidikNomor(perlu);
const jumlah = perlu.size, penulis = new Set(), tanpaNama = [];
for await (const b of createInterface({ input: createReadStream(tsv) })) {
  const [id, , , nama] = b.split('\t', 4);
  if (perlu.delete(id)) nama && nama !== '\\N' ? penulis.add(nama) : tanpaNama.push(id);
}
writeFileSync(`${akar}lisensi/penulis-jerman.json`, JSON.stringify({ kalimat: jumlah, sidik, sudahDihapus: [...perlu], tanpaNama, penulis: [...penulis].sort((a, b) => a.localeCompare(b, 'en')) }, null, 1) + '\n');
console.log(`${jumlah} kalimat, ${penulis.size} penulis, ${tanpaNama.length} tanpa nama, ${perlu.size} sudah tidak ada di Tatoeba`);
