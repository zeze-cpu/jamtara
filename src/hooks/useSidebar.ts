import { useState } from 'react';

/**
 * Status buka/ciut sidebar yang dipakai kedua shell (audit #13). Sebelumnya
 * pasangan state `mobileNavOpen`/`sidebarCollapsed` dan aturan "layar lebar
 * menciutkan, layar sempit membuka laci" ditulis ulang di `HeadLawyerShell`
 * dan `LawyerShell`; kini hanya ada satu sumbernya.
 *
 * `toggle` sengaja tidak dibungkus `useCallback`: pemakaiannya hanya sebagai
 * handler `onClick`, sehingga identitas stabil tidak memberi manfaat.
 */
export const useSidebar = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  /** Di layar >=1024px tombol header menciutkan sidebar; di bawahnya membuka laci. */
  const toggle = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setCollapsed((value) => !value);
      return;
    }
    setMobileNavOpen(true);
  };

  return { mobileNavOpen, setMobileNavOpen, collapsed, toggle };
};
