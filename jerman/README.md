# Baukasten

Ruang Jerman di [Polikambing](../README.md): game belajar bahasa Jerman A1 sampai C2 untuk penutur bahasa Indonesia.

Kata adalah balok. Satu unit adalah satu gedung dari 16 balok, satu level adalah satu jalan, dan enam level adalah satu hari di kota: A1 subuh, C2 malam. Balok datang sebagai kayu polos. Setelah kamu tahu katanya, ia tercat menurut gendernya: **der** biru polos, **die** merah bergaris, **das** hijau berbintik, jamak ungu bersilang. Warna kata tidak dipakai untuk hal lain. Tombol emas selalu berarti langkah berikutnya, dan satu layar paling banyak punya satu.

## Alurnya
1. Pengguna baru langsung ditanya: sudah pernah belajar bahasa Jerman? Belum: mulai dari kata pertama. Sudah: tes penempatan mencari levelnya.
2. Langkah dalam satu gedung dibuka berurutan, lalu ditutup tes gedung. Lulus tes gedung (80%) membuka gedung berikutnya. Delapan gedung lolos, atau tes level 60%, membuka level berikutnya.
3. Yang terkunci tetap bisa dilihat. Untuk masuk lebih cepat ada tes lompat.
4. Tes penempatan dengan hasil B1 membuka semua isi A1 dan A2, lalu B1 dimulai dari gedung pertama.
5. Yang sudah pernah dikerjakan tidak pernah terkunci lagi.

Semua aturannya di `src/lib/jalur.ts`. Pertama kali sebuah permainan dibuka, kambing memperagakan cara mainnya; sesudahnya lewat tombol kambing di kepala layar.

## Isi
| Bagian | Fungsi |
|---|---|
| Kenalan kata | melihat dan mendengar 16 kata gedung sebelum ditanya apa pun |
| der, die, das | artikel tiap kata |
| Aturannya | aturan tata bahasa unit, dengan jebakan khas orang Indonesia |
| Susun kalimat | urutan kata, lalu bangun ulang dengan awal yang berbeda |
| Pilih bentuk | akhiran dan bentuk kata |
| Dengar | menangkap bunyi |
| Bentuk jamak | muncul di gedung yang cukup banyak katanya punya jamak |
| Gabung kata | kata majemuk dan awalan |
| Cari yang salah | menemukan dan memperbaiki kesalahan |
| Ngobrol | percakapan dengan nada yang tepat (du/Sie) |
| Baca teks | membaca teks asli dan menunjuk kalimat buktinya |
| Tulis sendiri | menulis bebas; tambahan, tidak wajib |
| Tes gedung, tes lompat | membuktikan satu atau beberapa gedung sekaligus |
| Ulang kata | ulangan berkala, paling banyak 10 kata sekali jalan |
| Latihan campuran | satu level atau semua level yang sudah terbuka |
| Cek levelku | tes penempatan |
| Tes level (Bauabnahme) | simulasi ringkas format Goethe, hasilnya daftar gedung yang perlu diulang |

Tidak ada nyawa dan tidak ada hitungan hari beruntun.

Kotanya 3D (`src/kota3d`, three.js): denah 16 balok yang sama di `src/buildings` dibentuk menjadi balok kayu, dan kambingnya model yang sama dengan halaman depan. Perangkat tanpa WebGL mendapat gambar datarnya.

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
