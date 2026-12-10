import type React from 'react';

interface ModalBackdropProps {
  /** Dipanggil saat pengguna menekan latar di luar panel, bukan panelnya sendiri. */
  onDismiss: () => void;
  children: React.ReactNode;
}

/**
 * Latar gelap untuk dialog yang menutupi seluruh layar. Markup ini identik di
 * kedua shell (audit #13): kelas yang sama, dan aturan yang sama bahwa klik
 * hanya menutup bila sasarannya latar itu sendiri, bukan isi panelnya.
 */
export const ModalBackdrop: React.FC<ModalBackdropProps> = ({ onDismiss, children }) => (
  <div
    className="fixed inset-0 z-[100] grid place-items-center bg-[#030A13]/80 p-4 backdrop-blur-md"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onDismiss();
    }}
  >
    {children}
  </div>
);
