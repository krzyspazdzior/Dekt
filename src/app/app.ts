import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { YoutubeService } from './core/services/youtube.service';
import { RoomService } from './core/services/room.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {

}
