import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getPlanLimits, getPlanName } from "@/lib/plans";

export async function GET() {
  const limits = getPlanLimits();

  const health: Record<string, unknown> = {
    appMode: "selfhosted",
    authMode: process.env.AUTH_MODE || "jwt",
    database: "disconnected",
    redis: "disconnected",
    supabase: "not configured",
    plan: {
      name: getPlanName(),
      maxMonitors: limits.maxMonitors,
      minInterval: limits.minInterval,
      alertChannels: limits.alertChannels,
      historyDays: limits.historyDays,
      maxCollections: limits.maxCollections,
      maxStatusPages: limits.maxStatusPages,
    },
  };

  // Check database
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    health.database = "connected";
  } catch {
    health.database = "disconnected";
  }

  // Check Redis
  try {
    const { getRedisConnection } = await import("@/lib/queue/connection");
    const redis = getRedisConnection();
    await redis.ping();
    health.redis = "connected";
  } catch {
    health.redis = "disconnected";
  }

  // Check Supabase config
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    health.supabase = "configured";
  }

  return NextResponse.json(health);
}
