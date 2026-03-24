import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const ADMIN_SESSION_COOKIE = "toastman-admin-session";
const ADMIN_SESSION_EXPIRY = 60 * 60; // 1 hour in seconds

function getAdminSecret(): Uint8Array {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || secret === "change-this-to-a-long-random-string") {
    throw new Error("ADMIN_SECRET must be set to a secure value");
  }
  return new TextEncoder().encode(secret);
}

function getAllowedIPs(): string[] {
  const raw = process.env.ADMIN_ALLOWED_IPS || "";
  return raw
    .split(",")
    .map((ip) => ip.trim())
    .filter(Boolean);
}

/**
 * Verify the admin passphrase and create an admin session.
 * Returns { success, error, attemptsRemaining? }
 */
export async function verifyAdminAccess(
  passphrase: string,
  ip: string
): Promise<{ success: boolean; error?: string; attemptsRemaining?: number }> {
  // Layer 1: Check IP allowlist
  const allowedIPs = getAllowedIPs();
  if (allowedIPs.length > 0 && !allowedIPs.includes(ip)) {
    return { success: false, error: "Access denied" };
  }

  // Layer 2: Brute-force protection (5 attempts per 15 minutes per IP)
  const rateCheck = checkRateLimit(`admin-auth:${ip}`, 5, 15 * 60 * 1000);
  if (!rateCheck.allowed) {
    return {
      success: false,
      error: `Too many failed attempts. Try again in ${Math.ceil(rateCheck.resetMs / 60000)} minutes.`,
      attemptsRemaining: 0,
    };
  }

  // Layer 3: Check user is logged in and is admin
  const session = await getSession();
  if (!session) {
    console.error("[admin-auth] Layer 3 failed: no session");
    return { success: false, error: "Not authenticated. Please log in first." };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true, isDisabled: true, email: true },
  });

  if (!user || !user.isAdmin) {
    console.error("[admin-auth] Layer 3 failed: user not admin", { userId: session.user.id, email: user?.email, isAdmin: user?.isAdmin });
    return { success: false, error: "Access denied. Your account does not have admin privileges." };
  }

  if (user.isDisabled) {
    return { success: false, error: "Account is disabled" };
  }

  // Layer 4: Verify passphrase against ADMIN_SECRET
  const adminSecret = process.env.ADMIN_SECRET;
  if (!adminSecret || passphrase !== adminSecret) {
    return {
      success: false,
      error: "Invalid admin passphrase",
      attemptsRemaining: rateCheck.remaining,
    };
  }

  // All layers passed — create admin session JWT
  const token = await new SignJWT({
    sub: session.user.id,
    role: "admin",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_EXPIRY}s`)
    .sign(getAdminSecret());

  // Set HTTP-only cookie
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: ADMIN_SESSION_EXPIRY,
    path: "/",
  });

  // Audit log
  await prisma.adminAuditLog.create({
    data: {
      adminId: session.user.id,
      action: "admin_login",
      ip,
      details: { timestamp: new Date().toISOString() } as Record<string, string>,
    },
  });

  return { success: true };
}

/**
 * Check if the current request has a valid admin session.
 * Returns the admin user ID or null.
 */
export async function getAdminSession(): Promise<{
  adminId: string;
  email: string;
} | null> {
  try {
    // Layer 1: Must have regular session
    const session = await getSession();
    if (!session) return null;

    // Layer 2: Must have admin flag
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true, isDisabled: true, email: true },
    });
    if (!user || !user.isAdmin || user.isDisabled) return null;

    // Layer 3: Must have valid admin session cookie
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getAdminSecret());
    if (payload.sub !== session.user.id || payload.role !== "admin") {
      return null;
    }

    return { adminId: session.user.id, email: user.email };
  } catch {
    return null;
  }
}

/**
 * Destroy admin session.
 */
export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

/**
 * Log an admin action for audit trail.
 */
export async function logAdminAction(
  adminId: string,
  action: string,
  targetId?: string,
  details?: Record<string, unknown>,
  ip?: string
): Promise<void> {
  await prisma.adminAuditLog.create({
    data: {
      adminId,
      action,
      targetId,
      details: details ? (details as Record<string, string>) : undefined,
      ip,
    },
  });
}
