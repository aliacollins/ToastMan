import { prisma } from "./db";

const HISTORY_DAYS = 365;

let lastCleanupDate: string | null = null;

async function runCleanup() {
  const today = new Date().toISOString().slice(0, 10);

  // Only run once per day
  if (lastCleanupDate === today) return;

  console.log("Starting daily cleanup...");
  lastCleanupDate = today;

  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - HISTORY_DAYS);

    // Delete old check records
    const result = await prisma.monitorCheck.deleteMany({
      where: {
        createdAt: { lt: cutoff },
      },
    });

    if (result.count > 0) {
      console.log(`Cleanup complete: deleted ${result.count} old monitor check records`);
    } else {
      console.log("Cleanup complete: no records to delete");
    }
  } catch (error) {
    console.error("Cleanup error:", error);
    // Reset so it retries next hour
    lastCleanupDate = null;
  }
}

export function startCleanup() {
  // Run immediately on startup, then every hour
  runCleanup();
  setInterval(runCleanup, 60 * 60 * 1000);
  console.log("Cleanup task started (hourly check, daily execution)");
}
