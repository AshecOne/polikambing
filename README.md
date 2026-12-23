# Empat Nada

Aplikasi belajar Mandarin HSK 1–6 untuk penutur bahasa Indonesia, dimainkan di atas buku kotak (田字格) dengan pulpen empat warna. *Em-pat-Na-da*: empat suku kata, empat nada.

| Tinta | Bagian | Isi |
|---|---|---|
| Biru | **Belajar** | Per level atau seluruh buku: 5.400 kata dalam bab bertema, 96 pola kalimat, 47 bacaan |
| Hijau | **Main** | Tujuh permainan, satu keterampilan masing-masing |
| Hitam | **Ulang** | Kata yang hampir terlupa (FSRS), dijodohkan dengan garis |
| Merah | **Tes** | Tes kilat, tes seukuran HSK 3.0, dan tes penempatan |

Permainannya: Garis Nada (mendengar nada), Jalur (susunan kalimat), Lima Sebaris (arti kata), Sisip (kata kecil), Tulis (menulis dari ingatan), Rakit (bagian hanzi), Dikte (bunyi ke hanzi).

## Menjalankan

Butuh Node 20 atau lebih baru.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` menghasilkan folder `dist/` statis yang bisa ditaruh di hosting mana pun. Tidak ada server atau akun; progres tersimpan di browser.

## Struktur

- `src/inti` data, penyimpanan dan jadwal ulang, audio, pembuat soal
- `src/ui` komponen dasar: petak, pulpen, tanda pena, lembar hasil
- `src/halaman` Belajar, Main, Ulang, Tes, Rapor, Sumber
- `src/permainan/<id>` tiap permainan berdiri sendiri; daftarnya di `daftar.ts`
- `materi` terjemahan Indonesia dan pilihan materi (bisa disunting)
- `alat/bangun_data.py` merakit `materi` + sumber terbuka menjadi `public/data`, `public/audio`, `public/font`

Untuk memperbaiki arti atau terjemahan, sunting berkas di `materi/`, lalu jalankan `alat/bangun_data.py data`.

## Sumber dan lisensi materi

Materi dikumpulkan dari sumber terbuka, daftar lengkapnya ada di [SUMBER.md](SUMBER.md) dan di dalam aplikasi (Rapor → Sumber). Terjemahan Indonesia dibantu AI dan belum diperiksa penutur asli. Tes di sini bukan soal resmi HSK.
