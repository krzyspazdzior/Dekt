import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { YoutubeService } from './core/services/youtube.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  constructor(private ytService: YoutubeService) {
    const videoId = this.ytService.extractVideoId('https://www.youtube.com/watch?v=PsO6ZnUZI0g')

    if (videoId) {
      this.ytService.fetchVideoDetails(videoId, "Tester").subscribe({
        next: (video) => console.log('Sukces', video),
        error: (err) => console.log('Blad', err)
      })

    }
  }


}
