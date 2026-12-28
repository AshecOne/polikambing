# Polikambing

Aplikasi belajar bahasa untuk penutur bahasa Indonesia. Satu aplikasi, dan tiap bahasa punya ruang dengan caranya sendiri. Gratis, tanpa iklan, tanpa akun.

| Bahasa | Ruang | Isi |
|---|---|---|
| Mandarin, HSK 1–6 | [Empat Nada](mandarin/README.md) | menulis dan mendengar nada di atas buku kotak |
| Jerman, A1–C2 | [Baukasten](jerman/README.md) | membangun kota dari balok kata |

Terjemahan Indonesia dan penjelasannya dibantu AI dan belum diperiksa penutur asli. Tes di dalamnya bukan soal resmi HSK atau Goethe.

## Menjalankan

Perlu Node 22.12 atau lebih baru.

```bash
npm ci
npm run dev
```

`npm run build` menghasilkan `dist/`, situs statis dengan alamat relatif. Hanya Tanya kambing yang memerlukan server. Progres hanya tersimpan di perangkat pemakainya; cadangannya disalin dan ditempel sendiri dari halaman depan.

## Struktur

| Folder | Isi |
|---|---|
| `src/bahasa.ts` | daftar bahasa |
| `src/gunung` | gunung 3D dan tiga halamannya: `index.html` (utama, hanya di web), `tentang.html`, dan `belajar.html` (pilih bahasa dan cadangan; aplikasi Android mulai dari sini) |
| `src/bersama` | yang dipakai semua ruang: tombol pulang, cadangan, warna bilah HP, mode tanpa internet |
| `api/`, `server/` | Tanya kambing: pintu masuknya di Vercel, dan petunjuk, saringan, serta batas pakainya |
| `mandarin/`, `jerman/` | satu ruang bahasa: `index.html`, `src`, `materi`, `alat`, `tes`, `docs` |
| `public/<bahasa>` | data, audio, dan huruf yang disajikan apa adanya |
| `alat/` | APK, gambar pratinjau link, mode tanpa internet, dan pembuat gunung 3D (`alat/gunung`) |
| `tes/` | tes aplikasi gabungan dan penjalan semua tes |
| `lisensi/` | teks lisensi dan pembagiannya |

Tiap bahasa punya halaman HTML sendiri, jadi CSS, huruf, dan keadaannya tidak bercampur.

## Gunung 3D

Satu layar satu topik, tanpa gulir. Tiap layar adalah satu *stasiun* di gunung: tempat berdiri kambing, sudut kamera, dan warna langitnya ada di `src/gunung/stasiun.json`, yang dibaca web dan Blender. Tulisannya di `src/gunung/Situs.tsx`, geraknya di `src/gunung/dunia.ts` (three.js).

Bentuk, warna, cahaya, dan gerakan kambingnya dibuat dengan skrip Blender, dan hasilnya disimpan di `src/gunung/aset`, jadi build biasa tidak memerlukan Blender. Setelah mengubah pijakan atau bentuknya:

```bash
bash alat/gunung/bangun.sh contoh    # gambar tiap layar di HP dan laptop, tanpa mengubah aset
bash alat/gunung/bangun.sh           # bangun ulang semua aset (perlu GPU supaya cepat)
```

Embikan dan bunyi pijakannya dibuat `python3 alat/gunung/suara.py` dan diputar `src/gunung/suara.ts`. Bahan tiap pijakan (`bahan` di `stasiun.json`) menentukan bunyinya. Browser baru mengizinkan suara setelah halamannya diklik atau disentuh.

Perangkat tanpa WebGL melihat gambar diam `diam.webp`, dan yang meminta gerakan dikurangi melihat gunungnya tanpa animasi.

## Tanya kambing

Chatbot di kedua ruang: menjawab soal bahasa ruang itu saja (Jerman di Baukasten, Mandarin di Empat Nada) dan aplikasi ini, menyesuaikan kedalamannya dengan level, dan memerankan lawan bicara di enam adegan latihan ngobrol. Jawabannya dari DeepSeek (`deepseek-flash`). Kodenya:

