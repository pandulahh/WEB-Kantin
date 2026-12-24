import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, PaymentStatus, RevenueShareType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createDynamicQrisPayment, expireOverdueOrders } from "@/lib/payment";
import { checkRateLimit, verifyTurnstileToken } from "@/lib/rate-limit";
import {
  ensureDailyStockRow,
  evaluateProductWindow,
  getCanteenStatus,
  getNextOperationalDates,
  getStockBucketDateStr,
} from "@/lib/schedule";
import { getAllSettings } from "@/lib/settings";
import { dateStrToUtcDateOnly, getWibNow } from "@/lib/time";
import { generateOrderCode, normalizeEmail } from "@/lib/utils";

const checkoutSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  kelas: z.string().trim().min(1, "Kelas atau jabatan wajib diisi").max(80),
  email: z.string().trim().email("Email belum benar. Contoh: nama@email.com").max(191),
  whatsapp: z.string().trim().max(32).optional().default(""),
  catatan: z.string().trim().max(500).optional().default(""),
  waktu_ambil: z.string().trim().min(1, "Pilih waktu pengambilan"),
  tanggal_ambil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid"),
  agree_policy: z.literal(true, {
    errorMap: () => ({ message: "Anda harus menyetujui ringkasan & kebijakan kantin" }),
  }),
  turnstile_token: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        qty: z.number().int().min(1).max(50),
        catatan: z.string().trim().max(200).optional(),
      })
    )
    .min(1, "Keranjang masih kosong"),
});

