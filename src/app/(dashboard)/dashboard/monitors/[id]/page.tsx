"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { UptimeChart } from "@/components/monitors/uptime-chart";
import { ResponseTimeChart } from "@/components/monitors/response-time-chart";
import { MonitorForm } from "@/components/monitors/monitor-form";

interface Monitor {
  id: string;
  name: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  interval: number;
  timeout: number;
  expectedStatus: number;
  isActive: boolean;
  lastStatus: "UP" | "DOWN" | "UNKNOWN";
  lastCheckedAt: string | null;
}

interface Check {
  id: string;
  status: string;
  statusCode: number | null;
  responseTime: number;
  error: string | null;
  createdAt: string;
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "UP":
      return (
        <Badge className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20">
          Up
        </Badge>
      );
    case "DOWN":
      return (
        <Badge className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20">
          Down
        </Badge>
      );
    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
}

function filterChecksByTimeRange(checks: Check[], range: string): Check[] {
  const now = new Date();
  let cutoff: Date;

  switch (range) {
    case "24h":
      cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case "7d":
      cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "30d":
      cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  return checks.filter((check) => new Date(check.createdAt) >= cutoff);
}

function calculateUptime(checks: Check[]): string {
  if (checks.length === 0) return "N/A";
  const upChecks = checks.filter((c) => c.status === "UP").length;
  return ((upChecks / checks.length) * 100).toFixed(2);
}

function calculateAvgResponseTime(checks: Check[]): string {
  if (checks.length === 0) return "N/A";
  const total = checks.reduce((sum, c) => sum + c.responseTime, 0);
  return Math.round(total / checks.length).toString();
}

export default function MonitorDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [checks, setChecks] = useState<Check[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("24h");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [monitorRes, checksRes] = await Promise.all([
        fetch(`/api/monitors/${params.id}`),
        fetch(`/api/monitors/${params.id}/checks?limit=1000&period=30d`),
      ]);

      if (monitorRes.ok) {
        const monitorData = await monitorRes.json();
        setMonitor(monitorData);
      }

      if (checksRes.ok) {
        const checksData = await checksRes.json();
        setChecks(Array.isArray(checksData) ? checksData : checksData.checks ?? []);
      }
    } catch {
      // Failed to fetch data
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleUpdate(data: {
    name: string;
    url: string;
    method: string;
    headers: Record<string, string>;
    body: string;
    interval: number;
    timeout: number;
    expectedStatus: number;
    isActive: boolean;
  }) {
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/monitors/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to update monitor");
      }

      toast.success("Monitor updated successfully");
      setEditOpen(false);
      fetchData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update monitor"
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/monitors/${params.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete monitor");
      }

      toast.success("Monitor deleted successfully");
      router.push("/dashboard/monitors");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete monitor"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-9" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="mt-2 h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-[300px] w-full" />
      </div>
    );
  }

  if (!monitor) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <p className="text-muted-foreground">Monitor not found</p>
        <Button asChild variant="outline">
          <Link href="/dashboard/monitors">
            <ArrowLeft className="size-4" />
            Back to Monitors
          </Link>
        </Button>
      </div>
    );
  }

  const filteredChecks = filterChecksByTimeRange(checks, timeRange);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/monitors">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {monitor.name}
              </h1>
              <Badge variant="secondary">{monitor.method}</Badge>
              <StatusBadge status={monitor.lastStatus} />
            </div>
            <p className="text-muted-foreground mt-1">{monitor.url}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Pencil className="size-4" />
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Edit Monitor</DialogTitle>
                <DialogDescription>
                  Update your monitor configuration
                </DialogDescription>
              </DialogHeader>
              <MonitorForm
                initialData={{
                  name: monitor.name,
                  url: monitor.url,
                  method: monitor.method,
                  headers: monitor.headers,
                  body: monitor.body,
                  interval: monitor.interval,
                  timeout: monitor.timeout,
                  expectedStatus: monitor.expectedStatus,
                  isActive: monitor.isActive,
                }}
                onSubmit={handleUpdate}
                isLoading={isUpdating}
              />
            </DialogContent>
          </Dialog>

          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 className="size-4" />
                Delete
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Monitor</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete &quot;{monitor.name}&quot;?
                  This action cannot be undone. All check history will be
                  permanently removed.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDeleteOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {calculateUptime(filteredChecks)}
              {calculateUptime(filteredChecks) !== "N/A" && "%"}
            </div>
            <p className="text-xs text-muted-foreground">
              Last {timeRange}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {calculateAvgResponseTime(filteredChecks)}
              {calculateAvgResponseTime(filteredChecks) !== "N/A" && "ms"}
            </div>
            <p className="text-xs text-muted-foreground">
              Last {timeRange}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Total Checks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {filteredChecks.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Last {timeRange}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts with Tabs */}
      <Tabs value={timeRange} onValueChange={setTimeRange}>
        <TabsList>
          <TabsTrigger value="24h">24h</TabsTrigger>
          <TabsTrigger value="7d">7d</TabsTrigger>
          <TabsTrigger value="30d">30d</TabsTrigger>
        </TabsList>

        <TabsContent value={timeRange} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Uptime</CardTitle>
            </CardHeader>
            <CardContent>
              <UptimeChart checks={filteredChecks} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Response Time</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponseTimeChart checks={filteredChecks} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recent Checks Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Checks</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredChecks.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No checks recorded yet
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Response Time</TableHead>
                  <TableHead>Status Code</TableHead>
                  <TableHead>Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredChecks
                  .slice()
                  .sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime()
                  )
                  .slice(0, 50)
                  .map((check) => (
                    <TableRow key={check.id}>
                      <TableCell>
                        {formatDistanceToNow(new Date(check.createdAt), {
                          addSuffix: true,
                        })}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={check.status} />
                      </TableCell>
                      <TableCell>{check.responseTime}ms</TableCell>
                      <TableCell>
                        {check.statusCode ?? "-"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {check.error ?? "-"}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
