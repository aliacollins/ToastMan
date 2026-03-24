import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Run all independent queries in parallel
    const [
      totalUsers,
      totalMonitors,
      activeMonitors,
      totalChecksToday,
      totalChecksThisWeek,
      totalChecksAllTime,
      totalAlertsSentToday,
      totalCollections,
      totalStatusPages,
      checkRowCount,
      topUsersByMonitors,
      topUsersByChecksRaw,
      recentSignups,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.monitor.count(),
      prisma.monitor.count({ where: { isActive: true } }),
      prisma.monitorCheck.count({
        where: { createdAt: { gte: startOfToday } },
      }),
      prisma.monitorCheck.count({
        where: { createdAt: { gte: startOfWeek } },
      }),
      prisma.monitorCheck.count(),
      prisma.alertLog.count({
        where: { sentAt: { gte: startOfToday } },
      }),
      prisma.collection.count(),
      prisma.statusPage.count(),
      prisma.monitorCheck.count(),
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          _count: { select: { monitors: true } },
        },
        orderBy: { monitors: { _count: "desc" } },
        take: 10,
      }),
      prisma.monitor.groupBy({
        by: ["userId"],
        _count: { id: true },
        where: {
          checks: {
            some: { createdAt: { gte: twentyFourHoursAgo } },
          },
        },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    // Resolve user details for topUsersByChecks
    const topCheckUserIds = topUsersByChecksRaw.map((r) => r.userId);
    const topCheckUsers =
      topCheckUserIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: topCheckUserIds } },
            select: { id: true, email: true, name: true },
          })
        : [];

    // Count actual checks per user in last 24h
    const checksPerUser =
      topCheckUserIds.length > 0
        ? await prisma.monitorCheck.groupBy({
            by: ["monitorId"],
            _count: { id: true },
            where: {
              createdAt: { gte: twentyFourHoursAgo },
              monitor: { userId: { in: topCheckUserIds } },
            },
          })
        : [];

    // Get monitor -> userId mapping for aggregation
    const monitorsForTopUsers =
      topCheckUserIds.length > 0
        ? await prisma.monitor.findMany({
            where: { userId: { in: topCheckUserIds } },
            select: { id: true, userId: true },
          })
        : [];

    const monitorToUser = new Map(
      monitorsForTopUsers.map((m) => [m.id, m.userId])
    );
    const userCheckCounts = new Map<string, number>();
    for (const entry of checksPerUser) {
      const userId = monitorToUser.get(entry.monitorId);
      if (userId) {
        userCheckCounts.set(
          userId,
          (userCheckCounts.get(userId) || 0) + entry._count.id
        );
      }
    }

    const topCheckUserMap = new Map(topCheckUsers.map((u) => [u.id, u]));
    const topUsersByChecks = topCheckUserIds
      .map((userId) => {
        const user = topCheckUserMap.get(userId);
        return {
          id: userId,
          email: user?.email ?? "unknown",
          name: user?.name ?? null,
          checksCount: userCheckCounts.get(userId) ?? 0,
        };
      })
      .sort((a, b) => b.checksCount - a.checksCount);

    const dbSizeEstimate = checkRowCount * 200;

    return NextResponse.json({
      totalUsers,
      totalMonitors,
      activeMonitors,
      totalChecksToday,
      totalChecksThisWeek,
      totalChecksAllTime,
      totalAlertsSentToday,
      totalCollections,
      totalStatusPages,
      dbSizeEstimate,
      topUsersByMonitors: topUsersByMonitors.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        monitorCount: u._count.monitors,
      })),
      topUsersByChecks,
      recentSignups,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
