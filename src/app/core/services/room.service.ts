import { Injectable } from '@angular/core';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  arrayUnion,
  arrayRemove,
  deleteDoc,
  getDoc
} from 'firebase/firestore'; 
import { db } from '../../app.config';
import { Observable } from 'rxjs';
import { Room, PlaybackState, VideoItem, ChatMessage, RoomSettings, Role } from '../models/room.model';

@Injectable({
  providedIn: 'root',
})
export class RoomService {
  private readonly ROOMS_COLLECTION = 'rooms';

  getRoom(roomId: string): Observable<Room | undefined> {
    const roomsRef = collection(db, this.ROOMS_COLLECTION);
    const q = query(roomsRef, where('roomConfig.id', '==', roomId));
    
    return new Observable<Room | undefined>(subscriber => {
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          subscriber.next(snapshot.docs[0].data() as Room);
        } else {
          subscriber.next(undefined);
        }
      }, (error) => {
        subscriber.error(error);
      });
      return () => unsubscribe();
    });
  }

  async createRoom(roomId: string, ownerId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const initialRoom: Room = {
      roomConfig: {
        id: roomId,
        ownerId: ownerId,
        createdAt: Date.now(),
      },
      playback: {
        status: 'PAUSED',
        currentTime: 0,
        currentVideoId: '',
        lastUpdated: Date.now()
      },
      queue: [],
      voting: {
        isVotingActive: false,
        yesVotes: [],
        noVotes: [],
        threshold: 2,
        startedBy: '',
        targetVideoId: ''
      },
      members: [ownerId],
      settings: {
        voteSkipEnabled: true,
        defaultPermissions: {
          canQueue: true,
          canVote: true,
          canChat: true
        }
      },
      roles: [],
      memberRoles: {},
      memberNames: {},
      emptySince: null,
      lastHeartbeat: Date.now()
    };
    return setDoc(roomRef, initialRoom);
  }

  async updateHeartbeat(roomId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      lastHeartbeat: Date.now()
    });
  }

  async updatePlayback(roomId: string, playbackUpdate: Partial<PlaybackState>): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const updateObj: any = {};
    if (playbackUpdate.status) updateObj['playback.status'] = playbackUpdate.status;
    if (playbackUpdate.currentTime !== undefined) updateObj['playback.currentTime'] = playbackUpdate.currentTime;
    
    if (playbackUpdate.currentVideoId !== undefined) {
      updateObj['playback.currentVideoId'] = playbackUpdate.currentVideoId;
      updateObj['voting.yesVotes'] = []; 
    }
    
    updateObj['playback.lastUpdated'] = Date.now();
    return updateDoc(roomRef, updateObj);
  }

  async addVideoToQueue(roomId: string, video: VideoItem): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      queue: arrayUnion(video),
    });
  }

  async removeVideoFromQueue(roomId: string, video: VideoItem): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      queue: arrayRemove(video),
    });
  }

  async addMessage(roomId: string, message: ChatMessage): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      messages: arrayUnion(message)
    });
  }

  async updateSettings(roomId: string, settings: RoomSettings): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, { settings });
  }

  async updateRoles(roomId: string, roles: Role[]): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, { roles });
  }

  async assignRole(roomId: string, userId: string, roleId: string | null): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const updatePath = `memberRoles.${userId}`;
    return updateDoc(roomRef, { [updatePath]: roleId });
  }

  async transferOwnership(roomId: string, newOwnerId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      'roomConfig.ownerId': newOwnerId
    });
  }

  async toggleSkipVote(roomId: string, userId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return;

    const room = roomSnap.data() as Room;
    let yesVotes = [...(room.voting?.yesVotes || [])];
    const membersCount = room.members?.length || 1;

    if (yesVotes.includes(userId)) {
      yesVotes = yesVotes.filter(id => id !== userId);
    } else {
      yesVotes.push(userId);
    }

    const updateObj: any = { 'voting.yesVotes': yesVotes };

    if (yesVotes.length / membersCount >= 0.6) {
      const currentIndex = room.queue.findIndex(v => v.videoId === room.playback.currentVideoId);
      const nextVideo = room.queue[currentIndex + 1];

      if (nextVideo) {
        updateObj['playback.currentVideoId'] = nextVideo.videoId;
        updateObj['playback.currentTime'] = 0;
        updateObj['playback.status'] = 'PLAYING';
        updateObj['voting.yesVotes'] = [];
      }
    }

    return updateDoc(roomRef, updateObj);
  }

  async joinRoom(roomId: string, userId: string, userName: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return;

    const room = roomSnap.data() as Room;
    const currentMembers = room.members || [];
    const updateObj: any = { 
      members: arrayUnion(userId), 
      emptySince: null, 
      lastHeartbeat: Date.now(),
      [`memberNames.${userId}`]: userName
    };

    if (currentMembers.length === 0) {
      updateObj['roomConfig.ownerId'] = userId;
    }

    return updateDoc(roomRef, updateObj);
  }

  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return;

    const room = roomSnap.data() as Room;
    const currentMembers = room.members || [];
    const newMembers = currentMembers.filter(id => id !== userId);
    const updateObj: any = { members: arrayRemove(userId) };

    if (room.roomConfig.ownerId === userId && newMembers.length > 0) {
      updateObj['roomConfig.ownerId'] = newMembers[0];
    }
    if (newMembers.length === 0) {
      updateObj['emptySince'] = Date.now();
    }

    return updateDoc(roomRef, updateObj);
  }

  async deleteRoom(roomId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return deleteDoc(roomRef);
  }

  async cleanupRooms(): Promise<void> {
    const now = Date.now();
    const fiveMinutesAgo = now - 300000;
    const sixHoursAgo = now - 21600000; // 6 hours safety threshold for abandoned rooms
    
    const roomsRef = collection(db, this.ROOMS_COLLECTION);
    
    const qEmpty = query(roomsRef, where('emptySince', '<=', fiveMinutesAgo));
    const qHeartbeat = query(roomsRef, where('lastHeartbeat', '<=', fiveMinutesAgo));
    const qAbandoned = query(roomsRef, where('roomConfig.createdAt', '<=', sixHoursAgo));
    
    try {
      const [snapEmpty, snapHeartbeat, snapAbandoned] = await Promise.all([
        getDocs(qEmpty),
        getDocs(qHeartbeat),
        getDocs(qAbandoned)
      ]);
      
      const uniqueDocs = new Map<string, any>();
      snapEmpty.docs.forEach(d => uniqueDocs.set(d.id, d.ref));
      snapHeartbeat.docs.forEach(d => uniqueDocs.set(d.id, d.ref));
      snapAbandoned.docs.forEach(d => uniqueDocs.set(d.id, d.ref));
      
      const deletePromises = Array.from(uniqueDocs.values()).map(ref => deleteDoc(ref));
      await Promise.all(deletePromises);
      
      if (uniqueDocs.size > 0) {
        console.log(`🧹 Cleaned up ${uniqueDocs.size} inactive/abandoned rooms.`);
      }
    } catch (err) {
      console.error('❌ Cleanup Error:', err);
    }
  }
}

import { getDocs } from 'firebase/firestore';
