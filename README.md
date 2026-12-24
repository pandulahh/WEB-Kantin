# Website Kantin BRADIS

Website pemesanan online untuk **Kantin BRADIS** (tanpa akun pembeli, pembayaran QRIS dinamis, pre-order, titip jualan & bagi hasil, stok harian otomatis, serta dashboard admin).

## Tech Stack
- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling & Animasi:** Tailwind CSS v4 + Framer Motion + Lucide Icons (`Hanken Grotesk`)
- **State Cart:** Zustand (`localStorage` persist)
- **Database & ORM:** MySQL 8.0+ / MariaDB + Prisma (`provider = "mysql"`)
- **Validasi & Auth:** Zod, `bcryptjs`, `jose` (HTTP-only session cookie)
- **Pembayaran:** Adapter QRIS Dinamis (Built-in Sandbox Simulator + Midtrans Core API)
- **Email:** Resend + `email_logs` previewer

## Setup Lokal (MySQL)

1. Pastikan server MySQL berjalan (mis. MySQL Server / XAMPP / Docker) dan buat database `kantin_bradis`:
   ```sql
   CREATE DATABASE IF NOT EXISTS kantin_bradis CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Salin `.env.example` ke `.env` dan sesuaikan `DATABASE_URL`:
   ```env
   DATABASE_URL="mysql://root:PASSWORD_MYSQL_ANDA@127.0.0.1:3306/kantin_bradis"
   ```
3. Push skema Prisma ke MySQL dan jalankan seed awal:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```

## Akun Admin Default (hasil `db:seed`)
- **Super Admin:** `admin@bradis.sch.id` / `AdminBradis2026!`
- **Pengurus / Kasir:** `kasir@bradis.sch.id` / `KasirBradis2026!`

## Endpoint Cron Terjadwal
Panggil `POST /api/cron/run?job=all` (header `x-cron-secret: <CRON_SECRET>`):
- `?job=reset-stock` — Reset stok harian (05:00 WIB hari operasional)
- `?job=expire-orders` — Kedaluwarsa pesanan > 10 menit & kembalikan stok ditahan
- `?job=retry-emails` — Kirim ulang email gagal
