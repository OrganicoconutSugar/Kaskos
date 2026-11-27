# PRD — KasKos: Keuangan Anak Kos + Split Bill

> **Versi:** 1.0 · **Status:** Siap dibangun · **Platform:** Web mobile-first (PWA)
> **Bahasa UI:** Indonesia (id-ID) · **Mata uang:** Rupiah (IDR) · **Zona waktu:** Asia/Jakarta

---

## 0. Instruksi untuk AI Builder (BACA DULU)

Dokumen ini adalah satu-satunya sumber kebenaran. Tugasmu: **membangun project yang langsung jalan** dari dokumen ini tanpa bertanya balik.

1. Ikuti **Bagian 17 (Urutan Pembangunan)** secara berurutan. Jangan lompat fase.
2. Jika ada hal yang tidak dijelaskan, pilih opsi paling sederhana yang konsisten dengan dokumen ini dan catat di `README.md` bagian "Asumsi".
3. Semua uang disimpan sebagai **integer Rupiah** (tidak pernah float).
4. UI harus mengikuti **Bagian 5 (Design System)** dan **Bagian 6 (Spesifikasi Halaman)**. Referensi visual: dashboard bergaya bento pastel (kartu putih membulat besar, aksen lime, pink, biru, tab pill, donut chart, deretan tile emoji).
5. Seluruh teks antarmuka dalam bahasa Indonesia. Nama variabel, endpoint, dan kode dalam bahasa Inggris.
6. Hasil akhir harus bisa dijalankan dengan: `npm install` → `docker compose up -d` → `npm run db:migrate` → `npm run db:seed` → `npm run dev`.
7. **Jangan** memproses pembayaran sungguhan. Aplikasi hanya mencatat utang dan pelunasan manual.
8. Selesaikan semua item **Definition of Done (Bagian 19)** sebelum menyatakan selesai.

---

## 1. Ringkasan Produk

**KasKos** adalah aplikasi web (PWA) untuk anak kos yang menyatukan dua kebutuhan:

| Modul | Sifat | Fungsi |
|---|---|---|
| **Keuangan Pribadi** | Privat | Catat pemasukan/pengeluaran, budget per kategori, estimasi uang bertahan sampai tanggal kiriman berikutnya |
| **Split Bill Grup** | Sosial | Patungan dengan teman kos/kelas, hitung siapa utang ke siapa, sederhanakan utang, catat pelunasan |

**Pembeda utama:**
1. **Estimasi bertahan** — "Uangmu cukup sampai tanggal berapa" berdasarkan kebiasaan belanja nyata.
2. **Porsi split bill otomatis masuk catatan pribadi** — pengeluaran pribadi hanya sebesar bagianmu, bukan total tagihan.
3. **Money Mood** — status kondisi dompet harian berupa tile emoji (terinspirasi mood tracker), sehingga mencatat keuangan terasa ringan, bukan seperti laporan akuntansi.

**Tagline:** *"Uang kiriman cukup, patungan tanpa ribet."*

---

## 2. Tujuan, Target, dan Metrik

### 2.1 Tujuan
- Membantu mahasiswa perantau mengatur uang bulanan agar cukup sampai kiriman berikutnya.
- Menghilangkan kerumitan patungan dan lupa siapa yang belum bayar.
- Menjadi project portofolio full-stack yang rapi, aman, dan siap dipakai pengguna nyata.

### 2.2 Persona

**Rina (21), mahasiswa semester 5.** Kiriman ortu Rp1.500.000/bulan setiap tanggal 5. Tinggal di kos bareng 4 teman. Sering kehabisan uang di minggu terakhir. Sering menalangi makan bareng dan lupa menagih.

**Dimas (20), teman kos Rina.** Tidak mau repot unduh aplikasi baru; hanya mau klik link dari grup WhatsApp, lihat utangnya, lalu tandai lunas.

### 2.3 Metrik Keberhasilan (beta)
| Metrik | Target |
|---|---|
| Pengguna beta aktif | ≥ 10 orang |
| Rata-rata transaksi dicatat per pengguna per minggu | ≥ 8 |
| Waktu mencatat 1 transaksi lewat "Catat Cepat" | ≤ 10 detik |
| Grup split bill aktif | ≥ 3 |
| Skor Lighthouse (mobile) Performance / PWA / Accessibility | ≥ 85 / 100 / ≥ 90 |

---

## 3. Ruang Lingkup

### 3.1 Termasuk (MVP)
Autentikasi, multi-dompet, kategori kustom, transaksi (CRUD + filter + export CSV), budget per periode, dashboard, Money Mood, estimasi bertahan, saran hemat berbasis aturan, grup + anggota tamu, tagihan (4 mode bagi), saldo + simplify debts, pelunasan, pengingat manual, notifikasi dalam aplikasi, laporan bulanan, pengaturan, PWA.

### 3.2 Tidak Termasuk (Out of Scope)
Pembayaran/transfer sungguhan, integrasi bank/e-wallet, OCR struk, web push notification, transaksi berulang otomatis, transfer antar dompet, multi-mata-uang, aplikasi native, mode gelap, penggabungan akun tamu ke akun asli. (Boleh dicatat sebagai roadmap di README.)

---

## 4. Tech Stack (Wajib Sesuai)

Node.js **20 LTS**. Monorepo dengan **npm workspaces**: `client/` dan `server/`.

### 4.1 Frontend (`client/`)
| Kebutuhan | Paket |
|---|---|
| Build | `vite@5`, `@vitejs/plugin-react` |
| UI | `react@18`, `react-dom@18` (JavaScript + JSX, tanpa TypeScript) |
| Routing | `react-router-dom@6` |
| Data fetching | `@tanstack/react-query@5` |
| Form | `react-hook-form@7`, `@hookform/resolvers`, `zod@3` |
| Styling | `tailwindcss@3.4`, `postcss`, `autoprefixer` |
| Chart | `recharts@2` |
| Ikon | `lucide-react` |
| Tanggal | `dayjs` (locale `id`, plugin `utc`, `timezone`, `relativeTime`) |
| Toast | `sonner` |
| Animasi | `framer-motion@11` (ringan, hanya transisi masuk kartu & modal) |
| Font | `@fontsource-variable/plus-jakarta-sans` |
| PWA | `vite-plugin-pwa@0.20` |

### 4.2 Backend (`server/`)
| Kebutuhan | Paket |
|---|---|
| Server | `express@4` (ESM, `"type": "module"`) |
| ORM + DB | `prisma@5`, `@prisma/client@5`, **PostgreSQL 16** |
| Validasi | `zod@3` |
| Auth | `bcryptjs` (cost 12), `jsonwebtoken`, `cookie-parser` |
| Keamanan | `helmet`, `cors`, `express-rate-limit` |
| Upload | `multer` (disk lokal) |
| Tanggal | `dayjs` |
| Logging | `morgan` |
| Test | `vitest`, `supertest` |
| Dev | `nodemon` |

### 4.3 Infrastruktur Lokal
`docker-compose.yml` di root:

```yaml
services:
  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_USER: kaskos
      POSTGRES_PASSWORD: kaskos
      POSTGRES_DB: kaskos
    ports: ["5432:5432"]
    volumes: ["kaskos_pg:/var/lib/postgresql/data"]
volumes:
  kaskos_pg:
```

### 4.4 Environment Variables

`server/.env.example` (salin ke `.env`):
```
DATABASE_URL="postgresql://kaskos:kaskos@localhost:5432/kaskos?schema=public"
JWT_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
PORT=4000
NODE_ENV=development
CLIENT_ORIGIN="http://localhost:5173"
COOKIE_SECURE=false
UPLOAD_DIR="./uploads"
TZ="Asia/Jakarta"
```

Client **tidak** butuh env: pada dev, Vite memproxy `/api` dan `/uploads` ke `http://localhost:4000`. Pada produksi, Express menyajikan `client/dist` dan fallback SPA, sehingga satu domain (cookie aman, tanpa CORS).

### 4.5 Script Root (`package.json`)
```json
{
  "workspaces": ["client", "server"],
  "scripts": {
    "dev": "concurrently -n server,client -c blue,green \"npm run dev -w server\" \"npm run dev -w client\"",
    "build": "npm run build -w client && npm run prisma:generate -w server",
    "start": "npm run start -w server",
    "db:migrate": "npm run db:migrate -w server",
    "db:seed": "npm run db:seed -w server",
    "test": "npm run test -w server"
  }
}
```
(Tambahkan `concurrently` sebagai devDependency root.)

---

## 5. Design System (Referensi: Dashboard Pastel Bento)

### 5.1 Karakter Visual
Bersih, ramah, "lembut". Kartu putih dengan sudut sangat membulat di atas latar krem-sage. Blok warna pastel besar (lime, pink) untuk sorotan utama. Elemen berbentuk pill (tab, chip tanggal, tombol ikon). Chart sederhana (donut, sparkline). Deretan tile emoji berwarna sebagai indikator status. Tombol aksi utama bergradien lime → pink.

### 5.2 Design Tokens

`client/tailwind.config.js`:
```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: '#E9EBDA',
        card: '#FFFFFF',
        surface: '#F6F6F4',
        line: '#ECECE6',
        ink: '#111111',
        mute: '#8A8A8A',
        lime: { DEFAULT: '#D9EC5B', deep: '#B9D12E', soft: '#EEF6B0' },
        blush: { DEFAULT: '#F8CDF8', soft: '#FCE8FC' },
        sky: { DEFAULT: '#6DB6D3', soft: '#D8EDF5' },
        coral: { DEFAULT: '#F4512C', soft: '#FDE0D8' },
        sun: { DEFAULT: '#F8C531', soft: '#FDF1C8' },
      },
      borderRadius: { card: '28px', tile: '20px', pill: '9999px' },
      boxShadow: {
        card: '0 1px 0 rgba(0,0,0,.02), 0 8px 24px rgba(17,17,17,.04)',
        pop: '0 12px 32px rgba(17,17,17,.12)',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'] },
      backgroundImage: {
        'grad-cta': 'linear-gradient(90deg, #D9EC5B 0%, #F5D0E6 100%)',
        'grad-lime-pink': 'linear-gradient(135deg, #D9EC5B 0%, #F8CDF8 100%)',
      },
    },
  },
  plugins: [],
};
```

