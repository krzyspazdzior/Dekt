<p align="center">
  <svg width="128" height="128" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="url(#ftrGrad)" />
    <path d="M20 16L32 24L20 32V16Z" fill="white" />
    <defs>
      <linearGradient id="ftrGrad" x1="0" y1="0" x2="48" y2="48">
        <stop stop-color="#7c3aed" />
        <stop offset="1" stop-color="#06b6d4" />
      </linearGradient>
    </defs>
  </svg>
</p>

<h1 align="center">DEKT — Watch Together</h1>

<p align="center">
  <strong>Perfect real-time YouTube synchronization for watching together with friends.</strong>
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#%EF%B8%8F-tech-stack">Tech Stack</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#%EF%B8%8F-firebase-deployment">Deployment</a> •
  <a href="#-security">Security</a>
</p>

---

## ✨ Overview

**DEKT** is a premium web application built for synchronized video viewing. With a state-of-the-art **"Liquid Glass"** dark-mode interface, it offers perfect real-time frame synchronization, live chat, interactive queues, and a comprehensive role management system for room owners.

---

## 🚀 Features

- **🔄 Perfect Real-Time Sync**: Instant play/pause and timestamp synchronization powered by native YouTube Player API and Firestore listeners.
- **🎵 Interactive Shared Queue**: Anyone with permissions can paste YouTube URLs to add them to the queue. Features include dynamic duration formatting (`MM:SS`) and automatic sequential play.
- **👑 Room Owner Commands**: The creator of the room has exclusive access to a royal gold username, direct player controls, and full queue management (including video removal).
- **💬 Real-Time Chat**: Chat instantly with friends with micro-animated owner tags (👑) and styled glass-bubbles.
- **⚙️ Advanced Room Settings**: 
  - Toggle **Vote-Skip** mechanics.
  - Dynamically create, color, and authorize **Custom Roles** (Queue, Vote, Chat permissions).
  - Assign roles or **transfer ownership** to other members live.
- **📱 Fully Responsive**: Custom layouts built to scale perfectly from wide desktop monitors down to mobile viewports.

---

## 🛠️ Tech Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Core Framework** | **Angular v21.2** | High-performance component-based client application. |
| **Database** | **Firebase Firestore** | NoSQL database supplying real-time document synchronization. |
| **Styling** | **SCSS & CSS Variables** | Fluid variables, neon drop-shadows, and glassmorphic blurs. |
| **Key Injection** | **ngx-env / Dotenv** | Secure build-time environment variable compilation. |
| **API** | **YouTube Data API v3** | Resolving metadata, thumbnails, and durations. |

---

##  Security

To keep your deployment safe against spammers, the project features pre-configured **Firestore Rules** and Google Cloud constraints:
- **Queue Protection**: Firestore strictly blocks queue array sizes larger than **50 wideo** to prevent document bloating.
- **Ownership Lockdown**: Document rules restrict room config values from being overwritten after initialization.
- **API Domain Restrictions**: YouTube API Keys are restricted via GCP website referrers to block external bots from using your daily quota.
