import { NextRequest, NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  try {
    await requireAdmin([AdminRole.SUPER_ADMIN]);
    const [settings, emailLogs] = await Promise.all([
      getAllSettings(),
      prisma.emailLog.findMany({
        orderBy: { created_at: "desc" },
        take: 40,
        select: {
          id: true,
          tujuan: true,
          subjek: true,
          tipe: true,
          status: true,
          error_msg: true,
          sent_at: true,
          created_at: true,
          html_body: true,
        },
      }),
    ]);
    return NextResponse.json({ settings, emailLogs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Gagal memuat pengaturan." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin([AdminRole.SUPER_ADMIN]);
    const body = (await req.json()) as { settings: Record<string, string> };
    if (!body.settings || typeof body.settings !== "object") {
      return NextResponse.json({ error: "Payload pengaturan tidak valid." }, { status: 400 });
    }

    for (const [key, value] of Object.entries(body.settings)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }

    await logAudit(admin.id, "UPDATE_SETTINGS", "settings", `Memperbarui ${Object.keys(body.settings).length} pengaturan`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Gagal menyimpan pengaturan." }, { status: 500 });
  }
}
