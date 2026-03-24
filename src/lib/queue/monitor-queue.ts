import { Queue } from "bullmq";
import { getRedisConnection } from "./connection";

export const MONITOR_QUEUE_NAME = "monitor-checks";

let monitorQueue: Queue | null = null;

export function getMonitorQueue(): Queue {
  if (!monitorQueue) {
    monitorQueue = new Queue(MONITOR_QUEUE_NAME, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 1000,
        attempts: 1,
      },
    });
  }
  return monitorQueue;
}

export interface MonitorCheckJob {
  monitorId: string;
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: unknown;
  timeout: number;
  expectedStatus?: number;
}
