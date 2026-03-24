"use client";

import { useMemo } from "react";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface Check {
  status: string;
  createdAt: string;
}

interface UptimeChartProps {
  checks: Check[];
}

const chartConfig = {
  up: {
    label: "Up",
    color: "#22c55e",
  },
  down: {
    label: "Down",
    color: "#ef4444",
  },
} satisfies ChartConfig;

function groupChecksByHour(
  checks: Check[]
): Array<{ time: string; up: number; down: number }> {
  const buckets = new Map<string, { up: number; down: number }>();

  for (const check of checks) {
    const date = new Date(check.createdAt);
    const hourKey = `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:00`;

    if (!buckets.has(hourKey)) {
      buckets.set(hourKey, { up: 0, down: 0 });
    }

    const bucket = buckets.get(hourKey)!;
    if (check.status === "UP") {
      bucket.up++;
    } else {
      bucket.down++;
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, counts]) => ({
      time,
      ...counts,
    }));
}

export function UptimeChart({ checks }: UptimeChartProps) {
  const data = useMemo(() => groupChecksByHour(checks), [checks]);

  if (data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-muted-foreground">
        No check data available
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <BarChart data={data} accessibilityLayer>
        <XAxis
          dataKey="time"
          tickLine={false}
          axisLine={false}
          fontSize={12}
          tickMargin={8}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={12}
          tickMargin={8}
          allowDecimals={false}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar
          dataKey="up"
          stackId="status"
          fill="var(--color-up)"
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="down"
          stackId="status"
          fill="var(--color-down)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  );
}
