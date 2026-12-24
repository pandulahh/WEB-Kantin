import { NextRequest, NextResponse } from "next/server";
import { OverrideType } from "@prisma/client";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCanteenStatus } from "@/lib/schedule";
import { dateStrToUtcDateOnly } from "@/lib/time";

export async function GET() {
  try {
    await requireAdmin();
    const [status, storeHours, overrides, pickupSlots, schedules, categories, products] =
      await Promise.all([
        getCanteenStatus(),
        prisma.storeHour.findMany({ orderBy: { hari: "asc" } }),
        prisma.scheduleOverride.findMany({ orderBy: { tanggal: "desc" }, take: 30 }),
        prisma.pickupSlot.findMany({ orderBy: { urutan: "asc" } }),
        prisma.productSchedule.findMany({
          include: {
            product: { select: { id: true, nama: true } },
            category: { select: { id: true, nama: true } },
          },
        }),
        prisma.category.findMany({ orderBy: { urutan: "asc" }, select: { id: true, nama: true } }),
        prisma.product.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } }),
      ]);

    return NextResponse.json({
      status,
      storeHours,
      overrides,
      pickupSlots,
      schedules,
      categories,
      products,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat jadwal." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as {
      action:
        | "toggle_emergency"
        | "toggle_special_open"
        | "update_store_hour"
        | "add_override"
        | "delete_override"
        | "add_window"
        | "delete_window"
        | "toggle_pickup_slot"
        | "add_pickup_slot";
      value?: boolean;
      id?: number;
      hari?: number;
      buka?: string;
      tutup?: string;
      libur?: boolean;
      tanggal?: string;
      tipe?: OverrideType;
      keterangan?: string;
      product_id?: number | null;
      category_id?: number | null;
      jam_mulai?: string;
      jam_selesai?: string;
      nama?: string;
      aktif?: boolean;
    };

    if (body.action === "toggle_emergency") {
      const nextVal = body.value ? "true" : "false";
      await prisma.setting.upsert({
        where: { key: "emergency_closed" },
        update: { value: nextVal },
        create: { key: "emergency_closed", value: nextVal },
      });
      await logAudit(admin.id, "EMERGENCY_CLOSE", "settings:emergency_closed", `Set ${nextVal}`);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "toggle_special_open") {
      const nextVal = body.value ? "true" : "false";
      await prisma.setting.upsert({
        where: { key: "special_open_today" },
        update: { value: nextVal },
        create: { key: "special_open_today", value: nextVal },
      });
      await logAudit(admin.id, "SPECIAL_OPEN", "settings:special_open_today", `Set ${nextVal}`);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "update_store_hour" && body.hari !== undefined) {
      await prisma.storeHour.update({
        where: { hari: body.hari },
        data: { buka: body.buka, tutup: body.tutup, libur: body.libur },
      });
      await logAudit(
        admin.id,
        "UPDATE_STORE_HOUR",
        `store_hour:${body.hari}`,
        `Buka ${body.buka} Tutup ${body.tutup} Libur=${body.libur}`
      );
      return NextResponse.json({ ok: true });
    }

    if (body.action === "add_override" && body.tanggal && body.tipe) {
      await prisma.scheduleOverride.upsert({
        where: { tanggal: dateStrToUtcDateOnly(body.tanggal) },
        update: {
          tipe: body.tipe,
          buka: body.buka || null,
          tutup: body.tutup || null,
          keterangan: body.keterangan || "",
        },
        create: {
          tanggal: dateStrToUtcDateOnly(body.tanggal),
          tipe: body.tipe,
          buka: body.buka || null,
          tutup: body.tutup || null,
          keterangan: body.keterangan || "",
        },
      });
      await logAudit(admin.id, "ADD_OVERRIDE", `override:${body.tanggal}`, `${body.tipe}: ${body.keterangan}`);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "delete_override" && body.id) {
      await prisma.scheduleOverride.delete({ where: { id: body.id } });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "add_window" && body.jam_mulai && body.jam_selesai) {
      await prisma.productSchedule.create({
        data: {
          product_id: body.product_id || null,
          category_id: body.category_id || null,
          hari: body.hari ?? null,
          jam_mulai: body.jam_mulai,
          jam_selesai: body.jam_selesai,
          aktif: true,
        },
      });
      await logAudit(
        admin.id,
        "ADD_SELLING_WINDOW",
        `window`,
        `${body.jam_mulai}-${body.jam_selesai}`
      );
      return NextResponse.json({ ok: true });
    }

    if (body.action === "delete_window" && body.id) {
      await prisma.productSchedule.delete({ where: { id: body.id } });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "toggle_pickup_slot" && body.id) {
      await prisma.pickupSlot.update({
        where: { id: body.id },
        data: { aktif: Boolean(body.aktif) },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "add_pickup_slot" && body.nama && body.jam_mulai && body.jam_selesai) {
      const count = await prisma.pickupSlot.count();
      await prisma.pickupSlot.create({
        data: {
          nama: body.nama,
          jam_mulai: body.jam_mulai,
          jam_selesai: body.jam_selesai,
          urutan: count + 1,
          aktif: true,
        },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Aksi jadwal tidak valid." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal mengubah jadwal." }, { status: 500 });
  }
}
