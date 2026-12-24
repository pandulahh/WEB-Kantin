import { prisma } from "./db";
import {
  CanteenStatus,
  ensureDailyStockRow,
  evaluateProductWindow,
  getCanteenStatus,
  getNextOperationalDates,
  getStockBucketDateStr,
} from "./schedule";
import { getAllSettings } from "./settings";
import { CUMULATIVE_STOCK_SENTINEL_DATE, dateStrToUtcDateOnly, getWibNow, utcDateOnlyToStr } from "./time";

export interface PublicProductDTO {
  id: number;
  nama: string;
  slug: string;
  deskripsi: string;
  harga: number;
  foto_url: string | null;
  category_id: number;
  category_slug: string;
  category_nama: string;
  category_warna: string;
  mode_stok: "HARIAN" | "KUMULATIF";
  bisa_preorder: boolean;
  maks_hari_preorder: number;
  consignor_label: string | null;
  stok_tersedia: number;
  stok_preorder: number;
  within_window: boolean;
  next_window_time: string | null;
  window_label: string | null;
  can_order_today: boolean;
  can_preorder: boolean;
  status_code: "TERSEDIA" | "MENIPIS" | "HABIS" | "LUAR_JADWAL" | "PREORDER_ONLY";
  status_label: string;
}

export interface PublicCategoryDTO {
  id: number;
  nama: string;
  slug: string;
  urutan: number;
  deskripsi_singkat: string;
  ikon: string;
  warna_aksen: string;
  foto_kolase_url: string | null;
  mosaic_images: string[];
  available_now_count: number;
  total_products: number;
  next_schedule_label: string | null;
}

