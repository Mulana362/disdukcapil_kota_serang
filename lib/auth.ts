import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/enums";
import { prisma } from "./prisma";

export const sessionCookieName = "dukcapil_session";
const cookieName = sessionCookieName;

export async function shouldUseSecureCookie() {
  if (process.env.FORCE_SECURE_COOKIE === "true") return true;
  if (process.env.ALLOW_INSECURE_LOCAL === "true") return false;
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    if (proto === "https") return true;
    if (proto === "http") return false;
    const origin = h.get("origin")?.toLowerCase();
    if (origin?.startsWith("https://")) return true;
    if (origin?.startsWith("http://")) return false;
    const host = (h.get("x-forwarded-host") || h.get("host") || "").toLowerCase();
    if (
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("192.168.") ||
      host.startsWith("10.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
  } catch {
    // Fallback outside request context
  }
  return process.env.NODE_ENV === "production";
}

async function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: await shouldUseSecureCookie(),
    path: "/",
  };
}

export const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
export function hashPassword(password: string) { const salt = randomBytes(16).toString("hex"); return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`; }
export function verifyPassword(password: string, hash: string) { try { const [salt, key] = hash.split(":"); const a = Buffer.from(key, "hex"), b = scryptSync(password, salt, 64); return a.length === b.length && timingSafeEqual(a, b); } catch { return false; } }
export async function currentUser() { try { const token = (await cookies()).get(cookieName)?.value; if (!token) return null; const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: { select: { id: true, name: true, email: true, role: true, isActive: true } } } }); return session && session.expiresAt > new Date() && session.user.isActive ? session.user : null; } catch { return null; } }
export async function requireUser(roles?: readonly Role[]) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/admin?error=akses");
  return user;
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const opts = await getSessionCookieOptions();
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  (await cookies()).set(cookieName, token, { ...opts, expires: expiresAt });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  const opts = await getSessionCookieOptions();

  try {
    if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  } finally {
    jar.set(cookieName, "", { ...opts, maxAge: 0, expires: new Date(0) });
  }
}
