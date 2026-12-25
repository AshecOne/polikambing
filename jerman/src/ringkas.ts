/* Ringkasan progres untuk halaman depan. Tanpa impor lain: halaman depan tidak boleh ikut memuat aplikasinya. */
export const KUNCI = 'baukasten.v1'
export function ringkas(o: any, kini = Date.now()) {
  const b = (Object.values(o?.bricks ?? {}) as { b: number; due: number }[]).filter(x => x.b > 0)
  return { kata: b.length, tempo: b.filter(x => x.due <= kini).length }
}
/** Benar bila objek ini memang simpanan Baukasten yang utuh. */
export const sah = (o: any) => !!o && typeof o === 'object' && !!o.bricks && typeof o.bricks === 'object' && !Array.isArray(o.bricks)
  && Object.values(o.bricks).every((x: any) => x && typeof x.b === 'number' && typeof x.due === 'number')
