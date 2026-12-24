import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { AdminRole } from "@prisma/client";
import { prisma } from "./db";

const SESSION_COOKIE = "bradis_admin_session";

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || "bradis-super-secret-dev-key-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export interface AdminSessionPayload {
  id: number;
  email: string;
  nama: string;
  role: AdminRole;
}

export async function createAdminSessionToken(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecretKey());
}

export async function verifyAdminSessionToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.id || !payload.email || !payload.role) return null;
    return {
      id: Number(payload.id),
      email: String(payload.email),
      nama: String(payload.nama || ""),
      role: payload.role as AdminRole,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const decoded = await verifyAdminSessionToken(token);
  if (!decoded) return null;

  // Verify admin is still active in DB
  const admin = await prisma.admin.findUnique({
    where: { id: decoded.id },
    select: { id: true, email: true, nama: true, role: true, aktif: true },
  });
  if (!admin || !admin.aktif) return null;

  return {
    id: admin.id,
    email: admin.email,
    nama: admin.nama,
    role: admin.role,
  };
}

export async function setAdminSessionCookie(payload: AdminSessionPayload) {
  const token = await createAdminSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function requireAdmin(allowedRoles?: AdminRole[]): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw new Error("FORBIDDEN");
  }
  return session;
}

export async function logAudit(
  adminId: number | null,
  aksi: string,
  target: string,
  detail: string
) {
  await prisma.auditLog.create({
    data: {
      admin_id: adminId,
      aksi,
      target: target.slice(0, 191),
      detail,
    },
  });
}
