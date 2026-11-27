<div align="center">

<img src="docs/icon-preview.png" alt="KasKos Logo" width="110" />

# KasKos

**Uang kiriman cukup, patungan tanpa ribet.**

Aplikasi manajemen keuangan anak kos & split bill berbahasa Indonesia dengan tampilan pastel bento, estimasi daya tahan saldo, *Money Mood*, dan PWA offline-ready.

<p>
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=111111" alt="React" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Express-4-111111?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-5-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PWA-Offline%20Ready-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA" />
</p>

<br />

<img src="docs/dashboard-desktop.jpg" alt="Preview Dashboard KasKos" width="100%" />

</div>

---

## ✨ Tentang KasKos

**KasKos** membantu anak kos dan mahasiswa memantau arus kas bulanan dari tanggal kiriman ke tanggal kiriman berikutnya, sekaligus membagi patungan kos/makan bareng hingga rupiah terakhir tanpa selisih pembulatan.

> **Catatan:** KasKos adalah aplikasi pencatatan keuangan & patungan manual — tidak memproses transfer bank atau pembayaran sungguhan.

---

## 🚀 Fitur Inti

| Modul | Ringkasan Fitur |
|---|---|
| 📊 **Dashboard & Estimasi** | Estimasi daya tahan saldo (*survival days*), Skor Hemat (`/10`), *Money Mood* 5 level, tren 7 hari, saran hemat otomatis, dan **Catat Cepat**. |
| 👛 **Dompet & Transaksi** | Multi-dompet (Tunai, Bank, E-wallet), kategori kustom + arsip, filter & pencarian, paginasi, serta ekspor **CSV** aman (UTF-8 BOM + proteksi formula injection). |
| 🎯 **Budget Periode Kiriman** | Target budget mengikuti tanggal kiriman bulanan, bagi otomatis dari uang bulanan, progress bar, dan notifikasi peringatan 80% & 100% tanpa duplikasi. |
| 🧾 **Grup & Split Bill 4 Mode** | Buat/gabung grup via kode undangan, dukung anggota tamu tanpa akun, bagi tagihan **Rata / Per Item (+pajak/diskon) / Persentase / Nominal Manual** dengan pembulatan *largest remainder* berbasis `BigInt`. |
| 🤝 **Sinkronisasi & Pelunasan** | Porsi tagihan otomatis masuk pengeluaran pribadi peserta secara atomik, penyederhanaan utang grup, pengingat utang, lampiran foto struk/bukti, serta catat pelunasan manual. |
| 📈 **Laporan & PWA** | Ringkasan pengeluaran bulanan per kategori, grafik tren 6 bulan, notifikasi in-app, serta **Service Worker** dengan cache terpisah per pengguna. |

---

## 🛠️ Tech Stack

### Frontend
<p>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=111111" alt="React" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/React_Router-6-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/TanStack_Query-5-FF4154?style=for-the-badge&logo=reactquery&logoColor=white" alt="TanStack Query" />
  <img src="https://img.shields.io/badge/React_Hook_Form-7-EC5990?style=for-the-badge&logo=reacthookform&logoColor=white" alt="React Hook Form" />
  <img src="https://img.shields.io/badge/Framer_Motion-11-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/Recharts-2-22B5BF?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Recharts" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Workbox_PWA-0.20-FFA500?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Workbox PWA" />
</p>

### Backend & Database
<p>
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-4-111111?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Prisma-5-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Zod-3-3E67B1?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/JWT_httpOnly-Auth-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/Helmet-Security-4B5563?style=for-the-badge&logo=helmet&logoColor=white" alt="Helmet" />
</p>

### Testing & Tooling
<p>
  <img src="https://img.shields.io/badge/Vitest-4-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Prettier-3-F7B93E?style=for-the-badge&logo=prettier&logoColor=111111" alt="Prettier" />
  <img src="https://img.shields.io/badge/Docker_Compose-Postgres_16-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
</p>

---

## ⚡ Menjalankan di Lokal

**Prasyarat:** Node.js 20+ dan npm.

### Opsi A — Tanpa Docker (PostgreSQL 16 lokal otomatis)
```sh
npm install
npm run db:local        # jalankan di terminal 1 (biarkan aktif)
```

Di terminal 2:
```sh
npm run db:migrate
npm run db:seed
npm run dev
```

### Opsi B — Dengan Docker
```sh
npm install
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Buka **http://localhost:5173** (API berjalan di `http://localhost:4000`).

---

## 👤 Akun Demo

Setelah menjalankan `npm run db:seed`, klik tombol **Isi akun demo** di halaman login atau gunakan akun berikut:

| Nama | Email | Password |
|---|---|---|
| Rina | `demo@kaskos.app` | `Demo1234!` |
| Dimas | `dimas@kaskos.app` | `Demo1234!` |
| Sari | `sari@kaskos.app` | `Demo1234!` |

Grup contoh **Geng Kos** tersedia dengan kode undangan `GENGKS`.

---

## 📜 Skrip Utama

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server Express & frontend Vite bersamaan |
| `npm run db:local` | Menjalankan PostgreSQL 16 lokal tanpa Docker |
| `npm run db:migrate` | Menerapkan migrasi database Prisma |
| `npm run db:seed` | Mengisi data demo deterministik |
| `npm test` | Menjalankan seluruh tes unit & integrasi PostgreSQL (`kaskos_test`) |
| `npm run build` | Build frontend produksi + PWA Service Worker & Prisma Client |
| `npm start` | Menjalankan server produksi (`NODE_ENV=production`) |
| `npm run format` | Merapikan seluruh kode dengan Prettier |

---

## 📁 Struktur Singkat

```text
KasKos/
├── client/   # React + Vite + PWA Service Worker
├── server/   # Express API, Prisma Schema & Migrations, Vitest Suite
├── scripts/  # Setup, Embedded Postgres lokal, & Test Runner
└── docs/     # Aset pratinjau aplikasi
```
