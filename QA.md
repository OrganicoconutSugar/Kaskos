# Verifikasi KasKos

Tanggal: 6 November 2026 (Asia/Jakarta). Lingkungan: macOS Intel, PostgreSQL 16.4 lokal; Node 20.20.2 untuk tes/build final. Ini hasil pengembangan lokal, bukan bukti kesiapan produksi.

## Pemeriksaan otomatis

| Pemeriksaan | Hasil |
|---|---|
| Unit + integrasi + offline (`npm test`, Node 20) | **36/36 lulus**, 3 berkas tes |
| Migrasi awal PostgreSQL | Berhasil untuk `kaskos` dan `kaskos_test` |
| Seed idempoten | Berhasil dijalankan berulang; hanya data demo yang direset |
| Split integer | 200 kasus deterministik, tie-breaking, ITEMIZED ±extra, PERCENT/EXACT invalid lulus |
| Otorisasi objek | Pengguna lain tidak dapat membaca/mengubah transaksi, dompet, grup, atau tagihan |
| Budget | Ambang 80%/100% dan deduplikasi teruji |
| Grup | Porsi otomatis, saldo jumlah nol, pelunasan, update empat mode, soft delete teruji |
| Upload | File palsu bermime gambar ditolak; batas 2 MB dan signature diperiksa server |
| CSRF | Origin asing ditolak |
| Offline | Mutasi ditolak langsung tanpa antre; query profil sesi tetap berjalan saat online manager offline |
| Dashboard 5.000 transaksi | Median **34.0 ms**; 5 sampel lokal, bukan simulasi beban produksi |
| Build Vite/PWA dan Prisma | Berhasil pada Node 20; ikon dan service worker terbentuk |

Sampel dashboard: 30.6, 30.8, 34.0, 72.1, 74.3 ms. Pengukuran melalui Supertest dan PostgreSQL nyata dalam test database, termasuk middleware autentikasi. Batas regresi tes 2 detik untuk menghindari kegagalan karena CPU CI; pengukuran aktual berada di bawah target PRD 300 ms.

## Browser yang diuji

Browser in-app pada localhost:

- Login demo dan perpindahan ke dashboard berhasil.
- Build produksi pada `http://localhost:4001` berhasil melayani aplikasi, login cookie, dan dashboard; log konsol sesi produksi tidak menunjukkan error/warning. Manifest PWA dapat diakses dan memuat tiga ikon.
- Tangkapan viewport desktop tersimpan di [docs/dashboard-desktop.jpg](docs/dashboard-desktop.jpg). Grafik tren juga diperiksa secara visual setelah halaman digulir.
- Catat Cepat Rp18.000 berhasil, nominal direset, saldo/mood/budget direfresh.
- Desktop 1440 px: tiga kolom; tidak ada overflow horizontal.
- Mobile 360 px: satu kolom, navigasi bawah, bottom sheet modal; tidak ada overflow horizontal pada dashboard, transaksi, laporan, grup/wizard yang diperiksa.
- Wizard rata Rp10.001 / 4 peserta menampilkan 2.501 + 2.500 + 2.500 + 2.500 dan tersimpan.
- Tagihan tersebut berhasil diedit ke ITEMIZED 20.001 − 1 = 20.000; empat porsi 5.000, dan transaksi pribadi tersinkron.
- Halaman transaksi menampilkan porsi pribadi dengan lencana Split Bill, filter dan paginasi.
- Laporan menampilkan donut, tren enam bulan, ringkasan dan insight.
- Error saat development hot reload sempat terjadi saat berkas/dependency sedang diperbarui; sesi build produksi akhir sudah diperiksa secara terpisah.

## Batas verifikasi dan Definition of Done

- Docker tidak terpasang pada mesin ini. `docker-compose.yml` tersedia sesuai PRD; alur migrasi/seed diuji memakai PostgreSQL 16 lokal. Rangkaian Docker di mesin bersih **belum diverifikasi**.
- Manifest, service worker, cache per pengguna, ikon, banner offline dan penolakan tulis diimplementasikan. Pemasangan ke home screen pada perangkat fisik serta skenario browser offline penuh **belum diverifikasi**; dua tes offline menguji perilaku data layer, bukan menggantikan pemeriksaan perangkat.
- Skor Lighthouse, LCP jaringan 4G, audit kontras otomatis, dan matriks Safari/Chrome/Firefox dua versi **belum diukur**. Tidak ada klaim target skor tercapai.
- Entry JavaScript sekitar 154 KB gzip (React + entry). Chart dimuat terpisah sekitar 114 KB gzip ketika halaman membutuhkannya; dashboard lengkap beserta chart melebihi 250 KB jika semua chunk dijumlahkan. Halaman grup/laporan/wizard dimuat secara lazy.
- Audit terakhir masih **11 temuan dependency** (2 low, 7 moderate, 2 high), tanpa critical setelah pembaruan Vitest/Sharp. Sebagian membutuhkan perubahan versi mayor yang bertentangan dengan stack wajib PRD. Detail dan mitigasi ada di README; wajib ditindaklanjuti sebelum publikasi produksi.
- Paginasi memakai halaman, bukan infinite query; form auth memakai React Hook Form + Zod, form domain lain memakai state React/native validation + Zod server. Struktur berkas disederhanakan per domain. Penyimpangan ini dicatat agar tidak dianggap kepatuhan literal seluruh spesifikasi.
- Tidak ada deployment atau transfer uang nyata.

Kesimpulan status: implementasi lokal fitur utama dan tes otomatis selesai; seluruh Definition of Done belum dapat dicentang karena pemeriksaan instalasi PWA, Lighthouse, perangkat nyata, dan Docker bersih masih terbuka.
