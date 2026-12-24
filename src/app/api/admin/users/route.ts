import { NextRequest, NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { logAudit, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeEmail } from "@/lib/utils";

const createUserSchema = z.object({
  nama: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8, "Password minimal 8 karakter"),
  role: z.nativeEnum(AdminRole),
});

export async function GET() {
  try {
    await requireAdmin([AdminRole.SUPER_ADMIN]);
    const users = await prisma.admin.findMany({
      orderBy: { created_at: "asc" },
      select: { id: true, nama: true, email: true, role: true, aktif: true, created_at: true },
    });
    return NextResponse.json({ users });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Gagal memuat pengguna." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin([AdminRole.SUPER_ADMIN]);
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const email = normalizeEmail(parsed.data.email);
    const exists = await prisma.admin.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });

    const password_hash = await bcrypt.hash(parsed.data.password, 10);
    const created = await prisma.admin.create({
      data: {
        nama: parsed.data.nama,
        email,
        password_hash,
        role: parsed.data.role,
        aktif: true,
      },
      select: { id: true, nama: true, email: true, role: true, aktif: true },
    });

    await logAudit(admin.id, "CREATE_ADMIN", `admin:${created.id}`, `Buat akun ${created.email} (${created.role})`);
    return NextResponse.json({ user: created });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Gagal menambah pengguna." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin([AdminRole.SUPER_ADMIN]);
    const body = (await req.json()) as {
      id: number;
      aktif?: boolean;
      role?: AdminRole;
      password?: string;
    };

    if (body.id === admin.id && body.aktif === false) {
      return NextResponse.json({ error: "Tidak dapat menonaktifkan akun sendiri." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (body.aktif !== undefined) data.aktif = body.aktif;
    if (body.role !== undefined) data.role = body.role;
    if (body.password && body.password.length >= 8) {
      data.password_hash = await bcrypt.hash(body.password, 10);
    }

    const updated = await prisma.admin.update({
      where: { id: body.id },
      data,
      select: { id: true, nama: true, email: true, role: true, aktif: true },
    });

    await logAudit(admin.id, "UPDATE_ADMIN", `admin:${updated.id}`, `Update akun ${updated.email}`);
    return NextResponse.json({ user: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Gagal memperbarui pengguna." }, { status: 500 });
  }
}
