import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  LockKey,
  ShieldCheck,
  VideoCamera,
  BookOpenText,
  FileText,
  ClockCounterClockwise,
  CheckCircle,
  Key,
  MagnifyingGlass,
  Gavel,
} from '@phosphor-icons/react';
import { JamtaraCrest } from './JamtaraCrest';
import { Reveal } from './Reveal';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  onEnterPortal: () => void;
}

const LEGAL_WORKFLOW_STACK = [
  {
    id: 'wf-01',
    num: '01',
    code: 'Legal Officer & Litigasi',
    title: 'Buku Register Perkara & Agenda Persidangan',
    desc: 'Instrumen kerja internal bagi advokat dan Legal Officer Jamtara untuk mencatat nomor registrasi perkara pengadilan, pihak terkait, objek sengketa, serta jadwal sidang berikutnya agar tidak ada agenda yang terlewat.',
    highlights: ['Nomor Perkara Pengadilan', 'Jadwal Sidang & BAP', 'Ringkasan Duduk Perkara'],
    icon: Gavel,
  },
  {
    id: 'wf-02',
    num: '02',
    code: 'Legal Opinion & Drafting',
    title: 'Penyusunan Legal Opinion, Gugatan & Somasi',
    desc: 'Penulisan Surat Kuasa Khusus, Somasi, Gugatan, Eksepsi, Pledoi, dan Legal Opinion langsung di ruang kerja dengan dasar pasal acuan serta inventaris alat bukti terstruktur.',
    highlights: ['Format Hukum Baku', 'Dasar Pasal & Alat Bukti', 'Ajukan Telaah Partner'],
    icon: FileText,
  },
  {
    id: 'wf-03',
    num: '03',
    code: 'Legal Due Diligence',
    title: 'Catatan Kerja, Uji Tuntas & Jam Penanganan',
    desc: 'Pencatatan proses Legal Due Diligence, pemeriksaan dokumen korporasi, serta log jam penanganan perkara harian sebagai rekam dinas resmi tiap advokat Jamtara.',
    highlights: ['Log Uji Tuntas', 'Rekap Jam Advokat', 'Arsip Terpusat Kantor'],
    icon: ClockCounterClockwise,
  },
  {
    id: 'wf-04',
    num: '04',
    code: 'Pengawasan Partner',
    title: 'Telaah Mutu & Pengesahan Kepala Pengacara',
    desc: 'Kepala Pengacara memeriksa berkas Legal Opinion dan draf litigasi yang diajukan rekanan advokat, mencantumkan catatan koreksi hukum, serta mengesahkan dokumen tanpa hambatan sandi ruangan.',
    highlights: ['Masuk Kamar Tanpa Sandi', 'Catatan Koreksi Hukum', 'Status Pengesahan Berkas'],
    icon: ShieldCheck,
  },
];

const INTERNAL_CHAMBERS = [
  {
    code: 'KEPALA',
    name: 'Ruang Kendali Kepala Pengacara',
    pic: 'Dr. Hendra Wijaya, S.H., LL.M.',
    division: 'Pimpinan Firma & Pengawasan Mutu',
    accessType: 'KEPALA',
    accessLabel: 'Otoritas Supervisi (Tanpa Sandi)',
  },
  {
    code: 'R-101',
    name: 'Kamar Kerja 101: Pidana & Praperadilan',
    pic: 'Budi Santoso, S.H., M.H.',
    division: 'Divisi Pidana & Litigasi',
    accessType: 'PENGACARA',
    accessLabel: 'Terkunci Sandi Kamar R-101',
  },
  {
    code: 'R-102',
    name: 'Kamar Kerja 102: Legal Due Diligence & Korporasi',
    pic: 'Sari Kusuma, S.H., M.Kn.',
    division: 'Divisi Legal Officer & Kontrak',
    accessType: 'PENGACARA',
    accessLabel: 'Terkunci Sandi Kamar R-102',
  },
  {
    code: 'R-103',
    name: 'Kamar Kerja 103: Perdata, Legal Opinion & HAKI',
    pic: 'Dimas Pratama, S.H.',
    division: 'Divisi Perdata & Legal Consultant',
    accessType: 'PENGACARA',
    accessLabel: 'Terkunci Sandi Kamar R-103',
  },
];

