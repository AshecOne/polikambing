# Panduan penulis materi

Dokumen ini untuk siapa pun yang mengubah materi Jerman (**Baukasten**, bagian bahasa Jerman di Polikambing) untuk penutur Indonesia. Pemilik proyek meminta: **materi dikumpulkan dari internet dan ada referensinya, bukan karangan kita.** Jadi kalimat Jerman harus berasal dari sumber terbuka, dan `jerman/alat/verify.py` mencocokkannya ke sumber.

## Mengubah materi
Semua perintah dijalankan dari akar repo. Berkas unduhan masuk ke `.korpus/` (di-gitignore, ±1,5 GB) dan boleh dihapus kapan saja.

1. **Siapkan alatnya, sekali saja.** `bash jerman/alat/siapkan.sh korpus` mengunduh Tatoeba dan Wiktionary, lalu menyusunnya menjadi `.korpus/corpus.db` (sekitar 2 menit dengan internet cepat). Perlu `bash`, `curl`, `bzip2`, dan `python3`.
2. **Cari kalimatnya.** `python3 jerman/alat/corpus/c.py` tanpa argumen menampilkan bantuan. Contoh: `python3 jerman/alat/corpus/c.py s "Bahnhof" -l A1 -u 0 -n 4-8 -k 20` mencari kalimat 4 sampai 8 kata yang semua katanya diperkirakan setingkat A1.
3. **Ubah berkasnya** di `jerman/materi/`. Bentuk datanya ada di `jerman/src/lib/types.ts`, aturan isinya di bawah.
4. **Periksa.** `python3 jerman/alat/verify.py a1`, atau `python3 jerman/alat/verify.py a1 a1-3` untuk satu unit. Harus `0 gagal`. Setelah menambah soal gudang rakit, jalankan juga dengan `--pengecoh` dan pastikan kata lain yang bisa dirangkai artinya jelas berbeda.
5. **Rekam suaranya** bila ada kalimat Jerman yang berubah. Sekali saja: `bash jerman/alat/siapkan.sh suara` (perlu `ffmpeg`). Lalu `.korpus/venv/bin/python jerman/alat/audio.py a1-3`. Hanya unit yang berubah yang direkam ulang. Dengarkan kalimat yang dicetak sebagai `kurang jelas`. Kata yang tekanan atau bunyinya salah dibetulkan di `jerman/alat/ucapan.json`; penulisan bunyinya bisa dicontoh dari kolom IPA di Wiktionary. Terakhir `python3 jerman/alat/audio.py --cek`: tiap kalimat yang diucapkan aplikasi harus punya potongan suara.
6. **Kemas.** `node jerman/alat/index.mjs` menulis ulang `public/jerman/pack/`.
7. **Coba.** `npm run dev`, lalu buka `/jerman/index.html`. Robot penguji: lihat `jerman/README.md`.

Tokoh baru di obrolan perlu didaftarkan di `PRIA` atau `WANITA` di `jerman/alat/audio.py` supaya mendapat suara yang cocok. Bila keterangan atau kunci soal diubah karena keliru, catat di `jerman/docs/pemeriksaan-materi.md`.

## Berkas
Semuanya di `jerman/materi/`:
- `<level>-<n>.json` untuk n = 1..8 (skema persis: `jerman/src/lib/types.ts` → `Unit`)
- `<level>-tes.json` (skema `Exam`)
- `src-<level>.json`: `{ "kunci": {"title","url","lic","by"} }` untuk semua `ref:kunci` yang dipakai
- `suara/<level>-<n>.json`: peta waktu suara, dibuat oleh `audio.py`; jangan disunting

Silabus 8 unit, tema, tata bahasa, dan format ujian: `jerman/docs/riset-ujian-dan-silabus.md` (baca hanya baris levelmu). Kesalahan khas Indonesia: `jerman/docs/riset-kesalahan-pelajar-indonesia.md`. Pakai untuk `trap`, `fehler`, dan pengecoh.

