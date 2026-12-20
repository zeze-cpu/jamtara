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
const PAGE_SIZE = 20;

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
  page: number;
  totalPages: number;
  total: number;
  refresh: (page?: number) => Promise<void>;
  /**
   * Menandai satu notifikasi sebagai terbaca. Mengembalikan `false` bila
   * penandaan gagal - pemanggil harus berhenti dan membiarkan popover terbuka
   * agar pesan galat tetap terlihat.
   */
  markRead: (notification: OfficeNotification) => Promise<boolean>;
  markAllRead: () => Promise<void>;
}

export const useNotifications = (): NotificationsController => {
  const [notifications, setNotifications] = useState<OfficeNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const refresh = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.getNotifications(targetPage, PAGE_SIZE);
      setNotifications(result.notifications);
      setPage(result.pagination?.page ?? targetPage);
      setTotalPages(result.pagination?.totalPages ?? 1);
      setTotal(result.pagination?.total ?? result.notifications.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Notifikasi gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(page);
    const intervalId = window.setInterval(() => void refresh(page), POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [refresh, page]);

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

  return { notifications, unreadCount, loading, error, page, totalPages, total, refresh, markRead, markAllRead };
};
