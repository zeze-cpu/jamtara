import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, Hand } from 'lucide-react';

export const VideoTile: React.FC<{
  name: string;
  role: string;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  isSelf?: boolean;
  screenSharing?: boolean;
  stream?: MediaStream | null;
  compact?: boolean;
}> = ({
  name,
  role,
  micOn,
  camOn,
  handRaised,
  isSelf,
  screenSharing,
  stream,
  compact,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Elemen <video> hanya dipasang saat `stream && (camOn || screenSharing)`.
  // Bila salah satu pemicu itu berubah, React bisa memasang node DOM baru
  // dengan `srcObject` kosong, jadi ketiganya harus ada di daftar dependensi.
  // Penugasan dijaga agar tidak menulis ulang stream yang sama — menulis ulang
  // dapat memicu pemuatan ulang media dan membuat gambar berkedip.
  useEffect(() => {
    const video = videoRef.current;
    const nextStream = stream || null;
    if (video && video.srcObject !== nextStream) {
      video.srcObject = nextStream;
    }
  }, [stream, camOn, screenSharing]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const isHead = role === 'KEPALA_PENGACARA';

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl border bg-[#0C1C30] transition-all ${
        handRaised
          ? 'border-[#E5BD69] ring-2 ring-[#D4A039]/30'
          : isHead
          ? 'border-[#D4A039]/60'
          : 'border-white/10'
      } ${compact ? 'h-36' : 'min-h-[220px] sm:min-h-[260px] h-full'}`}
    >
      {stream && (camOn || screenSharing) ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={Boolean(isSelf)}
          className={`w-full h-full object-cover ${isSelf ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-4 text-center">
          <div
            className={`rounded-full flex items-center justify-center font-bold text-white shadow-lg ${
              compact ? 'w-12 h-12 text-sm' : 'w-20 h-20 text-2xl'
            } ${
              isHead
                ? 'bg-gradient-to-br from-[#E5BD69] to-[#9B6B1F]'
                : 'bg-gradient-to-br from-[#1E3A5F] to-[#0F1F38]'
            }`}
          >
            {initials}
          </div>
          {!compact && (
            <span className="mt-3 text-xs text-slate-400">
              {camOn ? 'Menghubungkan video...' : 'Kamera dimatikan'}
            </span>
          )}
        </div>
      )}

      {/* Top badges */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        {isHead ? (
          <span className="rounded-md bg-[#D4A039] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#101A29]">
            Kepala Pengacara
          </span>
        ) : screenSharing ? (
          <span className="rounded-md border border-[#36B3E5]/30 bg-[#36B3E5]/10 px-2 py-0.5 text-[10px] font-semibold text-[#9DDCF1]">
            Berbagi Layar
          </span>
        ) : (
          <span />
        )}

        {handRaised && (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#E5BD69] px-2 py-0.5 text-[11px] font-bold text-[#101A29] shadow">
            <Hand className="w-3 h-3" /> Angkat Tangan
          </span>
        )}
      </div>

      {/* Bottom Nameplate */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-xs font-medium max-w-[85%]">
          {micOn ? (
            <Mic className="h-3.5 w-3.5 shrink-0 text-[#36B3E5]" />
          ) : (
            <MicOff className="h-3.5 w-3.5 shrink-0 text-[#F09A9C]" />
          )}
          <span className="truncate">
            {name} {isSelf ? '(Anda)' : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
