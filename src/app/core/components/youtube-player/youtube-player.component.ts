import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-youtube-player',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './youtube-player.component.html',
  styleUrl: './youtube-player.component.css'
})
export class YoutubePlayerComponent implements OnInit, OnChanges, OnDestroy {
  @Input() videoId: string | null = null;
  @Input() showControls: boolean = false; 
  @Output() stateChange = new EventEmitter<number>();
  @Output() timeUpdate = new EventEmitter<number>();

  playerId = 'player-' + Math.random().toString(36).substring(2, 9);
  player: any;
  private interval: any;

  ngOnInit() {
    this.loadApi();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['videoId'] && !changes['videoId'].firstChange) {
      this.loadVideo(this.videoId);
    }
    if (changes['showControls'] && !changes['showControls'].firstChange) {
      this.reloadPlayer();
    }
  }

  ngOnDestroy() {
    if (this.interval) clearInterval(this.interval);
  }

  private loadApi() {
    if (!(window as any).YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      (window as any).onYouTubeIframeAPIReady = () => this.createPlayer();
    } else {
      this.createPlayer();
    }
  }

  private createPlayer() {
    this.player = new (window as any).YT.Player(this.playerId, {
      videoId: this.videoId || '',
      playerVars: {
        autoplay: 0,
        controls: this.showControls ? 1 : 0, 
        disablekb: 1,
        modestbranding: 1,
        rel: 0,
        origin: window.location.origin
      },
      events: {
        onStateChange: (event: any) => this.stateChange.emit(event.data),
        onReady: () => {
          this.startTimeTracking();
        }
      }
    });
  }

  private reloadPlayer() {
    if (this.player && this.player.destroy) {
      this.player.destroy();
      this.createPlayer();
    }
  }

  private loadVideo(id: string | null) {
    if (this.player && this.player.loadVideoById && id) {
      this.player.loadVideoById(id);
    }
  }

  private startTimeTracking() {
    this.interval = setInterval(() => {
      if (this.player && this.player.getCurrentTime) {
        this.timeUpdate.emit(this.player.getCurrentTime());
      }
    }, 1000);
  }

  play() {
    if (this.player && this.player.playVideo) this.player.playVideo();
  }

  pause() {
    if (this.player && this.player.pauseVideo) this.player.pauseVideo();
  }

  seekTo(seconds: number) {
    if (this.player && this.player.seekTo) this.player.seekTo(seconds, true);
  }
}