export async function getPublicCatalog(options?: {
  categorySlug?: string;
  search?: string;
}): Promise<{
  canteenStatus: CanteenStatus;
  categories: PublicCategoryDTO[];
  products: PublicProductDTO[];
  pickupSlots: { id: number; nama: string; jam_mulai: string; jam_selesai: string }[];
  nextOperationalDates: { dateStr: string; label: string; buka: string; tutup: string }[];
  settings: {
    canteen_name: string;
    canteen_tagline: string;
    max_items_per_order: number;
    max_qty_per_product: number;
    refund_policy: string;
    privacy_policy: string;
    contact_whatsapp: string;
    contact_email: string;
    contact_location: string;
  };
}> {
  const wib = getWibNow();
  const [canteenStatus, settings, categories, rawProducts, pickupSlots, nextOperationalDates] =
    await Promise.all([
      getCanteenStatus(),
      getAllSettings(),
      prisma.category.findMany({
        orderBy: { urutan: "asc" },
        include: { schedules: true },
      }),
      prisma.product.findMany({
        where: { aktif: true },
        orderBy: [{ category: { urutan: "asc" } }, { id: "asc" }],
        include: {
          category: { include: { schedules: true } },
          consignor: true,
          schedules: true,
        },
      }),
      prisma.pickupSlot.findMany({
        where: { aktif: true },
        orderBy: { urutan: "asc" },
        select: { id: true, nama: true, jam_mulai: true, jam_selesai: true },
      }),
      getNextOperationalDates(2, wib.dateStr),
    ]);

  const lowStockThreshold = Number(settings.low_stock_threshold) || 5;
  const showConsignorLabel = settings.show_consignor_label === "true";
  const nextOpDateStr = nextOperationalDates[0]?.dateStr;

  // Batch-fetch all relevant dailyStock rows in 1 query instead of N upserts
  const targetDates = [wib.dateStr, CUMULATIVE_STOCK_SENTINEL_DATE];
  if (nextOpDateStr) targetDates.push(nextOpDateStr);

  const stockRows = await prisma.dailyStock.findMany({
    where: {
      product_id: { in: rawProducts.map((p) => p.id) },
      tanggal: { in: targetDates.map(dateStrToUtcDateOnly) },
    },
  });

  const stockMap = new Map<string, (typeof stockRows)[number]>();
  for (const row of stockRows) {
    stockMap.set(`${row.product_id}:${utcDateOnlyToStr(row.tanggal)}`, row);
  }

  const allProductDTOs: PublicProductDTO[] = await Promise.all(
    rawProducts.map(async (p) => {
      const todayBucket = getStockBucketDateStr(p.mode_stok, wib.dateStr);
      let todayStockRow = stockMap.get(`${p.id}:${todayBucket}`);
      if (!todayStockRow) {
        todayStockRow = await ensureDailyStockRow(p, wib.dateStr);
      }

      const stokTersedia = Math.max(
        0,
        todayStockRow.stok_awal - todayStockRow.terjual - todayStockRow.ditahan
      );

      let stokPreorder = stokTersedia;
      if (p.bisa_preorder && nextOpDateStr) {
        const preBucket = getStockBucketDateStr(p.mode_stok, nextOpDateStr);
        let preRow = stockMap.get(`${p.id}:${preBucket}`);
        if (!preRow) {
          preRow = await ensureDailyStockRow(p, nextOpDateStr);
        }
        stokPreorder = Math.max(0, preRow.stok_awal - preRow.terjual - preRow.ditahan);
      }

      const win = evaluateProductWindow(
        p.schedules,
        p.category.schedules,
        wib.dayOfWeek,
        wib.minutesOfDay
      );

      const canOrderToday = canteenStatus.isOpen && win.withinWindow && stokTersedia > 0;
      const canPreorder = p.bisa_preorder && !canteenStatus.emergencyClosed && stokPreorder > 0;

      let statusCode: PublicProductDTO["status_code"] = "TERSEDIA";
      let statusLabel = "Tersedia";

      if (canteenStatus.emergencyClosed) {
        statusCode = "LUAR_JADWAL";
        statusLabel = "Tutup Darurat";
      } else if (canOrderToday) {
        if (stokTersedia <= lowStockThreshold) {
          statusCode = "MENIPIS";
          statusLabel = `Sisa ${stokTersedia}`;
        } else {
          statusCode = "TERSEDIA";
          statusLabel = "Tersedia";
        }
      } else if (!canteenStatus.isOpen || !win.withinWindow) {
        if (canPreorder) {
          statusCode = "PREORDER_ONLY";
          statusLabel = !win.withinWindow && win.nextWindowTime
            ? `Tersedia pukul ${win.nextWindowTime} (Bisa pre-order)`
            : "Bisa pre-order";
        } else {
          statusCode = "LUAR_JADWAL";
          statusLabel = !win.withinWindow && win.nextWindowTime
            ? `Tersedia pukul ${win.nextWindowTime}`
            : `Buka pukul ${canteenStatus.buka}`;
        }
      } else {
        // Store is open and within window, but today's stock is 0
        if (canPreorder) {
          statusCode = "PREORDER_ONLY";
          statusLabel = "Habis hari ini • Bisa pre-order";
        } else {
          statusCode = "HABIS";
          statusLabel = "Habis";
        }
      }

      return {
        id: p.id,
        nama: p.nama,
        slug: p.slug,
        deskripsi: p.deskripsi,
        harga: p.harga,
        foto_url: p.foto_url,
        category_id: p.category_id,
        category_slug: p.category.slug,
        category_nama: p.category.nama,
        category_warna: p.category.warna_aksen,
        mode_stok: p.mode_stok,
        bisa_preorder: p.bisa_preorder,
        maks_hari_preorder: p.maks_hari_preorder,
        consignor_label:
          showConsignorLabel && p.consignor ? `Titipan oleh ${p.consignor.nama}` : null,
        stok_tersedia: stokTersedia,
        stok_preorder: stokPreorder,
        within_window: win.withinWindow,
        next_window_time: win.nextWindowTime,
        window_label: win.windowLabel,
        can_order_today: canOrderToday,
        can_preorder: canPreorder,
        status_code: statusCode,
        status_label: statusLabel,
      };
    })
  );

  const categoryDTOs: PublicCategoryDTO[] = categories.map((cat) => {
    const catProducts = allProductDTOs.filter((p) => p.category_id === cat.id);
    const availableNowCount = catProducts.filter((p) => p.can_order_today).length;
    const autoImages = catProducts
      .map((p) => p.foto_url)
      .filter((u): u is string => Boolean(u))
      .slice(0, 4);

    const mosaicImages = cat.foto_kolase_url ? [cat.foto_kolase_url] : autoImages;

    let nextScheduleLabel: string | null = null;
    if (availableNowCount === 0 && catProducts.length > 0) {
      const nextWin = catProducts.find((p) => p.next_window_time)?.next_window_time;
      nextScheduleLabel = nextWin
        ? `Tersedia pukul ${nextWin}`
        : !canteenStatus.isOpen
        ? `Buka pukul ${canteenStatus.buka}`
        : null;
    }

    return {
      id: cat.id,
      nama: cat.nama,
      slug: cat.slug,
      urutan: cat.urutan,
      deskripsi_singkat: cat.deskripsi_singkat,
      ikon: cat.ikon,
      warna_aksen: cat.warna_aksen,
      foto_kolase_url: cat.foto_kolase_url,
      mosaic_images: mosaicImages,
      available_now_count: availableNowCount,
      total_products: catProducts.length,
      next_schedule_label: nextScheduleLabel,
    };
  });

  let filteredProducts = allProductDTOs;
  if (options?.categorySlug && options.categorySlug !== "semua") {
    filteredProducts = filteredProducts.filter((p) => p.category_slug === options.categorySlug);
  }
  if (options?.search && options.search.trim().length > 0) {
    const q = options.search.trim().toLowerCase();
    filteredProducts = filteredProducts.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.deskripsi.toLowerCase().includes(q) ||
        p.category_nama.toLowerCase().includes(q)
    );
  }

  return {
    canteenStatus,
    categories: categoryDTOs,
    products: filteredProducts,
    pickupSlots,
    nextOperationalDates,
    settings: {
      canteen_name: settings.canteen_name,
      canteen_tagline: settings.canteen_tagline,
      max_items_per_order: Number(settings.max_items_per_order) || 15,
      max_qty_per_product: Number(settings.max_qty_per_product) || 5,
      refund_policy: settings.refund_policy,
      privacy_policy: settings.privacy_policy,
      contact_whatsapp: settings.contact_whatsapp,
      contact_email: settings.contact_email,
      contact_location: settings.contact_location,
    },
  };
}
