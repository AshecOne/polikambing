# Empat Nada

Ruang Mandarin di [Polikambing](../README.md): belajar Mandarin HSK 1–6 untuk penutur bahasa Indonesia, dimainkan di atas buku kotak (田字格) dengan pulpen empat warna. *Em-pat-Na-da*: empat suku kata, empat nada.

| Tinta | Bagian | Isi |
|---|---|---|
| Biru | **Belajar** | Per level atau seluruh buku: 5.400 kata dalam bab bertema, 96 pola kalimat, 47 bacaan |
| Hijau | **Main** | Tujuh permainan, satu keterampilan masing-masing |
| Hitam | **Ulang** | Kata yang hampir terlupa, dengan jadwal terpisah (FSRS) untuk arti, bunyi, dan tulisannya |
| Merah | **Tes** | Tes kilat, tes seukuran HSK 3.0, dan tes penempatan |

Permainannya: Garis Nada (mendengar nada), Jalur (susunan kalimat), Lima Sebaris (arti kata), Sisip (kata kecil), Tulis (menulis dari ingatan), Rakit (bagian hanzi), Dikte (bunyi ke hanzi).

Menjalankan, membangun APK, dan tes: lihat [README utama](../README.md). Perintah di bawah dijalankan dari folder utama repo.

## Struktur

- `src/inti` data, penyimpanan dan jadwal ulang, audio, pembuat soal, tes penempatan
- `src/ui` komponen dasar: petak, pulpen, tanda pena, lembar hasil
- `src/halaman` Belajar, Main, Ulang, Tes, Rapor, Sumber
- `src/permainan/<id>` tiap permainan berdiri sendiri; daftarnya di `daftar.ts`
- `materi` terjemahan Indonesia dan pilihan materi, bisa disunting
- `alat` pengunduh sumber, pemilih kalimat, dan perakit data
- `tes` pemeriksaan data dan robot yang memainkan aplikasinya
- `docs` catatan pemeriksaan teks dan pola yang belum masuk

Kode yang hanya berlaku di Android ada di `src/inti/android.ts`. Kata dan kalimat tanpa rekaman dibacakan oleh suara Mandarin milik HP; kalau HP tidak punya, aplikasi memberi tahu cara memasangnya.

## Mengubah materi

```bash
mandarin/alat/ambil_sumber.sh                                    # sekali: unduh sumber mentah ke sumber/, sekitar 250 MB
sumber/.venv/bin/python mandarin/alat/bangun_data.py data        # setelah menyunting arti atau terjemahan
sumber/.venv/bin/python mandarin/alat/bangun_data.py             # semuanya: audio, data, goresan, huruf
node mandarin/tes/data.mjs                                       # periksa hasilnya
```

Sunting berkas di `mandarin/materi/`, jangan di `public/mandarin/`, karena isinya ditimpa perakit data. Kalau hanzi baru ditambahkan, jalankan juga `font` dan `goresan`.

## Sumber dan lisensi materi

Materi dikumpulkan dari sumber terbuka, daftar lengkapnya ada di [SUMBER.md](SUMBER.md) dan di dalam aplikasi (Rapor → Sumber). Pembagian lisensinya di [lisensi/README.md](../lisensi/README.md). Terjemahan Indonesia dibantu AI dan belum diperiksa penutur asli; catatannya di [docs/pemeriksaan-teks.md](docs/pemeriksaan-teks.md). Tes di sini bukan soal resmi HSK.
