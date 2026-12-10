import type React from 'react';

interface ShellFrameProps {
  /** `id` sidebar, dipakai tombol header lewat `aria-controls`. Kosong di `LawyerShell`. */
  sidebarId?: string;
  collapsed: boolean;
  mobileNavOpen: boolean;
  onCloseMobileNav: () => void;
  /**
   * `HeadLawyerShell` memakai `ease-out` pada transisi sidebar, `LawyerShell`
   * tidak. Perbedaan ini dipertahankan agar refaktor tidak mengubah animasi.
   */
  sidebarTransition?: string;
  sidebar: React.ReactNode;
  headerLeft: React.ReactNode;
  headerRight: React.ReactNode;
  /** `HeadLawyerShell` membungkus isi dengan `div`, `LawyerShell` dengan `main`. */
  contentTag?: 'div' | 'main';
  contentClassName: string;
  children: React.ReactNode;
  /**
   * Dialog yang menutupi layar (mis. konfirmasi keluar). Diletakkan sebagai
   * saudara kolom isi, bukan di dalamnya, agar pohon DOM tetap seperti semula.
   */
  overlay?: React.ReactNode;
}

/**
 * Kerangka tata letak kedua shell: latar penuh, laci seluler, sidebar, header
 * lengket, dan kolom isi. Semua baris ini sebelumnya disalin persis di
 * `HeadLawyerShell` dan `LawyerShell` (audit #13), sehingga perubahan tinggi
 * header atau urutan z-index harus dikerjakan dua kali.
 *
 * Yang tetap milik pemanggil adalah hal yang memang berbeda: isi sidebar, dua
 * sisi header, tag isi, dan padding kolom isi.
 */
export const ShellFrame: React.FC<ShellFrameProps> = ({
  sidebarId,
  collapsed,
  mobileNavOpen,
  onCloseMobileNav,
  sidebarTransition = '',
  sidebar,
  headerLeft,
  headerRight,
  contentTag = 'div',
  contentClassName,
  children,
  overlay,
}) => {
  const Content = contentTag;

  return (
    <div className={`min-h-screen bg-[#071426] text-white lg:grid ${collapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[258px_minmax(0,1fr)]'}`}>
      {mobileNavOpen && <button type="button" aria-label="Tutup menu" onClick={onCloseMobileNav} className="fixed inset-0 z-40 bg-[#030A13]/70 lg:hidden" />}

      <aside id={sidebarId} className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-white/[0.08] bg-[#091729] transition-transform duration-300 ${sidebarTransition} lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${collapsed ? 'lg:w-[76px]' : 'lg:w-[258px]'} ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {sidebar}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-white/[0.08] bg-[#091729]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          {headerLeft}
          {headerRight}
        </header>
        <Content className={contentClassName}>{children}</Content>
      </div>

      {overlay}
    </div>
  );
};
