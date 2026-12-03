import React, { useState } from 'react';
import {
  Scales,
  ArrowUpRight,
  LockKey,
  ShieldCheck,
  VideoCamera,
  Briefcase,
  FileText,
  Clock,
  CheckCircle,
  ArrowDown,
  Key,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import { Reveal } from './Reveal';

interface LandingPageProps {
  onEnterPortal: () => void;
}

const WORKFLOW_BENTO = [
  {
    span: 'md:col-span-7',
    moduleCode: 'MODUL 01 / PERKARA',
    title: 'Form Registrasi Perkara & Agenda Sidang',
    desc: 'Memudahkan pengacara mencatat nomor perkara, pihak terkait, forum pengadilan, nilai sengketa, jadwal sidang berikutnya, dan pembaruan status penanganan secara terstruktur.',
    highlights: ['Nomor Perkara Terpusat', 'Pantau Jadwal Sidang', 'Catatan Strategi Tim'],
    icon: Briefcase,
  },
  {
    span: 'md:col-span-5',
    moduleCode: 'MODUL 02 / DRAFTING',
    title: 'Form Penyusunan Berkas & Template Hukum',
    desc: 'Susun Gugatan, Eksepsi, Somasi, Surat Kuasa, hingga Legal Opinion lebih cepat dengan tombol isi template hukum otomatis dan pengajuan review.',
    highlights: ['Template Dokumen Baku', 'Daftar Alat Bukti'],
    icon: FileText,
  },
  {
    span: 'md:col-span-5',
    moduleCode: 'MODUL 03 / TIMELOG',
    title: 'Form Log Aktivitas & Jam Kerja Advokat',
    desc: 'Catat durasi pekerjaan harian per nomor perkara agar rekap beban kerja setiap pengacara di kantor tersimpan rapi di database.',
    highlights: ['Rekap Jam Harian', 'Terhubung ke Perkara'],
    icon: Clock,
  },
  {
    span: 'md:col-span-7',
    moduleCode: 'MODUL 04 / SUPERVISI',
    title: 'Inspeksi & Persetujuan Langsung Kepala Pengacara',
    desc: 'Kepala Pengacara dapat meninjau seluruh draf yang menunggu persetujuan, memberi catatan arahan langsung, serta menyetujui atau meminta revisi berkas tanpa hambatan sandi ruangan.',
    highlights: ['Masuk Ruang Tanpa Sandi', 'Catatan Arahan Langsung', 'Status Review Real-Time'],
    icon: ShieldCheck,
  },
];

const OFFICE_PILLARS = [
  {
    code: '01 / RUANG BERSANDI',
    title: 'Privasi Ruang Kerja Tiap Pengacara',
    desc: 'Setiap ruang kerja advokat (R-101, R-102, R-103) dilindungi sandi ruangan tersendiri. Pengacara wajib memverifikasi sandi ruang sebelum membuka atau mengisi berkas kerja.',
    icon: LockKey,
  },
  {
    code: '02 / OTORITAS KEPALA',
    title: 'Kepala Pengacara Masuk Tanpa Sandi',
    desc: 'Khusus peran Kepala Pengacara, sistem memberikan akses supervisi langsung ke seluruh ruang kerja pengacara tanpa memerlukan sandi ruangan.',
    icon: ShieldCheck,
  },
  {
    code: '03 / ROOM MEETING',
    title: 'Rapat Internal & Gelar Perkara Virtual',
    desc: 'Tersedia room meeting layaknya Zoom di dalam aplikasi untuk rapat internal pengacara, gelar perkara, berbagi layar berkas, dan diskusi tim.',
    icon: VideoCamera,
  },
];

const INTERNAL_ROOMS = [
  {
    code: 'KEPALA',
    name: 'Ruang Kendali Kepala Pengacara',
    pic: 'Dr. Hendra Wijaya, S.H., LL.M.',
    division: 'Direksi & Supervisi Firma',
    accessType: 'KEPALA',
    accessLabel: 'Akses Semua Ruang Tanpa Sandi',
  },
  {
    code: 'R-101',
    name: 'Ruang Kerja 101 — Pidana & Litigasi',
    pic: 'Budi Santoso, S.H., M.H.',
    division: 'Divisi Pidana & Litigasi',
    accessType: 'PENGACARA',
    accessLabel: 'Wajib Sandi Ruang R-101',
  },
  {
    code: 'R-102',
    name: 'Ruang Kerja 102 — Korporasi & Kontrak',
    pic: 'Sari Kusuma, S.H., M.Kn.',
    division: 'Divisi Korporasi & Kontrak',
    accessType: 'PENGACARA',
    accessLabel: 'Wajib Sandi Ruang R-102',
  },
  {
    code: 'R-103',
    name: 'Ruang Kerja 103 — Perdata & HAKI',
    pic: 'Dimas Pratama, S.H.',
    division: 'Divisi Perdata & HAKI',
    accessType: 'PENGACARA',
    accessLabel: 'Wajib Sandi Ruang R-103',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterPortal }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<'KEPALA' | 'PENGACARA'>('KEPALA');
  const [roomFilter, setRoomFilter] = useState<'ALL' | 'KEPALA' | 'PENGACARA'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const navLinks = [
    { href: '#alur-kerja', label: 'Alur Kerja Advokat' },
    { href: '#arsitektur', label: 'Ruang Bersandi' },
    { href: '#meeting', label: 'Room Meeting' },
    { href: '#akses-internal', label: 'Direktori Ruang' },
  ];

  const filteredRooms = INTERNAL_ROOMS.filter((room) => {
    const matchesRole = roomFilter === 'ALL' || room.accessType === roomFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      room.name.toLowerCase().includes(q) ||
      room.pic.toLowerCase().includes(q) ||
      room.code.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <div className="min-h-[100dvh] bg-[#F7F4EC] text-[#0F1F38] relative overflow-x-hidden">
      {/* Subtle fixed paper texture */}
      <div className="jamtara-grain" aria-hidden="true" />

      {/* FLOATING ISLAND NAVIGATION */}
      <header className="fixed top-4 left-0 right-0 z-30 px-4">
        <nav
          aria-label="Navigasi Internal Kantor"
          className="max-w-6xl mx-auto h-16 px-4 sm:px-6 rounded-full bg-[#0B1528]/92 backdrop-blur-xl border border-[#B48A3E]/30 shadow-[0_12px_40px_rgba(11,21,40,0.22)] flex items-center justify-between gap-4"
        >
          <a href="#beranda" className="flex items-center gap-3 shrink-0 group">
            <div className="w-9 h-9 rounded-full bg-[#B48A3E] text-[#0B1528] flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105">
              <Scales weight="light" className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <span className="font-serif-legal text-lg font-semibold tracking-wide text-white">
                JAMTARA
              </span>
              <span className="block text-[10px] tracking-[0.22em] uppercase text-[#D9B46A] mt-0.5">
                Internal Office
              </span>
            </div>
          </a>

          {/* Single-line Desktop Links */}
          <div className="hidden lg:flex items-center gap-7">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-medium tracking-wide text-slate-200 hover:text-[#D9B46A] transition-colors duration-300 whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onEnterPortal}
              className="group hidden sm:inline-flex items-center gap-3 rounded-full bg-[#B48A3E] hover:bg-[#C69C4E] text-[#0B1528] pl-5 pr-1.5 py-1.5 text-xs font-bold tracking-wide transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span>Masuk Portal Kantor</span>
              <span className="w-7 h-7 rounded-full bg-[#0B1528]/15 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                <ArrowUpRight weight="bold" className="w-3.5 h-3.5" />
              </span>
            </button>

            {/* Mobile Hamburger Morph */}
            <button
              type="button"
              aria-label="Toggle Menu"
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center relative cursor-pointer"
            >
              <span
                className={`absolute w-4 h-[1.5px] bg-white transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'
                }`}
              />
              <span
                className={`absolute w-4 h-[1.5px] bg-white transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Full-Screen Glass Menu Overlay */}
      <div
        className={`fixed inset-0 z-20 lg:hidden bg-[#0B1528]/95 backdrop-blur-2xl flex flex-col justify-center px-8 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="space-y-6">
          {navLinks.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              style={{ transitionDelay: `${idx * 60}ms` }}
              className={`block font-serif-legal text-3xl text-white hover:text-[#D9B46A] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
              }`}
            >
              {item.label}
            </a>
          ))}
          <div className="pt-6">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEnterPortal();
              }}
              className="group inline-flex items-center gap-3 rounded-full bg-[#B48A3E] text-[#0B1528] pl-6 pr-2 py-2.5 text-sm font-bold cursor-pointer"
            >
              <span>Masuk Portal Kantor</span>
              <span className="w-8 h-8 rounded-full bg-[#0B1528]/15 flex items-center justify-center">
                <ArrowUpRight weight="bold" className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: HERO (Editorial Split, min-h-[100dvh], pt-24 cap) */}
      <section
        id="beranda"
        className="min-h-[100dvh] bg-[#0B1528] text-[#F7F4EC] pt-24 pb-16 px-4 sm:px-6 flex items-center relative overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 25%, rgba(180,138,62,0.35) 0%, transparent 45%), radial-gradient(circle at 85% 75%, rgba(30,58,95,0.65) 0%, transparent 50%)',
          }}
        />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
          {/* Left Copy Column (Max 4 elements, strictly internal lawyer focus) */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold border border-[#B48A3E]/40 bg-[#B48A3E]/10 text-[#E6C98A]">
                Portal Internal Pengacara • Kantor Hukum Jamtara
              </span>
            </div>

            <h1 className="font-serif-legal text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.12] text-white">
              Ruang Kerja Advokat,{' '}
              <span className="italic font-medium text-[#D9B46A] pb-1 inline-block">
                Terintegrasi.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-[46ch]">
              Sistem internal kantor bagi seluruh pengacara untuk mengelola perkara, menyusun berkas bersandi, dan rapat tim secara langsung.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onEnterPortal}
                className="group inline-flex items-center gap-3 rounded-full bg-[#B48A3E] hover:bg-[#C69C4E] text-[#0B1528] pl-6 pr-2 py-2.5 text-sm font-bold transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <span>Masuk Portal Kantor</span>
                <span className="w-8 h-8 rounded-full bg-[#0B1528]/15 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                  <ArrowUpRight weight="bold" className="w-4 h-4" />
                </span>
              </button>

              <a
                href="#alur-kerja"
                className="group inline-flex items-center gap-2.5 rounded-full border border-white/25 hover:border-[#D9B46A]/60 bg-white/5 hover:bg-white/10 text-white px-6 py-3 text-sm font-medium transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] whitespace-nowrap"
              >
                <span>Lihat Fitur Kantor</span>
                <ArrowDown weight="light" className="w-4 h-4 text-[#D9B46A]" />
              </a>
            </div>
          </div>

          {/* Right Interactive Double-Bezel Office Access Preview */}
          <div className="lg:col-span-6">
            <div className="p-2 rounded-[2rem] bg-white/[0.04] ring-1 ring-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
              <div className="rounded-[calc(2rem-0.5rem)] bg-[#101D34] p-5 sm:p-7 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)] space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                  <div>
                    <div className="font-mono-code text-[11px] text-[#D9B46A] uppercase tracking-wider">
                      Simulasi Hak Akses Internal
                    </div>
                    <div className="font-serif-legal text-xl font-semibold text-white mt-0.5">
                      Pintu Ruang Kerja Pengacara
                    </div>
                  </div>

                  {/* Interactive Role Preview Toggle */}
                  <div className="inline-flex rounded-full bg-[#0B1528] p-1 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setPreviewRole('KEPALA')}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all duration-300 cursor-pointer ${
                        previewRole === 'KEPALA'
                          ? 'bg-[#B48A3E] text-[#0B1528]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Kepala Pengacara
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewRole('PENGACARA')}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all duration-300 cursor-pointer ${
                        previewRole === 'PENGACARA'
                          ? 'bg-white text-[#0B1528]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Pengacara
                    </button>
                  </div>
                </div>

                {/* 3 Office Rooms Preview */}
                <div className="space-y-2.5">
                  {[
                    { code: 'R-101', label: 'Ruang Kerja Pidana & Litigasi', owner: 'Budi Santoso, S.H., M.H.' },
                    { code: 'R-102', label: 'Ruang Kerja Korporasi & Kontrak', owner: 'Sari Kusuma, S.H., M.Kn.' },
                    { code: 'R-103', label: 'Ruang Kerja Perdata & HAKI', owner: 'Dimas Pratama, S.H.' },
                  ].map((r) => (
                    <div
                      key={r.code}
                      className="rounded-2xl bg-[#0B1528]/80 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-[11px] text-[#D9B46A]">{r.code}</span>
                          <span className="text-xs sm:text-sm font-semibold text-white truncate">
                            {r.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{r.owner}</div>
                      </div>

                      {previewRole === 'KEPALA' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B48A3E]/20 border border-[#B48A3E]/50 text-[#E6C98A] text-[11px] font-semibold shrink-0">
                          <ShieldCheck weight="light" className="w-3.5 h-3.5" />
                          Masuk Tanpa Sandi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-200 text-[11px] font-medium shrink-0">
                          <LockKey weight="light" className="w-3.5 h-3.5 text-amber-300" />
                          Wajib Sandi Ruang
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Internal Meeting Wing Strip */}
                <div className="rounded-2xl bg-emerald-950/50 border border-emerald-500/30 px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                      <VideoCamera weight="light" className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Room Meeting Internal Firma
                      </div>
                      <div className="text-[11px] text-emerald-300 font-mono-code">
                        JMT-RAPAT-PARTNER • Gelar Perkara &amp; Diskusi Tim
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onEnterPortal}
                    className="text-xs font-semibold text-emerald-300 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    Buka →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: INTERNAL LAWYER WORKFLOWS (Asymmetrical Bento, Double-Bezel) */}
      <section id="alur-kerja" className="py-24 md:py-32 px-4 sm:px-6 bg-[#F7F4EC]">
        <div className="max-w-7xl mx-auto space-y-14">
          <Reveal>
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold bg-[#0F1F38]/5 text-[#8A6420] border border-[#B48A3E]/30">
                Fasilitas Kerja Internal
              </span>
              <h2 className="font-serif-legal text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[#0F1F38]">
                Dirancang khusus agar pekerjaan pengacara lebih cepat dan rapi.
              </h2>
              <p className="text-base text-slate-600 leading-relaxed max-w-[58ch]">
                Seluruh form perkara, penyusunan berkas hukum, log jam kerja, hingga alur review Kepala Pengacara tersedia dalam satu ruang kerja terpusat.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {WORKFLOW_BENTO.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <Reveal key={item.moduleCode} delayMs={idx * 90} className={item.span}>
                  <div className="h-full p-1.5 rounded-[2rem] bg-[#0F1F38]/[0.04] ring-1 ring-[#0F1F38]/10">
                    <div className="h-full rounded-[calc(2rem-0.375rem)] bg-white p-7 sm:p-9 shadow-[0_12px_35px_rgba(15,31,56,0.05)] flex flex-col justify-between gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono-code text-[11px] font-semibold tracking-wider text-[#8A6420] uppercase">
                            {item.moduleCode}
                          </span>
                          <div className="w-10 h-10 rounded-full bg-[#F7F4EC] border border-[#E4DEC9] flex items-center justify-center text-[#0F1F38]">
                            <IconComp weight="light" className="w-5 h-5" />
                          </div>
                        </div>

                        <h3 className="font-serif-legal text-2xl sm:text-3xl font-semibold text-[#0F1F38] leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed max-w-[56ch]">
                          {item.desc}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFE9D8]">
                        {item.highlights.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F4EC] text-xs font-medium text-[#0F1F38]"
                          >
                            <CheckCircle weight="light" className="w-3.5 h-3.5 text-[#B48A3E]" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: OFFICE SECURITY & INTERNAL ZOOM-LIKE MEETING */}
      <section
        id="arsitektur"
        className="py-24 md:py-32 px-4 sm:px-6 bg-[#0F1F38] text-[#F7F4EC] relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto space-y-14 relative z-10">
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold bg-[#B48A3E]/15 text-[#E6C98A] border border-[#B48A3E]/35">
                  Tata Kelola Ruang Kerja
                </span>
                <h2 className="font-serif-legal text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-white">
                  Privasi ruang advokat dengan supervisi langsung Kepala Pengacara.
                </h2>
              </div>

              <button
                type="button"
                onClick={onEnterPortal}
                className="group self-start lg:self-auto inline-flex items-center gap-3 rounded-full bg-[#B48A3E] hover:bg-[#C69C4E] text-[#0B1528] pl-6 pr-2 py-2.5 text-sm font-bold transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <span>Masuk Portal Kantor</span>
                <span className="w-8 h-8 rounded-full bg-[#0B1528]/15 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                  <ArrowUpRight weight="bold" className="w-4 h-4" />
                </span>
              </button>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {OFFICE_PILLARS.map((pillar, idx) => {
              const IconComp = pillar.icon;
              return (
                <Reveal key={pillar.code} delayMs={idx * 100}>
                  <div className="h-full p-1.5 rounded-[2rem] bg-white/[0.04] ring-1 ring-white/10">
                    <div className="h-full rounded-[calc(2rem-0.375rem)] bg-[#0B1528] p-7 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col justify-between gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-code text-[11px] text-[#D9B46A]">
                            {pillar.code}
                          </span>
                          <div className="w-10 h-10 rounded-full bg-[#B48A3E]/15 border border-[#B48A3E]/30 flex items-center justify-center text-[#E6C98A]">
                            <IconComp weight="light" className="w-5 h-5" />
                          </div>
                        </div>
                        <h3 className="font-serif-legal text-2xl font-semibold text-white leading-snug">
                          {pillar.title}
                        </h3>
                        <p className="text-sm text-slate-300 leading-relaxed">{pillar.desc}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Dedicated Internal Meeting Wing */}
          <Reveal delayMs={120}>
            <div id="meeting" className="p-2 rounded-[2rem] bg-white/[0.05] ring-1 ring-white/15">
              <div className="rounded-[calc(2rem-0.5rem)] bg-gradient-to-br from-[#10233F] to-[#0B1528] p-7 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                    <VideoCamera weight="light" className="w-3.5 h-3.5" />
                    Room Meeting Internal
                  </span>
                  <h3 className="font-serif-legal text-2xl sm:text-4xl font-semibold text-white leading-tight">
                    Koordinasi Tim Pengacara &amp; Gelar Perkara Tanpa Pindah Aplikasi.
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-[56ch]">
                    Setiap pengacara dan Kepala Pengacara dapat langsung membuka ruang rapat video ala Zoom untuk membahas strategi pembuktian, berbagi layar draf gugatan, serta mencatat keputusan di chat rapat.
                  </p>
                </div>

                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  {[
                    { code: 'JMT-RAPAT-PARTNER', label: 'Rapat Evaluasi Partner' },
                    { code: 'JMT-SIDANG-01', label: 'Gelar Perkara & Sidang' },
                    { code: 'JMT-MEDIASI-02', label: 'Koordinasi Lintas Divisi' },
                    { code: 'BUAT ROOM', label: 'Room Diskusi Baru' },
                  ].map((m) => (
                    <div
                      key={m.code}
                      className="rounded-2xl bg-[#0B1528]/90 border border-white/10 p-4"
                    >
                      <div className="font-mono-code text-[10px] text-emerald-300">{m.code}</div>
                      <div className="text-xs font-semibold text-white mt-1">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 4: INTERNAL ROOM DIRECTORY & ACCESS GUIDE (No Client Forms) */}
      <section id="akses-internal" className="py-24 md:py-32 px-4 sm:px-6 bg-[#F7F4EC]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Internal Policy & Managing Partner Note */}
          <Reveal className="lg:col-span-5 space-y-6">
            <span className="inline-flex rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold bg-[#0F1F38]/5 text-[#8A6420] border border-[#B48A3E]/30">
              Panduan Akses Internal
            </span>
            <h2 className="font-serif-legal text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-[#0F1F38]">
              Direktori Ruang Kerja &amp; Kebijakan Sandi Kantor.
            </h2>

            <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
              <div className="flex items-start gap-3">
                <Key weight="light" className="w-5 h-5 text-[#B48A3E] shrink-0 mt-0.5" />
                <span>
                  <strong>Advokat / Pengacara:</strong> Gunakan akun masing-masing lalu masukkan sandi ruang kerja untuk membuka form perkara dan draf berkas.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck weight="light" className="w-5 h-5 text-[#B48A3E] shrink-0 mt-0.5" />
                <span>
                  <strong>Kepala Pengacara:</strong> Dapat masuk ke seluruh ruang kerja pengacara secara langsung tanpa sandi ruangan untuk melakukan supervisi.
                </span>
              </div>
            </div>

            <blockquote className="rounded-[1.5rem] bg-white border border-[#E4DEC9] p-6 space-y-3">
              <p className="font-serif-legal italic text-lg text-[#0F1F38] leading-relaxed">
                “Portal ini dibangun agar setiap advokat Jamtara bekerja lebih terarah—dokumen aman dalam ruang bersandi, namun tetap terkoordinasi dalam satu rapat internal.”
              </p>
              <footer className="text-xs font-semibold text-[#8A6420]">
                Dr. Hendra Wijaya, S.H., LL.M. — Kepala Pengacara Jamtara
              </footer>
            </blockquote>
          </Reveal>

          {/* Right Double-Bezel Interactive Internal Room Directory */}
          <Reveal delayMs={100} className="lg:col-span-7">
            <div className="p-2 rounded-[2rem] bg-[#0F1F38]/[0.04] ring-1 ring-[#0F1F38]/10">
              <div className="rounded-[calc(2rem-0.5rem)] bg-white p-6 sm:p-8 shadow-[0_18px_45px_rgba(15,31,56,0.06)] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">
                      Daftar Ruang Internal Kantor
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Cari divisi atau penanggung jawab ruang kerja Anda sebelum masuk portal.
                    </p>
                  </div>

                  {/* Role Filter Pills */}
                  <div className="inline-flex rounded-full bg-[#F7F4EC] p-1 border border-[#E4DEC9] self-start">
                    {[
                      { id: 'ALL', label: 'Semua' },
                      { id: 'KEPALA', label: 'Kepala' },
                      { id: 'PENGACARA', label: 'Pengacara' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRoomFilter(f.id as 'ALL' | 'KEPALA' | 'PENGACARA')}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          roomFilter === f.id
                            ? 'bg-[#0F1F38] text-white'
                            : 'text-slate-600 hover:text-[#0F1F38]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Input with Explicit Label */}
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="internal-room-search"
                    className="text-xs font-semibold uppercase tracking-wider text-[#0F1F38]"
                  >
                    Cari Nama Pengacara atau Kode Ruangan
                  </label>
                  <div className="relative">
                    <MagnifyingGlass
                      weight="light"
                      className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2"
                    />
                    <input
                      id="internal-room-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="cth: R-101, Pidana, atau Budi Santoso"
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#FAF8F3] pl-10 pr-4 py-2.5 text-sm text-[#0F1F38] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
                    />
                  </div>
                </div>

                {/* Room List */}
                <div className="space-y-2.5">
                  {filteredRooms.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-slate-600">
                      Tidak ada ruang internal yang cocok dengan pencarian Anda.
                    </div>
                  ) : (
                    filteredRooms.map((room) => (
                      <div
                        key={room.code}
                        className="rounded-2xl border border-[#E4DEC9] bg-[#FAF8F3] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0F1F38] text-[#E6C98A]">
                              {room.code}
                            </span>
                            <span className="text-sm font-semibold text-[#0F1F38]">
                              {room.name}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-1">
                            Penanggung Jawab: <strong>{room.pic}</strong> • {room.division}
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 self-start sm:self-center ${
                            room.accessType === 'KEPALA'
                              ? 'bg-[#B48A3E]/20 text-[#7D5817] border border-[#B48A3E]/40'
                              : 'bg-white text-[#0F1F38] border border-[#CBD5E1]'
                          }`}
                        >
                          {room.accessType === 'KEPALA' ? (
                            <ShieldCheck weight="light" className="w-3.5 h-3.5" />
                          ) : (
                            <LockKey weight="light" className="w-3.5 h-3.5 text-[#8A6420]" />
                          )}
                          {room.accessLabel}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE9D8]">
                  <span className="text-xs text-slate-600">
                    Portal ini khusus untuk staf advokat &amp; Kepala Pengacara Kantor Hukum Jamtara.
                  </span>
                  <button
                    type="button"
                    onClick={onEnterPortal}
                    className="group inline-flex items-center gap-3 rounded-full bg-[#0F1F38] hover:bg-[#193055] text-white pl-6 pr-2 py-2.5 text-sm font-semibold transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    <span>Masuk Portal Kantor</span>
                    <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight weight="bold" className="w-4 h-4" />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0B1528] text-slate-300 border-t border-[#B48A3E]/25 py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#B48A3E] text-[#0B1528] flex items-center justify-center">
              <Scales weight="light" className="w-5 h-5" />
            </div>
            <div>
              <div className="font-serif-legal text-lg font-semibold text-white">
                Kantor Hukum Jamtara
              </div>
              <div className="text-xs text-slate-400">
                Sistem Kerja Internal Advokat, Supervisi Kepala Pengacara &amp; Rapat Firma.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <a href="#alur-kerja" className="hover:text-[#D9B46A] transition-colors">
              Alur Kerja Advokat
            </a>
            <a href="#arsitektur" className="hover:text-[#D9B46A] transition-colors">
              Ruang Bersandi
            </a>
            <a href="#meeting" className="hover:text-[#D9B46A] transition-colors">
              Room Meeting
            </a>
            <button
              type="button"
              onClick={onEnterPortal}
              className="rounded-full border border-[#B48A3E]/50 text-[#E6C98A] hover:bg-[#B48A3E] hover:text-[#0B1528] px-4 py-1.5 font-semibold transition-all duration-300 cursor-pointer whitespace-nowrap"
            >
              Masuk Portal Kantor
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
