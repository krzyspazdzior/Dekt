Project name: Dekt

Agent Guidelines & Technical Specification
Core Mission
Build a high-performance, real-time video synchronization engine using Angular and Firebase. Focus strictly on functional logic, API compliance, and data integrity. UI/UX is secondary to the technical implementation of the synchronization and voting systems.

1. Primary Documentation Authority
All YouTube-related features must be implemented according to the official documentation:

YouTube Data API v3: [https://developers.google.com/youtube/v3/docs](https://developers.google.com/youtube/v3/docs)

YouTube IFrame Player API: For player control (Play, Pause, Seek).

2. Technical Stack Priorities
Frontend: Angular (Latest) using Signals for reactive state.

Real-time: Firebase Firestore (NoSQL) for room state and queue.

Environment: Secure key management via .env (ngx-env).

Architecture: Service-based (Logic separated from Components).

3. Data Models & API Standards (YouTube Data API v3)
Video Metadata Extraction
Every video added to the system must be validated against the videos.list endpoint.

Endpoint: GET [https://www.googleapis.com/youtube/v3/videos](https://www.googleapis.com/youtube/v3/videos)

Required Parts: snippet, contentDetails, status

Validation Rules:

Check status.embeddable: If false, reject the video.

Check status.uploadStatus: Only allow processed.

Check status.privacyStatus: Only allow public or unlisted.

Time & Duration Handling
YouTube API returns duration in ISO 8601 format (e.g., PT4M20S).

Constraint: The application must convert all durations into total seconds before saving to Firestore.

Reasoning: Real-time sync and currentTime tracking require numerical operations.

4. Room State & Synchronization Logic
The Firestore document for a room must follow this structure to ensure minimal latency:

TypeScript
interface Room {
  roomConfig: {
    id: string;
    hostId: string;
    createdAt: number;
  };
  playback: {
    currentVideoId: string;
    status: 'PLAYING' | 'PAUSED' | 'BUFFERING';
    currentTime: number; // Last synced timestamp in seconds
    lastUpdated: number; // Server timestamp
  };
  queue: Array<{
    videoId: string;
    title: string;
    duration: number; // In seconds
    thumbnail: string;
    addedBy: string;
  }>;
  voting: {
    skipVotes: string[]; // Array of User IDs
    threshold: number;   // Calculated as (members.length / 2) + 1
  };
}
5. Implementation Roadmap (The "Logic-First" Approach)
Phase 1: The YouTube Gateway
Implement YoutubeService using HttpClient.

Strictly use extractVideoId regex to handle various YT URL formats.

Implement fetchVideoDetails(id: string) following the videos.list documentation.

Phase 2: Firestore Bridge
Implement RoomService to handle docData streams.

Logic for addVideoToQueue: Append to array, do not overwrite.

Logic for updatePlayback: Sync state across all clients.

Phase 3: The Sync Engine
Integration with YouTube IFrame Player API.

Master-Slave synchronization: Only the Host (or a designated leader) broadcasts currentTime.

Drift correction: If local time differs by > 2 seconds from server time, force seekTo().

6. Prohibited Practices
No Inline API Keys: Never hardcode keys; always use import.meta.env.

No Mock Data: Always fetch from the actual API during development to ensure response structures match docs.

No CSS Focus: Do not spend time on styling until the WebSocket/Firestore sync is 100% stable.

No Unnecessary Parts: In API calls, only request the parts you need to save quota (e.g., don't request statistics if not used).

7. Security & Quota Management
Quota Monitoring: Be mindful of the 10,000 units/day limit. Cache video details in Firestore once fetched to avoid redundant API calls for the same ID.

Input Sanitization: Always validate the videoId string before making API calls.