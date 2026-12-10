import React from 'react';
import { Shield, Copy, Check } from 'lucide-react';

interface MeetingHeaderProps {
  title: string;
  roomCode: string;
  elapsedLabel: string;
  mediaNotice: string;
  copiedCode: boolean;
  onCopyRoomCode: () => void;
}

export const MeetingHeader: React.FC<MeetingHeaderProps> = ({
  title,
  roomCode,
  elapsedLabel,
  mediaNotice,
  copiedCode,
  onCopyRoomCode,
}) => (
  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#091729] px-4 py-2.5 sm:px-6">
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex items-center gap-1.5 rounded-md border border-[#36B3E5]/25 bg-[#36B3E5]/[0.08] px-2.5 py-1 text-[11px] font-semibold text-[#9DDCF1]">
        <Shield className="w-3.5 h-3.5" />
        Terenkripsi
      </div>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold truncate">{title}</h2>
        <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono-code">
          <span>{roomCode}</span>
          <span>•</span>
          <span>{elapsedLabel}</span>
        </div>
      </div>
    </div>

    <div className="flex items-center gap-2">
      {mediaNotice && (
        <span role="status" className="rounded-lg border border-[#D4A039]/20 bg-[#D4A039]/[0.08] px-2.5 py-1 text-[11px] text-[#E5BD69]">
          {mediaNotice}
        </span>
      )}
      <button
        type="button"
        onClick={onCopyRoomCode}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium transition hover:bg-white/[0.09]"
      >
        {copiedCode ? <Check className="h-3.5 w-3.5 text-[#36B3E5]" /> : <Copy className="h-3.5 w-3.5" />}
        {copiedCode ? 'Kode disalin' : 'Salin kode ruang'}
      </button>
    </div>
  </div>
);