- `server/petunjuk.mjs`: petunjuk untuk model. Yang boleh, yang ditolak, gaya menjawab, dan adegannya.
- `server/kambing.mjs`: memeriksa permintaan, menghitung batas, memanggil model, dan menyaring jawabannya sebelum sampai ke layar. Yang diingat sampai enam tanya jawab terakhir. Riwayat itu ditandatangani server, jadi jawaban palsu tidak bisa disisipkan.
- `server/hitung.mjs`: penghitung batas, di memori server saja. Tidak ada database.
- `alat/discord.mjs`: menyiapkan server Discord komunitas lewat bot, termasuk channel tempat laporan jawaban masuk.
- `src/bersama/tanya.ts` dan `Obrolan.tsx`: layar obrolannya. Obrolan disimpan di perangkat pemakai, terpisah per ruang, adegan, dan kata yang dibahas. Rupanya diatur `tanya.css` di tiap ruang.

**Key hanya ada di server.** Di komputer sendiri dibaca dari `~/.config/polikambing/kambing.env` (`DEEPSEEK_API_KEY=...`), di Vercel dari pengaturan proyeknya. Jangan menaruhnya di repo atau di kode aplikasi.

```bash
npm run dev                          # sudah termasuk Tanya kambing
node alat/kambing.mjs                # servernya saja, untuk emulator (npm run emulator)
node tes/kambing.mjs                 # tes server dengan model tiruan, tanpa key
node alat/uji-kambing.mjs --kali 3   # pertanyaan wajar dan serangan ke model sungguhan (memakai key)
node alat/laporan.mjs                # laporan dari komputer ini; yang dari aplikasi tayang masuk ke Discord
```

Jalankan `uji-kambing.mjs` setiap kali petunjuk atau modelnya diubah.

| Variabel di Vercel | Isi |
|---|---|
| `DEEPSEEK_API_KEY` | key DeepSeek |
| `KAMBING_RAHASIA` | teks acak untuk tanda tangan riwayat dan nomor samaran |
| `DISCORD_LAPORAN` | alamat webhook channel laporan, dibuat oleh `node alat/discord.mjs pasang`. Rahasia. Tanpa ini laporan ditolak dengan pesan |
| `KAMBING_ORANG`, `KAMBING_JARINGAN`, `KAMBING_SEMUA` | batas sehari per perangkat (20), per jaringan (100), dan untuk semua orang (300); boleh kosong. Aplikasinya juga menghitung 20 sehari sendiri (`JATAH` di `src/bersama/tanya.ts`) |
| `KAMBING_MATI` | isi `1` untuk menutup kambingnya sementara |

## Menambah bahasa

1. Buat folder bahasanya, misalnya `prancis/`, dengan `index.html` dan `src/main.tsx`. Panggil `masuk('prancis')` dari `src/bersama/halaman.ts` sebelum menggambar, dan pasang komponen `Pulang` di layar utamanya.
2. Pasang `<link rel="manifest" href="/manifest.webmanifest">` di `index.html` itu.
3. Buat `prancis/src/ringkas.ts` yang mengekspor `KUNCI`, `ringkas`, dan `sah`, tanpa mengimpor aplikasinya. Pilih `KUNCI` sekali untuk selamanya: kalau diganti, progres pengguna hilang. Awali kunci lain dengan nama yang sama supaya tidak bentrok.
4. Tambahkan satu entri di `src/bahasa.ts`. Beranda, halaman pilih bahasa, dan cadangan membacanya dari sana.
5. Beri bahannya warna di `src/gunung/gunung.css` (kelas `k-` + `id` untuk tombol dan kartu, `s-` + `id` untuk langit). Tambahkan stasiun bernama `id` itu di `src/gunung/stasiun.json` dan monumennya di `alat/gunung/gunung.py`, lalu jalankan `bangun.sh`. Tanpa stasiun, kartunya tetap muncul dan kambingnya menunggu di kaki gunung.
6. Daftarkan halamannya di `vite.config.ts` dan folder kodenya di `tsconfig.json`.
7. Taruh data dan audio di `public/prancis/`. Tautan antarhalaman harus menyebut `index.html`, karena aplikasi Android tidak mengenal alamat folder.
8. Taruh tesnya di `prancis/tes/*.mjs`. `npm run tes` menemukannya sendiri. Tambahkan nama grupnya di `.github/workflows/cek.yml`, dan bahasanya di `tes/gabungan.mjs`.
9. Catat sumber materi dan lisensinya di `lisensi/README.md` dan `lisensi/susun.mjs`.

