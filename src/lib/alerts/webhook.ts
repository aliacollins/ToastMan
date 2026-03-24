import axios from "axios";

export async function sendWebhookAlert(
  webhookUrl: string,
  monitorName: string,
  alertType: "DOWN" | "RECOVERY",
  message: string,
  monitorId: string
): Promise<void> {
  await axios.post(webhookUrl, {
    event: alertType === "DOWN" ? "monitor.down" : "monitor.recovery",
    monitor: {
      id: monitorId,
      name: monitorName,
    },
    message,
    timestamp: new Date().toISOString(),
  });
}
