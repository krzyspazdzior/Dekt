import { Component, inject, OnDestroy, OnInit, signal, ViewChild, computed, ElementRef, effect } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from '../../services/room.service';
import { YoutubeService } from '../../services/youtube.service';
import { Room, PlaybackStatus, VideoItem, ChatMessage, Role, Permissions } from '../../models/room.model';
import { YoutubePlayerComponent } from '../youtube-player/youtube-player.component';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FooterComponent } from '../../shared/footer/footer.component';

@Component({
  selector: 'app-room',
  standalone: true,
  imports: [YoutubePlayerComponent, FormsModule, CommonModule, FooterComponent],
  templateUrl: './room.component.html',
  styleUrl: './room.component.css'
})
export class RoomComponent implements OnInit, OnDestroy {
  @ViewChild('player') player!: YoutubePlayerComponent;
  @ViewChild('scrollContainer') scrollContainer!: ElementRef;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private roomService = inject(RoomService);
  private ytService = inject(YoutubeService);

  room = signal<Room | undefined | null>(null);
  isOwner = signal<boolean>(false);
  newVideoUrl = signal<string>('');
  isLoadingVideo = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  copySuccess = signal<boolean>(false);
  showUsernameModal = signal<boolean>(false);
  tempUsername = '';

  // SETTINGS & ROLES
  isSettingsOpen = signal<boolean>(false);
  activeTab = signal<'general' | 'roles' | 'members'>('general');

  // CHAT
  newMessage = signal<string>('');
  myUserId: string;
  private heartbeatInterval: any;

  // PERMISSIONS LOGIC
  userRole = computed(() => {
    const r = this.room();
    if (!r) return null;
    const roleId = r.memberRoles?.[this.myUserId];
    return r.roles?.find(role => role.id === roleId) || null;
  });

  permissions = computed<Permissions>(() => {
    const r = this.room();
    if (!r) return { canQueue: false, canVote: false, canChat: false };
    if (this.isOwner()) return { canQueue: true, canVote: true, canChat: true };

    const role = this.userRole();
    if (role) return role.permissions;

    return r.settings?.defaultPermissions || { canQueue: true, canVote: true, canChat: true };
  });

  canQueue = computed(() => this.permissions().canQueue);
  canVote = computed(() => this.permissions().canVote && (this.room()?.settings?.voteSkipEnabled ?? true));
  canControlPlayback = computed(() => this.isOwner()); // Tylko Owner może kontrolować

  hasVoted = computed(() => {
    const room = this.room();
    return room?.voting?.yesVotes?.includes(this.myUserId) || false;
  });

  minVotesRequired = computed(() => {
    const membersCount = this.room()?.members?.length || 1;
    return Math.ceil(membersCount * 0.6);
  });

  hasNextVideo = computed(() => {
    const r = this.room();
    if (!r || !r.playback.currentVideoId) return false;
    const currentIndex = r.queue.findIndex(v => v.videoId === r.playback.currentVideoId);
    return currentIndex !== -1 && currentIndex < r.queue.length - 1;
  });

