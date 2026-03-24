import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { updateMonitorSchema } from "@/lib/validators/monitor";
import { canSetInterval } from "@/lib/plans";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const monitor = await prisma.monitor.findUnique({
      where: { id },
      include: {
        monitorAlerts: {
          include: { channel: true },
        },
      },
    });

    if (!monitor || monitor.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Get recent check count (last 24h)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentChecksCount = await prisma.monitorCheck.count({
      where: {
        monitorId: id,
        createdAt: { gte: twentyFourHoursAgo },
      },
    });

    // Calculate uptime percentage (last 24h)
    const upChecks = await prisma.monitorCheck.count({
      where: {
        monitorId: id,
        createdAt: { gte: twentyFourHoursAgo },
        status: "UP",
      },
    });

    const uptimePercentage =
      recentChecksCount > 0
        ? Math.round((upChecks / recentChecksCount) * 10000) / 100
        : null;

    return NextResponse.json({
      ...monitor,
      recentChecksCount,
      uptimePercentage,
    });
  } catch (error) {
    console.error("GET /api/monitors/[id] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const existing = await prisma.monitor.findUnique({ where: { id } });
    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateMonitorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { alertChannelIds, ...updateData } = parsed.data;

    // Enforce minimum interval
    if (updateData.interval !== undefined) {
      const intervalCheck = canSetInterval(updateData.interval);
      if (!intervalCheck.allowed) {
        return NextResponse.json(
          { error: intervalCheck.message },
          { status: 403 }
        );
      }
    }

    // Update alert channel associations if provided
    if (alertChannelIds !== undefined) {
      // Validate ownership of all provided channels
      if (alertChannelIds.length > 0) {
        const channels = await prisma.alertChannel.findMany({
          where: {
            id: { in: alertChannelIds },
            userId: session.user.id,
          },
        });
        if (channels.length !== alertChannelIds.length) {
          return NextResponse.json(
            { error: "One or more alert channels not found" },
            { status: 400 }
          );
        }
      }

      // Delete existing associations and recreate
      await prisma.monitorAlert.deleteMany({
        where: { monitorId: id },
      });

      if (alertChannelIds.length > 0) {
        await prisma.monitorAlert.createMany({
          data: alertChannelIds.map((channelId) => ({
            monitorId: id,
            channelId,
          })),
        });
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {};
    if (updateData.name !== undefined) data.name = updateData.name;
    if (updateData.url !== undefined) data.url = updateData.url;
    if (updateData.method !== undefined) data.method = updateData.method;
    if (updateData.headers !== undefined) data.headers = updateData.headers;
    if (updateData.body !== undefined) data.body = updateData.body;
    if (updateData.interval !== undefined) data.interval = updateData.interval;
    if (updateData.timeout !== undefined) data.timeout = updateData.timeout;
    if (updateData.expectedStatus !== undefined) data.expectedStatus = updateData.expectedStatus;
    if (updateData.isActive !== undefined) data.isActive = updateData.isActive;

    const monitor = await prisma.monitor.update({
      where: { id },
      data,
      include: {
        monitorAlerts: {
          include: { channel: true },
        },
      },
    });

    return NextResponse.json(monitor);
  } catch (error) {
    console.error("PUT /api/monitors/[id] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (!monitor || monitor.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.monitor.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/monitors/[id] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
