export type PlaybackStatus = 'PLAYING' | 'PAUSED' | 'BUFFERING';

export interface VideoItem {
  videoId: string;
  title: string;
  thumbnail: string;
  duration: number;
  addedBy: string;
}

export interface PlaybackState {
  status: PlaybackStatus;
  currentTime: number;
  currentVideoId: string;
  lastUpdated: number;
}

export interface VotingState {
  yesVotes: string[];
  noVotes: string[];
  threshold: number;
  isVotingActive: boolean;
  startedBy: string;
  targetVideoId: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number;
}

// UPRAWNIENIA I ROLE
export interface Permissions {
  canQueue: boolean;
  canVote: boolean;
  canChat: boolean;
  // canControlPlayback usunięte - tylko Owner ma tę władzę
}

export interface Role {
  id: string;
  name: string;
  color: string;
  permissions: Permissions;
}

export interface RoomSettings {
  voteSkipEnabled: boolean;
  defaultPermissions: Permissions;
}

export interface RoomConfig {
  id: string;
  ownerId: string; // Zmiana z hostId na ownerId
  createdAt: number;
}

export interface Room {
  roomConfig: RoomConfig;
  playback: PlaybackState;
  queue: VideoItem[];
  voting: VotingState;
  members: string[];
  messages?: ChatMessage[];
  settings: RoomSettings;
  roles: Role[];
  memberRoles: Record<string, string>;
  memberNames?: Record<string, string>;
  emptySince: number | null;
  lastHeartbeat?: number;
}
