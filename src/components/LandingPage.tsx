import React from 'react';
import { JamtaraCrest } from './JamtaraCrest';

interface LandingPageProps {
  onEnterPortal: () => void;
}

const practiceAreas = [
  {
    number: '01',
    title: 'Pidana & litigasi',
    description:
      'Pendampingan perkara pidana, praperadilan, dan proses pembelaan di pengadilan.',
  },
  {
    number: '02',
    title: 'Korporasi & kontrak',
    description:
      'Penyusunan kontrak komersial, uji tuntas hukum, dan penanganan sengketa niaga.',
  },
  {
    number: '03',
    title: 'Perdata, agraria & HAKI',
    description:
      'Penanganan sengketa wanprestasi, perbuatan melawan hukum, pertanahan, dan kekayaan intelektual.',
  },
];

const principles = [
  {
    title: 'Ketelitian',
    description: 'Fakta, dokumen, dan setiap tahapan ditelaah dengan cermat.',
  },
  {
    title: 'Kejelasan',
    description: 'Pilihan dan langkah hukum dijelaskan dengan bahasa yang mudah dipahami.',
  },
  {
    title: 'Kerahasiaan',
    description: 'Informasi klien ditangani dengan kehati-hatian dan tanggung jawab profesi.',
  },
];

const navigation = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#layanan', label: 'Layanan' },
  { href: '#kegiatan', label: 'Kegiatan' },
  { href: '#pendekatan', label: 'Pendekatan' },
  { href: '#kontak', label: 'Kontak' },
];

// Isi kanal publik di sini; data yang masih kosong tidak ditampilkan.
const PUBLIC_CONTACT = {
  whatsapp: '',
  phone: '',
  email: '',
  address: '',
  officeHours: '',
};

