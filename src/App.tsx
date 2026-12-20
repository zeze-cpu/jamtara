import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './services/api';
import { LandingPage } from './components/LandingPage';
import { LoginPortal } from './components/LoginPortal';
import { type ActiveTab } from './components/TopNavbar';
import { HEAD_TABS, TAB_PATHS, homeTabFor, normalizePath, tabFromPath } from './appRoutes';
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
  const location = useLocation();
  const navigate = useNavigate();
  const [booting, setBooting] = useState(true);
  const [showLoginPortal, setShowLoginPortal] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const requestedTab = tabFromPath(location.pathname);
  const activeTab: ActiveTab = requestedTab ?? (user ? homeTabFor(user) : 'directory');
  const selectTab = useCallback((tab: ActiveTab) => navigate(TAB_PATHS[tab]), [navigate]);

  const [rooms, setRooms] = useState<LawyerRoomSummary[]>([]);
  const [headOverview, setHeadOverview] = useState<HeadOverview | null>(null);
  const [headOverviewPage, setHeadOverviewPage] = useState(1);
  const headOverviewPageRef = useRef(1);
  const [officeDataLoading, setOfficeDataLoading] = useState(false);
  const [roomsError, setRoomsError] = useState('');
  const [headOverviewError, setHeadOverviewError] = useState('');
  const [activeWorkspace, setActiveWorkspace] = useState<RoomWorkspace | null>(null);
  const [workspaceSection, setWorkspaceSection] = useState<LawyerWorkspaceSection>('overview');
  const [workspacePage, setWorkspacePage] = useState(1);
  const [caseListRequest, setCaseListRequest] = useState(0);
  const [showRoomPasswordForm, setShowRoomPasswordForm] = useState(false);

  // Password prompt state when a regular lawyer tries to enter a locked room
  const [promptRoom, setPromptRoom] = useState<LawyerRoomSummary | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState('');
  const [roomAccessError, setRoomAccessError] = useState('');

  const loadOfficeData = useCallback(async (currentUser: UserProfile) => {
    setOfficeDataLoading(true);
    setRoomsError('');
    setHeadOverviewError('');
    const headRole = currentUser.role === 'KEPALA_PENGACARA';
    const [roomsResult, headResult] = await Promise.allSettled([
      api.getRooms(),
      headRole ? api.getHeadOverview(headOverviewPageRef.current) : Promise.resolve(null),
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

  const changeHeadOverviewPage = async (page: number) => {
    if (!user) return;
    headOverviewPageRef.current = page;
    setHeadOverviewPage(page);
    await loadOfficeData(user);
  };

  useEffect(() => {
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        await loadOfficeData(res.user);
        if (res.user.role !== 'KEPALA_PENGACARA' && res.user.roomId) {
          try {
            const roomResult = await api.enterRoom(res.user.roomId);
            setActiveWorkspace(roomResult.workspace);
            setWorkspacePage(roomResult.workspace.pagination?.page ?? 1);
            await loadOfficeData(res.user);
          } catch {
            setActiveWorkspace(null);
          }
        }
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setBooting(false));
  }, [loadOfficeData]);

  // URL adalah sumber kebenaran navigasi. Setelah sesi siap, arahkan kembali
  // rute kosong/terlarang ke beranda sesuai peran, tetapi pertahankan deep link
  // yang valid agar refresh dan tautan bersama tetap bekerja.
  useEffect(() => {
    if (booting || !user) return;
    const path = normalizePath(location.pathname);
    const tab = tabFromPath(path);
    const home = TAB_PATHS[homeTabFor(user, Boolean(activeWorkspace))];
    const forbiddenHeadTab = tab ? HEAD_TABS.has(tab) && user.role !== 'KEPALA_PENGACARA' : false;
    const unavailableWorkspace = tab === 'workspace' && !activeWorkspace;
    const advocateDirectory = tab === 'directory' && user.role !== 'KEPALA_PENGACARA' && Boolean(activeWorkspace);
    if (!tab || forbiddenHeadTab || unavailableWorkspace || advocateDirectory) {
      if (path !== home) navigate(home, { replace: true });
    }
  }, [activeWorkspace, booting, location.pathname, navigate, user]);

  const handleLoginSuccess = async (loggedUser: UserProfile) => {
    setUser(loggedUser);
    setActiveWorkspace(null);
    await loadOfficeData(loggedUser);
    if (loggedUser.role !== 'KEPALA_PENGACARA' && loggedUser.roomId) {
      try {
        const roomResult = await api.enterRoom(loggedUser.roomId);
        setActiveWorkspace(roomResult.workspace);
        setWorkspacePage(roomResult.workspace.pagination?.page ?? 1);
        await loadOfficeData(loggedUser);
        selectTab('workspace');
      } catch {
        setActiveWorkspace(null);
      }
    }
    // Tujuan setelah login mengikuti URL; effect normalisasi menangani rute
    // kosong atau tidak diizinkan untuk peran pengguna.
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setShowLoginPortal(false);
    setActiveWorkspace(null);
    setHeadOverview(null);
    navigate('/', { replace: true });
  };

  const enterRoomDirect = async (roomId: string, password?: string) => {
    setRoomAccessError('');
    try {
      const res = await api.enterRoom(roomId, password);
      setActiveWorkspace(res.workspace);
      setWorkspacePage(res.workspace.pagination?.page ?? 1);
      selectTab('workspace');
      if (user) {
        await loadOfficeData(user);
      }
      return true;
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : 'Ruang kerja gagal dibuka. Silakan coba lagi.';
      setRoomAccessError(message);
      setUnlockError(message);
      return false;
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
      const entered = await enterRoomDirect(promptRoom.id, password);
      if (entered) setPromptRoom(null);
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : 'Sandi ruang kerja salah.'
      );
    } finally {
      setUnlockLoading(false);
    }
  };

  const refreshActiveWorkspace = async (page = workspacePage) => {
    if (!activeWorkspace || !user) return;
    const [wsRes] = await Promise.all([
      api.getWorkspace(activeWorkspace.room.id, page),
      loadOfficeData(user),
    ]);
    setActiveWorkspace(wsRes.workspace);
    setWorkspacePage(wsRes.workspace.pagination?.page ?? page);
  };

  const handleCreateMeeting = async (title: string, category: string, isConfidential: boolean) => {
    const res = await api.createMeeting({ title, category, isConfidential });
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
        {roomAccessError && (
          <div role="alert" className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
              <span>{roomAccessError}</span>
              <button
                type="button"
                onClick={() => {
                  setRoomAccessError('');
                  setUnlockError('');
                }}
                className="shrink-0 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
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
                  selectTab(tab);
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
                selectTab(tab);
                if (tab === 'directory' || tab === 'head-panel') void loadOfficeData(user);
              }}
              onLogout={handleLogout}
              onOpenRoom={(roomId) => void enterRoomDirect(roomId)}
            >
              <LawyerWorkspace
                user={user}
                workspace={activeWorkspace}
                onRefresh={() => refreshActiveWorkspace(workspacePage)}
                onOpenMeeting={() => selectTab('meeting')}
                showPassBox={showRoomPasswordForm}
                onPassBoxChange={setShowRoomPasswordForm}
                workspacePage={workspacePage}
                onWorkspacePageChange={(page) => void refreshActiveWorkspace(page)}
              />
            </HeadLawyerShell>
          ) : (
            <LawyerShell
              user={user}
              onOpenCases={() => setCaseListRequest((request) => request + 1)}
              canChangePassword={user.id === activeWorkspace.room.ownerId}
              onOpenPasswordChange={() => setShowRoomPasswordForm(true)}
              onSelectTab={(tab) => {
                if (tab === 'meeting') selectTab('meeting');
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
                onRefresh={() => refreshActiveWorkspace(workspacePage)}
                onOpenMeeting={() => selectTab('meeting')}
                showPassBox={showRoomPasswordForm}
                onPassBoxChange={setShowRoomPasswordForm}
                workspacePage={workspacePage}
                onWorkspacePageChange={(page) => void refreshActiveWorkspace(page)}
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
              selectTab(tab);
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
            headOverviewPage={headOverviewPage}
            hasMoreHeadOverview={headOverview?.pagination?.hasMore === true}
            onHeadOverviewPageChange={(page) => void changeHeadOverviewPage(page)}
            onRetry={() => loadOfficeData(user)}
            onEnterRoomDirectly={(roomId) => void enterRoomDirect(roomId)}
            onSelectTab={(tab) => {
              selectTab(tab);
              if (tab === 'directory' || tab === 'head-panel' || tab === 'review-queue') void loadOfficeData(user);
            }}
            onLogout={handleLogout}
          />
        )}

        {activeTab === 'archive' && user.role === 'KEPALA_PENGACARA' && (
          <ArchivePage
            user={user}
            onSelectTab={(tab) => {
              selectTab(tab);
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
                selectTab(tab);
                if (tab === 'directory' || tab === 'head-panel') loadOfficeData(user);
              }}
              onLogout={handleLogout}
              onExitToOffice={() => selectTab('head-panel')}
              onCreateMeeting={handleCreateMeeting}
              onEndMeeting={(meetingId) => api.deleteMeeting(meetingId)}
            />
          ) : (
            <LawyerShell
              user={user}
              onOpenCases={() => setCaseListRequest((request) => request + 1)}
              onSelectTab={(tab) => {
                if (tab === 'meeting') selectTab('meeting');
                else if (tab === 'workspace' && user.roomId) void enterRoomDirect(user.roomId);
              }}
              onLogout={handleLogout}
            >
              <MeetingRoom
                user={user}
                initialMeeting={null}
                onSelectTab={(tab) => selectTab(tab)}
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