### 5.3 Tipografi
Font: **Plus Jakarta Sans**. Judul besar 700 (greeting 40px desktop / 28px mobile, tracking −0.02em). Judul kartu 600 (20px). Teks isi 400–500 (14–16px). Angka uang besar 700 dengan `tabular-nums`. Label kecil 12px warna `mute`.

### 5.4 Komponen Dasar (di `client/src/components/ui/`)

| Komponen | Spesifikasi |
|---|---|
| `Card` | `bg-card rounded-card shadow-card p-5 md:p-6`. Varian: `lime` (bg-lime), `blush` (bg-blush), `surface` (bg-surface, tanpa shadow). |
| `PillTabs` | Deretan tombol pill, border `line`, aktif: border `lime-deep` + bg putih; tinggi 44px; bisa scroll horizontal di mobile. |
| `IconPillButton` | Lingkaran 52px; aktif: `bg-grad-lime-pink` dengan ikon hitam; non-aktif: putih + border `line`. |
| `DateChip` | Pill kecil berisi tanggal; hari ini ber-border lime-deep dan teks "Hari ini, 6 Nov". |
| `CtaButton` | Tinggi 64px, `rounded-pill`, `bg-grad-cta`, teks 600 dengan ikon di kanan. Hover naik 1px. Disabled: opacity .5. |
| `RoundAction` | Tombol bulat 48px bergradien lime→pink (untuk aksi di baris daftar). |
| `StatCard` | Kartu berwarna (lime/blush), ikon bulat putih di kiri atas, tombol kecil di kanan atas, label kecil, nilai besar di bawah. |
| `MoodTile` | Kotak 48×48 `rounded-tile` dengan warna latar sesuai status + emoji; di bawahnya label hari 12px. |
| `ListRow` | Latar `surface`, `rounded-[24px]`, ikon kotak 56px di kiri, judul + subjudul, aksi di kanan, garis progress tipis di bawah (lime). |
| `Donut` | Recharts `PieChart` dengan `innerRadius` 62%, `cornerRadius` 12, `paddingAngle` 3, ikon bulat kecil di tepi segmen opsional. |
| `Modal/Sheet` | Desktop: modal tengah `rounded-card`. Mobile: bottom sheet dengan handle. Overlay hitam 40%. |
| `Skeleton` | Blok `bg-surface` animasi pulse, bentuk mengikuti kartu asli. |
| `EmptyState` | Emoji besar + judul + 1 kalimat + tombol aksi. |
| `Field/Input` | Tinggi 52px, `rounded-2xl`, border `line`, fokus: ring 2px `lime-deep`. Input uang diformat `1.250.000` otomatis, prefix "Rp". |

### 5.5 Money Mood (pengganti Mood Tracker)

Lima status berbasis rasio pengeluaran harian terhadap **batas harian ideal** (`dailyAllowance`, lihat Bagian 8.4):

| Status | Kode | Emoji | Latar tile | Rasio |
|---|---|---|---|---|
| Hemat | `SAVING` | 😎 | `sun` | ≤ 0.5 |
| Aman | `SAFE` | 🙂 | `lime` | > 0.5 – 1.0 |
| Waspada | `WARN` | 😬 | `blush` | > 1.0 – 1.3 |
| Kritis | `CRITICAL` | 😰 | `sky` | > 1.3 – 1.8 |
| Jebol | `BROKE` | 🤬 | `coral` | > 1.8 |
| Belum ada data | `NONE` | – | `surface` | tidak ada transaksi pengeluaran hari itu |

### 5.6 Grid dan Responsif
- Latar halaman `bg-page`. Shell utama: kontainer putih `rounded-[40px]` maks lebar 1440px, margin 16–24px, padding 24–40px (desktop). Di mobile tanpa kontainer luar, kartu langsung di atas `bg-page`.
- Breakpoint Tailwind: mobile `<768`, tablet `md`, desktop `lg ≥ 1024`.
- Desktop dashboard: 3 kolom `grid-cols-[1.25fr_1fr_1fr] gap-6`. Tablet: 2 kolom. Mobile: 1 kolom.
- Jarak: unit 4px; gap kartu 16 (mobile) / 24 (desktop).
- Tap target minimal 44px.

### 5.7 Motion
Kartu muncul `opacity 0→1, y 12→0` 250ms bertahap (stagger 40ms). Donut beranimasi saat mount (600ms). Hormati `prefers-reduced-motion` (matikan animasi).

---

## 6. Arsitektur Informasi dan Spesifikasi Halaman

### 6.1 Peta Rute

| Rute | Halaman | Akses |
|---|---|---|
| `/login`, `/register` | Autentikasi | Publik |
| `/` | Dashboard | Login |
| `/transaksi` | Daftar transaksi | Login |
| `/budget` | Budget periode berjalan | Login |
| `/grup` | Daftar grup + buat/gabung | Login |
| `/grup/:id` | Detail grup (tab: Tagihan, Saldo, Pelunasan, Anggota) | Anggota grup |
| `/grup/:id/tagihan/baru` | Wizard tagihan baru | Anggota grup |
| `/tagihan/:id` | Detail tagihan | Anggota grup |
| `/laporan` | Laporan bulanan | Login |
| `/pengaturan` | Profil, dompet, kategori, keamanan | Login |
| `/gabung/:code` | Gabung grup via link undangan (jika belum login → login dulu lalu kembali) | Login |
| `*` | 404 ramah | Publik |

### 6.2 App Shell

**Desktop (≥ md):** header atas:
- Kiri: logo — lingkaran-lingkaran lime/pink bertumpuk + teks **"KasKos"** dengan sorotan gradien lime→pink di belakang kata "Kos" (meniru gaya referensi).
- Tengah: 5 `IconPillButton` — Beranda (`Home`), Transaksi (`Wallet`), Budget (`Target`), Grup (`Users`), Laporan (`BarChart3`). Tooltip nama saat hover. Aktif = gradien lime-pink.
- Kanan: avatar bulat (inisial + warna dari `avatarColor`), tombol grid (`LayoutGrid`) → `/pengaturan`, tombol lonceng (`Bell`) dengan titik merah bila ada notifikasi belum dibaca → dropdown 10 notifikasi terbaru + "Tandai semua dibaca".

**Mobile (< md):** top bar ringkas (logo, lonceng, avatar). **Bottom nav** tetap: Beranda, Transaksi, **FAB "+" tengah** (membuka sheet Catat Cepat), Grup, Laporan. Budget dan Pengaturan diakses lewat kartu di dashboard / avatar.

### 6.3 Dashboard (`/`) — Halaman Utama

