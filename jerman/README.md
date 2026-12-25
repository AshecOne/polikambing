# Baukasten

Ruang Jerman di [Polikambing](../README.md): game belajar bahasa Jerman A1 sampai C2 untuk penutur bahasa Indonesia.

Kata adalah balok. Satu unit adalah satu gedung dari 16 balok, satu level adalah satu jalan, dan enam level adalah satu hari di kota: A1 subuh, C2 malam. Balok datang sebagai kayu polos. Setelah kamu tahu katanya, ia tercat menurut gendernya: **der** biru, **die** merah, **das** hijau, jamak kuning. Warna tidak dipakai untuk hal lain.

## Isi
| Bagian | Fungsi |
|---|---|
| Cat balok | arti kata dan der/die/das |
| Baca denah | aturan tata bahasa unit, dengan jebakan khas orang Indonesia |
| Rel kalimat | urutan kata, lalu bangun ulang dengan awal yang berbeda |
| Gulungan | akhiran dan bentuk kata |
| Radio tukang | menangkap bunyi |
| Gandakan balok | bentuk jamak; muncul di gedung yang cukup banyak katanya punya jamak |
| Sambung kata | kata majemuk dan awalan |
| Cari retakan | menemukan dan memperbaiki kesalahan |
| Ngobrol | percakapan dengan nada yang tepat (du/Sie) |
| Cari bukti | membaca teks asli dan menunjuk kalimat buktinya |
| Buku proyek | menulis bebas |
| Perbaiki balok | ulangan berkala, paling banyak 10 kata sekali jalan |
| Keliling jalan / kota | campuran satu level atau semua level |
| Cari levelku | tes pendek untuk tahu mulai dari level mana |
| Tes level (Bauabnahme) | simulasi ringkas format Goethe, hasilnya daftar gedung yang perlu diulang |

Tidak ada yang terkunci, tidak ada nyawa, dan tidak ada hitungan hari beruntun.

Menjalankan, membangun APK, dan tes: lihat [README utama](../README.md). Perintah di bawah dijalankan dari folder utama repo. Kode yang hanya berlaku di Android ada di `src/lib/native.ts`.

## Materi dan sumber
Kalimat dan teks diambil dari sumber terbuka, terutama Tatoeba, Wiktionary, Klexikon, Wikipedia, dan Wikisource. Tiap soal menampilkan sumbernya, dan daftar lengkap ada di layar **Sumber materi**. Terjemahan, penjelasan, dan soal pemahaman disusun untuk aplikasi ini. Panduan menambah materi: [docs/materi.md](docs/materi.md).

| Perintah | Guna |
|---|---|
| `bash jerman/alat/siapkan.sh` | sekali: unduh korpus dan suara ke `.korpus/`, sekitar 1,5 GB |
| `python3 jerman/alat/verify.py a1` | cocokkan tiap kalimat dengan sumber aslinya |
| `node jerman/alat/index.mjs` | kemas `jerman/materi` menjadi `public/jerman/pack`; ikut jalan di `npm run dev` dan `npm run build` |
| `.korpus/venv/bin/python jerman/alat/audio.py a1` | rekam suara unit yang berubah dengan Piper; `--cek` hanya mencocokkan |
| `node jerman/tes/main.mjs <alamat>/jerman/index.html a1` | robot memainkan setiap soal di level itu sampai selesai |
| `node lisensi/penulis.mjs && node lisensi/susun.mjs` | perbarui nama penulis di halaman lisensi setelah kalimat Tatoeba berubah |

Pembagian lisensinya di [lisensi/README.md](../lisensi/README.md); teks dari sumber CC BY-SA tetap CC BY-SA. Yang sudah dan belum diperiksa ada di [docs/pemeriksaan-materi.md](docs/pemeriksaan-materi.md): sejauh ini baru oleh AI, belum oleh penutur asli.
