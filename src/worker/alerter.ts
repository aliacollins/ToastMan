import { Worker, Job } from "bullmq";
import { getRedisConnection } from "@/lib/queue/connection";
import { ALERT_QUEUE_NAME, AlertJob } from "@/lib/queue/alert-queue";
import { sendEmailAlert } from "@/lib/alerts/email";
import { sendSlackAlert } from "@/lib/alerts/slack";
import { sendDiscordAlert } from "@/lib/alerts/discord";
import { sendWebhookAlert } from "@/lib/alerts/webhook";
import { prisma } from "./db";

async function processAlert(job: Job<AlertJob>) {
  const { monitorId, monitorName, channelId, channelType, channelConfig, alertType, message } =
    job.data;

  try {
    switch (channelType) {
      case "EMAIL": {
        const to = channelConfig.email;
        if (!to) throw new Error("Email address not configured in channel");
        const subject =
          alertType === "DOWN"
            ? `[Toastman] ${monitorName} is DOWN`
            : `[Toastman] ${monitorName} has recovered`;
        await sendEmailAlert(to, subject, `<p>${message}</p>`);
        break;
      }

      case "SLACK": {
        const webhookUrl = channelConfig.webhookUrl;
        if (!webhookUrl) throw new Error("Slack webhook URL not configured");
        await sendSlackAlert(webhookUrl, monitorName, alertType, message);
        break;
      }

      case "DISCORD": {
        const webhookUrl = channelConfig.webhookUrl;
        if (!webhookUrl) throw new Error("Discord webhook URL not configured");
        await sendDiscordAlert(webhookUrl, monitorName, alertType, message);
        break;
      }

      case "WEBHOOK": {
        const webhookUrl = channelConfig.webhookUrl;
        if (!webhookUrl) throw new Error("Webhook URL not configured");
        await sendWebhookAlert(webhookUrl, monitorName, alertType, message, monitorId);
        break;
      }

      default:
        throw new Error(`Unknown channel type: ${channelType}`);
    }

    // Create AlertLog record on success
    await prisma.alertLog.create({
      data: {
        monitorId,
        channelId,
        type: alertType,
        message,
      },
    });

    console.log(`Alert sent: ${channelType} for "${monitorName}" (${alertType})`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(
      `Alert failed: ${channelType} for "${monitorName}" (${alertType}): ${errorMessage}`
    );

    // Still log the failed attempt
    await prisma.alertLog
      .create({
        data: {
          monitorId,
          channelId,
          type: alertType,
          message: `FAILED: ${errorMessage} | Original: ${message}`,
        },
      })
      .catch((logErr) => {
        console.error("Failed to create alert log for failed alert:", logErr);
      });

    // Re-throw so BullMQ retries according to backoff config
    throw error;
  }
}

export function startAlerter() {
  const worker = new Worker<AlertJob>(
    ALERT_QUEUE_NAME,
    async (job) => {
      await processAlert(job);
    },
    {
      connection: getRedisConnection(),
      concurrency: 10,
    }
  );

  worker.on("failed", (job, err) => {
    console.error(`Alert job ${job?.id} failed:`, err.message);
  });

  console.log("Alerter started (concurrency: 10)");
}
