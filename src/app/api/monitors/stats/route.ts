import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const monitors = await prisma.monitor.findMany({
      where: { userId: session.user.id },
      select: { id: true, lastStatus: true },
    });

    const totalMonitors = monitors.length;
    const monitorsUp = monitors.filter((m) => m.lastStatus === "UP").length;
    const monitorsDown = monitors.filter((m) => m.lastStatus === "DOWN").length;

    // Calculate average response time from recent checks (last 24h)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const monitorIds = monitors.map((m) => m.id);

    let avgResponseTime = 0;
    if (monitorIds.length > 0) {
      const result = await prisma.monitorCheck.aggregate({
        where: {
          monitorId: { in: monitorIds },
          createdAt: { gte: twentyFourHoursAgo },
        },
        _avg: { responseTime: true },
      });
      avgResponseTime = Math.round(result._avg.responseTime ?? 0);
    }

    return NextResponse.json({
      totalMonitors,
      monitorsUp,
      monitorsDown,
      avgResponseTime,
    });
  } catch (error) {
    console.error("GET /api/monitors/stats error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
