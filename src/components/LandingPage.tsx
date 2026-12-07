import React from 'react';
import { EnvelopeSimple, WhatsappLogo } from '@phosphor-icons/react';
import { JamtaraCrest } from './JamtaraCrest';

// Gambar sementara hasil pencarian; ganti URL ini dengan foto resmi Jamtara.
const PAGE_IMAGES = {
  hero: 'https://images.bannerbear.com/direct/4mGpW3zwpg0ZK0AxQw/requests/000/102/901/415/Nxmo39RaVQ90ZwOe6AOe2Ewg5/4c67d3e8d2f7ffd8f734807072118acf445a80c0.jpg',
  litigation: 'https://images.squarespace-cdn.com/content/v1/56b4be6ec2ea51ac0c6598a4/1566328463009-KTC1DF317IM1NIF3SQN0/Criminal_Defense_Lawyer.jpg',
  corporate: 'https://static.wixstatic.com/media/fac719_250c00201d094df2be6b981814999334~mv2.png/v1/fill/w_1536%2Ch_1024%2Cal_c/fac719_250c00201d094df2be6b981814999334~mv2.png',
  civil: 'https://www.landmall.ng/sites/default/files/2026-05/ChatGPT%20Image%20May%2018%2C%202026%2C%2006_16_25%20PM.png',
  approach: 'https://dlddtfevfkigcwpxjctv.supabase.co/storage/v1/object/public/attorney-photos/blog-images/business-contract-lawyer-ee154d7a.webp',
};

interface LandingPageProps {
  onEnterPortal: () => void;
}

