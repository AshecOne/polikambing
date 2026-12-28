/* Ringkasan progres untuk halaman depan. Tanpa impor lain: halaman depan tidak boleh ikut memuat aplikasinya. */
export const KUNCI = 'baukasten.v1'
export function ringkas(o: any) {
  return { kata: (Object.values(o?.bricks ?? {}) as { b: number }[]).filter(x => x.b > 0).length }
}
/** Benar bila objek ini memang simpanan Baukasten yang utuh. */
export const sah = (o: any) => !!o && typeof o === 'object' && !!o.bricks && typeof o.bricks === 'object' && !Array.isArray(o.bricks)
  && Object.values(o.bricks).every((x: any) => x && typeof x.b === 'number' && typeof x.due === 'number')
