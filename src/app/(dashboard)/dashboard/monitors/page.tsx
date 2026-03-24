"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MonitorCard } from "@/components/monitors/monitor-card";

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

export default function MonitorsPage() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMonitors() {
      try {
        const res = await fetch("/api/monitors");
        if (res.ok) {
          const data = await res.json();
          setMonitors(data);
        }
      } catch {
        // Failed to fetch monitors
      } finally {
        setLoading(false);
      }
    }

    fetchMonitors();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Monitors</h1>
          <p className="text-muted-foreground">
            Manage and monitor your API endpoints
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/monitors/new">
            <Plus className="size-4" />
            New Monitor
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <div className="p-6 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <div className="flex items-center gap-2 pt-2">
                  <Skeleton className="h-5 w-12" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : monitors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground text-center">
              No monitors yet. Create your first monitor.
            </p>
            <Button asChild className="mt-4">
              <Link href="/dashboard/monitors/new">
                <Plus className="size-4" />
                New Monitor
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {monitors.map((monitor) => (
            <MonitorCard key={monitor.id} monitor={monitor} />
          ))}
        </div>
      )}
    </div>
  );
}