  constructor() {
    let id = localStorage.getItem('dekt_user_id');
    if (!id) {
      id = 'user-' + Math.random().toString(36).substring(7);
      localStorage.setItem('dekt_user_id', id);
    }
    this.myUserId = id;

    effect(() => {
      const messages = this.room()?.messages;
      if (messages && messages.length > 0) {
        setTimeout(() => this.scrollToBottom(), 100);
      }
    });
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.roomService.getRoom(id).subscribe({
        next: (data) => {
          if (data) {
            if (data.emptySince && (Date.now() - data.emptySince > 300000)) {
              this.roomService.deleteRoom(id);
              this.room.set(undefined);
              return;
            }
            this.handleSync(data);
            this.room.set(data);
            this.isOwner.set(data.roomConfig.ownerId === this.myUserId);
          } else {
            this.room.set(undefined);
          }
        },
        error: (err) => {
          console.error('❌ Firestore Error:', err);
          this.room.set(undefined);
        }
      });

      const savedName = localStorage.getItem('dekt_username');
      if (savedName) {
        this.completeJoin(id);
      } else {
        this.showUsernameModal.set(true);
      }

      window.addEventListener('beforeunload', () => this.leaveRoom());
    }
  }

  private completeJoin(id: string) {
    const savedName = localStorage.getItem('dekt_username') || ('User ' + this.myUserId.substring(5, 8));
    this.roomService.joinRoom(id, this.myUserId, savedName);

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    this.heartbeatInterval = setInterval(() => {
      this.roomService.updateHeartbeat(id);
    }, 30000);
  }

  saveUsername() {
    const name = this.tempUsername.trim();
    if (!name) return;

    localStorage.setItem('dekt_username', name);
    this.showUsernameModal.set(false);

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.completeJoin(id);
    }
  }

  ngOnDestroy() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    this.leaveRoom();
  }

  private leaveRoom() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.roomService.leaveRoom(id, this.myUserId);
  }

  exitRoom() {
    this.leaveRoom();
    this.goHome();
  }

  copyInviteLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      this.copySuccess.set(true);
      setTimeout(() => this.copySuccess.set(false), 2000);
    });
  }

  // SETTINGS
  toggleSettings() {
    if (this.isOwner()) this.isSettingsOpen.update(v => !v);
  }

  async updateRoomSettings(field: string, value: any) {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    const newSettings = { ...r.settings, [field]: value };
    await this.roomService.updateSettings(r.roomConfig.id, newSettings);
  }

  async updateDefaultPermission(perm: keyof Permissions, value: boolean) {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    const newSettings = {
      ...r.settings,
      defaultPermissions: { ...r.settings.defaultPermissions, [perm]: value }
    };
    await this.roomService.updateSettings(r.roomConfig.id, newSettings);
  }

  async updateRoomRoles() {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    await this.roomService.updateRoles(r.roomConfig.id, r.roles);
  }

  async createRole() {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    const newRole: Role = {
      id: Math.random().toString(36).substring(2, 9),
      name: 'New Role',
      color: '#cc0000',
      permissions: { canQueue: true, canVote: true, canChat: true }
    };
    await this.roomService.updateRoles(r.roomConfig.id, [...(r.roles || []), newRole]);
  }

  async deleteRole(roleId: string) {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    await this.roomService.updateRoles(r.roomConfig.id, r.roles.filter(role => role.id !== roleId));
  }

  async assignRoleToUser(userId: string, roleId: string | null) {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    await this.roomService.assignRole(r.roomConfig.id, userId, roleId);
  }

  async transferOwnership(newOwnerId: string) {
    const r = this.room();
    if (!r || !this.isOwner()) return;
    if (confirm('Are you sure you want to transfer ownership? You will lose admin privileges.')) {
      await this.roomService.transferOwnership(r.roomConfig.id, newOwnerId);
      this.isSettingsOpen.set(false);
    }
  }

  // VOTING
  async toggleVote() {
    const roomId = this.room()?.roomConfig.id;
    if (roomId && this.canVote()) {
      await this.roomService.toggleSkipVote(roomId, this.myUserId);
    }
  }

  // CHAT
  async sendMessage() {
    const text = this.newMessage().trim();
    const roomId = this.room()?.roomConfig.id;
    if (!text || !roomId || !this.permissions().canChat) return;

    const savedName = localStorage.getItem('dekt_username') || ('User ' + this.myUserId.substring(5, 8));
    const message: ChatMessage = {
      id: Math.random().toString(36).substring(2, 11),
      userId: this.myUserId,
      userName: savedName,
      text: text,
      timestamp: Date.now()
    };
    await this.roomService.addMessage(roomId, message);
    this.newMessage.set('');
  }

  private scrollToBottom() {
    if (this.scrollContainer) {
      const el = this.scrollContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  async addVideo() {
    const url = this.newVideoUrl();
    const videoId = this.ytService.extractVideoId(url);
    const roomId = this.room()?.roomConfig.id;

    if (!videoId || !roomId || !this.canQueue()) {
      if (!this.canQueue()) this.errorMessage.set('You do not have permission to add videos!');
      else this.errorMessage.set('Invalid YouTube link!');
      return;
    }

    this.isLoadingVideo.set(true);
    this.errorMessage.set(null);

    const savedName = localStorage.getItem('dekt_username') || 'User';
    this.ytService.fetchVideoDetails(videoId, savedName).subscribe({
      next: async (videoItem) => {
        const currentVideoId = this.room()?.playback?.currentVideoId;
        const isQueueEmpty = !currentVideoId || currentVideoId === '';

        await this.roomService.addVideoToQueue(roomId, videoItem);
        
        if (isQueueEmpty) {
          this.playVideo(videoItem, true);
        }
        
        this.newVideoUrl.set('');
        this.isLoadingVideo.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.message || 'Error fetching video details.');
        this.isLoadingVideo.set(false);
      }
    });
  }

  playVideo(video: VideoItem, force: boolean = false) {
    if (!this.canControlPlayback() && !force) return;
    const roomId = this.room()?.roomConfig.id;
    if (roomId) {
      // Proactive update for owner or if forced
      if (this.player && (this.isOwner() || force)) {
        this.player.seekTo(0);
        this.player.play();
      }
      this.roomService.updatePlayback(roomId, {
        currentVideoId: video.videoId,
        status: 'PLAYING',
        currentTime: 0
      });
    }
  }

  private handleSync(newRoomData: Room) {
    if (!this.player || this.isOwner()) return;

    // Only sync if the video IDs match. If not, wait for the Input update to load the new video.
    const serverVideoId = newRoomData.playback.currentVideoId;
    const currentVideoId = this.room()?.playback?.currentVideoId;

    if (serverVideoId !== currentVideoId) {
       // Video is about to change, skip sync for this frame
       return;
    }

    const serverTime = newRoomData.playback.currentTime;
    const localTime = (this.player as any).player?.getCurrentTime?.() || 0;
    
    if (Math.abs(serverTime - localTime) > 2) this.player.seekTo(serverTime);
    if (newRoomData.playback.status === 'PLAYING') this.player.play();
    if (newRoomData.playback.status === 'PAUSED') this.player.pause();
  }

  onPlayerStateChange(state: number) {
    if (!this.isOwner()) return;
    if (state === 0) {
      this.playNextVideo();
      return;
    }
    let status: PlaybackStatus = 'PAUSED';
    if (state === 1) status = 'PLAYING';
    if (state === 3) status = 'BUFFERING';
    const roomId = this.room()?.roomConfig.id;
    if (roomId) this.roomService.updatePlayback(roomId, { status });
  }

  private playNextVideo() {
    const currentRoom = this.room();
    if (!currentRoom || currentRoom.queue.length === 0) return;
    const currentIndex = currentRoom.queue.findIndex(v => v.videoId === currentRoom.playback.currentVideoId);
    const nextVideo = currentRoom.queue[currentIndex + 1] || currentRoom.queue[0];
    if (nextVideo && nextVideo.videoId !== currentRoom.playback.currentVideoId) this.playVideo(nextVideo);
  }

  onPlayerTimeUpdate(time: number) {
    if (!this.isOwner()) return;
    const currentRoom = this.room();
    const roomId = currentRoom?.roomConfig.id;
    if (roomId && currentRoom?.playback.status === 'PLAYING' && Math.floor(time) % 2 === 0) {
      this.roomService.updatePlayback(roomId, { currentTime: Math.floor(time) });
    }
  }

  formatDuration(seconds: number): string {
    if (!seconds && seconds !== 0) return '0:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    const secsStr = secs < 10 ? '0' + secs : secs;
    if (hrs > 0) {
      const minsStr = mins < 10 ? '0' + mins : mins;
      return `${hrs}:${minsStr}:${secsStr}`;
    }
    return `${mins}:${secsStr}`;
  }

  async removeVideo(video: VideoItem) {
    if (!this.isOwner()) return;
    const roomId = this.room()?.roomConfig.id;
    if (!roomId) return;

    const currentRoom = this.room();
    if (!currentRoom) return;

    const isCurrentPlaying = currentRoom.playback.currentVideoId === video.videoId;

    await this.roomService.removeVideoFromQueue(roomId, video);

    if (isCurrentPlaying) {
      const currentIndex = currentRoom.queue.findIndex(v => v.videoId === video.videoId);
      const nextVideo = currentRoom.queue[currentIndex + 1] || currentRoom.queue[0];
      
      if (nextVideo && nextVideo.videoId !== video.videoId) {
        this.playVideo(nextVideo);
      } else {
        await this.roomService.updatePlayback(roomId, {
          currentVideoId: '',
          status: 'PAUSED',
          currentTime: 0
        });
      }
    }
  }

  goHome() {
    this.router.navigate(['/']);
  }
}
