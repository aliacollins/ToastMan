"use client";

import { useMemo } from "react";
import { Area, AreaChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface Check {
  responseTime: number;
  createdAt: string;
}

interface ResponseTimeChartProps {
  checks: Check[];
}

const chartConfig = {
  responseTime: {
    label: "Response Time",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

function formatData(
  checks: Check[]
): Array<{ time: string; responseTime: number }> {
  return checks
    .slice()
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
    .map((check) => {
      const date = new Date(check.createdAt);
      const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
      return {
        time,
        responseTime: check.responseTime,
      };
    });
}

export function ResponseTimeChart({ checks }: ResponseTimeChartProps) {
  const data = useMemo(() => formatData(checks), [checks]);

  if (data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-muted-foreground">
        No response time data available
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <AreaChart data={data} accessibilityLayer>
        <defs>
          <linearGradient id="fillResponseTime" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-responseTime)"
              stopOpacity={0.8}
            />
            <stop
              offset="95%"
              stopColor="var(--color-responseTime)"
              stopOpacity={0.1}
            />
          </linearGradient>
        </defs>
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
          tickFormatter={(value) => `${value}ms`}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value) => [`${value}ms`, "Response Time"]}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="responseTime"
          stroke="var(--color-responseTime)"
          fill="url(#fillResponseTime)"
          strokeWidth={2}
        />
      </AreaChart>
    </ChartContainer>
  );
}
