import { NextRequest, NextResponse } from "next/server";
import { EmailType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendAndLogEmail } from "@/lib/email";
import { checkRateLimit, verifyTurnstileToken } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/utils";

const consignSchema = z.object({
  nama_penitip: z.string().trim().min(2, "Nama penitip wajib diisi").max(120),
  kelas_status: z.string().trim().min(2, "Kelas/status wajib diisi").max(100),
  whatsapp: z.string().trim().min(8, "Nomor WhatsApp minimal 8 digit").max(32),
  email: z.string().trim().email("Email tidak valid").max(191),
  agree_terms: z.literal(true, {
    errorMap: () => ({ message: "Setujui syarat dan ketentuan titip jualan" }),
  }),
  turnstile_token: z.string().optional(),
  produk: z
    .array(
      z.object({
        category_id: z.number().int().positive(),
        nama: z.string().trim().min(2, "Nama produk wajib diisi").max(120),
        deskripsi: z.string().trim().min(5, "Deskripsi produk minimal 5 karakter").max(500),
        harga: z.number().int().min(500, "Harga jual minimal Rp 500").max(1_000_000),
        estimasi_stok: z.number().int().min(1, "Estimasi stok minimal 1").max(500),
        foto_url: z.string().trim().max(255).optional().nullable(),
      })
    )
    .min(1, "Minimal 1 produk harus diajukan")
    .max(5),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = consignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pengajuan tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const emailNorm = normalizeEmail(input.email);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

    const rate = checkRateLimit(`consign:${ip}:${emailNorm}`, 5, 300_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak pengajuan. Coba lagi dalam ${rate.retryAfterSec} detik.` },
        { status: 429 }
      );
    }

    const turnstileOk = await verifyTurnstileToken(input.turnstile_token);
    if (!turnstileOk) {
      return NextResponse.json({ error: "Verifikasi anti-bot gagal." }, { status: 400 });
    }

    const created = await prisma.consignRequest.create({
      data: {
        nama_penitip: input.nama_penitip,
        kelas_status: input.kelas_status,
        whatsapp: input.whatsapp,
        email: emailNorm,
        data_produk: input.produk,
        status: "MENUNGGU",
      },
    });

    await sendAndLogEmail({
      tujuan: emailNorm,
      subjek: "[SMART-K] Pengajuan Titip Jualan Diterima",
      tipe: EmailType.TITIPAN_KONFIRMASI,
      htmlBody: `<div style="font-family:sans-serif;padding:20px;color:#176B45;">
        <h2>Halo ${input.nama_penitip},</h2>
        <p>Pengajuan titip jualan kamu (${input.produk.map((p) => p.nama).join(", ")}) telah kami terima dan sedang menunggu review pengurus SMART-K (maksimal 3 hari kerja).</p>
      </div>`,
    }).catch(() => null);

    return NextResponse.json({ ok: true, id: created.id });
  } catch (err) {
    console.error("POST /api/consign-requests error:", err);
    return NextResponse.json({ error: "Gagal mengirim pengajuan." }, { status: 500 });
  }
}