## Sumber yang boleh disalin
| Untuk | Sumber | `src` |
|---|---|---|
| Kalimat | Tatoeba (penutur asli saja) lewat `c.py s ...` | `tatoeba:ID` |
| Kata, artikel, jamak | Wiktionary lewat `c.py w Kata` | `wikt:Lemma` |
| Teks baca A2–B1 | Klexikon (CC BY-SA 4.0) | `ref:...` |
| Teks baca B1–C2 | Wikipedia, Wikivoyage, Wikibooks (CC BY-SA 4.0), Wikinews (CC BY 2.5), Wikisource domain publik, teks undang-undang di gesetze-im-internet.de (karya resmi) | `ref:...` |
| Dialog/teks A1–A2 | Wikibooks German (CC BY-SA 4.0), COERLL Grimm Grammar (CC BY 4.0), atau dirangkai dari kalimat Tatoeba (tiap `turn` punya `src`) | |
| Tata bahasa | Rujuk (jangan salin) halaman yang benar-benar kamu buka: Grimm Grammar, grammis.ids-mannheim.de, DW Learn German, Wikibooks | `ref:...` di `rule.refs` |

**Tidak boleh disalin:** Goethe-Institut (termasuk daftar katanya, juga yang ada di DWDS), telc, DW, Schubert/Erkundungen, Hueber, Deutsch im Blick. Boleh jadi rujukan tautan saja.

`c.py` di tabel ini berarti `python3 jerman/alat/corpus/c.py`. Filter `-l A1 -u 0` memberi kalimat yang semua katanya diperkirakan sampai level itu. Perkiraannya dihitung sendiri oleh `build_sent.py` dari kata yang sudah diajarkan di `jerman/materi` dan seberapa sering kata itu muncul di Tatoeba. Daftar kata ujian (Goethe, telc) tidak dipakai, karena hak ciptanya milik penerbitnya. Kalimat yang muncul hanya dari penutur asli Jerman di Tatoeba.

`src: "app"` hanya untuk bagian yang memang harus ditulis sendiri: contoh jawaban menulis, kalimat penghubung dialog, soal tentang teks, pengecoh, arti harfiah. Aplikasi menampilkannya jujur sebagai "disusun untuk aplikasi ini". Usahakan sesedikit mungkin.

