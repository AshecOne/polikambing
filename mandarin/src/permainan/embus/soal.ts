/* Embus: satu suku kata terdengar, dan pemain memilih satu dari dua bunyi yang hanya beda pembukanya. Kedua rekamannya diucapkan orang,
   dengan nada yang sama, jadi yang membedakan hanya embusan atau letak lidahnya. */
import type { Kata, Potong } from '../../inti/tipe';
import { acak, nadaDari, pecahPinyin, satu, tanpaNada } from '../../inti/util';

export type Jenis = 'embus' | 'lidah';
/** Kiri: tanpa embusan, atau lidah rata. Kanan: berembus, atau ujung lidah naik. Letaknya di layar juga selalu begitu. */
export const PASANG: Record<Jenis, readonly (readonly [string, string])[]> = {
  embus: [['b', 'p'], ['d', 't'], ['g', 'k'], ['j', 'q'], ['zh', 'ch'], ['z', 'c']],
  lidah: [['z', 'zh'], ['c', 'ch'], ['s', 'sh']],
};
export interface Sisi { p: string; au: Potong; kata?: Kata }
export interface Soal { jenis: Jenis; bunyi: readonly [string, string]; sisi: [Sisi, Sisi]; jawab: 0 | 1 }

const TANDA = ['', '\u0304', '\u0301', '\u030c', '\u0300'];
/** 'zhao', 3 → 'zhǎo'. Tandanya di a atau e, di o pada "ou", selain itu di vokal terakhir. */
export function beriNada(suku: string, nada: number): string {
  const i = /[ae]/.test(suku) ? suku.search(/[ae]/) : suku.includes('ou') ? suku.indexOf('o') : Math.max(...[...'iouü'].map(v => suku.lastIndexOf(v)));
  return (suku.slice(0, i + 1) + TANDA[nada] + suku.slice(i + 1)).normalize('NFC');
}

/** Kata yang suku pertamanya berbunyi begini, yang paling pendek dulu. */
function kataPerSuku(kata: readonly Kata[]) {
  const m = new Map<string, Kata[]>();
  for (const k of [...kata].sort((a, b) => a.h.length - b.h.length)) {
    const s = pecahPinyin(k.p.split('/')[0], k.h.length)[0]?.toLowerCase(); if (!s) continue;
    const kunci = tanpaNada(s) + nadaDari(s), d = m.get(kunci); if (d) d.push(k); else m.set(kunci, [k]);
  }
  return m;
}

/** Semua pasangan yang kedua sisinya punya rekaman. Yang tidak satu pun sisinya ada di kata level ini tidak ikut. */
export function kolam(kata: readonly Kata[], suku: Record<string, Potong>, jenis: Jenis): Soal[][] {
  const punya = kataPerSuku(kata);
  return PASANG[jenis].map(bunyi => Object.keys(suku).flatMap(kunci => {
    const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])([a-zü]+)([1-4])$/.exec(kunci); if (!m || m[1] !== bunyi[0]) return [];
    const lawan = bunyi[1] + m[2] + m[3]; if (!suku[lawan]) return [];
    const sisi = [kunci, lawan].map((k, i): Sisi => ({ p: beriNada(bunyi[i] + m[2], +m[3]), au: suku[k], kata: punya.get(k)?.length ? satu(punya.get(k)!.slice(0, 3)) : undefined })) as [Sisi, Sisi];
    return sisi.some(s => s.kata) ? [{ jenis, bunyi, sisi, jawab: 0 as const }] : [];
  }));
}

export const BANYAK = 16;
/** Satu putaran: 11 soal embusan dan 5 soal lidah, bergiliran antar pasangan, jawabannya kiri dan kanan sama banyak. Enam soal pertama selalu embusan. */
export function susun(kata: readonly Kata[], suku: Record<string, Potong>): Soal[] {
  const ambilRata = (jenis: Jenis, n: number) => {
    const k = kolam(kata, suku, jenis).map(x => acak(x)).filter(x => x.length), o: Soal[] = [];
    while (o.length < n && k.some(x => x.length)) for (const x of acak(k)) if (o.length < n && x.length) o.push(x.pop()!);
    return o;
  };
  const lidah = ambilRata('lidah', 5), embus = ambilRata('embus', BANYAK - lidah.length), awal = embus.splice(0, 6);
  const o = [...awal, ...acak([...embus, ...lidah])], sisi = acak(o.map((_, i) => (i % 2) as 0 | 1));
  return o.map((s, i) => ({ ...s, jawab: sisi[i] }));
}

export const KETERANGAN: Record<Jenis, [string, string]> = { embus: ['tanpa embusan', 'berembus'], lidah: ['lidah rata', 'ujung lidah naik'] };
export const NASIHAT: Record<Jenis, (a: string, b: string) => string> = {
  embus: (a, b) => `Coba ucapkan di depan selembar kertas: untuk ${b} kertasnya bergerak, untuk ${a} hampir tidak.`,
  lidah: (a, b) => `Untuk ${b}, ujung lidah naik ke belakang gusi atas. Untuk ${a}, lidahnya rata di dekat gigi.`,
};
