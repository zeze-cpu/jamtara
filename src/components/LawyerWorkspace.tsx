import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  FileText,
  Clock,
  ShieldCheck,
  KeyRound,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Send,
} from 'lucide-react';
import { api } from '../services/api';
import {
  CASE_STATUSES,
  DOC_TYPES,
  DRAFT_TEMPLATES,
  LEGAL_CATEGORIES,
} from '../data/legalTemplates';
import type { LegalDraft, RoomWorkspace, UserProfile } from '../types/office';

interface LawyerWorkspaceProps {
  user: UserProfile;
  workspace: RoomWorkspace;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}

type WorkTab = 'cases' | 'drafts' | 'logs';

export const LawyerWorkspace: React.FC<LawyerWorkspaceProps> = ({
  user,
  workspace,
  onBack,
  onRefresh,
}) => {
  const isHead = user.role === 'KEPALA_PENGACARA';
  const canChangePass = isHead || user.id === workspace.room.ownerId;

  const [tab, setTab] = useState<WorkTab>('cases');
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Change room password modal inline state
  const [showPassBox, setShowPassBox] = useState(false);
  const [newRoomPass, setNewRoomPass] = useState('');

  // Case form state
  const [caseNumber, setCaseNumber] = useState('');
  const [clientName, setClientName] = useState('');
  const [opposingParty, setOpposingParty] = useState('');
  const [category, setCategory] = useState(LEGAL_CATEGORIES[0]);
  const [court, setCourt] = useState('PN Jakarta Selatan');
  const [status, setStatus] = useState(CASE_STATUSES[0]);
  const [nextHearingDate, setNextHearingDate] = useState('');
  const [disputeValue, setDisputeValue] = useState('');
  const [summary, setSummary] = useState('');
  const [savingCase, setSavingCase] = useState(false);

  // Draft form state
  const [draftTitle, setDraftTitle] = useState('');
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [linkedCaseId, setLinkedCaseId] = useState('');
  const [legalBasis, setLegalBasis] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [evidenceList, setEvidenceList] = useState('');
  const [submitForReview, setSubmitForReview] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);

  // Head lawyer review notes per draft
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Work log form state
  const [logCaseNum, setLogCaseNum] = useState('');
  const [logActivity, setLogActivity] = useState('');
  const [logHours, setLogHours] = useState('2.0');
  const [logBillable, setLogBillable] = useState(true);
  const [savingLog, setSavingLog] = useState(false);

  const notify = (msg: string) => {
    setErrorMsg('');
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(''), 4000);
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCase(true);
    setErrorMsg('');
    try {
      await api.createCase(workspace.room.id, {
        caseNumber,
        clientName,
        opposingParty,
        category,
        court,
        status,
        nextHearingDate,
        disputeValue,
        summary,
      });
      setCaseNumber('');
      setClientName('');
      setOpposingParty('');
      setDisputeValue('');
      setSummary('');
      await onRefresh();
      notify('Perkara baru berhasil dicatat ke berkas ruang kerja.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perkara.');
    } finally {
      setSavingCase(false);
    }
  };

  const handleStatusChange = async (caseId: string, newStatus: string) => {
    try {
      await api.updateCaseStatus(caseId, newStatus);
      await onRefresh();
      notify('Status perkara diperbarui.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const handleApplyTemplate = () => {
    const tpl = DRAFT_TEMPLATES[docType];
    if (!tpl) {
      setLegalBasis('KUHPerdata / KUHAP & Peraturan Perundang-undangan Terkait');
      setDraftContent(
        `DRAF ${docType.toUpperCase()} — KANTOR HUKUM JAMTARA\n\n1. IDENTITAS PARA PIHAK:\n...\n\n2. URAIAN FAKTA & PERTIMBANGAN HUKUM:\n...\n\n3. PERMOHONAN / KESIMPULAN:\n...`
      );
      return;
    }
    setLegalBasis(tpl.legalBasis);
    setDraftContent(tpl.content);
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDraft(true);
    setErrorMsg('');
    try {
      await api.createDraft(workspace.room.id, {
        title: draftTitle,
        docType,
        caseId: linkedCaseId || null,
        legalBasis,
        content: draftContent,
        evidenceList,
        submitForReview,
      });
      setDraftTitle('');
      setLegalBasis('');
      setDraftContent('');
      setEvidenceList('');
      await onRefresh();
      notify(
        submitForReview
          ? 'Berkas hukum tersimpan & diajukan untuk review Kepala Pengacara.'
          : 'Draf berkas hukum tersimpan di ruang kerja.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan berkas.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleReviewDraft = async (
    draftId: string,
    reviewStatus: LegalDraft['reviewStatus']
  ) => {
    try {
      await api.reviewDraft(draftId, reviewStatus, reviewNotes[draftId] || '');
      await onRefresh();
      notify(`Status berkas diperbarui menjadi "${reviewStatus}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan hasil review.');
    }
  };

  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLog(true);
    setErrorMsg('');
    try {
      await api.createWorkLog(workspace.room.id, {
        caseNumber: logCaseNum || 'Administrasi Umum',
        activity: logActivity,
        hours: Number(logHours) || 1,
        billable: logBillable,
      });
      setLogActivity('');
      await onRefresh();
      notify('Catatan jam kerja advokat berhasil disimpan.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan log kerja.');
    } finally {
      setSavingLog(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.changeRoomPassword(workspace.room.id, newRoomPass);
      setNewRoomPass('');
      setShowPassBox(false);
      notify('Sandi ruang kerja berhasil diubah.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengubah sandi.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Top Access Mode Banner */}
      <div
        className={`rounded-2xl p-4 sm:p-5 border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          workspace.accessMode === 'BYPASS_KEPALA_PENGACARA'
            ? 'bg-[#0F1F38] text-white border-[#B48A3E]'
            : 'bg-emerald-950 text-white border-emerald-500/40'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              workspace.accessMode === 'BYPASS_KEPALA_PENGACARA'
                ? 'bg-[#B48A3E] text-[#0F1F38]'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
            }`}
          >
            {workspace.accessMode === 'BYPASS_KEPALA_PENGACARA' ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <KeyRound className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-white/15 text-[#E6C98A]">
                {workspace.room.roomNumber}
              </span>
              <h1 className="font-serif-legal text-xl sm:text-2xl font-semibold">
                {workspace.room.name}
              </h1>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Penanggung Jawab: <strong className="text-white">{workspace.room.ownerName}</strong> ({workspace.room.ownerNia}) •{' '}
              {workspace.accessMode === 'BYPASS_KEPALA_PENGACARA'
                ? 'Masuk melalui Otoritas Kepala Pengacara (Tanpa Sandi Ruangan)'
                : 'Akses Terverifikasi Sandi Ruang Kerja'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canChangePass && (
            <button
              type="button"
              onClick={() => setShowPassBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Ubah Sandi Ruang
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0F1F38] hover:bg-slate-100 text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Denah
          </button>
        </div>
      </div>

      {/* Inline Change Password Form */}
      {showPassBox && (
        <form
          onSubmit={handleChangePassword}
          className="rounded-xl bg-white border border-[#B48A3E]/50 p-4 flex flex-wrap items-center gap-3 shadow-xs"
        >
          <span className="text-xs font-semibold text-[#0F1F38]">
            Atur Sandi Baru untuk {workspace.room.roomNumber}:
          </span>
          <input
            type="password"
            value={newRoomPass}
            onChange={(e) => setNewRoomPass(e.target.value)}
            placeholder="Minimal 4 karakter"
            required
            className="rounded-lg border border-[#D8D1BE] px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg bg-[#0F1F38] text-white text-xs font-semibold cursor-pointer"
          >
            Simpan Sandi
          </button>
          <button
            type="button"
            onClick={() => setShowPassBox(false)}
            className="px-3 py-1.5 rounded-lg text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Batal
          </button>
        </form>
      )}

      {/* Alerts */}
      {bannerMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {bannerMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Workspace Form Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2DAC6] pb-3">
        <button
          type="button"
          onClick={() => setTab('cases')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'cases'
              ? 'bg-[#0F1F38] text-white'
              : 'bg-white border border-[#E2DAC6] text-slate-700 hover:bg-[#FAF7EE]'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Form Perkara &amp; Klien ({workspace.cases.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('drafts')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'drafts'
              ? 'bg-[#0F1F38] text-white'
              : 'bg-white border border-[#E2DAC6] text-slate-700 hover:bg-[#FAF7EE]'
          }`}
        >
          <FileText className="w-4 h-4" />
          Form Berkas &amp; Draf Hukum ({workspace.drafts.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'logs'
              ? 'bg-[#0F1F38] text-white'
              : 'bg-white border border-[#E2DAC6] text-slate-700 hover:bg-[#FAF7EE]'
          }`}
        >
          <Clock className="w-4 h-4" />
          Form Log Kerja Advokat ({workspace.workLogs.length})
        </button>
      </div>

      {/* TAB 1: CASE INTAKE FORM */}
      {tab === 'cases' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateCase}
            className="lg:col-span-5 rounded-2xl bg-white border border-[#E2DAC6] p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div>
              <h2 className="font-serif-legal text-xl font-semibold text-[#0F1F38]">
                Form Pendaftaran Perkara Baru
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Catat klien baru, nomor registrasi perkara, dan agenda sidang.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Nomor Perkara / Reg
                </label>
                <input
                  type="text"
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value)}
                  placeholder="cth: 210/Pdt.G/2026/PN"
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Kategori Hukum
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
                >
                  {LEGAL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Nama Klien / Pemberi Kuasa *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nama perorangan atau perusahaan klien"
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Pihak Lawan / Terkait
                </label>
                <input
                  type="text"
                  value={opposingParty}
                  onChange={(e) => setOpposingParty(e.target.value)}
                  placeholder="Tergugat / JPU / Termohon"
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Pengadilan / Forum
                </label>
                <input
                  type="text"
                  value={court}
                  onChange={(e) => setCourt(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Status Perkara
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-2.5 py-2 text-xs focus:outline-none"
                >
                  {CASE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Jadwal Sidang
                </label>
                <input
                  type="date"
                  value={nextHearingDate}
                  onChange={(e) => setNextHearingDate(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-2.5 py-2 text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Nilai Sengketa
                </label>
                <input
                  type="text"
                  value={disputeValue}
                  onChange={(e) => setDisputeValue(e.target.value)}
                  placeholder="Rp ..."
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Kronologi &amp; Catatan Strategi Hukum
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Ringkasan duduk perkara dan rencana langkah hukum..."
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
              />
            </div>

            <button
              type="submit"
              disabled={savingCase}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F1F38] hover:bg-[#19325A] text-white py-2.5 px-4 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {savingCase ? 'Menyimpan Perkara...' : 'Simpan ke Daftar Perkara'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3.5">
            {workspace.cases.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-[#D8D1BE] p-10 text-center text-sm text-slate-500">
                Belum ada perkara tercatat di ruang kerja ini.
              </div>
            ) : (
              workspace.cases.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-white border border-[#E2DAC6] p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono-code text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0F1F38]/10 text-[#0F1F38]">
                        {c.caseNumber}
                      </span>
                      <h3 className="font-serif-legal text-lg font-semibold text-[#0F1F38] mt-1.5">
                        {c.clientName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Lawan: {c.opposingParty} • {c.category} • {c.court}
                      </p>
                    </div>

                    <select
                      value={c.status}
                      onChange={(e) => handleStatusChange(c.id, e.target.value)}
                      className="rounded-lg border border-[#D8D1BE] bg-[#FAF8F3] px-2.5 py-1.5 text-xs font-semibold text-[#0F1F38]"
                    >
                      {CASE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {c.summary && (
                    <p className="text-xs text-slate-700 leading-relaxed bg-[#FAF8F2] rounded-xl p-3 border border-[#EFE9D8]">
                      {c.summary}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                    <span>
                      Nilai Sengketa: <strong className="text-[#0F1F38]">{c.disputeValue}</strong>
                    </span>
                    <span>
                      Agenda Sidang:{' '}
                      <strong className="text-[#8A6420]">
                        {c.nextHearingDate || 'Belum dijadwalkan'}
                      </strong>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEGAL DOCUMENT DRAFTING FORM */}
      {tab === 'drafts' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateDraft}
            className="lg:col-span-5 rounded-2xl bg-white border border-[#E2DAC6] p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif-legal text-xl font-semibold text-[#0F1F38]">
                  Form Penyusunan Berkas Hukum
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Susun gugatan, somasi, surat kuasa, atau legal opinion.
                </p>
              </div>
              <button
                type="button"
                onClick={handleApplyTemplate}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#B48A3E]/15 text-[#8A6420] hover:bg-[#B48A3E]/25 text-[11px] font-semibold cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Isi Template
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Judul Dokumen Hukum *
              </label>
              <input
                type="text"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="cth: Surat Gugatan Wanprestasi PT Maju"
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Jenis Berkas
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Tautkan Perkara
                </label>
                <select
                  value={linkedCaseId}
                  onChange={(e) => setLinkedCaseId(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
                >
                  <option value="">-- Umum / Tanpa Tautan --</option>
                  {workspace.cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseNumber} ({c.clientName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Dasar Hukum / Pasal Acuan
              </label>
              <input
                type="text"
                value={legalBasis}
                onChange={(e) => setLegalBasis(e.target.value)}
                placeholder="cth: Pasal 1243 KUHPerdata, UU No. 40 Tahun 2007"
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Isi Draf &amp; Argumentasi Hukum *
              </label>
              <textarea
                rows={5}
                required
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                placeholder="Tuliskan posita, petitum, atau pokok analisis hukum..."
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Daftar Lampiran / Alat Bukti
              </label>
              <textarea
                rows={2}
                value={evidenceList}
                onChange={(e) => setEvidenceList(e.target.value)}
                placeholder="1. Fotokopi Perjanjian..."
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={submitForReview}
                onChange={(e) => setSubmitForReview(e.target.checked)}
                className="rounded border-slate-300 accent-[#0F1F38]"
              />
              Ajukan langsung ke Kepala Pengacara untuk review
            </label>

            <button
              type="submit"
              disabled={savingDraft}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F1F38] hover:bg-[#19325A] text-white py-2.5 px-4 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {savingDraft ? 'Menyimpan Berkas...' : 'Simpan Berkas Hukum'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {workspace.drafts.map((d) => {
              const badgeColor =
                d.reviewStatus === 'Disetujui'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : d.reviewStatus === 'Menunggu Review'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : d.reviewStatus === 'Revisi'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';

              return (
                <div
                  key={d.id}
                  className="rounded-2xl bg-white border border-[#E2DAC6] p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6420]">
                        {d.docType}
                      </span>
                      <h3 className="font-serif-legal text-lg font-semibold text-[#0F1F38]">
                        {d.title}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Disusun oleh: {d.authorName}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeColor}`}>
                      {d.reviewStatus}
                    </span>
                  </div>

                  {d.legalBasis && (
                    <div className="text-xs text-[#0F1F38] bg-[#F4EFE2] px-3 py-1.5 rounded-lg">
                      <strong>Dasar Hukum:</strong> {d.legalBasis}
                    </div>
                  )}

                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-[#FAF8F3] p-3.5 rounded-xl border border-[#EFE9D8]">
                    {d.content}
                  </p>

                  {d.evidenceList && (
                    <div className="text-[11px] text-slate-600 whitespace-pre-line">
                      <strong>Alat Bukti:</strong>
                      <br />
                      {d.evidenceList}
                    </div>
                  )}

                  {d.headLawyerNote && (
                    <div className="rounded-xl bg-[#0F1F38]/5 border border-[#B48A3E]/40 p-3 text-xs text-[#0F1F38]">
                      <strong className="text-[#8A6420]">Arahan Kepala Pengacara:</strong>{' '}
                      {d.headLawyerNote}
                    </div>
                  )}

                  {/* Supervisory Review Action Box (Only Kepala Pengacara) */}
                  {isHead && (
                    <div className="pt-3 border-t border-[#EFE9D8] space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420] flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Tindakan Supervisi Kepala Pengacara
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={reviewNotes[d.id] ?? d.headLawyerNote}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                          }
                          placeholder="Tulis catatan / arahan untuk advokat..."
                          className="flex-1 rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
                        />
                        <button
                          type="button"
                          onClick={() => handleReviewDraft(d.id, 'Disetujui')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewDraft(d.id, 'Revisi')}
                          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Minta Revisi
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: BILLABLE WORK LOG FORM */}
      {tab === 'logs' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateLog}
            className="lg:col-span-4 rounded-2xl bg-white border border-[#E2DAC6] p-5 space-y-4 shadow-xs"
          >
            <div>
              <h2 className="font-serif-legal text-xl font-semibold text-[#0F1F38]">
                Form Log Aktivitas &amp; Jam Kerja
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Catat durasi penanganan perkara dan jam tagihan klien.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Nomor Perkara Terkait
              </label>
              <input
                type="text"
                value={logCaseNum}
                onChange={(e) => setLogCaseNum(e.target.value)}
                placeholder="cth: 142/Pid.B/2026"
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Durasi (Jam)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={logHours}
                  onChange={(e) => setLogHours(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={logBillable}
                    onChange={(e) => setLogBillable(e.target.checked)}
                    className="accent-[#0F1F38]"
                  />
                  Billable Klien
                </label>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Uraian Pekerjaan *
              </label>
              <textarea
                rows={3}
                required
                value={logActivity}
                onChange={(e) => setLogActivity(e.target.value)}
                placeholder="cth: Menghadiri sidang pembuktian saksi..."
                className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingLog}
              className="w-full rounded-xl bg-[#0F1F38] hover:bg-[#19325A] text-white py-2.5 text-xs font-semibold cursor-pointer"
            >
              {savingLog ? 'Menyimpan...' : 'Catat Aktivitas Kerja'}
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-white border border-[#E2DAC6] overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F2] border-b border-[#E2DAC6] text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Perkara</th>
                  <th className="px-4 py-3">Uraian Aktivitas</th>
                  <th className="px-4 py-3 text-right">Durasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAD9]">
                {workspace.workLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      Belum ada catatan aktivitas kerja.
                    </td>
                  </tr>
                ) : (
                  workspace.workLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FCFBF8]">
                      <td className="px-4 py-3 font-mono-code whitespace-nowrap text-slate-600">
                        {log.date}
                      </td>
                      <td className="px-4 py-3 font-mono-code text-[#0F1F38]">
                        {log.caseNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <div>{log.activity}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {log.authorName} • {log.billable ? 'Billable' : 'Internal'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0F1F38] whitespace-nowrap">
                        {log.hours} jam
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
