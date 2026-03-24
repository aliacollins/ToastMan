import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    // Verify monitor ownership
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (!monitor || monitor.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { searchParams } = request.nextUrl;
    const limit = Math.min(
      Math.max(parseInt(searchParams.get("limit") || "100", 10) || 100, 1),
      1000
    );
    const offset = Math.max(
      parseInt(searchParams.get("offset") || "0", 10) || 0,
      0
    );
    const period = searchParams.get("period") || "24h";

    // Calculate date filter based on period
    let since: Date;
    switch (period) {
      case "7d":
        since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "24h":
      default:
        since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        break;
    }

    const [checks, total] = await Promise.all([
      prisma.monitorCheck.findMany({
        where: {
          monitorId: id,
          createdAt: { gte: since },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.monitorCheck.count({
        where: {
          monitorId: id,
          createdAt: { gte: since },
        },
      }),
    ]);

    return NextResponse.json({
      checks,
      total,
      limit,
      offset,
      period,
    });
  } catch (error) {
    console.error("GET /api/monitors/[id]/checks error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
