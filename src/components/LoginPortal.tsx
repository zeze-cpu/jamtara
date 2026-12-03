import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  User,
  LockSimple,
  Eye,
  EyeSlash,
  LockKey,
  ShieldCheck,
  VideoCamera,
  WarningCircle,
} from '@phosphor-icons/react';
import { JamtaraCrest } from './JamtaraCrest';
import { api } from '../services/api';
import type { UserProfile } from '../types/office';

interface LoginPortalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string, user: UserProfile, remember: boolean) => void;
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

  const handleClose = () => {
    setPassword('');
    setError('');
    setShowPass(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      usernameInputRef.current?.focus();
    }, 100);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPassword('');
        setError('');
        setShowPass(false);
        onClose();
      }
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
      setPassword('');
      onSuccess(res.token, res.user, rememberDevice);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Username atau kata sandi tidak sesuai.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jamtara-login-modal-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Frosted Dark Backdrop */}
      <div
        onClick={handleClose}
        className="absolute inset-0 bg-[#071120]/65 backdrop-blur-xs"
        aria-hidden="true"
      />

      {/* Centered Floating Split Card (Balanced 740px landscape proportions) */}
      <div
        className={`relative z-10 w-full max-w-[740px] md:min-h-[420px] rounded-xl overflow-hidden bg-white shadow-[0_28px_80px_rgba(4,12,26,0.55)] ring-1 ring-black/10 grid grid-cols-1 md:grid-cols-12 transition-all duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-3 opacity-0'
        }`}
      >
        {/* Close Button (Top Right of Card) */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup jendela masuk"
          className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-md flex items-center justify-center text-white/80 md:text-slate-400 hover:text-white md:hover:text-[#0B182B] hover:bg-white/10 md:hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X weight="regular" className="w-4 h-4" />
        </button>

        {/* LEFT PANEL: Jamtara Institutional Blue Brand Block (~55% width) */}
        <div className="md:col-span-7 bg-gradient-to-br from-[#0E4D85] via-[#0C3B69] to-[#0B2342] text-white px-7 py-7 sm:px-10 sm:py-10 flex flex-col justify-center relative overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 15%, rgba(54,179,229,0.5), transparent 55%)',
            }}
          />

          <div className="relative z-10">
            <div className="flex items-center gap-3.5">
              <JamtaraCrest className="w-11 h-11 shrink-0" />
              <div>
                <h2
                  id="jamtara-login-modal-title"
                  className="font-serif-legal text-2xl sm:text-[26px] font-semibold tracking-tight text-white leading-none"
                >
                  Kantor Hukum Jamtara
                </h2>
                <p className="text-xs text-sky-100/85 mt-1.5 tracking-wide">
                  Fiat Justitia Et Pereat Mundus
                </p>
              </div>
            </div>

            <div className="hidden sm:flex flex-col gap-3.5 mt-9 pt-6 border-t border-white/15 text-xs text-sky-50/90">
              <div className="flex items-center gap-3">
                <LockKey weight="regular" className="w-4 h-4 text-[#7DD3FC] shrink-0" />
                <span>Kamar kerja advokat terproteksi sandi pribadi</span>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck weight="regular" className="w-4 h-4 text-[#7DD3FC] shrink-0" />
                <span>Otoritas supervisi langsung Kepala Pengacara</span>
              </div>
              <div className="flex items-center gap-3">
                <VideoCamera weight="regular" className="w-4 h-4 text-[#7DD3FC] shrink-0" />
                <span>Forum gelar perkara &amp; rapat virtual internal</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Clean White Sign-In Form + Muted Slate Bottom Band (~45% width) */}
        <div className="md:col-span-5 bg-white text-[#0B182B] flex flex-col justify-between">
          <div className="flex-1 px-7 pt-8 pb-6 sm:px-8 sm:pt-10 flex flex-col justify-center">
            <p className="text-[13px] font-semibold text-[#0B182B] mb-4">
              Masuk dengan akun internal
            </p>

            {error && (
              <div className="mb-3.5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                <WarningCircle weight="fill" className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Stacked Clean Input Box Group */}
              <div className="rounded-md border border-slate-300 bg-white overflow-hidden divide-y divide-slate-200 focus-within:border-[#0E4D85] focus-within:ring-2 focus-within:ring-[#0E4D85]/15 transition">
                <div className="relative flex items-center">
                  <label htmlFor="jamtara-split-username" className="sr-only">
                    Username
                  </label>
                  <User
                    weight="regular"
                    className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                  />
                  <input
                    ref={usernameInputRef}
                    id="jamtara-split-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    required
                    placeholder="Username"
                    className="w-full bg-transparent pl-9 pr-3 py-2.5 text-xs sm:text-[13px] text-[#0B182B] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center">
                  <label htmlFor="jamtara-split-password" className="sr-only">
                    Kata Sandi
                  </label>
                  <LockSimple
                    weight="regular"
                    className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                  />
                  <input
                    id="jamtara-split-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    required
                    placeholder="Kata sandi"
                    className="w-full bg-transparent pl-9 pr-9 py-2.5 text-xs sm:text-[13px] text-[#0B182B] placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                  >
                    {showPass ? (
                      <EyeSlash weight="regular" className="w-3.5 h-3.5" />
                    ) : (
                      <Eye weight="regular" className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#0E4D85] hover:bg-[#0B3B69] active:scale-[0.99] text-white font-semibold py-2.5 px-4 text-xs sm:text-[13px] transition-all duration-200 disabled:opacity-60 cursor-pointer shadow-xs"
              >
                {loading ? 'Memverifikasi...' : 'Masuk'}
              </button>

              <div className="pt-0.5 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="rounded border-slate-300 accent-[#0E4D85]"
                  />
                  Ingat sesi perangkat ini
                </label>
              </div>
            </form>
          </div>

          {/* Bottom Muted Slate Strip (Matching Reference Geometry) */}
          <div className="bg-[#EAEEF3] border-t border-slate-200/80 px-7 py-4 text-center">
            <span className="text-[11px] font-medium text-slate-600">
              Akses khusus internal Advokat &amp; Pimpinan
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
