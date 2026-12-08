import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderOpen,
  FileText,
  Clock,
  ShieldCheck,
  Plus,
  Printer,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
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
import type { LegalCase, LegalDraft, RoomWorkspace, TeamPerformanceReport, UserProfile } from '../types/office';

interface LawyerWorkspaceProps {
  user: UserProfile;
  workspace: RoomWorkspace;
  onRefresh: () => Promise<void>;
  onOpenMeeting?: () => void;
  initialSection?: LawyerWorkspaceSection;
  caseListRequest?: number;
  showPassBox: boolean;
  onPassBoxChange: (open: boolean) => void;
}

type WorkTab = 'cases' | 'drafts' | 'hearings' | 'logs';
type CaseDetailTab = 'summary' | 'hearings' | 'documents' | 'team' | 'notes' | 'history';
export type LawyerWorkspaceSection = 'overview' | 'cases' | 'drafts' | 'hearings' | 'logs';

export const LawyerWorkspace: React.FC<LawyerWorkspaceProps> = ({
  user,
  workspace,
  onRefresh,
  onOpenMeeting,
  initialSection = 'overview',
  caseListRequest = 0,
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
  const [caseDetailTab, setCaseDetailTab] = useState<CaseDetailTab>('summary');
  const [showWorkspaceSection, setShowWorkspaceSection] = useState(initialSection === 'overview');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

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
    setSelectedCaseId(null);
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
  const [editingCaseId, setEditingCaseId] = useState<string | null>(null);
  const [deleteCaseTarget, setDeleteCaseTarget] = useState<LegalCase | null>(null);
  const [deleteCaseError, setDeleteCaseError] = useState('');
  const [deletingCase, setDeletingCase] = useState(false);
  const [caseSearch, setCaseSearch] = useState('');
  const [caseCategoryFilter, setCaseCategoryFilter] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState('');
  const [caseCourtFilter, setCaseCourtFilter] = useState('');
  const [casePage, setCasePage] = useState(1);
  const [refreshingCases, setRefreshingCases] = useState(false);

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
  const [documentSearch, setDocumentSearch] = useState('');
  const [documentCaseFilter, setDocumentCaseFilter] = useState('');
  const [documentStatusFilter, setDocumentStatusFilter] = useState('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState('');
  const [inspectingDocument, setInspectingDocument] = useState<LegalDraft | null>(null);
  const documentFileInput = useRef<HTMLInputElement>(null);

  // Head lawyer review notes per draft
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Work log form state
  const [logCaseNum, setLogCaseNum] = useState('');
  const [logActivity, setLogActivity] = useState('');
  const [logHours, setLogHours] = useState('2.0');
  const [logBillable, setLogBillable] = useState(true);
  const [savingLog, setSavingLog] = useState(false);
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const [reportStart, setReportStart] = useState(`${currentMonth}-01`);
  const [reportEnd, setReportEnd] = useState(todayDate);
  const [reportScope, setReportScope] = useState<'workspace' | 'team'>('workspace');
  const [reportCaseFilter, setReportCaseFilter] = useState('');
  const [reportAuthorFilter, setReportAuthorFilter] = useState('');
  const [teamReport, setTeamReport] = useState<TeamPerformanceReport | null>(null);
  const [teamReportLoading, setTeamReportLoading] = useState(false);
  const [teamReportError, setTeamReportError] = useState('');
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

  useEffect(() => {
    if (!isHead || reportScope !== 'team') return;
    if (!reportStart || !reportEnd || reportStart > reportEnd) {
      setTeamReportError('Tanggal mulai harus sebelum atau sama dengan tanggal selesai.');
      setTeamReport(null);
      return;
    }
    let cancelled = false;
    setTeamReportLoading(true);
    setTeamReportError('');
    api.getTeamPerformanceReport(reportStart, reportEnd)
      .then(({ report }) => {
        if (!cancelled) setTeamReport(report);
      })
      .catch((err) => {
        if (!cancelled) {
          setTeamReport(null);
          setTeamReportError(err instanceof Error ? err.message : 'Gagal memuat laporan agregat tim.');
        }
      })
      .finally(() => {
        if (!cancelled) setTeamReportLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isHead, reportScope, reportStart, reportEnd]);

  const notify = (msg: string) => {
    setErrorMsg('');
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(''), 4000);
  };

  const handleSaveCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCase(true);
    setCaseError('');
    setErrorMsg('');
    const caseIdToUpdate = editingCaseId;
    const payload = {
      caseNumber,
      clientName,
      opposingParty,
      category,
      court,
      status,
      nextHearingDate,
      disputeValue,
      summary,
    };
    try {
      if (caseIdToUpdate) {
        await api.updateCase(caseIdToUpdate, payload);
      } else {
        await api.createCase(workspace.room.id, payload);
      }
      setCreateCaseOpen(false);
      resetCaseForm();
      notify(caseIdToUpdate ? 'Perkara berhasil diperbarui.' : 'Perkara baru berhasil dicatat ke berkas ruang kerja.');
      try {
        await onRefresh();
      } catch (err) {
        const refreshError = err instanceof Error ? ` ${err.message}` : '';
        setErrorMsg(`Perkara berhasil disimpan, tetapi daftar belum dapat diperbarui.${refreshError}`);
      }
    } catch (err) {
      setCaseError(err instanceof Error ? err.message : caseIdToUpdate ? 'Gagal memperbarui perkara.' : 'Gagal menyimpan perkara.');
    } finally {
      setSavingCase(false);
    }
  };

  const resetCaseForm = () => {
    setEditingCaseId(null);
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

  const openEditCase = (caseItem: LegalCase) => {
    setEditingCaseId(caseItem.id);
    setCaseNumber(caseItem.caseNumber);
    setClientName(caseItem.clientName);
    setOpposingParty(caseItem.opposingParty === '-' ? '' : caseItem.opposingParty);
    setCategory(caseItem.category);
    setCourt(caseItem.court);
    setStatus(caseItem.status);
    setNextHearingDate(caseItem.nextHearingDate?.slice(0, 10) || '');
    setDisputeValue(caseItem.disputeValue === '-' ? '' : caseItem.disputeValue);
    setSummary(caseItem.summary);
    setCaseError('');
    setCreateCaseOpen(true);
  };

  const handleDeleteCase = async () => {
    if (!deleteCaseTarget) return;
    setDeletingCase(true);
    setDeleteCaseError('');
    setErrorMsg('');
    const deletedCaseNumber = deleteCaseTarget.caseNumber;
    try {
      await api.deleteCase(deleteCaseTarget.id);
      setDeleteCaseTarget(null);
      notify(`Perkara ${deletedCaseNumber} berhasil dihapus.`);
      try {
        await onRefresh();
      } catch (err) {
        const refreshError = err instanceof Error ? ` ${err.message}` : '';
        setErrorMsg(`Perkara berhasil dihapus, tetapi daftar belum dapat diperbarui.${refreshError}`);
      }
    } catch (err) {
      setDeleteCaseError(err instanceof Error ? err.message : 'Gagal menghapus perkara.');
    } finally {
      setDeletingCase(false);
    }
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

  useEffect(() => {
    if (!deleteCaseTarget) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingCase) setDeleteCaseTarget(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [deleteCaseTarget, deletingCase]);

  const handleStatusChange = async (caseId: string, newStatus: string) => {
    try {
      await api.updateCaseStatus(caseId, newStatus);
      await onRefresh();
      notify('Status perkara diperbarui.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const isCompletedCase = (caseStatus: string) =>
    /selesai|putusan/i.test(caseStatus);
  const isWaitingCase = (caseStatus: string) =>
    /menunggu|konsultasi|mediasi/i.test(caseStatus);
  const completedCaseCount = workspace.cases.filter((caseItem) => isCompletedCase(caseItem.status)).length;
  const activeWorkspaceCaseCount = workspace.cases.length - completedCaseCount;
  const waitingCaseCount = workspace.cases.filter((caseItem) =>
    !isCompletedCase(caseItem.status) && isWaitingCase(caseItem.status)
  ).length;
  const inProgressCaseCount = workspace.cases.length - completedCaseCount - waitingCaseCount;
  const periodDocuments = workspace.drafts.filter((draft) => {
    const updatedDate = String(draft.updatedAt || '').slice(0, 10);
    return updatedDate >= reportStart && updatedDate <= reportEnd;
  });
  const periodHearings = hearings.filter((hearing) =>
    hearing.hearingDate.slice(0, 10) >= reportStart && hearing.hearingDate.slice(0, 10) <= reportEnd
  );
  const periodWorkLogs = workspace.workLogs.filter((log) =>
    log.date.slice(0, 10) >= reportStart && log.date.slice(0, 10) <= reportEnd
  );
  const periodBillableHours = periodWorkLogs
    .filter((log) => log.billable)
    .reduce((sum, log) => sum + Number(log.hours || 0), 0);
  const periodInternalHours = periodWorkLogs
    .filter((log) => !log.billable)
    .reduce((sum, log) => sum + Number(log.hours || 0), 0);
  const periodTotalHours = periodBillableHours + periodInternalHours;
  const reportCaseOptions = Array.from(new Set(periodWorkLogs.map((log) => log.caseNumber).filter(Boolean)));
  const reportAuthorOptions = Array.from(new Set(periodWorkLogs.map((log) => log.authorName).filter(Boolean)));
  const filteredPeriodWorkLogs = periodWorkLogs.filter((log) =>
    (!reportCaseFilter || log.caseNumber === reportCaseFilter)
    && (!reportAuthorFilter || log.authorName === reportAuthorFilter)
  );
  const caseCategories = Array.from(new Set(workspace.cases.map((caseItem) => caseItem.category).filter(Boolean)));
  const caseCourts = Array.from(new Set(workspace.cases.map((caseItem) => caseItem.court).filter(Boolean)));
  const normalizedCaseSearch = caseSearch.trim().toLocaleLowerCase('id-ID');
  const filteredCases = workspace.cases.filter((caseItem) => {
    const matchesSearch = !normalizedCaseSearch || [
      caseItem.caseNumber,
      caseItem.clientName,
      caseItem.opposingParty,
      caseItem.category,
      caseItem.court,
      caseItem.summary,
    ].some((value) => value.toLocaleLowerCase('id-ID').includes(normalizedCaseSearch));
    return matchesSearch
      && (!caseCategoryFilter || caseItem.category === caseCategoryFilter)
      && (!caseStatusFilter || caseItem.status === caseStatusFilter)
      && (!caseCourtFilter || caseItem.court === caseCourtFilter);
  });
  const normalizedDocumentSearch = documentSearch.trim().toLocaleLowerCase('id-ID');
  const documentCaseTypes = Array.from(new Set(workspace.drafts.map((draft) => draft.docType).filter(Boolean)));
  const filteredDocuments = workspace.drafts.filter((draft) => {
    const linkedCase = workspace.cases.find((caseItem) => caseItem.id === draft.caseId);
    const matchesSearch = !normalizedDocumentSearch || [
      draft.title,
      draft.docType,
      draft.documentNumber,
      draft.fileName,
      linkedCase?.caseNumber,
      linkedCase?.clientName,
      linkedCase?.court,
    ].some((value) => value?.toLocaleLowerCase('id-ID').includes(normalizedDocumentSearch));
    return matchesSearch
      && (!documentCaseFilter || draft.caseId === documentCaseFilter)
      && (!documentStatusFilter || draft.reviewStatus === documentStatusFilter)
      && (!documentTypeFilter || draft.docType === documentTypeFilter);
  });
  const casePageSize = 5;
  const casePageCount = Math.max(1, Math.ceil(filteredCases.length / casePageSize));
  const currentCasePage = Math.min(casePage, casePageCount);
  const visibleCases = filteredCases.slice(
    (currentCasePage - 1) * casePageSize,
    currentCasePage * casePageSize
  );
  const firstVisiblePage = Math.min(
    Math.max(currentCasePage - 2, 1),
    Math.max(casePageCount - 4, 1)
  );
  const visiblePageNumbers = Array.from(
    { length: Math.min(casePageCount, 5) },
    (_, index) => firstVisiblePage + index
  );
  useEffect(() => {
    if (caseListRequest === 0) return;
    setSelectedCaseId(null);
    setCaseDetailTab('summary');
    setShowWorkspaceSection(false);
    setTab('cases');
    setCaseSearch('');
    setCaseCategoryFilter('');
    setCaseStatusFilter('');
    setCaseCourtFilter('');
    setCasePage(1);
  }, [caseListRequest]);

  const selectedCase = workspace.cases.find((caseItem) => caseItem.id === selectedCaseId);
  const selectedCaseHearings = selectedCase
    ? hearings.filter((hearing) => hearing.caseId === selectedCase.id)
      .sort((left, right) => left.hearingDate.localeCompare(right.hearingDate))
    : [];
  const selectedCaseDrafts = selectedCase
    ? workspace.drafts.filter((draft) => draft.caseId === selectedCase.id)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    : [];
  const selectedCaseWorkLogs = selectedCase
    ? workspace.workLogs.filter((log) => log.caseNumber === selectedCase.caseNumber)
      .sort((left, right) => right.date.localeCompare(left.date))
    : [];
  const selectedCaseContributors = selectedCase
    ? Array.from(new Set([
      ...selectedCaseDrafts.map((draft) => draft.authorName),
      ...selectedCaseWorkLogs.map((log) => log.authorName),
      ...selectedCaseHearings.map((hearing) => hearing.createdBy),
    ].filter(Boolean)))
    : [];
  const upcomingCaseHearings = selectedCaseHearings.filter((hearing) =>
    hearing.hearingDate.slice(0, 10) >= todayDate
  );
  const caseHistoryEntries = selectedCase
    ? [
      {
        id: `case-${selectedCase.id}`,
        date: selectedCase.createdAt,
        title: 'Perkara didaftarkan',
        description: `Perkara ${selectedCase.caseNumber} dicatat ke ruang kerja.`,
      },
      ...selectedCaseHearings.map((hearing) => ({
        id: `hearing-${hearing.id}`,
        date: hearing.hearingDate,
        title: hearing.agenda,
        description: `Sidang di ${hearing.court}${hearing.createdBy ? ` · dicatat oleh ${hearing.createdBy}` : ''}`,
      })),
      ...selectedCaseDrafts.map((draft) => ({
        id: `draft-${draft.id}`,
        date: draft.updatedAt,
        title: `Dokumen: ${draft.title}`,
        description: `${draft.docType} · ${draft.authorName} · ${draft.reviewStatus}`,
      })),
      ...selectedCaseWorkLogs.map((log) => ({
        id: `log-${log.id}`,
        date: log.date,
        title: log.activity,
        description: `${log.authorName} · ${log.hours} jam${log.billable ? ' · dapat ditagihkan' : ''}`,
      })),
    ].sort((left, right) => right.date.localeCompare(left.date))
    : [];
  const formatCaseDate = (value: string) => {
    if (!value) return 'Belum dicatat';
    const parsedDate = new Date(`${value.slice(0, 10)}T12:00:00`);
    return Number.isNaN(parsedDate.getTime())
      ? value
      : new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(parsedDate);
  };

  const refreshCases = async () => {
    setRefreshingCases(true);
    setErrorMsg('');
    try {
      await onRefresh();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Daftar perkara gagal diperbarui.');
    } finally {
      setRefreshingCases(false);
    }
  };

  const handleApplyTemplate = () => {
    const tpl = DRAFT_TEMPLATES[docType];
    const selectedCase = workspace.cases.find((caseItem) => caseItem.id === linkedCaseId);
    const caseHeader = selectedCase
      ? `DATA PERKARA (TELAH TERISI—WAJIB DIPERIKSA):\nNomor perkara: ${selectedCase.caseNumber || '[Belum tersedia]'}\nKlien/Penggugat/Pemohon: ${selectedCase.clientName || '[Belum tersedia]'}\nPihak lawan/Tergugat/Termohon: ${selectedCase.opposingParty || '[Belum tersedia]'}\nKategori: ${selectedCase.category || '[Belum tersedia]'}\nPengadilan/Instansi: ${selectedCase.court || '[Belum tersedia]'}\nRingkasan: ${selectedCase.summary || '[Ringkasan belum diisi]'}\n`
      : 'DATA PERKARA:\n[Pilih perkara dan terapkan format kembali agar data perkara terisi secara otomatis].\n';
    if (!draftTitle.trim() && selectedCase) {
      setDraftTitle(`${docType} — ${selectedCase.caseNumber}`);
    }
    if (!tpl) {
      setLegalBasis('[Wajib diverifikasi]: dasar hukum, kewenangan, dan sumber hukum yang relevan serta masih berlaku.');
      setDraftContent(
        `${caseHeader}\nISI DRAF ${docType.toUpperCase()}:\n\n1. IDENTITAS DAN FAKTA YANG TELAH DIVERIFIKASI:\n[Isi identitas, kronologi, dan fakta yang dapat dibuktikan].\n\n2. PERMOHONAN / JUDUL ARGUMENTASI:\n[Nyatakan permintaan atau isu yang perlu ditanggapi].\n\n3. ALAT BUKTI:\n[Daftar bukti dan lampiran yang tersedia].\n\n4. DASAR HUKUM:\n[Isi hanya sumber hukum yang telah diperiksa dan diverifikasi].\n\n5. CATATAN PENYUSUN:\n[Cantumkan fakta, permohonan, atau kutipan yang masih memerlukan konfirmasi].`
      );
      return;
    }
    setLegalBasis(`${tpl.legalBasis}\n\nCATATAN: Periksa ulang sumber, kedudukan hukum, dan relevansi sebelum dokumen diajukan.`);
    setDraftContent(`${caseHeader}\n${tpl.content}`);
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
      setDocType(DOC_TYPES[0]);
      setLinkedCaseId('');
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

  const escapeCsvCell = (value: unknown) => {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^\s*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };

  const exportVisibleReportCsv = () => {
    const rows: unknown[][] = [];
    if (isHead && reportScope === 'team') {
      if (!teamReport) return;
      rows.push(['Periode laporan', reportStart, reportEnd]);
      rows.push([
        'Nama Advokat',
        'Jabatan',
        'Perkara Aktif Saat Ini',
        'Perkara Selesai Saat Ini',
        'Dokumen Dalam Periode',
        'Sidang Dalam Periode',
        'Log Kerja Dalam Periode',
        'Total Jam',
        'Jam Billable',
        'Jam Internal',
      ]);
      (teamReport?.rows ?? []).forEach((row) => rows.push([
        row.advocateName,
        row.advocateTitle,
        row.activeCases,
        row.completedCases,
        row.documentCount,
        row.hearingCount,
        row.workLogCount,
        row.totalHours,
        row.billableHours,
        row.internalHours,
      ]));
      rows.push([
        'TOTAL TIM',
        '',
        teamReport.totals.activeCases,
        teamReport.totals.completedCases,
        teamReport.totals.documentCount,
        teamReport.totals.hearingCount,
        teamReport.totals.workLogCount,
        teamReport.totals.totalHours,
        teamReport.totals.billableHours,
        teamReport.totals.internalHours,
      ]);
    } else {
      rows.push(['Laporan Kinerja', '', '', '', '', '', '']);
      rows.push(['Periode laporan', reportStart, reportEnd, '', '', '', '']);
      rows.push(['Ringkasan KPI', '', '', '', 'Metrik', 'Nilai', 'Keterangan']);
      rows.push(['Snapshot', '', '', '', 'Perkara aktif saat ini', activeWorkspaceCaseCount, 'Snapshot saat ini']);
      rows.push(['Snapshot', '', '', '', 'Perkara selesai saat ini', completedCaseCount, 'Snapshot saat ini']);
      rows.push(['Periode', '', '', '', 'Dokumen diperbarui', periodDocuments.length, 'Dalam periode']);
      rows.push(['Periode', '', '', '', 'Sidang dijadwalkan', periodHearings.length, 'Dalam periode']);
      rows.push(['Periode', '', '', '', 'Log kerja', periodWorkLogs.length, 'Dalam periode']);
      rows.push(['Periode', '', '', '', 'Total jam', periodTotalHours, 'Dalam periode']);
      rows.push(['Periode', '', '', '', 'Jam billable', periodBillableHours, 'Dalam periode']);
      rows.push(['Periode', '', '', '', 'Jam internal', periodInternalHours, 'Dalam periode']);
      rows.push([]);
      rows.push(['Jenis', 'Tanggal', 'Nomor Perkara', 'Nama/Pengarang', 'Status/Jenis', 'Uraian', 'Nilai/Jam']);
      periodDocuments.forEach((draft) => {
        const caseNumber = workspace.cases.find((caseItem) => caseItem.id === draft.caseId)?.caseNumber || 'Tidak ditautkan';
        rows.push([
          'Dokumen',
          draft.updatedAt.slice(0, 10),
          caseNumber,
          draft.authorName,
          draft.docType,
          draft.title,
          '',
        ]);
      });
      periodHearings.forEach((hearing) => rows.push([
        'Sidang',
        hearing.hearingDate,
        hearing.caseNumber,
        hearing.createdBy,
        hearing.agenda,
        hearing.notes,
        '',
      ]));
      filteredPeriodWorkLogs.forEach((log) => rows.push([
        'Log Kerja',
        log.date,
        log.caseNumber,
        log.authorName,
        log.billable ? 'Billable' : 'Internal',
        log.activity,
        log.hours,
      ]));
    }

    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const scopeLabel = isHead && reportScope === 'team' ? 'tim' : 'ruang-kerja';
    link.download = `laporan-kinerja-${scopeLabel}-${reportStart}-${reportEnd}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      {showWorkspaceSection && (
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
      )}

      {showWorkspaceSection && (
        <>
      <section aria-label="Akses cepat ruang kerja" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            openTab('cases');
            resetCaseForm();
            setCreateCaseOpen(true);
          }}
          className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#D4A039]/35 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#E5BD69] hover:bg-[#10233A]"
        >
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
      {/* TAB 1: CASE DIRECTORY */}
      {tab === 'cases' && (
        selectedCase ? (
          <section className="space-y-4">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCaseId(null)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A039]/45 px-3 text-xs font-semibold text-white/80 transition hover:bg-[#D4A039]/10 hover:text-[#F0C978] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Kembali
                </button>
                <Gavel className="h-9 w-9 shrink-0 text-[#E5BD69]" />
                <div className="min-w-0">
                  <h2 className="font-serif-legal text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Detail Perkara</h2>
                  <p className="mt-1 text-xs text-white/55 sm:text-sm">Informasi lengkap perkara yang sedang Anda tangani.</p>
                </div>
              </div>
              <div className="flex gap-2 sm:pl-12">
                <button
                  type="button"
                  onClick={() => document.getElementById('detail-case-status')?.focus()}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D4A039]/55 px-4 text-xs font-semibold text-white/85 transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                >
                  <Pencil className="h-4 w-4 text-[#E5BD69]" />
                  Ubah Status
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D4A039]/55 px-4 text-xs font-semibold text-white/85 transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                >
                  <Printer className="h-4 w-4 text-[#E5BD69]" />
                  Cetak / Unduh
                </button>
              </div>
            </header>

            <section className="relative overflow-hidden rounded-xl border border-[#D4A039]/45 bg-[linear-gradient(110deg,#0D2035,#071426_68%,#0B1C2F)] p-4 shadow-[0_12px_30px_rgba(2,10,20,0.18)] sm:p-5">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(125px,.6fr))] lg:items-center">
                <div className="flex min-w-0 items-center gap-4">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#9E1B1E]/35 text-[#F3A59B]">
                    <Scale className="h-9 w-9" />
                  </span>
                  <div className="min-w-0">
                    <span className="inline-flex rounded-md bg-[#9E1B1E]/40 px-2.5 py-1 text-[10px] font-semibold text-rose-100">{selectedCase.category}</span>
                    <h3 className="mt-1 font-serif-legal text-xl font-semibold text-white sm:text-2xl">{selectedCase.caseNumber}</h3>
                    <p className="mt-1 line-clamp-1 text-xs text-white/65">{selectedCase.summary || selectedCase.opposingParty || 'Informasi perkara'}</p>
                  </div>
                </div>
                <div className="border-t border-white/[0.1] pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Klien</p>
                  <p className="mt-1 text-xs font-medium text-white/85">{selectedCase.clientName}</p>
                </div>
                <div className="border-t border-white/[0.1] pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Pengadilan</p>
                  <p className="mt-1 text-xs font-medium text-white/85">{selectedCase.court || 'Belum ditentukan'}</p>
                </div>
                <div className="border-t border-white/[0.1] pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Status</p>
                  <span className="mt-1 inline-flex rounded-md border border-[#D4A039]/25 bg-[#D4A039]/15 px-2.5 py-1 text-[10px] font-semibold text-[#F0C978]">{selectedCase.status}</span>
                </div>
              </div>
            </section>

            <nav aria-label="Detail perkara" role="tablist" className="flex gap-2 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0C1C30] p-2">
              {[
                { id: 'summary' as CaseDetailTab, label: 'Ringkasan', icon: FileText },
                { id: 'hearings' as CaseDetailTab, label: 'Jadwal Sidang', icon: CalendarDays },
                { id: 'documents' as CaseDetailTab, label: 'Dokumen', icon: FolderOpen },
                { id: 'team' as CaseDetailTab, label: 'Tim Penanganan', icon: UsersRound },
                { id: 'notes' as CaseDetailTab, label: 'Catatan & Tugas', icon: Briefcase },
                { id: 'history' as CaseDetailTab, label: 'Riwayat', icon: Clock },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={caseDetailTab === id}
                  onClick={() => setCaseDetailTab(id)}
                  className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] sm:px-4 ${
                    caseDetailTab === id
                      ? 'bg-gradient-to-br from-[#F0C978] to-[#D4A039] text-[#101A29]'
                      : 'border border-white/[0.05] bg-[#071426]/60 text-white/65 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>

            {caseDetailTab === 'summary' && (
              <div role="tabpanel" className="grid items-start gap-3 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)_minmax(0,1.15fr)]">
                <div className="space-y-3">
                  <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                    <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                      <Info className="h-4 w-4 text-[#E5BD69]" /> Informasi Perkara
                    </h3>
                    <dl className="divide-y divide-white/[0.06] px-3">
                      {[
                        ['Nomor Perkara', selectedCase.caseNumber],
                        ['Jenis Perkara', selectedCase.category],
                        ['Agenda', upcomingCaseHearings[0]?.agenda || 'Belum dijadwalkan'],
                        ['Tanggal Daftar', formatCaseDate(selectedCase.createdAt)],
                        ['Nilai Sengketa', selectedCase.disputeValue || 'Belum dicatat'],
                        ['Status', selectedCase.status],
                      ].map(([label, value]) => (
                        <div key={label} className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                          <dt className="text-white/50">{label}</dt>
                          <dd className="break-words text-white/85">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                  <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                    <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                      <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak Terkait
                    </h3>
                    <dl className="divide-y divide-white/[0.06] px-3">
                      <div className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                        <dt className="text-white/50">Klien</dt><dd className="text-white/85">{selectedCase.clientName}</dd>
                      </div>
                      <div className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                        <dt className="text-white/50">Pihak Lawan</dt><dd className="text-white/85">{selectedCase.opposingParty || 'Belum dicatat'}</dd>
                      </div>
                      {selectedCaseHearings[0]?.judge && (
                        <div className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                          <dt className="text-white/50">Majelis Hakim</dt><dd className="text-white/85">{selectedCaseHearings[0].judge}</dd>
                        </div>
                      )}
                    </dl>
                  </section>
                </div>

                <div className="space-y-3">
                  <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                    <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                      <FileText className="h-4 w-4 text-[#E5BD69]" /> Uraian Singkat Perkara
                    </h3>
                    <p className="whitespace-pre-wrap p-3 text-xs leading-5 text-white/75">{selectedCase.summary || 'Belum ada uraian perkara.'}</p>
                  </section>
                  <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                    <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                      <Layers className="h-4 w-4 text-[#E5BD69]" /> Progres Penanganan
                    </h3>
                    <div className="space-y-3 p-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300"><Check className="h-3.5 w-3.5" /></span>
                        <div><p className="text-xs font-medium text-white">Perkara didaftarkan</p><p className="mt-0.5 text-[10px] text-white/45">{formatCaseDate(selectedCase.createdAt)}</p></div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#E5BD69] bg-[#D4A039]/15 text-[#F0C978]"><span className="h-2 w-2 rounded-full bg-current" /></span>
                        <div><p className="text-xs font-medium text-white">{selectedCase.status}</p><p className="mt-0.5 text-[10px] text-[#E5BD69]">Status saat ini</p></div>
                      </div>
                      {upcomingCaseHearings.slice(0, 2).map((hearing) => (
                        <div key={hearing.id} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/50"><CalendarDays className="h-3 w-3" /></span>
                          <div><p className="text-xs font-medium text-white/85">{hearing.agenda}</p><p className="mt-0.5 text-[10px] text-white/45">{formatCaseDate(hearing.hearingDate)}</p></div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-3">
                  <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                    <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2.5">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Agenda Sidang Berikutnya</h3>
                      <button type="button" onClick={() => setCaseDetailTab('hearings')} className="text-[10px] font-semibold text-[#E5BD69] hover:text-[#F0C978]">Semua</button>
                    </div>
                    {upcomingCaseHearings[0] ? (
                      <div className="m-2.5 flex gap-3 rounded-lg border border-[#D4A039]/30 bg-[#D4A039]/[0.07] p-3">
                        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-violet-500/20 text-violet-200">
                          <span className="font-serif-legal text-xl font-semibold leading-none">{upcomingCaseHearings[0].hearingDate.slice(8, 10)}</span>
                          <span className="mt-1 text-[9px] uppercase">{formatCaseDate(upcomingCaseHearings[0].hearingDate).split(' ')[1]}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">{upcomingCaseHearings[0].agenda}</p>
                          <p className="mt-1 text-[10px] text-white/65">{upcomingCaseHearings[0].startTime.slice(0, 5)} WIB · {upcomingCaseHearings[0].court}</p>
                          <p className="mt-1 text-[10px] text-white/45">{upcomingCaseHearings[0].courtroom || 'Ruang sidang belum ditentukan'}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="px-3 py-5 text-xs text-white/45">
                        {selectedCase.nextHearingDate
                          ? `Sidang dijadwalkan ${formatCaseDate(selectedCase.nextHearingDate)}.`
                          : 'Belum ada agenda sidang berikutnya.'}
                      </p>
                    )}
                  </section>
                  <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                    <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2.5">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><FolderOpen className="h-4 w-4 text-[#E5BD69]" /> Dokumen Terkait ({selectedCaseDrafts.length})</h3>
                      <button type="button" onClick={() => setCaseDetailTab('documents')} className="text-[10px] font-semibold text-[#E5BD69] hover:text-[#F0C978]">Lihat Semua →</button>
                    </div>
                    {selectedCaseDrafts.length > 0 ? (
                      <ul className="divide-y divide-white/[0.06]">
                        {selectedCaseDrafts.slice(0, 3).map((draft) => (
                          <li key={draft.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-500/15 text-[9px] font-bold text-rose-200">DOC</span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-white">{draft.title}</p>
                                <p className="mt-0.5 truncate text-[10px] text-white/45">{draft.fileName || draft.docType} · {formatCaseDate(draft.updatedAt)}</p>
                              </div>
                            </div>
                            <span className="shrink-0 text-[9px] text-white/50">{draft.reviewStatus}</span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="px-3 py-5 text-xs text-white/45">Belum ada dokumen yang ditautkan ke perkara ini.</p>}
                  </section>
                </div>
              </div>
            )}

            {caseDetailTab === 'hearings' && (
              <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
                  <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Jadwal Sidang</span>
                  <span className="text-[10px] font-normal text-white/45">{selectedCaseHearings.length} agenda</span>
                </h3>
                {selectedCaseHearings.length > 0 ? (
                  <div className="grid gap-3 p-3 md:grid-cols-2">
                    {selectedCaseHearings.map((hearing) => (
                      <article key={hearing.id} className="rounded-lg border border-white/[0.08] bg-[#071426]/60 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div><h4 className="text-sm font-semibold text-white">{hearing.agenda}</h4><p className="mt-1 text-xs text-[#E5BD69]">{formatCaseDate(hearing.hearingDate)} · {hearing.startTime.slice(0, 5)}–{hearing.endTime.slice(0, 5)} WIB</p></div>
                          <CalendarDays className="h-5 w-5 shrink-0 text-[#E5BD69]" />
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                          <div><dt className="text-[10px] text-white/40">Pengadilan</dt><dd className="mt-1 text-white/75">{hearing.court}</dd></div>
                          <div><dt className="text-[10px] text-white/40">Ruang sidang</dt><dd className="mt-1 text-white/75">{hearing.courtroom || 'Belum ditentukan'}</dd></div>
                          <div><dt className="text-[10px] text-white/40">Hakim</dt><dd className="mt-1 text-white/75">{hearing.judge || 'Belum dicatat'}</dd></div>
                          <div><dt className="text-[10px] text-white/40">Dicatat oleh</dt><dd className="mt-1 text-white/75">{hearing.createdBy}</dd></div>
                        </dl>
                        {hearing.attendees.length > 0 && <p className="mt-3 text-[11px] text-white/55">Pihak hadir: {hearing.attendees.join(', ')}</p>}
                        {hearing.notes && <p className="mt-2 whitespace-pre-wrap border-t border-white/[0.06] pt-2 text-xs leading-5 text-white/65">{hearing.notes}</p>}
                      </article>
                    ))}
                  </div>
                ) : <p className="px-4 py-10 text-center text-xs text-white/45">Belum ada agenda sidang terkait perkara ini.</p>}
              </section>
            )}

            {caseDetailTab === 'documents' && (
              <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
                  <span className="flex items-center gap-2"><FolderOpen className="h-4 w-4 text-[#E5BD69]" /> Dokumen Terkait</span>
                  <span className="text-[10px] font-normal text-white/45">{selectedCaseDrafts.length} dokumen</span>
                </h3>
                {selectedCaseDrafts.length > 0 ? (
                  <div className="divide-y divide-white/[0.06]">
                    {selectedCaseDrafts.map((draft) => (
                      <article key={draft.id} className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div><h4 className="text-sm font-semibold text-white">{draft.title}</h4><p className="mt-1 text-xs text-white/50">{draft.docType}{draft.documentNumber ? ` · ${draft.documentNumber}` : ''}</p></div>
                          <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/65">{draft.reviewStatus}</span>
                        </div>
                        <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                          <div><dt className="text-[10px] text-white/40">Nama berkas</dt><dd className="mt-1 break-all text-white/75">{draft.fileName || 'Draf digital'}</dd></div>
                          <div><dt className="text-[10px] text-white/40">Tanggal dokumen</dt><dd className="mt-1 text-white/75">{draft.documentDate ? formatCaseDate(draft.documentDate) : formatCaseDate(draft.updatedAt)}</dd></div>
                          <div><dt className="text-[10px] text-white/40">Disusun oleh</dt><dd className="mt-1 text-white/75">{draft.authorName}</dd></div>
                          {draft.description && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[10px] text-white/40">Keterangan</dt><dd className="mt-1 text-white/75">{draft.description}</dd></div>}
                          {draft.legalBasis && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[10px] text-white/40">Dasar hukum</dt><dd className="mt-1 text-white/75">{draft.legalBasis}</dd></div>}
                          {draft.evidenceList && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[10px] text-white/40">Daftar bukti</dt><dd className="mt-1 whitespace-pre-wrap text-white/75">{draft.evidenceList}</dd></div>}
                        </dl>
                        {draft.content && <details className="mt-4 rounded-lg border border-white/[0.08] bg-[#071426]/60 p-3"><summary className="cursor-pointer text-xs font-semibold text-[#E5BD69]">Buka isi dokumen</summary><pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-5 text-white/70">{draft.content}</pre></details>}
                      </article>
                    ))}
                  </div>
                ) : <p className="px-4 py-10 text-center text-xs text-white/45">Belum ada dokumen yang ditautkan ke perkara ini.</p>}
              </section>
            )}

            {caseDetailTab === 'team' && (
              <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white"><UsersRound className="h-4 w-4 text-[#E5BD69]" /> Tim Penanganan</h3>
                <p className="px-4 pt-4 text-xs text-white/50">Kontributor yang tercatat dari dokumen, agenda sidang, dan catatan aktivitas perkara.</p>
                {selectedCaseContributors.length > 0 ? (
                  <ul className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedCaseContributors.map((name) => (
                      <li key={name} className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#071426]/60 p-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4A039]/15 text-xs font-bold text-[#F0C978]">{name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
                        <div><p className="text-xs font-semibold text-white">{name}</p><p className="mt-1 text-[10px] text-white/45">Kontributor tercatat</p></div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="px-4 py-8 text-xs text-white/45">Belum ada kontributor yang tercatat pada perkara ini.</p>}
              </section>
            )}

            {caseDetailTab === 'notes' && (
              <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
                  <span className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-[#E5BD69]" /> Catatan &amp; Tugas</span>
                  <span className="text-[10px] font-normal text-white/45">{selectedCaseWorkLogs.length} catatan</span>
                </h3>
                {selectedCaseWorkLogs.length > 0 ? (
                  <ul className="divide-y divide-white/[0.06]">
                    {selectedCaseWorkLogs.map((log) => (
                      <li key={log.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                        <div><p className="text-sm font-medium text-white/85">{log.activity}</p><p className="mt-1 text-xs text-white/45">{formatCaseDate(log.date)} · {log.authorName}</p></div>
                        <div className="text-right"><p className="text-sm font-semibold text-[#E5BD69]">{log.hours} jam</p><p className="mt-1 text-[10px] text-white/45">{log.billable ? 'Dapat ditagihkan' : 'Non-billable'}</p></div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="px-4 py-10 text-center text-xs text-white/45">Belum ada catatan aktivitas untuk perkara ini.</p>}
              </section>
            )}

            {caseDetailTab === 'history' && (
              <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white"><Clock className="h-4 w-4 text-[#E5BD69]" /> Riwayat Perkara</h3>
                <ol className="divide-y divide-white/[0.06]">
                  {caseHistoryEntries.map((entry) => (
                    <li key={entry.id} className="flex gap-3 p-4">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#D4A039]" />
                      <div><p className="text-xs font-semibold text-white">{entry.title}</p><p className="mt-1 text-xs leading-5 text-white/60">{entry.description}</p><p className="mt-1 text-[10px] text-white/40">{formatCaseDate(entry.date)}</p></div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </section>
        ) : (
        <section className="space-y-4">
          <section className="relative overflow-hidden rounded-2xl border border-[#D4A039]/25 bg-[radial-gradient(ellipse_at_0%_0%,rgba(212,160,57,0.11),transparent_38%),linear-gradient(135deg,#0C1C30,#071426)] px-4 py-5 text-white shadow-[0_14px_36px_rgba(2,10,20,0.22)] sm:px-6">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D4A039]/15 text-[#F0C978]">
                    <Gavel className="h-7 w-7" />
                  </span>
                  <div>
                    <h2 className="font-serif-legal text-2xl font-semibold tracking-tight sm:text-[28px]">Perkara Saya</h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetCaseForm();
                    setCreateCaseOpen(true);
                  }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-5 text-sm font-bold text-[#101A29] shadow-[0_7px_20px_rgba(212,160,57,0.16)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Perkara
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Total Perkara', count: workspace.cases.length, icon: FolderOpen, tone: 'gold' },
                  { label: 'Dalam Proses', count: inProgressCaseCount, icon: Scale, tone: 'green' },
                  { label: 'Menunggu', count: waitingCaseCount, icon: Clock, tone: 'amber' },
                  { label: 'Selesai', count: completedCaseCount, icon: CheckCircle2, tone: 'violet' },
                ].map(({ label, count, icon: Icon, tone }) => (
                  <div key={label} className="flex min-h-[84px] items-center gap-3 rounded-xl border border-[#D4A039]/30 bg-[#071426]/65 px-3.5 py-3 sm:px-4">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                      tone === 'gold' ? 'bg-[#D4A039]/20 text-[#F0C978]'
                        : tone === 'green' ? 'bg-emerald-500/15 text-emerald-300'
                          : tone === 'amber' ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-violet-500/15 text-violet-300'
                    }`}>
                      <Icon className="h-7 w-7" />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium text-white/65">{label}</p>
                      <p className="mt-0.5 font-serif-legal text-2xl font-semibold tabular-nums text-white">{count}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="grid gap-2.5 rounded-xl border border-white/[0.09] bg-[#0C1C30] p-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1.5fr)_minmax(150px,.8fr)_minmax(150px,.8fr)_minmax(160px,.9fr)_44px]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <input
                type="search"
                value={caseSearch}
                onChange={(event) => {
                  setCaseSearch(event.target.value);
                  setCasePage(1);
                }}
                placeholder="Cari nomor perkara, klien, atau kata kunci..."
                aria-label="Cari perkara"
                className="h-10 w-full rounded-lg border border-white/[0.16] bg-[#071426] pl-9 pr-3 text-xs text-white placeholder:text-white/40 outline-none transition focus:border-[#E5BD69]/70 focus:ring-2 focus:ring-[#E5BD69]/10"
              />
            </label>
            <select
              aria-label="Filter jenis perkara"
              value={caseCategoryFilter}
              onChange={(event) => {
                setCaseCategoryFilter(event.target.value);
                setCasePage(1);
              }}
              className="h-10 min-w-0 rounded-lg border border-white/[0.16] bg-[#071426] px-3 text-xs text-white/80 outline-none transition focus:border-[#E5BD69]/70"
            >
              <option value="">Semua Jenis</option>
              {caseCategories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select
              aria-label="Filter status perkara"
              value={caseStatusFilter}
              onChange={(event) => {
                setCaseStatusFilter(event.target.value);
                setCasePage(1);
              }}
              className="h-10 min-w-0 rounded-lg border border-white/[0.16] bg-[#071426] px-3 text-xs text-white/80 outline-none transition focus:border-[#E5BD69]/70"
            >
              <option value="">Semua Status</option>
              {CASE_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select
              aria-label="Filter pengadilan"
              value={caseCourtFilter}
              onChange={(event) => {
                setCaseCourtFilter(event.target.value);
                setCasePage(1);
              }}
              className="h-10 min-w-0 rounded-lg border border-white/[0.16] bg-[#071426] px-3 text-xs text-white/80 outline-none transition focus:border-[#E5BD69]/70"
            >
              <option value="">Semua Pengadilan</option>
              {caseCourts.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <button
              type="button"
              aria-label="Muat ulang daftar perkara"
              title="Muat ulang daftar perkara"
              disabled={refreshingCases}
              onClick={() => void refreshCases()}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-white/[0.16] bg-[#071426] text-white/65 transition hover:border-[#E5BD69]/60 hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:cursor-wait disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${refreshingCases ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0A192B] shadow-[0_12px_34px_rgba(2,10,20,0.18)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] table-fixed border-collapse text-left text-xs text-white">
                <colgroup>
                  <col className="w-[4%]" />
                  <col className="w-[14%]" />
                  <col className="w-[12%]" />
                  <col className="w-[14%]" />
                  <col className="w-[11%]" />
                  <col className="w-[13%]" />
                  <col className="w-[16%]" />
                  <col className="w-[16%]" />
                </colgroup>
                <thead className="bg-[#102238] text-[10px] font-semibold text-white/65">
                  <tr className="border-b border-white/[0.08]">
                    <th scope="col" className="px-2 py-3.5">No.</th>
                    <th scope="col" className="px-2 py-3.5">Nomor Perkara</th>
                    <th scope="col" className="px-2 py-3.5">Jenis Perkara</th>
                    <th scope="col" className="px-2 py-3.5">Klien</th>
                    <th scope="col" className="px-2 py-3.5">Pengadilan</th>
                    <th scope="col" className="px-2 py-3.5">Status</th>
                    <th scope="col" className="px-2 py-3.5">Agenda Terdekat</th>
                    <th scope="col" className="px-2 py-3.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {visibleCases.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center">
                        <Gavel className="mx-auto h-7 w-7 text-white/30" />
                        <p className="mt-3 text-sm font-semibold text-white">
                          {workspace.cases.length === 0 ? 'Belum ada perkara' : 'Perkara tidak ditemukan'}
                        </p>
                        <p className="mt-1 text-xs text-white/45">
                          {workspace.cases.length === 0
                            ? 'Tambahkan perkara pertama untuk mulai mengelola penanganan klien.'
                            : 'Coba ubah kata kunci atau filter yang dipilih.'}
                        </p>
                      </td>
                    </tr>
                  ) : visibleCases.map((caseItem, index) => {
                    const nextHearing = hearings
                      .filter((hearing) => hearing.caseId === caseItem.id && hearing.hearingDate.slice(0, 10) >= todayDate)
                      .sort((left, right) => left.hearingDate.localeCompare(right.hearingDate))[0];
                    const agendaDate = nextHearing?.hearingDate || caseItem.nextHearingDate;
                    const parsedAgendaDate = agendaDate
                      ? new Date(`${agendaDate.slice(0, 10)}T12:00:00`)
                      : null;
                    const agendaDateLabel = parsedAgendaDate && !Number.isNaN(parsedAgendaDate.getTime())
                      ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(parsedAgendaDate)
                      : agendaDate;
                    const statusTone = isCompletedCase(caseItem.status)
                      ? 'border-violet-400/20 bg-violet-500/15 text-violet-200'
                      : isWaitingCase(caseItem.status)
                        ? 'border-amber-400/20 bg-amber-500/15 text-amber-200'
                        : 'border-emerald-400/20 bg-emerald-500/15 text-emerald-200';
                    const categoryTone = /pidana/i.test(caseItem.category)
                      ? 'bg-[#9E1B1E]/35 text-rose-200'
                      : /perdata/i.test(caseItem.category)
                        ? 'bg-sky-500/15 text-sky-200'
                        : 'bg-violet-500/15 text-violet-200';
                    return (
                      <React.Fragment key={caseItem.id}>
                        <tr
                          id={`legal-case-${caseItem.id}`}
                          className={`scroll-mt-24 transition hover:bg-white/[0.035] ${index % 2 === 1 ? 'bg-white/[0.018]' : ''}`}
                        >
                          <td className="px-2 py-3.5 text-white/55">{(currentCasePage - 1) * casePageSize + index + 1}</td>
                          <td className="px-2 py-3.5 font-mono-code font-medium text-[#F0C978]">
                            <span className="block truncate" title={caseItem.caseNumber}>{caseItem.caseNumber}</span>
                          </td>
                          <td className="px-2 py-3.5">
                            <span className={`inline-flex max-w-[190px] rounded-md px-2.5 py-1 text-[10px] font-semibold ${categoryTone}`}>
                              <span className="truncate">{caseItem.category}</span>
                            </span>
                          </td>
                          <td className="px-2 py-3.5 font-medium text-white/85">
                            <span className="block truncate" title={caseItem.clientName}>{caseItem.clientName}</span>
                          </td>
                          <td className="px-2 py-3.5 text-white/70">
                            <span className="block truncate" title={caseItem.court}>{caseItem.court}</span>
                          </td>
                          <td className="px-2 py-3.5">
                            <select
                              aria-label={`Ubah status perkara ${caseItem.caseNumber}`}
                              value={caseItem.status}
                              onChange={(event) => void handleStatusChange(caseItem.id, event.target.value)}
                              className={`max-w-[180px] rounded-md border px-2.5 py-1.5 text-[10px] font-semibold outline-none transition focus:ring-2 focus:ring-[#E5BD69]/40 ${statusTone}`}
                            >
                              {CASE_STATUSES.map((item) => <option key={item} value={item} className="bg-[#0C1C30] text-white">{item}</option>)}
                            </select>
                          </td>
                          <td className="px-2 py-3.5">
                            {agendaDate ? (
                              <div className="flex items-start gap-2">
                                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#E5BD69]" />
                                <span>
                                  <span className="block max-w-[180px] truncate text-white/85">{nextHearing?.agenda || 'Agenda sidang'}</span>
                                  <span className="mt-0.5 block text-[10px] text-white/50">
                                    {agendaDateLabel}{nextHearing?.startTime ? `, ${nextHearing.startTime.slice(0, 5)} WIB` : ''}
                                  </span>
                                </span>
                              </div>
                            ) : <span className="text-white/35">Belum dijadwalkan</span>}
                          </td>
                          <td className="px-1 py-3.5">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                aria-label={`Lihat semua detail perkara ${caseItem.caseNumber}`}
                                title="Lihat detail"
                                onClick={() => {
                                  setCaseDetailTab('summary');
                                  setSelectedCaseId(caseItem.id);
                                }}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D4A039]/30 text-[#E5BD69] transition hover:bg-[#D4A039]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit perkara ${caseItem.caseNumber}`}
                                title="Edit perkara"
                                onClick={() => openEditCase(caseItem)}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#36B3E5]/30 text-[#72CEF2] transition hover:bg-[#36B3E5]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#72CEF2]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus perkara ${caseItem.caseNumber}`}
                                title="Hapus perkara"
                                onClick={() => {
                                  setDeleteCaseError('');
                                  setDeleteCaseTarget(caseItem);
                                }}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-rose-400/30 text-rose-300 transition hover:bg-rose-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex flex-col gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-white/60">
              Menampilkan {filteredCases.length === 0 ? 0 : (currentCasePage - 1) * casePageSize + 1}–{Math.min(currentCasePage * casePageSize, filteredCases.length)} dari {filteredCases.length} perkara
              {filteredCases.length !== workspace.cases.length ? ` (total ${workspace.cases.length})` : ''}
            </p>
            <nav aria-label="Halaman daftar perkara" className="flex items-center justify-end gap-1">
              <button
                type="button"
                aria-label="Halaman sebelumnya"
                disabled={currentCasePage <= 1}
                onClick={() => setCasePage((page) => Math.max(1, page - 1))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.14] text-white/70 transition hover:border-[#E5BD69]/60 hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {visiblePageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  aria-label={`Halaman ${pageNumber}`}
                  aria-current={pageNumber === currentCasePage ? 'page' : undefined}
                  onClick={() => setCasePage(pageNumber)}
                  className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] ${
                    pageNumber === currentCasePage
                      ? 'bg-gradient-to-br from-[#F0C978] to-[#D4A039] text-[#101A29]'
                      : 'border border-white/[0.14] bg-white/[0.03] text-white/70 hover:border-[#E5BD69]/60 hover:text-[#E5BD69]'
                  }`}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                aria-label="Halaman berikutnya"
                disabled={currentCasePage >= casePageCount}
                onClick={() => setCasePage((page) => Math.min(casePageCount, page + 1))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.14] text-white/70 transition hover:border-[#E5BD69]/60 hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          </div>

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
                    <h2 id="create-case-title" className="mt-1 font-serif-legal text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">{editingCaseId ? 'Edit Perkara' : 'Perkara Baru'}</h2>
                  </div>

                  <form onSubmit={handleSaveCase} className="mt-6">
                    <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                      <div>
                        <label htmlFor="case-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                          <FileText className="h-4 w-4 text-[#E5BD69]" /> Nomor Perkara / Reg
                        </label>
                        <input
                          id="case-number"
                          type="text"
                          required={Boolean(editingCaseId)}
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
                          {!LEGAL_CATEGORIES.includes(category) && <option value={category} className="bg-[#0C1C30]">{category}</option>}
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
                          {!CASE_STATUSES.includes(status) && <option value={status} className="bg-[#0C1C30]">{status}</option>}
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
                        {savingCase ? 'Menyimpan...' : editingCaseId ? 'Simpan Perubahan' : 'Simpan Perkara'}
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            </div>
          )}

          {deleteCaseTarget && (
            <div
              className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-sm"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget && !deletingCase) setDeleteCaseTarget(null);
              }}
            >
              <section
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-case-title"
                aria-describedby="delete-case-description"
                className="w-full max-w-md rounded-2xl border border-rose-400/30 bg-[#0C1C30] p-5 text-white shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                  <Trash2 className="h-5 w-5" />
                </span>
                <h2 id="delete-case-title" className="mt-4 font-serif-legal text-xl font-semibold">Hapus perkara?</h2>
                <p id="delete-case-description" className="mt-2 text-sm leading-6 text-white/65">
                  Perkara <strong className="text-white">{deleteCaseTarget.caseNumber}</strong> akan dihapus. Dokumen dan agenda sidang terkait tetap tersimpan, tetapi tautannya ke perkara ini akan dilepas. Catatan aktivitas juga tetap tersimpan.
                </p>
                {deleteCaseError && <p role="alert" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{deleteCaseError}</p>}
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={deletingCase}
                    onClick={() => setDeleteCaseTarget(null)}
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/[0.16] px-4 text-xs font-semibold text-white/75 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={deletingCase}
                    onClick={() => void handleDeleteCase()}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 text-xs font-bold text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" />
                    {deletingCase ? 'Menghapus...' : 'Hapus Perkara'}
                  </button>
                </div>
              </section>
            </div>
          )}
        </section>
        )
      )}

      {/* TAB 2: LEGAL DOCUMENT DRAFTING FORM */}
      {tab === 'drafts' && (
        <div className="grid min-w-0 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-12 flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0">
              <h2 className="font-serif-legal text-lg font-semibold text-white">Dokumen Hukum</h2>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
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
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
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
                Isi dari perkara &amp; format
              </button>
            </div>

            <div className="rounded-xl border border-[#D4A039]/25 bg-[#F7F1E3] px-3 py-2.5 text-[11px] leading-4 text-[#665126]">
              <strong>Pranala hukum:</strong> draf ini hanya titik awal. Konfirmasi fakta, permohonan, alat bukti, dasar hukum, dan kutipan sebelum diajukan; kotak [Wajib diverifikasi] tidak boleh dianggap sebagai kesimpulan hukum.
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

            {linkedCaseId && (() => {
              const selectedCase = workspace.cases.find((caseItem) => caseItem.id === linkedCaseId);
              return selectedCase ? (
                <div className="rounded-xl border border-[#D4A039]/35 bg-[#F7F1E3] px-3.5 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A6420]">Perkara terpilih</p>
                  <p className="mt-1 text-xs font-semibold text-[#0F1F38]">{selectedCase.caseNumber} · {selectedCase.clientName}</p>
                  <p className="mt-1 text-[11px] leading-4 text-slate-600">
                    Lawan: {selectedCase.opposingParty || '[Belum tersedia]'} · {selectedCase.category || 'Kategori belum diisi'} · {selectedCase.court || 'Pengadilan belum diisi'}
                  </p>
                </div>
              ) : null;
            })()}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Dasar Hukum / Pasal Acuan
              </label>
              <input
                type="text"
                value={legalBasis}
                onChange={(e) => setLegalBasis(e.target.value)}
                placeholder="[Wajib diverifikasi] Dasar hukum dan sumber yang telah diperiksa"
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
                placeholder="[Konfirmasi fakta]\n[Rumusan permohonan atau permintaan]\n[Daftar bukti]\n[Dasar hukum yang telah diverifikasi]"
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
                placeholder="[Konfirmasi bukti] 1. Perjanjian/akta/laporan; 2. Bukti tanggal dan asal dokumen..."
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

          <div className={`${showDraftComposer ? 'lg:col-span-7' : 'lg:col-span-12'} min-w-0 space-y-4`}>
            <div className="rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-3 sm:p-4">
              <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_minmax(150px,.75fr)_minmax(140px,.65fr)_minmax(140px,.65fr)]">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                  <input
                    type="search"
                    value={documentSearch}
                    onChange={(event) => setDocumentSearch(event.target.value)}
                    placeholder="Cari judul, nomor, perkara, berkas..."
                    className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#13263A] pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/35 focus:border-[#E5BD69]/70 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </label>
                <select
                  value={documentCaseFilter}
                  onChange={(event) => setDocumentCaseFilter(event.target.value)}
                  aria-label="Filter perkara"
                  className="h-10 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#13263A] px-3 text-xs text-white outline-none focus:border-[#E5BD69]/70"
                >
                  <option value="">Semua perkara</option>
                  {workspace.cases.map((caseItem) => (
                    <option key={caseItem.id} value={caseItem.id}>{caseItem.caseNumber} · {caseItem.clientName}</option>
                  ))}
                </select>
                <select
                  value={documentStatusFilter}
                  onChange={(event) => setDocumentStatusFilter(event.target.value)}
                  aria-label="Filter status review"
                  className="h-10 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#13263A] px-3 text-xs text-white outline-none focus:border-[#E5BD69]/70"
                >
                  <option value="">Semua status</option>
                  {['Draft', 'Menunggu Review', 'Disetujui', 'Revisi'].map((statusItem) => (
                    <option key={statusItem} value={statusItem}>{statusItem}</option>
                  ))}
                </select>
                <select
                  value={documentTypeFilter}
                  onChange={(event) => setDocumentTypeFilter(event.target.value)}
                  aria-label="Filter jenis dokumen"
                  className="h-10 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#13263A] px-3 text-xs text-white outline-none focus:border-[#E5BD69]/70"
                >
                  <option value="">Semua jenis</option>
                  {documentCaseTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/45">
                <span>{filteredDocuments.length} dari {workspace.drafts.length} dokumen</span>
                {(documentSearch || documentCaseFilter || documentStatusFilter || documentTypeFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentSearch('');
                      setDocumentCaseFilter('');
                      setDocumentStatusFilter('');
                      setDocumentTypeFilter('');
                    }}
                    className="font-semibold text-[#E5BD69] hover:text-[#F0C978]"
                  >
                    Reset filter
                  </button>
                )}
              </div>
            </div>

            {workspace.drafts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
                  <FolderOpen className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-white">Belum ada dokumen</h3>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-white/45">Unggah dokumen hukum atau susun draf untuk mulai mengisi ruang dokumen.</p>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
                <Search className="mx-auto h-6 w-6 text-white/35" />
                <h3 className="mt-4 text-sm font-semibold text-white">Tidak ada dokumen sesuai filter</h3>
                <p className="mt-1 text-xs text-white/45">Ubah kata pencarian atau reset filter untuk melihat dokumen lain.</p>
              </div>
            ) : filteredDocuments.map((d) => {
              const badgeColor =
                d.reviewStatus === 'Disetujui'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : d.reviewStatus === 'Menunggu Review'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : d.reviewStatus === 'Revisi'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';
              const linkedCase = workspace.cases.find((caseItem) => caseItem.id === d.caseId);

              return (
                <div
                  key={d.id}
                  className="min-w-0 rounded-2xl bg-white border border-[#E2DAC6] p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6420]">
                        {d.docType}
                      </span>
                      <h3 className="break-words font-serif-legal text-lg font-semibold text-[#0F1F38]">
                        {d.title}
                      </h3>
                      <p className="break-words text-[11px] text-slate-500">
                        Disusun oleh: {d.authorName} · Diperbarui {formatCaseDate(d.updatedAt)}
                      </p>
                    </div>
                    <span className={`shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeColor}`}>
                      {d.reviewStatus}
                    </span>
                  </div>

                  <div className="grid gap-2 rounded-xl border border-[#E9E2CF] bg-[#FAF8F3] px-3 py-2.5 sm:grid-cols-2">
                    <p className="text-[11px] text-slate-600">
                      <span className="font-semibold text-[#0F1F38]">Perkara:</span>{' '}
                      {linkedCase ? `${linkedCase.caseNumber} · ${linkedCase.clientName}` : 'Tidak ditautkan'}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      <span className="font-semibold text-[#0F1F38]">Akses:</span>{' '}
                      {d.accessLevel || 'Draf/Internal tim'}
                    </p>
                    {d.fileName && (
                      <p className="truncate text-[11px] text-slate-600 sm:col-span-2">
                        <span className="font-semibold text-[#0F1F38]">Berkas:</span> {d.fileName}
                        {d.fileSize != null ? ` · ${(d.fileSize / (1024 * 1024)).toFixed(1)} MB` : ''}
                      </p>
                    )}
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

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setInspectingDocument(d)}
                      className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#0F1F38]/15 px-3 text-[11px] font-semibold text-[#0F1F38] transition hover:bg-[#0F1F38]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Inspeksi dokumen
                    </button>
                  </div>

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
          className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-x-hidden overflow-y-auto bg-[#030A13]/80 p-3 backdrop-blur-md sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDocumentDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-document-title"
            aria-describedby="create-document-description"
            className="animate-password-card-in relative my-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[900px] overflow-x-hidden overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none sm:w-full sm:max-h-[calc(100dvh-2rem)]"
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

      {inspectingDocument && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInspectingDocument(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspect-document-title"
            className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[820px] overflow-y-auto rounded-[20px] border border-[#D4A039]/55 bg-[#0C1C30] shadow-[0_32px_100px_rgba(0,0,0,0.65)]"
          >
            <button
              type="button"
              aria-label="Tutup inspeksi dokumen"
              onClick={() => setInspectingDocument(null)}
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/65 transition hover:bg-white/[0.09] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="border-b border-white/[0.08] px-5 py-5 pr-14 sm:px-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5BD69]">{inspectingDocument.docType}</p>
              <h2 id="inspect-document-title" className="mt-1 font-serif-legal text-xl font-semibold text-white sm:text-2xl">{inspectingDocument.title}</h2>
              <p className="mt-1 text-xs text-white/50">Disusun oleh {inspectingDocument.authorName} · Diperbarui {formatCaseDate(inspectingDocument.updatedAt)}</p>
            </div>

            <div className="space-y-4 p-5 sm:p-7">
              {(() => {
                const caseItem = workspace.cases.find((item) => item.id === inspectingDocument.caseId);
                return (
                  <dl className="grid gap-3 rounded-xl border border-[#D4A039]/20 bg-white/[0.035] p-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-white/40">Perkara terkait</dt>
                      <dd className="mt-1 text-xs font-semibold text-white">{caseItem ? `${caseItem.caseNumber} · ${caseItem.clientName}` : 'Tidak ditautkan'}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-white/40">Status review</dt>
                      <dd className="mt-1 text-xs font-semibold text-white">{inspectingDocument.reviewStatus}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-white/40">Nomor dokumen</dt>
                      <dd className="mt-1 text-xs text-white/75">{inspectingDocument.documentNumber || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-white/40">Tanggal dokumen</dt>
                      <dd className="mt-1 text-xs text-white/75">{inspectingDocument.documentDate ? formatCaseDate(inspectingDocument.documentDate) : '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-white/40">Tingkat akses</dt>
                      <dd className="mt-1 text-xs text-white/75">{inspectingDocument.accessLevel || 'Draf / Internal tim'}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-white/40">Nama berkas</dt>
                      <dd className="mt-1 break-all text-xs text-white/75">{inspectingDocument.fileName || 'Draf digital tanpa lampiran'}{inspectingDocument.fileSize != null ? ` · ${(inspectingDocument.fileSize / (1024 * 1024)).toFixed(1)} MB` : ''}</dd>
                    </div>
                  </dl>
                );
              })()}

              {inspectingDocument.description && (
                <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Deskripsi / keterangan</h3>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#0F1F38]">{inspectingDocument.description}</p>
                </div>
              )}

              {inspectingDocument.legalBasis && (
                <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Dasar hukum / pasal acuan</h3>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#0F1F38]">{inspectingDocument.legalBasis}</p>
                </div>
              )}

              {inspectingDocument.evidenceList && (
                <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Alat bukti / lampiran</h3>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#0F1F38]">{inspectingDocument.evidenceList}</p>
                </div>
              )}

              {inspectingDocument.content && (
                <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Isi lengkap tersimpan</h3>
                  <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-5 text-[#0F1F38]">{inspectingDocument.content}</pre>
                </div>
              )}

              {inspectingDocument.headLawyerNote && (
                <div className="rounded-xl border border-[#D4A039]/40 bg-[#D4A039]/[0.07] p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#E5BD69]">Arahan Kepala Pengacara</h3>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/80">{inspectingDocument.headLawyerNote}</p>
                </div>
              )}

              {inspectingDocument.fileName && (
                <button
                  type="button"
                  disabled={downloadingDraftId === inspectingDocument.id}
                  onClick={() => void handleDownloadDocument(inspectingDocument)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D4A039]/45 px-4 text-xs font-semibold text-[#F0C978] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  {downloadingDraftId === inspectingDocument.id ? 'Mengunduh...' : 'Unduh lampiran'}
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: BILLABLE WORK LOG FORM */}
      {tab === 'logs' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#D4A039]/30 bg-[#FAF8F2] p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A27A2B]">Laporan Kinerja</p>
                <h2 className="mt-1 font-serif-legal text-xl font-semibold text-[#0F1F38]">Performa kerja hukum</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Periode terpilih: <span className="font-semibold text-slate-700">{formatCaseDate(reportStart)}—{formatCaseDate(reportEnd)}</span>
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                {isHead && (
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Cakupan
                    <select
                      value={reportScope}
                      onChange={(e) => setReportScope(e.target.value as 'workspace' | 'team')}
                      className="mt-1 block min-h-10 w-full rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40"
                    >
                      <option value="workspace">Ruang kerja aktif</option>
                      <option value="team">Seluruh tim</option>
                    </select>
                  </label>
                )}
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Dari
                  <input type="date" value={reportStart} max={reportEnd || undefined} onChange={(e) => setReportStart(e.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40" />
                </label>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Sampai
                  <input type="date" value={reportEnd} min={reportStart || undefined} onChange={(e) => setReportEnd(e.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40" />
                </label>
                <button type="button" onClick={exportVisibleReportCsv} disabled={(!!reportStart && !!reportEnd && reportStart > reportEnd) || (isHead && reportScope === 'team' && (teamReportLoading || !!teamReportError || !teamReport))} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D4A039]/50 bg-white px-3 text-xs font-bold text-[#0F1F38] transition hover:bg-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-50">
                  <Download className="h-4 w-4" /> Ekspor CSV
                </button>
              </div>
            </div>
            {reportStart && reportEnd && reportStart > reportEnd && (
              <p className="mt-3 text-xs font-semibold text-red-700">Tanggal mulai harus sebelum atau sama dengan tanggal selesai.</p>
            )}

            {isHead && reportScope === 'team' ? (
              teamReportLoading ? (
                <div className="mt-5 rounded-xl border border-[#E2DAC6] bg-white p-8 text-center text-sm text-slate-500">Memuat laporan agregat tim…</div>
              ) : teamReportError ? (
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertTriangle className="h-4 w-4 shrink-0" />{teamReportError}</div>
              ) : teamReport ? (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
                    {[
                      ['Perkara aktif', teamReport.totals.activeCases, 'Snapshot saat ini'],
                      ['Perkara selesai', teamReport.totals.completedCases, 'Snapshot saat ini'],
                      ['Dokumen diperbarui', teamReport.totals.documentCount, 'Dalam periode'],
                      ['Sidang dijadwalkan', teamReport.totals.hearingCount, 'Dalam periode'],
                    ].map(([label, value, period]) => (
                      <article key={String(label)} className="rounded-xl border border-[#E2DAC6] bg-white p-3">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{period}</p>
                        <p className="mt-1 font-serif-legal text-2xl font-semibold tabular-nums text-[#0F1F38]">{value}</p>
                        <p className="mt-1 text-[11px] text-slate-600">{label}</p>
                      </article>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      ['Log kerja', teamReport.totals.workLogCount],
                      ['Total jam', teamReport.totals.totalHours],
                      ['Jam billable', teamReport.totals.billableHours],
                      ['Jam internal', teamReport.totals.internalHours],
                    ].map(([label, value]) => (
                      <div key={String(label)} className="rounded-lg bg-[#0F1F38] px-3 py-3 text-white">
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-white/45">Dalam periode</p>
                        <p className="mt-1 text-[10px] text-white/55">{label}</p>
                        <p className="mt-1 text-lg font-semibold tabular-nums text-[#E5BD69]">{value}</p>
                      </div>
                    ))}
                  </div>
                  {teamReport.rows.length === 0 ? (
                    <div className="mt-5 rounded-xl border border-dashed border-[#D8D1BE] bg-white p-8 text-center text-sm text-slate-500">Tidak ada data ruang kerja pada laporan ini.</div>
                  ) : (
                    <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2DAC6] bg-white">
                      <table className="min-w-[760px] w-full text-left text-xs">
                        <thead className="border-b border-[#E2DAC6] bg-[#FCFBF7] text-[10px] uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-3 py-3">Advokat</th><th className="px-3 py-3 text-right">Aktif</th><th className="px-3 py-3 text-right">Selesai</th><th className="px-3 py-3 text-right">Dokumen</th><th className="px-3 py-3 text-right">Sidang</th><th className="px-3 py-3 text-right">Log</th><th className="px-3 py-3 text-right">Total Jam</th><th className="px-3 py-3 text-right">Billable</th><th className="px-3 py-3 text-right">Internal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0EAD9]">
                          {teamReport.rows.map((row) => (
                            <tr key={`${row.advocateName}-${row.advocateTitle}`} className="hover:bg-[#FCFBF8]">
                              <td className="px-3 py-3"><p className="font-semibold text-[#0F1F38]">{row.advocateName}</p><p className="mt-0.5 text-[10px] text-slate-400">{row.advocateTitle}</p></td>
                              <td className="px-3 py-3 text-right tabular-nums">{row.activeCases}</td><td className="px-3 py-3 text-right tabular-nums">{row.completedCases}</td><td className="px-3 py-3 text-right tabular-nums">{row.documentCount}</td><td className="px-3 py-3 text-right tabular-nums">{row.hearingCount}</td><td className="px-3 py-3 text-right tabular-nums">{row.workLogCount}</td><td className="px-3 py-3 text-right font-semibold tabular-nums">{row.totalHours}</td><td className="px-3 py-3 text-right tabular-nums">{row.billableHours}</td><td className="px-3 py-3 text-right tabular-nums">{row.internalHours}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : null
            ) : (
              <>
                <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
                  {[
                    ['Perkara aktif', activeWorkspaceCaseCount, 'Snapshot saat ini'],
                    ['Perkara selesai', completedCaseCount, 'Snapshot saat ini'],
                    ['Dokumen diperbarui', periodDocuments.length, 'Dalam periode'],
                    ['Sidang dijadwalkan', periodHearings.length, 'Dalam periode'],
                  ].map(([label, value, period]) => (
                    <article key={String(label)} className="rounded-xl border border-[#E2DAC6] bg-white p-3">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{period}</p>
                      <p className="mt-1 font-serif-legal text-2xl font-semibold tabular-nums text-[#0F1F38]">{value}</p>
                      <p className="mt-1 text-[11px] text-slate-600">{label}</p>
                    </article>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ['Jumlah log', periodWorkLogs.length],
                    ['Total jam', periodTotalHours],
                    ['Jam billable', periodBillableHours],
                    ['Jam internal', periodInternalHours],
                  ].map(([label, value]) => (
                    <div key={String(label)} className="rounded-lg bg-[#0F1F38] px-3 py-3 text-white">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-white/45">Dalam periode</p>
                      <p className="mt-1 text-[10px] text-white/55">{label}</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-[#E5BD69]">{value}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          {(!isHead || reportScope === 'workspace') && (
            <div className="grid gap-5 xl:grid-cols-12 items-start">
              <form onSubmit={handleCreateLog} className="xl:col-span-4 rounded-2xl bg-white border border-[#E2DAC6] p-5 space-y-4 shadow-xs">
                <div>
                  <h2 className="font-serif-legal text-xl font-semibold text-[#0F1F38]">Form Log Aktivitas &amp; Jam Kerja</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Catat durasi penanganan perkara dan jam tagihan klien.</p>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">Nomor Perkara Terkait</label>
                  <input type="text" value={logCaseNum} onChange={(e) => setLogCaseNum(e.target.value)} placeholder="cth: 142/Pid.B/2026" className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">Durasi (Jam)</label>
                    <input type="number" step="0.5" min="0.5" value={logHours} onChange={(e) => setLogHours(e.target.value)} className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none" />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"><input type="checkbox" checked={logBillable} onChange={(e) => setLogBillable(e.target.checked)} className="accent-[#0F1F38]" />Billable Klien</label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">Uraian Pekerjaan *</label>
                  <textarea rows={3} required value={logActivity} onChange={(e) => setLogActivity(e.target.value)} placeholder="cth: Menghadiri sidang pembuktian saksi..." className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none" />
                </div>
                <button type="submit" disabled={savingLog} className="w-full rounded-xl bg-[#0F1F38] hover:bg-[#19325A] text-white py-2.5 text-xs font-semibold cursor-pointer disabled:cursor-wait disabled:opacity-60">{savingLog ? 'Menyimpan...' : 'Catat Aktivitas Kerja'}</button>
              </form>

              <div className="xl:col-span-8 space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <select value={reportCaseFilter} onChange={(e) => setReportCaseFilter(e.target.value)} className="min-h-10 rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-slate-700">
                    <option value="">Semua nomor perkara</option>
                    {reportCaseOptions.map((caseNumber) => <option key={caseNumber} value={caseNumber}>{caseNumber}</option>)}
                  </select>
                  <select value={reportAuthorFilter} onChange={(e) => setReportAuthorFilter(e.target.value)} className="min-h-10 rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-slate-700">
                    <option value="">Semua penulis log</option>
                    {reportAuthorOptions.map((author) => <option key={author} value={author}>{author}</option>)}
                  </select>
                </div>
                <div className="rounded-2xl bg-white border border-[#E2DAC6] overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="min-w-[620px] w-full text-left text-xs">
                      <thead className="bg-[#FAF8F2] border-b border-[#E2DAC6] text-slate-600 uppercase text-[11px]">
                        <tr><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Perkara</th><th className="px-4 py-3">Uraian Aktivitas</th><th className="px-4 py-3 text-right">Durasi</th></tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EAD9]">
                        {filteredPeriodWorkLogs.length === 0 ? (
                          <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">{periodWorkLogs.length === 0 ? 'Tidak ada catatan aktivitas pada periode ini.' : 'Tidak ada aktivitas yang cocok dengan filter.'}</td></tr>
                        ) : filteredPeriodWorkLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[#FCFBF8]">
                            <td className="px-4 py-3 font-mono-code whitespace-nowrap text-slate-600">{log.date}</td>
                            <td className="px-4 py-3 font-mono-code text-[#0F1F38]">{log.caseNumber}</td>
                            <td className="px-4 py-3 text-slate-700"><div>{log.activity}</div><div className="text-[11px] text-slate-400 mt-0.5">{log.authorName} • {log.billable ? 'Billable' : 'Internal'}</div></td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0F1F38] whitespace-nowrap">{log.hours} jam</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E2DAC6] bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dokumen diperbarui</p>
                    {periodDocuments.length === 0 ? <p className="mt-2 text-xs text-slate-500">Tidak ada pembaruan dokumen.</p> : (
                      <ul className="mt-2 space-y-2">{periodDocuments.slice(0, 5).map((draft) => <li key={draft.id} className="flex justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-700">{draft.title}</span><span className="shrink-0 text-slate-400">{draft.updatedAt.slice(0, 10)}</span></li>)}</ul>
                    )}
                  </div>
                  <div className="rounded-xl border border-[#E2DAC6] bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sidang dijadwalkan</p>
                    {periodHearings.length === 0 ? <p className="mt-2 text-xs text-slate-500">Tidak ada sidang dijadwalkan.</p> : (
                      <ul className="mt-2 space-y-2">{periodHearings.slice(0, 5).map((hearing) => <li key={hearing.id} className="flex justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-700">{hearing.agenda}</span><span className="shrink-0 text-slate-400">{hearing.hearingDate}</span></li>)}</ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
};
