import "dotenv/config";
import { startScheduler } from "./scheduler";
import { startProcessor } from "./processor";
import { startAlerter } from "./alerter";
import { startCleanup } from "./cleanup";

async function main() {
  console.log("Toastman Worker starting...");

  startScheduler();
  startProcessor();
  startAlerter();
  startCleanup();

  console.log("Toastman Worker running.");

  // Keep process alive
  process.on("SIGTERM", () => {
    console.log("Worker shutting down...");
    process.exit(0);
  });
}

main().catch((err) => {
  console.error("Worker failed to start:", err);
  process.exit(1);
});
