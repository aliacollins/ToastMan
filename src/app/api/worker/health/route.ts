import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    // Check when the most recent monitor check was recorded
    const latestCheck = await prisma.monitorCheck.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    // Check total active monitors
    const activeMonitors = await prisma.monitor.count({
      where: { isActive: true },
    });

    // Check how many monitors were checked in the last 10 minutes
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentlyChecked = await prisma.monitor.count({
      where: {
        isActive: true,
        lastCheckedAt: { gte: tenMinAgo },
      },
    });

    const lastCheckAge = latestCheck
      ? Math.round((Date.now() - latestCheck.createdAt.getTime()) / 1000)
      : null;

    // Worker is healthy if checks are flowing (within last 5 min)
    const isHealthy = lastCheckAge !== null && lastCheckAge < 300;

    return NextResponse.json({
      healthy: isHealthy,
      lastCheckSecondsAgo: lastCheckAge,
      activeMonitors,
      recentlyChecked,
      status: isHealthy
        ? "ok"
        : lastCheckAge === null
          ? "no checks recorded"
          : `stale — last check was ${lastCheckAge}s ago`,
    });
  } catch (error) {
    console.error("GET /api/worker/health error:", error);
    return NextResponse.json(
      { healthy: false, status: "error", error: "Failed to query database" },
      { status: 500 }
    );
  }
}