## Isi per unit
- `words`: **tepat 16**, unik di seluruh level, kata sehari-hari yang menjadi inti temanya. Sekitar 9–11 kata benda dengan campuran der/die/das (jangan menumpuk satu gender), 3–4 verba (infinitif), sisanya `x`. Kata benda `de` tanpa artikel; `k` = m/f/n (`p` hanya bila memang selalu jamak); `pl` bentuk jamak lengkap ("Häuser") atau "—".
- `rule`: jelaskan dalam bahasa Indonesia sehari-hari, 2–4 langkah pendek, seperti kakak kelas yang sabar. Tiga contoh `show`; `hi` = potongan persis dari `de` yang disorot. `table` bila membantu (maks 5 baris × 4 kolom). `trap` = satu kesalahan khas Indonesia, konkret dengan salah → benar.
- `aturan/<level>.json`: aturan tampil satu halaman per langkah `say`. `pasang` menentukan contoh `show` atau tabel yang menemani tiap langkah (masing-masing tepat sekali), dan `kasus` adalah pasangan salah dan benar dari `trap` untuk halaman "Hati-hati". Periksa dengan `node jerman/alat/index.mjs cek`.
- Jumlah soal di bawah ini paling sedikit untuk satu ronde. Kolamnya boleh lebih besar (sekarang kira-kira dua kali ronde di semua level: `satz` 14, `endung` 14, `hoeren` 10, `fehler` 12, `werk` 12); aplikasi mendahulukan soal yang belum pernah muncul.
- `satz` 7: 4–8 potongan, satu unsur kalimat = satu potongan ("am Montag" satu potongan). Huruf kecil kecuali kata benda/nama/Sie (aplikasi yang membesarkan awal kalimat). `k`: verba berkonjugasi & bagian verba lain `v`; frasa benda memakai gender bendanya; lainnya `x`. Koma menempel pada potongan sebelumnya. `orders`: semua urutan yang benar secara wajar; minimal 4 dari 7 punya urutan kedua dengan potongan pertama yang berbeda (untuk putaran "bangun ulang").
- `endung` 7: 1–2 slot per kalimat, 3–4 pilihan, fokus tata bahasa unit. `why` satu kalimat Indonesia yang menyebut alasan.
- `hoeren` 5: 4–10 kata. `extra` 2–3 kata pengecoh yang bunyinya mirip (schon/schön, Bruder/Brüder).
- `gespraech`: 8–10 giliran, giliran pemain (`who:"du"`) 4–5. Dua giliran pemain diberi `pick` (tepat 2 jawaban keliru; `why` = reaksi lawan bicara/kenapa janggal, paling sedikit satu soal du/Sie, nada, atau maksud, bukan cuma tata bahasa). Giliran pemain lain tanpa `pick`, maks 8 kata, dirakit kata demi kata: `alt` berisi semua urutan lain yang juga benar, ditulis sebagai kalimat lengkap dengan kata yang persis sama. Urutan yang hanya "mungkin" benar tidak dimasukkan. Bila tokohnya berganti dari Sie ke du di tengah obrolan, isi `duAb` dengan nomor giliran pertama yang memakai du. Nama tokoh jangan dipakai dua kali untuk orang yang berbeda.
- `fehler` 6: `de` = kalimat **dengan** kesalahan khas Indonesia, `wrong` = potongan salah persis di `de`, `right` = gantinya; `de` dengan `wrong`→`right` harus persis kalimat sumber. Kira-kira satu dari enam sudah benar (`wrong: null`, `right: ""`).
- `werk` 6: kata majemuk atau verba berawalan, `parts` 2–3 (elemen penghubung ikut potongan: "Geburts"+"tag"), `extra` 2 potongan pengecoh yang tidak membentuk kata lain dengan arti yang sama, `lit` arti harfiah Indonesia.
- `lesen`: A1 40–70 kata, A2 80–110, B1 120–170, B2 170–230, C1 220–300, C2 250–330. `paras` = paragraf → kalimat. Teks sumber boleh dipotong; bila kalimat diubah, isi `adapted: true`. `gloss` 5–10 kata sulit. `qs` 4: pertanyaan yang **memparafrasekan** (tidak mengulang kata teks), A1–A2 `q` berbahasa Jerman sederhana, `id` terjemahannya, satu soal `ev: -1`.
- `schreiben`: tugas bentuk ujian Goethe level itu, 3–4 `points`, `model` contoh jawaban.

Semua terjemahan dan penjelasan: bahasa Indonesia alami, bukan terjemahan kaku. Panggil pembaca "kamu". Tanpa emoji.

## Tes level
Versi pendek format Goethe level itu. `parts`: lesen 2–3 bagian (total 10–12 soal), hoeren 2–3 bagian (8–10 soal; `audio` = naskah yang akan disuarakan, dari kalimat/teks sumber), sprache 1 bagian (10 soal, satu per unit + 2). `items.unit` = unit yang diuji (untuk daftar perbaikan). `out`: 1 schreiben, 1 sprechen. `pass: 0.6`. `asal` per bagian: `utuh` (semua kalimat disalin persis; `verify.py` mencocokkannya), `ringkas` (sumber dipotong atau dipersingkat), `rangkai` (teks disusun untuk tes dengan bahan dari sumber), kosong hanya untuk `src: "app"`. Kalimat Tatoeba dirujuk satu per satu: `"src": ["tatoeba:123", "tatoeba:456"]`. `format`: 2–3 kalimat Indonesia tentang bentuk ujian aslinya dan bahwa ini versi pendek. Jangan ulangi kalimat dari unit.

## Cara kerja
Tulis unit satu per satu dan simpan segera. Setelah tiap 2 unit jalankan `python3 jerman/alat/verify.py <level>` dan perbaiki sampai tidak ada `GAGAL`; `periksa` cukup ditinjau. Kalau sesuatu disusun sendiri atau oleh AI, tandai apa adanya dan jangan menyebutnya sudah diperiksa penutur asli.
