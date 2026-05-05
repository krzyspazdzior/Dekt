import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RoomService } from '../../services/room.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="home-container">
      <h1>Dekt</h1>
      <div class="actions">
        <button (click)="createNewRoom()">Stwórz nowy pokój</button>
        <div class="join">
          <input [(ngModel)]="roomId" placeholder="Wpisz ID pokoju" />
          <button (click)="joinRoom()" [disabled]="!roomId">Dołącz</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .home-container { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 80vh; }
    .actions { display: flex; flex-direction: column; gap: 20px; }
    .join { display: flex; gap: 10px; }
    button { padding: 10px 20px; cursor: pointer; }
    input { padding: 10px; }
  `]
})
export class HomeComponent {
  private router = inject(Router);
  private roomService = inject(RoomService);
  roomId = '';

  async createNewRoom() {
    const id = Math.random().toString(36).substring(2, 9);
    
    // Generujemy unikalne ID dla twórcy
    let myUserId = localStorage.getItem('dekt_user_id');
    if (!myUserId) {
      myUserId = 'user-' + Math.random().toString(36).substring(7);
      localStorage.setItem('dekt_user_id', myUserId);
    }

    await this.roomService.createRoom(id, myUserId);
    this.router.navigate(['/room', id]);
  }

  joinRoom() {
    if (this.roomId.trim()) {
      this.router.navigate(['/room', this.roomId.trim()]);
    }
  }
}
