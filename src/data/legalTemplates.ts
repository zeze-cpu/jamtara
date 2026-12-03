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
    legalBasis: 'Pasal 123 HIR / Pasal 147 R.Bg & UU No. 18 Tahun 2003 tentang Advokat',
    content:
      'Yang bertanda tangan di bawah ini memberikan kuasa khusus kepada Advokat pada Kantor Hukum Jamtara untuk mewakili dan membela kepentingan hukum Pemberi Kuasa di hadapan Pengadilan maupun instansi terkait, mengajukan gugatan/jawaban, bukti, saksi, serta menempuh upaya hukum yang sah.',
  },
  Somasi: {
    legalBasis: 'Pasal 1238 & Pasal 1243 KUHPerdata',
    content:
      'Dengan ini kami bertindak selaku Kuasa Hukum Klien menyampaikan Teguran Hukum (Somasi) agar Pihak Penerima Somasi segera memenuhi kewajiban kontraktualnya dalam jangka waktu 7 (tujuh) hari kalender sejak diterimanya surat ini, sebelum kami menempuh jalur hukum perdata maupun pidana.',
  },
  'Surat Gugatan': {
    legalBasis: 'Pasal 1365 KUHPerdata / Pasal 1243 KUHPerdata & Pasal 118 HIR',
    content:
      'POSITA: Menguraikan hubungan hukum antara Penggugat dan Tergugat serta bentuk cidera janji/perbuatan melawan hukum yang menimbulkan kerugian materiil dan immateriil.\n\nPETITUM: Mengabulkan gugatan Penggugat untuk seluruhnya dan menghukum Tergugat membayar ganti kerugian beserta biaya perkara.',
  },
  'Legal Opinion': {
    legalBasis: 'UU Perseroan Terbatas No. 40 Tahun 2007 & KUHPerdata',
    content:
      '1. DUDUK PERKARA: Ringkasan fakta hukum dan dokumen yang diperiksa.\n2. ISU HUKUM: Pertanyaan hukum utama klien.\n3. ANALISIS HUKUM: Telaah peraturan perundang-undangan dan yurisprudensi.\n4. KESIMPULAN & REKOMENDASI: Langkah mitigasi risiko hukum bagi klien.',
  },
};
