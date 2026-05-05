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
import { Room, PlaybackState, VideoItem } from '../models/room.model';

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

  async createRoom(roomId: string, hostId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const initialRoom: Room = {
      roomConfig: {
        id: roomId,
        hostId: hostId,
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
      members: [hostId],
      emptySince: null
    };
    return setDoc(roomRef, initialRoom);
  }

  async updatePlayback(roomId: string, playbackUpdate: Partial<PlaybackState>): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const updateObj: any = {};
    if (playbackUpdate.status) updateObj['playback.status'] = playbackUpdate.status;
    if (playbackUpdate.currentTime !== undefined) updateObj['playback.currentTime'] = playbackUpdate.currentTime;
    if (playbackUpdate.currentVideoId !== undefined) updateObj['playback.currentVideoId'] = playbackUpdate.currentVideoId;
    updateObj['playback.lastUpdated'] = Date.now();
    return updateDoc(roomRef, updateObj);
  }

  async addVideoToQueue(roomId: string, video: VideoItem): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      queue: arrayUnion(video),
    });
  }

  /**
   * Wywoływane przy wejściu do pokoju
   */
  async joinRoom(roomId: string, userId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return updateDoc(roomRef, {
      members: arrayUnion(userId),
      emptySince: null
    });
  }

  /**
   * Wywoływane przy wyjściu (zamknięcie karty/komponentu)
   */
  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return;

    const room = roomSnap.data() as Room;
    const currentMembers = room.members || [];
    const newMembers = currentMembers.filter(id => id !== userId);
    
    const updateObj: any = {
      members: arrayRemove(userId)
    };

    // Przekazanie hosta jeśli ten wyszedł
    if (room.roomConfig.hostId === userId && newMembers.length > 0) {
      updateObj['roomConfig.hostId'] = newMembers[0];
    }

    // Jeśli pusto - startujemy licznik 5 minut
    if (newMembers.length === 0) {
      updateObj['emptySince'] = Date.now();
    }

    return updateDoc(roomRef, updateObj);
  }

  async deleteRoom(roomId: string): Promise<void> {
    const roomRef = doc(db, this.ROOMS_COLLECTION, roomId);
    return deleteDoc(roomRef);
  }
}