const contactChannels = [
  {
    label: 'WhatsApp',
    value: PUBLIC_CONTACT.whatsapp,
    href: PUBLIC_CONTACT.whatsapp
      ? `https://wa.me/${PUBLIC_CONTACT.whatsapp.replace(/\D/g, '')}`
      : undefined,
  },
  {
    label: 'Telepon',
    value: PUBLIC_CONTACT.phone,
    href: PUBLIC_CONTACT.phone
      ? `tel:${PUBLIC_CONTACT.phone.replace(/[^+\d]/g, '')}`
      : undefined,
  },
  {
    label: 'Email',
    value: PUBLIC_CONTACT.email,
    href: PUBLIC_CONTACT.email ? `mailto:${PUBLIC_CONTACT.email}` : undefined,
  },
  { label: 'Alamat kantor', value: PUBLIC_CONTACT.address },
  { label: 'Jam layanan', value: PUBLIC_CONTACT.officeHours },
].filter((channel) => channel.value.trim().length > 0);
export const LandingPage: React.FC<LandingPageProps> = ({ onEnterPortal }) => (
  <div className="min-h-screen overflow-x-clip bg-[#F8F7F2] text-[#0B182B]">
    <div aria-hidden="true" className="h-1 bg-[#9E1B1E]" />

    <header className="sticky top-0 z-30 border-b border-[#0B182B]/10 bg-[#F8F7F2]/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-5 sm:px-8 lg:px-12">
        <a href="#beranda" className="flex items-center gap-3" aria-label="Kantor Hukum Jamtara, beranda">
          <JamtaraCrest className="h-12 w-12 shrink-0" />
          <span className="font-serif-legal text-sm font-semibold tracking-[0.09em] sm:text-base">
            KANTOR HUKUM JAMTARA
          </span>
        </a>

        <div className="flex items-center gap-4 sm:gap-7">
          <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-6">
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-medium text-[#374151] transition-colors hover:text-[#176B8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A039] sm:text-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={onEnterPortal}
            className="hidden rounded-md border border-[#0B182B]/15 px-4 py-2 text-xs font-semibold text-[#176B8A] transition-colors hover:border-[#176B8A]/40 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A039] sm:inline-flex sm:text-sm"
          >
            Portal internal
          </button>
        </div>
        <button
          type="button"
          onClick={onEnterPortal}
          className="w-full border-t border-[#0B182B]/10 pt-3 text-left text-xs font-semibold text-[#176B8A] sm:hidden"
        >
          Portal internal <span aria-hidden="true">↗</span>
        </button>
      </div>
    </header>

    <main>
      <section id="beranda" className="relative isolate scroll-mt-24">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_20%,rgba(54,179,229,0.11),transparent_38%),linear-gradient(180deg,#F8F7F2_0%,#F3F0E8_100%)]" />
        <div className="mx-auto grid min-h-[650px] max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 md:grid-cols-[1.1fr_0.9fr] md:py-28 lg:px-12">
          <div className="relative z-10 max-w-3xl">
            <p className="mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#176B8A]">
              <span aria-hidden="true" className="h-px w-9 bg-[#D4A039]" />
              Kantor hukum Jambi
            </p>
            <h1 className="font-serif-legal text-[2.7rem] font-medium leading-[1.04] tracking-[-0.04em] text-[#0B182B] text-balance sm:text-6xl lg:text-[4.5rem]">
              Langkah hukum yang baik dimulai dari pemahaman yang jernih.
            </h1>
            <p className="mt-7 max-w-[54ch] text-base leading-8 text-[#4B5563] sm:text-lg">
              Kami membantu menelaah fakta, memahami pilihan hukum, dan merumuskan langkah berikutnya secara cermat.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <a
                href="#kontak"
                className="group inline-flex min-h-12 items-center gap-5 bg-[#0B182B] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#18304E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A039] focus-visible:ring-offset-2"
              >
                Diskusikan kebutuhan Anda
                <span aria-hidden="true" className="text-[#D4A039] transition-transform group-hover:translate-x-1">→</span>
              </a>
              <a href="#layanan" className="text-sm font-semibold text-[#0B182B] underline decoration-[#D4A039] decoration-2 underline-offset-4 hover:text-[#176B8A]">
                Lihat layanan
              </a>
            </div>
          </div>

          <figure className="group relative mx-auto w-full max-w-[460px] pb-8 md:justify-self-end">
            <div aria-hidden="true" className="absolute -right-3 -top-3 h-[76%] w-[78%] rounded-[1.75rem] border border-[#D4A039]/55" />
            <div className="relative aspect-[0.9] overflow-hidden rounded-[1.5rem] bg-[#0B182B] shadow-[0_24px_70px_rgba(11,24,43,0.18)]">
              <img
                src="/jamtara-law-library-illustration.jpg"
                alt="Ilustrasi interior perpustakaan hukum modern"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025] motion-reduce:transition-none"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B182B]/80 via-[#0B182B]/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E2B85A]">Kantor Hukum Jamtara</p>
                  <p className="mt-2 font-serif-legal text-xl text-white sm:text-2xl">Ruang untuk berpikir jernih.</p>
                </div>
                <JamtaraCrest className="h-12 w-12 shrink-0" />
              </div>
            </div>
            <figcaption className="relative mt-3 text-right text-[10px] text-[#6B7280]">
              Ilustrasi perpustakaan hukum · Foto oleh NoPhysicist,{' '}
              <a
                href="https://commons.wikimedia.org/wiki/File:Interior_of_Kwa_Geok_Choo_Law_Library_%40_SMU.jpg"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-[#176B8A]"
              >
                Wikimedia Commons (CC0)
              </a>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="layanan" className="scroll-mt-24 border-t border-[#0B182B]/10 bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20 lg:px-12">
          <div className="max-w-md">
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#176B8A]">Ruang lingkup</p>
            <h2 className="font-serif-legal text-4xl font-medium leading-tight tracking-[-0.03em] text-[#0B182B] sm:text-5xl">
              Dukungan hukum untuk perkara dan kegiatan usaha.
            </h2>
            <p className="mt-5 text-sm leading-7 text-[#5B6470] sm:text-base">
              Setiap kebutuhan memiliki konteks yang berbeda. Kami membantu menelaah persoalan dan pilihan penanganannya.
            </p>
          </div>

          <div className="border-t border-[#0B182B]/20">
            {practiceAreas.map((area) => (
              <article key={area.number} className="grid gap-3 border-b border-[#0B182B]/15 py-7 sm:grid-cols-[72px_0.9fr_1.1fr] sm:gap-5 sm:py-8">
                <span className="font-mono-code text-xs text-[#9E1B1E]">{area.number}</span>
                <h3 className="font-serif-legal text-2xl font-semibold leading-snug text-[#0B182B]">{area.title}</h3>
                <p className="max-w-[42ch] text-sm leading-7 text-[#5B6470]">{area.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="kegiatan" className="scroll-mt-24 border-t border-[#0B182B]/10 bg-[#F8F7F2] py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 md:grid-cols-[0.75fr_1.25fr] md:gap-16 lg:px-12">
          <div className="max-w-sm">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#176B8A]">Kegiatan Jamtara</p>
            <h2 className="font-serif-legal text-3xl font-medium leading-tight tracking-[-0.03em] text-[#0B182B] sm:text-4xl">
              Pengetahuan hukum juga perlu dibagikan.
            </h2>
          </div>
          <article className="border-l-2 border-[#D4A039] pl-6 sm:pl-8">
            <p className="font-mono-code text-[11px] text-[#176B8A]">10 JANUARI 2025 · BATANGHARI</p>
            <h3 className="mt-3 font-serif-legal text-2xl font-semibold text-[#0B182B] sm:text-3xl">
              Penyuluhan hukum di Desa Serasah
            </h3>
            <p className="mt-3 max-w-[58ch] text-sm leading-7 text-[#5B6470] sm:text-base">
              Advokat Kantor Hukum Jamtara menjadi narasumber dalam kegiatan penyuluhan hukum bersama mahasiswa KKN Universitas Islam Batanghari.
            </p>
            <a
              href="https://wartajambi.co.id/2025/01/10/mahasiswa-unisba-bekerja-sama-dengan-kantor-hukum-jamtara-melakukan-penyuluhan-hukum-di-serasah/"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-3 text-sm font-semibold text-[#0B182B] underline decoration-[#D4A039] underline-offset-4 transition-colors hover:text-[#176B8A]"
            >
              Baca liputan Warta Jambi <span aria-hidden="true">↗</span>
            </a>
          </article>
        </div>
      </section>
      <section id="pendekatan" className="relative scroll-mt-24 overflow-hidden bg-[#0B182B] py-20 text-white sm:py-28">
        <div aria-hidden="true" className="absolute -right-32 -top-40 h-[32rem] w-[32rem] rounded-full border border-[#36B3E5]/20" />
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-[24rem] w-[24rem] rounded-full border border-[#D4A039]/15" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-12">
          <div>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E2B85A]">Pendekatan kami</p>
            <h2 className="max-w-lg font-serif-legal text-4xl font-medium leading-tight tracking-[-0.03em] text-white sm:text-5xl">
              Nasihat yang jernih. Penanganan yang cermat.
            </h2>
            <p className="mt-5 max-w-[48ch] text-sm leading-7 text-slate-300 sm:text-base">
              Kami mengutamakan pemahaman atas fakta, komunikasi yang jelas, dan tanggung jawab dalam menangani setiap perkara.
            </p>
          </div>
          <div className="grid gap-8 border-t border-white/20 pt-7 sm:grid-cols-3 sm:gap-6">
            {principles.map((principle, index) => (
              <article key={principle.title} className="max-w-xs">
                <span className="font-mono-code text-[11px] text-[#E2B85A]">0{index + 1}</span>
                <h3 className="mt-4 font-serif-legal text-2xl font-semibold text-white">{principle.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">{principle.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="kontak" className="scroll-mt-24 bg-[#F3F0E8] py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 md:grid-cols-[0.9fr_1.1fr] md:items-start lg:px-12">
          <div className="max-w-xl">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#176B8A]">Kontak</p>
            <h2 className="font-serif-legal text-4xl font-medium leading-tight tracking-[-0.03em] text-[#0B182B] sm:text-5xl">
              Mari bicarakan kebutuhan hukum Anda.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#5B6470]">
              Hubungi Kantor Hukum Jamtara melalui kanal komunikasi resmi.
            </p>
          </div>
          <div className="divide-y divide-[#0B182B]/10 rounded-xl border border-[#0B182B]/10 bg-white px-5 sm:px-7">
            {contactChannels.length > 0 ? (
              contactChannels.map((channel) => (
                <div key={channel.label} className="grid gap-1 py-4 sm:grid-cols-[150px_1fr] sm:gap-5">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                    {channel.label}
                  </span>
                  {channel.href ? (
                    <a
                      href={channel.href}
                      className="break-words text-sm font-medium text-[#0B182B] underline decoration-[#D4A039] underline-offset-4 transition-colors hover:text-[#176B8A]"
                    >
                      {channel.value}
                    </a>
                  ) : (
                    <span className="text-sm font-medium text-[#0B182B]">{channel.value}</span>
                  )}
                </div>
              ))
            ) : (
              <p className="py-6 text-sm leading-7 text-[#5B6470]">
                Informasi kontak resmi akan tampil di bagian ini setelah ditambahkan.
              </p>
            )}
          </div>
        </div>
      </section>
    </main>

    <footer className="bg-[#071321] py-8 text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <div className="flex items-center gap-3">
          <JamtaraCrest className="h-10 w-10" />
          <div>
            <div className="font-serif-legal text-sm font-semibold tracking-[0.08em]">KANTOR HUKUM JAMTARA</div>
            <div className="mt-1 text-xs text-slate-400">Advokat &amp; Konsultan Hukum</div>
          </div>
        </div>
        <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
          {navigation.map((item) => (
            <a key={item.href} href={item.href} className="transition-colors hover:text-white">{item.label}</a>
          ))}
          <button type="button" onClick={onEnterPortal} className="font-semibold text-[#E2B85A] hover:text-white">
            Portal internal
          </button>
        </nav>
        <p className="text-xs text-slate-500">© {new Date().getFullYear()} Kantor Hukum Jamtara</p>
      </div>
    </footer>
  </div>
);
