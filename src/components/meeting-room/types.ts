// Bentuk data yang dipakai bersama oleh komponen ruang rapat.

export interface RemoteParticipant {
  peerId: string;
  name: string;
  role: string;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  screenSharing: boolean;
  stream?: MediaStream;
}

export interface ChatItem {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  text: string;
  timestamp: string;
}
