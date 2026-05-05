import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient } from '@angular/common/http';
import { initializeApp } from 'firebase/app'; // Natywny import
import { getFirestore } from 'firebase/firestore'; // Natywny import

// Inicjalizujemy Firebase natychmiast przy ładowaniu pliku,
// aby uniknąć błędu "No Firebase App [DEFAULT]"
const firebaseConfig = {
  apiKey: import.meta.env['NG_APP_FIREBASE_API_KEY'],
  authDomain: import.meta.env['NG_APP_FIREBASE_AUTH_DOMAIN'],
  projectId: import.meta.env['NG_APP_FIREBASE_PROJECT_ID'],
  storageBucket: import.meta.env['NG_APP_FIREBASE_STORAGE_BUCKET'],
  messagingSenderId: import.meta.env['NG_APP_FIREBASE_MESSAGING_SENDER_ID'],
  appId: import.meta.env['NG_APP_FIREBASE_APP_ID'],
  measurementId: import.meta.env['NG_APP_FIREBASE_MEASUREMENT_ID']
};

// To gwarantuje, że Firebase istnieje ZANIM serwisy o niego zapytają
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideRouter(routes),
    // Już nie potrzebujemy provideFirebaseApp/provideFirestore z Angulara,
    // bo korzystamy bezpośrednio z natywnego SDK
  ]
};
