# Pemeriksaan materi Jerman

**Status: baru diperiksa AI (Claude), Desember 2026. Belum ada guru atau penutur asli yang memeriksa.** Jangan menyebut materi ini "sudah diperiksa penutur asli" sampai bagian "Putaran penutur asli" di bawah terisi.

Ada dua lapis pemeriksaan otomatis dan AI, dan keduanya punya batas:
- `verify.py` membuktikan bahwa kalimat latihan sama persis dengan sumbernya. Skrip ini tidak tahu apakah kalimatnya wajar, atau apakah terjemahannya tepat.
- Pembacaan AI menilai kunci, aturan, dan kewajaran. AI bisa keliru, terutama soal rasa bahasa.

## Yang sudah dibaca AI
| Bagian | Cakupan |
|---|---|
| Dialog, pilihan balasan, reaksi | 48 dari 48 |
| Contoh jawaban "Buku proyek" | 48 dari 48 |
| Kata, aturan, "Jebakan", semua soal | 48 unit, termasuk B2, C1, C2 unit 7 dan 8 yang sebelumnya belum pernah dibaca, dan rel kalimat C2 unit 5 dan 6 |
| Bacaan, pertanyaan, kalimat bukti | 48 unit, termasuk 23 bacaan yang dirangkai atau disederhanakan |
| Kunci tes level | 6 tes, semua kunci dinilai benar |
| Terjemahan Indonesia | semua di atas |

## Yang diubah

### Salah atau menyesatkan
| Tempat | Sebelumnya | Sekarang | Alasan |
|---|---|---|---|
| A2 unit 2, dialog | *im zweiten Stock* = "lantai dua" | "lantai tiga (lantai dasar tidak dihitung)" | *Erster Stock* adalah lantai di atas Erdgeschoss (DWDS, *Stock*). Catatan yang sama ditambahkan di kata *Stockwerk* |
| A2 unit 2, mendengar | *im dritten Stock* = "lantai tiga" | "lantai empat (lantai dasar tidak dihitung)" | sama |
| C2 unit 8, dialog | *Auf Wiederhören!* = "Selamat pagi!" | "Sampai bicara lagi!" | salam penutup telepon |
| B1 unit 7, dialog | Petra mengajak *du* di akhir, petunjuk tetap "Pakai Sie" | dialog disusun ulang, petunjuk berganti ke du sesudah ajakan itu | petunjuk harus cocok dengan sapaannya |
| A2 unit 7, cari yang salah no. 4 | kalimat "salah"-nya ternyata benar | diganti *mit mein Kollege* | soal tidak bisa dijawab |
| B2 unit 4, cari yang salah no. 5 | kesalahannya urutan kata yang masih bisa dibenarkan | kesalahannya sekarang *werde ich* sesudah *hätte* | hanya satu jawaban yang benar |
| C2 unit 3, gudang rakit *Durchsetzungsvermögen* | artinya kurang tepat dan satu pengecoh ikut membentuk kata lain | pengecoh dan arti diganti | hanya satu jawaban yang benar |
| 23 soal gudang rakit lain | potongan pengecoh ikut membentuk kata yang sungguh ada dengan arti berdekatan | pengecoh diganti | sama |
| A2 unit 6, contoh tulisan | *Sag mir Bescheid, wenn du kommst!* | *Sag mir bitte, ob du kommst!* | yang ditanyakan "apakah", bukan "kalau" |
| B2 unit 3, contoh tulisan | *Am Anfang hatte ich ... gesprochen* | *habe ich ... gesprochen* | tidak ada alasan memakai Plusquamperfekt |
| B1 semua unit, B2 unit 2, 3, 4, 5, 8, C2 unit 4 dan 7: kata dan gudang rakit | 144 rujukan DWDS | Wiktionary, lemma yang sama | DWDS tidak dipakai lagi sebagai rujukan. Keberadaan lemma, artikel, jamak, dan arti dicocokkan AI dengan Wiktionary; tidak ada yang perlu diganti |
| C2 unit 5 *Versuchsreihe*, *fehleranfällig*, unit 6 *Alleskönner* | tautan rujukannya tidak ada halamannya | *Versuch* di Wiktionary Jerman (menyebut *Versuchsreihe*), dan Wiktionary Inggris untuk dua lainnya | tautan harus bisa dibuka |
| C1 tes, mendengar 1 | wawancara penyanyi sungguhan | wawancara penyanyi rekaan, ditandai disusun untuk aplikasi | tidak menaruh kata-kata di mulut orang sungguhan |

