import React from 'react';
import { Check, Eye, EyeOff, Info, LockKeyhole, Save, X } from 'lucide-react';

export interface PasswordRequirement {
  label: string;
  met: boolean;
}

export interface PasswordVisibility {
  current: boolean;
  new: boolean;
  confirm: boolean;
}

interface ChangePasswordModalProps {
  roomNumber: string;
  currentRoomPass: string;
  setCurrentRoomPass: React.Dispatch<React.SetStateAction<string>>;
  newRoomPass: string;
  setNewRoomPass: React.Dispatch<React.SetStateAction<string>>;
  confirmRoomPass: string;
  setConfirmRoomPass: React.Dispatch<React.SetStateAction<string>>;
  passwordVisibility: PasswordVisibility;
  setPasswordVisibility: React.Dispatch<React.SetStateAction<PasswordVisibility>>;
  passwordRequirements: PasswordRequirement[];
  passwordStrength: number;
  passwordStrengthLabel: string;
  passwordStrengthColor: string;
  passwordError: string;
  savingPassword: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  roomNumber,
  currentRoomPass,
  setCurrentRoomPass,
  newRoomPass,
  setNewRoomPass,
  confirmRoomPass,
  setConfirmRoomPass,
  passwordVisibility,
  setPasswordVisibility,
  passwordRequirements,
  passwordStrength,
  passwordStrengthLabel,
  passwordStrengthColor,
  passwordError,
  savingPassword,
  onClose,
  onSubmit,
}) => (
        <div
          className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-room-password-title"
            aria-describedby="change-room-password-description"
            className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[540px] overflow-y-auto rounded-[26px] border border-[#E5BD69]/45 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.13),transparent_45%),linear-gradient(155deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_55px_rgba(212,160,57,0.09)]"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/65 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
            <button
              type="button"
              aria-label="Tutup ubah sandi"
              disabled={savingPassword}
              onClick={onClose}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:border-white/15 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
            >
              <X size={18} />
            </button>

            <div className="relative px-6 pb-6 pt-7 sm:px-9 sm:pb-8 sm:pt-8">
              <div className="mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-full border border-[#E5BD69]/75 bg-[radial-gradient(circle_at_35%_25%,rgba(240,201,120,0.2),rgba(212,160,57,0.04)_68%)] text-[#F0C978] shadow-[0_0_0_7px_rgba(212,160,57,0.045),0_0_32px_rgba(212,160,57,0.16),inset_0_1px_0_rgba(255,255,255,0.16)]">
                <LockKeyhole className="h-7 w-7" />
              </div>
              <div className="mt-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BD69]">
                  Keamanan ruang kerja
                </p>
                <h2 id="change-room-password-title" className="mt-1.5 font-serif-legal text-[28px] font-semibold leading-tight tracking-[-0.025em] sm:text-[31px]">
                  Ubah Sandi
                </h2>
                <p id="change-room-password-description" className="mx-auto mt-2 max-w-[44ch] text-[13px] leading-5 text-slate-300/75">
                  Perbarui sandi ruang {roomNumber} untuk menjaga keamanan akses.
                </p>
              </div>

              <form onSubmit={onSubmit} className="mt-5 space-y-3.5">
                {([
                  {
                    id: 'current-room-password',
                    label: 'Sandi Saat Ini',
                    value: currentRoomPass,
                    setValue: setCurrentRoomPass,
                    visibleKey: 'current' as const,
                    placeholder: 'Masukkan sandi saat ini',
                    autoComplete: 'current-password',
                  },
                  {
                    id: 'new-room-password',
                    label: 'Sandi Baru',
                    value: newRoomPass,
                    setValue: setNewRoomPass,
                    visibleKey: 'new' as const,
                    placeholder: 'Masukkan sandi baru',
                    autoComplete: 'new-password',
                  },
                  {
                    id: 'confirm-room-password',
                    label: 'Konfirmasi Sandi Baru',
                    value: confirmRoomPass,
                    setValue: setConfirmRoomPass,
                    visibleKey: 'confirm' as const,
                    placeholder: 'Ulangi sandi baru',
                    autoComplete: 'new-password',
                  },
                ]).map((field) => (
                  <div key={field.id}>
                    <label htmlFor={field.id} className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-white/90">
                      <LockKeyhole className="h-4 w-4 text-[#E5BD69]" />
                      {field.label}
                    </label>
                    <div className="group relative">
                      <input
                        id={field.id}
                        type={passwordVisibility[field.visibleKey] ? 'text' : 'password'}
                        autoComplete={field.autoComplete}
                        minLength={field.visibleKey === 'current' ? undefined : 8}
                        required
                        value={field.value}
                        onChange={(event) => field.setValue(event.target.value)}
                        placeholder={field.placeholder}
                        className="h-11 w-full rounded-xl border border-white/[0.18] bg-[#13263A]/90 pl-3.5 pr-12 text-[13px] text-white shadow-[inset_0_1px_2px_rgba(0,0,0,0.18)] outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                      />
                      <button
                        type="button"
                        aria-label={passwordVisibility[field.visibleKey] ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                        aria-pressed={passwordVisibility[field.visibleKey]}
                        onClick={() => setPasswordVisibility((previous) => ({
                          ...previous,
                          [field.visibleKey]: !previous[field.visibleKey],
                        }))}
                        className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/45 transition hover:bg-white/[0.07] hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                      >
                        {passwordVisibility[field.visibleKey] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-3 pt-0.5">
                  <span className="shrink-0 text-[11px] font-medium text-white/65">Kekuatan Sandi:</span>
                  <div className="flex min-w-0 flex-1 gap-1">
                    {[0, 1, 2, 3].map((segment) => (
                      <span
                        key={segment}
                        className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                          segment < passwordStrength ? passwordStrengthColor : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`shrink-0 text-[11px] font-semibold ${
                    passwordStrength === 4 ? 'text-emerald-300' : passwordStrength >= 2 ? 'text-[#E5BD69]' : 'text-white/45'
                  }`}>
                    {passwordStrengthLabel}
                  </span>
                </div>

                <div className="rounded-xl border border-[#D4A039]/45 bg-[#D4A039]/[0.07] px-3.5 py-3">
                  <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-white/85">
                    <Info className="h-4 w-4 text-[#E5BD69]" />
                    Ketentuan Sandi
                  </div>
                  <ul className="grid gap-x-3 gap-y-1.5 pl-0.5 sm:grid-cols-2">
                    {passwordRequirements.map((requirement) => (
                      <li key={requirement.label} className={`flex items-center gap-1.5 text-[11px] ${
                        requirement.met ? 'text-emerald-300' : 'text-white/50'
                      }`}>
                        <Check className={`h-3.5 w-3.5 shrink-0 ${requirement.met ? 'opacity-100' : 'opacity-35'}`} />
                        {requirement.label}
                      </li>
                    ))}
                  </ul>
                </div>

                {passwordError && (
                  <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-xs leading-5 text-red-200">
                    {passwordError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2.5 border-t border-white/[0.08] pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={savingPassword}
                    onClick={onClose}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-5 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-5 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 hover:shadow-[0_10px_28px_rgba(212,160,57,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingPassword ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
);
