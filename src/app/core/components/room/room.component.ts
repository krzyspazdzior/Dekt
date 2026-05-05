import { Component, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from '../../services/room.service';
import { YoutubeService } from '../../services/youtube.service';
import { Room, PlaybackStatus, VideoItem } from '../../models/room.model';
import { YoutubePlayerComponent } from '../youtube-player/youtube-player.component';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-room',
  standalone: true,
  imports: [YoutubePlayerComponent, FormsModule],
  template: `
    <div class="room-container">
      @if (room() === null) {
        <div class="loading">
          <p>Ładowanie pokoju...</p>
        </div>
      } @else if (room() === undefined) {
        <div class="error-container">
          <h2>404 - Pokój nie odnaleziony</h2>
          <p>Ten pokój mógł wygasnąć po 5 minutach bez użytkowników.</p>
          <button (click)="goHome()">Wróć do strony głównej</button>
        </div>
      } @else {
        <div class="layout">
          <div class="main-content">
            <header class="room-header">
              <div class="header-top">
                <h2>Pokój: {{ room()?.roomConfig?.id }}</h2>
                <button class="exit-btn" (click)="exitRoom()">🚪 Wyjdź z pokoju</button>
              </div>
              <div class="add-video">
                <input [(ngModel)]="newVideoUrl" placeholder="Wklej link z YouTube..." (keyup.enter)="addVideo()" />
                <button (click)="addVideo()" [disabled]="isLoadingVideo()">Dodaj do kolejki</button>
              </div>
              @if (errorMessage()) {
                <p class="error-msg">{{ errorMessage() }}</p>
              }
            </header>
            
            <app-youtube-player 
              [videoId]="room()?.playback?.currentVideoId || null"
              (stateChange)="onPlayerStateChange($event)"
              (timeUpdate)="onPlayerTimeUpdate($event)"
              #player>
            </app-youtube-player>

            <div class="status-bar">
              Status: <strong>{{ room()?.playback?.status }}</strong> |
              Host: {{ isHost() ? 'TAK (Ty)' : 'NIE' }} |
              Osob w pokoju: {{ room()?.members?.length || 0 }}
            </div>
          </div>

          <div class="sidebar">
            <h3>Kolejka ({{ room()?.queue?.length || 0 }})</h3>
            <div class="queue-list">
              @for (video of room()?.queue; track video.videoId) {
                <div class="queue-item" [class.active]="video.videoId === room()?.playback?.currentVideoId">
                  <div class="video-info">
                    <span class="title">{{ video.title }}</span>
                    <span class="duration">{{ video.duration }}s</span>
                  </div>
                  @if (isHost() && video.videoId !== room()?.playback?.currentVideoId) {
                    <button class="play-btn" (click)="playVideo(video)">▶ Graj</button>
                  }
                </div>
              } @empty {
                <p class="empty-msg">Kolejka jest pusta.</p>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .room-container { padding: 20px; max-width: 1300px; margin: 0 auto; font-family: 'Inter', sans-serif; }
    .layout { display: grid; grid-template-columns: 1fr 350px; gap: 30px; }
    .room-header { margin-bottom: 25px; padding-bottom: 20px; border-bottom: 1px solid #eee; }
    .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
    .exit-btn { padding: 8px 16px; background: #333; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 600; transition: background 0.2s; }
    .exit-btn:hover { background: #000; }
    .add-video { display: flex; gap: 12px; margin-top: 15px; }
    .add-video input { flex: 1; padding: 12px 16px; border: 2px solid #eee; border-radius: 8px; font-size: 14px; transition: border-color 0.2s; }
    .add-video input:focus { outline: none; border-color: #cc0000; }
    .add-video button { padding: 12px 24px; background: #cc0000; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; transition: background 0.2s; }
    .add-video button:hover { background: #aa0000; }
    .add-video button:disabled { background: #ccc; cursor: not-allowed; }
    .error-msg { color: #d32f2f; font-size: 13px; margin-top: 8px; font-weight: 500; }
    .status-bar { margin-top: 20px; padding: 15px 20px; background: #f8f9fa; border-radius: 12px; border: 1px solid #eee; display: flex; gap: 20px; font-size: 14px; }
    .sidebar { background: #fff; border-radius: 12px; border: 1px solid #eee; padding: 20px; height: fit-content; }
    .queue-list { display: flex; flex-direction: column; gap: 12px; margin-top: 20px; }
    .queue-item { display: flex; align-items: center; justify-content: space-between; padding: 12px; background: #fafafa; border: 1px solid #f0f0f0; border-radius: 10px; transition: all 0.2s; }
    .queue-item:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .queue-item.active { border-color: #cc0000; background: #fff5f5; }
    .video-info { display: flex; flex-direction: column; gap: 4px; overflow: hidden; }
    .queue-item .title { font-size: 14px; font-weight: 600; color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px; }
    .queue-item .duration { font-size: 12px; color: #888; }
    .play-btn { background: #cc0000; color: white; border: none; border-radius: 6px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .empty-msg { color: #aaa; text-align: center; margin-top: 20px; font-style: italic; }
    .loading { display: flex; justify-content: center; align-items: center; height: 300px; font-size: 18px; color: #666; }
  `]
})
export class RoomComponent implements OnInit, OnDestroy {
  @ViewChild('player') player!: YoutubePlayerComponent;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private roomService = inject(RoomService);
  private ytService = inject(YoutubeService);
  
