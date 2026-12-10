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

## Pembatas percobaan login

`POST /api/auth/login` dibatasi di dua sisi sekaligus, dihitung dalam jendela 15 menit:

| Batas | Bawaan | Akibat |
|---|---|---|
| Per akun (`LOGIN_MAX_ACCOUNT_FAILURES`) | 5 gagal | Akun terkunci 5 menit, dibalas `429` |
| Per alamat IP (`LOGIN_MAX_IP_FAILURES`) | 30 gagal | IP terkunci 15 menit, dibalas `429` |

Balasan `429` menyertakan header `Retry-After` dan pesan Indonesia yang langsung tampil di halaman login. Login yang berhasil menghapus hitungan akun sekaligus hitungan IP tersebut.

Hitungan disimpan di memori proses, jadi angka ini kembali nol setiap server di-restart. Bila aplikasi dijalankan lebih dari satu instance, pindahkan penyimpanan ke Redis atau tabel MySQL (lihat catatan di [server/login-throttle.mjs](server/login-throttle.mjs)).

Alamat loopback (`127.0.0.1`, `::1`) tidak dihitung per-IP. Saat `npm run dev` Vite mem-proxy seluruh permintaan sehingga semua login tampak berasal dari loopback; hal yang sama terjadi bila API dipasang di belakang reverse proxy pada host yang sama. Karena itu, membiarkan pengecualian ini menyala jauh lebih aman daripada mengunci seluruh kantor. Set `LOGIN_TRUST_LOOPBACK=false` bila API hanya dijangkau langsung dan Anda ingin batas per-IP berlaku untuk loopback juga. Batas per-akun selalu berlaku di semua mode.

Perlu diperhatikan bila API berada di belakang reverse proxy: tanpa `trust proxy`, semua permintaan terlihat berasal dari alamat proxy — bila proxy itu berjalan di host yang sama, alamatnya loopback dan batas per-IP otomatis tidak berlaku. Dalam kondisi itu, aktifkan `trust proxy` hanya jika daftar proxy-nya dibatasi; jangan membukanya secara luas, karena klien dapat memalsukan `X-Forwarded-For` dan melewati batas per-IP.
