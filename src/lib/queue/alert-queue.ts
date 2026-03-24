import { Queue } from "bullmq";
import { getRedisConnection } from "./connection";

export const ALERT_QUEUE_NAME = "alerts";

let alertQueue: Queue | null = null;

export function getAlertQueue(): Queue {
  if (!alertQueue) {
    alertQueue = new Queue(ALERT_QUEUE_NAME, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 1000,
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
      },
    });
  }
  return alertQueue;
}

export interface AlertJob {
  monitorId: string;
  monitorName: string;
  channelId: string;
  channelType: string;
  channelConfig: Record<string, string>;
  alertType: "DOWN" | "RECOVERY";
  message: string;
}
