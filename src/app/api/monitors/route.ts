import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { createMonitorSchema } from "@/lib/validators/monitor";
import { canSetInterval } from "@/lib/plans";
import { validateURL } from "@/lib/url-validator";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const monitors = await prisma.monitor.findMany({
      where: { userId: session.user.id },
      include: {
        checks: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        monitorAlerts: {
          include: { channel: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = monitors.map((monitor) => ({
      ...monitor,
      lastCheck: monitor.checks[0] ?? null,
      checks: undefined,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/monitors error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createMonitorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { alertChannelIds, ...monitorData } = parsed.data;

    // Validate URL — block internal/private addresses
    const urlCheck = await validateURL(monitorData.url, { resolveDNS: true });
    if (!urlCheck.valid) {
      return NextResponse.json({ error: urlCheck.error }, { status: 400 });
    }

    // Enforce minimum interval
    const intervalCheck = canSetInterval(monitorData.interval);
    if (!intervalCheck.allowed) {
      return NextResponse.json(
        { error: intervalCheck.message },
        { status: 403 }
      );
    }

    // Validate alert channel ownership if provided
    if (alertChannelIds && alertChannelIds.length > 0) {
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

    const monitor = await prisma.monitor.create({
      data: {
        userId: session.user.id,
        name: monitorData.name,
        url: monitorData.url,
        method: monitorData.method,
        headers: (monitorData.headers as Record<string, string>) ?? undefined,
        body: monitorData.body ?? undefined,
        interval: monitorData.interval,
        timeout: monitorData.timeout,
        expectedStatus: monitorData.expectedStatus,
        isActive: monitorData.isActive,
        ...(alertChannelIds && alertChannelIds.length > 0
          ? {
              monitorAlerts: {
                create: alertChannelIds.map((channelId) => ({
                  channelId,
                })),
              },
            }
          : {}),
      },
      include: {
        monitorAlerts: {
          include: { channel: true },
        },
      },
    });

    return NextResponse.json(monitor, { status: 201 });
  } catch (error) {
    console.error("POST /api/monitors error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