function computeRevenueShare(
  tipe: RevenueShareType,
  nilai: number,
  harga: number,
  qty: number,
  hasConsignor: boolean
): { komisi: number; bagianPenitip: number } {
  if (!hasConsignor || tipe === RevenueShareType.NONE) {
    return { komisi: 0, bagianPenitip: 0 };
  }
  const subtotal = harga * qty;
  if (tipe === RevenueShareType.PERSEN) {
    const komisi = Math.round((subtotal * nilai) / 100);
    return { komisi, bagianPenitip: Math.max(0, subtotal - komisi) };
  }
  // NOMINAL_PER_UNIT -> komisi kantin per unit = nilai
  const komisi = Math.min(subtotal, nilai * qty);
  return { komisi, bagianPenitip: Math.max(0, subtotal - komisi) };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || "Data checkout tidak valid.";
      return NextResponse.json({ error: firstErr, issues: parsed.error.issues }, { status: 400 });
    }

    const input = parsed.data;
    const emailNormalized = normalizeEmail(input.email);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

    // Rate limiting (CO-07)
    const ipRate = checkRateLimit(`checkout:ip:${ip}`, 15, 60_000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan. Coba lagi dalam ${ipRate.retryAfterSec} detik.` },
        { status: 429 }
      );
    }
    const emailRate = checkRateLimit(`checkout:email:${emailNormalized}`, 10, 60_000);
    if (!emailRate.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak pesanan untuk email ini. Tunggu ${emailRate.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    const turnstileOk = await verifyTurnstileToken(input.turnstile_token);
    if (!turnstileOk) {
      return NextResponse.json({ error: "Verifikasi anti-bot gagal. Muat ulang halaman." }, { status: 400 });
    }

    // Release expired holds first
    await expireOverdueOrders().catch(() => 0);

    const wib = getWibNow();
    const [canteenStatus, settings, nextOpDates] = await Promise.all([
      getCanteenStatus(),
      getAllSettings(),
      getNextOperationalDates(2, wib.dateStr),
    ]);

    if (canteenStatus.emergencyClosed) {
      return NextResponse.json(
        { error: "Kantin sedang Tutup Darurat sementara. Pemesanan dihentikan." },
        { status: 400 }
      );
    }

    const maxItemsOrder = Number(settings.max_items_per_order) || 15;
    const maxQtyProduct = Number(settings.max_qty_per_product) || 5;
    const qrMinutes = Number(settings.qr_expiry_minutes) || 10;

    const totalQty = input.items.reduce((acc, i) => acc + i.qty, 0);
    if (totalQty > maxItemsOrder) {
      return NextResponse.json(
        { error: `Maksimal ${maxItemsOrder} item per pesanan.` },
        { status: 400 }
      );
    }

    for (const item of input.items) {
      if (item.qty > maxQtyProduct) {
        return NextResponse.json(
          { error: `Maksimal ${maxQtyProduct} porsi per produk.` },
          { status: 400 }
        );
      }
    }

    // Merge duplicate productIds
    const mergedMap = new Map<number, { productId: number; qty: number; catatan?: string }>();
    for (const item of input.items) {
      const existing = mergedMap.get(item.productId);
      if (existing) {
        existing.qty += item.qty;
        if (item.catatan) existing.catatan = item.catatan;
      } else {
        mergedMap.set(item.productId, { ...item });
      }
    }
    const orderedItems = Array.from(mergedMap.values()).sort((a, b) => a.productId - b.productId);

    const products = await prisma.product.findMany({
      where: { id: { in: orderedItems.map((i) => i.productId) }, aktif: true },
      include: {
        category: { include: { schedules: true } },
        schedules: true,
      },
    });

    if (products.length !== orderedItems.length) {
      return NextResponse.json(
        { error: "Sebagian produk sudah tidak aktif atau tidak ditemukan." },
        { status: 400 }
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    const allPreorderable = products.every((p) => p.bisa_preorder);
    const isToday = input.tanggal_ambil === wib.dateStr;
    const allowedPreorderDates = nextOpDates.map((d) => d.dateStr);

    if (!allPreorderable && !isToday) {
      return NextResponse.json(
        { error: "Keranjang berisi item non-pre-order, tanggal ambil harus hari ini." },
        { status: 400 }
      );
    }

    if (!isToday && !allowedPreorderDates.includes(input.tanggal_ambil)) {
      return NextResponse.json(
        { error: "Tanggal pengambilan pre-order tidak valid atau di luar hari operasional." },
        { status: 400 }
      );
    }

    if (isToday) {
      if (!canteenStatus.isOpen) {
        return NextResponse.json(
          {
            error: `Kantin sedang tutup (${canteenStatus.statusLabel}). ${
              allPreorderable ? "Pilih tanggal hari operasional berikutnya untuk pre-order." : ""
            }`,
          },
          { status: 400 }
        );
      }

      for (const p of products) {
        const win = evaluateProductWindow(
          p.schedules,
          p.category.schedules,
          wib.dayOfWeek,
          wib.minutesOfDay
        );
        if (!win.withinWindow) {
          return NextResponse.json(
            {
              error: `${p.nama} sedang di luar jam jual (Tersedia pukul ${win.nextWindowTime}).`,
            },
            { status: 400 }
          );
        }
      }
    }

    // Ensure stock rows exist before atomic reservation (STK-03)
    for (const item of orderedItems) {
      const p = productMap.get(item.productId)!;
      await ensureDailyStockRow(p, input.tanggal_ambil);
    }

    const total = orderedItems.reduce((sum, item) => {
      const p = productMap.get(item.productId)!;
      return sum + p.harga * item.qty;
    }, 0);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + qrMinutes * 60 * 1000);
    const orderCode = generateOrderCode(wib.yymmdd);

    // Execute atomic reservation with up to 2 deadlock retries (PRD 8.3)
    let createdOrderId = 0;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        createdOrderId = await prisma.$transaction(async (tx) => {
          for (const item of orderedItems) {
            const p = productMap.get(item.productId)!;
            const bucketStr = getStockBucketDateStr(p.mode_stok, input.tanggal_ambil);
            const affected = await tx.$executeRaw`
              UPDATE daily_stock
              SET ditahan = ditahan + ${item.qty},
                  updated_at = ${now}
              WHERE product_id = ${p.id}
                AND tanggal = ${bucketStr}
                AND (stok_awal - terjual - ditahan) >= ${item.qty}
            `;

            if (affected !== 1) {
              throw new Error(`STOCK_OUT:${p.nama}`);
            }
          }

          const order = await tx.order.create({
            data: {
              kode: orderCode,
              nama: input.nama,
              kelas: input.kelas,
              email: emailNormalized,
              whatsapp: input.whatsapp || null,
              catatan: input.catatan || null,
              waktu_ambil: input.waktu_ambil,
              tanggal_ambil: dateStrToUtcDateOnly(input.tanggal_ambil),
              total,
              status: OrderStatus.MENUNGGU_PEMBAYARAN,
              dibuka_admin: false,
              items: {
                create: orderedItems.map((item) => {
                  const p = productMap.get(item.productId)!;
                  const share = computeRevenueShare(
                    p.tipe_bagi_hasil,
                    p.nilai_bagi_hasil,
                    p.harga,
                    item.qty,
                    Boolean(p.consignor_id)
                  );
                  return {
                    product_id: p.id,
                    consignor_id: p.consignor_id,
                    nama_snapshot: p.nama,
                    harga_snapshot: p.harga,
                    qty: item.qty,
                    subtotal: p.harga * item.qty,
                    komisi_snapshot: share.komisi,
                    bagian_penitip: share.bagianPenitip,
                    catatan: item.catatan || null,
                  };
                }),
              },
            },
          });

          return order.id;
        });
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.startsWith("STOCK_OUT:")) {
          const prodName = msg.replace("STOCK_OUT:", "");
          return NextResponse.json(
            { error: `Maaf, stok ${prodName} tidak mencukupi atau baru saja habis.` },
            { status: 409 }
          );
        }
        if (attempt === 2) throw err;
      }
    }

    // Create QRIS payment outside stock lock
    const qris = await createDynamicQrisPayment({
      orderCode,
      amount: total,
      expiresAt,
      buyerName: input.nama,
      buyerEmail: emailNormalized,
    });

    await prisma.payment.create({
      data: {
        order_id: createdOrderId,
        provider: qris.provider,
        provider_ref: qris.providerRef,
        amount: total,
        fee_gateway: qris.feeGateway,
        status: PaymentStatus.PENDING,
        qris_payload: qris.qrisPayload,
        expires_at: expiresAt,
      },
    });

    return NextResponse.json({
      kode: orderCode,
      email: emailNormalized,
      total,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err) {
    console.error("POST /api/checkout error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat membuat pesanan." }, { status: 500 });
  }
}
