# Empat Nada

Ruang Mandarin di [Polikambing](../README.md): belajar Mandarin HSK 1–6 untuk penutur bahasa Indonesia, dimainkan di atas buku kotak (田字格) dengan pulpen empat warna. *Em-pat-Na-da*: empat suku kata, empat nada.

| Tinta | Bagian | Isi |
|---|---|---|
| Biru | **Belajar** | Per level atau seluruh buku: 5.400 kata dalam bab bertema, 136 pola kalimat, 47 bacaan |
| Hijau | **Main** | Tujuh permainan, satu keterampilan masing-masing |
| Hitam | **Ulang** | Kata yang hampir terlupa, dengan jadwal terpisah (FSRS) untuk arti, bunyi, dan tulisannya |
| Merah | **Tes** | Tes kilat, tes seukuran HSK 3.0 dengan soal percakapan, dan tes penempatan |

Permainannya: Garis Nada (mendengar nada), Embus (membedakan b dan p, z dan zh), Jalur (susunan kalimat), Lima Sebaris (arti kata), Sisip (kata kecil), Tulis (menulis dari ingatan), Rakit (bagian hanzi), Dikte (bunyi ke hanzi).

Tiap permainan diperagakan tanpa kata-kata saat pertama kali dibuka; sesudah itu tombol kambing membukanya lagi. Di Belajar, bagian berikutnya terkunci sampai yang sekarang selesai, atau sampai lulus tes singkat untuk lompat ke sana.

Buku yang masih kosong bertanya dulu: mulai dari nol, atau tes penempatan. Level di atasnya bisa dilihat, tetapi baru bisa dimulai setelah level sebelumnya selesai, tesnya lulus (60%), atau disarankan tes penempatan (`atur.buka` di simpanan). Simpanan dari sebelum aturan ini tetap membuka level yang sudah punya minimal lima kata yang dipelajari.

Menjalankan, membangun APK, dan tes: lihat [README utama](../README.md). Perintah di bawah dijalankan dari folder utama repo.

## Struktur

- `src/inti` data, penyimpanan dan jadwal ulang, audio, pembuat soal, tes penempatan
- `src/ui` komponen dasar: petak, pulpen, tanda pena, lembar hasil, panggung peragaan (`Peraga.tsx`)
- `src/halaman` Belajar, Main, Ulang, Tes, Rapor, Sumber
- `src/permainan/<id>` tiap permainan berdiri sendiri, dengan peragaannya di `contoh.tsx`; daftarnya di `daftar.ts`
- `materi` terjemahan Indonesia dan pilihan materi, bisa disunting
- `alat` pengunduh sumber, pemilih kalimat, dan perakit data
- `tes` pemeriksaan data dan robot yang memainkan aplikasinya
- `docs` catatan pemeriksaan teks dan pola yang belum masuk

Kode yang hanya berlaku di Android ada di `src/inti/android.ts`. Kata dan kalimat tanpa rekaman dibacakan oleh suara Mandarin milik HP; kalau HP tidak punya, aplikasi memberi tahu cara memasangnya.

Layar yang bisa ditutup memanggil `useKembali` dari `src/inti/kembali.ts`, supaya tombol kembali di HP dan di browser menutup layar itu dulu.

## Cara kemajuan dihitung

- **Belum**: belum dikenalkan di Belajar. Menebak di permainan tidak menghitungnya, kecuali artinya sudah lulus langkah hafalan pertama.
- **Dihafal**: sudah dikenalkan, atau dijawab tepat di tes lompat.
- **Kuat** (warna pekat): kemungkinan besar (90%) masih ingat artinya 14 hari setelah ulangan terakhir. Kalau selalu tepat dan tepat waktu, perlu sekitar dua minggu dan empat jawaban. Warnanya turun lagi saat peluang ingatnya di bawah 80%, sekitar 46 hari tanpa ulangan untuk kata yang baru saja kuat.
- **Sesi Ulang**: paling banyak 20 kata sekali jalan. Yang meleset ditanya sekali lagi di akhir sesi, paling banyak 8 kata; ulangan ini tidak dihitung di nilai. Jadwal per hari ada di halamannya sendiri (`src/halaman/Jadwal.tsx`).

Aturannya ada di `tinta` dan `kuatKah` (`src/inti/simpan.ts`). Di simpanan, `bab` bernilai 1 untuk bagian yang selesai dan 2 untuk yang dilewati lewat tes lompat.

## Mengubah materi

```bash
mandarin/alat/ambil_sumber.sh                                    # sekali: unduh sumber mentah ke sumber/, sekitar 250 MB
sumber/.venv/bin/python mandarin/alat/bangun_data.py urai        # periksa isi halaman pola (materi/urai-pola), tanpa menulis
sumber/.venv/bin/python mandarin/alat/bangun_data.py data        # setelah menyunting arti, terjemahan, atau halaman pola
sumber/.venv/bin/python mandarin/alat/bangun_data.py             # semuanya: audio, data, goresan, huruf
node mandarin/tes/data.mjs                                       # periksa hasilnya
```

Sunting berkas di `mandarin/materi/`, jangan di `public/mandarin/`, karena isinya ditimpa perakit data. Kalau hanzi baru ditambahkan, jalankan juga `font` dan `goresan`.

Pola, percakapan di Tes (`dialog.json`), dan kalimat baru perlu suara. Kumpulkan dulu semua teksnya, lalu buat suaranya sekali jalan (perlu GPU):

```bash
sumber/m-suara/venv/bin/python mandarin/alat/suara_sintetis.py pola dialog kalimat
sumber/.venv/bin/python mandarin/alat/bangun_data.py data        # sekali lagi, supaya suaranya terpasang
```

Yang gagal dicoba lagi dengan semua suara lain memakai `--ulang-gagal`. Batas pemeriksaannya tetap sama. Kata yang tetap gagal memakai suara perangkat; saat ini ada 20, daftarnya di [docs/pemeriksaan-teks.md](docs/pemeriksaan-teks.md).

## Sumber dan lisensi materi

Materi dikumpulkan dari sumber terbuka, daftar lengkapnya ada di [SUMBER.md](SUMBER.md) dan di dalam aplikasi (Rapor → Sumber). Pembagian lisensinya di [lisensi/README.md](../lisensi/README.md). Terjemahan Indonesia dibantu AI dan belum diperiksa penutur asli; catatannya di [docs/pemeriksaan-teks.md](docs/pemeriksaan-teks.md). Tes di sini bukan soal resmi HSK.
