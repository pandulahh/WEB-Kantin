import { NextResponse } from "next/server";
import { clearAdminSessionCookie, getAdminSession, logAudit } from "@/lib/auth";

export async function POST() {
  const session = await getAdminSession();
  if (session) {
    await logAudit(session.id, "LOGOUT", `admin:${session.id}`, "Logout admin").catch(() => null);
  }
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
