import React, { useEffect, useRef, useState } from 'react';
import { X, Eye, EyeSlash, LockSimple, WarningCircle } from '@phosphor-icons/react';
import { JamtaraCrest } from './JamtaraCrest';
import { api } from '../services/api';
import type { UserProfile } from '../types/office';

interface LoginPortalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string, user: UserProfile) => void;
}

export const LoginPortal: React.FC<LoginPortalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const usernameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      usernameInputRef.current?.focus();
    }, 120);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username, password);
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Kredensial tidak dapat diverifikasi. Periksa kembali username dan kata sandi Anda.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jamtara-signin-title"
      className={`fixed inset-0 z-50 overflow-hidden transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0B182B]/55 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <aside
        className={`fixed top-0 right-0 bottom-0 w-full max-w-[420px] bg-white text-[#0B182B] border-l border-slate-200 shadow-[-20px_0_60px_rgba(11,24,43,0.22)] flex flex-col justify-between transition-transform duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-8 pt-7 pb-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <JamtaraCrest className="w-10 h-10 shrink-0" />
            <div>
              <div className="text-xs font-bold tracking-wider uppercase text-[#0B182B]">
                Kantor Hukum Jamtara
              </div>
              <div className="text-[11px] text-slate-500">
                Sistem Manajemen Internal
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel masuk"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-[#0B182B] transition-colors cursor-pointer"
          >
            <X weight="regular" className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-10 flex flex-col justify-center">
          <div className="mb-8">
            <h2
              id="jamtara-signin-title"
              className="font-serif-legal text-2xl font-semibold text-[#0B182B] tracking-tight"
            >
              Masuk ke Portal Internal
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Masukkan kredensial akun Advokat atau Kepala Pengacara Anda untuk melanjutkan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800">
                <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="jamtara-username"
                className="block text-xs font-semibold text-slate-700"
              >
                Username
              </label>
              <input
                ref={usernameInputRef}
                id="jamtara-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="nama.pengguna"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B182B] placeholder:text-slate-400 focus:outline-none focus:border-[#0B182B] focus:ring-2 focus:ring-[#0B182B]/10 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="jamtara-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="jamtara-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Masukkan kata sandi"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-10 py-2.5 text-sm text-[#0B182B] placeholder:text-slate-400 focus:outline-none focus:border-[#0B182B] focus:ring-2 focus:ring-[#0B182B]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                >
                  {showPass ? (
                    <EyeSlash weight="regular" className="w-4 h-4" />
                  ) : (
                    <Eye weight="regular" className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="rounded border-slate-300 accent-[#0B182B]"
                />
                Ingat sesi pada perangkat ini
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B182B] hover:bg-[#162947] active:scale-[0.99] text-white font-semibold py-2.5 px-4 text-sm transition-all duration-200 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {loading ? 'Memverifikasi...' : 'Masuk'}
            </button>
          </form>
        </div>

        <div className="px-8 py-5 bg-slate-50 border-t border-slate-200/80 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <LockSimple weight="regular" className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Akses Terbatas Internal Firma</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Khusus untuk Advokat dan Pimpinan Kantor Hukum Jamtara. Hubungi Sekretariat Firma apabila membutuhkan pemulihan akses akun.
          </p>
        </div>
      </aside>
    </div>
  );
};