### Bentuk yang diperdebatkan, diganti dengan yang aman
| Tempat | Sebelumnya | Sekarang | Alasan |
|---|---|---|---|
| B1 unit 5 | *sich für diese Stelle bewerben* | *sich um diese Stelle bewerben* | DWDS mencatat *sich um etwas bewerben*, dan unit lain mengajarkan *um* dan *auf* |
| B1 unit 1 | *Machen wir eine Pause!*, *Vielen Dank für die Ratschläge* | *Dann zieh deine Jacke an! Es ist kalt.*, *Danke für den Tipp!* | lebih nyambung dan tidak terlalu resmi untuk teman satu kos |
| B2 unit 3 | *Wer noch nie einen Rückschlag erlebt hat ...* | *Ärgere dich nicht so sehr. Aus Fehlern lernt man.* | yang lama terdengar seperti kutipan |
| C1 unit 5 | *hingegen* di obrolan kafe | *Dafür schmeckt mir der Kaffee sehr gut.* | *hingegen* bahasa tulis |
| C1 unit 5 | *Sie haben einen besseren Geschmack, als ich dachte* | *Sie haben eine feine Nase!* | yang lama bisa terdengar meremehkan; *eine feine Nase* ada di DWDS |
| C1 unit 3 | *schief gelaufen* | *schiefgelaufen* | ejaan menurut DWDS |
| C2 unit 8 | *guten Tag* pukul delapan pagi | *guten Morgen* | |
| A1 unit 2 | *Zusammen oder getrennt?* untuk satu tamu | *Zahlen Sie bar oder mit Karte?* | |
| A2 unit 4 | *Morgen um acht Uhr fährt ein Zug ab.* | *Der nächste Zug fährt um acht Uhr ab.* | pembeli tiket tidak pernah menyebut besok |

### Kerapian
- Keterangan tempat di dialog B2 sekarang berbahasa Indonesia seperti level lain.
- Nama yang dipakai untuk beberapa orang berbeda diganti di 22 tempat, misalnya Herr Brandt sekarang hanya di A2 unit 2, dan Frau Berger hanya di A2 unit 7. Lena masih muncul di B1 unit 1 dan C1 unit 2, dan Jonas di B2 unit 3 dan C2 unit 2.
- Penjelasan yang dibetulkan atau diperjelas: B1 unit 2 (akhiran lampau -te), B2 unit 7 dan 8 (alasan di gulungan), A1 unit 8 dan C1 unit 7 (arti harfiah), C1 unit 3 dan C2 unit 7 (terjemahan), B2 unit 4 (*im April 2012*).

### Ditambahkan
- Urutan kata lain yang juga benar untuk 94 dari 139 jawaban yang dirakit di dialog (173 kalimat), dan satu urutan di rel kalimat B2 unit 3. Sisanya, 45 jawaban, dinilai hanya punya satu urutan yang wajar.
- Soal baru di A1 dan A2: tiap unit mendapat 7 rel kalimat, 7 gulungan, 5 radio, 6 cari yang salah, dan 6 gudang rakit. Kalimatnya dari Tatoeba dan Wiktionary; kesalahan, pengecoh, terjemahan, dan penjelasannya disusun AI.
- Soal baru di B1 sampai C2: tiap unit mendapat 7 rel kalimat, 7 gulungan, 5 radio, 6 cari yang salah, dan 6 gudang rakit, jadi tiap jenis sekarang cukup untuk dua ronde. Kalimatnya disalin utuh dari Tatoeba (penutur asli) dan kata gudang rakitnya dari Wiktionary; kesalahan, pengecoh, terjemahan, dan penjelasannya disusun AI, lalu dibaca ulang AI. Soal lama tidak berubah.
- Keterangan asal teks di tiap bagian tes: disalin utuh, dipersingkat, atau dirangkai. Bagian yang utuh dicocokkan otomatis.