const MANIFESTO_TEXT =
  'Fiat Justitia Et Pereat Mundus: menjaga rahasia jabatan advokat lewat kamar bersandi, membuka jalan pengawasan Kepala Pengacara tanpa sandi, dan menyatukan tim dalam gelar perkara virtual.';

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterPortal }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<'KEPALA' | 'PENGACARA'>('KEPALA');
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);
  const [chamberFilter, setChamberFilter] = useState<'ALL' | 'KEPALA' | 'PENGACARA'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const navLinks = [
    { href: '#meja-kerja', label: 'Meja Kerja Advokat' },
    { href: '#kerahasiaan', label: 'Kerahasiaan Berkas' },
    { href: '#sidang-virtual', label: 'Gelar Perkara' },
    { href: '#direktori', label: 'Direktori Kamar' },
  ];

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.to('.jamtara-scroll-progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.2,
        },
      });

      gsap.fromTo(
        '.hero-stagger',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.to('.hero-chambers-card', {
          y: -28,
          ease: 'none',
          scrollTrigger: {
            trigger: '#beranda',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8,
          },
        });

        const cards = gsap.utils.toArray<HTMLElement>('.wf-stack-card');
        cards.forEach((card, idx) => {
          ScrollTrigger.create({
            trigger: card,
            start: 'top 42%',
            end: 'bottom 42%',
            onEnter: () => setActiveWorkflowIdx(idx),
            onEnterBack: () => setActiveWorkflowIdx(idx),
          });

          if (idx < cards.length - 1) {
            gsap.to(card, {
              scale: 0.97,
              opacity: 0.78,
              ease: 'none',
              scrollTrigger: {
                trigger: cards[idx + 1],
                start: 'top 75%',
                end: 'top 25%',
                scrub: 0.5,
              },
            });
          }
        });

        gsap.fromTo(
          '.manifesto-word',
          { opacity: 0.18 },
          {
            opacity: 1,
            stagger: 0.06,
            ease: 'none',
            scrollTrigger: {
              trigger: '.manifesto-container',
              start: 'top 78%',
              end: 'top 28%',
              scrub: 0.6,
            },
          }
        );
      });

      mm.add('(max-width: 1023px)', () => {
        gsap.fromTo(
          '.manifesto-word',
          { opacity: 0.2 },
          {
            opacity: 1,
            stagger: 0.02,
            duration: 0.45,
            scrollTrigger: {
              trigger: '.manifesto-container',
              start: 'top 84%',
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const filteredChambers = INTERNAL_CHAMBERS.filter((chamber) => {
    const matchesRole = chamberFilter === 'ALL' || chamber.accessType === chamberFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      chamber.name.toLowerCase().includes(q) ||
      chamber.pic.toLowerCase().includes(q) ||
      chamber.code.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const scrollToWorkflow = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div
      ref={rootRef}
      className="min-h-[100dvh] bg-[#F8FAFC] text-[#0B182B] relative overflow-x-clip"
    >
      <div className="jamtara-grain" aria-hidden="true" />

      {/* TOP SCROLL PROGRESS LINE */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-40 bg-transparent pointer-events-none">
        <div className="jamtara-scroll-progress h-full w-full origin-left scale-x-0 bg-[#38BDF8]" />
      </div>

      {/* INSTITUTIONAL TOP BAR */}
      <header className="fixed top-0 left-0 right-0 z-30 bg-[#0B182B]/95 backdrop-blur-md border-b border-white/10">
        <nav
          aria-label="Navigasi Internal Kantor Hukum Jamtara"
          className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4"
        >
          <a href="#beranda" className="flex items-center gap-3 shrink-0">
            <JamtaraCrest className="w-10 h-10" />
            <div className="leading-none">
              <span className="font-serif-legal text-base sm:text-lg font-semibold tracking-wide text-white">
                KANTOR HUKUM JAMTARA
              </span>
              <span className="block text-[10px] tracking-[0.14em] uppercase text-slate-400 mt-0.5 font-mono-code">
                Sistem Manajemen Internal
              </span>
            </div>
          </a>

          <div className="hidden lg:flex items-center gap-7">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-medium tracking-wide text-slate-300 hover:text-white transition-colors duration-200 whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onEnterPortal}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-white hover:bg-slate-100 active:scale-[0.98] text-[#0B182B] px-5 py-2 text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              Masuk
            </button>

            <button
              type="button"
              aria-label="Menu Navigasi"
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden w-10 h-10 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center relative cursor-pointer"
            >
              <span
                className={`absolute w-4 h-[1.5px] bg-white transition-all duration-300 ${
                  menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'
                }`}
              />
              <span
                className={`absolute w-4 h-[1.5px] bg-white transition-all duration-300 ${
                  menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 z-20 lg:hidden bg-[#0B182B]/98 backdrop-blur-xl flex flex-col justify-center px-8 transition-opacity duration-300 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="space-y-6">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="block font-serif-legal text-2xl text-white hover:text-[#7DD3FC] transition-colors"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEnterPortal();
              }}
              className="inline-flex items-center justify-center rounded-lg bg-white text-[#0B182B] px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Masuk
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: HERO */}
      <section
        id="beranda"
        className="min-h-[100dvh] bg-[#0B182B] text-white pt-24 pb-20 px-4 sm:px-6 flex items-center relative overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 24%, rgba(2,132,199,0.32) 0%, transparent 48%), radial-gradient(circle at 86% 78%, rgba(15,32,56,0.9) 0%, transparent 55%)',
          }}
        />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
          <div className="lg:col-span-6 space-y-6">
            <div className="hero-stagger">
              <span className="inline-block text-[11px] uppercase tracking-[0.18em] font-semibold text-[#7DD3FC]">
                Fiat Justitia Et Pereat Mundus
              </span>
            </div>

            <h1 className="hero-stagger font-serif-legal text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.12] text-white text-balance">
              Ketertiban Berkas,{' '}
              <span className="italic font-medium text-[#7DD3FC] pb-1 inline-block">
                Kehormatan Advokat.
              </span>
            </h1>

            <p className="hero-stagger text-base sm:text-lg text-slate-300 leading-relaxed max-w-[46ch] text-pretty">
              Portal internal Kantor Hukum Jamtara bagi advokat untuk Legal Officer, Legal Due Diligence, Legal Opinion, dan gelar perkara.
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onEnterPortal}
                className="inline-flex items-center justify-center rounded-lg bg-white hover:bg-slate-100 active:scale-[0.98] text-[#0B182B] px-7 py-3 text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shadow-xs"
              >
                Masuk
              </button>

              <a
                href="#meja-kerja"
                className="inline-flex items-center justify-center rounded-lg border border-white/20 hover:border-white/40 bg-white/[0.04] hover:bg-white/[0.08] text-white px-6 py-3 text-sm font-medium transition-colors duration-200 whitespace-nowrap"
              >
                Tata Tertib Ruang
              </a>
            </div>
          </div>

          {/* Right Institutional Chambers Gate */}
          <div className="lg:col-span-6 hero-stagger">
            <div className="hero-chambers-card rounded-2xl bg-[#0F2038] border border-white/12 p-5 sm:p-7 shadow-[0_24px_60px_rgba(5,12,24,0.45)] will-change-transform space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3.5">
                  <JamtaraCrest className="w-11 h-11 shrink-0" />
                  <div>
                    <div className="font-mono-code text-[10px] uppercase tracking-wider text-slate-400">
                      Hak Akses Kamar Kerja
                    </div>
                    <div className="font-serif-legal text-xl font-semibold text-white mt-0.5">
                      Kantor Hukum Jamtara
                    </div>
                  </div>
                </div>

                <div className="inline-flex rounded-lg bg-[#0B182B] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setPreviewRole('KEPALA')}
                    className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      previewRole === 'KEPALA'
                        ? 'bg-white text-[#0B182B]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Kepala Pengacara
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewRole('PENGACARA')}
                    className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      previewRole === 'PENGACARA'
                        ? 'bg-white text-[#0B182B]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Advokat
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  { code: 'R-101', label: 'Kamar Advokat Pidana & Praperadilan', owner: 'Budi Santoso, S.H., M.H.' },
                  { code: 'R-102', label: 'Kamar Legal Due Diligence & Korporasi', owner: 'Sari Kusuma, S.H., M.Kn.' },
                  { code: 'R-103', label: 'Kamar Perdata, Legal Opinion & HAKI', owner: 'Dimas Pratama, S.H.' },
                ].map((r) => (
                  <div
                    key={r.code}
                    className="rounded-xl bg-[#0B182B]/85 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-code text-[11px] text-[#7DD3FC]">{r.code}</span>
                        <span className="text-xs sm:text-sm font-semibold text-white truncate">
                          {r.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{r.owner}</div>
                    </div>

                    {previewRole === 'KEPALA' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0284C7]/20 border border-[#38BDF8]/35 text-[#BAE6FD] text-[11px] font-medium shrink-0">
                        <ShieldCheck weight="light" className="w-3.5 h-3.5" />
                        Tanpa Sandi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/15 text-slate-200 text-[11px] font-medium shrink-0">
                        <LockKey weight="light" className="w-3.5 h-3.5 text-[#D4A039]" />
                        Wajib Sandi Kamar
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#0B182B]/90 border border-white/10 px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white/[0.06] border border-white/10 text-[#7DD3FC] flex items-center justify-center shrink-0">
                    <VideoCamera weight="light" className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Forum Gelar Perkara &amp; Rapat Rekanan
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-code">
                      JMT-RAPAT-PARTNER
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onEnterPortal}
                  className="rounded-md border border-white/15 hover:bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
                >
                  Buka Ruang
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: PINNED SPLIT + STACKING CARDS */}
      <section id="meja-kerja" className="scroll-mt-20 pt-24 pb-28 md:pt-32 md:pb-36 px-4 sm:px-6 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <h2 className="font-serif-legal text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[#0B182B] text-balance">
              Meja kerja advokat tersusun dalam satu alur.
            </h2>
            <p className="text-base text-slate-600 leading-relaxed max-w-[46ch]">
              Empat instrumen inti yang memudahkan tugas Legal Officer, Legal Due Diligence, Legal Opinion, dan pengawasan Kepala Pengacara.
            </p>

            <div className="space-y-2 pt-2">
              {LEGAL_WORKFLOW_STACK.map((item, idx) => {
                const isActive = activeWorkflowIdx === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToWorkflow(item.id)}
                    className={`w-full text-left rounded-xl px-4 py-3 border transition-all duration-300 flex items-center gap-3 cursor-pointer ${
                      isActive
                        ? 'bg-[#0B182B] text-white border-[#0B182B] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-[#0B182B]'
                    }`}
                  >
                    <span
                      className={`font-mono-code text-xs font-semibold ${
                        isActive ? 'text-[#7DD3FC]' : 'text-slate-400'
                      }`}
                    >
                      {item.num}
                    </span>
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-8 lg:space-y-10 pb-6">
            {LEGAL_WORKFLOW_STACK.map((item, idx) => {
              const IconComp = item.icon;
              const stickyOffsets = ['lg:top-24', 'lg:top-28', 'lg:top-32', 'lg:top-36'];
              return (
                <article
                  id={item.id}
                  key={item.id}
                  className={`wf-stack-card lg:sticky ${stickyOffsets[idx]} will-change-transform`}
                >
                  <div className="rounded-2xl bg-white border border-slate-200/90 p-7 sm:p-9 shadow-[0_20px_50px_rgba(11,24,43,0.07)] space-y-5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-md bg-[#0B182B] text-[#7DD3FC] font-mono-code text-xs font-semibold flex items-center justify-center">
                          {item.num}
                        </span>
                        <span className="font-mono-code text-xs font-medium text-slate-500">
                          {item.code}
                        </span>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-[#0B182B]">
                        <IconComp weight="light" className="w-5 h-5" />
                      </div>
                    </div>

                    <h3 className="font-serif-legal text-2xl sm:text-3xl font-semibold text-[#0B182B] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-[60ch]">
                      {item.desc}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                      {item.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-700"
                        >
                          <CheckCircle weight="light" className="w-3.5 h-3.5 text-[#0284C7]" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: SCRUBBED MANIFESTO + ASYMMETRIC GOVERNANCE PAIR */}
      <section
        id="kerahasiaan"
        className="scroll-mt-20 pt-24 pb-28 md:pt-32 md:pb-36 px-4 sm:px-6 bg-[#0B182B] text-white relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto space-y-16 relative z-10">
          <div className="manifesto-container max-w-5xl">
            <p className="font-serif-legal text-3xl sm:text-5xl font-medium tracking-tight leading-[1.22] text-white">
              {MANIFESTO_TEXT.split(' ').map((word, idx) => (
                <span key={idx} className="manifesto-word opacity-18 inline-block mr-[0.26em]">
                  {word}
                </span>
              ))}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <Reveal delayMs={60} className="md:col-span-7">
              <div className="h-full rounded-2xl bg-[#0F2038] border border-white/10 p-7 sm:p-9 flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#7DD3FC]">
                    Rahasia Jabatan Advokat
                  </span>
                  <div className="w-10 h-10 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#7DD3FC]">
                    <LockKey weight="light" className="w-5 h-5" />
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="font-serif-legal text-2xl sm:text-3xl font-semibold text-white leading-snug">
                    Kamar Advokat Terproteksi Sandi
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-[54ch]">
                    Setiap kamar kerja advokat (R-101, R-102, R-103) terkunci dengan sandi ruangan tersendiri untuk menjaga kerahasiaan berkas perkara, dokumen Legal Due Diligence, serta draf Legal Opinion.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={140} className="md:col-span-5">
              <div className="h-full rounded-2xl bg-[#122746] border border-[#38BDF8]/25 p-7 sm:p-9 flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#7DD3FC]">
                    Wewenang Pimpinan Firma
                  </span>
                  <div className="w-10 h-10 rounded-lg bg-[#0284C7]/20 border border-[#38BDF8]/30 flex items-center justify-center text-white">
                    <ShieldCheck weight="light" className="w-5 h-5" />
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="font-serif-legal text-2xl sm:text-3xl font-semibold text-white leading-snug">
                    Kepala Pengacara Masuk Tanpa Sandi
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Kepala Pengacara memegang otoritas pengawasan untuk memasuki seluruh kamar kerja pengacara secara langsung tanpa memerlukan sandi ruangan.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Dedicated Internal Gelar Perkara Virtual Room */}
          <Reveal delayMs={120}>
            <div
              id="sidang-virtual"
              className="scroll-mt-20 rounded-2xl bg-[#0F2038] border border-white/12 p-7 sm:p-10 grid lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#7DD3FC]">
                  <VideoCamera weight="light" className="w-4 h-4" />
                  Forum Musyawarah &amp; Gelar Perkara
                </div>
                <h3 className="font-serif-legal text-2xl sm:text-4xl font-semibold text-white leading-tight text-balance">
                  Ruang Rapat Virtual Internal Rekanan &amp; Kepala Pengacara.
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed max-w-[56ch]">
                  Sarana rapat internal untuk membedah posita dan petitum gugatan, membahas temuan Legal Due Diligence, berbagi layar berkas, dan mencatat keputusan rapat.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onEnterPortal}
                    className="inline-flex items-center justify-center rounded-lg bg-white hover:bg-slate-100 active:scale-[0.98] text-[#0B182B] px-6 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    Masuk
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {[
                  { code: 'JMT-RAPAT-PARTNER', label: 'Rapat Evaluasi Partner' },
                  { code: 'JMT-SIDANG-01', label: 'Gelar Perkara & Sidang' },
                  { code: 'JMT-MEDIASI-02', label: 'Telaah Kontrak & LDD' },
                  { code: 'FORUM BARU', label: 'Buka Ruang Diskusi Baru' },
                ].map((m) => (
                  <div
                    key={m.code}
                    className="rounded-xl bg-[#0B182B] border border-white/10 p-4"
                  >
                    <div className="font-mono-code text-[10px] text-[#7DD3FC]">{m.code}</div>
                    <div className="text-xs font-semibold text-white mt-1">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 4: INTERNAL CHAMBER DIRECTORY & ACCESS RULES */}
      <section id="direktori" className="scroll-mt-20 pt-24 pb-28 md:pt-28 md:pb-36 px-4 sm:px-6 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <Reveal className="lg:col-span-5 space-y-6">
            <span className="inline-block text-[11px] uppercase tracking-[0.18em] font-semibold text-[#0369A1]">
              Ketentuan Masuk Kamar Kerja
            </span>
            <h2 className="font-serif-legal text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-[#0B182B] text-balance">
              Direktori Kamar Advokat &amp; Tata Tertib Sandi.
            </h2>

            <div className="space-y-3.5 text-sm text-slate-700 leading-relaxed">
              <div className="flex items-start gap-3">
                <Key weight="light" className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B182B]">Advokat Divisi:</strong> Wajib masuk menggunakan akun pribadi lalu memasukkan sandi kamar sebelum membuka berkas perkara.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck weight="light" className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B182B]">Kepala Pengacara:</strong> Memiliki hak akses penuh untuk memasuki seluruh kamar kerja pengacara tanpa sandi ruangan.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <BookOpenText weight="light" className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B182B]">Asas Kerahasiaan:</strong> Situs ini diperuntukkan semata-mata bagi advokat dan pimpinan internal Kantor Hukum Jamtara.
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-6 flex items-start gap-4">
              <JamtaraCrest className="w-12 h-12 shrink-0" />
              <div className="space-y-2">
                <p className="font-serif-legal italic text-base text-[#0B182B] leading-relaxed">
                  “Keadilan ditegakkan melalui ketelitian dokumen hukum dan disiplin koordinasi seluruh tim advokat.”
                </p>
                <footer className="text-xs font-semibold text-slate-600">
                  Dr. Hendra Wijaya, S.H., LL.M., Kepala Pengacara Jamtara
                </footer>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={100} className="lg:col-span-7">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-[0_16px_40px_rgba(11,24,43,0.05)] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-legal text-2xl font-semibold text-[#0B182B]">
                    Direktori Kamar Kerja Internal
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Periksa pembagian kamar advokat sebelum masuk ke ruang kerja Anda.
                  </p>
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200 self-start">
                  {[
                    { id: 'ALL', label: 'Semua' },
                    { id: 'KEPALA', label: 'Kepala' },
                    { id: 'PENGACARA', label: 'Advokat' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setChamberFilter(f.id as 'ALL' | 'KEPALA' | 'PENGACARA')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        chamberFilter === f.id
                          ? 'bg-[#0B182B] text-white'
                          : 'text-slate-600 hover:text-[#0B182B]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="internal-chamber-search"
                  className="text-xs font-semibold text-slate-700"
                >
                  Cari Nama Advokat atau Kode Kamar
                </label>
                <div className="relative">
                  <MagnifyingGlass
                    weight="light"
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  />
                  <input
                    id="internal-chamber-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Contoh: R-101, Legal Opinion, Budi Santoso"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-[#0B182B] placeholder:text-slate-400 focus:outline-none focus:border-[#0B182B] focus:ring-2 focus:ring-[#0B182B]/10"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredChambers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-600">
                    Tidak ada kamar kerja internal yang sesuai dengan pencarian.
                  </div>
                ) : (
                  filteredChambers.map((chamber) => (
                    <div
                      key={chamber.code}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0B182B] text-[#7DD3FC]">
                            {chamber.code}
                          </span>
                          <span className="text-sm font-semibold text-[#0B182B]">
                            {chamber.name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Pemegang Kamar: <strong className="text-[#0B182B]">{chamber.pic}</strong> ({chamber.division})
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium shrink-0 self-start sm:self-center ${
                          chamber.accessType === 'KEPALA'
                            ? 'bg-[#0284C7]/10 text-[#0369A1] border border-[#0284C7]/25'
                            : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        {chamber.accessType === 'KEPALA' ? (
                          <ShieldCheck weight="light" className="w-3.5 h-3.5" />
                        ) : (
                          <LockKey weight="light" className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        {chamber.accessLabel}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Akses terbatas hanya untuk advokat dan pimpinan Kantor Hukum Jamtara.
                </span>
                <button
                  type="button"
                  onClick={onEnterPortal}
                  className="inline-flex items-center justify-center rounded-lg bg-[#0B182B] hover:bg-[#162947] active:scale-[0.98] text-white px-6 py-2.5 text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  Masuk
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0B182B] text-slate-300 border-t border-white/10 py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <JamtaraCrest className="w-10 h-10 shrink-0" />
            <div>
              <div className="font-serif-legal text-lg font-semibold text-white">
                Kantor Hukum Jamtara
              </div>
              <div className="text-xs text-slate-400">
                Portal Internal Advokat: Legal Officer, Legal Due Diligence, Legal Opinion &amp; Legal Consultant.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <a href="#meja-kerja" className="hover:text-white transition-colors">
              Meja Kerja Advokat
            </a>
            <a href="#kerahasiaan" className="hover:text-white transition-colors">
              Kerahasiaan Berkas
            </a>
            <a href="#sidang-virtual" className="hover:text-white transition-colors">
              Gelar Perkara
            </a>
            <button
              type="button"
              onClick={onEnterPortal}
              className="rounded-lg border border-white/20 text-white hover:bg-white hover:text-[#0B182B] px-4 py-1.5 font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Masuk
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
