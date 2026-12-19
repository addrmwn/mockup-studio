# Mockup Studio

Mockup Studio adalah aplikasi web open source untuk membuat mockup dan screenshot toko online dengan mudah. Buat desain profesional untuk showcase produk kamu dalam hitungan menit — tanpa akun, tanpa watermark, tanpa langganan.

## ✨ Fitur

- **Tanpa akun / registrasi** — jalankan aplikasi dan langsung bisa membuat & mengedit project
- **Dashboard & Project saya** — kelola semua project mockup kamu dalam satu tempat
- **Multi-frame Canvas** — buat beberapa frame dalam satu project untuk menampilkan berbagai tampilan
- **3D Device Transform** — rotasi dan transformasi perangkat (iPhone, Android, Tablet, Desktop) secara 3D
- **Screenshot & Image Upload** — unggah screenshot perangkat dan gambar pendukung (tersimpan di folder lokal `storage/uploads`)
- **Text Overlay & Chip** — tambahkan judul, teks, dan chip glass/blur pada setiap frame
- **Layer Panel** — atur urutan, duplikat, dan hapus layer dengan drag & drop
- **Canvas Presets** — preset ukuran canvas (App Store, Play Store, dll) atau atur custom
- **Per-frame Export** — export satu frame atau semua frame sekaligus sebagai PNG berkualitas tinggi, tanpa watermark
- **Snap magnet, cut guides & safe area** — bantuan layout presisi saat mendesain
- **Undo / Redo & shortcut keyboard** — sejarah penuh perubahan (Ctrl+Z / Ctrl+Shift+Z)
- **Autosave** — project tersimpan otomatis ke database saat kamu mengedit
- **Dark / Light theme**
- **Export tanpa watermark** — hasil export sepenuhnya milik kamu

## 🚀 Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM
- **Backend**: Express.js, TypeScript
- **Database**: MySQL / MariaDB
- **Storage**: Folder lokal (`storage/uploads`)

## 📦 Instalasi

### Prasyarat

- Node.js 18+
- MySQL atau MariaDB yang sudah berjalan

### Langkah

1. Clone repository ini:
   ```bash
   git clone https://github.com/addrmwn/mockup-studio.git
   cd mockup-studio
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Buat database:
   ```sql
   CREATE DATABASE mockstudio;
   ```
   Schema tabel dibuat otomatis oleh server saat pertama kali dijalankan.
4. Setup environment variables:
   ```bash
   cp .env.example .env
   ```
   Lalu sesuaikan konfigurasi database di `.env` (host, user, password, nama database).
5. Jalankan aplikasi:
   ```bash
   npm run dev:all
   ```

Buka `http://localhost:5173` di browser. Langsung bisa tambah project baru, edit, dan export.

### Production

1. Build aplikasi:
   ```bash
   npm run build
   ```
2. Jalankan server:
   ```bash
   npm start
   ```
   Server akan menyajikan frontend dan API di satu port (default `4000`).

## 📁 Struktur Project

```
mockup-studio/
├── src/                    # Frontend source code
│   ├── components/         # React components
│   │   ├── layout/         # Layout components (Canvas, Sidebar, FramesBar)
│   │   ├── panels/         # Control panels (device, text, background, dll)
│   │   └── device/         # Device frames (iPhone, Android, Tablet, Desktop)
│   ├── lib/                # Helpers (API client, autosave, export)
│   ├── pages/              # Page components (Landing, Dashboard, Editor)
│   ├── store/              # Zustand stores
│   └── data/               # Data statis (device specs, canvas presets)
├── server/                 # Backend source code
│   └── routes/             # Express routes (projects, uploads)
├── storage/uploads/        # Gambar yang diunggah (dibuat otomatis)
└── public/                 # Static assets
```

## 🔧 Scripts

- `dev` — Jalankan Vite dev server (frontend)
- `dev:server` — Jalankan Express backend server
- `dev:all` — Jalankan frontend dan backend bersamaan
- `build` — Build frontend dan backend untuk production
- `build:server` — Build hanya backend
- `lint` — Jalankan Oxlint
- `start` — Jalankan production server

## 🗄️ Penyimpanan

- **Project & dokumen editor** — disimpan di MySQL (tabel `projects`, kolom JSON)
- **Gambar** (screenshot, image layer, thumbnail) — disimpan di folder lokal `storage/uploads` dan disajikan oleh Express di `/storage/uploads`

## 📝 License

MIT — bebas digunakan, dimodifikasi, dan didistribusikan.
