# Lisensi Polikambing

Catatan teknis, bukan nasihat hukum.

| Bagian | Letaknya | Lisensi |
|---|---|---|
| Kode aplikasi, alat, dan tes | semua yang bukan materi di bawah ini | MIT, lihat [`LICENSE`](../LICENSE) |
| Arti kata, kalimat berjenjang, rekaman kata, suara CosyVoice2 (Mandarin) | `mandarin/materi`, `public/mandarin/data`, `public/mandarin/audio` | CC BY-SA 4.0, turunan CC-CEDICT, hsk-sentences-audio, Audio-CMN, dan Lingua Libre |
| Penjelasan pola Mandarin (`inti`, `awas`) | `mandarin/materi/pola-*.json`, dan salinannya di `l1.json` sampai `l6.json` | CC BY-NC-SA 3.0 untuk pola yang merujuk Chinese Grammar Wiki. **Tidak boleh dipakai komersial** |
| Bacaan Mandarin | `mandarin/materi/bacaan*` | CC BY 4.0 |
| Kalimat Tatoeba, kedua bahasa | `mandarin/materi/tatoeba.json`, `jerman/materi` | CC BY 2.0 FR, nama penulisnya di halaman lisensi |
| Goresan hanzi | `public/mandarin/data/goresan`, dan bentuk timbulnya (上 山 羊) di `src/gunung/aset/utama.glb` yang dibuat `alat/gunung/gunung.py` | Arphic Public License |
| Uraian bagian hanzi | `public/mandarin/data/komponen.json` | LGPL 3 atau yang lebih baru |
| Teks bacaan dan data kata Jerman | `jerman/materi` | mengikuti `lic` di tiap entri `src-*.json`; Wiktionary, Klexikon, Wikipedia, dan Wikibooks tetap CC BY-SA 4.0 |
| Suara Jerman | `public/jerman/audio` | dibuat dengan Piper dari model Thorsten dan Kerstin (rekaman CC0) |
| Embikan kambing | `alat/gunung/kambing-kinoton.mp3`, `src/gunung/aset/mbek*.mp3` | CC0, [Kinoton di Freesound](https://freesound.org/s/581240/) |
| Terjemahan, penjelasan, dan soal yang disusun sendiri | kedua folder materi | CC BY-SA 4.0, kecuali diturunkan dari sumber dengan lisensi lain |
| Huruf | `public/mandarin/font`, paket `@fontsource` | SIL OFL 1.1 |

Rincian sumbernya: [`mandarin/SUMBER.md`](../mandarin/SUMBER.md), dan halaman Sumber materi di tiap ruang bahasa.

## Halaman lisensi di dalam aplikasi

`public/lisensi/index.html` dibuka dari kaki halaman depan. Isinya disusun skrip, jangan disunting langsung:

```bash
node lisensi/susun.mjs            # susun ulang halamannya
node lisensi/susun.mjs --cek      # apakah masih sesuai sumbernya (ikut diperiksa tes gabungan)
node lisensi/penulis.mjs          # setelah kalimat Tatoeba di materi Jerman berubah; perlu .korpus/ (jerman/alat/siapkan.sh)
```

`lisensi/teks/` berisi teks lisensi apa adanya dari sumber resminya: gnu.org (GPL, LGPL), apache.org, dan repo Make Me a Hanzi, LXGW WenKai, Google Fonts, dan hsk30. Teks MIT paket npm dibaca dari `node_modules`.

## Yang perlu diketahui pemilik

1. **Penjelasan pola Mandarin tidak boleh ikut menghasilkan uang.** Sebagian besar pola merujuk Chinese Grammar Wiki (CC BY-NC-SA 3.0). Pemiliknya, AllSet Learning, menulis bahwa situs atau aplikasi yang mendapat uang dari iklan pun tidak boleh memakainya. Aman selama Polikambing gratis dan tanpa iklan. Kalau itu berubah, tulis ulang penjelasannya tanpa wiki itu, atau minta izin.
2. **CC BY-NC-SA dan CC BY-SA tidak bisa dilebur dalam satu tulisan**, karena masing-masing meminta hasilnya memakai lisensinya sendiri. Di sini keduanya hanya berdampingan: teks penjelasan pola terpisah dari arti kata dan kalimat. Pola `5-26` dulu menyebut keduanya; kalimatnya sudah ditulis ulang dan rujukan Wiktionary-nya dilepas.
3. **Daftar kata Goethe di DWDS belum punya izin.** Dipakai untuk memilih kata A1 sampai B1 di ruang Jerman dan artikelnya: 386 kata bertanda `dwds:`, yaitu 384 di A1 sampai B1 dan 2 di C2. DWDS menyediakan unduhannya dalam CSV dan JSON, tetapi menulis bahwa daftar itu dilindungi hak cipta Goethe-Institut, dan [ketentuannya](https://www.dwds.de/d/nutzungsbedingungen) meminta izin tertulis untuk pemakaian di luar kutipan. Daftarnya sendiri tidak ikut dibagikan, hanya sebagian katanya dan tautannya. Pilihannya: minta izin lewat formulir kontak DWDS dan Goethe-Institut, atau ganti rujukan kata itu ke Wiktionary dan jangan menyebutnya daftar Goethe.
4. **Suara CosyVoice2**: modelnya Apache 2.0. Pembuat hsk-sentences-audio membagikan hasil suaranya sebagai CC BY-SA 4.0, dan menyarankan suaranya disebut sintetis. Aplikasi sudah menyebutnya di halaman Sumber.
5. **Suara Piper**: rekaman latih Thorsten dan Kerstin CC0. Model Kerstin (medium) dilatih lanjut dari data Hi-Fi TTS yang CC BY 4.0, jadi disebut di halaman lisensi.
6. **LXGW WenKai** dipotong menjadi berkas kecil. Pembuatnya mengizinkan nama hurufnya tetap dipakai untuk potongan yang hanya disajikan sebagai huruf web, dan bukan untuk dipasang sebagai huruf komputer. Pemakaian di dalam aplikasi Android lewat WebView tampaknya masih dalam maksud itu, tetapi tidak disebut secara khusus.
