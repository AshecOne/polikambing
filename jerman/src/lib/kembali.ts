import { useLayoutEffect, useRef } from 'preact/hooks'
import { native } from './native'

/* Tombol kembali, aturannya sama dengan mandarin/src/inti/kembali.ts. Pindah layar di ruang Jerman memakai alamat (#a1-3), jadi sudah tercatat sendiri di riwayat.
   Berkas ini untuk yang menutupi layar tanpa mengganti alamat: peragaan dan lembar terkunci. Tiap lapis punya satu catatan riwayat, jadi tombol kembali menutup lapis teratas dulu.
   Di Android tombolnya ditangani native.ts, dan riwayatnya tidak disentuh. */
const layar: (() => void)[] = []
const web = !native && typeof history === 'object'

/** Tutup lapis teratas. false = tidak ada yang terbuka. */
export function tutupAtas(): boolean { const f = layar[layar.length - 1]; f?.(); return !!f; }

const dalam = (): number => (history.state as { dalam?: number } | null)?.dalam ?? 0
let tunda = 0, sendiri = 0, hash = web ? location.hash : ''
/** Samakan jumlah catatan riwayat dengan jumlah lapis. Ditunda sebentar, supaya layar yang langsung digantikan layar lain tidak ikut tercatat. */
function selaraskan() {
  if (!web) return
  clearTimeout(tunda)
  tunda = window.setTimeout(() => {
    if (Date.now() - sendiri < 500) return;   // masih mundur; popstate-nya nanti memanggil lagi
    const n = layar.length, d = dalam()
    hash = location.hash
    if (n < d) { sendiri = Date.now(); history.go(n - d); }
    else for (let i = d + 1; i <= n; i++) history.pushState({ dalam: i }, '')
  })
}
if (web) {
  addEventListener('popstate', () => {
    // Bukan tombol kembali: riwayat yang kita mundurkan sendiri, atau pindah bagian (alamatnya berganti; lapisnya ikut terlepas bersama halamannya)
    const bukan = Date.now() - sendiri < 500 || location.hash !== hash
    sendiri = 0; hash = location.hash
    if (!bukan && dalam() < layar.length) tutupAtas()
    selaraskan();   // yang menolak ditutup (mis. "Keluar dulu?") mendapat catatannya lagi
  })
  selaraskan();   // halaman dimuat ulang saat sebuah lapis terbuka: catatan lamanya dilepas
}

/** Selama `tutup` bukan null, tombol kembali menutup layar ini dulu. */
export function useKembali(tutup: (() => void) | null) {
  const r = useRef(tutup), ada = !!tutup
  r.current = tutup
  useLayoutEffect(() => {
    if (!ada) return
    const f = () => r.current?.()
    layar.push(f); selaraskan()
    return () => { layar.splice(layar.indexOf(f), 1); selaraskan(); }
  }, [ada])
}

/* Escape menutup lapis teratas, sama seperti tombol kembali. Ditunda sampai semua pendengar lain selesai: yang memakai Escape sendiri cukup memanggil preventDefault(). */
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.repeat) setTimeout(() => { if (!e.defaultPrevented) tutupAtas() }) })
