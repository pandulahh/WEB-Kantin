import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDbUrl = Boolean(process.env.DATABASE_URL);
  const dbHost = process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace(/^mysql:\/\/[^@]+@/, "").split("?")[0]
    : null;

  try {
    await prisma.$queryRaw`SELECT 1`;
    const count = await prisma.product.count();
    return NextResponse.json({ ok: true, hasDbUrl, dbHost, productCount: count });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const code =
      err && typeof err === "object" && "code" in err ? String(err.code) : undefined;
    return NextResponse.json(
      {
        ok: false,
        hasDbUrl,
        dbHost,
        code,
        message: message.slice(0, 400),
      },
      { status: 500 }
    );
  }
}
