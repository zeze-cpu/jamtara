import type {
  HeadOverview,
  ArchiveOverview,
  CourtHearing,
  LegalCase,
  LegalDraft,
  LawyerRoomSummary,
  MeetingInviteCandidate,
  MeetingParticipant,
  MeetingRoomMeta,
  OfficeNotification,
  PaginationMeta,
  RoomWorkspace,
  TeamPerformanceReport,
  UserProfile,
  WorkLog,
} from '../types/office';

async function request<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 15000
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  try {
    const res = await fetch(path, {
      ...options,
      headers,
      credentials: 'include',
      signal: controller.signal,
    });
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
      throw new Error('Server tidak merespons dalam 15 detik. Periksa layanan API dan MySQL, lalu coba lagi.', { cause: err });
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

const pageQuery = (page?: number, pageSize?: number) => {
  const params = new URLSearchParams();
  if (page) params.set('page', String(page));
  if (pageSize) params.set('pageSize', String(pageSize));
  const query = params.toString();
  return query ? `?${query}` : '';
};

export const api = {
  login(username: string, password: string, remember = true) {
    return request<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, remember }),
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
  getWorkspace(roomId: string, page?: number, pageSize?: number) {
    return request<{ workspace: RoomWorkspace }>(
      `/api/rooms/${encodeURIComponent(roomId)}/workspace${pageQuery(page, pageSize)}`
    );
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
    const response = await fetch(`/api/drafts/${draftId}/file`, {
      credentials: 'include',
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Unduhan gagal (${response.status}).`);
    }
    return response.blob();
  },
  getDraft(draftId: string) {
    return request<{ draft: LegalDraft }>(`/api/drafts/${encodeURIComponent(draftId)}`);
  },
  deleteDraft(draftId: string) {
    return request<{ ok: boolean; removedFile: boolean }>(
      `/api/drafts/${encodeURIComponent(draftId)}`,
      { method: 'DELETE' }
    );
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
  getHeadOverview(page?: number, pageSize?: number) {
    return request<{ overview: HeadOverview }>(`/api/head/overview${pageQuery(page, pageSize)}`);
  },
  getArchive(page?: number, pageSize?: number) {
    return request<{ archive: ArchiveOverview }>(`/api/head/archive${pageQuery(page, pageSize)}`);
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
  getNotifications(page?: number, pageSize?: number) {
    return request<{ notifications: OfficeNotification[]; pagination: PaginationMeta }>(
      `/api/notifications${pageQuery(page, pageSize)}`
    );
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
  getMeeting(meetingId: string) {
    return request<{ meeting: MeetingRoomMeta }>(`/api/meetings/${encodeURIComponent(meetingId)}`);
  },
  getMeetingParticipants(meetingId: string) {
    return request<{ participants: MeetingParticipant[] }>(
      `/api/meetings/${encodeURIComponent(meetingId)}/participants`
    );
  },
  getMeetingInviteCandidates(meetingId: string) {
    return request<{ candidates: MeetingInviteCandidate[] }>(
      `/api/meetings/${encodeURIComponent(meetingId)}/invite-candidates`
    );
  },
  inviteMeetingParticipant(meetingId: string, userId: string) {
    return request<{ ok: boolean }>(
      `/api/meetings/${encodeURIComponent(meetingId)}/participants`,
      { method: 'POST', body: JSON.stringify({ userId }) }
    );
  },
  removeMeetingParticipant(meetingId: string, userId: string) {
    return request<{ ok: boolean }>(
      `/api/meetings/${encodeURIComponent(meetingId)}/participants/${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    );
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
