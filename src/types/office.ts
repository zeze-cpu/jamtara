export type UserRole = 'KEPALA_PENGACARA' | 'PENGACARA';

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  title: string;
  nia: string;
  division: string;
  roomId: string | null;
  avatarColor: string;
}

export interface LawyerRoomSummary {
  id: string;
  roomNumber: string;
  name: string;
  division: string;
  description: string;
  ownerId: string;
  ownerName: string;
  ownerTitle: string;
  ownerNia: string;
  ownerAvatarColor: string;
  caseCount: number;
  draftCount: number;
  pendingReviewCount: number;
  totalBillableHours: number;
  isUnlocked: boolean;
  requiresPassword: boolean;
  canBypassWithoutPassword: boolean;
}

export interface LegalCase {
  id: string;
  roomId: string;
  caseNumber: string;
  clientName: string;
  opposingParty: string;
  category: string;
  court: string;
  status: string;
  nextHearingDate: string;
  disputeValue: string;
  summary: string;
  teamMembers: string[];
  createdAt: string;
  updatedBy: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total?: number;
  totalPages?: number;
  hasMore?: boolean | Record<string, boolean>;
}

export interface LegalDraft {
  id: string;
  roomId: string;
  caseId: string | null;
  title: string;
  docType: string;
  legalBasis: string;
  content: string;
  evidenceList: string;
  reviewStatus: 'Draft' | 'Menunggu Review' | 'Disetujui' | 'Revisi';
  headLawyerNote: string;
  authorName: string;
  updatedAt: string;
  documentNumber?: string;
  documentDate?: string;
  accessLevel?: string;
  description?: string;
  fileName?: string;
  fileSize?: number;
  archivedAt?: string;
}

export interface ArchivedDocument {
  id: string;
  roomId: string;
  roomName: string;
  roomNumber: string;
  caseId: string | null;
  caseNumber: string;
  clientName: string;
  title: string;
  docType: string;
  reviewStatus: LegalDraft['reviewStatus'];
  authorName: string;
  archivedAt: string;
  documentNumber?: string;
  documentDate?: string;
  description?: string;
  fileName?: string;
  fileSize?: number;
  content?: string;
  legalBasis?: string;
}

export interface ArchiveOverview {
  documents: ArchivedDocument[];
  totalArchived: number;
  availableForReview: number;
  activeDocuments: number;
  storageBytes: number;
  pagination?: PaginationMeta;
}

export interface WorkLog {
  id: string;
  roomId: string;
  caseNumber: string;
  activity: string;
  hours: number;
  billable: boolean;
  authorName: string;
  date: string;
}

export interface CourtHearing {
  id: string;
  roomId: string;
  caseId: string;
  caseNumber: string;
  court: string;
  courtroom: string;
  agenda: string;
  judge: string;
  hearingDate: string;
  startTime: string;
  endTime: string;
  attendees: string[];
  notes: string;
  createdBy: string;
  createdAt: string;
}

export interface RoomWorkspace {
  room: {
    id: string;
    roomNumber: string;
    name: string;
    division: string;
    description: string;
    ownerId: string;
    ownerName: string;
    ownerTitle: string;
    ownerNia: string;
  };
  accessMode: 'BYPASS_KEPALA_PENGACARA' | 'PASSWORD_VERIFIED';
  cases: LegalCase[];
  drafts: LegalDraft[];
  workLogs: WorkLog[];
  hearings?: CourtHearing[];
  pagination?: PaginationMeta;
}

export interface HeadOverview {
  totalCases: number;
  totalDrafts: number;
  pendingReviewCount: number;
  rooms: Array<{
    id: string;
    roomNumber: string;
    name: string;
    division: string;
    ownerName: string;
    ownerTitle: string;
    caseCount: number;
    draftCount: number;
    pendingReviewCount: number;
    totalBillableHours: number;
  }>;
  pendingDrafts: Array<
    LegalDraft & {
      roomName: string;
      roomNumber: string;
      caseNumber?: string;
      clientName?: string;
      documentNumber?: string;
      description?: string;
      fileName?: string;
      fileSize?: number;
    }
  >;
  pagination?: PaginationMeta;
}

export interface TeamPerformanceReport {
  period: {
    start: string;
    end: string;
  };
  rows: Array<{
    advocateName: string;
    advocateTitle: string;
    activeCases: number;
    completedCases: number;
    documentCount: number;
    hearingCount: number;
    workLogCount: number;
    totalHours: number;
    billableHours: number;
    internalHours: number;
  }>;
  totals: {
    activeCases: number;
    completedCases: number;
    documentCount: number;
    hearingCount: number;
    workLogCount: number;
    totalHours: number;
    billableHours: number;
    internalHours: number;
  };
}

export interface MeetingRoomMeta {
  id: string;
  title: string;
  hostName: string;
  hostUserId: string | null;
  category: string;
  isConfidential: boolean;
  createdAt: string;
  activeParticipants: number;
}

export interface MeetingParticipant {
  userId: string;
  name: string;
  title: string;
  role: UserRole;
  invitedAt: string;
}

export interface MeetingInviteCandidate {
  id: string;
  name: string;
  title: string;
  role: UserRole;
}

export interface OfficeNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  entityId: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  isRead: boolean;
  createdAt: string;
}
