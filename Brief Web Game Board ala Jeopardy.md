# Brief: Web Game Board ala Jeopardy

*Brief proyek, Desember 2026, versi 3 (final untuk implementasi).*

## 1. Ringkasan

SOSMIN (Mini Game Administrasi) adalah web game kuis bergaya Jeopardy untuk acara offline bernama SOSMIN. Satu laptop host tersambung ke proyektor dan dijalankan di satu jendela. Host mengatur jalannya permainan, dan 2 sampai 5 tim bergantian memilih kotak soal. Soal dan kategori diunggah dari file CSV atau Excel. Tampilan modern, dominan putih dengan aksen merah elektrik, font Plus Jakarta Sans, dan logo di navbar.

## 2. Pengguna dan tujuan

- **Host**: operator tunggal. Mengendalikan board, menilai jawaban, mengatur skor.
- **Tim (2 sampai 5)**: menonton proyektor dan menjawab secara lisan. Tidak perlu login atau perangkat sendiri.
- **Penonton**: melihat dari jauh, jadi semua elemen harus terbaca dari belakang ruangan.

Target: setup kurang dari 5 menit, bisa jalan tanpa internet saat acara, dan skor tidak hilang walau browser ter-refresh.

## 3. Alur permainan

1. **Setup**: host upload file soal. Web memvalidasi dan menampilkan preview. Host mengisi nama tim (2 sampai 5), memilih warna, lalu mulai.
2. **Game board**: tim yang mendapat giliran memilih satu kotak (kategori + level). Giliran memilih berputar berurutan antar tim.
3. **Layar soal**: soal tampil layar penuh dan timer berjalan. Tim menjawab lisan, host menekan Benar atau Salah.
4. **Jawaban benar**: tim mendapat poin kotak, kotak ditandai terpakai, giliran pindah ke tim berikutnya.
5. **Jawaban salah**: soal langsung dibuka ke tim lain untuk direbut (steal). Host memilih tim perebut (tim yang sudah salah di soal ini tidak dapat dipilih lagi) dan timer steal berjalan dengan durasi sesuai level soal. Jika tim perebut juga salah, giliran steal dapat dibuka ke tim tersisa lainnya atau host langsung menampilkan jawaban lalu lanjut.
6. **Daily Double**: kotak khusus yang tersembunyi di board (lihat bagian 4).
7. **Final Jeopardy**: ronde penutup setelah semua kotak terpakai atau host menutup ronde. Jika file soal tidak memiliki baris Final, host diberi opsi untuk mengetik soal Final secara manual atau langsung menuju Layar Hasil.
8. **Layar hasil**: peringkat akhir, pemenang, dan opsi ekspor hasil.

## 4. Sistem penilaian

Setiap kotak punya satu dari empat level: Mudah, Sedang, Sulit, atau Spesial. Level menentukan nilai default, durasi timer, dan risiko minus. Hanya level Spesial yang mengurangi poin saat salah.

| Level | Poin default | Timer default | Jika salah menjawab |
| --- | --- | --- | --- |
| Mudah | 100 | 20 detik | Tidak ada pengurangan |
| Sedang | 200 | 30 detik | Tidak ada pengurangan |
| Sulit | 300 | 45 detik | Tidak ada pengurangan |
| Spesial | 500 | 60 detik | Minus 500 |

Aturan:

- Jawaban benar menambah poin kotak.
- Salah di level Mudah, Sedang, dan Sulit tidak mengurangi poin.
- Salah di level Spesial mengurangi poin sebesar nilai kotak, yaitu 500 (bisa diubah di pengaturan).
- Steal yang benar mendapat poin penuh kotak. Steal yang salah mengikuti aturan level yang sama, jadi di level Spesial kena minus 500. Tim yang sudah mencoba dan salah pada soal yang sama dinonaktifkan untuk steal berikutnya pada soal tersebut.
- Durasi timer steal sama dengan durasi timer default level soal (20/30/45/60 detik, mengikuti pengaturan level).
- Skor boleh negatif.
- Host bisa mengoreksi skor manual (klik kartu skor atau lewat panel host) dan melakukan undo (mengembalikan aksi penilaian/kotak terakhir).

**Daily Double**

