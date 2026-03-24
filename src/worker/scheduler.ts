import { prisma } from "./db";
import { getMonitorQueue, MonitorCheckJob } from "@/lib/queue/monitor-queue";

export function startScheduler() {
  const queue = getMonitorQueue();

  async function tick() {
    try {
      const now = new Date();
      const total = await prisma.monitor.count();
      const monitors = await prisma.monitor.findMany({
        where: {
          isActive: true,
        },
      });
      console.log(`[scheduler] DB total: ${total}, active query returned: ${monitors.length}`);

      // Filter monitors that are due
      const dueMonitors = monitors.filter((m) => {
        if (!m.lastCheckedAt) return true;
        const nextCheck = new Date(m.lastCheckedAt.getTime() + m.interval * 1000);
        return nextCheck <= now;
      });

      for (const monitor of dueMonitors) {
        const job: MonitorCheckJob = {
          monitorId: monitor.id,
          url: monitor.url,
          method: monitor.method,
          headers: (monitor.headers as Record<string, string>) || undefined,
          body: monitor.body || undefined,
          timeout: monitor.timeout,
          expectedStatus: monitor.expectedStatus || 200,
        };

        await queue.add(`check-${monitor.id}`, job, {
          jobId: `check-${monitor.id}-${Date.now()}`,
        });
      }

      console.log(`[scheduler] tick: ${monitors.length} active, ${dueMonitors.length} due`);
    } catch (error) {
      console.error("Scheduler error:", error);
    }
  }

  // Run immediately, then every 30 seconds
  tick();
  setInterval(tick, 30000);
  console.log("Scheduler started (30s interval)");
}