Wireframe desktop:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◎ KasKos        [🏠][💳][🎯][👥][📊]                      (👤) [▦] [🔔•]      │
│                                                                              │
│ Selamat pagi, Rina ☀️                           [🔍 Cari transaksi…     ][🎤]│
│ (Semua)(Pengeluaran)(Pemasukan)(Split Bill)     ‹ 4  5  6[Hari ini] 7  8 › │
│                                                                              │
│ ┌ HERO (blush) ───────────┐ ┌ Sisa Uang (lime)┐┌ Skor Hemat (blush)┐ ┌ Mood │
│ │ Uangmu bertahan          │ │ ⏳        ★    ││ 😊            +  │ │Riwayat│
│ │  12 hari                 │ │ Sisa Uang      ││ Skor Hemat       │ │ 😎🙂😬│
│ │ sampai 18 Nov · gajian   │ │ Rp1.250.000    ││ 7/10             │ │ 😰🤬🙂│
│ │ 24 Nov → kurang 6 hari   │ └────────────────┘└──────────────────┘ ├───────┤
│ │ [━━━━━━━━░░░] (＋ Catat) │ ┌ Ringkasan Budget ───────────────────┐ │Catat  │
│ └──────────────────────────┘ │ Target Rp1,5jt   ◖donut◗            │ │Cepat  │
│ ♡ Tagihan & Utang       →    │ Terpakai Rp1,1jt                    │ │ (arc  │
│ ┌ Makan bareng — Geng Kos ─┐ │ Sisa Rp400rb                        │ │ kate- │
│ │ 🍜 Kamu utang Rp35.000 (✓)│ │ Sen Sel Rab Kam Jum Sab Min (tile) │ │ gori) │
│ └──────────────────────────┘ └─────────────────────────────────────┘ │ Rp ___│
│ ┌ Galon — Geng Kos ────────┐ ┌ Split Bill ───┐┌ Tren 7 Hari ────────┐ │       │
│ │ 💧 Kamu ditalangi Rina (✓)│ │ ▮▮▮▮ blok     ││  ╱╲╱╲_╱  sparkline  │ │[Simpan│
│ └──────────────────────────┘ └───────────────┘└─────────────────────┘ │ ➜ ]   │
│ ┌ Transaksi Terbaru … ─────┐ ┌ Saran Hemat ──────────────────────────┐ │       │
│ └──────────────────────────┘ └───────────────────────────────────────┘ └───────┘
└──────────────────────────────────────────────────────────────────────────────┘
```

**Pemetaan komponen referensi → KasKos:**

| Elemen di referensi | Diganti menjadi | Data |
|---|---|---|
| Sapaan "Good morning, Emma ☀️" | "Selamat pagi/siang/sore/malam, {nama} ☀️/🌤️/🌇/🌙" | jam lokal Asia/Jakarta |
| Tab Activity / Mood / Food / Sleep | Tab filter **Semua / Pengeluaran / Pemasukan / Split Bill** (memfilter daftar "Transaksi Terbaru") | state UI |
| Kartu hero pink "Calm the Racing Mind" + tombol play | **Hero Estimasi Bertahan**: angka besar hari bertahan, tanggal perkiraan habis, bar progres periode, tombol bulat "＋ Catat" | `dashboard.survival` |
| Kartu lime "Focus Time 2h 15m" | **Sisa Uang** (total saldo semua dompet) | `dashboard.totalBalance` |
| Kartu pink "Mood Level 7/10" | **Skor Hemat X/10** (+ tombol "+" → ke `/budget`) | `dashboard.score` |
| "Emotional Check-ins" (donut + target/achieved/deficit + tile 7 hari) | **Ringkasan Budget**: donut per kategori + 3 baris (Target / Terpakai / Sisa) + tile Money Mood Senin–Minggu | `dashboard.budget`, `dashboard.dailyMoods` |
| Kartu "Intake / Deep Talk" (blok warna) | **Split Bill**: blok berwarna kecil, 1 blok = 1 tagihan aktif, warna = anggota yang menalangi; judul "Utang Aktif" + total | `dashboard.bills` |
| Kartu "Mental Effect / Very High" + garis | **Tren 7 Hari**: sparkline pengeluaran harian + label "Naik/Turun X% dari minggu lalu" | `dashboard.trend` |
| "Saved & Favorites" + baris dengan tombol pause | **Tagihan & Utang**: baris tagihan belum lunas dengan `RoundAction` (✓ Tandai Bayar / Lihat) | `dashboard.bills` |
| "Activity Suggestions" (+20) | **Saran Hemat**: baris saran berbasis aturan dengan lencana "+Rp15rb" | `dashboard.suggestions` |
| Deret tanggal 30 31 1 [Today, 2 Apr] 3 4 5 | **Date strip** 7 hari (3 lalu, hari ini, 3 depan); memilih tanggal mengatur tanggal pada "Catat Cepat" | state UI |
| "Mood History" (6 tile) | **Riwayat Money Mood** 6 hari terakhir | `dashboard.dailyMoods` |
| "Daily Reflection – What is your mood today?" + roda mood | **Catat Cepat** — "Habis berapa hari ini?" + roda kategori (arc) | form |
| Tombol gradien "Save Mood" | Tombol gradien **"Simpan Pengeluaran"** | POST transaksi |
| Kolom pencarian + mic | Pencarian transaksi (Enter → `/transaksi?q=`); tombol mic **disembunyikan** | – |

**Catat Cepat (detail):**
- Kontainer 320×320px. Lingkaran tengah (bg `lime-soft`, border lime) berisi input nominal besar (format Rupiah, `inputmode="numeric"`).
- Maks 5 kategori pengeluaran teratas (urut pemakaian terbanyak 30 hari terakhir) tampil sebagai bubble emoji 56px yang diposisikan **melengkung di busur atas** lingkaran tengah (sudut −150°, −110°, −90°, −70°, −30°) dengan garis putus-putus halus. Bubble terpilih: scale 1.15, ring lime-deep, label di bawah. Tersedia tombol "Lainnya ›" untuk memilih kategori lain via sheet.
- Di bawah: pilih dompet (dropdown kecil, default dompet default), catatan opsional (1 baris), dan toggle "Pemasukan" (mengganti kategori dengan kategori pemasukan).
- Tombol **Simpan Pengeluaran**. Setelah sukses: toast "Tercatat ✓", input direset, data dashboard di-refetch; bila ada peringatan budget, tampilkan toast kuning tambahan.
- Di mobile: konten ini muncul sebagai bottom sheet dari FAB, bukan kolom kanan.

**State loading/kosong/error:** Skeleton tiap kartu. Jika belum ada transaksi: hero menampilkan "Catat pengeluaran pertamamu untuk melihat estimasi" dan Money Mood semua `NONE`. Error → kartu dengan tombol "Coba lagi".

### 6.4 Transaksi (`/transaksi`)
- Header: judul, tombol "Tambah" (membuka form lengkap), tombol "Ekspor CSV".
- Filter (pill/dropdown): rentang tanggal (Periode ini / Bulan ini / 7 hari / Kustom), jenis, kategori, dompet, kolom cari (`q` pada catatan).
- Daftar dikelompokkan per tanggal ("Hari ini", "Kemarin", "Rab, 4 Nov"), tiap grup menampilkan total harian. Baris: ikon kategori, catatan, dompet, nominal (merah untuk pengeluaran `-Rp…`, hijau tua untuk pemasukan `+Rp…`). Baris dari split bill diberi lencana "Split Bill" dan tidak bisa ubah nominal/tanggal.
- Geser kiri/klik menu `⋯`: Ubah, Hapus (konfirmasi). Paginasi "Muat lebih banyak" (infinite query, 20 per halaman).

### 6.5 Budget (`/budget`)
- Kartu ringkasan periode: rentang tanggal periode (mis. "5 Nov – 4 Des"), total budget, total terpakai, sisa hari.
- Grid kartu per kategori pengeluaran: emoji, nama, `terpakai / budget`, progress bar (lime <80%, sun 80–99%, coral ≥100%), sisa. Klik → edit nominal budget (sheet) .
- Tombol "Atur Semua Budget": form massal; ada saran **"Bagi otomatis dari uang bulanan"** dengan proporsi default (Makan 40%, Kos & Listrik 15%, Transport 10%, Kuliah 10%, Pulsa & Data 5%, Laundry 5%, Nongkrong 10%, Lainnya 5%) yang bisa diubah sebelum disimpan.

### 6.6 Grup (`/grup`)
- Daftar kartu grup: emoji, nama, jumlah anggota, **saldo bersih kamu** ("Kamu ditagih Rp35.000" / "Kamu menagih Rp120.000" / "Lunas ✓").
- Tombol "Buat Grup" (nama, emoji) dan "Gabung dengan Kode" (6 karakter).

### 6.7 Detail Grup (`/grup/:id`)
- Header: emoji + nama, kode undangan (tombol salin) dan tombol **"Bagikan Link"** (menyalin `{origin}/gabung/{code}`; gunakan `navigator.share` bila tersedia).
- Tab **Tagihan**: daftar tagihan (judul, tanggal, total, penalang, porsi kamu). Tombol utama "＋ Tambah Tagihan".
- Tab **Saldo**: tiap anggota dengan saldo bersih (hijau = ditagih orang lain, merah = berutang). Bagian **"Saran Pelunasan"** (hasil simplify debts): "Dimas → Rina Rp35.000" dengan tombol "Catat Lunas" (membuka form pelunasan terisi) dan "Ingatkan".
- Tab **Pelunasan**: riwayat pelunasan (dari → ke, nominal, tanggal, bukti foto bila ada). Tombol "Catat Pelunasan" manual.
- Tab **Anggota**: daftar anggota (peran, tamu/akun), tombol "Tambah Teman (tanpa akun)" (isi nama), hapus anggota (hanya bila saldo 0), keluar grup.

### 6.8 Wizard Tagihan Baru (`/grup/:id/tagihan/baru`)
Stepper 4 langkah (indikator pill di atas):

1. **Info:** judul, tanggal (default hari ini), siapa yang menalangi (default kamu), kategori pribadi (untuk pencatatan porsi kamu), catatan, foto struk/bukti (opsional).
2. **Peserta:** centang anggota yang ikut (default semua).
3. **Cara Bagi:** 4 kartu pilihan:
   - **Rata** — masukkan total.
   - **Per Item** — tambah item (nama, harga, jumlah) lalu pilih siapa saja yang ikut tiap item; kolom "Biaya tambahan" (pajak/service/ongkir, boleh minus untuk diskon) dibagi proporsional.
   - **Persentase** — tiap peserta persen (total harus 100%); input total.
   - **Nominal Manual** — tiap peserta nominal (jumlah harus sama dengan total).
4. **Tinjau:** tabel porsi tiap orang, total, validasi (merah bila tidak cocok), tombol "Simpan Tagihan". Tampilkan pratinjau langsung (kalkulasi di klien memakai fungsi yang sama dengan server).

### 6.9 Detail Tagihan (`/tagihan/:id`)
Judul, penalang, total, tanggal, bukti foto, tabel item (bila per item), porsi tiap anggota, tombol Ubah/Hapus (hanya pembuat tagihan).

### 6.10 Laporan (`/laporan`)
Pemilih bulan (‹ Nov 2026 ›). Kartu ringkas: Total Pemasukan, Total Pengeluaran, Selisih, Rata-rata harian. Donut pengeluaran per kategori + daftar peringkat kategori. Bar chart 6 bulan terakhir (pemasukan vs pengeluaran). Insight teks (rule-based): kategori terboros, hari terboros, perbandingan dengan bulan lalu. Tombol Ekspor CSV.

### 6.11 Pengaturan (`/pengaturan`)
Section: **Profil** (nama, uang bulanan, tanggal kiriman 1–28, warna avatar), **Dompet** (tambah/ubah/arsipkan, set default), **Kategori** (tambah/ubah/arsipkan, emoji, warna), **Keamanan** (ganti password), **Keluar**. Tambahan: tombol "Pasang Aplikasi" bila event `beforeinstallprompt` tersedia.

### 6.12 Login / Register
Layout dua kolom desktop: kiri kartu pink-lime dengan logo, tagline, dan 3 poin manfaat; kanan form dalam kartu putih. Mobile: satu kolom. Register: nama, email, password (≥ 8 karakter, ada huruf dan angka), uang bulanan (opsional), tanggal kiriman (default 1). Setelah register: seed otomatis dompet "Tunai" (default) dan kategori bawaan lalu masuk ke dashboard dengan banner "Atur budget-mu" ke `/budget`.

---

## 7. Kebutuhan Fungsional

Prioritas: **P0** wajib MVP, **P1** sebaiknya ada.

### 7.1 Autentikasi (FR-AUTH)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-AUTH-1 | Register dengan email unik (case-insensitive, disimpan lowercase). | P0 |
| FR-AUTH-2 | Login → JWT 7 hari di cookie `httpOnly`, `SameSite=Lax`, `Secure` bila `COOKIE_SECURE=true`. | P0 |
| FR-AUTH-3 | `GET /api/auth/me` mengembalikan profil; klien mengarahkan ke `/login` bila 401. | P0 |
| FR-AUTH-4 | Logout menghapus cookie. | P0 |
| FR-AUTH-5 | Ganti password (butuh password lama). | P1 |
| FR-AUTH-6 | Rate limit login/register: 10 percobaan per 15 menit per IP. | P0 |

### 7.2 Dompet (FR-WAL)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-WAL-1 | CRUD dompet: nama, tipe (`CASH`/`BANK`/`EWALLET`), saldo awal. | P0 |
| FR-WAL-2 | Tepat satu dompet default per pengguna; mengubah default otomatis mencabut yang lama. | P0 |
| FR-WAL-3 | Saldo dihitung dari `initialBalance + Σpemasukan − Σpengeluaran` (tidak disimpan). | P0 |
| FR-WAL-4 | Dompet yang punya transaksi hanya bisa **diarsipkan**, bukan dihapus. Tidak bisa mengarsipkan dompet default. | P0 |

### 7.3 Kategori (FR-CAT)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-CAT-1 | Kategori bawaan saat register (lihat 9.3). Nama unik per pengguna per tipe. | P0 |
| FR-CAT-2 | CRUD kategori; kategori yang dipakai transaksi hanya bisa diarsipkan. | P0 |
| FR-CAT-3 | Atribut `budgetAmount` (per periode) hanya untuk kategori `EXPENSE`. | P0 |

### 7.4 Transaksi (FR-TRX)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-TRX-1 | Buat transaksi: tipe, nominal (integer 1 – 999.999.999), dompet, kategori (wajib & sesuai tipe), tanggal (default hari ini, tidak boleh > hari ini + 1), catatan ≤ 200 karakter. | P0 |
| FR-TRX-2 | Daftar dengan filter `from`, `to`, `type`, `categoryId`, `walletId`, `q`, paginasi. | P0 |
| FR-TRX-3 | Ubah dan hapus transaksi milik sendiri. Transaksi dengan `billShareId` hanya boleh ubah catatan, kategori, dompet. Menghapusnya diizinkan (porsi tetap ada di tagihan, hanya catatan pribadi yang hilang). | P0 |
| FR-TRX-4 | Setelah membuat pengeluaran, server mengecek ambang budget 80% dan 100% kategori pada periode berjalan; bila baru terlampaui, buat notifikasi `BUDGET_WARNING` (dedupe per kategori + periode + ambang) dan kembalikan `alerts` pada respons. | P0 |
| FR-TRX-5 | Ekspor CSV (kolom: tanggal, tipe, kategori, dompet, nominal, catatan) untuk rentang tertentu; BOM UTF-8 agar terbuka benar di Excel. | P1 |

### 7.5 Budget (FR-BUD)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-BUD-1 | Periode ditentukan oleh `payday` (Bagian 8.1). | P0 |
| FR-BUD-2 | Set budget per kategori; `PUT /api/budgets` menyimpan massal. | P0 |
| FR-BUD-3 | Ringkasan periode: budget, terpakai, sisa, persentase per kategori + total. | P0 |

### 7.6 Dashboard (FR-DASH)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-DASH-1 | Satu endpoint `GET /api/dashboard` mengembalikan seluruh data kartu (Bagian 10.4). | P0 |
| FR-DASH-2 | Estimasi bertahan dihitung sesuai 8.3. | P0 |
| FR-DASH-3 | Money Mood harian & Skor Hemat sesuai 8.4–8.5. | P0 |
| FR-DASH-4 | Saran Hemat berbasis aturan sesuai 8.6. | P1 |

### 7.7 Grup & Anggota (FR-GRP)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-GRP-1 | Buat grup: pembuat otomatis jadi `OWNER` + anggota; kode undangan 6 karakter huruf besar/angka unik (tanpa 0/O/1/I). | P0 |
| FR-GRP-2 | Gabung via kode atau link; satu akun hanya sekali per grup. | P0 |
| FR-GRP-3 | Tambah **anggota tamu** (hanya `displayName`, tanpa akun) oleh anggota mana pun. | P0 |
| FR-GRP-4 | Hapus anggota hanya bila saldo bersihnya 0 dan tidak menjadi penalang/peserta tagihan aktif yang belum diselesaikan. Owner bisa menghapus siapa pun yang memenuhi syarat; anggota hanya bisa keluar sendiri. | P0 |
| FR-GRP-5 | Hapus grup hanya oleh `OWNER` dan hanya bila semua saldo 0. | P1 |
| FR-GRP-6 | Seluruh endpoint grup memverifikasi bahwa pemanggil adalah anggota grup (403 jika bukan). | P0 |

### 7.8 Tagihan (FR-BILL)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-BILL-1 | Buat tagihan dengan 4 mode bagi (`EQUAL`, `ITEMIZED`, `PERCENT`, `EXACT`) memakai algoritma Bagian 8.2. **Invarian: Σporsi = total.** | P0 |
| FR-BILL-2 | Untuk tiap peserta yang punya akun, otomatis buat transaksi `EXPENSE` sebesar **porsinya** pada dompet default-nya, kategori sesuai pilihan pembuat (dipetakan ke kategori milik peserta dengan nama sama; jika tidak ada → "Lainnya"), tanggal = tanggal tagihan, catatan = judul tagihan, `billShareId` terisi. | P0 |
| FR-BILL-3 | Ubah tagihan (oleh pembuat): hitung ulang porsi dan sinkronkan transaksi terkait. Tagihan yang sudah dipakai pelunasan tetap boleh diubah, saldo dihitung ulang. | P1 |
| FR-BILL-4 | Hapus tagihan (soft delete `deletedAt`) oleh pembuat; transaksi terkait ikut dihapus; saldo dihitung ulang. | P0 |
| FR-BILL-5 | Notifikasi `BILL_ADDED` ke peserta yang punya akun (selain pembuat). | P1 |
| FR-BILL-6 | Upload bukti/struk (JPEG/PNG/WebP ≤ 2 MB). | P1 |

### 7.9 Saldo, Simplify Debts, Pelunasan (FR-SET)
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-SET-1 | Saldo bersih tiap anggota dihitung sesuai 8.7. | P0 |
| FR-SET-2 | Saran pelunasan memakai algoritma simplify debts (8.8). | P0 |
| FR-SET-3 | Catat pelunasan antar dua anggota (nominal > 0, dari ≠ ke) oleh anggota mana pun; notifikasi `SETTLEMENT_RECEIVED` ke penerima bila punya akun. | P0 |
| FR-SET-4 | Hapus pelunasan oleh pencatatnya maksimal 24 jam setelah dibuat. | P1 |
| FR-SET-5 | "Ingatkan": buat notifikasi `REMINDER` ke anggota yang berutang (bila punya akun); batasi 1 pengingat per pasangan per 24 jam. Untuk tamu, tampilkan teks siap salin ke WhatsApp. | P1 |

### 7.10 Notifikasi (FR-NOT)
Notifikasi dalam aplikasi saja (tabel `Notification`). Daftar, tandai dibaca, tandai semua dibaca. Klien melakukan polling `GET /api/notifications?unread=1` tiap 60 detik saat tab aktif (hanya mengambil jumlah dan 10 terbaru).

### 7.11 PWA (FR-PWA)
Dapat dipasang (manifest + service worker), shell aplikasi di-cache, banner "Kamu sedang offline" saat `navigator.onLine === false`, data GET terakhir tetap tampil (NetworkFirst). Aksi tulis saat offline ditolak dengan toast "Butuh koneksi untuk menyimpan".

---

## 8. Aturan Bisnis dan Algoritma

### 8.1 Periode
`payday` ∈ [1, 28]. Misal `payday = 5`, hari ini 6 Nov → periode **5 Nov – 4 Des**. Jika hari ini 3 Nov → periode **5 Okt – 4 Nov**.

```
start = tanggal ke-payday pada bulan ini; jika hari ini < payday → bulan sebelumnya
end   = start + 1 bulan − 1 hari
periodDays   = end − start + 1
elapsedDays  = hari ini − start + 1
daysToPayday = (end + 1) − hari ini        // hari tersisa sampai kiriman berikutnya
```

### 8.2 Pembagian Tagihan (integer, tanpa selisih)

**Prinsip:** semua porsi integer Rupiah; jumlah porsi **harus tepat sama** dengan total. Pembulatan memakai *largest remainder*; bila pecahan sama, sisa 1 rupiah diberikan mengikuti urutan array (penalang ditempatkan pertama).

```js
// server/src/lib/split.js  (dipakai juga di client lewat salinan identik di client/src/lib/split.js)
export function allocateByWeights(total, weights) {
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (!Number.isInteger(total) || total < 0) throw new Error('INVALID_TOTAL');
  if (sumW <= 0) throw new Error('INVALID_WEIGHTS');
  const raw = weights.map((w) => (total * w) / sumW);
  const base = raw.map(Math.floor);
  let rem = total - base.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - base[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < rem; k++) base[order[k].i] += 1;
  return base;
}
```

- **EQUAL:** `weights = peserta.map(() => 1)`; `total` dari input.
- **PERCENT:** persentase disimpan sebagai *basis points* (50% = 5000); wajib Σ = 10000; `weights = bps`.
- **EXACT:** nominal tiap peserta diinput; wajib Σ = total (jika tidak → error 422 `SHARES_MISMATCH`).
- **ITEMIZED:** untuk tiap item `harga × qty`, `allocateByWeights(itemTotal, assignees.map(() => 1))` lalu akumulasikan per anggota → `subtotal[m]`. `extraAmount` (bisa negatif) dialokasikan: `allocateByWeights(Math.abs(extra), subtotals)` lalu tanda mengikuti `extra`. `total = Σ item + extra` (dihitung server, abaikan total dari klien). Item tanpa peserta → error 422. Bila `total ≤ 0` → error 422.

### 8.3 Estimasi Bertahan
```
totalBalance = Σ saldo semua dompet non-arsip
window       = min(7, elapsedDays) hari terakhir sampai hari ini (inklusif)
avgDaily     = Σ pengeluaran pada window / window
```
- Jika `avgDaily == 0` → `survival = null` (tampilkan "Belum cukup data").
- `survivalDays = floor(totalBalance / avgDaily)` (minimal 0).
- `runsOutOn = hari ini + survivalDays`.
- `enough = survivalDays >= daysToPayday`.
- `shortfallDays = max(0, daysToPayday − survivalDays)`.
- `safeDailyLimit = floor(totalBalance / max(daysToPayday, 1))`.

Payload `survival`: `{ survivalDays, runsOutOn, enough, shortfallDays, safeDailyLimit, daysToPayday, avgDaily, periodProgress }` dengan `periodProgress = elapsedDays / periodDays` (0–1).

Teks hero: jika `enough` → "Aman sampai kiriman berikutnya 🎉" (angka besar = `daysToPayday` hari tersisa); jika tidak → "Uangmu bertahan {survivalDays} hari" dan baris kedua "sampai {runsOutOn} · kurang {shortfallDays} hari dari kiriman".

### 8.4 Money Mood Harian
```
totalBudget    = Σ budgetAmount kategori EXPENSE; jika 0 → monthlyAllowance; jika 0 juga → status NONE semua.
dailyAllowance = totalBudget / periodDays
ratio(day)     = pengeluaran(day) / dailyAllowance     // pengeluaran harian pribadi (porsi), bukan total split bill
status         = lihat tabel 5.5; hari tanpa pengeluaran → NONE
```
Dashboard mengembalikan 7 hari terakhir (Senin–Minggu untuk tile minggu berjalan dan 6 hari terakhir untuk "Riwayat Money Mood").

### 8.5 Skor Hemat (0–10)
```
spentPct   = totalSpentPeriod / totalBudget
elapsedPct = elapsedDays / periodDays
pace       = spentPct / elapsedPct          // 1.0 = sesuai ritme
score      = round(clamp(10 * (1 − max(0, pace − 0.7) / 0.9), 0, 10))
```
`null` bila `totalBudget == 0` atau `elapsedDays == 0`. Label: ≥ 8 "Hebat", 5–7 "Lumayan", 3–4 "Hati-hati", ≤ 2 "Darurat".

### 8.6 Saran Hemat (aturan, maks 3 saran, urut prioritas)
1. **Utang jatuh tempo:** jika pengguna punya saldo negatif di grup mana pun → `{ icon: '🤝', title: 'Lunasi utang ke {nama}', subtitle: '{grup}', delta: jumlah, direction: 'down' }`.
2. **Tidak cukup sampai kiriman:** jika `enough == false` → `{ icon: '📉', title: 'Batasi belanja Rp{safeDailyLimit}/hari', subtitle: 'Biar cukup sampai {tanggal kiriman}', delta: (avgDaily − safeDailyLimit), direction: 'up' }`.
3. **Kategori boros:** kategori dengan `spent/budget` terbesar yang `> elapsedPct + 0.15` → `{ icon: emoji kategori, title: 'Kurangi {kategori}', subtitle: 'Sudah {pct}% dari budget', delta: sisa budget per sisa hari }`.
4. **Pujian:** kategori dengan `spent/budget < elapsedPct − 0.25` → `{ icon: '👏', title: '{kategori} hemat!', subtitle: 'Hemat Rp{x} dari ritme budget', delta: x, direction: 'up' }`.
5. Bila tidak ada → satu saran generik "Catat pengeluaran tiap hari supaya estimasi lebih akurat".

### 8.7 Saldo Bersih Grup
Untuk anggota `m` (hanya tagihan dengan `deletedAt = null`):
```
net[m] = Σ bill.total (dibayar oleh m)
       − Σ share.amount (m)
       + Σ settlement.amount (dari m)
       − Σ settlement.amount (ke m)
