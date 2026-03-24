export interface PlanLimits {
  maxMonitors: number;
  minInterval: number; // seconds
  alertChannels: string[];
  historyDays: number;
  maxCollections: number;
  maxStatusPages: number;
  canImportPostman: boolean;
}

const UNLIMITED: PlanLimits = {
  maxMonitors: -1,
  minInterval: 10,
  alertChannels: ["EMAIL", "SLACK", "DISCORD", "WEBHOOK"],
  historyDays: 365,
  maxCollections: -1,
  maxStatusPages: -1,
  canImportPostman: true,
};

export function getPlanLimits(): PlanLimits {
  return UNLIMITED;
}

export function getPlanName(): string {
  return "Self-Hosted (Unlimited)";
}

export function canCreateMonitor(
  currentCount: number
): { allowed: boolean; message?: string } {
  return { allowed: true };
}

export function canSetInterval(
  interval: number
): { allowed: boolean; message?: string } {
  if (interval < UNLIMITED.minInterval) {
    return {
      allowed: false,
      message: `Minimum interval is ${UNLIMITED.minInterval} seconds.`,
    };
  }
  return { allowed: true };
}

export function canUseAlertChannel(
  channelType: string
): { allowed: boolean; message?: string } {
  return { allowed: true };
}

export function canCreateCollection(
  currentCount: number
): { allowed: boolean; message?: string } {
  return { allowed: true };
}

export function canCreateStatusPage(
  currentCount: number
): { allowed: boolean; message?: string } {
  return { allowed: true };
}