### Suara
- Lawan bicara laki-laki (17 obrolan) sekarang bersuara laki-laki. Emre, Murat, Tobias, dan Herr Prof. Thoma ditentukan laki-laki; pelayan di A1 unit 2 dan penjual di A1 unit 6 juga.
- Suaranya bukan orang ketiga, melainkan suara pemain (Thorsten) yang dibuat 14% lebih dalam. Belum ada yang mendengarkan apakah bedanya cukup terasa. Dua suara laki-laki lain diuji dan tidak dipakai: MLS sering salah didengar, Karlsson lebih kurang jelas (5,6% kata salah didengar, dibanding 2,2%) dan modelnya diturunkan dari suara yang lisensinya melarang pemakaian komersial. Rinciannya di kepala `jerman/alat/audio.py`.
- Pengucapan 667 kata dibetulkan di `jerman/alat/ucapan.json`. Pembaca suara salah menekankan atau membunyikan kata seperti *Hotel*, *Büro*, *Semester*, *Unterricht*, *Chefin*, *Berufsschule*, dan *E-Mail*. 493 kata memakai bunyi dari Wiktionary; 174 lainnya (bentuk jamak, kata turunan, dan nama) disusun AI dari kata dasarnya dan belum diperiksa penutur asli.
- Tahun, jam, harga, dan tanggal sekarang dibaca seperti orang Jerman, misalnya 1961 menjadi *neunzehnhunderteinundsechzig* dan 14.30 Uhr menjadi *vierzehn Uhr dreißig*.
- Tiap kalimat 3 sampai 30 kata didengarkan pengenal suara, dan yang salah didengar direkam ulang sampai 5 kali. Kata tunggal tidak bisa diperiksa dengan cara ini. Pengenal suara juga bisa keliru, jadi klip di bawah ini masih perlu didengarkan orang:
  30 kalimat masih salah didengar pengenal suara setelah 5 kali rekam:
  - A1 (unit: kalimat). 1: *Können Sie mir das buchstabieren?* 1: *Mein Name ist Sari Dewi.* 6: *Gibt's das auch billiger?* 6: *Hättest du gern Salat?* 7: *Die Jacke ist mir zu weit.* 8: *Ich habe 38,9 Grad Fieber.*
  - A2 (unit: kalimat). 4: *Nimm mich mit nach Hause!*
  - B1 (unit: kalimat). 4: *Obwohl ich es dir zweimal gesagt habe!* 5: *Wovon handelt dieses Buch?* 6: *Der Zug hatte wegen des Taifuns Verspätung.*
  - B2 (unit: kalimat). 1: *Der Verband vermittelte seinen Mitgliedern Arbeitsplätze, auch bot er Versicherungsschutz und Rechtsberatung an.* 1: *Ich wusste nicht, dass Sie Chirurg von Beruf sind.* 2: *Es gibt in der Stadt viele enge Gassen.* 2: *Es gibt viele enge Gassen in der Stadt.* 2: *In der Stadt gibt es viele enge Gassen.*
  - C1 (unit: kalimat). 3: *Jahre später, 1974, ärgerte sich Art Fry, Mitglied eines Kirchenchors und ein Kollege Spencer Silvers, darüber, dass ihm seine Lesezeichen im Stehen ständig aus den Notenheften herausfielen.* 4: *Die Zahl der in deutschen Naturschutzgebieten gefangenen Fluginsekten hat sich im Laufe der letzten 25 Jahre um 75 % verringert.* 5: *Kalman lauschte dem beruhigenden Klang des Waldes.* 8: *Nach dem Studium wurde sie Journalistin bei einer Presseagentur.* tes: *So wurde festgestellt, dass die Wahrscheinlichkeit des „Einschaltens“ eines Ohrwurms dann am größten ist, wenn das Arbeitsgedächtnis wenig ausgelastet ist, zum Beispiel bei Routine-Arbeiten, Autofahren oder Spazierengehen.*
  - C2 (unit: kalimat). 1: *Den Behörden zufolge könne es Tage, ja Wochen dauern, bis die Stromversorgung ganz wiederhergestellt sei.* 1: *Der Studie zufolge wurden in dem Gebiet während der letzten drei Jahre 32 Delphine geboren.* 2: *Er hat sein Sehvermögen infolge eines Unfalls eingebüßt.* 4: *Kastagnetten sind ein aus Spanien stammendes Musikinstrument.* 5: *Weißt du, wie viele neue Exoplaneten im Jahr 2023 entdeckt worden sind?* 6: *Diese Vogelart soll vom Aussterben bedroht sein.* 7: *Ein unbekannter Meister schuf beide Gemälde um das Jahr vierzehnhundert.* 7: *Sie lässt jedwede Kritik einfach von sich abprallen.* 7: *Zuwider war ihm die Bitterkeit des Kaffees.* 8: *Er wurde mit einer Geldbuße von zehntausend Yen belegt.*

