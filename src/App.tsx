import React, { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './services/api';
import { LandingPage } from './components/LandingPage';
import { LoginPortal } from './components/LoginPortal';
import { type ActiveTab } from './components/TopNavbar';
import { OfficeDirectory } from './components/OfficeDirectory';
import { RoomPasswordModal } from './components/RoomPasswordModal';
import { LawyerWorkspace, type LawyerWorkspaceSection } from './components/LawyerWorkspace';
import { HeadLawyerPanel } from './components/HeadLawyerPanel';
import { ReviewQueuePage } from './components/ReviewQueuePage';
import { ArchivePage } from './components/ArchivePage';
import { MeetingRoom } from './components/MeetingRoom';
import { LawyerShell } from './components/LawyerShell';
import { HeadLawyerShell } from './components/HeadLawyerShell';
import type {
  HeadOverview,
  LawyerRoomSummary,
  RoomWorkspace,
  UserProfile,
} from './types/office';

export const App: React.FC = () => {
  const [booting, setBooting] = useState(true);
  const [showLoginPortal, setShowLoginPortal] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');

  const [rooms, setRooms] = useState<LawyerRoomSummary[]>([]);
  const [headOverview, setHeadOverview] = useState<HeadOverview | null>(null);
  const [officeDataLoading, setOfficeDataLoading] = useState(false);
  const [roomsError, setRoomsError] = useState('');
  const [headOverviewError, setHeadOverviewError] = useState('');
  const [activeWorkspace, setActiveWorkspace] = useState<RoomWorkspace | null>(null);
  const [workspaceSection, setWorkspaceSection] = useState<LawyerWorkspaceSection>('overview');
  const [caseListRequest, setCaseListRequest] = useState(0);
  const [showRoomPasswordForm, setShowRoomPasswordForm] = useState(false);

  // Password prompt state when a regular lawyer tries to enter a locked room
  const [promptRoom, setPromptRoom] = useState<LawyerRoomSummary | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const loadOfficeData = useCallback(async (currentUser: UserProfile) => {
    setOfficeDataLoading(true);
    setRoomsError('');
    setHeadOverviewError('');
    const headRole = currentUser.role === 'KEPALA_PENGACARA';
    const [roomsResult, headResult] = await Promise.allSettled([
      api.getRooms(),
      headRole ? api.getHeadOverview() : Promise.resolve(null),
    ]);

    if (roomsResult.status === 'fulfilled') {
      setRooms(roomsResult.value.rooms);
      setRoomsError('');
    } else {
      setRoomsError(
        roomsResult.reason instanceof Error
          ? roomsResult.reason.message
          : 'Daftar ruang kerja gagal dimuat.'
      );
    }

    if (headRole) {
      if (headResult.status === 'fulfilled' && headResult.value) {
        setHeadOverview(headResult.value.overview);
        setHeadOverviewError('');
      } else if (headResult.status === 'rejected') {
        setHeadOverviewError(
          headResult.reason instanceof Error
            ? headResult.reason.message
            : 'Ringkasan supervisi gagal dimuat.'
        );
      }
    }
    setOfficeDataLoading(false);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBooting(false);
      return;
    }
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        await loadOfficeData(res.user);
        if (res.user.role === 'KEPALA_PENGACARA') {
          setActiveTab('head-panel');
        } else if (res.user.roomId) {
          try {
            const roomResult = await api.enterRoom(res.user.roomId);
            setActiveWorkspace(roomResult.workspace);
            setActiveTab('workspace');
          } catch {
            setActiveTab('directory');
          }
        } else {
          setActiveTab('directory');
        }
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setBooting(false));
  }, [loadOfficeData]);

  const handleLoginSuccess = async (
    token: string,
    loggedUser: UserProfile,
    remember = true
  ) => {
    setStoredToken(token, remember);
    setUser(loggedUser);
    setActiveWorkspace(null);
    await loadOfficeData(loggedUser);
    if (loggedUser.role === 'KEPALA_PENGACARA') {
      setActiveTab('head-panel');
    } else if (loggedUser.roomId) {
      try {
        const roomResult = await api.enterRoom(loggedUser.roomId);
        setActiveWorkspace(roomResult.workspace);
        setActiveTab('workspace');
      } catch {
        setActiveTab('directory');
      }
    } else {
      setActiveTab('directory');
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setShowLoginPortal(false);
    setActiveWorkspace(null);
    setHeadOverview(null);
    setActiveTab('directory');
  };

  const enterRoomDirect = async (roomId: string, password?: string) => {
    const res = await api.enterRoom(roomId, password);
    setActiveWorkspace(res.workspace);
    setActiveTab('workspace');
    if (user) {
      await loadOfficeData(user);
    }
  };

  const handleClickRoom = async (room: LawyerRoomSummary) => {
    if (!user) return;
    // Kepala Pengacara OR already unlocked room enters directly without password modal
    if (user.role === 'KEPALA_PENGACARA' || room.isUnlocked) {
      await enterRoomDirect(room.id);
      return;
    }
    // Regular lawyer must supply workspace password
    setUnlockError('');
    setPromptRoom(room);
  };

  const handleSubmitRoomPassword = async (password: string) => {
    if (!promptRoom) return;
    setUnlockLoading(true);
    setUnlockError('');
    try {
      await enterRoomDirect(promptRoom.id, password);
      setPromptRoom(null);
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : 'Sandi ruang kerja salah.'
      );
    } finally {
      setUnlockLoading(false);
    }
  };

  const refreshActiveWorkspace = async () => {
    if (!activeWorkspace || !user) return;
    const [wsRes] = await Promise.all([
      api.getWorkspace(activeWorkspace.room.id),
      loadOfficeData(user),
    ]);
    setActiveWorkspace(wsRes.workspace);
  };

  const handleCreateMeeting = async (title: string, category: string) => {
    const res = await api.createMeeting({ title, category, isConfidential: true });
    return res.meeting;
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#0B1528] text-white flex items-center justify-center text-sm">
        Memuat sistem Kantor Hukum Jamtara...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage onEnterPortal={() => setShowLoginPortal(true)} />
        <LoginPortal
          isOpen={showLoginPortal}
          onClose={() => setShowLoginPortal(false)}
          onSuccess={handleLoginSuccess}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <main className="flex-1">
        {activeTab === 'directory' && (
          <>
            {roomsError && rooms.length > 0 && (
              <div role="alert" className="max-w-7xl mx-auto mt-6 px-4 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  <span>{roomsError}</span>
                  <button type="button" onClick={() => void loadOfficeData(user)} className="rounded-lg border border-red-300 px-3 py-2 font-semibold hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">
                    Coba lagi
                  </button>
                </div>
              </div>
            )}
            {officeDataLoading && rooms.length === 0 ? (
              <section aria-live="polite" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
                <h1 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">Memuat ruang kerja</h1>
                <p className="mt-2 text-sm text-slate-600">Mengambil daftar ruang advokat dari server.</p>
              </section>
            ) : roomsError && rooms.length === 0 ? (
              <section role="alert" className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
                <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-xs">
                  <h1 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">Data ruang kerja belum tersedia</h1>
                  <p className="mt-2 text-sm text-slate-600">{roomsError}</p>
                  <button type="button" onClick={() => void loadOfficeData(user)} className="mt-5 rounded-xl bg-[#0F1F38] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#193055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E] focus-visible:ring-offset-2">
                    Coba lagi
                  </button>
                </div>
              </section>
            ) : (
              <OfficeDirectory
                user={user}
                rooms={rooms}
                onClickRoom={handleClickRoom}
                onSelectTab={(tab) => {
                  setActiveTab(tab);
                  if (tab === 'directory' || tab === 'head-panel') loadOfficeData(user);
                }}
                onLogout={handleLogout}
                onOpenRoom={(roomId) => enterRoomDirect(roomId)}
              />
            )}
          </>
        )}

        {activeTab === 'workspace' && activeWorkspace && (
          user.role === 'KEPALA_PENGACARA' ? (
            <HeadLawyerShell
              user={user}
              activeTab="workspace"
              activeWorkspaceName={`${activeWorkspace.room.roomNumber} · ${activeWorkspace.room.name}`}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                if (tab === 'directory' || tab === 'head-panel') void loadOfficeData(user);
              }}
              onLogout={handleLogout}
              onOpenRoom={(roomId) => void enterRoomDirect(roomId)}
            >
              <LawyerWorkspace
                user={user}
                workspace={activeWorkspace}
                onRefresh={refreshActiveWorkspace}
                onOpenMeeting={() => setActiveTab('meeting')}
                showPassBox={showRoomPasswordForm}
                onPassBoxChange={setShowRoomPasswordForm}
              />
            </HeadLawyerShell>
          ) : (
            <LawyerShell
              user={user}
              onOpenCases={() => setCaseListRequest((request) => request + 1)}
              canChangePassword={user.id === activeWorkspace.room.ownerId}
              onOpenPasswordChange={() => setShowRoomPasswordForm(true)}
              onSelectTab={(tab) => {
                if (tab === 'meeting') setActiveTab('meeting');
                else if (tab === 'workspace' && user.roomId) void enterRoomDirect(user.roomId);
              }}
              onSelectWorkspaceSection={(section) => setWorkspaceSection(section)}
              onLogout={handleLogout}
            >
              <LawyerWorkspace
                user={user}
                workspace={activeWorkspace}
                initialSection={workspaceSection}
                caseListRequest={caseListRequest}
                onRefresh={refreshActiveWorkspace}
                onOpenMeeting={() => setActiveTab('meeting')}
                showPassBox={showRoomPasswordForm}
                onPassBoxChange={setShowRoomPasswordForm}
              />
            </LawyerShell>
          )
        )}

        {activeTab === 'head-panel' && user.role === 'KEPALA_PENGACARA' && (
          <HeadLawyerPanel
            user={user}
            overview={headOverview}
            error={headOverviewError}
            onRetry={() => void loadOfficeData(user)}
            onEnterRoomDirectly={(roomId) => enterRoomDirect(roomId)}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              if (tab === 'directory' || tab === 'head-panel' || tab === 'review-queue') loadOfficeData(user);
            }}
            onLogout={handleLogout}
          />
        )}

        {activeTab === 'review-queue' && user.role === 'KEPALA_PENGACARA' && (
          <ReviewQueuePage
            user={user}
            overview={headOverview}
            isLoading={officeDataLoading}
            error={headOverviewError}
            onRetry={() => loadOfficeData(user)}
            onEnterRoomDirectly={(roomId) => void enterRoomDirect(roomId)}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              if (tab === 'directory' || tab === 'head-panel' || tab === 'review-queue') void loadOfficeData(user);
            }}
            onLogout={handleLogout}
          />
        )}

        {activeTab === 'archive' && user.role === 'KEPALA_PENGACARA' && (
          <ArchivePage
            user={user}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              if (tab === 'directory' || tab === 'head-panel') void loadOfficeData(user);
            }}
            onLogout={handleLogout}
            onEnterRoomDirectly={(roomId) => void enterRoomDirect(roomId)}
          />
        )}

        {activeTab === 'meeting' && (
          user.role === 'KEPALA_PENGACARA' ? (
            <MeetingRoom
              user={user}
              initialMeeting={null}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                if (tab === 'directory' || tab === 'head-panel') loadOfficeData(user);
              }}
              onLogout={handleLogout}
              onExitToOffice={() => setActiveTab('head-panel')}
              onCreateMeeting={handleCreateMeeting}
              onEndMeeting={(meetingId) => api.deleteMeeting(meetingId)}
            />
          ) : (
            <LawyerShell
              user={user}
              onOpenCases={() => setCaseListRequest((request) => request + 1)}
              onSelectTab={(tab) => {
                if (tab === 'meeting') setActiveTab('meeting');
                else if (tab === 'workspace' && user.roomId) void enterRoomDirect(user.roomId);
              }}
              onLogout={handleLogout}
            >
              <MeetingRoom
                user={user}
                initialMeeting={null}
                onSelectTab={(tab) => setActiveTab(tab)}
                onLogout={handleLogout}
                onExitToOffice={() => {
                  if (user.roomId) void enterRoomDirect(user.roomId);
                }}
                onCreateMeeting={handleCreateMeeting}
                onEndMeeting={(meetingId) => api.deleteMeeting(meetingId)}
              />
            </LawyerShell>
          )
        )}
      </main>

      <RoomPasswordModal
        room={promptRoom}
        loading={unlockLoading}
        error={unlockError}
        onClose={() => {
          setPromptRoom(null);
          setUnlockError('');
        }}
        onSubmit={handleSubmitRoomPassword}
      />
    </div>
  );
};

export default App;