- Default 1 kotak per permainan, bisa ditandai di file atau dipilih acak. Jumlahnya bisa diatur 0 sampai 3.
- Tim yang memilih kotak wajib bertaruh sebelum soal ditampilkan. Minimal 100, maksimal `max(skor tim, poin kotak tertinggi di board)` (sehingga tim berskor rendah atau negatif tetap dapat bertaruh hingga nilai kotak tertinggi di board).
- Benar menambah taruhan, salah mengurangi taruhan (berlaku di semua level karena risikonya dipilih sendiri). Tidak ada steal.

**Final Jeopardy**

- Jika file soal tidak memuat baris Final Jeopardy, host mendapat dialog pilihan: **Input Soal Final Manual** (kategori, pertanyaan, jawaban) atau **Lewati ke Layar Hasil**.
- Kategori diumumkan dulu. Tiap tim menentukan taruhan (maksimal skor tim), host menginputnya.
- Soal tampil, timer 60 detik, tim menulis jawaban di kertas.
- Host membuka jawaban tiap tim satu per satu dari skor terendah, menilai Benar atau Salah, skor bertambah atau berkurang sebesar taruhan.
- Tim dengan skor nol atau negatif tetap ikut dengan taruhan 0.

## 5. Tampilan game board

**Layout board**

- Header tipis: logo dan nama SOSMIN di kiri, menu host di kanan (bisa disembunyikan).
- Grid: kolom adalah kategori (maksimal 6), baris adalah soal yang diurutkan dari level dan poin terendah ke tertinggi. Jumlah baris menyesuaikan isi file (sampai 5).
- Tiap kotak menampilkan angka poin besar dan penanda level (1 sampai 3 titik untuk Mudah, Sedang, dan Sulit; ikon bintang dengan aksen merah untuk Spesial). Kotak terpakai berubah abu redup.
- Scoreboard di bawah: satu kartu per tim dengan nama, warna, dan skor. Tim yang sedang giliran diberi ring merah dan label Giliran. Angka skor beranimasi naik atau turun.

**Layar soal**

- Kotak yang dipilih membesar ke layar penuh (zoom transition).
- Atas: kategori, level, poin. Tengah: teks soal besar. Bawah: timer bar merah yang menyusut.
- Jawaban tidak tampil sampai host menekan Reveal.
- Ukuran teks soal minimal setara 48px pada layar 1080p.

**Kontrol host**

| Tombol | Fungsi |
| --- | --- |
| Spasi | Mulai atau jeda timer |
| R | Reveal jawaban |
| B / S | Tandai Benar / Salah |
| N | Soal berikutnya, kembali ke board |
| Z | Undo aksi terakhir |
| M | Mute / unmute audio |
| F | Fullscreen |
| H | Sembunyikan atau tampilkan panel host |

## 6. Format file soal (CSV atau Excel)

| Kolom | Wajib | Isi |
| --- | --- | --- |
| kategori | Ya | Nama kategori (kolom di board) |
| level | Ya | Mudah, Sedang, Sulit, atau Spesial |
| poin | Tidak | Kalau kosong, pakai poin default level (100, 200, 300, atau 500) |
| pertanyaan | Ya | Teks soal |
| jawaban | Ya | Jawaban untuk host |
| catatan\_host | Tidak | Catatan atau kriteria jawaban diterima |
| daily\_double | Tidak | Isi ya untuk menandai kotak Daily Double |
| final | Tidak | Isi ya untuk soal Final Jeopardy (satu baris) |

- Untuk Excel, sheet pertama yang dibaca. Encoding CSV UTF-8.
- Tersedia template yang bisa diunduh dari halaman setup.
- Validasi menampilkan pesan error per baris (kolom wajib kosong, level tidak dikenal) dan peringatan (kategori lebih dari 6, tidak ada soal final).

## 7. Fitur pendukung

