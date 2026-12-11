import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import {
  CASE_STATUSES,
  DOC_TYPES,
  DRAFT_TEMPLATES,
  LEGAL_CATEGORIES,
} from '../data/legalTemplates';
import type { LegalCase, LegalDraft, RoomWorkspace, TeamPerformanceReport, UserProfile } from '../types/office';
import { escapeCsvCell, isCompletedCase, isWaitingCase } from './lawyer-workspace/helpers';
import { ChangePasswordModal } from './ChangePasswordModal';
import { WorkspaceOverview } from './lawyer-workspace/WorkspaceOverview';
import { CaseFormModal } from './lawyer-workspace/CaseFormModal';
import { DeleteCaseModal } from './lawyer-workspace/DeleteCaseModal';
import { CaseDetailView } from './lawyer-workspace/CaseDetailView';
import { CaseListView } from './lawyer-workspace/CaseListView';
import { DraftsTab } from './lawyer-workspace/DraftsTab';
import { HearingsTab } from './lawyer-workspace/HearingsTab';
import { HearingFormModal } from './lawyer-workspace/HearingFormModal';
import { DocumentUploadModal } from './lawyer-workspace/DocumentUploadModal';
import { DocumentInspectModal } from './lawyer-workspace/DocumentInspectModal';
import { LogsTab } from './lawyer-workspace/LogsTab';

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

  const resetCaseForm = useCallback(() => {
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
  }, []);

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

  const closeCaseDialog = useCallback(() => {
    if (savingCase) return;
    setCreateCaseOpen(false);
    resetCaseForm();
  }, [savingCase, resetCaseForm]);

  useEffect(() => {
    if (!createCaseOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCaseDialog();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [createCaseOpen, closeCaseDialog]);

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

  const resetDocumentForm = useCallback(() => {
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
  }, []);

  const closeDocumentDialog = useCallback(() => {
    if (savingDocument) return;
    setDocumentFormOpen(false);
    resetDocumentForm();
  }, [savingDocument, resetDocumentForm]);

  useEffect(() => {
    if (!documentFormOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDocumentDialog();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [documentFormOpen, closeDocumentDialog]);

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

  const handleArchiveDraft = async (draftId: string) => {
    try {
      await api.archiveDraft(draftId);
      await onRefresh();
      notify('Dokumen selesai dipindahkan ke arsip.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Dokumen gagal diarsipkan.');
    }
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

  const resetHearingForm = useCallback(() => {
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
  }, []);

  const closeHearingDialog = useCallback(() => {
    if (savingHearing) return;
    setHearingFormOpen(false);
    resetHearingForm();
  }, [savingHearing, resetHearingForm]);

  useEffect(() => {
    if (!hearingFormOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeHearingDialog();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [hearingFormOpen, closeHearingDialog]);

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

  const closePasswordDialog = useCallback(() => {
    if (savingPassword) return;
    setCurrentRoomPass('');
    setNewRoomPass('');
    setConfirmRoomPass('');
    setPasswordError('');
    setPasswordVisibility({ current: false, new: false, confirm: false });
    onPassBoxChange(false);
  }, [savingPassword, onPassBoxChange]);

  useEffect(() => {
    if (!showPassBox) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePasswordDialog();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showPassBox, closePasswordDialog]);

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
        <WorkspaceOverview
          workspace={workspace}
          isHead={isHead}
          upcomingHearings={upcomingHearings}
          onOpenCases={() => openTab('cases')}
          onOpenDrafts={() => openTab('drafts')}
          onOpenHearings={() => openTab('hearings')}
          onOpenMeeting={onOpenMeeting}
          onCreateCase={() => {
            openTab('cases');
            resetCaseForm();
            setCreateCaseOpen(true);
          }}
        />
      )}

      {showPassBox && (
        <ChangePasswordModal
          roomNumber={workspace.room.roomNumber}
          currentRoomPass={currentRoomPass}
          setCurrentRoomPass={setCurrentRoomPass}
          newRoomPass={newRoomPass}
          setNewRoomPass={setNewRoomPass}
          confirmRoomPass={confirmRoomPass}
          setConfirmRoomPass={setConfirmRoomPass}
          passwordVisibility={passwordVisibility}
          setPasswordVisibility={setPasswordVisibility}
          passwordRequirements={passwordRequirements}
          passwordStrength={passwordStrength}
          passwordStrengthLabel={passwordStrengthLabel}
          passwordStrengthColor={passwordStrengthColor}
          passwordError={passwordError}
          savingPassword={savingPassword}
          onClose={closePasswordDialog}
          onSubmit={handleChangePassword}
        />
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
          <CaseDetailView
            caseItem={selectedCase}
            activeTab={caseDetailTab}
            hearings={selectedCaseHearings}
            drafts={selectedCaseDrafts}
            workLogs={selectedCaseWorkLogs}
            contributors={selectedCaseContributors}
            upcomingHearings={upcomingCaseHearings}
            historyEntries={caseHistoryEntries}
            onBack={() => setSelectedCaseId(null)}
            onSelectTab={setCaseDetailTab}
          />
        ) : (
        <CaseListView
          workspace={workspace}
          hearings={hearings}
          todayDate={todayDate}
          inProgressCaseCount={inProgressCaseCount}
          waitingCaseCount={waitingCaseCount}
          completedCaseCount={completedCaseCount}
          caseSearch={caseSearch}
          setCaseSearch={setCaseSearch}
          caseCategoryFilter={caseCategoryFilter}
          setCaseCategoryFilter={setCaseCategoryFilter}
          caseStatusFilter={caseStatusFilter}
          setCaseStatusFilter={setCaseStatusFilter}
          caseCourtFilter={caseCourtFilter}
          setCaseCourtFilter={setCaseCourtFilter}
          setCasePage={setCasePage}
          caseCategories={caseCategories}
          caseCourts={caseCourts}
          filteredCases={filteredCases}
          visibleCases={visibleCases}
          currentCasePage={currentCasePage}
          casePageCount={casePageCount}
          casePageSize={casePageSize}
          visiblePageNumbers={visiblePageNumbers}
          refreshingCases={refreshingCases}
          onCreateCase={() => {
            resetCaseForm();
            setCreateCaseOpen(true);
          }}
          onRefreshCases={() => void refreshCases()}
          onStatusChange={(caseId, nextStatus) => void handleStatusChange(caseId, nextStatus)}
          onOpenDetail={(caseId) => {
            setCaseDetailTab('summary');
            setSelectedCaseId(caseId);
          }}
          onEditCase={openEditCase}
          onDeleteCase={(caseItem) => {
            setDeleteCaseError('');
            setDeleteCaseTarget(caseItem);
          }}
          createCaseDialog={createCaseOpen && (
            <CaseFormModal
              roomNumber={workspace.room.roomNumber}
              ownerLabel={`${workspace.room.ownerName}${workspace.room.ownerTitle ? ` · ${workspace.room.ownerTitle}` : ''}`}
              editingCaseId={editingCaseId}
              caseNumber={caseNumber}
              setCaseNumber={setCaseNumber}
              clientName={clientName}
              setClientName={setClientName}
              opposingParty={opposingParty}
              setOpposingParty={setOpposingParty}
              category={category}
              setCategory={setCategory}
              court={court}
              setCourt={setCourt}
              status={status}
              setStatus={setStatus}
              nextHearingDate={nextHearingDate}
              setNextHearingDate={setNextHearingDate}
              disputeValue={disputeValue}
              setDisputeValue={setDisputeValue}
              summary={summary}
              setSummary={setSummary}
              savingCase={savingCase}
              caseError={caseError}
              onClose={closeCaseDialog}
              onSubmit={handleSaveCase}
            />
          )}
          deleteCaseDialog={deleteCaseTarget && (
            <DeleteCaseModal
              target={deleteCaseTarget}
              deleting={deletingCase}
              error={deleteCaseError}
              onClose={() => setDeleteCaseTarget(null)}
              onConfirm={() => void handleDeleteCase()}
            />
          )}
        />
        )
      )}

      {/* TAB 2: LEGAL DOCUMENT DRAFTING FORM */}
      {tab === 'drafts' && (
        <DraftsTab
          workspace={workspace}
          isHead={isHead}
          showDraftComposer={showDraftComposer}
          setShowDraftComposer={setShowDraftComposer}
          draftTitle={draftTitle}
          setDraftTitle={setDraftTitle}
          docType={docType}
          setDocType={setDocType}
          linkedCaseId={linkedCaseId}
          setLinkedCaseId={setLinkedCaseId}
          legalBasis={legalBasis}
          setLegalBasis={setLegalBasis}
          draftContent={draftContent}
          setDraftContent={setDraftContent}
          evidenceList={evidenceList}
          setEvidenceList={setEvidenceList}
          submitForReview={submitForReview}
          setSubmitForReview={setSubmitForReview}
          savingDraft={savingDraft}
          documentSearch={documentSearch}
          setDocumentSearch={setDocumentSearch}
          documentCaseFilter={documentCaseFilter}
          setDocumentCaseFilter={setDocumentCaseFilter}
          documentStatusFilter={documentStatusFilter}
          setDocumentStatusFilter={setDocumentStatusFilter}
          documentTypeFilter={documentTypeFilter}
          setDocumentTypeFilter={setDocumentTypeFilter}
          documentCaseTypes={documentCaseTypes}
          filteredDocuments={filteredDocuments}
          downloadingDraftId={downloadingDraftId}
          reviewNotes={reviewNotes}
          setReviewNotes={setReviewNotes}
          onApplyTemplate={handleApplyTemplate}
          onCreateDraft={handleCreateDraft}
          onDownloadDocument={(draft) => void handleDownloadDocument(draft)}
          onReviewDraft={(draftId, reviewStatus) => void handleReviewDraft(draftId, reviewStatus)}
          onArchiveDraft={(draftId) => void handleArchiveDraft(draftId)}
          onOpenUpload={() => {
            resetDocumentForm();
            setDocumentFormOpen(true);
          }}
          onInspectDocument={setInspectingDocument}
        />
      )}

      {tab === 'hearings' && (
        <HearingsTab
          workspace={workspace}
          hearings={hearings}
          onCreateHearing={() => {
            resetHearingForm();
            setHearingFormOpen(true);
          }}
        />
      )}

      {hearingFormOpen && (
        <HearingFormModal
          workspace={workspace}
          hearingCaseId={hearingCaseId}
          setHearingCaseId={setHearingCaseId}
          hearingCaseNumber={hearingCaseNumber}
          setHearingCaseNumber={setHearingCaseNumber}
          hearingCourt={hearingCourt}
          setHearingCourt={setHearingCourt}
          hearingCourtroom={hearingCourtroom}
          setHearingCourtroom={setHearingCourtroom}
          hearingAgenda={hearingAgenda}
          setHearingAgenda={setHearingAgenda}
          hearingJudge={hearingJudge}
          setHearingJudge={setHearingJudge}
          hearingDate={hearingDate}
          setHearingDate={setHearingDate}
          hearingStartTime={hearingStartTime}
          setHearingStartTime={setHearingStartTime}
          hearingEndTime={hearingEndTime}
          setHearingEndTime={setHearingEndTime}
          hearingAttendees={hearingAttendees}
          setHearingAttendees={setHearingAttendees}
          hearingNotes={hearingNotes}
          setHearingNotes={setHearingNotes}
          hearingError={hearingError}
          savingHearing={savingHearing}
          onClose={closeHearingDialog}
          onSubmit={handleCreateHearing}
        />
      )}

      {documentFormOpen && (
        <DocumentUploadModal
          workspace={workspace}
          isHead={isHead}
          documentCaseId={documentCaseId}
          setDocumentCaseId={setDocumentCaseId}
          documentNumber={documentNumber}
          setDocumentNumber={setDocumentNumber}
          documentType={documentType}
          setDocumentType={setDocumentType}
          documentDate={documentDate}
          setDocumentDate={setDocumentDate}
          documentTitle={documentTitle}
          setDocumentTitle={setDocumentTitle}
          documentAccessLevel={documentAccessLevel}
          setDocumentAccessLevel={setDocumentAccessLevel}
          documentDescription={documentDescription}
          setDocumentDescription={setDocumentDescription}
          documentFile={documentFile}
          setDocumentFile={setDocumentFile}
          documentFileInput={documentFileInput}
          documentError={documentError}
          savingDocument={savingDocument}
          onClose={closeDocumentDialog}
          onSubmit={handleCreateDocument}
        />
      )}

      {inspectingDocument && (
        <DocumentInspectModal
          workspace={workspace}
          doc={inspectingDocument}
          downloadingDraftId={downloadingDraftId}
          onClose={() => setInspectingDocument(null)}
          onDownload={(draft) => void handleDownloadDocument(draft)}
        />
      )}

      {/* TAB 3: BILLABLE WORK LOG FORM */}
      {tab === 'logs' && (
        <LogsTab
          isHead={isHead}
          reportStart={reportStart}
          setReportStart={setReportStart}
          reportEnd={reportEnd}
          setReportEnd={setReportEnd}
          reportScope={reportScope}
          setReportScope={setReportScope}
          reportCaseFilter={reportCaseFilter}
          setReportCaseFilter={setReportCaseFilter}
          reportAuthorFilter={reportAuthorFilter}
          setReportAuthorFilter={setReportAuthorFilter}
          reportCaseOptions={reportCaseOptions}
          reportAuthorOptions={reportAuthorOptions}
          teamReport={teamReport}
          teamReportLoading={teamReportLoading}
          teamReportError={teamReportError}
          activeWorkspaceCaseCount={activeWorkspaceCaseCount}
          completedCaseCount={completedCaseCount}
          periodDocuments={periodDocuments}
          periodHearings={periodHearings}
          periodWorkLogs={periodWorkLogs}
          periodTotalHours={periodTotalHours}
          periodBillableHours={periodBillableHours}
          periodInternalHours={periodInternalHours}
          filteredPeriodWorkLogs={filteredPeriodWorkLogs}
          logCaseNum={logCaseNum}
          setLogCaseNum={setLogCaseNum}
          logHours={logHours}
          setLogHours={setLogHours}
          logBillable={logBillable}
          setLogBillable={setLogBillable}
          logActivity={logActivity}
          setLogActivity={setLogActivity}
          savingLog={savingLog}
          onExportCsv={exportVisibleReportCsv}
          onCreateLog={handleCreateLog}
        />
      )}
        </>
      )}
    </div>
  );
};
