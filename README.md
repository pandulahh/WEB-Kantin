# SMART-K — Website Pemesanan Kantin Sekolah Online

**SMART-K** adalah aplikasi web pemesanan kantin sekolah berbasis **Next.js 15 (App Router) + TypeScript + MySQL (Prisma)** yang memungkinkan siswa, guru, dan staf sekolah memesan makanan, makanan ringan, dan peralatan sekolah secara online **tanpa membuat akun**, membayar menggunakan **QRIS dinamis**, serta menerima **nota otomatis ke email**.

Website ini juga menyediakan jalur kemitraan **Titip Jualan** dengan perhitungan bagi hasil otomatis per produk, informasi **Pengelola Kantin** real-time, serta **Dashboard Admin** lengkap untuk operasional harian kantin.

---

## Daftar Isi
1. [Tech Stack](#tech-stack)
2. [Mekanisme & Arsitektur Sistem](#mekanisme--arsitektur-sistem)
3. [Struktur Rute Utama](#struktur-rute-utama)
4. [Instalasi & Setup Lokal](#instalasi--setup-lokal)
5. [Akun Admin Default](#akun-admin-default)
6. [Cron Job & Otomatisasi](#cron-job--otomatisasi)
7. [Menghubungkan ke Cloudflare Tunnel](#menghubungkan-ke-cloudflare-tunnel)

---

## Tech Stack
- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling & Animasi:** Tailwind CSS v4 + Framer Motion + Lucide Icons (`Hanken Grotesk`)
- **State Keranjang:** Zustand (`localStorage` persist)
- **Database & ORM:** MySQL 8.0+ / MariaDB + Prisma (`provider = "mysql"`)
- **Validasi & Keamanan:** Zod, `bcryptjs`, `jose` (JWT HTTP-only session cookie), rate limiting per IP & email, serta dukungan Cloudflare Turnstile
- **Pembayaran:** Adapter QRIS Dinamis (Built-in Sandbox Simulator + Midtrans Core API)
- **Email Transaksional:** Resend + `email_logs` previewer di database

---

## Mekanisme & Arsitektur Sistem

### 1. Alur Pemesanan Pembeli (Tanpa Akun)
1. **Jelajah Katalog (`/`, `/menu`, `/menu/[slug]`):**
   - Pembeli memilih kategori (**Makanan**, **Makanan Ringan**, **Peralatan Sekolah**) atau mencari produk berdasarkan nama dan rentang harga (`Semua Harga`, `≤ Rp 10.000`, `> Rp 10.000`).
   - Keranjang belanja disimpan di `localStorage` melalui Zustand (`src/stores/cart-store.ts`).
2. **Checkout & Validasi Server (`/checkout` → `POST /api/checkout`):**
   - Pembeli mengisi nama, kelas/jabatan, email (wajib), nomor WhatsApp (opsional), catatan, serta memilih **waktu ambil** (mis. Istirahat 1 / Istirahat 2).
   - **Aturan Tanggal Ambil:** Jika di keranjang terdapat minimal 1 item non-pre-order, tanggal ambil otomatis dikunci ke **hari ini**. Pilihan **hari operasional berikutnya** hanya muncul jika seluruh item mendukung pre-order.
   - **Kalkulasi Ulang Server:** Harga produk, subtotal, total, dan komisi bagi hasil dihitung ulang di server dan disimpan sebagai *snapshot* pada tabel `order_items` agar perubahan harga di masa depan tidak memengaruhi nota atau laporan lama.
   - **Tanpa Biaya Layanan:** Biaya gateway ditanggung kantin sehingga total yang dibayar pembeli sama persis dengan total harga produk.
3. **Penahanan Stok Atomik (Anti-Oversell):**
   - Rumus stok tersedia: `stok_tersedia = stok_awal - terjual - ditahan`.
   - Saat order dibuat (`MENUNGGU_PEMBAYARAN`), sistem melakukan *conditional atomic update* dalam transaksi MySQL terurut berdasarkan `product_id` (untuk mencegah *deadlock*):
     ```sql
     UPDATE daily_stock
     SET ditahan = ditahan + :qty
     WHERE product_id = :id AND tanggal = :tanggal
       AND (stok_awal - terjual - ditahan) >= :qty;
     ```
   - Jika `affectedRows = 0`, transaksi di-rollback sehingga tidak pernah terjadi *oversell* meski dua pembeli memesan stok terakhir bersamaan.
4. **Pembayaran QRIS & Webhook Idempoten (`/pesanan/[kode]` → `POST /api/webhooks/payment`):**
   - Setelah order dibuat, QRIS dinamis ditampilkan dengan masa berlaku **10 menit** (dapat diatur di Pengaturan).
   - Halaman status melakukan polling otomatis setiap 3 detik dan menampilkan tracker progres 4 tahap: **Pesanan diterima → Sedang diproses → Siap diambil → Selesai**.
   - Ketika webhook pembayaran sukses diterima, sistem memverifikasi signature gateway, mencatat ID event ke tabel `webhook_events` (idempoten), dan mengubah status pembayaran `PENDING → PAID` secara atomik (`affectedRows === 1`), memindahkan stok `ditahan → terjual`, lalu mengirim **nota email** satu kali.
   - Jika melewati batas 10 menit tanpa pembayaran, status berubah menjadi `KEDALUWARSA` dan stok `ditahan` dikembalikan otomatis.

### 2. Mekanisme Jam Operasional & Stok (Zona Waktu WIB)
- Seluruh pengecekan tanggal bisnis (`DATE`) dan jam operasional dihitung konsisten di server menggunakan zona waktu **`Asia/Jakarta` (WIB)** (`src/lib/time.ts`, `src/lib/schedule.ts`).
- **Hari Operasional Default:** Senin – Jumat (`06:30 – 14:00 WIB`). Sabtu & Minggu libur (hari operasional berikutnya dari hari Jumat otomatis jatuh pada hari Senin, melewati hari libur pada tabel `overrides`).
- **Tutup Darurat & Buka Khusus:** Admin dapat menghentikan semua pemesanan seketika lewat tombol **Tutup Darurat**, atau membuka pemesanan di luar jadwal melalui **Buka Khusus**.
- **Mode Stok:**
  - **Harian (`HARIAN`):** Direset ke `stok_default` (atau default khusus per hari) tiap hari operasional.
  - **Kumulatif (`KUMULATIF`):** Tidak direset harian (untuk perlengkapan sekolah/barang tahan lama), disimpan pada tanggal sentinel `1970-01-01`.

### 3. Mekanisme Titip Jualan & Bagi Hasil
- Calon penitip mengajukan produk melalui `/titip-jualan` (`POST /api/consign-requests`) lengkap dengan unggahan foto produk.
- Pengurus meninjau pengajuan di `/admin/penitip` (**Setujui / Revisi / Tolak**). Jika disetujui, sistem menetapkan skema bagi hasil per produk (`PERSEN` atau `NOMINAL_PER_UNIT`) dan otomatis memasukkan produk ke katalog.
- Setiap penjualan menghitung `komisi_snapshot` dan `bagian_penitip` pada `order_items`. Admin dapat membuat pencairan (`consignor_payouts`) per periode dan menandainya sudah dibayar.

### 4. Mekanisme Pengelola Kantin
- Halaman utama menampilkan ringkasan petugas yang **Sedang Bertugas Saat Ini**, sedangkan halaman `/pengelola` menampilkan seluruh profil pengelola kantin.
- Status pengelola (**Sedang Bertugas**, **Akan Bertugas**, **Tidak Bertugas**, **Libur / Berhalangan**) dihitung otomatis berdasarkan hari bertugas & jam shift WIB (`AUTO`) atau dapat diubah manual kapan saja oleh admin melalui `/admin/pengelola`, termasuk penunjukan petugas pengganti.

### 5. Dashboard Admin (`/admin`)
- Dilindungi middleware JWT HTTP-only (`src/middleware.ts`) tanpa registrasi publik.
- Pembagian hak akses:
  - **Pengurus / Kasir:** Dashboard ringkasan, antrean pesanan real-time (ubah status `DIBAYAR → DIPROSES → SIAP_DIAMBIL → SELESAI`, kirim ulang nota, cetak daftar siapkan/pick list), kelola produk, kategori, stok harian (wajib mengisi alasan), jadwal operasional, pengelola kantin, titip jualan, laporan penjualan (ekspor CSV), dan log aktivitas.
  - **Super Admin:** Seluruh akses Pengurus ditambah tandai lunas manual, proses refund, kelola akun pengguna admin, dan pengaturan sistem.

---

## Struktur Rute Utama

| Rute Publik | Fungsi |
|---|---|
| `/` | Beranda (Hero, Jelajahi Kategori, Menu Favorit Kantin, Petugas Hari Ini, Promo Titip Jualan) |
| `/menu` & `/menu/[slug]` | Katalog lengkap dengan pencarian, filter kategori, filter harga, dan detail produk |
| `/pengelola` | Daftar lengkap profil pengelola kantin & jadwal shift |
| `/keranjang` & `/checkout` | Keranjang belanja & form pemesanan 3 langkah |
| `/pesanan/[kode]` | Pembayaran QRIS dinamis, hitung mundur 10 menit, dan pelacakan status pesanan |
| `/titip-jualan`, `/tentang`, `/kontak` | Pengajuan mitra penitip, informasi kebijakan, dan kontak kantin |

| Rute Admin | Fungsi |
|---|---|
| `/admin/login` | Login Super Admin & Pengurus |
| `/admin` | Ringkasan operasional harian & peringatan stok menipis |
| `/admin/pesanan` | Antrean pesanan real-time, tab Hari Ini & Pre-order Berikutnya, pick list |
| `/admin/pembayaran` | Transaksi gateway, rekonsiliasi, lunas manual, refund |
| `/admin/produk`, `/admin/kategori`, `/admin/stok` | Manajemen katalog, kategori, dan stok harian/kumulatif |
| `/admin/jadwal`, `/admin/pengelola` | Pengaturan jam operasional, hari libur, dan shift petugas kantin |
| `/admin/penitip`, `/admin/laporan` | Review pengajuan titipan, pencairan bagi hasil, laporan & ekspor CSV |
| `/admin/pengguna`, `/admin/pengaturan`, `/admin/log` | Kelola akun admin, pengaturan sistem, email logs, dan audit log |

---

## Instalasi & Setup Lokal

1. Pastikan server **MySQL 8.0+** (atau MariaDB/XAMPP) berjalan dan buat database `kantin_bradis`:
   ```sql
   CREATE DATABASE IF NOT EXISTS kantin_bradis CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Salin `.env.example` menjadi `.env` dan sesuaikan `DATABASE_URL`:
   ```env
   DATABASE_URL="mysql://root:PASSWORD_MYSQL_ANDA@127.0.0.1:3306/kantin_bradis"
   ```
3. Install dependencies, generate Prisma Client, push skema, dan jalankan seed awal:
   ```powershell
   npm.cmd install
   npm.cmd run db:generate
   npm.cmd run db:push
   npm.cmd run db:seed
   ```
4. Jalankan server development atau produksi:
   ```powershell
   # Mode development
   npm.cmd run dev

   # Mode produksi (lebih ringan dan cepat)
   npm.cmd run build
   npm.cmd run start
   ```

---

## Akun Admin Default
*(Hasil dari `npm.cmd run db:seed` — segera ubah password untuk pemakaian produksi)*
- **Super Admin:** `admin@bradis.sch.id` / `AdminBradis2026!`
- **Pengurus / Kasir:** `kasir@bradis.sch.id` / `KasirBradis2026!`

---

## Cron Job & Otomatisasi
Panggil `POST /api/cron/run?job=all` dengan header `x-cron-secret: <CRON_SECRET>`:
- `?job=reset-stock` — Reset stok harian (disarankan tiap pukul `05:00 WIB` pada hari operasional).
- `?job=expire-orders` — Menandai pesanan lewat 10 menit menjadi `KEDALUWARSA` dan mengembalikan stok yang ditahan (tiap 1 menit).
- `?job=retry-emails` — Mengirim ulang email yang gagal terkirim.

---

## Menghubungkan ke Cloudflare Tunnel
Untuk mengekspos server lokal (`http://localhost:3000`) ke internet:
1. Install `cloudflared` (`winget install --id Cloudflare.cloudflared`).
2. Jalankan Quick Tunnel untuk demo/uji coba:
   ```powershell
   cloudflared tunnel --url http://localhost:3000
   ```
3. Atau gunakan **Named Tunnel** di Cloudflare Zero Trust (`one.dash.cloudflare.com`) jika sudah memiliki domain aktif di Cloudflare, lalu perbarui `NEXT_PUBLIC_APP_URL` di `.env`.
