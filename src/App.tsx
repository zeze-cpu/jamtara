import React, { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './services/api';
import { LandingPage } from './components/LandingPage';
import { LoginPortal } from './components/LoginPortal';
import { TopNavbar, type ActiveTab } from './components/TopNavbar';
import { OfficeDirectory } from './components/OfficeDirectory';
import { RoomPasswordModal } from './components/RoomPasswordModal';
import { LawyerWorkspace } from './components/LawyerWorkspace';
import { HeadLawyerPanel } from './components/HeadLawyerPanel';
import { MeetingRoom } from './components/MeetingRoom';
import type {
  HeadOverview,
  LawyerRoomSummary,
  MeetingRoomMeta,
  RoomWorkspace,
  UserProfile,
} from './types/office';

export const App: React.FC = () => {
  const [booting, setBooting] = useState(true);
  const [showLoginPortal, setShowLoginPortal] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');

  const [rooms, setRooms] = useState<LawyerRoomSummary[]>([]);
  const [meetings, setMeetings] = useState<MeetingRoomMeta[]>([]);
  const [headOverview, setHeadOverview] = useState<HeadOverview | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<RoomWorkspace | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingRoomMeta | null>(null);

  // Password prompt state when a regular lawyer tries to enter a locked room
  const [promptRoom, setPromptRoom] = useState<LawyerRoomSummary | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const loadOfficeData = useCallback(async (currentUser: UserProfile) => {
    const [roomsRes, meetingsRes] = await Promise.all([api.getRooms(), api.getMeetings()]);
    setRooms(roomsRes.rooms);
    setMeetings(meetingsRes.meetings);
    if (currentUser.role === 'KEPALA_PENGACARA') {
      const headRes = await api.getHeadOverview();
      setHeadOverview(headRes.overview);
    }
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
    setActiveTab('directory');
    setActiveWorkspace(null);
    await loadOfficeData(loggedUser);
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
    if (user) {
      const list = await api.getMeetings();
      setMeetings(list.meetings);
    }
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
      <TopNavbar
        user={user}
        activeTab={activeTab}
        activeWorkspaceName={activeWorkspace?.room.roomNumber}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'directory' || tab === 'head-panel') {
            loadOfficeData(user);
          }
        }}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activeTab === 'directory' && (
          <OfficeDirectory
            user={user}
            rooms={rooms}
            meetings={meetings}
            onClickRoom={handleClickRoom}
            onJoinMeeting={(m) => {
              setSelectedMeeting(m);
              setActiveTab('meeting');
            }}
            onCreateMeeting={async (title, category) => {
              await handleCreateMeeting(title, category);
            }}
          />
        )}

        {activeTab === 'workspace' && activeWorkspace && (
          <LawyerWorkspace
            user={user}
            workspace={activeWorkspace}
            onBack={() => {
              setActiveTab('directory');
              loadOfficeData(user);
            }}
            onRefresh={refreshActiveWorkspace}
          />
        )}

        {activeTab === 'head-panel' && user.role === 'KEPALA_PENGACARA' && (
          <HeadLawyerPanel
            overview={headOverview}
            onEnterRoomDirectly={(roomId) => enterRoomDirect(roomId)}
          />
        )}

        {activeTab === 'meeting' && (
          <MeetingRoom
            user={user}
            meetings={meetings}
            initialMeeting={selectedMeeting}
            onExitToOffice={() => {
              setActiveTab('directory');
              loadOfficeData(user);
            }}
            onCreateMeeting={handleCreateMeeting}
          />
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
