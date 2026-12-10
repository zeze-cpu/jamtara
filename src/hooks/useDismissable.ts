import { useEffect, useRef } from 'react';

/**
 * Menutup elemen mengambang (popover, menu profil) saat pengguna menekan di
 * luar `ref` atau menekan Escape. Blok ini sebelumnya disalin persis di kedua
 * shell (audit #13), termasuk pemasangan dan pelepasan listener yang sama.
 *
 * `onDismiss` disimpan di ref yang diperbarui tiap render, jadi pemanggil
 * tidak wajib membungkusnya dengan `useCallback`: tanpa itu efek akan dipasang
 * ulang setiap render dan listener ikut dilepas-pasang tanpa perlu.
 */
export const useDismissable = (
  open: boolean,
  ref: React.RefObject<HTMLElement>,
  onDismiss: () => void,
) => {
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) dismissRef.current();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissRef.current();
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, ref]);
};

/** Varian Escape saja, untuk dialog yang tidak punya "luar" yang bisa diklik. */
export const useEscapeToClose = (open: boolean, onClose: () => void) => {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);
};