```
`net > 0` = anggota ditagih/ia menagih orang lain (piutang); `net < 0` = berutang. Invarian: `Σ net = 0`.

### 8.8 Simplify Debts
```js
// server/src/lib/debts.js
export function simplifyDebts(nets /* { memberId: integer } */) {
  const creditors = [], debtors = [];
  for (const [id, n] of Object.entries(nets)) {
    if (n > 0) creditors.push({ id, amt: n });
    else if (n < 0) debtors.push({ id, amt: -n });
  }
  const cmp = (a, b) => b.amt - a.amt || a.id.localeCompare(b.id);
  creditors.sort(cmp); debtors.sort(cmp);
  const out = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    out.push({ from: debtors[i].id, to: creditors[j].id, amount: pay });
    debtors[i].amt -= pay; creditors[j].amt -= pay;
    if (debtors[i].amt === 0) i++;
    if (creditors[j].amt === 0) j++;
  }
  return out; // maksimal (n − 1) transfer; Σ amount = Σ net positif
}
```

### 8.9 Pencatatan Split Bill ke Keuangan Pribadi (basis akrual)
Pengeluaran pribadi dicatat **sebesar porsi** saat tagihan dibuat, baik untuk penalang maupun peserta. Pelunasan **tidak** membuat transaksi pribadi (hanya mengubah saldo grup). Konsekuensi yang harus dijelaskan di UI (tooltip kecil pada kartu Saldo): "Pengeluaran split bill dicatat sesuai porsimu. Uang yang kamu talangi untuk orang lain belum terhitung sebagai pengeluaran."

### 8.10 Format
- Rupiah: `new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` → `Rp1.250.000`. Ringkas pada chart: `1,2jt`, `450rb`.
- Tanggal: `dayjs` locale `id`; "Hari ini", "Kemarin", selain itu "Rab, 4 Nov".
- Tanggal transaksi/tagihan disimpan sebagai `DATE` (tanpa jam). "Hari ini" dihitung di zona Asia/Jakarta di server (`TZ=Asia/Jakarta`) dan di klien (dayjs timezone).

---

## 9. Model Data

### 9.1 Prisma Schema (`server/prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum TxType      { INCOME EXPENSE }
enum WalletType  { CASH BANK EWALLET }
enum SplitMode   { EQUAL ITEMIZED PERCENT EXACT }
enum MemberRole  { OWNER MEMBER }
enum NotifType   { BUDGET_WARNING BILL_ADDED SETTLEMENT_RECEIVED REMINDER }