- **Timer per soal**: durasi ikut level, bisa diubah di pengaturan, ada peringatan visual dan bunyi di 5 detik terakhir.
- **Sound effect**: pilih kotak, benar, salah, tick timer, Daily Double, musik Final, fanfare pemenang. Ada volume dan mute. Audio perlu klik pertama dari host, jadi diaktifkan saat setup.
- **Animasi**: kotak membesar, flip reveal, skor menghitung naik atau turun, konfeti di layar hasil, transisi antar layar 200 sampai 400 ms.
- **Simpan otomatis**: state permainan tersimpan di browser sehingga bisa dilanjutkan setelah refresh.
- **Ekspor hasil**: skor akhir dan riwayat jawaban ke CSV.
- **Pengaturan**: poin per level, durasi timer, aturan minus, jumlah Daily Double.

## 8. Identitas visual

| Peran | Warna |
| --- | --- |
| Latar utama | Putih #FFFFFF |
| Kartu dan kotak terpakai | Abu terang #F5F5F7 |
| Teks | Ink #121214 |
| Aksen utama (merah elektrik) | #FF1A33, hover #D90E26 |
| Tint merah (highlight lembut) | #FFE8EB |

- **Font**: Plus Jakarta Sans (400, 500, 700, 800). Judul kategori dan angka poin memakai 800.
- **Gaya**: modern dan bersih, radius sudut 16px, bayangan halus, banyak ruang putih, kontras tinggi supaya terbaca di proyektor.
- **Warna tim**: merah sudah dipakai sebagai penanda giliran, jadi warna tim memakai Ink #121214, biru #2563EB, hijau #16A34A, oranye #F59E0B, dan ungu #7C3AED, ditambah inisial atau nomor tim supaya tidak bergantung pada warna saja.
- **Nama dan logo**: nama web SOSMIN (Mini Game Administrasi), nama acara SOSMIN. Untuk sementara menggunakan placeholder logo bundar berlatar putih di navbar hingga file logo asli ditambahkan ke proyek.
- **Bahasa UI**: Indonesia.

## 9. Rekomendasi teknis

- **Stack**: Vite, React, TypeScript, Tailwind CSS, Framer Motion untuk animasi.
- **Data**: SheetJS (xlsx) dan PapaParse untuk membaca file, Zustand untuk state dengan persist ke localStorage.
- **Audio**: Howler.js atau Web Audio API.
- **Offline**: font Plus Jakarta Sans disimpan lokal (self-host, misalnya via `@fontsource/plus-jakarta-sans`), menggunakan build standar Vite yang dapat dijalankan secara lokal tanpa internet (via server lokal / `vite preview`) maupun dideploy ke Netlify, Vercel, atau GitHub Pages. Tidak butuh backend atau database.
- **Satu jendela**: host mengendalikan game dari satu jendela yang diproyeksikan ke layar. Jawaban hanya tampil saat host menekan Reveal, dan panel host bisa disembunyikan (tombol H) supaya catatan host tidak terbaca penonton.
- **Hosting**: bisa dijalankan lokal dari folder build, atau dideploy ke Netlify, Vercel, atau GitHub Pages.

## 10. Di luar cakupan v1

Multiplayer di perangkat peserta, buzzer elektronik, akun atau login, database, generate soal otomatis pakai AI, soal bergambar, serta audio atau video di dalam soal.

## 11. Keputusan yang sudah disepakati

1. Level soal: Mudah 100, Sedang 200, Sulit 300, Spesial 500. Hanya Spesial yang kena minus saat salah (minus 500).
2. Steal yang salah mengikuti aturan level yang sama.
3. Giliran memilih kotak berputar berurutan, tidak peduli siapa yang menang steal.
4. Daily Double 1 kotak, dengan batas taruhan seperti di bagian 4.
5. Tim berskor nol atau negatif tetap ikut Final dengan taruhan 0.
6. Satu jendela saja, tanpa Panel Host terpisah.
7. Board maksimal 6 kategori dan 5 baris.
8. Nama web SOSMIN (Mini Game Administrasi), nama acara SOSMIN, menggunakan placeholder logo sementara di navbar sampai logo asli ditambahkan.
9. Tidak ada soal bergambar.
10. Timer level Spesial ditetapkan 60 detik secara default (dapat diubah di pengaturan).
11. Timer steal menggunakan durasi default level soal yang sedang dimainkan.
12. Jika file soal tidak memiliki soal Final Jeopardy, host dapat mengetik soal Final secara manual atau langsung menuju Layar Hasil.
13. Target build menggunakan build standar Vite.
