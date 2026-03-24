import { Worker, Job } from "bullmq";
import { getRedisConnection } from "@/lib/queue/connection";
import { MONITOR_QUEUE_NAME, MonitorCheckJob } from "@/lib/queue/monitor-queue";
import { getAlertQueue, AlertJob } from "@/lib/queue/alert-queue";
import { executeCheck } from "@/lib/monitor/executor";
import { prisma } from "./db";

async function processCheck(job: Job<MonitorCheckJob>) {
  const { monitorId, url, method, headers, body, timeout, expectedStatus } = job.data;

  // Execute the HTTP check
  const result = await executeCheck({
    url,
    method,
    headers,
    body,
    timeout,
    expectedStatus,
  });

  // Save the check result
  await prisma.monitorCheck.create({
    data: {
      monitorId,
      status: result.status,
      responseTime: result.responseTime,
      statusCode: result.statusCode,
      error: result.error,
    },
  });

  // Get the monitor's previous status
  const monitor = await prisma.monitor.findUnique({
    where: { id: monitorId },
    select: { lastStatus: true, name: true },
  });

  if (!monitor) {
    console.warn(`Monitor ${monitorId} not found, skipping status update`);
    return;
  }

  const previousStatus = monitor.lastStatus;
  const newStatus = result.status;

  // Update monitor's lastStatus and lastCheckedAt
  await prisma.monitor.update({
    where: { id: monitorId },
    data: {
      lastStatus: newStatus,
      lastCheckedAt: new Date(),
    },
  });

  // Detect status change and enqueue alerts (with cooldown)
  const statusChanged =
    (previousStatus === "UP" && newStatus === "DOWN") ||
    (previousStatus === "DOWN" && newStatus === "UP");

  if (statusChanged) {
    const alertType: "DOWN" | "RECOVERY" = newStatus === "DOWN" ? "DOWN" : "RECOVERY";

    // Alert cooldown: check if we already alerted for this monitor in the last 15 minutes
    const cooldownMinutes = 15;
    const recentAlert = await prisma.alertLog.findFirst({
      where: {
        monitorId,
        type: alertType,
        sentAt: { gte: new Date(Date.now() - cooldownMinutes * 60 * 1000) },
      },
    });

    if (recentAlert) {
      console.log(
        `[cooldown] Skipping ${alertType} alert for "${monitor.name}" — last alert ${cooldownMinutes}min ago`
      );
      return;
    }

    // Find all alert channels linked to this monitor
    const monitorAlerts = await prisma.monitorAlert.findMany({
      where: { monitorId },
      include: {
        channel: true,
      },
    });

    const alertQueue = getAlertQueue();
    let enqueued = 0;

    for (const ma of monitorAlerts) {
      if (!ma.channel.isActive) continue;

      const message =
        alertType === "DOWN"
          ? `Monitor "${monitor.name}" is DOWN. ${result.error || `Status code: ${result.statusCode}`}. Response time: ${result.responseTime}ms.`
          : `Monitor "${monitor.name}" has recovered and is back UP. Response time: ${result.responseTime}ms.`;

      const alertJob: AlertJob = {
        monitorId,
        monitorName: monitor.name,
        channelId: ma.channelId,
        channelType: ma.channel.type,
        channelConfig: ma.channel.config as Record<string, string>,
        alertType,
        message,
      };

      await alertQueue.add(`alert-${monitorId}-${ma.channelId}`, alertJob, {
        jobId: `alert-${monitorId}-${ma.channelId}-${Date.now()}`,
      });
      enqueued++;
    }

    if (enqueued > 0) {
      console.log(
        `Status change for "${monitor.name}": ${previousStatus} -> ${newStatus}. Enqueued ${enqueued} alert(s).`
      );
    }
  }
}

export function startProcessor() {
  const worker = new Worker<MonitorCheckJob>(
    MONITOR_QUEUE_NAME,
    async (job) => {
      await processCheck(job);
    },
    {
      connection: getRedisConnection(),
      concurrency: 20,
    }
  );

  worker.on("completed", (job) => {
    console.log(`[processor] check completed: ${job?.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`Monitor check job ${job?.id} failed:`, err.message);
  });

  console.log("Processor started (concurrency: 20)");
}
