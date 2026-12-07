import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Download,
  FolderOpen,
  FileText,
  Clock,
  ShieldCheck,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Send,
  Video,
  CalendarDays,
  Scale,
  Check,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  Gavel,
  Landmark,
  UserRound,
  UsersRound,
  Layers,
  Save,
  UploadCloud,
  X,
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
  onRefresh: () => Promise<void>;
  onOpenMeeting?: () => void;
  initialSection?: LawyerWorkspaceSection;
  caseFormRequest?: number;
  documentFormRequest?: number;
  hearingFormRequest?: number;
  showPassBox: boolean;
  onPassBoxChange: (open: boolean) => void;
}

type WorkTab = 'cases' | 'drafts' | 'hearings' | 'logs';
export type LawyerWorkspaceSection = 'overview' | 'cases' | 'drafts' | 'hearings' | 'logs';

export const LawyerWorkspace: React.FC<LawyerWorkspaceProps> = ({
  user,
  workspace,
  onRefresh,
  onOpenMeeting,
  initialSection = 'overview',
  caseFormRequest = 0,
  documentFormRequest = 0,
  hearingFormRequest = 0,
  showPassBox,
  onPassBoxChange,
}) => {
  const isHead = user.role === 'KEPALA_PENGACARA';
  const hearings = workspace.hearings ?? [];
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const upcomingHearings = hearings
    .filter((hearing) => hearing.hearingDate.slice(0, 10) >= todayDate)
    .slice(0, 3);

  const [tab, setTab] = useState<WorkTab>('cases');
  const [showWorkspaceSection, setShowWorkspaceSection] = useState(initialSection === 'overview');

  useEffect(() => {
    if (initialSection === 'cases') setTab('cases');
    if (initialSection === 'drafts') setTab('drafts');
    if (initialSection === 'hearings') setTab('hearings');
    if (initialSection === 'logs') setTab('logs');
    setShowWorkspaceSection(initialSection === 'overview');
  }, [initialSection]);

  const openTab = (nextTab: WorkTab) => {
    setTab(nextTab);
    setShowWorkspaceSection(false);
  };
  const sectionDetails: Record<WorkTab, { title: string; description: string; count: number }> = {
    cases: {
      title: 'Perkara & Klien',
      description: 'Daftarkan perkara baru dan pantau perkembangan penanganan klien.',
      count: workspace.cases.length,
    },
    drafts: {
      title: 'Dokumen Hukum',
      description: 'Susun draf, tautkan dengan perkara, dan pantau proses review.',
      count: workspace.drafts.length,
    },
    hearings: {
      title: 'Jadwal Sidang',
      description: 'Atur agenda sidang, waktu, pengadilan, dan pihak yang perlu hadir.',
      count: hearings.length,
    },
    logs: {
      title: 'Aktivitas & Jadwal',
      description: 'Catat aktivitas kerja dan pantau waktu penanganan perkara.',
      count: workspace.workLogs.length,
    },
  };
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [currentRoomPass, setCurrentRoomPass] = useState('');
  const [newRoomPass, setNewRoomPass] = useState('');
  const [confirmRoomPass, setConfirmRoomPass] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordVisibility, setPasswordVisibility] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const passwordRequirements = [
    { label: 'Minimal 8 karakter', met: newRoomPass.trim().length >= 8 },
    { label: 'Huruf besar', met: /[A-Z]/.test(newRoomPass) },
    { label: 'Huruf kecil', met: /[a-z]/.test(newRoomPass) },
    { label: 'Angka atau simbol', met: /[\d\W_]/.test(newRoomPass) },
  ];
  const passwordStrength = passwordRequirements.filter((requirement) => requirement.met).length;
  const passwordStrengthLabel = passwordStrength === 0
    ? 'Belum diisi'
    : passwordStrength === 4
      ? 'Kuat'
      : passwordStrength >= 2
        ? 'Sedang'
        : 'Lemah';
  const passwordStrengthColor = passwordStrength === 4
    ? 'bg-emerald-400'
    : passwordStrength >= 2
      ? 'bg-[#E5BD69]'
      : 'bg-rose-400';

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
  const [createCaseOpen, setCreateCaseOpen] = useState(false);
  const [caseError, setCaseError] = useState('');

  useEffect(() => {
    if (caseFormRequest === 0) return;
    setTab('cases');
    setShowWorkspaceSection(false);
    setCreateCaseOpen(true);
  }, [caseFormRequest]);

  useEffect(() => {
    if (documentFormRequest === 0) return;
    setTab('drafts');
    setShowWorkspaceSection(false);
    setDocumentFormOpen(true);
    setDocumentError('');
  }, [documentFormRequest]);

  useEffect(() => {
    if (hearingFormRequest === 0) return;
    setTab('hearings');
    setShowWorkspaceSection(false);
    setHearingFormOpen(true);
    setHearingError('');
  }, [hearingFormRequest]);

  // Draft form state
  const [draftTitle, setDraftTitle] = useState('');
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [linkedCaseId, setLinkedCaseId] = useState('');
  const [legalBasis, setLegalBasis] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [evidenceList, setEvidenceList] = useState('');
  const [submitForReview, setSubmitForReview] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentCaseId, setDocumentCaseId] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [documentDate, setDocumentDate] = useState('');
  const [documentAccessLevel, setDocumentAccessLevel] = useState('Internal Tim Hukum');
  const [documentDescription, setDocumentDescription] = useState('');
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentFormOpen, setDocumentFormOpen] = useState(false);
  const [documentError, setDocumentError] = useState('');
  const [savingDocument, setSavingDocument] = useState(false);
  const [showDraftComposer, setShowDraftComposer] = useState(false);
  const [downloadingDraftId, setDownloadingDraftId] = useState<string | null>(null);
  const documentFileInput = useRef<HTMLInputElement>(null);

  // Head lawyer review notes per draft
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Work log form state
  const [logCaseNum, setLogCaseNum] = useState('');
  const [logActivity, setLogActivity] = useState('');
  const [logHours, setLogHours] = useState('2.0');
  const [logBillable, setLogBillable] = useState(true);
  const [savingLog, setSavingLog] = useState(false);
  const [hearingFormOpen, setHearingFormOpen] = useState(false);
  const [hearingCaseId, setHearingCaseId] = useState('');
  const [hearingCaseNumber, setHearingCaseNumber] = useState('');
  const [hearingCourt, setHearingCourt] = useState('');
  const [hearingCourtroom, setHearingCourtroom] = useState('');
  const [hearingAgenda, setHearingAgenda] = useState('');
  const [hearingJudge, setHearingJudge] = useState('');
  const [hearingDate, setHearingDate] = useState('');
  const [hearingStartTime, setHearingStartTime] = useState('');
  const [hearingEndTime, setHearingEndTime] = useState('');
  const [hearingAttendees, setHearingAttendees] = useState<string[]>(['Klien']);
  const [hearingNotes, setHearingNotes] = useState('');
  const [hearingError, setHearingError] = useState('');
  const [savingHearing, setSavingHearing] = useState(false);

  const notify = (msg: string) => {
    setErrorMsg('');
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(''), 4000);
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCase(true);
    setCaseError('');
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
      setCreateCaseOpen(false);
      resetCaseForm();
      notify('Perkara baru berhasil dicatat ke berkas ruang kerja.');
      try {
        await onRefresh();
      } catch (err) {
        const refreshError = err instanceof Error ? ` ${err.message}` : '';
        setErrorMsg(`Perkara berhasil disimpan, tetapi daftar belum dapat diperbarui.${refreshError}`);
      }
    } catch (err) {
      setCaseError(err instanceof Error ? err.message : 'Gagal menyimpan perkara.');
    } finally {
      setSavingCase(false);
    }
  };

  const resetCaseForm = () => {
    setCaseNumber('');
    setClientName('');
    setOpposingParty('');
    setCategory(LEGAL_CATEGORIES[0]);
    setCourt('PN Jakarta Selatan');
    setStatus(CASE_STATUSES[0]);
    setNextHearingDate('');
    setDisputeValue('');
    setSummary('');
    setCaseError('');
  };

  const closeCaseDialog = () => {
    if (savingCase) return;
    setCreateCaseOpen(false);
    resetCaseForm();
  };

  useEffect(() => {
    if (!createCaseOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCaseDialog();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [createCaseOpen, savingCase]);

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

  const resetDocumentForm = () => {
    setDocumentTitle('');
    setDocumentCaseId('');
    setDocumentType('');
    setDocumentNumber('');
    setDocumentDate('');
    setDocumentAccessLevel('Internal Tim Hukum');
    setDocumentDescription('');
    setDocumentFile(null);
    setDocumentError('');
    if (documentFileInput.current) documentFileInput.current.value = '';
  };

  const closeDocumentDialog = () => {
    if (savingDocument) return;
    setDocumentFormOpen(false);
    resetDocumentForm();
  };

  useEffect(() => {
    if (!documentFormOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDocumentDialog();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [documentFormOpen, savingDocument]);

  const handleCreateDocument = async (event: React.FormEvent) => {
    event.preventDefault();
    setDocumentError('');
    if (!documentFile) {
      setDocumentError('Pilih file dokumen yang akan diunggah.');
      return;
    }
    if (documentFile.size > 25 * 1024 * 1024) {
      setDocumentError('Ukuran file maksimal 25 MB.');
      return;
    }
    if (!/\.(pdf|doc|docx|jpe?g|png)$/i.test(documentFile.name)) {
      setDocumentError('Format file harus PDF, DOC, DOCX, JPG, atau PNG.');
      return;
    }

    setSavingDocument(true);
    try {
      await api.createUploadedDocument(
        workspace.room.id,
        {
          caseId: documentCaseId,
          title: documentTitle,
          docType: documentType,
          documentNumber,
          documentDate,
          accessLevel: documentAccessLevel,
          description: documentDescription,
          fileName: documentFile.name,
        },
        documentFile
      );
      setDocumentFormOpen(false);
      resetDocumentForm();
      notify('Dokumen berhasil disimpan di ruang kerja.');
      try {
        await onRefresh();
      } catch (error) {
        const detail = error instanceof Error ? ` ${error.message}` : '';
        setErrorMsg(`Dokumen tersimpan, tetapi daftar belum dapat diperbarui.${detail}`);
      }
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'Dokumen gagal disimpan.');
    } finally {
      setSavingDocument(false);
    }
  };

  const handleDownloadDocument = async (draft: LegalDraft) => {
    setDownloadingDraftId(draft.id);
    setErrorMsg('');
    try {
      const file = await api.downloadDraftFile(draft.id);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = draft.fileName || draft.title;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Lampiran gagal diunduh.');
    } finally {
      setDownloadingDraftId(null);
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

  const resetHearingForm = () => {
    setHearingCaseId('');
    setHearingCaseNumber('');
    setHearingCourt('');
    setHearingCourtroom('');
    setHearingAgenda('');
    setHearingJudge('');
    setHearingDate('');
    setHearingStartTime('');
    setHearingEndTime('');
    setHearingAttendees(['Klien']);
    setHearingNotes('');
    setHearingError('');
  };

  const closeHearingDialog = () => {
    if (savingHearing) return;
    setHearingFormOpen(false);
    resetHearingForm();
  };

  useEffect(() => {
    if (!hearingFormOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeHearingDialog();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [hearingFormOpen, savingHearing]);

  const handleCreateHearing = async (event: React.FormEvent) => {
    event.preventDefault();
    setHearingError('');
    if (hearingEndTime <= hearingStartTime) {
      setHearingError('Waktu selesai harus setelah waktu mulai.');
      return;
    }

    setSavingHearing(true);
    try {
      await api.createCourtHearing(workspace.room.id, {
        caseId: hearingCaseId,
        caseNumber: hearingCaseNumber,
        court: hearingCourt,
        courtroom: hearingCourtroom,
        agenda: hearingAgenda,
        judge: hearingJudge,
        hearingDate,
        startTime: hearingStartTime,
        endTime: hearingEndTime,
        attendees: hearingAttendees,
        notes: hearingNotes,
      });
      setHearingFormOpen(false);
      resetHearingForm();
      notify('Jadwal sidang berhasil disimpan.');
      try {
        await onRefresh();
      } catch (error) {
        const detail = error instanceof Error ? ` ${error.message}` : '';
        setErrorMsg(`Jadwal tersimpan, tetapi daftar belum dapat diperbarui.${detail}`);
      }
    } catch (error) {
      setHearingError(error instanceof Error ? error.message : 'Jadwal sidang gagal disimpan.');
    } finally {
      setSavingHearing(false);
    }
  };

  const closePasswordDialog = () => {
    if (savingPassword) return;
    setCurrentRoomPass('');
    setNewRoomPass('');
    setConfirmRoomPass('');
    setPasswordError('');
    setPasswordVisibility({ current: false, new: false, confirm: false });
    onPassBoxChange(false);
  };

  useEffect(() => {
    if (!showPassBox) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePasswordDialog();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showPassBox, savingPassword]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!passwordRequirements.every((requirement) => requirement.met)) {
      setPasswordError('Sandi baru belum memenuhi semua ketentuan.');
      return;
    }
    if (newRoomPass.trim() !== confirmRoomPass.trim()) {
      setPasswordError('Konfirmasi sandi belum sama.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.changeRoomPassword(
        workspace.room.id,
        currentRoomPass.trim(),
        newRoomPass.trim()
      );
      setCurrentRoomPass('');
      setNewRoomPass('');
      setConfirmRoomPass('');
      setPasswordError('');
      onPassBoxChange(false);
      notify('Sandi ruang kerja berhasil diubah.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Gagal mengubah sandi.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6">
      <section className="relative overflow-hidden rounded-2xl border border-[#D4A039]/30 bg-[#0A1A2E] text-white">
        <img src="/jamtara-law-library-illustration.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,20,38,0.98)_0%,rgba(7,20,38,0.92)_38%,rgba(7,20,38,0.58)_68%,rgba(7,20,38,0.18)_100%),linear-gradient(0deg,rgba(7,20,38,0.28),transparent)]" />
        <div className="relative flex min-h-[210px] flex-col justify-between gap-5 px-5 py-6 sm:min-h-[230px] sm:px-7 lg:flex-row lg:items-center lg:px-9">
          <div className="max-w-[650px]">
            <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">
              <span className="h-px w-7 bg-[#9E1B1E]" />
              Ruang kerja pribadi
            </p>
            <h1 className="font-serif-legal text-3xl font-semibold leading-[1.08] tracking-[-0.02em] sm:text-4xl">
              Selamat datang,<br />
              <span className="text-[#E5BD69]">{workspace.room.ownerName}</span>
            </h1>
          </div>
        </div>
      </section>

      {showWorkspaceSection && (
        <>
      <section aria-label="Akses cepat ruang kerja" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button type="button" onClick={() => openTab('cases')} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#D4A039]/35 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#E5BD69] hover:bg-[#10233A]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D4A039]/15 text-[#E5BD69]"><Scale className="h-6 w-6" /></span>
          <span><span className="block text-sm font-semibold">Perkara</span></span>
        </button>
        <button type="button" onClick={() => openTab('drafts')} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#36B3E5]/25 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#53B8E7] hover:bg-[#10233A]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#36B3E5]/12 text-[#53B8E7]"><FileText className="h-6 w-6" /></span>
          <span><span className="block text-sm font-semibold">Dokumen</span></span>
        </button>
        <button type="button" onClick={onOpenMeeting} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#D4A039]/35 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#E5BD69] hover:bg-[#10233A]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D4A039]/15 text-[#E5BD69]"><Video className="h-6 w-6" /></span>
          <span><span className="block text-sm font-semibold">Meeting Room</span></span>
        </button>
        <button type="button" onClick={() => openTab('hearings')} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#36B3E5]/25 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#53B8E7] hover:bg-[#10233A]">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#36B3E5]/12 text-[#53B8E7]"><CalendarDays className="h-6 w-6" /></span>
          <span><span className="block text-sm font-semibold">Jadwal Sidang</span></span>
        </button>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#36B3E5]/12 text-[#53B8E7]"><Briefcase className="h-5 w-5" /></span>
          <div><p className="text-2xl font-semibold">{workspace.cases.length}</p><p className="mt-1 text-[11px] text-white/45">Perkara aktif</p></div>
        </div>
        <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#D4A039]/15 text-[#E5BD69]"><FileText className="h-5 w-5" /></span>
          <div><p className="text-2xl font-semibold">{workspace.drafts.length}</p><p className="mt-1 text-[11px] text-white/45">Dokumen hukum</p></div>
        </div>
        <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#9E1B1E]/20 text-[#F09A9C]"><Clock className="h-5 w-5" /></span>
          <div><p className="text-2xl font-semibold">{workspace.drafts.filter((draft) => draft.reviewStatus === 'Menunggu Review').length}</p><p className="mt-1 text-[11px] text-white/45">Menunggu review</p></div>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,.6fr)]">
        <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D4A039]/[0.13] text-[#E5BD69]"><Scale className="h-4 w-4" /></span>
              <h2 className="text-sm font-semibold text-white">Perkara Terbaru</h2>
            </div>
            <button type="button" onClick={() => openTab('cases')} className="text-[11px] font-semibold text-[#E5BD69]">Lihat semua</button>
          </div>
          {workspace.cases.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-white/45">Belum ada perkara yang dicatat.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-white">
                <thead className="text-[10px] uppercase tracking-wide text-white/40">
                  <tr><th className="px-4 py-3 font-semibold">Nomor perkara</th><th className="px-4 py-3 font-semibold">Jenis</th><th className="px-4 py-3 font-semibold">Klien</th><th className="px-4 py-3 font-semibold">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {workspace.cases.slice(0, 4).map((caseItem) => (
                    <tr key={caseItem.id}>
                      <td className="px-4 py-3 text-[#E5BD69]">{caseItem.caseNumber}</td>
                      <td className="px-4 py-3 text-white/75">{caseItem.category}</td>
                      <td className="px-4 py-3 text-white/75">{caseItem.clientName}</td>
                      <td className="px-4 py-3"><span className="rounded-md bg-[#36B3E5]/12 px-2 py-1 text-[10px] font-semibold text-[#72CEF2]">{caseItem.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#36B3E5]/12 text-[#53B8E7]"><CalendarDays className="h-4 w-4" /></span>
              <h2 className="text-sm font-semibold text-white">Jadwal Sidang Terdekat</h2>
            </div>
          </div>
          {upcomingHearings.length === 0 && workspace.cases.filter((caseItem) => caseItem.nextHearingDate).length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-white/45">Belum ada jadwal sidang.</p>
          ) : upcomingHearings.length > 0 ? (
            <div className="divide-y divide-white/[0.07]">
              {upcomingHearings.map((hearing) => (
                <button key={hearing.id} type="button" onClick={() => openTab('hearings')} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03]">
                  <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#D4A039] text-[#101A29]">
                    <span className="text-[13px] font-bold">{hearing.hearingDate.slice(8, 10)}</span>
                    <span className="text-[8px] font-bold uppercase">{hearing.hearingDate.slice(5, 7)}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-white">{hearing.agenda}</span>
                    <span className="mt-1 block truncate text-[10px] text-white/45">{hearing.caseNumber} · {hearing.startTime.slice(0, 5)} · {hearing.court}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {workspace.cases.filter((caseItem) => caseItem.nextHearingDate).slice(0, 3).map((caseItem) => (
                <div key={caseItem.id} className="flex items-start gap-3 px-4 py-3.5">
                  <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#D4A039] text-[#101A29]">
                    <span className="text-[13px] font-bold">{caseItem.nextHearingDate.slice(8, 10)}</span>
                    <span className="text-[8px] font-bold uppercase">Sidang</span>
                  </span>
                  <div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{caseItem.category}</p><p className="mt-1 truncate text-[10px] text-white/45">{caseItem.caseNumber} • {caseItem.court}</p></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
        </>
      )}

      {/* Change room password dialog */}
      {showPassBox && (
        <div
          className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePasswordDialog();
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
              onClick={closePasswordDialog}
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
                  Perbarui sandi ruang {workspace.room.roomNumber} untuk menjaga keamanan akses.
                </p>
              </div>

              <form onSubmit={handleChangePassword} className="mt-5 space-y-3.5">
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
                    onClick={closePasswordDialog}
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

      {!showWorkspaceSection && (
        <>
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#10233A] via-[#0C1C30] to-[#091729] px-5 py-5 text-white shadow-lg shadow-black/10 sm:px-7 sm:py-6">
        <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-[#D4A039]/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Modul ruang kerja</p>
            <h2 className="font-serif-legal text-2xl font-semibold tracking-tight sm:text-3xl">{sectionDetails[tab].title}</h2>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-white/55 sm:text-sm">{sectionDetails[tab].description}</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/65">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5BD69]" />
            {sectionDetails[tab].count} data tersimpan
          </span>
        </div>
      </section>

      {/* Workspace Form Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0C1C30] p-2">
        <button
          type="button"
          onClick={() => openTab('cases')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'cases'
              ? 'bg-[#D4A039] text-[#101A29] shadow-sm'
              : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Form Perkara &amp; Klien ({workspace.cases.length})
        </button>

        <button
          type="button"
          onClick={() => openTab('drafts')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'drafts'
              ? 'bg-[#D4A039] text-[#101A29] shadow-sm'
              : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          Form Berkas &amp; Draf Hukum ({workspace.drafts.length})
        </button>

        <button
          type="button"
          onClick={() => openTab('hearings')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'hearings'
              ? 'bg-[#D4A039] text-[#101A29] shadow-sm'
              : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          Jadwal Sidang ({hearings.length})
        </button>

        <button
          type="button"
          onClick={() => openTab('logs')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            tab === 'logs'
              ? 'bg-[#D4A039] text-[#101A29] shadow-sm'
              : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" />
          Form Log Kerja Advokat ({workspace.workLogs.length})
        </button>
      </div>

      {/* TAB 1: CASE DIRECTORY */}
      {tab === 'cases' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A039]/20 bg-[#D4A039]/[0.1] text-[#E5BD69]">
                <Gavel className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-white">Daftar perkara</h3>
                <p className="mt-0.5 text-[11px] text-white/45">Kelola perkara dan informasi klien dalam ruang kerja ini.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetCaseForm();
                setCreateCaseOpen(true);
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-4 text-xs font-bold text-[#101A29] shadow-[0_6px_18px_rgba(212,160,57,0.12)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              Tambah Perkara
            </button>
          </div>

          {workspace.cases.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
                <Gavel className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-white">Belum ada perkara</h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-white/45">
                Tambahkan perkara pertama untuk mulai mencatat klien dan agenda penanganan.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetCaseForm();
                  setCreateCaseOpen(true);
                }}
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D4A039]/35 px-4 text-xs font-semibold text-[#E5BD69] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
              >
                <Plus className="h-4 w-4" />
                Buat perkara
              </button>
            </div>
          ) : (
            <div className="grid gap-3 xl:grid-cols-2">
              {workspace.cases.map((c) => (
                <article id={`legal-case-${c.id}`} key={c.id} tabIndex={-1} className="scroll-mt-24 space-y-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] p-4 transition hover:border-white/[0.15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex rounded-md border border-[#E5BD69]/15 bg-[#D4A039]/[0.08] px-2 py-1 font-mono-code text-[10px] font-semibold text-[#E5BD69]">
                        {c.caseNumber}
                      </span>
                      <h3 className="mt-2 truncate font-serif-legal text-lg font-semibold text-white">{c.clientName}</h3>
                      <p className="mt-1 text-[11px] leading-5 text-white/50">
                        Lawan: {c.opposingParty} <span className="px-1 text-white/25">·</span> {c.category}
                      </p>
                    </div>
                    <select
                      aria-label={`Status perkara ${c.caseNumber}`}
                      value={c.status}
                      onChange={(event) => handleStatusChange(c.id, event.target.value)}
                      className="max-w-full rounded-lg border border-white/[0.12] bg-[#071426] px-2.5 py-2 text-[11px] font-semibold text-white/80 outline-none transition focus:border-[#E5BD69]/60 focus:ring-2 focus:ring-[#E5BD69]/10"
                    >
                      {CASE_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  {c.summary && (
                    <p className="rounded-lg border border-white/[0.06] bg-[#071426]/65 p-3 text-xs leading-5 text-white/65">
                      {c.summary}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-white/45">
                    <span>{c.court}</span>
                    <span>Nilai sengketa: <strong className="font-semibold text-white/75">{c.disputeValue}</strong></span>
                    <span>Sidang: <strong className="font-semibold text-[#E5BD69]">{c.nextHearingDate || 'Belum dijadwalkan'}</strong></span>
                  </div>
                </article>
              ))}
            </div>
          )}

          {createCaseOpen && (
            <div
              className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) closeCaseDialog();
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-case-title"
                aria-describedby="create-case-description"
                className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[860px] overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none"
              >
                <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/60 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
                <button
                  type="button"
                  aria-label="Tutup form perkara"
                  disabled={savingCase}
                  onClick={closeCaseDialog}
                  className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="relative px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/70 bg-[#D4A039]/[0.08] text-[#F0C978] shadow-[0_0_0_6px_rgba(212,160,57,0.045),0_0_28px_rgba(212,160,57,0.12)]">
                    <Gavel className="h-6 w-6" />
                  </div>
                  <div className="mt-3 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja {workspace.room.roomNumber}</p>
                    <h2 id="create-case-title" className="mt-1 font-serif-legal text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">Tambah Perkara Baru</h2>
                    <p id="create-case-description" className="mt-1 text-xs leading-5 text-white/55">Lengkapi data perkara untuk ditangani oleh tim hukum.</p>
                  </div>

                  <form onSubmit={handleCreateCase} className="mt-6">
                    <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                      <div>
                        <label htmlFor="case-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <FileText className="h-4 w-4 text-[#E5BD69]" /> Nomor Perkara / Reg
                        </label>
                        <input
                          id="case-number"
                          type="text"
                          value={caseNumber}
                          onChange={(event) => setCaseNumber(event.target.value)}
                          placeholder="Contoh: 123/Pdt/2026"
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                      <div>
                        <label htmlFor="case-court" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <Landmark className="h-4 w-4 text-[#E5BD69]" /> Pengadilan / Forum
                        </label>
                        <input
                          id="case-court"
                          type="text"
                          value={court}
                          onChange={(event) => setCourt(event.target.value)}
                          placeholder="Nama pengadilan atau forum"
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                      <div>
                        <label htmlFor="case-category" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <Scale className="h-4 w-4 text-[#E5BD69]" /> Jenis Perkara
                        </label>
                        <select
                          id="case-category"
                          value={category}
                          onChange={(event) => setCategory(event.target.value)}
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        >
                          {LEGAL_CATEGORIES.map((item) => <option key={item} value={item} className="bg-[#0C1C30]">{item}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="case-hearing-date" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Jadwal Sidang
                        </label>
                        <input
                          id="case-hearing-date"
                          type="date"
                          value={nextHearingDate}
                          onChange={(event) => setNextHearingDate(event.target.value)}
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                      <div>
                        <label htmlFor="case-client" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <UserRound className="h-4 w-4 text-[#E5BD69]" /> Klien <span className="text-rose-300">*</span>
                        </label>
                        <input
                          id="case-client"
                          type="text"
                          required
                          value={clientName}
                          onChange={(event) => setClientName(event.target.value)}
                          placeholder="Nama klien / pemberi kuasa"
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                      <div>
                        <label htmlFor="case-status" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <Layers className="h-4 w-4 text-[#E5BD69]" /> Status Perkara
                        </label>
                        <select
                          id="case-status"
                          value={status}
                          onChange={(event) => setStatus(event.target.value)}
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        >
                          {CASE_STATUSES.map((item) => <option key={item} value={item} className="bg-[#0C1C30]">{item}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="case-opposing-party" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak Lawan / Terkait
                        </label>
                        <input
                          id="case-opposing-party"
                          type="text"
                          value={opposingParty}
                          onChange={(event) => setOpposingParty(event.target.value)}
                          placeholder="Nama pihak lawan (jika ada)"
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                      <div>
                        <label htmlFor="case-dispute-value" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <span className="flex h-4 w-4 items-center justify-center font-serif-legal text-sm font-bold text-[#E5BD69]">Rp</span> Nilai Sengketa
                        </label>
                        <input
                          id="case-dispute-value"
                          type="text"
                          value={disputeValue}
                          onChange={(event) => setDisputeValue(event.target.value)}
                          placeholder="Contoh: Rp 250.000.000"
                          className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Tim Penanganan
                        </label>
                        <div className="flex min-h-10 items-center rounded-lg border border-white/[0.1] bg-white/[0.035] px-3 text-xs text-white/65">
                          {workspace.room.ownerName}{workspace.room.ownerTitle ? ` · ${workspace.room.ownerTitle}` : ''}
                        </div>
                      </div>
                      <div className="md:col-span-2">
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <label htmlFor="case-summary" className="flex items-center gap-2 text-xs font-semibold text-white/85">
                            <FileText className="h-4 w-4 text-[#E5BD69]" /> Uraian Perkara
                          </label>
                          <span className="text-[10px] tabular-nums text-white/40">{summary.length}/1000</span>
                        </div>
                        <textarea
                          id="case-summary"
                          rows={3}
                          maxLength={1000}
                          value={summary}
                          onChange={(event) => setSummary(event.target.value)}
                          placeholder="Jelaskan pokok perkara, kronologi, dan catatan strategi hukum..."
                          className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                        />
                      </div>
                    </div>

                    {caseError && (
                      <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-xs leading-5 text-red-200">
                        {caseError}
                      </p>
                    )}

                    <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row">
                      <button
                        type="button"
                        disabled={savingCase}
                        onClick={closeCaseDialog}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-6 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
                      >
                        <X className="h-4 w-4" /> Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingCase}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-7 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" />
                        {savingCase ? 'Menyimpan...' : 'Simpan Perkara'}
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: LEGAL DOCUMENT DRAFTING FORM */}
      {tab === 'drafts' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-12 flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="font-serif-legal text-lg font-semibold text-white">Dokumen Hukum</h2>
              <p className="mt-1 text-xs text-white/50">Simpan dan kelola dokumen yang terkait dengan perkara.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  resetDocumentForm();
                  setDocumentFormOpen(true);
                }}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-4 text-xs font-bold text-[#101A29] shadow-[0_6px_18px_rgba(212,160,57,0.12)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98]"
              >
                <UploadCloud className="h-4 w-4" />
                Unggah Dokumen
              </button>
              <button
                type="button"
                aria-expanded={showDraftComposer}
                onClick={() => setShowDraftComposer((show) => !show)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.14] px-4 text-xs font-semibold text-white/75 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
              >
                <FileText className="h-4 w-4" />
                {showDraftComposer ? 'Tutup form draf' : 'Susun draf hukum'}
              </button>
            </div>
          </div>

          {showDraftComposer && (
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 text-[11px] font-semibold cursor-pointer shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                Gunakan Format Baku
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
          )}

          <div className={`${showDraftComposer ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            {workspace.drafts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
                  <FolderOpen className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-white">Belum ada dokumen</h3>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-white/45">Unggah dokumen hukum atau susun draf untuk mulai mengisi ruang dokumen.</p>
              </div>
            ) : workspace.drafts.map((d) => {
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

                  {(d.documentNumber || d.documentDate) && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      {d.documentNumber && <span>Nomor: <strong className="text-slate-700">{d.documentNumber}</strong></span>}
                      {d.documentDate && <span>Tanggal: <strong className="text-slate-700">{d.documentDate.slice(0, 10)}</strong></span>}
                      {d.accessLevel && <span>{d.accessLevel}</span>}
                    </div>
                  )}

                  {d.legalBasis && (
                    <div className="text-xs text-[#0F1F38] bg-[#F4EFE2] px-3 py-1.5 rounded-lg">
                      <strong>Dasar Hukum:</strong> {d.legalBasis}
                    </div>
                  )}

                  {(d.description ?? d.content) && (
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-[#FAF8F3] p-3.5 rounded-xl border border-[#EFE9D8]">
                      {d.description ?? d.content}
                    </p>
                  )}

                  {d.evidenceList && (
                    <div className="text-[11px] text-slate-600 whitespace-pre-line">
                      <strong>Alat Bukti:</strong>
                      <br />
                      {d.evidenceList}
                    </div>
                  )}

                  {d.fileName && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A039]/20 bg-[#D4A039]/[0.06] px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2 text-xs text-[#0F1F38]">
                        <FileText className="h-4 w-4 shrink-0 text-[#9A7026]" />
                        <span className="truncate">{d.fileName}</span>
                        {d.fileSize != null && <span className="shrink-0 text-[10px] text-slate-500">{(d.fileSize / (1024 * 1024)).toFixed(1)} MB</span>}
                      </div>
                      <button
                        type="button"
                        disabled={downloadingDraftId === d.id}
                        onClick={() => void handleDownloadDocument(d)}
                        className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A039]/35 px-3 text-[11px] font-semibold text-[#7D5B1D] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E] disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {downloadingDraftId === d.id ? 'Mengunduh...' : 'Unduh'}
                      </button>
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

      {tab === 'hearings' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A039]/20 bg-[#D4A039]/[0.1] text-[#E5BD69]">
                <CalendarDays className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-white">Daftar jadwal sidang</h3>
                <p className="mt-0.5 text-[11px] text-white/45">Agenda sidang yang tercatat untuk perkara di ruang kerja ini.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetHearingForm();
                setHearingFormOpen(true);
              }}
              disabled={workspace.cases.length === 0}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-4 text-xs font-bold text-[#101A29] shadow-[0_6px_18px_rgba(212,160,57,0.12)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Tambah Jadwal Sidang
            </button>
          </div>

          {hearings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
                <CalendarDays className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-white">Belum ada jadwal sidang</h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-white/45">
                {workspace.cases.length
                  ? 'Tambahkan agenda sidang untuk perkara yang sedang ditangani.'
                  : 'Tambahkan perkara terlebih dahulu sebelum membuat jadwal sidang.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 xl:grid-cols-2">
              {hearings.map((hearing) => (
                <article key={hearing.id} className="space-y-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] p-4 transition hover:border-white/[0.15] sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#D4A039] text-[#101A29]">
                      <span className="text-lg font-bold leading-none">{hearing.hearingDate.slice(8, 10)}</span>
                      <span className="mt-1 text-[9px] font-bold uppercase tracking-wide">{hearing.hearingDate.slice(5, 7)}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-white">{hearing.agenda}</h3>
                          <p className="mt-1 truncate font-mono-code text-[10px] text-[#E5BD69]">{hearing.caseNumber}</p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.03] px-2 py-1 text-[10px] text-white/65">
                          <Clock className="h-3 w-3" /> {hearing.startTime.slice(0, 5)}–{hearing.endTime.slice(0, 5)}
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] text-white/55">{hearing.court}{hearing.courtroom ? ` · ${hearing.courtroom}` : ''}</p>
                    </div>
                  </div>
                  <div className="grid gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-white/50 sm:grid-cols-2">
                    {hearing.judge && <p>Hakim: <span className="text-white/75">{hearing.judge}</span></p>}
                    <p className="flex items-start gap-1.5 sm:col-span-2">
                      <UsersRound className="mt-0.5 h-3 w-3 shrink-0 text-[#E5BD69]" />
                      <span>{hearing.attendees.join(', ') || 'Belum ada pihak ditentukan'}</span>
                    </p>
                    {hearing.notes && <p className="leading-4 text-white/65 sm:col-span-2">{hearing.notes}</p>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {hearingFormOpen && (
        <div
          className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeHearingDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-hearing-title"
            aria-describedby="create-hearing-description"
            className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[900px] overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/60 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
            <button
              type="button"
              aria-label="Tutup form jadwal sidang"
              disabled={savingHearing}
              onClick={closeHearingDialog}
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/70 bg-[#D4A039]/[0.08] text-[#F0C978] shadow-[0_0_0_6px_rgba(212,160,57,0.045),0_0_28px_rgba(212,160,57,0.12)]">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div className="mt-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja {workspace.room.roomNumber}</p>
                <h2 id="create-hearing-title" className="mt-1 font-serif-legal text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">
                  Tambah <span className="text-[#F0B84B]">Jadwal Sidang</span>
                </h2>
                <p id="create-hearing-description" className="mt-1 text-xs leading-5 text-white/55">
                  Buat jadwal sidang baru untuk perkara yang sedang ditangani.
                </p>
              </div>

              <form onSubmit={handleCreateHearing} className="mt-6">
                <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="hearing-case" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FolderOpen className="h-4 w-4 text-[#E5BD69]" />
                      Perkara Terkait <span className="text-rose-300">*</span>
                    </label>
                    <select
                      id="hearing-case"
                      required
                      value={hearingCaseId}
                      onChange={(event) => {
                        const selectedCase = workspace.cases.find((caseItem) => caseItem.id === event.target.value);
                        setHearingCaseId(event.target.value);
                        setHearingCaseNumber(selectedCase?.caseNumber ?? '');
                        setHearingCourt(selectedCase?.court ?? '');
                      }}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    >
                      <option value="" className="bg-[#0C1C30]">Pilih / Cari Perkara...</option>
                      {workspace.cases.map((caseItem) => (
                        <option key={caseItem.id} value={caseItem.id} className="bg-[#0C1C30]">{caseItem.caseNumber} · {caseItem.clientName}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="hearing-court" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <Landmark className="h-4 w-4 text-[#E5BD69]" />
                      Pengadilan <span className="text-rose-300">*</span>
                    </label>
                    <select
                      id="hearing-court"
                      required
                      value={hearingCourt}
                      onChange={(event) => setHearingCourt(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    >
                      <option value="" className="bg-[#0C1C30]">Pilih Pengadilan...</option>
                      {[...new Set(workspace.cases.map((caseItem) => caseItem.court))].map((court) => (
                        <option key={court} value={court} className="bg-[#0C1C30]">{court}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="hearing-case-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <Scale className="h-4 w-4 text-[#E5BD69]" /> Nomor Perkara
                    </label>
                    <input
                      id="hearing-case-number"
                      type="text"
                      maxLength={120}
                      value={hearingCaseNumber}
                      onChange={(event) => setHearingCaseNumber(event.target.value)}
                      placeholder="Contoh: 123/Pdt/2026"
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="hearing-courtroom" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <Landmark className="h-4 w-4 text-[#E5BD69]" /> Ruang Sidang
                    </label>
                    <input
                      id="hearing-courtroom"
                      type="text"
                      maxLength={120}
                      value={hearingCourtroom}
                      onChange={(event) => setHearingCourtroom(event.target.value)}
                      placeholder="Contoh: Ruang Sidang 3"
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="hearing-agenda" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <Gavel className="h-4 w-4 text-[#E5BD69]" />
                      Agenda Sidang <span className="text-rose-300">*</span>
                    </label>
                    <select
                      id="hearing-agenda"
                      required
                      value={hearingAgenda}
                      onChange={(event) => setHearingAgenda(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    >
                      <option value="" className="bg-[#0C1C30]">Pilih Agenda Sidang...</option>
                      {['Sidang Pertama', 'Mediasi', 'Pembacaan Gugatan', 'Jawaban / Replik / Duplik', 'Pemeriksaan Saksi', 'Pembacaan Putusan', 'Lainnya'].map((agenda) => (
                        <option key={agenda} value={agenda} className="bg-[#0C1C30]">{agenda}</option>
                      ))}
                    </select>
                    <div className="mt-3 rounded-lg border border-[#D4A039]/35 bg-[#D4A039]/[0.04] p-3 text-[10px] leading-4 text-white/65">
                      <p className="font-semibold text-[#E5BD69]">Contoh agenda sidang</p>
                      <ul className="mt-1 grid grid-cols-2 gap-x-2">
                        <li>· Sidang pertama</li>
                        <li>· Mediasi</li>
                        <li>· Jawaban / replik</li>
                        <li>· Pemeriksaan saksi</li>
                        <li>· Pembacaan putusan</li>
                      </ul>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="hearing-judge" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Hakim / Majelis Hakim
                    </label>
                    <input
                      id="hearing-judge"
                      type="text"
                      maxLength={180}
                      value={hearingJudge}
                      onChange={(event) => setHearingJudge(event.target.value)}
                      placeholder="Masukkan nama hakim (jika ada)"
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="hearing-date" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <CalendarDays className="h-4 w-4 text-[#E5BD69]" />
                      Tanggal Sidang <span className="text-rose-300">*</span>
                    </label>
                    <input
                      id="hearing-date"
                      type="date"
                      required
                      value={hearingDate}
                      onChange={(event) => setHearingDate(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <Clock className="h-4 w-4 text-[#E5BD69]" />
                      Waktu Sidang <span className="text-rose-300">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Waktu mulai sidang"
                        type="time"
                        required
                        value={hearingStartTime}
                        onChange={(event) => setHearingStartTime(event.target.value)}
                        className="h-10 min-w-0 flex-1 rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-2 text-xs text-white outline-none focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                      />
                      <span className="text-[10px] text-white/50">s.d.</span>
                      <input
                        aria-label="Waktu selesai sidang"
                        type="time"
                        required
                        value={hearingEndTime}
                        onChange={(event) => setHearingEndTime(event.target.value)}
                        className="h-10 min-w-0 flex-1 rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-2 text-xs text-white outline-none focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                      />
                    </div>
                  </div>

                  <fieldset>
                    <legend className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak yang Hadir
                    </legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {['Klien', 'Pihak Lawan', 'Saksi', 'Lainnya'].map((attendee) => (
                        <label key={attendee} className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-white/75">
                          <input
                            type="checkbox"
                            checked={hearingAttendees.includes(attendee)}
                            onChange={(event) => setHearingAttendees((current) => event.target.checked
                              ? [...current, attendee]
                              : current.filter((value) => value !== attendee))}
                            className="h-4 w-4 rounded border-white/30 bg-[#13263A] accent-[#D4A039] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                          />
                          {attendee}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="md:col-span-2">
                    <label htmlFor="hearing-notes" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FileText className="h-4 w-4 text-[#E5BD69]" /> Keterangan / Catatan
                    </label>
                    <textarea
                      id="hearing-notes"
                      rows={3}
                      maxLength={500}
                      value={hearingNotes}
                      onChange={(event) => setHearingNotes(event.target.value)}
                      placeholder="Tambahkan catatan penting terkait sidang ini..."
                      className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                    <p className="mt-1 text-right text-[10px] text-white/45">{hearingNotes.length} / 500</p>
                  </div>
                </div>

                {hearingError && (
                  <p role="alert" className="mt-4 rounded-lg border border-rose-300/25 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-200">{hearingError}</p>
                )}

                <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row">
                  <button
                    type="button"
                    disabled={savingHearing}
                    onClick={closeHearingDialog}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-6 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" /> Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingHearing || workspace.cases.length === 0}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-7 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <CalendarDays className="h-4 w-4" />
                    {savingHearing ? 'Menyimpan...' : 'Simpan Jadwal'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      )}

      {documentFormOpen && (
        <div
          className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDocumentDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-document-title"
            aria-describedby="create-document-description"
            className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[900px] overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/60 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
            <button
              type="button"
              aria-label="Tutup form dokumen"
              disabled={savingDocument}
              onClick={closeDocumentDialog}
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/70 bg-[#D4A039]/[0.08] text-[#F0C978] shadow-[0_0_0_6px_rgba(212,160,57,0.045),0_0_28px_rgba(212,160,57,0.12)]">
                <FileText className="h-6 w-6" />
              </div>
              <div className="mt-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja {workspace.room.roomNumber}</p>
                <h2 id="create-document-title" className="mt-1 font-serif-legal text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">
                  Tambah <span className="text-[#F0B84B]">Dokumen Hukum</span>
                </h2>
                <p id="create-document-description" className="mt-1 text-xs leading-5 text-white/55">
                  Unggah dan lengkapi informasi dokumen hukum terkait perkara.
                </p>
              </div>

              <form onSubmit={handleCreateDocument} className="mt-6">
                <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="document-case" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FolderOpen className="h-4 w-4 text-[#E5BD69]" />
                      Perkara Terkait <span className="text-rose-300">*</span>
                    </label>
                    <select
                      id="document-case"
                      required
                      value={documentCaseId}
                      onChange={(event) => setDocumentCaseId(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    >
                      <option value="" className="bg-[#0C1C30]">Pilih / Cari Perkara...</option>
                      {workspace.cases.map((caseItem) => (
                        <option key={caseItem.id} value={caseItem.id} className="bg-[#0C1C30]">
                          {caseItem.caseNumber} · {caseItem.clientName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="document-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <Scale className="h-4 w-4 text-[#E5BD69]" /> Nomor Dokumen
                    </label>
                    <input
                      id="document-number"
                      type="text"
                      maxLength={120}
                      value={documentNumber}
                      onChange={(event) => setDocumentNumber(event.target.value)}
                      placeholder="Contoh: DH-001/2026"
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="document-type" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FileText className="h-4 w-4 text-[#E5BD69]" />
                      Jenis Dokumen <span className="text-rose-300">*</span>
                    </label>
                    <select
                      id="document-type"
                      required
                      value={documentType}
                      onChange={(event) => setDocumentType(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    >
                      <option value="" className="bg-[#0C1C30]">Pilih Jenis Dokumen...</option>
                      {DOC_TYPES.map((type) => <option key={type} value={type} className="bg-[#0C1C30]">{type}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="document-date" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <CalendarDays className="h-4 w-4 text-[#E5BD69]" />
                      Tanggal Dokumen <span className="text-rose-300">*</span>
                    </label>
                    <input
                      id="document-date"
                      type="date"
                      required
                      value={documentDate}
                      onChange={(event) => setDocumentDate(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="document-title" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FileText className="h-4 w-4 text-[#E5BD69]" />
                      Judul Dokumen <span className="text-rose-300">*</span>
                    </label>
                    <input
                      id="document-title"
                      type="text"
                      required
                      maxLength={220}
                      value={documentTitle}
                      onChange={(event) => setDocumentTitle(event.target.value)}
                      placeholder="Contoh: Gugatan Perdata, Replik, Bukti Tertulis"
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="document-access" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <LockKeyhole className="h-4 w-4 text-[#E5BD69]" />
                      Tingkat Akses <span className="text-rose-300">*</span>
                    </label>
                    <select
                      id="document-access"
                      required
                      value={documentAccessLevel}
                      onChange={(event) => setDocumentAccessLevel(event.target.value)}
                      className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    >
                      <option value="Internal Tim Hukum">Internal Tim Hukum</option>
                      {isHead && <option value="Khusus Kepala Pengacara">Khusus Kepala Pengacara</option>}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="document-description" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FileText className="h-4 w-4 text-[#E5BD69]" /> Deskripsi / Keterangan
                    </label>
                    <textarea
                      id="document-description"
                      rows={3}
                      maxLength={500}
                      value={documentDescription}
                      onChange={(event) => setDocumentDescription(event.target.value)}
                      placeholder="Jelaskan isi atau tujuan dokumen ini..."
                      className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                    />
                    <p className="mt-1 text-right text-[10px] text-white/45">{documentDescription.length} / 500</p>
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="document-file" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                      <UploadCloud className="h-4 w-4 text-[#E5BD69]" />
                      Unggah File Dokumen <span className="text-rose-300">*</span>
                    </label>
                    <div
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const droppedFile = event.dataTransfer.files[0];
                        if (droppedFile) setDocumentFile(droppedFile);
                      }}
                      className="flex flex-col gap-4 rounded-xl border border-dashed border-white/45 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <UploadCloud className="h-9 w-9 shrink-0 text-white/80" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">{documentFile?.name || 'Pilih file atau seret ke sini'}</p>
                          <p className="mt-1 text-[11px] text-white/55">Format: PDF, DOC, DOCX, JPG, PNG <span className="px-1">|</span> Maks. 25 MB</p>
                        </div>
                      </div>
                      <input
                        ref={documentFileInput}
                        id="document-file"
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)}
                        className="sr-only"
                      />
                      <label
                        htmlFor="document-file"
                        className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D4A039] px-4 text-xs font-semibold text-[#F0C978] transition hover:bg-[#D4A039]/10 focus-within:ring-2 focus-within:ring-[#E5BD69]"
                      >
                        <FolderOpen className="h-4 w-4" />
                        Pilih File
                      </label>
                    </div>
                  </div>
                </div>

                {documentError && (
                  <p role="alert" className="mt-4 rounded-lg border border-rose-300/25 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-200">
                    {documentError}
                  </p>
                )}

                <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row">
                  <button
                    type="button"
                    disabled={savingDocument}
                    onClick={closeDocumentDialog}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-6 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" /> Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingDocument}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-7 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingDocument ? 'Menyimpan...' : 'Simpan Dokumen'}
                  </button>
                </div>
              </form>
            </div>
          </section>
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
        </>
      )}
    </div>
  );
};
