"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowDown, ArrowUp, Clock } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DashboardStats {
  totalMonitors: number;
  monitorsUp: number;
  monitorsDown: number;
  avgResponseTime: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalMonitors: 0,
    monitorsUp: 0,
    monitorsDown: 0,
    avgResponseTime: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/monitors/stats");
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch {
        // Use placeholder data if API is not yet available
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const cards = [
    {
      title: "Total Monitors",
      value: stats.totalMonitors,
      icon: Activity,
      description: "Active monitors",
    },
    {
      title: "Monitors Up",
      value: stats.monitorsUp,
      icon: ArrowUp,
      description: "Currently healthy",
    },
    {
      title: "Monitors Down",
      value: stats.monitorsDown,
      icon: ArrowDown,
      description: "Needs attention",
    },
    {
      title: "Avg Response Time",
      value: `${stats.avgResponseTime}ms`,
      icon: Clock,
      description: "Across all monitors",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your API monitoring status
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-8 w-20 animate-pulse rounded bg-muted" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{card.value}</div>
                  <p className="text-xs text-muted-foreground">
                    {card.description}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
