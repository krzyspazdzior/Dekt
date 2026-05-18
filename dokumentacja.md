# DEKT

## O projekcie
DEKT to zaawansowana aplikacja webowa umożliwiająca wspólne oglądanie filmów z platformy YouTube w czasie rzeczywistym. System opiera się na architekturze Master-Slave, gdzie właściciel pokoju (Owner) kontroluje odtwarzacz, a pozostali uczestnicy są z nim synchronizowani.

---

## Główne Funkcje

### 1. Synchronizacja Real-Time
- **Precyzyjny Sync**: Automatyczna korekta czasu (drift > 2s) dla wszystkich uczestników.
- **Wspólna Kolejka**: Możliwość dodawania filmów poprzez wklejenie linku YouTube.
- **Status Odtwarzania**: Globalny stan (Play/Pause/Seek) synchronizowany przez Firebase Firestore.

### 2. System Pokoi (Rooms)
- **Unikalne ID**: Każdy pokój posiada własny identyfikator.
- **Link Zaproszeniowy**: Funkcja szybkiego kopiowania linku do schowka dla znajomych.
- **Auto-Clean**: Pokoje są automatycznie usuwane po 5 minutach braku aktywności (puste pokoje).

### 3. Zaawansowane Zarządzanie (Ownership & Roles)
- **Rola Ownera**: Pierwsza osoba w pokoju zostaje Właścicielem. Posiada pełną kontrolę nad odtwarzaczem i ustawieniami.
- **Transfer Własności**: Możliwość przekazania korony ("Owner") innemu uczestnikowi z poziomu ustawień.
- **System Uprawnień (RBAC)**:
    - Tworzenie własnych ról (np. DJ, Moderator).
    - Przypisywanie kolorów i nazw do ról.
    - Możliwość blokowania/odblokowania funkcji: `Kolejkowanie`, `Głosowanie`, `Czat`.

### 4. Interakcja i Moderacja
- **Czat Czasu Rzeczywistego**: Dynamiczny czat z automatycznym przewijaniem do najnowszych wiadomości.
- **System Głosowania (VoteSkip)**: Mechanizm pomijania filmu po osiągnięciu 60% głosów na "TAK".
- **Blokada Playera**: Specjalna nakładka (Overlay) uniemożliwia zwykłym użytkownikom ręczne zatrzymywanie lub puszczanie filmu.

---

## Instrukcja Obsługi

### Jak stworzyć pokój i zaprosić znajomych?
1. Na stronie głównej kliknij **"Create New Room"**.
2. Skopiuj link za pomocą przycisku **"Copy Invite Link"** w nagłówku.
3. Wyślij link znajomym – po wejściu automatycznie dołączą do Twojej sesji.

### Jak zarządzać uprawnieniami?
1. Jako **Owner**, kliknij ikonę **"Settings"** (zębatka).
2. W zakładce **"General"** możesz globalnie wyłączyć uprawnienia dla osób bez przypisanej roli.
3. W zakładce **"Roles"** stwórz nową rolę i skonfiguruj jej możliwości.
4. W zakładce **"Members"** przypisz stworzoną rolę konkretnemu użytkownikowi.

### Jak przekazać Właściciela (Owner)?
1. Otwórz **Settings** -> zakładka **Members**.
2. Kliknij ikonę korony (**👑**) obok wybranego użytkownika.
3. Potwierdź decyzję w oknie dialogowym. Od tego momentu ta osoba zarządza pokojem.

---

##  Informacje Techniczne
- **Frontend**: Angular (Signals, Effects, Standalone Components).
- **Backend/Database**: Firebase Firestore (NoSQL).
- **Video Engine**: YouTube IFrame API.
- **Stylizacja**: Vanilla CSS


## Bezpieczeństwo
Aplikacja została zabezpieczona przed nieautoryzowaną manipulacją odtwarzaczem:
- Parametr `controls: 0` ukrywa natywny pasek YouTube.
- `disablekb: 1` blokuje skróty klawiszowe (np. spację).
- Przezroczysty **Blocker Overlay** przechwytuje wszystkie kliknięcia w obszar wideo u użytkowników niebędących właścicielami.