### Belum dibetulkan
- Di layar 360 × 640, satu balok terakhir kadang tertutup kaki halaman di C1 unit 6 (obrolan, *Das muss ein unbeschreibliches Gefühl gewesen sein*) dan C2 unit 8 (rel kalimat, *Anlässlich der Inbetriebnahme ...*). Muncul kadang-kadang karena urutan baloknya diacak; masih bisa digulir.
- Pengucapan kata yang tidak ada bunyinya di Wiktionary hanya disisir AI lewat tulisan bunyinya, jadi mungkin masih ada tekanan yang salah, terutama di kata majemuk dan nama.

### Diperiksa dan tidak perlu diubah
- C2 unit 8 memakai kalimat Grundgesetz dari naskah 1949. Ke-20 kalimatnya dicocokkan dengan gesetze-im-internet.de pada 24 Desember 2026 dan bunyinya masih sama.

- 256 kata dan 96 kata gudang rakit lama di C1 dan C2 dicocokkan AI dengan data Wiktionary (lemma, artikel, jamak, arti). Tidak ada yang bertentangan.
- Dua arti di B1 dan B2 yang terpotong atau bukan arti pertama di Wiktionary olahan dicek di de.wiktionary.org dan cocok: *Rolle* (tokoh, fungsi, peran sosial) dan *Abschluss* (lulus dari jenjang pendidikan).
- Kata yang ditulis tanpa jamak, padahal Wiktionary mencatat jamak yang jarang atau untuk arti lain, dibiarkan: *Alltag, Frieden, Vergangenheit, Streit, Strom, Hitze, Umweltverschmutzung, Herkunft, Abitur, Publikum, Klima, Verhalten*.

## Yang paling perlu ditanyakan kepada penutur asli
1. **Dialog.** Apakah orang Jerman benar-benar bicara begini? Mulai dari yang banyak disusun sendiri: A2 semua unit, C2 semua unit.
2. **Dialog yang baru ditulis ulang:** A1 unit 2 (giliran 7 dan 8), B1 unit 1 (akhir), B1 unit 7 (ajakan *du*), B2 unit 3 (giliran 5), C1 unit 5 (giliran 4 dan 7).
3. **Pilihan balasan yang disalahkan.** Apakah memang lebih buruk daripada kuncinya, atau hanya kurang lazim?
4. **Urutan kata yang diterima** (`alt` di dialog). Apakah ada yang janggal, misalnya *Für Ihre Zeit vielen Dank*, *Bewusst lasse ich mir seitdem widersprechen*, *Steig ein, auf meinem Weg liegt das*?
5. **Wawancara rekaan di tes C1** (mendengar 1) dan **wawancara pakar di tes C2** (mendengar 3): apakah bunyinya seperti percakapan radio?
6. **Contoh jawaban menulis B2 sampai C2**: apakah ragam bahasanya pas untuk tingkat itu?
7. **Kalimat A1 dan A2 yang dibuat salah** di "cari yang salah": apakah ada yang sebenarnya masih diterima dalam percakapan?

## Putaran penutur asli
| Level | Pemeriksa | Tanggal | Catatan |
|---|---|---|---|
| A1 | belum | | |
| A2 | belum | | |
| B1 | belum | | |
| B2 | belum | | |
| C1 | belum | | |
| C2 | belum | | |
