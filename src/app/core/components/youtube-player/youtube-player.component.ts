import { Component, ElementRef, OnDestroy, OnInit, ViewChild, effect, input, output } from '@angular/core';

@Component({
  selector: 'app-youtube-player',
  standalone: true,
  template: `
    <div class="player-wrapper">
      <div #playerContainer id="yt-player-container"></div>
    </div>
  `,
  styles: [`
    .player-wrapper { 
      position: relative; 
      width: 100%; 
      aspect-ratio: 16/9; 
      background: #000; 
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3);
    }
    #yt-player-container { width: 100%; height: 100%; }
  `]
})
export class YoutubePlayerComponent implements OnInit, OnDestroy {
  @ViewChild('playerContainer', { static: true }) playerContainer!: ElementRef;

  videoId = input<string | null>(null);
  stateChange = output<number>();
  timeUpdate = output<number>();
  ready = output<void>();

  public player: any;
  private timeUpdateInterval: any;

  constructor() {
    effect(() => {
      const id = this.videoId();
      if (this.player && id && typeof this.player.loadVideoById === 'function') {
        this.player.loadVideoById(id);
      }
    });
  }

  ngOnInit() {
    this.loadYoutubeApi();
  }

  ngOnDestroy() {
    if (this.timeUpdateInterval) clearInterval(this.timeUpdateInterval);
    if (this.player) this.player.destroy();
  }

  private loadYoutubeApi() {
    if (!(window as any).YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      (window as any).onYouTubeIframeAPIReady = () => this.initPlayer();
    } else if ((window as any).YT && (window as any).YT.Player) {
      this.initPlayer();
    }
  }

  private initPlayer() {
    this.player = new (window as any).YT.Player(this.playerContainer.nativeElement, {
      height: '100%',
      width: '100%',
      videoId: this.videoId() || '',
      playerVars: {
        autoplay: 0,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        origin: window.location.origin
      },
      events: {
        onReady: () => {
          this.ready.emit();
          this.startTimeTracker();
        },
        onStateChange: (event: any) => {
          this.stateChange.emit(event.data);
        }
      }
    });
  }

  private startTimeTracker() {
    if (this.timeUpdateInterval) clearInterval(this.timeUpdateInterval);
    this.timeUpdateInterval = setInterval(() => {
      if (this.player && typeof this.player.getCurrentTime === 'function') {
        this.timeUpdate.emit(this.player.getCurrentTime());
      }
    }, 1000);
  }

  // Metody sterujące wywoływane przez RoomComponent
  seekTo(seconds: number) {
    if (this.player && typeof this.player.seekTo === 'function') {
      this.player.seekTo(seconds, true);
    }
  }

  play() {
    if (this.player && typeof this.player.playVideo === 'function') {
      this.player.playVideo();
    }
  }

  pause() {
    if (this.player && typeof this.player.pauseVideo === 'function') {
      this.player.pauseVideo();
    }
  }
}