## Tes

```bash
npx playwright install chromium    # sekali
npm run tes                        # semuanya
npm run tes -- --daftar            # nama grup dan tesnya
npm run tes -- gabungan            # satu grup, atau satu tes
npm run tes -- --proses 2          # kalau komputernya berat
```

Hasil rincinya ada di `tes/hasil/`. GitHub Actions menjalankan tes yang sama di setiap pull request dan setiap perubahan di `main`.

## Situs web

`vercel.json` sudah berisi pengaturannya untuk Vercel. Hosting statis lain juga bisa, asal alamat `/mandarin` dialihkan ke `/mandarin/`.

**Tanpa internet.** Setelah dibuka sekali, halaman dan hurufnya tersimpan di browser (sekitar 3,5 MB, termasuk gunung 3D-nya). Materi dan audio tersimpan setelah pernah dipakai, jadi tidak ada unduhan puluhan MB di awal. Kodenya di `public/sw.js`, dan `alat/luring.mjs` mencap setiap build supaya berkas dari dua rilis tidak pernah bercampur. Rilis baru menggantikan yang lama setelah semua tab ditutup. Tidak berlaku saat `npm run dev` dan di aplikasi Android, yang semua berkasnya sudah ada di HP.

**Audio di git.** Sekitar 130 MB, dan sengaja tetap di git: berkasnya jarang berubah, build tidak bergantung pada tempat lain, dan aplikasi Android memang membawanya. Kerugiannya, setiap rekaman ulang menambah besar riwayat repo. Git LFS menghindarinya, tetapi punya kuota unduhan bulanan yang terpakai oleh setiap build. Tinjau lagi kalau riwayat repo mendekati 1 GB atau bahasa ketiga ikut membawa audio.

**Pratinjau link.** `node alat/pratinjau.mjs` membuat ulang `public/pratinjau-2.jpg` dan gambar untuk Play Store dari render di `alat/gunung`. WhatsApp dan X menyimpan gambar menurut alamatnya, jadi naikkan angka di namanya (juga di `og:image`) setiap kali gambarnya berubah. Kalau alamat web berubah, ganti `canonical`, `og:url`, dan `og:image` di `index.html`, `tentang.html`, `belajar.html`, dan `index.html` tiap bahasa; semuanya harus alamat lengkap.

## Aplikasi Android

```bash
npm run apk              # build web + bungkus jadi polikambing-<versi>.apk
npm run apk -- pasang    # sama, lalu pasang ke HP yang tersambung USB
npm run emulator         # APK terpisah untuk emulator; Tanya kambing memanggil server di komputer ini
```

Situs yang sama, dibungkus dengan [Capacitor](https://capacitorjs.com). Perlu Android Studio (SDK dan JDK 21). APK ini untuk mencoba di HP sendiri; Play Store meminta AAB yang ditandatangani dengan kunci rilis.

- **Folder `android/`, APK, dan AAB sengaja tidak masuk git.** Ikon, izin, kunci potret, dan pengaturan Gradle ada di sana, jadi simpan cadangannya sendiri.
- Nomor versi diatur di `package.json` saja, dan harus naik di setiap rilis. Angka kedua dan ketiga paling besar 99.
- Jangan ubah `appId` di `capacitor.config.json` setelah aplikasi terbit: Play Store menganggapnya aplikasi lain. Menambah `hostname` atau `androidScheme` di sana menghapus progres pengguna.

## Lisensi

Kode: [MIT](LICENSE). Materi, audio, dan huruf mengikuti sumbernya masing-masing; pembagiannya ada di [`lisensi/README.md`](lisensi/README.md). **Penjelasan pola kalimat Mandarin tidak boleh dipakai komersial**, jadi aplikasi ini tidak boleh diberi iklan atau dijual selama bagian itu masih ada.

Kebijakan privasi: [`privasi.html`](privasi.html).
