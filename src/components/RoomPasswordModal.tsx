import React, { useState } from 'react';
import { Lock, KeyRound, X, AlertCircle } from 'lucide-react';
import type { LawyerRoomSummary } from '../types/office';

interface RoomPasswordModalProps {
  room: LawyerRoomSummary | null;
  loading: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (password: string) => void;
}

const HINT_MAP: Record<string, string> = {
  'room-101': 'pidana101',
  'room-102': 'korporasi102',
  'room-103': 'perdata103',
};

export const RoomPasswordModal: React.FC<RoomPasswordModalProps> = ({
  room,
  loading,
  error,
  onClose,
  onSubmit,
}) => {
  const [password, setPassword] = useState('');

  if (!room) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1528]/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FBF9F4] border border-[#DFD8C5] shadow-2xl overflow-hidden">
        <div className="bg-[#0F1F38] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#B48A3E]/20 border border-[#B48A3E]/50 flex items-center justify-center text-[#E6C98A]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-[#D9B46A]">
                {room.roomNumber} • Akses Terproteksi
              </p>
              <h3 className="font-serif-legal text-xl font-semibold leading-tight mt-0.5">
                {room.name}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-white border border-[#E6DFCE] p-3.5 text-xs text-slate-600">
            <div>
              Pemilik Ruang: <strong className="text-[#0F1F38]">{room.ownerName}</strong>
            </div>
            <div className="mt-1">
              Sesuai kebijakan Kantor Hukum Jamtara, advokat wajib memasukkan{' '}
              <strong>Sandi Ruang Kerja</strong> sebelum mengakses berkas klien.
              <span className="text-[#8A6420] font-medium">
                {' '}
                (Hanya Kepala Pengacara yang dapat masuk tanpa sandi.)
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Masukkan Sandi Ruang Kerja
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ketik sandi ruangan..."
                required
                className="w-full rounded-xl border border-[#D8D1BE] bg-white pl-10 pr-4 py-3 text-sm text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
              />
            </div>
            {HINT_MAP[room.id] && (
              <button
                type="button"
                onClick={() => setPassword(HINT_MAP[room.id])}
                className="mt-2 text-[11px] font-mono-code text-[#8A6420] hover:underline cursor-pointer"
              >
                Isi sandi default demo ({HINT_MAP[room.id]})
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#D8D1BE] text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#0F1F38] hover:bg-[#1A3157] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Memeriksa Sandi...' : 'Buka Ruang Kerja'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