model User {
  id               String   @id @default(cuid())
  name             String
  email            String   @unique
  passwordHash     String
  avatarColor      String   @default("#D9EC5B")
  monthlyAllowance Int      @default(0)
  payday           Int      @default(1)
  createdAt        DateTime @default(now())

  wallets       Wallet[]
  categories    Category[]
  transactions  Transaction[]
  memberships   GroupMember[]
  notifications Notification[]
}

model Wallet {
  id             String     @id @default(cuid())
  userId         String
  name           String
  type           WalletType @default(CASH)
  initialBalance Int        @default(0)
  isDefault      Boolean    @default(false)
  archivedAt     DateTime?
  createdAt      DateTime   @default(now())

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@index([userId])
}

model Category {
  id           String    @id @default(cuid())
  userId       String
  name         String
  type         TxType    @default(EXPENSE)
  icon         String    @default("🎲")
  color        String    @default("#D9EC5B")
  budgetAmount Int       @default(0)
  sortOrder    Int       @default(0)
  archivedAt   DateTime?

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@unique([userId, type, name])
  @@index([userId])
}

model Transaction {
  id          String   @id @default(cuid())
  userId      String
  walletId    String
  categoryId  String
  type        TxType
  amount      Int
  note        String   @default("")
  date        DateTime @db.Date
  billShareId String?  @unique
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  wallet    Wallet     @relation(fields: [walletId], references: [id])
  category  Category   @relation(fields: [categoryId], references: [id])
  billShare BillShare? @relation(fields: [billShareId], references: [id], onDelete: SetNull)

  @@index([userId, date])
  @@index([userId, categoryId, date])
}

model Group {
  id          String   @id @default(cuid())
  name        String
  emoji       String   @default("🏠")
  inviteCode  String   @unique
  createdAt   DateTime @default(now())

  members     GroupMember[]
  bills       Bill[]
  settlements Settlement[]
}

model GroupMember {
  id          String     @id @default(cuid())
  groupId     String
  userId      String?
  displayName String
  role        MemberRole @default(MEMBER)
  joinedAt    DateTime   @default(now())
  removedAt   DateTime?

  group  Group @relation(fields: [groupId], references: [id], onDelete: Cascade)
  user   User? @relation(fields: [userId], references: [id], onDelete: SetNull)

  billsPaid          Bill[]               @relation("BillPayer")
  billsCreated       Bill[]               @relation("BillCreator")
  shares             BillShare[]
  itemAssignments    BillItemAssignee[]
  settlementsFrom    Settlement[]         @relation("SettleFrom")
  settlementsTo      Settlement[]         @relation("SettleTo")
  settlementsCreated Settlement[]         @relation("SettleCreator")

  @@unique([groupId, userId])
  @@index([groupId])
}

