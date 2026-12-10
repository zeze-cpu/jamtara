import { useCallback, useEffect, useState } from 'react';
import type { OfficeNotification } from '../types/office';
import { api } from '../services/api';

/**
 * Sebelumnya logika ini tersalin utuh di `HeadLawyerShell` dan `LawyerShell`
 * (audit #15): dua daftar state, dua `refreshNotifications`, dua interval 30
 * detik, dan dua salinan penanganan galat yang harus diubah bersamaan. Hook ini
 * menjadi satu-satunya sumbernya.
 *
 * `refresh` sengaja stabil (`useCallback` tanpa dependensi) karena dipakai
 * sebagai dependensi efek interval dan sebagai aksi "Coba lagi" di popover.
 */
const POLL_INTERVAL_MS = 30000;

export const formatNotificationDate = (value: string) => {
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export interface NotificationsController {
  notifications: OfficeNotification[];
  unreadCount: number;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  /**
   * Menandai satu notifikasi sebagai terbaca. Mengembalikan `false` bila
   * penandaan gagal — pemanggil harus berhenti dan membiarkan popover terbuka
   * agar pesan galat tetap terlihat.
   */
  markRead: (notification: OfficeNotification) => Promise<boolean>;
  markAllRead: () => Promise<void>;
}

export const useNotifications = (): NotificationsController => {
  const [notifications, setNotifications] = useState<OfficeNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.getNotifications();
      setNotifications(result.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Notifikasi gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const intervalId = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [refresh]);

  const markRead = useCallback(async (notification: OfficeNotification) => {
    if (notification.isRead) return true;
    try {
      await api.markNotificationRead(notification.id);
      setNotifications((current) =>
        current.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item))
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status notifikasi gagal diperbarui.');
      return false;
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Notifikasi gagal diperbarui.');
    }
  }, []);

  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  return { notifications, unreadCount, loading, error, refresh, markRead, markAllRead };
};
