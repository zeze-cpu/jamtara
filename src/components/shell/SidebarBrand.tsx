import type React from 'react';
import { JamtaraCrest } from '../JamtaraCrest';

interface SidebarBrandProps {
  /** Saat sidebar diciutkan, tulisan "KANTOR HUKUM JAMTARA" disembunyikan. */
  collapsed: boolean;
  /** Tombol tutup laci; gayanya berbeda di tiap shell sehingga dikirim pemanggil. */
  closeButton: React.ReactNode;
}

/**
 * Kepala sidebar (lambang + wordmark) yang sebelumnya disalin di kedua shell
 * (audit #13). Tombol tutupnya tetap milik masing-masing shell karena kelasnya
 * memang berbeda — hanya strukturnya yang disatukan.
 */
export const SidebarBrand: React.FC<SidebarBrandProps> = ({ collapsed, closeButton }) => (
  <div className="flex h-[84px] items-center gap-3 border-b border-white/[0.08] px-5">
    <JamtaraCrest className="h-12 w-12 shrink-0" />
    <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
      <p className="font-serif-legal text-sm font-semibold tracking-[0.08em] text-white">KANTOR HUKUM</p>
      <p className="font-serif-legal text-sm font-semibold tracking-[0.08em] text-[#36B3E5]">JAMTARA</p>
    </div>
    {closeButton}
  </div>
);
