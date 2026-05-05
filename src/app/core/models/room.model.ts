export type PlaybackStatus = 'PLAYING' | 'PAUSED' | 'BUFFERING';

export interface VideoItem {
  videoId: string;
  title: string;
  duration: number;
  thumbnail: string;
  addedBy: string;
}

export interface RoomConfig {
  id: string;
  hostId: string;
  createdAt: number;
}

export interface PlaybackState {
  currentVideoId: string | null;
  status: PlaybackStatus;
  currentTime: number;
  lastUpdated: number;
}

export interface VotingState {
  skipVotes: string[];
  threshold: number;
}


export interface Room {
  roomConfig: RoomConfig;
  playback: PlaybackState;
  queue: VideoItem[];
  voting: VotingState;
}
