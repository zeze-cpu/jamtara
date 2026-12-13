import type {
  HeadOverview,
  ArchiveOverview,
  CourtHearing,
  LegalCase,
  LegalDraft,
  LawyerRoomSummary,
  MeetingRoomMeta,
  OfficeNotification,
  RoomWorkspace,
  TeamPerformanceReport,
  UserProfile,
  WorkLog,
} from '../types/office';

const TOKEN_KEY = 'jamtara_office_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null, remember = true) {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (token) {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 15000
): Promise<T> {
  const token = getStoredToken();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch(path, { ...options, headers, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.error) throw new Error(data.error);
      if (res.status >= 500) {
        throw new Error('Server API atau database sedang tidak tersedia. Pastikan MySQL XAMPP aktif, lalu mulai ulang server.');
      }
      throw new Error(`Permintaan gagal (${res.status})`);
    }
    return data as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Server tidak merespons dalam 15 detik. Periksa layanan API dan MySQL, lalu coba lagi.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const api = {
  login(username: string, password: string) {
    return request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  me() {
    return request<{ user: UserProfile }>('/api/auth/me');
  },
  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  changeAccountPassword(currentPassword: string, newPassword: string) {
    return request<{ ok: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  getRooms() {
    return request<{ rooms: LawyerRoomSummary[] }>('/api/rooms');
  },
  enterRoom(roomId: string, password?: string) {
    return request<{
      granted: boolean;
      accessMode: 'BYPASS_KEPALA_PENGACARA' | 'PASSWORD_VERIFIED';
      message: string;
      workspace: RoomWorkspace;
    }>(`/api/rooms/${roomId}/enter`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },
  getWorkspace(roomId: string) {
    return request<{ workspace: RoomWorkspace }>(`/api/rooms/${roomId}/workspace`);
  },
  changeRoomPassword(roomId: string, currentPassword: string, newPassword: string) {
    return request<{ ok: boolean; message: string }>(`/api/rooms/${roomId}/change-password`, {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  createCase(roomId: string, payload: Partial<LegalCase>) {
    return request<{ caseItem: LegalCase }>(`/api/rooms/${roomId}/cases`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateCaseStatus(caseId: string, status: string) {
    return request<{ caseItem: LegalCase }>(`/api/cases/${caseId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  updateCase(caseId: string, payload: Partial<LegalCase>) {
    return request<{ caseItem: LegalCase }>(`/api/cases/${encodeURIComponent(caseId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  deleteCase(caseId: string) {
    return request<{ ok: boolean }>(`/api/cases/${encodeURIComponent(caseId)}`, {
      method: 'DELETE',
    });
  },
  createDraft(
    roomId: string,
    payload: Partial<LegalDraft> & { submitForReview?: boolean }
  ) {
    return request<{ draft: LegalDraft }>(`/api/rooms/${roomId}/drafts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  createUploadedDocument(
    roomId: string,
    payload: {
      caseId: string;
      title: string;
      docType: string;
      documentNumber: string;
      documentDate: string;
      accessLevel: string;
      description: string;
      fileName: string;
    },
    file: File
  ) {
    return request<{ draft: LegalDraft }>(`/api/rooms/${roomId}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Document-Metadata': encodeURIComponent(JSON.stringify(payload)),
      },
      body: file,
    }, 120000);
  },
  async downloadDraftFile(draftId: string) {
    const token = getStoredToken();
    const response = await fetch(`/api/drafts/${draftId}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Unduhan gagal (${response.status}).`);
    }
    return response.blob();
  },
  reviewDraft(draftId: string, reviewStatus: LegalDraft['reviewStatus'], headLawyerNote: string) {
    return request<{ draft: LegalDraft }>(`/api/drafts/${draftId}/review`, {
      method: 'POST',
      body: JSON.stringify({ reviewStatus, headLawyerNote }),
    });
  },
  createWorkLog(roomId: string, payload: Partial<WorkLog>) {
    return request<{ log: WorkLog }>(`/api/rooms/${roomId}/logs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  createCourtHearing(roomId: string, payload: Partial<CourtHearing>) {
    return request<{ hearing: CourtHearing }>(`/api/rooms/${roomId}/hearings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateCourtHearing(roomId: string, hearingId: string, payload: Partial<CourtHearing>) {
    return request<{ hearing: CourtHearing }>(`/api/rooms/${roomId}/hearings/${encodeURIComponent(hearingId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  deleteCourtHearing(roomId: string, hearingId: string) {
    return request<{ ok: boolean }>(`/api/rooms/${roomId}/hearings/${encodeURIComponent(hearingId)}`, {
      method: 'DELETE',
    });
  },
  getHeadOverview() {
    return request<{ overview: HeadOverview }>('/api/head/overview');
  },
  getArchive() {
    return request<{ archive: ArchiveOverview }>('/api/head/archive');
  },
  archiveDraft(draftId: string) {
    return request<{ ok: boolean }>(`/api/drafts/${encodeURIComponent(draftId)}/archive`, {
      method: 'POST',
    });
  },
  restoreDraft(draftId: string) {
    return request<{ ok: boolean }>(`/api/drafts/${encodeURIComponent(draftId)}/restore`, {
      method: 'POST',
    });
  },
  getTeamPerformanceReport(start: string, end: string) {
    const params = new URLSearchParams({ start, end });
    return request<{ report: TeamPerformanceReport }>(`/api/head/performance-report?${params.toString()}`);
  },
  getNotifications() {
    return request<{ notifications: OfficeNotification[] }>('/api/notifications');
  },
  markNotificationRead(notificationId: string) {
    return request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(notificationId)}/read`, { method: 'PATCH' });
  },
  markAllNotificationsRead() {
    return request<{ updated: number }>('/api/notifications/read-all', { method: 'PATCH' });
  },
  getMeetings() {
    return request<{ meetings: MeetingRoomMeta[] }>('/api/meetings');
  },
  getIceServers() {
    return request<{ iceServers: RTCIceServer[]; turnAvailable: boolean }>('/api/meetings/ice-servers');
  },
  createMeeting(payload: { id?: string; title: string; category?: string; isConfidential?: boolean }) {
    return request<{ meeting: MeetingRoomMeta }>('/api/meetings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deleteMeeting(meetingId: string) {
    return request<{ ok: boolean }>(`/api/meetings/${encodeURIComponent(meetingId)}`, {
      method: 'DELETE',
    });
  },
};
