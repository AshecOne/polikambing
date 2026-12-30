# Sumber materi ruang Mandarin (Empat Nada)

Polikambing gratis dan nonkomersial. Daftar ini juga tampil di dalam aplikasi: Mandarin, Rapor, Sumber.

| Materi | Sumber | Lisensi |
|---|---|---|
| 5.400 kata, level, pinyin, kelas kata, level pola | Silabus HSK 3.0 (November 2025), [chinesetest.cn](https://www.chinesetest.cn/); salinan digital [harukicoder/hsk30](https://github.com/harukicoder/hsk30) | MIT (salinan digital) |
| Definisi kata (dasar arti Indonesia), rujukan catatan Sisip | [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) lewat [cedict-json](https://github.com/matt-tingen/cedict-json) | CC BY-SA 4.0 |
| 1.290 kalimat Mandarin, 1.127 di antaranya dengan pasangan Indonesia dari Tatoeba | [Tatoeba](https://tatoeba.org/); id kalimat dan nama kontributor di `mandarin/materi/tatoeba.json`, tampil di halaman Sumber lewat `public/mandarin/data/kontributor.json` | CC BY 2.0 FR |
| 4.147 kalimat berjenjang + audio sintetis (CosyVoice2) | [no7z/hsk-sentences-audio](https://github.com/no7z/hsk-sentences-audio) | CC BY-SA 4.0 |
| Rekaman 4.477 kata dan suku kata | [Audio-CMN](https://github.com/hugolpz/audio-cmn/) (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez | CC BY-SA 4.0 |
| Rekaman 17 kata yang tidak ada di Audio-CMN | [Lingua Libre](https://lingualibre.org/) lewat Wikimedia Commons, oleh Luilui6666, CanonNi, dan Jouketou; berkas, perekam, dan lisensi tiap rekaman di `mandarin/materi/rekaman-wiki.json`, tampil di halaman Sumber | CC BY-SA 4.0; CanonNi CC0 |
| 136 pola dan contohnya: 96 menurut GF0025-2021, 40 (nomor `25-xx`) menurut daftar tata bahasa [silabus HSK 2025](https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf) | [GF0025-2021](http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/W020210329527301787356.pdf); salinan digital di hsk-sentences-audio. Contoh tambahan dari hsk-sentences-audio dan Tatoeba disebut di `sumber` tiap pola, bersama nama penulis Tatoeba-nya | Dokumen negara |
| Rujukan utama penjelasan dan catatan pola | [Chinese Grammar Wiki](https://resources.allsetlearning.com/chinese/grammar/) (ditulis ulang) | CC BY-NC-SA 3.0, hanya nonkomersial |
| Rujukan pola lain (dirujuk, isinya tidak disalin) | [Mandarin Temple](https://mandarintemple.com/chinese-grammar/hsk-6/x-lai-x-qu-doushi), [Laoshi](https://laoshi.io/grammar/en/653/), [Universitas Oxford, CTCFL](https://www.ctcfl.ox.ac.uk/materials_grammar-exercises_bei2), [Wiktionary](https://en.wiktionary.org/wiki/%E5%9C%A8) | Wiktionary CC BY-SA 4.0; yang lain hanya ditautkan |
| Kesalahan khas pelajar Indonesia (dirujuk) | [Trihardini 2015](https://journal.binus.ac.id/index.php/Lingua/article/view/755) (kata bantu bilangan), [Go 2014](https://journal.binus.ac.id/index.php/humaniora/article/view/3250) (urutan kata), [Nahnu & Marsuki 2026](https://journal.unnes.ac.id/journals/longdaxiaokan/article/view/49013) (letak kata tanya) | Artikel penelitian |
| 47 bacaan | [HSK 3.0 Graded Reader Corpus](https://github.com/harukicoder/hsk30/tree/main/corpus), Alvaro Serrano (disusun dengan bantuan model bahasa, disunting penulisnya) | CC BY 4.0 |
| Suara sintetis untuk percakapan di Tes, serta kata, bacaan, contoh pola, dan kalimat yang tidak punya rekaman (paket `x*`) | [Kokoro-82M v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) (hexgrad), data suara Mandarin dari LongMaoData; dibuat `mandarin/alat/suara_sintetis.py` dari pinyin, diperiksa komputer, belum diperiksa penutur asli | Apache 2.0 |
| 175 gambar di soal bergambar Tes HSK 1 sampai 3 | [OpenMoji](https://openmoji.org/) 17, garis hitam, dirapikan dan dipotong | CC BY-SA 4.0 |
| Goresan 1.940 aksara | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) / hanzi-writer-data | Arphic Public License |
| Uraian komponen | Make Me a Hanzi `dictionary.txt` | LGPL 3+ |
| Mesin goresan | [Hanzi Writer](https://hanziwriter.org/) | MIT |
| Jadwal ulang | [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | MIT |
| Huruf | [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) 1.311, [Onest](https://fonts.google.com/specimen/Onest) | SIL OFL 1.1 |
| Struktur tes | Halaman level di [chinesetest.cn](https://www.chinesetest.cn/HSK/1). Berapa kali rekaman diputar disimpulkan dari rekaman contoh ujian resminya (HSK3.0.zip di chinesetest.cn, Juli 2026), karena aturan tertulisnya tidak ditemukan. Porsi percakapan di Mendengar juga dilihat dari contoh itu | Hanya formatnya; soal dan rekaman resmi tidak dipakai dan tidak disertakan |

Rujukan pola mendukung aturan bahasa Mandarinnya. Perbandingan dengan bahasa Indonesia umumnya disusun untuk aplikasi ini. Tiap catatan pola menyimpan asalnya di `awasDari`; yang tanpa rujukan bertanda "catatan penyusun". Rinciannya di [docs/pemeriksaan-teks.md](docs/pemeriksaan-teks.md).

## Yang disusun atau diubah dengan bantuan AI

Semua yang ada di bagian ini belum diperiksa penutur asli.

- **Terjemahan Indonesia** untuk arti kata, kalimat berjenjang, pola, dan bacaan. Pada Desember 2026 ditambahkan 2.216 terjemahan kalimat hsk-sentences-audio dan 163 terjemahan kalimat Tatoeba yang belum punya pasangan Indonesia (`"kind": "ai"`, tanpa `ind_id`) (Claude), supaya lebih banyak kata punya kalimat contoh. Penerjemahnya melihat teks Mandarin; kalimat yang terasa janggal tidak dipakai dan ditandai `x` di `mandarin/materi/kalimat.tsv`.
- **82 kalimat contoh** (`kalimat-susun.tsv`): ditulis AI (Claude), hanya untuk kata yang tidak punya kalimat di hsk-sentences-audio maupun Tatoeba. Tiap kalimat hanya menjadi contoh untuk katanya sendiri (`"s": "sus"` di data).
- **143 percakapan dan 32 monolog** di bagian Mendengar pada Tes (`dialog.json`): isinya, pertanyaannya, pilihan jawabannya, dan terjemahan Indonesianya ditulis AI (Claude). Kosakatanya diperiksa `bangun_data.py`: hanya kata dari level itu atau di bawahnya, nama orang dan kota, dan bilangan. Suaranya sintetis (Kokoro-82M).
- **Glosarium** (`glosarium.tsv`): arti singkat untuk potongan kata di luar silabus.
- **Penggalan kata dan pinyin** kalimat Tatoeba dan contoh pola: dihitung `bangun_data.py` dengan jieba dan pypinyin, dengan pembetulan untuk aksara berbunyi ganda. Puluhan penggalan bawaan hsk-sentences-audio dibetulkan atau dipecah menjadi kata silabus (`RAPI`).
- **Terjemahan Tatoeba**: 165 disunting (`"disunting": true`). Kalimat Mandarinnya tidak pernah diubah.
- **Kalimat Tatoeba yang dibuang**: 56, dengan alasannya di `"buang"`. Sebabnya: tidak baku, kosakata Taiwan, terjemahan tidak setara, atau penuh nama Jepang. Penilaiannya oleh AI yang membaca keenam level, bukan oleh penutur asli.
- **Soal pemahaman bacaan** dan **penjelasan pola**.
- **Halaman-halaman pola** (`materi/urai-pola/`): penguraian satu contoh per bagian, catatan tiap contoh, dan pasangan kalimat salah dan benar ditulis AI (Claude) dari `inti`, `awas`, dan contoh yang sudah ada, lalu diperiksa AI lain. Belum diperiksa penutur asli. Bentuknya diperiksa `bangun_data.py urai`.
- **Audio** dipotong, disamakan kerasnya, dan dipaketkan ulang.

Materi turunan dari sumber CC BY-SA di `public/mandarin/data`, `public/mandarin/audio`, dan `mandarin/materi` dibagikan dengan lisensi yang sama.

## Membangun ulang

```
mandarin/alat/ambil_sumber.sh                              # unduh sumber mentah ke sumber/ (di luar git), pada versi yang tetap
sumber/.venv/bin/python mandarin/alat/bangun_data.py       # audio, data, goresan, font; boleh pilih salah satu
node mandarin/tes/data.mjs                                 # periksa hasilnya, tanpa jaringan
```

- Setelah menyunting `mandarin/materi/`: cukup `bangun_data.py data`. Kalau ada aksara baru: `bangun_data.py font`.
- Menambah kalimat contoh: `sumber/.venv/bin/python mandarin/alat/pilih_kalimat.py 6 14 > calon.tsv` memilih kalimat pendek untuk kata yang belum punya contoh. Terjemahkan, tambahkan ke `kalimat.tsv` dan `kalimat-pilihan.json`, jalankan `ambil_sumber.sh` lagi untuk audionya, lalu `bangun_data.py audio data font`.
- Kalimat yang disusun sendiri ditulis di `kalimat-susun.tsv`, lalu `bangun_data.py data font goresan`, `suara_sintetis.py kalimat`, dan `bangun_data.py data` sekali lagi.
- Percakapan di Tes ditulis di `dialog.json`, lalu `bangun_data.py data font`, `suara_sintetis.py`, dan `bangun_data.py data` sekali lagi. Yang salah satu barisnya belum bersuara tidak keluar di Tes.
- Rekaman Lingua Libre ada di paket `ll-*`. Commons hanya melayani beberapa belas berkas per sepuluh menit, jadi berkas mentahnya hanya diunduh dengan `REKAMAN=1 mandarin/alat/ambil_sumber.sh`. Tanpa itu paket yang ada dipertahankan. Commons masih punya rekaman untuk sekitar 125 kata HSK 3 sampai 6 lain yang belum bersuara (cari `LL-Q9192 (cmn)`).
- Rekaman relawan dipilih dari kontur nadanya yang dihitung komputer, belum didengarkan penutur asli. Satu dilewati (打电话) karena nadanya tidak jelas.
- Paket audio yang tidak berubah dipakai lagi apa adanya. `ULANG=1` merakit semuanya dari awal.
- Kata yang tulisan dan bacaannya sama tetapi artinya beda dipilihkan contohnya di `contoh-khusus.tsv`.