model Bill {
  id          String    @id @default(cuid())
  groupId     String
  title       String
  total       Int
  extraAmount Int       @default(0)
  splitMode   SplitMode
  paidById    String
  createdById String
  date        DateTime  @db.Date
  categoryName String   @default("Lainnya")
  note        String    @default("")
  receiptUrl  String?
  deletedAt   DateTime?
  createdAt   DateTime  @default(now())

  group     Group       @relation(fields: [groupId], references: [id], onDelete: Cascade)
  paidBy    GroupMember @relation("BillPayer", fields: [paidById], references: [id])
  createdBy GroupMember @relation("BillCreator", fields: [createdById], references: [id])
  items     BillItem[]
  shares    BillShare[]

  @@index([groupId, date])
}

model BillItem {
  id     String @id @default(cuid())
  billId String
  name   String
  price  Int
  qty    Int    @default(1)

  bill      Bill               @relation(fields: [billId], references: [id], onDelete: Cascade)
  assignees BillItemAssignee[]
}

model BillItemAssignee {
  itemId   String
  memberId String

  item   BillItem    @relation(fields: [itemId], references: [id], onDelete: Cascade)
  member GroupMember @relation(fields: [memberId], references: [id])

  @@id([itemId, memberId])
}

model BillShare {
  id       String @id @default(cuid())
  billId   String
  memberId String
  amount   Int
  bps      Int?   // basis points, hanya mode PERCENT

  bill        Bill         @relation(fields: [billId], references: [id], onDelete: Cascade)
  member      GroupMember  @relation(fields: [memberId], references: [id])
  transaction Transaction?

  @@unique([billId, memberId])
}

model Settlement {
  id           String   @id @default(cuid())
  groupId      String
  fromMemberId String
  toMemberId   String
  amount       Int
  note         String   @default("")
  proofUrl     String?
  date         DateTime @db.Date
  createdById  String
  createdAt    DateTime @default(now())

  group     Group       @relation(fields: [groupId], references: [id], onDelete: Cascade)
  from      GroupMember @relation("SettleFrom", fields: [fromMemberId], references: [id])
  to        GroupMember @relation("SettleTo", fields: [toMemberId], references: [id])
  createdBy GroupMember @relation("SettleCreator", fields: [createdById], references: [id])

  @@index([groupId, date])
}

model Notification {
  id        String    @id @default(cuid())
  userId    String
  type      NotifType
  title     String
  body      String    @default("")
  data      Json?
  readAt    DateTime?
  createdAt DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, readAt, createdAt])
}
```

### 9.2 Catatan Integritas
- Semua operasi yang menyentuh lebih dari satu tabel (buat/ubah/hapus tagihan, register) memakai `prisma.$transaction`.
- Nominal selalu `Int`. Validasi Zod: `z.number().int().min(1).max(999_999_999)`.
- Hapus tagihan: soft delete `Bill.deletedAt`, hapus `Transaction` terkait via `billShareId`.

### 9.3 Data Bawaan Saat Register
**Dompet:** `Tunai` (CASH, default, saldo awal 0).

**Kategori EXPENSE** (icon, color): Makan 🍜 `#F4512C` · Kos & Listrik 🏠 `#6DB6D3` · Laundry 🧺 `#D9EC5B` · Transport 🛵 `#F8C531` · Kuliah 📚 `#B9D12E` · Pulsa & Data 📱 `#F8CDF8` · Nongkrong ☕ `#E8A87C` · Lainnya 🎲 `#8A8A8A`.

**Kategori INCOME:** Kiriman Ortu 💌 · Gaji/Freelance 💼 · Lainnya 🎁.

---

## 10. Spesifikasi API

### 10.1 Konvensi
- Base: `/api`. JSON. Autentikasi via cookie `kaskos_token`.
- Sukses: `{ "data": ... , "meta"?: { page, limit, total } }`.
- Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details"?: [...] } }`.
- Kode HTTP: 200/201 sukses, 400 `BAD_REQUEST`, 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`, 422 `VALIDATION_ERROR`/aturan bisnis, 429 `RATE_LIMITED`, 500 `INTERNAL`.
- Validasi memakai Zod di middleware `validate(schema)`. Pesan error dalam bahasa Indonesia.
- Semua query data **wajib** difilter `userId` pemanggil (atau keanggotaan grup). Tidak boleh ada akses lintas pengguna.

### 10.2 Endpoint

**Auth & Profil**
| Method | Path | Deskripsi |
|---|---|---|
| POST | `/auth/register` | `{name,email,password,monthlyAllowance?,payday?}` → buat user + seed → set cookie |
| POST | `/auth/login` | `{email,password}` → set cookie |
| POST | `/auth/logout` | hapus cookie |
| GET | `/auth/me` | profil |
| PATCH | `/me` | `{name?,monthlyAllowance?,payday?,avatarColor?}` |
| PATCH | `/me/password` | `{currentPassword,newPassword}` |

**Dompet & Kategori**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/wallets` | daftar + `balance` terhitung |
| POST | `/wallets` | `{name,type,initialBalance?,isDefault?}` |
| PATCH | `/wallets/:id` | ubah (termasuk `isDefault`, `archived`) |
| DELETE | `/wallets/:id` | hanya bila tanpa transaksi; jika ada → 409 (gunakan arsip) |
| GET | `/categories?type=` | daftar |
| POST | `/categories` | `{name,type,icon,color,budgetAmount?}` |
| PATCH | `/categories/:id` | ubah/arsip |
| DELETE | `/categories/:id` | hanya bila tanpa transaksi, selain itu 409 |

**Transaksi**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/transactions` | query: `from,to,type,categoryId,walletId,q,page,limit` |
| POST | `/transactions` | `{type,amount,walletId,categoryId,date?,note?}` → `{ transaction, alerts: [{categoryId,categoryName,threshold:80|100}] }` |
| GET | `/transactions/:id` | detail |
| PATCH | `/transactions/:id` | ubah |
| DELETE | `/transactions/:id` | hapus |
| GET | `/transactions/export.csv` | `from,to` |

**Budget**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/budgets/summary` | `{ period, totalBudget, totalSpent, items: [{categoryId,name,icon,color,budget,spent,pct}] }` |
| PUT | `/budgets` | `{ items: [{categoryId, budgetAmount}] }` |

**Dashboard & Laporan**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/dashboard` | lihat 10.4 |
| GET | `/reports/monthly?month=YYYY-MM` | ringkasan, per kategori, per hari, insight |
| GET | `/reports/trend?months=6` | pemasukan vs pengeluaran per bulan |

**Grup**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/groups` | grup milik pengguna + `myNet` |
| POST | `/groups` | `{name,emoji?}` |
| POST | `/groups/join` | `{inviteCode}` |
| GET | `/groups/:id` | `{ group, members, nets, suggestions }` |
| PATCH | `/groups/:id` | `{name?,emoji?}` (OWNER) |
| DELETE | `/groups/:id` | OWNER, semua saldo 0 |
| POST | `/groups/:id/members` | `{displayName}` → anggota tamu |
| DELETE | `/groups/:id/members/:memberId` | lihat FR-GRP-4 |
| POST | `/groups/:id/leave` | keluar |
| POST | `/groups/:id/remind` | `{memberId}` |

**Tagihan & Pelunasan**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/groups/:id/bills` | paginasi |
| POST | `/groups/:id/bills` | lihat 10.3 |
| GET | `/bills/:id` | detail + item + porsi |
| PATCH | `/bills/:id` | seperti POST (pembuat saja) |
| DELETE | `/bills/:id` | pembuat saja |
| GET | `/groups/:id/settlements` | riwayat |
| POST | `/groups/:id/settlements` | `{fromMemberId,toMemberId,amount,date?,note?,proofUrl?}` |
| DELETE | `/settlements/:id` | pencatat, ≤ 24 jam |

**Notifikasi, Upload, Health**
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/notifications?unread=1` | `{ items, unreadCount }` |
| PATCH | `/notifications/:id/read` | |
| POST | `/notifications/read-all` | |
| POST | `/uploads` | multipart field `file` → `{ url: "/uploads/xxx.jpg" }` (auth, ≤ 2 MB, jpeg/png/webp, nama acak) |
| GET | `/health` | `{ status: "ok" }` |

### 10.3 Payload Tagihan
```json
{
  "title": "Makan malam bakso",
  "date": "2026-11-06",
  "paidByMemberId": "…",
  "categoryName": "Makan",
  "note": "",
  "receiptUrl": null,
  "splitMode": "ITEMIZED",
  "participantIds": ["m1", "m2", "m3"],
  "total": 90000,                       // wajib untuk EQUAL/PERCENT/EXACT; diabaikan di ITEMIZED
  "items": [                            // hanya ITEMIZED
    { "name": "Bakso urat", "price": 20000, "qty": 2, "assigneeIds": ["m1", "m2"] }
  ],
  "extraAmount": 5000,                  // ITEMIZED saja (boleh negatif)
  "percents": { "m1": 5000, "m2": 3000, "m3": 2000 },   // PERCENT, basis points
  "amounts":  { "m1": 30000, "m2": 30000, "m3": 30000 } // EXACT
}
```
Respons: tagihan lengkap dengan `shares: [{memberId, amount}]`.

