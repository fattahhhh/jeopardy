import * as XLSX from 'xlsx';

export const TEMPLATE_ROWS = [
  {
    kategori: 'Tata Naskah Dinas',
    level: 'Mudah',
    poin: 100,
    pertanyaan: 'Apa singkatan dari Nota Dinas dalam tata persuratan resmi?',
    jawaban: 'A. ND',
    catatan_host: 'Terima juga jika menjawab Nota Dinas.',
    opsi_a: 'ND',
    opsi_b: 'SK',
    opsi_c: 'SPPD',
    opsi_d: 'BA',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Tata Naskah Dinas',
    level: 'Sedang',
    poin: 200,
    pertanyaan: 'Bagian surat yang berisi tanggal, bulan, dan tahun pembuatan surat disebut?',
    jawaban: 'Tanggal Surat (Kepala Surat)',
    catatan_host: 'Intinya menyebutkan tanggal surat.',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Tata Naskah Dinas',
    level: 'Sulit',
    poin: 300,
    pertanyaan: 'Siapa yang berwenang menandatangani Surat Keputusan organisasi secara sah?',
    jawaban: 'Ketua / Pimpinan tertinggi atau pejabat yang diberi pelimpahan wewenang',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Tata Naskah Dinas',
    level: 'Spesial',
    poin: 500,
    pertanyaan: 'Sebutkan urutan 3 komponen utama dalam struktur umum surat dinas!',
    jawaban: 'Kepala surat, Batang tubuh surat, dan Kaki surat',
    catatan_host: 'Harus lengkap 3 komponen.',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Kearsipan',
    level: 'Mudah',
    poin: 100,
    pertanyaan: 'Arsip yang masih digunakan secara langsung dalam kegiatan perkantoran disebut arsip?',
    jawaban: 'Arsip Dinamis Aktif',
    catatan_host: 'Terima jawaban Arsip Aktif.',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Kearsipan',
    level: 'Sedang',
    poin: 200,
    pertanyaan: 'Alat bantu untuk menandai letak arsip yang sedang dipinjam disebut?',
    jawaban: 'Out Indicator / Kartu Tunjuk Silang / Lembar Pinjam Arsip',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Kearsipan',
    level: 'Sulit',
    poin: 300,
    pertanyaan: 'Sistem penyimpanan arsip berdasarkan urutan abjad nama orang atau instansi disebut?',
    jawaban: 'Sistem Abjad (Alphabetic Filing System)',
    catatan_host: '',
    daily_double: 'ya',
    final: '',
  },
  {
    kategori: 'Kearsipan',
    level: 'Spesial',
    poin: 500,
    pertanyaan: 'Jadwal yang menentukan jangka waktu penyimpanan dan nasib akhir arsip disebut?',
    jawaban: 'Jadwal Retensi Arsip (JRA)',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Keuangan & SPJ',
    level: 'Mudah',
    poin: 100,
    pertanyaan: 'Bukti sah pengeluaran uang tunai yang ditandatangani penerima disebut?',
    jawaban: 'Kuitansi',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Keuangan & SPJ',
    level: 'Sedang',
    poin: 200,
    pertanyaan: 'Apa kepanjangan dari RAB dalam perencanaan anggaran kegiatan?',
    jawaban: 'Rencana Anggaran Biaya',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Keuangan & SPJ',
    level: 'Sulit',
    poin: 300,
    pertanyaan: 'Dokumen pertanggungjawaban penggunaan anggaran setelah kegiatan selesai disebut?',
    jawaban: 'SPJ (Surat Pertanggungjawaban) / LPJ Keuangan',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Keuangan & SPJ',
    level: 'Spesial',
    poin: 500,
    pertanyaan: 'Sebutkan 3 dokumen wajib yang biasanya dilampirkan pada SPJ konsumsi rapat!',
    jawaban: 'Undangan, Daftar Hadir (Presensi), Notulen, dan Nota/Kuitansi pembelian',
    catatan_host: 'Minimal 3 dari 4 dokumen tersebut.',
    daily_double: '',
    studi_kasus: '',
    final: '',
  },
  {
    kategori: 'Studi Kasus',
    level: 'Mudah',
    poin: 100,
    pertanyaan: 'Studi Kasus: Seorang pengurus mengirim surat undangan rapat tanpa mencantumkan tanggal dan tempat acara. Apa dua hal utama yang harus segera diperbaiki sebelum surat diedarkan ulang?',
    jawaban: 'Tambahkan hari/tanggal/waktu serta tempat pelaksanaan rapat pada isi surat, lalu terbitkan surat ralat/undangan perbaikan.',
    catatan_host: 'Host ketik ringkasan solusi peserta. Fokus pada kelengkapan informasi waktu, tempat, dan tindak lanjut ralat.',
    daily_double: '',
    studi_kasus: 'ya',
    final: '',
  },
  {
    kategori: 'Studi Kasus',
    level: 'Sedang',
    poin: 200,
    pertanyaan: 'Studi Kasus: Dua divisi berbeda menggunakan nomor surat keluar yang sama pada hari yang sama karena tidak mengecek buku agenda. Bagaimana langkah penyelesaian administrasi yang tepat?',
    jawaban: 'Salah satu surat diberikan kode sisipan (misal nomor/a atau nomor/B) atau nomor baru yang tercatat di buku agenda, dan lakukan sinkronisasi pencatatan satu pintu di Kesekretariatan.',
    catatan_host: 'Host ketik jawaban peserta. Terima jika menyebutkan penomoran sisipan/revisi dan sentralisasi buku agenda.',
    daily_double: '',
    studi_kasus: 'ya',
    final: '',
  },
  {
    kategori: 'Studi Kasus',
    level: 'Sulit',
    poin: 300,
    pertanyaan: 'Studi Kasus: Saat pemeriksaan LPJ, ditemukan kuitansi pembelian konsumsi senilai Rp750.000 tanpa tanda tangan penerima dan tanpa stempel toko. Apa risiko dan solusi perbaikannya?',
    jawaban: 'Risiko: bukti transaksi dianggap tidak sah dan berpotensi menjadi temuan audit. Solusi: minta pengesahan ulang (tanda tangan & stempel toko) atau lampirkan bukti pembayaran resmi/nota asli yang valid.',
    catatan_host: 'Host ketik jawaban peserta. Harus mencakup risiko keabsahan/audit dan langkah validasi ulang bukti.',
    daily_double: '',
    studi_kasus: 'ya',
    final: '',
  },
  {
    kategori: 'Studi Kasus',
    level: 'Spesial',
    poin: 500,
    pertanyaan: 'Studi Kasus: Sebuah surat keputusan penting hilang dari map arsip aktif dua hari sebelum acara besar berlangsung, sedangkan salinan digitalnya belum diberi nama file yang jelas. Apa langkah darurat dan pencegahan jangka panjangnya?',
    jawaban: 'Darurat: lacak melalui riwayat pengiriman/email/tanda terima atau cetak ulang dan ajukan pengesahan ulang. Jangka panjang: terapkan standar penamaan file, digitalisasi arsip (backup cloud), dan kartu kendali peminjaman arsip.',
    catatan_host: 'Host ketik jawaban peserta. Wajib memuat solusi darurat dan langkah pencegahan.',
    daily_double: '',
    studi_kasus: 'ya',
    final: '',
  },
  {
    kategori: 'SOP & Layanan',
    level: 'Mudah',
    poin: 100,
    pertanyaan: 'Apa kepanjangan dari SOP dalam manajemen administrasi?',
    jawaban: 'Standard Operating Procedure (Standar Operasional Prosedur)',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'SOP & Layanan',
    level: 'Sedang',
    poin: 200,
    pertanyaan: 'Simbol flowchart berbentuk belah ketupat melambangkan proses apa?',
    jawaban: 'Keputusan / Percabangan (Decision)',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'SOP & Layanan',
    level: 'Sulit',
    poin: 300,
    pertanyaan: 'Buku yang digunakan untuk mencatat seluruh surat yang masuk ke instansi disebut?',
    jawaban: 'Buku Agenda Surat Masuk',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'SOP & Layanan',
    level: 'Spesial',
    poin: 500,
    pertanyaan: 'Instruksi singkat pimpinan pada lembar khusus untuk menindaklanjuti surat masuk disebut?',
    jawaban: 'Disposisi (Lembar Disposisi)',
    catatan_host: '',
    daily_double: '',
    final: '',
  },
  {
    kategori: 'Final Administrasi',
    level: 'Spesial',
    poin: 500,
    pertanyaan: 'Sebutkan asas-asas utama tata kearsipan dan administrasi perkantoran yang baik menurut prinsip efektivitas dan efisiensi!',
    jawaban: 'Mudah ditemukan, aman, ringkas, jelas, dan akuntabel',
    catatan_host: 'Penilaian fleksibel selama mencakup poin akuntabilitas, kerapian, dan kemudahan akses.',
    daily_double: '',
    final: 'ya',
  },
];

export function downloadCsvTemplate() {
  const headers = [
    'kategori',
    'level',
    'poin',
    'pertanyaan',
    'jawaban',
    'catatan_host',
    'opsi_a',
    'opsi_b',
    'opsi_c',
    'opsi_d',
    'gambar',
    'daily_double',
    'studi_kasus',
    'final',
  ];
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.join(','),
    ...TEMPLATE_ROWS.map((row) =>
      headers.map((h) => escape(row[h as keyof typeof row])).join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, 'template-soal-sosmin.csv');
}

export function downloadExcelTemplate() {
  const ws = XLSX.utils.json_to_sheet(TEMPLATE_ROWS);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Soal SOSMIN');
  XLSX.writeFile(wb, 'template-soal-sosmin.xlsx');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
