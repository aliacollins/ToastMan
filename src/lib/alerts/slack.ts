import axios from "axios";

export async function sendSlackAlert(
  webhookUrl: string,
  monitorName: string,
  alertType: "DOWN" | "RECOVERY",
  message: string
): Promise<void> {
  const color = alertType === "DOWN" ? "#e74c3c" : "#2ecc71";
  const emoji = alertType === "DOWN" ? ":red_circle:" : ":large_green_circle:";

  await axios.post(webhookUrl, {
    attachments: [
      {
        color,
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `${emoji} *${monitorName}* is ${alertType === "DOWN" ? "down" : "back up"}`,
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: message,
            },
          },
        ],
      },
    ],
  });
}