### 10.4 Payload Dashboard
```json
{
  "data": {
    "user": { "name": "Rina", "monthlyAllowance": 1500000, "payday": 5 },
    "period": { "start": "2026-11-05", "end": "2026-12-04", "periodDays": 30, "elapsedDays": 2, "daysToPayday": 28 },
    "totalBalance": 1250000,
    "survival": { "survivalDays": 12, "runsOutOn": "2026-11-18", "enough": false, "shortfallDays": 16,
                  "safeDailyLimit": 44642, "daysToPayday": 28, "avgDaily": 104166, "periodProgress": 0.07 },
    "score": { "value": 7, "label": "Lumayan" },
    "budget": { "totalBudget": 1500000, "totalSpent": 250000, "remaining": 1250000,
                "byCategory": [{ "categoryId": "…", "name": "Makan", "icon": "🍜", "color": "#F4512C", "budget": 600000, "spent": 150000 }] },
    "dailyMoods": [{ "date": "2026-11-06", "weekday": "Jum", "status": "SAFE", "spent": 40000 }],
    "weekMoods": [{ "date": "2026-11-02", "weekday": "Sen", "status": "NONE", "spent": 0 }],
    "trend": { "days": [{ "date": "2026-11-01", "spent": 35000 }], "changePct": -12 },
    "bills": { "iOwe": 35000, "owedToMe": 0,
               "items": [{ "groupId": "…", "groupName": "Geng Kos", "title": "Makan bareng", "direction": "OWE", "amount": 35000, "counterparty": "Rina", "billId": "…" }] },
    "suggestions": [{ "id": "s1", "icon": "📉", "title": "Batasi belanja Rp44.000/hari", "subtitle": "Biar cukup sampai 5 Des", "delta": 60000, "direction": "up" }],
    "recent": [ /* 10 transaksi terbaru, bentuk sama dengan GET /transactions */ ],
    "topCategories": [ /* maks 5 kategori EXPENSE paling sering dipakai 30 hari terakhir untuk Catat Cepat */ ]
  }
}
```

---

## 11. Arsitektur Kode

### 11.1 Struktur Folder
```
kaskos/
├─ package.json                # workspaces + scripts
├─ docker-compose.yml
├─ README.md
├─ prd.md
├─ server/
│  ├─ package.json
│  ├─ .env.example
│  ├─ prisma/
│  │  ├─ schema.prisma
│  │  └─ seed.js
│  ├─ uploads/.gitkeep
│  ├─ src/
│  │  ├─ index.js              # start server
│  │  ├─ app.js                # express app (diekspor untuk test)
│  │  ├─ config/env.js
│  │  ├─ db/prisma.js
│  │  ├─ middleware/           # auth, validate, errorHandler, rateLimit, notFound
│  │  ├─ lib/                  # split.js, debts.js, period.js, mood.js, survival.js, money.js, errors.js, codes.js
│  │  ├─ modules/
│  │  │  ├─ auth/              # routes, controller, schema
│  │  │  ├─ wallets/
│  │  │  ├─ categories/
│  │  │  ├─ transactions/
│  │  │  ├─ budgets/
│  │  │  ├─ dashboard/
│  │  │  ├─ reports/
│  │  │  ├─ groups/
│  │  │  ├─ bills/
│  │  │  ├─ settlements/
│  │  │  ├─ notifications/
│  │  │  └─ uploads/
│  │  └─ routes.js             # gabungkan semua router di /api
│  └─ tests/                   # vitest
└─ client/
   ├─ package.json
   ├─ vite.config.js           # proxy + PWA
   ├─ tailwind.config.js
   ├─ postcss.config.js
   ├─ index.html
   ├─ scripts/generate-icons.mjs
   ├─ public/                  # icon.svg, ikon PWA, favicon
   └─ src/
      ├─ main.jsx
      ├─ App.jsx               # router
      ├─ index.css             # @tailwind + font + reset
      ├─ lib/                  # api.js, format.js, split.js (salinan), dates.js, queryClient.js
      ├─ context/AuthContext.jsx
      ├─ hooks/                # useDashboard, useTransactions, useGroups, dll. (React Query)
      ├─ components/
      │  ├─ ui/                # Card, PillTabs, IconPillButton, CtaButton, Modal, Sheet, Skeleton, EmptyState, Field, MoneyInput, MoodTile, ListRow, RoundAction, DateChip
      │  ├─ layout/            # AppShell, TopNav, BottomNav, Logo, NotificationBell
      │  ├─ dashboard/         # Greeting, HeroSurvival, StatCard, BudgetDonutCard, WeekMoodRow, BillsList, SplitBlocksCard, TrendCard, SuggestionsCard, MoodHistoryCard, QuickAdd, DateStrip
      │  ├─ transactions/      # TransactionList, TransactionForm, Filters
      │  ├─ budget/            # BudgetCard, BudgetForm
      │  ├─ groups/            # GroupCard, BalanceList, SuggestedSettlements, BillWizard, MemberList
      │  └─ reports/           # MonthPicker, CategoryBreakdown, TrendBars
      └─ pages/                # Login, Register, Dashboard, Transactions, Budget, Groups, GroupDetail, NewBill, BillDetail, Reports, Settings, JoinGroup, NotFound
```

### 11.2 Pola Backend
- Tiap modul: `routes.js` → `controller.js` → (logika murni di `lib/`) → Prisma. Controller tipis, logika perhitungan **murni** (tanpa DB) agar mudah diuji.
- `asyncHandler` membungkus controller; error domain memakai kelas `AppError(status, code, message)`.
- `errorHandler` menerjemahkan `ZodError` → 422, `AppError` → status-nya, Prisma `P2002` → 409, lainnya → 500 (tanpa membocorkan stack di produksi).
- Middleware global: `helmet`, `cors({ origin: CLIENT_ORIGIN, credentials: true })` (hanya di dev), `express.json({ limit: '1mb' })`, `cookieParser`, `morgan('dev')`.
- Produksi: `express.static('client/dist')` + fallback `index.html` untuk rute non-`/api`; `/uploads` disajikan statis dengan header `X-Content-Type-Options: nosniff`.

### 11.3 Pola Frontend
- `lib/api.js`: wrapper `fetch` (`credentials: 'include'`, JSON, melempar error terstruktur; 401 → trigger logout lokal).
- React Query: `staleTime` 30 dtk; invalidasi kunci terkait setelah mutasi (transaksi → `['dashboard']`, `['transactions']`, `['budgets']`; tagihan → `['groups', id]`, `['dashboard']`, `['transactions']`).
- Form: React Hook Form + Zod resolver; pesan error inline berbahasa Indonesia.
- `MoneyInput`: tampilkan terformat, simpan nilai integer; cegah nilai non-numerik.
- Rute terproteksi via komponen `<RequireAuth>`; `/login` & `/register` mengarahkan ke `/` bila sudah login.
- Aksesibilitas: semua tombol ikon punya `aria-label`; modal menjebak fokus + `Esc`; warna status tidak jadi satu-satunya penanda (selalu disertai emoji/teks).

---

## 12. PWA

`client/vite.config.js` (ringkas):
```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'KasKos — Keuangan Anak Kos',
        short_name: 'KasKos',
        description: 'Atur uang kiriman dan patungan tanpa ribet.',
        lang: 'id',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#D9EC5B',
        background_color: '#E9EBDA',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/auth/'),
            handler: 'NetworkFirst',
            method: 'GET',
            options: { cacheName: 'api-cache', networkTimeoutSeconds: 3, expiration: { maxEntries: 60, maxAgeSeconds: 86400 } },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:4000', '/uploads': 'http://localhost:4000' },
  },
});
```
- `scripts/generate-icons.mjs` membuat `pwa-192.png`, `pwa-512.png`, `pwa-512-maskable.png` dari `public/icon.svg` memakai `sharp` (devDependency client); jalankan otomatis pada `prebuild`. `icon.svg`: kotak bulat lime dengan tiga lingkaran pink/lime/putih bertumpuk (gaya logo).
- `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<meta name="theme-color" content="#D9EC5B">`, `lang="id"`.
- Hormati safe-area (`padding-bottom: env(safe-area-inset-bottom)`) pada bottom nav.

---

## 13. Keamanan dan Privasi
- Password di-hash `bcryptjs` cost 12; tidak pernah dikembalikan di API.
- JWT berisi `sub` (userId) saja, kedaluwarsa 7 hari, ditandatangani `JWT_SECRET`; server menolak start jika `JWT_SECRET` < 32 karakter pada `NODE_ENV=production`.
- Cookie `httpOnly`, `SameSite=Lax`, `Secure` di produksi. Karena cookie `Lax` + API hanya menerima `application/json` untuk mutasi, CSRF dimitigasi; tolak mutasi dengan `Content-Type` selain JSON/multipart.
- **Otorisasi objek:** setiap query mengikat `userId` atau keanggotaan grup (cegah IDOR). Tulis test untuk skenario akses lintas pengguna.
- Catatan pribadi tidak pernah terlihat oleh anggota grup; anggota grup hanya melihat tagihan, porsi, dan pelunasan.
- Upload: validasi MIME (cek magic bytes sederhana), nama file acak, batas ukuran 2 MB, folder di luar `client/dist`.
- Rate limit: auth (10/15 menit), API umum (300/15 menit per IP).
- Jangan menyimpan data kartu, nomor rekening, atau data sensitif lain.
- Logging tidak boleh memuat password atau token.

---

## 14. Kebutuhan Non-Fungsional

| Aspek | Target |
|---|---|
| Performa API | `GET /dashboard` < 300 ms dengan 5.000 transaksi (gunakan agregasi SQL/`groupBy`, hindari N+1; indeks sesuai schema) |
| Performa klien | LCP < 2,5 dtk di 4G; bundle awal < 250 KB gzip (lazy-load halaman Laporan & Grup dengan `React.lazy`) |
| Responsif | Nyaman di lebar 360–1440 px |
| Aksesibilitas | Kontras teks ≥ 4.5:1 (teks hitam pada lime/pink), fokus terlihat, label form, tanpa hanya-warna |
| Kompatibilitas | Chrome/Edge/Safari/Firefox 2 versi terakhir; Android Chrome & iOS Safari |
| Ketahanan | Semua mutasi multi-tabel atomik; error ditampilkan ramah, tidak ada layar putih (Error Boundary di root) |
| Lokalisasi | Hanya `id-ID` |

