import { Routes } from '@angular/router';
import { LandingComponent } from './core/components/landing/landing.component';
import { HomeComponent } from './core/components/home/home.component';
import { RoomComponent } from './core/components/room/room.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'home', component: HomeComponent },
  { path: 'room/:id', component: RoomComponent },
  { path: '**', redirectTo: '' }
];
