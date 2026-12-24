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

## Aplikasi Android

```bash
npm run apk              # build web + bungkus jadi empatnada-<versi>.apk
npm run apk -- pasang    # sama, lalu pasang ke HP yang tersambung USB
```

Aplikasinya adalah situs yang sama, dibungkus dengan [Capacitor](https://capacitorjs.com) dan berjalan tanpa internet. Setelah mengubah kode atau materi, jalankan lagi perintah di atas. Perlu Node 22 dan Android Studio (SDK dan JDK 21).

- **Folder `android/` dan berkas APK sengaja tidak masuk git.** Ikon, layar pembuka, dan pengaturan Gradle ada di sana, jadi simpan cadangannya sendiri.
- Kode yang hanya berlaku di Android ada di `src/inti/android.ts`.
- Kata dan kalimat tanpa rekaman dibacakan oleh suara Mandarin milik HP. Kalau HP tidak punya, aplikasi memberi tahu cara memasangnya.
- Nomor versi diatur di `package.json` saja, dan harus naik di setiap rilis. Angka kedua dan ketiga paling besar 99.
- Jangan ubah `appId` di `capacitor.config.json` setelah aplikasi terbit: Play Store menganggapnya aplikasi lain. Menambah `hostname` atau `androidScheme` di sana juga menghapus progres pengguna.

## Pratinjau link

Saat link dibagikan di WhatsApp atau X, yang muncul adalah `public/pratinjau.jpg` beserta judul dan keterangan dari `index.html`. Kalau tampilan aplikasi berubah, buat ulang gambarnya:

```bash
npm install --no-save playwright && npx playwright install chromium
node alat/pratinjau.mjs
```

- Warna, kotak, dan huruf diambil dari CSS aplikasi; hanzi dan pinyin dari materi HSK 1. Hanzi dan kalimatnya diatur di dalam skrip itu.
- Skripnya berhenti dengan pesan kalau ada huruf pengganti dari komputer, tulisan yang keluar dari kotak tengah, atau berkas di atas 600 KB.
- **Kalau alamat webnya berubah**, ganti juga `canonical`, `og:url`, dan `og:image` di `index.html`. Ketiganya harus alamat lengkap (`https://…`), bukan `./`.

## Struktur

- `src/inti` data, penyimpanan dan jadwal ulang, audio, pembuat soal
- `src/ui` komponen dasar: petak, pulpen, tanda pena, lembar hasil
- `src/halaman` Belajar, Main, Ulang, Tes, Rapor, Sumber
- `src/permainan/<id>` tiap permainan berdiri sendiri; daftarnya di `daftar.ts`
- `materi` terjemahan Indonesia dan pilihan materi (bisa disunting)
- `alat/apk.mjs` membungkus `dist` menjadi APK
- `alat/pratinjau.mjs` membuat gambar pratinjau link
- `alat/bangun_data.py` merakit `materi` + sumber terbuka menjadi `public/data`, `public/audio`, `public/font`

Untuk memperbaiki arti atau terjemahan, sunting berkas di `materi/`, lalu jalankan `alat/bangun_data.py data`.

## Sumber dan lisensi materi

Materi dikumpulkan dari sumber terbuka, daftar lengkapnya ada di [SUMBER.md](SUMBER.md) dan di dalam aplikasi (Rapor → Sumber). Terjemahan Indonesia dibantu AI dan belum diperiksa penutur asli. Tes di sini bukan soal resmi HSK.