const practiceAreas = [
  {
    number: '01',
    title: 'Pidana & litigasi',
    description:
      'Pendampingan perkara pidana, praperadilan, dan proses pembelaan di pengadilan.',
    image: PAGE_IMAGES.litigation,
  },
  {
    number: '02',
    title: 'Korporasi & kontrak',
    description:
      'Penyusunan kontrak komersial, uji tuntas hukum, dan penanganan sengketa niaga.',
    image: PAGE_IMAGES.corporate,
  },
  {
    number: '03',
    title: 'Perdata, agraria & HAKI',
    description:
      'Penanganan sengketa wanprestasi, perbuatan melawan hukum, pertanahan, dan kekayaan intelektual.',
    image: PAGE_IMAGES.civil,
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
  { href: '#pendekatan', label: 'Pendekatan' },
  { href: '#kontak', label: 'Kontak' },
];

// Isi kanal publik di sini; data yang masih kosong tidak ditampilkan.
const PUBLIC_CONTACT = {
  whatsapp: '+6281112134',
  phone: '',
  email: 'jamtara@gmail.com',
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
  <div className="min-h-screen overflow-x-clip bg-[#F5F3ED] text-[#0B182B] selection:bg-[#D4A039]/30">
    <div aria-hidden="true" className="h-1 bg-[#9E1B1E]" />

    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B182B] text-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-8 lg:px-14">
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
                className="text-xs font-medium text-white/75 transition-colors hover:text-[#36B3E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] sm:text-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={onEnterPortal}
            className="hidden rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#36B3E5]/70 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] sm:inline-flex sm:text-sm"
          >
            Masuk
          </button>
        </div>
        <button
          type="button"
          onClick={onEnterPortal}
          className="w-full border-t border-white/10 pt-3 text-left text-xs font-semibold text-white hover:text-[#36B3E5] sm:hidden"
        >
          Portal internal
        </button>
      </div>
    </header>

    <main>
      <section id="beranda" className="relative isolate scroll-mt-24 overflow-hidden bg-[#0B182B] text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img src={PAGE_IMAGES.hero} alt="" className="h-full w-full object-cover object-center opacity-70" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,24,43,0.98)_0%,rgba(11,24,43,0.88)_35%,rgba(11,24,43,0.38)_72%,rgba(11,24,43,0.5)_100%),linear-gradient(0deg,rgba(11,24,43,0.9),transparent_45%)]" />
        </div>
        <div className="mx-auto flex min-h-[700px] max-w-[1440px] flex-col justify-center px-5 pb-12 pt-20 sm:px-8 sm:pt-24 lg:px-14">
          <div className="relative z-10 max-w-[680px]">
            <p className="mb-8 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-[#36B3E5]">
              <span aria-hidden="true" className="h-px w-10 bg-[#9E1B1E]" />
              Kantor Hukum · Jambi, Indonesia
            </p>
            <h1 className="font-serif-legal text-[3.2rem] font-medium leading-[0.98] tracking-[-0.045em] text-white text-balance sm:text-7xl lg:text-[5.5rem]">
              Ketegasan hukum. <span className="text-[#36B3E5]">Kejernihan</span> langkah.
            </h1>
            <p className="mt-8 max-w-[48ch] text-base leading-8 text-white/75 sm:text-lg">
              Pendampingan hukum yang berangkat dari pemahaman mendalam, strategi yang terukur, dan komunikasi yang jernih.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <a
                href={`https://wa.me/${PUBLIC_CONTACT.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex min-h-14 items-center gap-4 bg-[#9E1B1E] px-6 text-sm font-bold text-white shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition-all hover:-translate-y-0.5 hover:bg-[#831619] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B182B]"
              >
                <WhatsappLogo size={20} weight="fill" /> Hubungi kami
              </a>
              <a href="#layanan" className="group inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-[#36B3E5]">
                Jelajahi layanan
              </a>
            </div>
          </div>

          <div className="relative z-10 mt-20 grid max-w-4xl grid-cols-1 border-t border-white/25 pt-6 text-white sm:grid-cols-3">
            {['Pidana & litigasi', 'Korporasi & kontrak', 'Perdata & agraria'].map((item, index) => (
              <a key={item} href="#layanan" className={`group flex items-center justify-between py-3 text-sm font-semibold text-white/90 transition-colors hover:text-[#36B3E5] sm:py-0 ${index > 0 ? 'sm:border-l sm:border-white/20 sm:pl-6' : ''}`}>
                {item}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="layanan" className="scroll-mt-24 border-t border-[#0B182B]/10 bg-white py-24 sm:py-32">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20 lg:px-14">
          <div className="max-w-md">
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.24em] text-[#9E1B1E]">01 / Ruang lingkup</p>
            <h2 className="font-serif-legal text-4xl font-medium leading-tight tracking-[-0.03em] text-[#0B182B] sm:text-5xl">
              Dukungan hukum untuk perkara dan kegiatan usaha.
            </h2>
            <p className="mt-5 text-sm leading-7 text-[#5B6470] sm:text-base">
              Setiap kebutuhan memiliki konteks yang berbeda. Kami membantu menelaah persoalan dan pilihan penanganannya.
            </p>
          </div>

          <div className="border-t border-[#0B182B]/20">
            {practiceAreas.map((area) => (
              <article key={area.number} className="group grid gap-5 border-b border-[#0B182B]/15 py-7 transition-colors hover:border-[#9E1B1E]/50 sm:grid-cols-[160px_0.9fr_1.1fr] sm:items-center sm:gap-6 sm:py-7">
                <div className="aspect-[4/3] overflow-hidden bg-[#171614]">
                  <img src={area.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div>
                  <span className="font-mono-code text-xs text-[#9E1B1E]">{area.number}</span>
                  <h3 className="mt-2 font-serif-legal text-2xl font-semibold leading-snug text-[#0B182B] transition-colors group-hover:text-[#9E1B1E]">{area.title}</h3>
                </div>
                <p className="max-w-[42ch] text-sm leading-7 text-[#5B6470]">{area.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="pendekatan" className="relative scroll-mt-24 overflow-hidden bg-[#0B182B] py-24 text-white sm:py-32">
        <div aria-hidden="true" className="absolute -right-32 -top-40 h-[32rem] w-[32rem] rounded-full border border-[#36B3E5]/20" />
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-[24rem] w-[24rem] rounded-full border border-[#D4A039]/15" />
        <div className="relative mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-14">
          <div>
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.24em] text-[#E2B85A]">03 / Pendekatan kami</p>
            <h2 className="max-w-lg font-serif-legal text-4xl font-medium leading-tight tracking-[-0.03em] text-white sm:text-5xl">
              Nasihat yang jernih. Penanganan yang cermat.
            </h2>
            <p className="mt-5 max-w-[48ch] text-sm leading-7 text-slate-300 sm:text-base">
              Kami mengutamakan pemahaman atas fakta, komunikasi yang jelas, dan tanggung jawab dalam menangani setiap perkara.
            </p>
          </div>
          <figure className="relative aspect-[16/9] overflow-hidden bg-[#111A28]">
            <img
              src={PAGE_IMAGES.approach}
              alt="Pengacara dan klien menelaah dokumen bersama"
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B182B]/50 via-transparent to-transparent" />
          </figure>
          <div className="grid gap-8 border-t border-white/20 pt-7 sm:grid-cols-3 sm:gap-6 lg:col-span-2">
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

    </main>

    <footer id="kontak" className="relative scroll-mt-32 overflow-hidden bg-[#0B182B] text-white">
      <section className="relative isolate py-16 sm:py-20">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img src="/jamtara-law-library-illustration.jpg" alt="" className="h-full w-full object-cover object-center opacity-60" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,24,43,0.9)_0%,rgba(11,24,43,0.8)_52%,rgba(11,24,43,0.76)_100%),linear-gradient(0deg,rgba(11,24,43,0.28),rgba(11,24,43,0.28))]" />
        </div>
        <div className="relative mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 md:grid-cols-[0.9fr_1.1fr] md:items-center lg:gap-16 lg:px-14">
          <div className="max-w-xl">
            <p className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-[#36B3E5]">
              <span aria-hidden="true" className="h-px w-9 bg-[#9E1B1E]" />
              04 / Kontak
            </p>
            <h2 className="max-w-[14ch] font-serif-legal text-4xl font-medium leading-[1.04] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.4rem]">
              Mari bicarakan kebutuhan hukum Anda.
            </h2>
            <p className="mt-5 max-w-[42ch] text-sm leading-7 text-slate-300 sm:text-base">
              Sampaikan kebutuhan Anda. Kami bantu menelaah pilihan dan langkah hukum selanjutnya.
            </p>
          </div>

          <div className="grid w-full self-center gap-4 sm:grid-cols-2">
            {contactChannels.length > 0 ? (
              contactChannels.map((channel) => {
                const isWhatsapp = channel.label === 'WhatsApp';
                const detail = isWhatsapp ? 'Konsultasi dan pertanyaan' : 'Kirim pesan atau dokumen';
                const Icon = isWhatsapp ? WhatsappLogo : EnvelopeSimple;

                return (
                  <a
                    key={channel.label}
                    href={channel.href}
                    target={isWhatsapp ? '_blank' : undefined}
                    rel={isWhatsapp ? 'noreferrer' : undefined}
                    className="group flex min-h-52 flex-col items-center justify-center border border-white/20 bg-[#0B182B]/65 p-6 text-center backdrop-blur-sm transition-all hover:-translate-y-1 hover:border-[#36B3E5]/70 hover:bg-[#0B182B]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] sm:p-7"
                  >
                    <span className={`flex h-14 w-14 items-center justify-center rounded-full ${isWhatsapp ? 'bg-[#36B3E5]/15 text-[#36B3E5]' : 'bg-[#D4A039]/15 text-[#D4A039]'}`}>
                      <Icon size={21} weight={isWhatsapp ? 'fill' : 'regular'} aria-hidden="true" />
                    </span>
                    <span className="mt-5 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#36B3E5]">{channel.label}</span>
                    <span className="mt-2 block break-words text-base font-semibold text-white sm:text-lg">{channel.value}</span>
                    <span className="mt-3 block text-xs leading-5 text-slate-300">{detail}</span>
                  </a>
                );
              })
            ) : (
              <p className="border border-white/15 p-6 text-sm leading-7 text-slate-300">
                Informasi kontak resmi akan tampil di bagian ini setelah ditambahkan.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="relative border-t border-white/10 bg-[#071321] py-3 sm:py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <JamtaraCrest className="h-9 w-9 shrink-0" />
          <div>
            <div className="font-serif-legal text-xs font-semibold leading-none tracking-[0.08em] sm:text-sm">KANTOR HUKUM JAMTARA</div>
            <div className="mt-1 text-[10px] leading-tight text-slate-400">Advokat &amp; Konsultan Hukum · Jambi</div>
          </div>
        </div>
        <div className="md:justify-self-end">
        </div>
        <p className="text-xs text-slate-500">© {new Date().getFullYear()} Kantor Hukum Jamtara</p>
        </div>
      </div>
    </footer>
  </div>
);
