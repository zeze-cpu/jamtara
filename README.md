# Kantor Hukum Jamtara — Office & Virtual Meeting Suite

Aplikasi office terpadu untuk **Kantor Hukum Jamtara** yang menyediakan ruang kerja pengacara bersandi, akses supervisi tanpa sandi untuk Kepala Pengacara, form kerja advokat, serta ruang rapat virtual seperti Zoom Meeting.

## Struktur Proyek

```text
jamtara-2/
├── .env.example       # Template konfigurasi lokal
├── database/
│   └── jamtara_office.sql  # Skema MySQL/MariaDB
├── public/
│   └── jamtara-law-library-illustration.jpg
├── server/
│   ├── index.mjs          # Express API dan konfigurasi server
│   ├── origin-policy.mjs  # Kebijakan Origin CORS (same-origin + CORS_ORIGIN)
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
│   │   ├── RoomPasswordModal.tsx
│   │   └── TopNavbar.tsx
│   ├── data/legalTemplates.ts
│   ├── services/api.ts
│   ├── appRoutes.ts             # Pemetaan tab ↔ URL
│   ├── types/office.ts
│   ├── utils/legalDocumentExport.ts  # Ekspor DOCX/PDF asli (dimuat saat dipakai)
│   ├── utils/legalDocumentHtml.ts    # Sanitizer HTML dokumen hukum
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── docs/
│   ├── audit/                  # Laporan audit (HTML/DOCX/PDF)
│   └── deployment.md           # Panduan produksi, migrasi, dan backup
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Menjalankan Aplikasi

```bash
# Buat .env lokal dari contoh sebelum menjalankan API.
cp .env.example .env

# Mode development (API port 4000 + Vite web port 5173)
npm run dev

# Atau build & jalankan mode produksi pada satu server (port 4000)
npm run build
npm start
```

API membaca konfigurasi dari `.env`. Untuk Windows PowerShell, gunakan
`Copy-Item .env.example .env` sebagai pengganti perintah `cp`.

Pemeriksaan kode sebelum deploy:

```bash
npm run typecheck   # TypeScript web + server
npm run lint        # ESLint (src/ dan server/)
npm test            # node --test
```

Konfigurasi produksi, TURN, dan prosedur cadangan/pemulihan ada di
[docs/deployment.md](docs/deployment.md).

## Navigasi, editor, dan ekspor dokumen

Navigasi memakai URL (`BrowserRouter`), sehingga setiap halaman bisa di-refresh
dan dibagikan: `/directory`, `/workspace`, `/head-panel`, `/review-queue`,
`/archive`, dan `/meeting`. Rute kosong atau tidak sesuai peran otomatis
dialihkan ke beranda pengguna. Server produksi sudah menyajikan `index.html`
untuk rute tersebut (SPA fallback).

Penyusun dokumen memakai TipTap, bukan lagi `document.execCommand` yang sudah
ditinggalkan browser. Tombol **Word (.docx)** dan **Unduh PDF** menghasilkan
berkas asli lewat `docx` dan `jsPDF`; pustaka ekspor dimuat secara malas agar
tidak memberati bundle awal. HTML dokumen tetap disanitasi sebelum disimpan,
dipratinjau, atau diekspor.

Saat `npm run dev`, origin loopback Vite (`http://localhost:5173` dan sejenisnya)
diizinkan secara otomatis karena proxy mengganti header `Host` menjadi alamat
API. Di produksi, tetap isi `CORS_ORIGIN` dengan origin frontend yang diizinkan.

## Pengguna dan konfigurasi

Tidak ada kredensial bawaan yang dipublikasikan. Untuk database demo lokal yang masih kosong:

1. Atur `SEED_DEMO_DATA=true` dalam `.env` dan isi tujuh variabel sandi demo. Setiap sandi harus minimal 12 karakter:
   `DEMO_HEAD_PASSWORD`, `DEMO_BUDI_PASSWORD`, `DEMO_SARI_PASSWORD`, `DEMO_DIMAS_PASSWORD`,
   `DEMO_ROOM_101_PASSWORD`, `DEMO_ROOM_102_PASSWORD`, dan `DEMO_ROOM_103_PASSWORD`.
2. Jalankan `npm run dev`. Seeder demo hanya aktif jika flag tersebut diberikan dan server bukan dalam mode produksi. Jangan memakai sandi contoh atau konfigurasi database lokal untuk produksi.

Database yang sudah berisi pengguna tidak di-seed ulang. Jika database kosong tanpa konfigurasi demo, server berhenti dengan pesan yang menjelaskan penyebabnya.

Untuk produksi, jalankan `npm start` (yang menetapkan `NODE_ENV=production`), gunakan pengguna database khusus (bukan `root`) dengan `DB_PASSWORD` yang tidak kosong, dan isi `DB_HOST`, `DB_PORT`, serta `DB_NAME`. Kredensial `root` atau password kosong hanya diizinkan saat `NODE_ENV=development`; API akan berhenti saat konfigurasi tersebut dipakai pada mode lain. Jika frontend dan API memakai origin berbeda, atur `CORS_ORIGIN` ke daftar origin frontend yang diizinkan, dipisahkan koma.

Saat startup, server memastikan tabel tersedia dan menambahkan kolom sesi/host meeting yang belum ada. Sesi login berlaku 12 jam.

## TURN untuk koneksi meeting

Untuk koneksi WebRTC di balik NAT/firewall, siapkan coturn (direkomendasikan) atau provider yang kompatibel dengan kredensial REST coturn (`use-auth-secret`). Pada coturn, aktifkan `use-auth-secret`, set `static-auth-secret` sama dengan `TURN_SHARED_SECRET`, dan set `realm` ke domain TURN Anda. Atur `TURN_URLS` sebagai daftar URL `turn:`/`turns:` yang dipisahkan koma, misalnya `turn:turn.example.com:3478?transport=udp,turns:turn.example.com:5349?transport=tcp`. Buka port listener dan rentang relay yang dikonfigurasi pada firewall/server TURN.

Rahasia shared hanya berada di API; browser menerima username dan kredensial HMAC sementara, berlaku 12 jam secara default (`TURN_CREDENTIAL_TTL_SECONDS`, maksimum 24 jam). Endpoint kredensial ICE memerlukan sesi login, dan responsnya tidak di-cache. Produksi harus menggunakan HTTPS agar kredensial sementara terlindungi saat dikirim ke browser.

Saat TURN belum dikonfigurasi, aplikasi memakai `STUN_URLS` saja dan menampilkan peringatan di ruang meeting; koneksi media mungkin gagal untuk peserta di jaringan yang membatasi koneksi langsung. Kredensial sementara bukan pengganti firewall dan port relay yang harus dibuka pada server TURN. Jangan isi shared secret di kode frontend atau variabel `VITE_*`.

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
