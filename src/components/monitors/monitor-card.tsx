"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Monitor {
  id: string;
  name: string;
  url: string;
  method: string;
  lastStatus: "UP" | "DOWN" | "UNKNOWN";
  isActive: boolean;
  interval: number;
  lastCheckedAt: string | null;
}

interface MonitorCardProps {
  monitor: Monitor;
}

function formatInterval(seconds: number): string {
  if (seconds >= 3600) {
    const hours = seconds / 3600;
    return `${hours}h`;
  }
  if (seconds >= 60) {
    const minutes = seconds / 60;
    return `${minutes}m`;
  }
  return `${seconds}s`;
}

function StatusIndicator({ status }: { status: "UP" | "DOWN" | "UNKNOWN" }) {
  switch (status) {
    case "UP":
      return (
        <div className="flex items-center gap-1.5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-green-500" />
          </span>
          <span className="text-sm font-medium text-green-600 dark:text-green-400">
            Up
          </span>
        </div>
      );
    case "DOWN":
      return (
        <div className="flex items-center gap-1.5">
          <span className="relative flex size-2.5">
            <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
          </span>
          <span className="text-sm font-medium text-red-600 dark:text-red-400">
            Down
          </span>
        </div>
      );
    default:
      return (
        <div className="flex items-center gap-1.5">
          <span className="relative flex size-2.5">
            <span className="relative inline-flex size-2.5 rounded-full bg-gray-400" />
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            Unknown
          </span>
        </div>
      );
  }
}

export function MonitorCard({ monitor }: MonitorCardProps) {
  const truncatedUrl =
    monitor.url.length > 40
      ? monitor.url.slice(0, 40) + "..."
      : monitor.url;

  return (
    <Link href={`/dashboard/monitors/${monitor.id}`}>
      <Card className="transition-shadow hover:shadow-md cursor-pointer">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{monitor.name}</CardTitle>
            <StatusIndicator status={monitor.lastStatus} />
          </div>
          <CardDescription className="truncate" title={monitor.url}>
            {truncatedUrl}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{monitor.method}</Badge>
              <span className="text-sm text-muted-foreground">
                every {formatInterval(monitor.interval)}
              </span>
            </div>
            {monitor.lastCheckedAt && (
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(monitor.lastCheckedAt), {
                  addSuffix: true,
                })}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
