# Kantor Hukum Jamtara — Office & Virtual Meeting Suite

Aplikasi office terpadu untuk **Kantor Hukum Jamtara** yang menyediakan ruang kerja pengacara bersandi, akses supervisi tanpa sandi untuk Kepala Pengacara, form kerja advokat, serta ruang rapat virtual seperti Zoom Meeting.

## Struktur Proyek

```text
jamtara-2/
├── database/
│   └── jamtara_office.sql  # Skema MySQL/MariaDB
├── public/
│   └── jamtara-law-library-illustration.jpg
├── server/
│   ├── index.mjs          # Express API dan konfigurasi server
│   ├── store.mjs          # Akses data MySQL, autentikasi, dan migrasi ringan
│   └── ws-meeting.mjs     # Signaling WebSocket meeting
├── src/
│   ├── components/
│   │   ├── HeadLawyerPanel.tsx
│   │   ├── HeadLawyerShell.tsx
│   │   ├── JamtaraCrest.tsx
│   │   ├── LandingPage.tsx
│   │   ├── LawyerShell.tsx
│   │   ├── LawyerWorkspace.tsx
│   │   ├── LoginPortal.tsx
│   │   ├── MeetingRoom.tsx
│   │   ├── OfficeDirectory.tsx
│   │   ├── Reveal.tsx
│   │   ├── RoomPasswordModal.tsx
│   │   └── TopNavbar.tsx
│   ├── data/legalTemplates.ts
│   ├── services/api.ts
│   ├── types/office.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Menjalankan Aplikasi

```bash
# Mode development (API port 4000 + Vite web port 5173)
npm run dev

# Atau build & jalankan mode produksi pada satu server (port 4000)
npm run build
npm start
```

## Pengguna dan konfigurasi

Tidak ada kredensial bawaan yang dipublikasikan. Untuk database demo lokal yang masih kosong:

1. Atur `SEED_DEMO_DATA=true` dan tujuh variabel sandi berikut di terminal aktif. Setiap sandi harus minimal 12 karakter:
   `DEMO_HEAD_PASSWORD`, `DEMO_BUDI_PASSWORD`, `DEMO_SARI_PASSWORD`, `DEMO_DIMAS_PASSWORD`,
   `DEMO_ROOM_101_PASSWORD`, `DEMO_ROOM_102_PASSWORD`, dan `DEMO_ROOM_103_PASSWORD`.
2. Jalankan `npm run dev`. Seeder demo hanya aktif jika flag tersebut diberikan dan server bukan dalam mode produksi.

Database yang sudah berisi pengguna tidak di-seed ulang. Jika database kosong tanpa konfigurasi demo, server berhenti dengan pesan yang menjelaskan penyebabnya.

Untuk produksi, atur `NODE_ENV=production`, gunakan pengguna database khusus (bukan `root`) dengan `DB_PASSWORD`, dan isi `DB_HOST`, `DB_PORT`, serta `DB_NAME`. Jika frontend dan API memakai origin berbeda, atur `CORS_ORIGIN` ke daftar origin frontend yang diizinkan, dipisahkan koma.

Saat startup, server memastikan tabel tersedia dan menambahkan kolom sesi/host meeting yang belum ada. Sesi login berlaku 12 jam.
