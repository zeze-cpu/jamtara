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
  onSuccess: (user: UserProfile) => void;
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
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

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
      const res = await api.login(username, password, rememberDevice);
      setPassword('');
      onSuccess(res.user);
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
        className={`relative z-10 w-full max-w-[760px] md:min-h-[430px] overflow-hidden rounded-2xl bg-[#F8F7F2] shadow-[0_32px_100px_rgba(4,12,26,0.6)] ring-1 ring-white/20 grid grid-cols-1 md:grid-cols-12 transition-all duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-3 opacity-0'
        }`}
      >
        {/* Close Button (Top Right of Card) */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup jendela masuk"
          className="absolute top-3.5 right-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white md:text-slate-500 md:hover:bg-[#9E1B1E]/5 md:hover:text-[#9E1B1E]"
        >
          <X weight="regular" className="w-4 h-4" />
        </button>

        {/* LEFT PANEL: Jamtara Institutional Blue Brand Block (~55% width) */}
        <div className="relative flex flex-col justify-center overflow-hidden bg-[#0B182B] px-7 py-8 text-white sm:px-10 sm:py-10 md:col-span-7">
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 15%, rgba(54,179,229,0.28), transparent 48%), radial-gradient(circle at 88% 92%, rgba(158,27,30,0.16), transparent 32%)',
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
                <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#D4A039]">
                  Fiat Justitia Et Pereat Mundus
                </p>
              </div>
            </div>

            <div className="mt-9 hidden flex-col gap-4 border-t border-white/15 pt-6 text-xs leading-5 text-white/80 sm:flex">
              <div className="flex items-center gap-3">
                <LockKey weight="regular" className="h-4 w-4 shrink-0 text-[#36B3E5]" />
                <span>Ruang kerja advokat yang aman dan terjaga</span>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck weight="regular" className="h-4 w-4 shrink-0 text-[#36B3E5]" />
                <span>Supervisi langsung oleh Kepala Pengacara</span>
              </div>
              <div className="flex items-center gap-3">
                <VideoCamera weight="regular" className="h-4 w-4 shrink-0 text-[#36B3E5]" />
                <span>Gelar perkara dan rapat virtual internal</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Clean White Sign-In Form + Muted Slate Bottom Band (~45% width) */}
        <div className="flex flex-col justify-between bg-[#F8F7F2] text-[#0B182B] md:col-span-5">
          <div className="flex-1 px-7 pt-8 pb-6 sm:px-8 sm:pt-10 flex flex-col justify-center">
            <div className="mb-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#176B8A]">Portal internal</p>
            </div>

            {error && (
              <div className="mb-3.5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                <WarningCircle weight="fill" className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Stacked Clean Input Box Group */}
              <div className="overflow-hidden rounded-lg border border-[#0B182B]/15 bg-white divide-y divide-[#0B182B]/10 transition focus-within:border-[#36B3E5] focus-within:ring-2 focus-within:ring-[#36B3E5]/20">
                <div className="relative flex items-center">
                  <label htmlFor="jamtara-split-username" className="sr-only">
                    Username
                  </label>
                  <User
                    weight="regular"
                    className="absolute left-3 h-4 w-4 text-slate-400 pointer-events-none"
                  />
                  <input
                    ref={usernameInputRef}
                    id="jamtara-split-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
                        event.preventDefault();
                        passwordInputRef.current?.focus();
                      }
                    }}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    required
                    placeholder="Username"
                    className="w-full bg-transparent py-3 pl-9 pr-3 text-sm text-[#0B182B] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center">
                  <label htmlFor="jamtara-split-password" className="sr-only">
                    Kata Sandi
                  </label>
                  <LockSimple
                    weight="regular"
                    className="absolute left-3 h-4 w-4 text-slate-400 pointer-events-none"
                  />
                  <input
                    ref={passwordInputRef}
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
                    className="w-full bg-transparent py-3 pl-9 pr-9 text-sm text-[#0B182B] placeholder:text-slate-400 focus:outline-none"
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
                className="w-full rounded-lg bg-[#9E1B1E] px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(158,27,30,0.18)] transition-all duration-200 hover:bg-[#831619] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] focus-visible:ring-offset-2"
              >
                {loading ? 'Memverifikasi...' : 'Masuk'}
              </button>

              <div className="pt-0.5 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="rounded border-slate-300 accent-[#176B8A]"
                  />
                  Ingat sesi perangkat ini
                </label>
              </div>
            </form>
          </div>

          {/* Bottom Muted Slate Strip (Matching Reference Geometry) */}
          <div className="border-t border-[#0B182B]/10 bg-[#EEF2F4] px-7 py-4 text-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#475569]">
              Akses khusus internal Advokat &amp; Pimpinan
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
