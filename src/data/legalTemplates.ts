export const LEGAL_CATEGORIES = [
  'Pidana Umum & Khusus',
  'Pidana Ekonomi',
  'Perdata Wanprestasi',
  'Perdata PMH (Perbuatan Melawan Hukum)',
  'Hukum Korporasi & Kontrak',
  'Hukum Ketenagakerjaan',
  'Agraria & Pertanahan',
  'HAKI (Merek, Paten, Hak Cipta)',
  'Tata Usaha Negara (PTUN)',
];

export const CASE_STATUSES = [
  'Konsultasi Awal',
  'Pengumpulan Bukti',
  'Mediasi',
  'Sidang Pembuktian',
  'Finalisasi Kontrak',
  'Putusan / Selesai',
];

export const DOC_TYPES = [
  'Surat Kuasa Khusus',
  'Somasi',
  'Surat Gugatan',
  'Eksepsi / Pembelaan',
  'Nota Pembelaan (Pledoi)',
  'Legal Opinion',
  'Perjanjian / Kontrak Kerja Sama',
];

export const DRAFT_TEMPLATES: Record<string, { legalBasis: string; content: string }> = {
  'Surat Kuasa Khusus': {
    legalBasis: '[Wajib diverifikasi]: dasar kewenangan advokat, aturan tata cara, dan ketentuan penerbitan surat kuasa khusus yang berlaku.',
    content:
      'Yang bertanda tangan di bawah ini memberikan kuasa khusus kepada Advokat pada Kantor Hukum Jamtara untuk mewakili dan membela kepentingan hukum Pemberi Kuasa sesuai lingkup perkara yang terverifikasi.\n\nPERBUATAN KUASA YANG DIBERIKAN:\n[Uraikan kewenangan secara spesifik: mengajukan/menjawab, menerima panggilan, mengajukan bukti, menjalankan upaya hukum, dan lain-lain yang memang berlaku].\n\nBATASAN DAN KETERANGAN TAMBAHAN:\n[Cantumkan tanggal mulai berlakunya, batas kewenangan, dan fakta yang telah dikonfirmasi klien].',
  },
  Somasi: {
    legalBasis: '[Wajib diverifikasi]: dasar hukum atas cidera janji atau tunggakan yang relevan, beserta ketentuan pemberitahuan dan tenggat yang berlaku.',
    content:
      'Dengan ini kami bertindak selaku Kuasa Hukum Klien menyampaikan teguran hukum atas fakta dan kewajiban yang telah dikonfirmasi.\n\nURAIAN PERISTIWA:\n[Ringkas hubungan hukum, perjanjian/dokumen, tanggal, dan kejadian wanprestasi yang dapat dibuktikan].\n\nTUNTUTAN:\n[Uraikan permintaan konkret, jumlah/tanggal/tagihan jika ada, dan tenggat pemenuhan yang diperiksa].\n\nALAT BUKTI YANG DINYATAKAN:\n[Daftar bukti yang telah diperoleh dan diverifikasi].',
  },
  'Surat Gugatan': {
    legalBasis: '[Wajib diverifikasi]: dasar kewenangan mengadili, dasar tuntutan, syarat formal gugatan, dan ketentuan biaya perkara yang berlaku.',
    content:
      'POSITA:\n[Uraikan hanya fakta yang telah dikonfirmasi: hubungan para pihak, peristiwa, kronologi, kerugian, dan bukti pendukung].\n\nDASAR PEMOHONAN:\n[Isi ketentuan hukum yang relevan setelah diverifikasi oleh pengacara; jangan mengacu pada sumber yang belum diperiksa].\n\nPETITUM:\n[Susun permohonan konkret dan proporsional berdasarkan bukti serta kewenangan pengadilan].',
  },
  'Legal Opinion': {
    legalBasis: '[Wajib diverifikasi]: peraturan perundang-undangan, putusan, dan sumber hukum lain yang masih berlaku dan relevan.',
    content:
      '1. DUDUK PERKARA:\n[Ringkas fakta dan dokumen yang benar-benar telah diperiksa].\n\n2. ISU HUKUM:\n[Nyatakan pertanyaan hukum yang perlu dijawab].\n\n3. ANALISIS HUKUM:\n[Uraikan sumber yang telah diverifikasi, penerapannya, dan informasi yang masih perlu dikonfirmasi].\n\n4. KESIMPULAN DAN REKOMENDASI:\n[Berikan kesimpulan terbatas pada fakta dan hukum yang diperiksa; cantumkan langkah mitigasi].',
  },
};
