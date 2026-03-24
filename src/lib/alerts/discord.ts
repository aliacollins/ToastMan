import axios from "axios";

export async function sendDiscordAlert(
  webhookUrl: string,
  monitorName: string,
  alertType: "DOWN" | "RECOVERY",
  message: string
): Promise<void> {
  const color = alertType === "DOWN" ? 0xe74c3c : 0x2ecc71;

  await axios.post(webhookUrl, {
    embeds: [
      {
        title: `${monitorName} is ${alertType === "DOWN" ? "down" : "back up"}`,
        description: message,
        color,
        timestamp: new Date().toISOString(),
        footer: {
          text: "Toastman Monitor",
        },
      },
    ],
  });
}
