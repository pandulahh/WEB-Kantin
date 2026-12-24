import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { logAudit, setAdminSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rate = checkRateLimit(`admin-login:${ip}`, 10, 300_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan login. Coba lagi dalam ${rate.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const email = normalizeEmail(parsed.data.email);
    const admin = await prisma.admin.findUnique({ where: { email } });

    if (!admin || !admin.aktif) {
      return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.password, admin.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    }

    await setAdminSessionCookie({
      id: admin.id,
      email: admin.email,
      nama: admin.nama,
      role: admin.role,
    });

    await logAudit(admin.id, "LOGIN", `admin:${admin.id}`, `Login berhasil (${admin.role})`);

    return NextResponse.json({
      admin: {
        id: admin.id,
        nama: admin.nama,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error("POST /api/admin/auth/login error:", err);
    return NextResponse.json({ error: "Gagal memproses login." }, { status: 500 });
  }
}