  room = signal<Room | undefined | null>(null);
  isHost = signal<boolean>(false);
  newVideoUrl = signal<string>('');
  isLoadingVideo = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  private myUserId: string;

  constructor() {
    let id = localStorage.getItem('dekt_user_id');
    if (!id) {
      id = 'user-' + Math.random().toString(36).substring(7);
      localStorage.setItem('dekt_user_id', id);
    }
    this.myUserId = id;
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      // 1. Rejestrujemy wejście do pokoju
      this.roomService.joinRoom(id, this.myUserId);

      // 2. Nasłuchujemy zmian
      this.roomService.getRoom(id).subscribe({
        next: (data) => {
          if (data) {
            // SPRAWDZANIE ZASADY 5 MINUT
            if (data.emptySince && (Date.now() - data.emptySince > 300000)) {
               this.roomService.deleteRoom(id);
               this.room.set(undefined);
               return;
            }

            this.handleSync(data);
            this.room.set(data);
            this.isHost.set(data.roomConfig.hostId === this.myUserId);
          } else {
            this.room.set(undefined);
          }
        },
        error: (err) => {
          console.error('❌ Błąd Firestore:', err);
          this.room.set(undefined);
        }
      });

      // Obsługa nagłego zamknięcia karty (unload)
      window.addEventListener('beforeunload', () => this.leaveRoom());
    }
  }

  ngOnDestroy() {
    this.leaveRoom();
  }

  private leaveRoom() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.roomService.leaveRoom(id, this.myUserId);
    }
  }

  exitRoom() {
    this.leaveRoom();
    this.goHome();
  }

  async addVideo() {
    const url = this.newVideoUrl();
    const videoId = this.ytService.extractVideoId(url);
    const roomId = this.room()?.roomConfig.id;

    if (!videoId || !roomId) {
      this.errorMessage.set('Niepoprawny link YouTube!');
      return;
    }

    this.isLoadingVideo.set(true);
    this.errorMessage.set(null);

    this.ytService.fetchVideoDetails(videoId, 'User').subscribe({
      next: async (videoItem) => {
        await this.roomService.addVideoToQueue(roomId, videoItem);
        if (!this.room()?.playback.currentVideoId) {
          this.playVideo(videoItem);
        }
        this.newVideoUrl.set('');
        this.isLoadingVideo.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.message || 'Błąd pobierania danych filmu.');
        this.isLoadingVideo.set(false);
      }
    });
  }

  playVideo(video: VideoItem) {
    if (!this.isHost()) return;
    
    const roomId = this.room()?.roomConfig.id;
    if (roomId) {
      this.roomService.updatePlayback(roomId, {
        currentVideoId: video.videoId,
        status: 'PLAYING',
        currentTime: 0
      });
    }
  }

  private handleSync(newRoomData: Room) {
    if (!this.player) return;

    if (!this.isHost()) {
      const serverTime = newRoomData.playback.currentTime;
      const localTime = (this.player as any).player?.getCurrentTime?.() || 0;
      
      if (Math.abs(serverTime - localTime) > 2) {
        this.player.seekTo(serverTime);
      }

      if (newRoomData.playback.status === 'PLAYING') this.player.play();
      if (newRoomData.playback.status === 'PAUSED') this.player.pause();
    }
  }

  onPlayerStateChange(state: number) {
    if (!this.isHost()) return;

    let status: PlaybackStatus = 'PAUSED';
    if (state === 1) status = 'PLAYING';
    if (state === 3) status = 'BUFFERING';

    const roomId = this.room()?.roomConfig.id;
    if (roomId) {
      this.roomService.updatePlayback(roomId, { status });
    }
  }

  onPlayerTimeUpdate(time: number) {
    if (!this.isHost()) return;

    const roomId = this.room()?.roomConfig.id;
    if (roomId && Math.floor(time) % 2 === 0) {
       this.roomService.updatePlayback(roomId, { currentTime: Math.floor(time) });
    }
  }

  goHome() {
    this.router.navigate(['/']);
  }
}
