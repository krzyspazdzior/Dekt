import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RoomService } from '../../services/room.service';
import { FormsModule } from '@angular/forms';
import { FooterComponent } from '../../shared/footer/footer.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [FormsModule, FooterComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  private router = inject(Router);
  private roomService = inject(RoomService);
  roomId = '';

  async createNewRoom() {
    const id = Math.random().toString(36).substring(2, 9);
    const userId = localStorage.getItem('dekt_user_id') || 'user-' + Math.random().toString(36).substring(7);
    localStorage.setItem('dekt_user_id', userId);

    await this.roomService.createRoom(id, userId);
    this.router.navigate(['/room', id]);
  }

  joinRoom() {
    if (this.roomId.trim()) {
      this.router.navigate(['/room', this.roomId.trim()]);
    }
  }

  goToHome() {
    this.router.navigate(['/home']);
  }
}