---

## 15. Data Seed (`npm run db:seed`)

Idempoten (hapus data demo lama lalu buat ulang). Tanggal relatif terhadap hari ini agar dashboard selalu hidup.

- **Akun demo:** `demo@kaskos.app` / `Demo1234!` — nama "Rina", `monthlyAllowance 1500000`, `payday 5`.
- Dompet: Tunai (default, saldo awal 300.000), BCA (BANK, 1.200.000), GoPay (EWALLET, 150.000).
- Budget: Makan 600.000, Kos & Listrik 200.000, Laundry 80.000, Transport 150.000, Kuliah 150.000, Pulsa & Data 100.000, Nongkrong 150.000, Lainnya 70.000.
- **± 40 transaksi** dalam 30 hari terakhir, acak deterministik (seed RNG tetap): pengeluaran harian Rp8.000–Rp75.000 terdistribusi di kategori sesuai bobot (Makan paling sering), 1 pemasukan "Kiriman Ortu" Rp1.500.000 pada tanggal kiriman terakhir. Pastikan menghasilkan variasi Money Mood (semua 5 status muncul).
- Akun tambahan: `dimas@kaskos.app`, `sari@kaskos.app` (password sama).
- Grup **"Geng Kos"** (emoji 🏠, kode `GENGKS`): Rina (OWNER), Dimas, Sari, dan satu tamu "Bayu".
- 4 tagihan: makan bakso (ITEMIZED), galon (EQUAL), listrik kos (PERCENT), nonton bioskop (EXACT); beberapa dibayar orang berbeda; 1 pelunasan parsial. Transaksi porsi otomatis tercipta untuk Rina, Dimas, Sari.

---

## 16. Pengujian

### 16.1 Unit Test (vitest, wajib lulus)
`server/tests/`:
- `split.test.js`
  - `allocateByWeights(10000, [1,1,1])` → `[3334, 3333, 3333]`, jumlah = 10000.
  - Properti: untuk 200 kasus acak (total 1–1.000.000, 1–8 peserta, bobot 1–100) → Σ hasil == total dan tiap hasil ≥ 0.
  - ITEMIZED dengan `extraAmount` positif dan negatif; item dengan beberapa assignee; item tanpa assignee → error.
  - PERCENT dengan Σ ≠ 10000 → error; EXACT dengan Σ ≠ total → error.
- `debts.test.js`
  - A→B 50.000 dan B→C 50.000 → satu transfer A→C 50.000.
  - Properti: Σ amount = Σ net positif; jumlah transfer ≤ n − 1; menerapkan transfer membuat semua net = 0.
- `period.test.js`: payday 5 pada 6 Nov, 3 Nov, 5 Nov, 28 Feb (tahun biasa & kabisat), pergantian tahun (Jan dengan payday 20).
- `survival.test.js`: `avgDaily = 0` → null; saldo cukup vs kurang; `safeDailyLimit`.
- `mood.test.js`: batas rasio 0.5/1.0/1.3/1.8 tepat di ambang; `NONE` tanpa pengeluaran; Skor Hemat pada pace 0.7, 1.0, 1.6.

### 16.2 Integrasi (supertest, minimal)
- Register → login → buat transaksi → dashboard mencerminkan saldo.
- Buat grup, tambah tamu, buat tagihan EQUAL 90.000 untuk 3 orang → saldo `+60.000/−30.000/−30.000`; pelunasan 30.000 → saldo diperbarui; transaksi porsi tercipta untuk peserta yang punya akun.
- **Akses lintas pengguna:** user B tidak bisa membaca/ubah transaksi, dompet, atau grup user A (403/404).
- Budget alert muncul saat pengeluaran melewati 80% dan 100%, tidak duplikat.

### 16.3 Checklist QA Manual
Login/register/logout; Catat Cepat < 10 detik; filter transaksi; budget bar berubah warna di 80%/100%; wizard 4 mode; hapus tagihan menghapus porsi pribadi; salin link undangan; gabung via `/gabung/:code`; instal PWA; mode offline menampilkan banner; tampilan di 360 px dan 1440 px.

---

## 17. Urutan Pembangunan (Wajib Berurutan)

| Fase | Pekerjaan | Hasil yang Harus Bisa Diverifikasi |
|---|---|---|
| **0. Scaffold** | Monorepo, workspaces, docker-compose, env, script root, Vite + Tailwind + font, Express + Prisma terhubung, `/api/health`. | `npm run dev` menyalakan klien (5173) dan server (4000); health = ok. |
| **1. Basis data** | Schema Prisma lengkap (Bagian 9), migrasi awal, `lib/` murni: `split`, `debts`, `period`, `survival`, `mood`, `money`, `codes`. | Semua unit test di 16.1 lulus. |
| **2. Auth** | Register (+seed dompet & kategori), login, logout, me, profil, ganti password, rate limit, middleware `requireAuth`. | Alur auth bekerja lewat curl/Postman. |
| **3. Keuangan pribadi API** | Dompet, kategori, transaksi (+ alerts), budget, export CSV. | Integrasi transaksi & budget lulus. |
| **4. Dashboard & Laporan API** | `/dashboard`, `/reports/*` sesuai Bagian 8 & 10.4. | Payload cocok dengan contoh; < 300 ms pada seed. |
| **5. Grup API** | Grup, anggota (tamu), tagihan 4 mode (+ transaksi porsi), saldo, simplify debts, pelunasan, remind, notifikasi, upload. | Integrasi grup lulus. |
| **6. Seed** | `prisma/seed.js` sesuai Bagian 15. | Login demo menampilkan data hidup. |
| **7. Design system & shell** | Tailwind tokens, komponen `ui/`, `AppShell` (TopNav, BottomNav, Notification bell), AuthContext, RequireAuth, halaman Login/Register. | Tampilan sesuai Bagian 5; navigasi bekerja di desktop & mobile. |
| **8. Dashboard UI** | Semua kartu pada 6.3 termasuk Catat Cepat (arc) dan date strip. | Bandingkan dengan wireframe & tabel pemetaan; semua state loading/kosong/error ada. |
| **9. Halaman keuangan** | Transaksi, Budget, Laporan, Pengaturan. | Semua FR-TRX/BUD terpenuhi dari UI. |
| **10. Halaman grup** | Grup, Detail Grup (4 tab), Wizard Tagihan (4 mode + pratinjau), Detail Tagihan, JoinGroup. | Skenario seed "Geng Kos" dapat dioperasikan penuh dari UI. |
| **11. PWA & polish** | Manifest, service worker, ikon, banner offline, Error Boundary, 404, motion, aksesibilitas, lazy-load halaman. | Lighthouse sesuai 2.3; instal PWA berhasil. |
| **12. Dokumentasi** | `README.md` (cara jalan, struktur, asumsi, roadmap, kredensial demo), `.env.example`. | Orang lain bisa menjalankan dari nol hanya dengan README. |

---

## 18. Deployment (Opsional, Direkomendasikan)

Satu layanan (Railway/Render) + PostgreSQL terkelola:
- Build: `npm install && npm run build`
- Start: `npm run start` (menjalankan `prisma migrate deploy` lalu `node src/index.js`; Express menyajikan `client/dist`).
- Env produksi: `NODE_ENV=production`, `COOKIE_SECURE=true`, `JWT_SECRET` acak panjang, `DATABASE_URL`, `CLIENT_ORIGIN` = URL publik.
- Catatan: disk `uploads/` pada banyak PaaS bersifat sementara; cantumkan di README bahwa produksi serius sebaiknya memakai object storage (roadmap).

---

## 19. Definition of Done

- [ ] `npm install` → `docker compose up -d` → `npm run db:migrate` → `npm run db:seed` → `npm run dev` berjalan tanpa error di mesin bersih.
- [ ] Login dengan akun demo menampilkan dashboard penuh data sesuai Bagian 6.3.
- [ ] Tampilan mengikuti design system Bagian 5 (warna, radius, tipografi, tab pill, kartu bento, tile Money Mood, donut, tombol gradien) di desktop dan mobile.
- [ ] Semua FR P0 di Bagian 7 berfungsi dari UI; FR P1 diimplementasikan atau dicatat di README sebagai ditunda.
- [ ] Invarian terjaga: Σporsi = total tagihan; Σsaldo bersih grup = 0; semua uang integer.
- [ ] Semua unit & integrasi test (Bagian 16) lulus (`npm test`).
- [ ] Tidak ada akses lintas pengguna (diuji).
- [ ] PWA dapat dipasang; banner offline berfungsi.
- [ ] Tidak ada `console.error` pada alur utama; tidak ada layar putih; semua halaman punya state loading, kosong, dan error.
- [ ] `README.md` lengkap (cara jalan, akun demo, struktur folder, asumsi, roadmap).

---

## 20. Roadmap Pasca-MVP
Transaksi berulang (listrik kos, galon, langganan), OCR struk, web push notification, transfer antar dompet, penggabungan akun tamu ke akun asli, ekspor laporan PDF, mode gelap, object storage untuk bukti, versi mobile native memakai API yang sama.

---

## Lampiran A — Prompt Pembuka untuk AI Coding Agent

> Baca `prd.md` sampai habis. Bangun project **KasKos** sesuai dokumen tersebut, mengikuti **Bagian 17 (Urutan Pembangunan)** fase demi fase tanpa bertanya balik. Gunakan stack persis seperti Bagian 4 dan design system Bagian 5. Setelah tiap fase, jalankan test/verifikasi yang disebut pada kolom "Hasil yang Harus Bisa Diverifikasi" dan perbaiki sebelum lanjut. Tutup dengan memeriksa seluruh checklist **Definition of Done (Bagian 19)** dan laporkan hasilnya beserta asumsi yang kamu ambil.
