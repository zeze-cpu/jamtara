import React from 'react';

interface AboutMeProps {
  backgroundImage?: string;
}

const AboutMe: React.FC<AboutMeProps> = ({ backgroundImage }) => (
  <section id="about" className="relative isolate overflow-hidden bg-[#0B182B] py-20 text-white sm:py-28 lg:py-32">
    {backgroundImage && (
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <img
          src={backgroundImage}
          alt=""
          className="h-full w-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,24,43,0.96)_0%,rgba(11,24,43,0.92)_45%,rgba(11,24,43,0.85)_75%,rgba(11,24,43,0.9)_100%),linear-gradient(0deg,rgba(11,24,43,0.95),rgba(11,24,43,0.55)_45%,rgba(11,24,43,0.85))]" />
      </div>
    )}

    <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full border border-[#36B3E5]/15" />
    <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-[19rem] w-[19rem] rounded-full border border-[#D4A039]/10" />

    <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
      <span aria-hidden="true" className="block h-1 w-16 bg-[#9E1B1E]" />

      <div className="mt-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
        <h1 className="max-w-4xl font-serif-legal text-[2.6rem] font-medium leading-[1.02] tracking-[-0.03em] text-white text-balance sm:text-6xl lg:text-7xl">
          Law Office <span className="text-[#36B3E5]">IMRAN PASARIBU, S.H.</span> &amp; Co.
        </h1>

        <blockquote className="max-w-xs border-l-2 border-[#D4A039] pl-5">
          <p className="font-serif-legal text-xl italic leading-snug text-[#E2B85A] sm:text-2xl">
            &ldquo;Profesional Corporate &amp; Business Lawyer&rdquo;
          </p>
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.22em] text-white/60">
            Bisnis · Perusahaan · Perdagangan · Pertanahan
          </p>
        </blockquote>
      </div>

      <div className="mt-10 border-t border-white/20 sm:mt-12" />

      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-x-16">
        <div className="space-y-6 text-base leading-8 text-white/85 sm:text-[1.05rem] sm:leading-9 lg:text-justify">
          <p className="first-letter:float-left first-letter:mr-3 first-letter:font-serif-legal first-letter:text-6xl first-letter:font-medium first-letter:leading-[0.85] first-letter:text-[#E2B85A]">
            Law Office Imran Pasaribu, S.H. &amp; Co. merupakan kantor hukum yang memfokuskan diri pada Hukum Bisnis, Perusahaan, Perdagangan dan Pertanahan. Kantor Hukum yang dipimpin oleh seorang advokat berpengalaman yaitu Imran Pasaribu, S.H., yang memiliki rekam jejak dalam menangani dan menyelesaikan berbagai perkara, khususnya di bidang bisnis, korporasi, dan pertanahan.
          </p>
          <p>
            Dengan pengalaman, kemampuan analisis hukum, serta pemahaman yang mendalam terhadap berbagai persoalan hukum, Imran Pasaribu, S.H. menghadirkan pelayanan hukum yang profesional, strategis, dan berorientasi pada kepentingan serta perlindungan hak-hak klien.
          </p>
          <p>
            Hal yang patut diapresiasi dari perjalanan profesional beliau adalah komitmennya terhadap nilai-nilai kemanusiaan dan keadilan. Sebelum mendirikan Law Office Imran Pasaribu, S.H. &amp; Co, beliau pernah memimpin Kantor Hukum Jamtara, sebuah kantor hukum yang mendedikasikan diri pada pemberian bantuan hukum bagi masyarakat kurang mampu secara finansial agar tetap memperoleh akses terhadap keadilan dan perlindungan hukum yang layak.
          </p>
        </div>

        <div className="space-y-6 text-base leading-8 text-white/85 sm:text-[1.05rem] sm:leading-9 lg:text-justify">
          <p>
            Pengalaman tersebut mencerminkan bahwa profesi advokat bukan semata-mata tentang keahlian dalam menangani perkara, melainkan juga tentang integritas, kepedulian sosial, keberanian memperjuangkan hak, dan pengabdian terhadap tegaknya keadilan.
          </p>
          <p>
            Kini, melalui Law Office Imran Pasaribu, S.H. &amp; Co, semangat profesionalisme dan pengabdian tersebut terus diwujudkan melalui pelayanan hukum yang mengedepankan kualitas, kepercayaan, tanggung jawab, dan kepastian hukum.
          </p>
          <p>
            Law Office Imran Pasaribu, S.H. &amp; Co bukan sekadar tempat memperoleh pendampingan hukum, melainkan mitra terpercaya dalam menghadapi persoalan hukum, melindungi kepentingan bisnis dan korporasi, serta memperjuangkan hak dan keadilan termasuk dalam bidang Pertanahan.
          </p>
          <p className="font-medium text-white">
            Profesional dalam bertindak, berintegritas dalam menjalankan profesi, dan berkomitmen dalam memperjuangkan keadilan bagi klien.
          </p>
        </div>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-white/20 pt-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/55">
          Profesional dalam bertindak · Berintegritas · Berkomitmen
        </p>
        <div className="text-right">
          <p className="mt-2 font-serif-legal text-2xl font-semibold text-white sm:text-3xl">
            IMRAN PASARIBU, S.H., M.H.
          </p>
        </div>
      </div>
    </div>
  </section>
);

export default AboutMe;
