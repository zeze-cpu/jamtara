import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Lock, ArrowRight, UserCheck, ArrowLeft } from 'lucide-react';
import { JamtaraCrest } from './JamtaraCrest';
import { api } from '../services/api';
import type { UserProfile } from '../types/office';

interface LoginPortalProps {
  onSuccess: (token: string, user: UserProfile) => void;
  onBackToLanding?: () => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Kepala Pengacara',
    name: 'Dr. Hendra Wijaya, S.H., LL.M.',
    username: 'hendra.wijaya',
    password: 'jamtara-kepala',
    badge: 'Akses Semua Ruang Tanpa Sandi',
    accent: 'border-[#B48A3E]/50 bg-[#B48A3E]/10 text-[#8A6420]',
  },
  {
    label: 'Pengacara R-101',
    name: 'Budi Santoso, S.H., M.H.',
    username: 'budi.santoso',
    password: 'pengacara123',
    badge: 'Sandi R-101: pidana101',
    accent: 'border-[#0F1F38]/20 bg-[#0F1F38]/5 text-[#0F1F38]',
  },
  {
    label: 'Pengacara R-102',
    name: 'Sari Kusuma, S.H., M.Kn.',
    username: 'sari.kusuma',
    password: 'pengacara123',
    badge: 'Sandi R-102: korporasi102',
    accent: 'border-[#0F1F38]/20 bg-[#0F1F38]/5 text-[#0F1F38]',
  },
  {
    label: 'Pengacara R-103',
    name: 'Dimas Pratama, S.H.',
    username: 'dimas.pratama',
    password: 'pengacara123',
    badge: 'Sandi R-103: perdata103',
    accent: 'border-[#0F1F38]/20 bg-[#0F1F38]/5 text-[#0F1F38]',
  },
];

export const LoginPortal: React.FC<LoginPortalProps> = ({ onSuccess, onBackToLanding }) => {
  const [username, setUsername] = useState('hendra.wijaya');
  const [password, setPassword] = useState('jamtara-kepala');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username, password);
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem Jamtara.');
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setUsername(acc.username);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#0B1528] text-[#F9F7F2] flex flex-col lg:flex-row">
      {/* Left Brand & Architecture Column */}
      <div className="lg:w-7/12 p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #B48A3E 0%, transparent 45%), radial-gradient(circle at 80% 80%, #1E3A5F 0%, transparent 50%)',
          }}
        />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full border border-[#38BDF8]/40 bg-[#0284C7]/15 text-[#7DD3FC] text-xs font-medium tracking-wider uppercase mb-6">
            Fiat Justitia Et Pereat Mundus
          </div>

          <div className="flex items-center gap-4 mb-5">
            <JamtaraCrest className="w-16 h-16 shrink-0" />
            <h1 className="font-serif-legal text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white">
              Kantor Hukum{' '}
              <span className="text-[#38BDF8] italic font-medium">Jamtara</span>
            </h1>
          </div>
          <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
            Platform ruang kerja digital terpadu untuk advokat dan manajemen firma hukum.
            Setiap ruang pengacara dilindungi sandi pribadi, dengan otoritas supervisi langsung
            oleh Kepala Pengacara serta ruang rapat virtual terenkripsi.
          </p>
        </div>

        <div className="relative z-10 grid sm:grid-cols-3 gap-4 mt-10">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <Lock className="w-5 h-5 text-[#D9B46A] mb-2.5" />
            <h3 className="font-semibold text-sm text-white">Ruang Kerja Bersandi</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Setiap pengacara wajib memasukkan sandi ruangan sebelum membuka form perkara &amp; draf hukum.
            </p>
          </div>
          <div className="rounded-xl border border-[#B48A3E]/30 bg-[#B48A3E]/10 p-4 backdrop-blur-sm">
            <ShieldCheck className="w-5 h-5 text-[#E6C98A] mb-2.5" />
            <h3 className="font-semibold text-sm text-white">Otoritas Kepala Pengacara</h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Kepala Pengacara dapat masuk ke seluruh ruang kerja pengacara tanpa memerlukan sandi ruangan.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <UserCheck className="w-5 h-5 text-[#D9B46A] mb-2.5" />
            <h3 className="font-semibold text-sm text-white">Room Meeting Virtual</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Konferensi video &amp; audio ala Zoom untuk rapat partner, mediasi, dan konsultasi klien.
            </p>
          </div>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:w-5/12 bg-[#F8FAFC] text-[#0B182B] p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto">
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F1F38] mb-6 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Beranda Jamtara
            </button>
          )}
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9A742E] mb-1.5">
              Gerbang Masuk Kantor
            </p>
            <h2 className="font-serif-legal text-3xl font-semibold text-[#0F1F38]">
              Masuk ke Jamtara Office
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Gunakan akun Advokat atau Kepala Pengacara Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Username Akun
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="contoh: hendra.wijaya"
                className="w-full rounded-xl border border-[#D8D1BE] bg-white px-4 py-3 text-sm text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#B48A3E]/50 focus:border-[#B48A3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Kata Sandi Akun
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#D8D1BE] bg-white pl-10 pr-4 py-3 text-sm text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#B48A3E]/50 focus:border-[#B48A3E]"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold py-3.5 px-5 text-sm transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? 'Memverifikasi Kredensial...' : 'Masuk ke Kantor Hukum Jamtara'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Account Switcher for Instant Demo */}
          <div className="mt-8 pt-6 border-t border-[#E4DEC9]">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Akses Cepat Uji Coba Peran (Klik untuk isi otomatis)
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => applyPreset(acc)}
                  className={`text-left rounded-xl border px-3.5 py-2.5 transition hover:shadow-sm cursor-pointer ${acc.accent}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{acc.label}</span>
                    <span className="font-mono-code text-[11px] opacity-85">{acc.badge}</span>
                  </div>
                  <div className="text-xs opacity-90 mt-0.5">{acc.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
