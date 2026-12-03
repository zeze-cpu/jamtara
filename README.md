# Kantor Hukum Jamtara — Office & Virtual Meeting Suite

Aplikasi office terpadu untuk **Kantor Hukum Jamtara** yang menyediakan ruang kerja pengacara bersandi, akses supervisi tanpa sandi untuk Kepala Pengacara, form kerja advokat, serta ruang rapat virtual seperti Zoom Meeting.

## Struktur Proyek

```text
jamtara/
├── server/
│   ├── index.mjs          # Server Express HTTP API + WebSocket Meeting Signaling
│   ├── store.mjs          # Penyimpanan data firma, verifikasi sandi ruangan & bypass Kepala Pengacara
│   └── ws-meeting.mjs     # WebSocket handler Room Meeting (peserta, chat, reaksi, sinyal WebRTC)
├── src/
│   ├── components/
│   │   ├── LoginPortal.tsx       # Portal login akun Advokat & Kepala Pengacara
│   │   ├── TopNavbar.tsx         # Navigasi utama kantor hukum
│   │   ├── OfficeDirectory.tsx   # Denah ruang kerja pengacara & daftar room meeting
│   │   ├── RoomPasswordModal.tsx # Verifikasi sandi masuk ruang kerja pengacara
│   │   ├── LawyerWorkspace.tsx   # Form kerja pengacara (Perkara, Berkas Hukum, Log Jam Kerja)
│   │   ├── HeadLawyerPanel.tsx   # Dasbor supervisi Kepala Pengacara
│   │   └── MeetingRoom.tsx       # Ruang rapat virtual ala Zoom (video, mic, share screen, chat)
│   ├── data/
│   │   └── legalTemplates.ts     # Kategori hukum & template berkas hukum Indonesia
│   ├── services/
│   │   └── api.ts                # Klien REST API terautentikasi
│   ├── types/
│   │   └── office.ts             # Definisi tipe TypeScript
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

## Akun & Sandi Ruang Kerja Default

| Peran | Username | Kata Sandi Akun | Sandi Ruang Kerja |
| --- | --- | --- | --- |
| **Kepala Pengacara** | `hendra.wijaya` | `jamtara-kepala` | **Tanpa sandi** (akses langsung semua ruang) |
| Pengacara R-101 | `budi.santoso` | `pengacara123` | `pidana101` |
| Pengacara R-102 | `sari.kusuma` | `pengacara123` | `korporasi102` |
| Pengacara R-103 | `dimas.pratama` | `pengacara123` | `perdata103` |
