import { NextRequest, NextResponse } from "next/server";
import { ManagerStatusMode } from "@prisma/client";
import { z } from "zod";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { resolveManagerStatus } from "@/lib/managers";

const managerSchema = z.object({
  nama: z.string().trim().min(2, "Nama wajib diisi").max(191),
  jabatan: z.string().trim().min(2, "Jabatan wajib diisi").max(120),
  foto_url: z.string().trim().max(255).nullable().optional(),
  hari_tugas: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5]),
  shift_mulai: z.string().regex(/^\d{2}:\d{2}$/, "Format jam mulai HH:MM"),
  shift_selesai: z.string().regex(/^\d{2}:\d{2}$/, "Format jam selesai HH:MM"),
  status_manual: z.nativeEnum(ManagerStatusMode).default(ManagerStatusMode.AUTO),
  deskripsi: z.string().trim().max(500).nullable().optional(),
  pengganti_id: z.number().int().positive().nullable().optional(),
  urutan: z.number().int().min(0).default(0),
  aktif: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const managers = await prisma.canteenManager.findMany({
      orderBy: [{ urutan: "asc" }, { id: "asc" }],
      include: {
        pengganti: { select: { id: true, nama: true, jabatan: true } },
      },
    });

    const now = new Date();
    const enriched = managers.map((m) => {
      const hariList = Array.isArray(m.hari_tugas)
        ? (m.hari_tugas as unknown[]).map(Number).filter((n) => Number.isInteger(n))
        : [];
      const resolved = resolveManagerStatus(
        hariList,
        m.shift_mulai,
        m.shift_selesai,
        m.status_manual,
        now
      );
      return {
        ...m,
        hari_tugas: hariList,
        resolved_status: resolved.status,
        resolved_label: resolved.label,
      };
    });

    return NextResponse.json({ managers: enriched });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memuat data pengelola kantin." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = managerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const d = parsed.data;
    const count = await prisma.canteenManager.count();

    const created = await prisma.canteenManager.create({
      data: {
        nama: d.nama,
        jabatan: d.jabatan,
        foto_url: d.foto_url || null,
        hari_tugas: d.hari_tugas,
        shift_mulai: d.shift_mulai,
        shift_selesai: d.shift_selesai,
        status_manual: d.status_manual,
        deskripsi: d.deskripsi || null,
        pengganti_id: d.pengganti_id || null,
        urutan: d.urutan || count + 1,
        aktif: d.aktif,
      },
    });

    await logAudit(admin.id, "CREATE_MANAGER", `manager:${created.id}`, `Tambah pengelola ${created.nama}`);
    return NextResponse.json({ manager: created });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal menambah pengelola." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await req.json()) as { id: number } & Record<string, unknown>;
    if (!body.id) return NextResponse.json({ error: "ID pengelola wajib diisi." }, { status: 400 });

    const parsed = managerSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const d = parsed.data;
    if (d.pengganti_id === body.id) {
      return NextResponse.json({ error: "Petugas pengganti tidak boleh diri sendiri." }, { status: 400 });
    }

    const updated = await prisma.canteenManager.update({
      where: { id: body.id },
      data: {
        nama: d.nama,
        jabatan: d.jabatan,
        foto_url: d.foto_url === undefined ? undefined : d.foto_url,
        hari_tugas: d.hari_tugas,
        shift_mulai: d.shift_mulai,
        shift_selesai: d.shift_selesai,
        status_manual: d.status_manual,
        deskripsi: d.deskripsi === undefined ? undefined : d.deskripsi,
        pengganti_id: d.pengganti_id === undefined ? undefined : d.pengganti_id,
        urutan: d.urutan,
        aktif: d.aktif,
      },
    });

    await logAudit(admin.id, "UPDATE_MANAGER", `manager:${updated.id}`, `Perbarui pengelola ${updated.nama}`);
    return NextResponse.json({ manager: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal memperbarui pengelola." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    await prisma.canteenManager.delete({ where: { id } });
    await logAudit(admin.id, "DELETE_MANAGER", `manager:${id}`, "Hapus profil pengelola");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: "Gagal menghapus pengelola." }, { status: 500 });
  }
}
