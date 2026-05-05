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

3. Presence & Lifecycle
Room Cleanup: Rooms with 0 members are marked with `emptySince`. After 5 minutes, they are deleted upon next access attempt.

Host Handover: If the host leaves, the next available member in the `members` array is promoted to host.

4. Implementation Status
Phase 1: YouTube Gateway [DONE]
Phase 2: Firestore Bridge [DONE]
Phase 3: The Sync Engine [DONE]

Phase 4: Advanced Features & Polish [IN PROGRESS]
- Automatic Video Progression (Auto-play next in queue) [IMPLEMENTED]
- Chat system [IMPLEMENTED]
- Invite Link generation [IMPLEMENTED]
- Premium UI/UX Refinement (Dark Mode, Animations)

5. Prohibited Practices
No Inline API Keys: Never hardcode keys; always use import.meta.env.

No Mock Data: Always fetch from the actual API during development to ensure response structures match docs.

No CSS Focus: Do not spend time on styling until the WebSocket/Firestore sync is 100% stable.