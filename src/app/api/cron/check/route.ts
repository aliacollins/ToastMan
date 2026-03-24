import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { executeCheck } from "@/lib/monitor/executor";

const BATCH_SIZE = 50;

export async function POST(request: NextRequest) {
  try {
    // Verify CRON_SECRET
    const cronSecret = process.env.CRON_SECRET;
    const authHeader =
      request.headers.get("authorization") ||
      request.headers.get("x-cron-secret");

    if (!cronSecret) {
      console.error("CRON_SECRET environment variable is not set");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const providedSecret = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : authHeader;

    if (providedSecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Query all active monitors that are due for a check
    const now = new Date();
    const monitors = await prisma.monitor.findMany({
      where: {
        isActive: true,
        OR: [
          { lastCheckedAt: null },
          {
            // Use raw comparison: lastCheckedAt + interval seconds < now
            lastCheckedAt: {
              lt: new Date(now.getTime()), // Will be refined per-monitor below
            },
          },
        ],
      },
      include: {
        monitorAlerts: {
          include: { channel: true },
        },
      },
    });

    // Filter monitors that are actually due based on their individual intervals
    const dueMonitors = monitors.filter((monitor) => {
      if (!monitor.lastCheckedAt) return true;
      const nextCheckTime = new Date(
        monitor.lastCheckedAt.getTime() + monitor.interval * 1000
      );
      return nextCheckTime <= now;
    });

    let checked = 0;
    let up = 0;
    let down = 0;
    let errors = 0;
    const statusChanges: Array<{
      monitorId: string;
      from: string;
      to: string;
    }> = [];

    // Process in batches
    for (let i = 0; i < dueMonitors.length; i += BATCH_SIZE) {
      const batch = dueMonitors.slice(i, i + BATCH_SIZE);

      const results = await Promise.allSettled(
        batch.map(async (monitor) => {
          try {
            const result = await executeCheck({
              url: monitor.url,
              method: monitor.method,
              headers: (monitor.headers as Record<string, string>) || undefined,
              body: monitor.body || undefined,
              timeout: monitor.timeout,
              expectedStatus: monitor.expectedStatus ?? 200,
            });

            // Record the check
            await prisma.monitorCheck.create({
              data: {
                monitorId: monitor.id,
                status: result.status,
                responseTime: result.responseTime,
                statusCode: result.statusCode,
                error: result.error,
              },
            });

            const previousStatus = monitor.lastStatus;
            const newStatus = result.status;

            // Update monitor status
            await prisma.monitor.update({
              where: { id: monitor.id },
              data: {
                lastStatus: newStatus,
                lastCheckedAt: now,
              },
            });

            // Detect status changes and trigger alerts
            if (
              previousStatus !== "UNKNOWN" &&
              previousStatus !== newStatus
            ) {
              statusChanges.push({
                monitorId: monitor.id,
                from: previousStatus,
                to: newStatus,
              });

              // Send alerts for status changes
              const alertType = newStatus === "DOWN" ? "DOWN" : "RECOVERY";
              const message =
                newStatus === "DOWN"
                  ? `Monitor "${monitor.name}" is DOWN. ${result.error || `Status code: ${result.statusCode}`}`
                  : `Monitor "${monitor.name}" has recovered and is now UP.`;

              // Create alert logs for each associated channel
              const activeAlerts = monitor.monitorAlerts.filter(
                (ma) => ma.channel.isActive
              );

              if (activeAlerts.length > 0) {
                await prisma.alertLog.createMany({
                  data: activeAlerts.map((ma) => ({
                    monitorId: monitor.id,
                    channelId: ma.channelId,
                    type: alertType as "DOWN" | "RECOVERY",
                    message,
                  })),
                });
              }

              // TODO: Actually dispatch notifications (email, webhook, etc.)
              // This would be handled by a separate notification service
            }

            if (result.status === "UP") {
              up++;
            } else {
              down++;
            }
            checked++;

            return result;
          } catch (err) {
            errors++;
            console.error(
              `Error checking monitor ${monitor.id} (${monitor.name}):`,
              err
            );
            throw err;
          }
        })
      );

      // Count settled failures
      results.forEach((r) => {
        if (r.status === "rejected") {
          errors++;
        }
      });
    }

    return NextResponse.json({
      success: true,
      summary: {
        totalDue: dueMonitors.length,
        checked,
        up,
        down,
        errors,
        statusChanges,
      },
    });
  } catch (error) {
    console.error("POST /api/cron/check error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
