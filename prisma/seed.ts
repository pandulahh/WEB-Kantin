import { PrismaClient, AdminRole, StockMode, RevenueShareType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding SMART-K database...");

  // 1. Admins
  const superAdminHash = await bcrypt.hash("AdminBradis2026!", 10);
  const pengurusHash = await bcrypt.hash("KasirBradis2026!", 10);

  await prisma.admin.upsert({
    where: { email: "admin@bradis.sch.id" },
    update: {},
    create: {
      nama: "Super Admin SMART-K",
      email: "admin@bradis.sch.id",
      password_hash: superAdminHash,
      role: AdminRole.SUPER_ADMIN,
      aktif: true,
    },
  });

  await prisma.admin.upsert({
    where: { email: "kasir@bradis.sch.id" },
    update: {},
    create: {
      nama: "Pengurus Kasir",
      email: "kasir@bradis.sch.id",
      password_hash: pengurusHash,
      role: AdminRole.PENGURUS,
      aktif: true,
    },
  });

  // 2. Categories (KAT-01..KAT-09)
  const catMakanan = await prisma.category.upsert({
    where: { slug: "makanan" },
    update: {},
    create: {
      nama: "Makanan",
      slug: "makanan",
      urutan: 1,
      deskripsi_singkat: "Nasi hangat, mie, dan menu mengenyangkan",
      ikon: "utensils",
      warna_aksen: "#D9B3E2",
    },
  });

  const catRingan = await prisma.category.upsert({
    where: { slug: "makanan-ringan" },
    update: {},
    create: {
      nama: "Makanan Ringan",
      slug: "makanan-ringan",
      urutan: 2,
      deskripsi_singkat: "Camilan renyah dan minuman segar",
      ikon: "cookie",
      warna_aksen: "#E3F0C8",
    },
  });

  const catPeralatan = await prisma.category.upsert({
    where: { slug: "peralatan-sekolah" },
    update: {},
    create: {
      nama: "Peralatan Sekolah",
      slug: "peralatan-sekolah",
      urutan: 3,
      deskripsi_singkat: "Alat tulis, buku, dan perlengkapan harian",
      ikon: "pencil-ruler",
      warna_aksen: "#F4FCEC",
    },
  });

  // 3. Store Hours (SCH-01: Mon-Fri 06:30-14:00, Sat-Sun Libur)
  const storeHoursData = [
    { hari: 0, nama_hari: "Minggu", buka: "06:30", tutup: "14:00", libur: true },
    { hari: 1, nama_hari: "Senin", buka: "06:30", tutup: "14:00", libur: false },
    { hari: 2, nama_hari: "Selasa", buka: "06:30", tutup: "14:00", libur: false },
    { hari: 3, nama_hari: "Rabu", buka: "06:30", tutup: "14:00", libur: false },
    { hari: 4, nama_hari: "Kamis", buka: "06:30", tutup: "14:00", libur: false },
    { hari: 5, nama_hari: "Jumat", buka: "06:30", tutup: "14:00", libur: false },
    { hari: 6, nama_hari: "Sabtu", buka: "06:30", tutup: "14:00", libur: true },
  ];

  for (const sh of storeHoursData) {
    await prisma.storeHour.upsert({
      where: { hari: sh.hari },
      update: {},
      create: sh,
    });
  }

  // 4. Pickup Slots (CO-02)
  const existingSlots = await prisma.pickupSlot.count();
  if (existingSlots === 0) {
    await prisma.pickupSlot.createMany({
      data: [
        { nama: "Istirahat 1 (09:30 - 10:00)", jam_mulai: "09:30", jam_selesai: "10:00", urutan: 1, aktif: true },
        { nama: "Istirahat 2 (12:00 - 12:30)", jam_mulai: "12:00", jam_selesai: "12:30", urutan: 2, aktif: true },
        { nama: "Pulang Sekolah (14:00 - 14:30)", jam_mulai: "14:00", jam_selesai: "14:30", urutan: 3, aktif: true },
      ],
    });
  }

  // 5. Consignors
  let consignorSari = await prisma.consignor.findFirst({ where: { email: "sari.titipan@bradis.sch.id" } });
  if (!consignorSari) {
    consignorSari = await prisma.consignor.create({
      data: {
        nama: "Ibu Sari",
        kelas_status: "Orang Tua Siswa XI-A",
        kontak: "081298765432",
        email: "sari.titipan@bradis.sch.id",
        aktif: true,
      },
    });
  }

  let consignorOsis = await prisma.consignor.findFirst({ where: { email: "osis@bradis.sch.id" } });
  if (!consignorOsis) {
    consignorOsis = await prisma.consignor.create({
      data: {
        nama: "Koperasi OSIS",
        kelas_status: "Organisasi Siswa",
        kontak: "081311223344",
        email: "osis@bradis.sch.id",
        aktif: true,
      },
    });
  }

  // 6. Products
  const productsData = [
    {
      category_id: catMakanan.id,
      consignor_id: null,
      nama: "Nasi Ayam Teriyaki",
      slug: "nasi-ayam-teriyaki",
      deskripsi: "Nasi putih pulen dengan potongan ayam panggang saus teriyaki manis gurih, wijen sangrai, dan irisan timun segar.",
      harga: 15000,
      foto_url: "/images/nasi-ayam-teriyaki.jpg",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: 25,
      stok_per_hari: { "1": 25, "2": 25, "3": 25, "4": 25, "5": 20 },
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.NONE,
      nilai_bagi_hasil: 0,
    },
    {
      category_id: catMakanan.id,
      consignor_id: null,
      nama: "Nasi Goreng Spesial",
      slug: "nasi-goreng-spesial",
      deskripsi: "Nasi goreng bumbu rempah rumahan dilengkapi telur mata sapi, suwiran ayam, dan acar segar.",
      harga: 14000,
      foto_url: "/images/nasi-goreng-spesial.jpg",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: 20,
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.NONE,
      nilai_bagi_hasil: 0,
    },
    {
      category_id: catMakanan.id,
      consignor_id: null,
      nama: "Mie Ayam Bakso",
      slug: "mie-ayam-bakso",
      deskripsi: "Mie kenyal dengan topping ayam kecap gurih, dua bakso sapi asli, sawi hijau, dan kuah kaldu hangat.",
      harga: 13000,
      foto_url: "/images/mie-ayam-bakso.svg",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: 20,
      bisa_preorder: false,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.NONE,
      nilai_bagi_hasil: 0,
    },
    {
      category_id: catMakanan.id,
      consignor_id: consignorSari.id,
      nama: "Roti Bakar Coklat Keju",
      slug: "roti-bakar-coklat-keju",
      deskripsi: "Roti tawar tebal dipanggang renyah dengan isian coklat lumer dan parutan keju cheddar.",
      harga: 9000,
      foto_url: "/images/roti-bakar-coklat.jpg",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: 15,
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.PERSEN,
      nilai_bagi_hasil: 15,
    },
    {
      category_id: catRingan.id,
      consignor_id: consignorSari.id,
      nama: "Risoles Mayo (Isi 2)",
      slug: "risoles-mayo",
      deskripsi: "Risoles kulit lembut berbalut tepung roti renyah dengan isian smoked beef, telur rebus, dan saus mayo creamy.",
      harga: 7000,
      foto_url: "/images/risoles-mayo.jpg",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: 30,
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.NOMINAL_PER_UNIT,
      nilai_bagi_hasil: 1000,
    },
    {
      category_id: catRingan.id,
      consignor_id: null,
      nama: "Es Matcha Latte",
      slug: "es-matcha-latte",
      deskripsi: "Minuman matcha hijau Jepang dipadukan susu segar dingin tanpa pemanis berlebih.",
      harga: 10000,
      foto_url: "/images/matcha-latte-cup.jpg",
      aktif: true,
      mode_stok: StockMode.HARIAN,
      stok_default: 24,
      bisa_preorder: false,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.NONE,
      nilai_bagi_hasil: 0,
    },
    {
      category_id: catRingan.id,
      consignor_id: consignorOsis.id,
      nama: "Keripik Pisang Renyah",
      slug: "keripik-pisang-renyah",
      deskripsi: "Keripik pisang kepok pilihan tipis renyah dengan rasa manis gurih alami kemasan 80g.",
      harga: 6000,
      foto_url: "/images/keripik-pisang.svg",
      aktif: true,
      mode_stok: StockMode.KUMULATIF,
      stok_default: 35,
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.PERSEN,
      nilai_bagi_hasil: 10,
    },
    {
      category_id: catPeralatan.id,
      consignor_id: null,
      nama: "Paket Alat Tulis Lengkap",
      slug: "paket-alat-tulis-lengkap",
      deskripsi: "Set pulpen gel, pensil 2B, penggaris 15cm, penghapus, dan sticky notes siap pakai untuk ujian & catatan.",
      harga: 16000,
      foto_url: "/images/paket-alat-tulis.jpg",
      aktif: true,
      mode_stok: StockMode.KUMULATIF,
      stok_default: 40,
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.NONE,
      nilai_bagi_hasil: 0,
    },
    {
      category_id: catPeralatan.id,
      consignor_id: consignorOsis.id,
      nama: "Buku Tulis Spiral SMART-K",
      slug: "buku-tulis-spiral-bradis",
      deskripsi: "Buku catatan hardcover ukuran B5 isi 80 lembar kertas tebal anti-tembus tinta.",
      harga: 12000,
      foto_url: "/images/buku-tulis-bradis.jpg",
      aktif: true,
      mode_stok: StockMode.KUMULATIF,
      stok_default: 50,
      bisa_preorder: true,
      maks_hari_preorder: 1,
      tipe_bagi_hasil: RevenueShareType.PERSEN,
      nilai_bagi_hasil: 10,
    },
  ];

  for (const prod of productsData) {
    const created = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {},
      create: prod,
    });

    // Ensure cumulative products have sentinel stock row 1970-01-01
    if (created.mode_stok === StockMode.KUMULATIF) {
      await prisma.dailyStock.upsert({
        where: {
          product_id_tanggal: {
            product_id: created.id,
            tanggal: new Date("1970-01-01T00:00:00.000Z"),
          },
        },
        update: {},
        create: {
          product_id: created.id,
          tanggal: new Date("1970-01-01T00:00:00.000Z"),
          stok_awal: created.stok_default,
          terjual: 0,
          ditahan: 0,
        },
      });
    }
  }

  // 7. Settings
  const defaultSettings: Record<string, string> = {
    canteen_name: "SMART-K",
    canteen_tagline: "Pesan dari kelas, ambil tanpa antre.",
    announcement: "Pesan sebelum jam istirahat agar pesananmu langsung siap diambil di loket!",
    emergency_closed: "false",
    special_open_today: "false",
    qr_expiry_minutes: "10",
    max_items_per_order: "15",
    max_qty_per_product: "5",
    low_stock_threshold: "5",
    show_consignor_label: "true",
    contact_whatsapp: "0812-3456-7890",
    contact_email: "kantin@bradis.sch.id",
    contact_location: "Gedung Kantin Lt. 1, Area Tengah Sekolah",
    email_footer_text: "Terima kasih sudah memesan di SMART-K. Tunjukkan kode pesanan saat mengambil di loket.",
    refund_policy:
      "Pembatalan oleh kantin (misalnya stok habis setelah pembayaran terkonfirmasi) akan dikembalikan penuh 100% melalui admin. Pesanan yang sudah diproses tidak dapat dibatalkan.",
    privacy_policy:
      "Data pembeli (nama, kelas, email, WhatsApp) hanya digunakan untuk pemrosesan pesanan, pengiriman nota, dan konfirmasi pengambilan di SMART-K.",
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  // 8. Canteen Managers (Pengelola Kantin)
  const existingManagers = await prisma.canteenManager.count();
  if (existingManagers === 0) {
    await prisma.canteenManager.createMany({
      data: [
        {
          nama: "Ibu Ratna Wijaya",
          jabatan: "Kepala Pengelola Kantin",
          hari_tugas: [1, 2, 3, 4, 5],
          shift_mulai: "06:30",
          shift_selesai: "14:00",
          status_manual: "AUTO",
          deskripsi: "Mengawasi kualitas menu, kebersihan area kantin, serta koordinasi pesanan online.",
          urutan: 1,
          aktif: true,
        },
        {
          nama: "Pak Hendra",
          jabatan: "Kasir & Penyiapan Pesanan",
          hari_tugas: [1, 2, 3, 4, 5],
          shift_mulai: "06:30",
          shift_selesai: "11:30",
          status_manual: "AUTO",
          deskripsi: "Menjaga loket pengambilan pagi hingga istirahat pertama dan mengecek pembayaran QRIS.",
          urutan: 2,
          aktif: true,
        },
        {
          nama: "Kak Nisa",
          jabatan: "Petugas Shift Siang & Titipan",
          hari_tugas: [1, 2, 3, 4, 5],
          shift_mulai: "10:00",
          shift_selesai: "14:30",
          status_manual: "AUTO",
          deskripsi: "Mengelola stok istirahat kedua, peralatan sekolah, dan penerimaan produk titip jualan.",
          urutan: 3,
          aktif: true,
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
