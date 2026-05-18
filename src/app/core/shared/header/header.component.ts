import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RoomService } from '../../services/room.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  private router = inject(Router);
  private roomService = inject(RoomService);

  isInRoom = false;

  constructor() {
    this.router.events.subscribe(() => {
      this.isInRoom = this.router.url.includes('/room/');
    });
  }

  async createNewRoom() {
    const id = Math.random().toString(36).substring(2, 9);
    const userId = localStorage.getItem('dekt_user_id') || 'user-' + Math.random().toString(36).substring(7);
    localStorage.setItem('dekt_user_id', userId);

    await this.roomService.createRoom(id, userId);
    this.router.navigate(['/room', id]);
  }

  goToHome() {
    this.router.navigate(['/home']);
  }

  goToLanding() {
    this.router.navigate(['/']);
  }
}
