"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Activity,
  Bell,
  Database,
  Shield,
  FileText,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminStats {
  totalUsers: number;
  activeMonitors: number;
  checksToday: number;
  alertsToday: number;
  dbSizeBytes: number;
  topUsersByMonitors: {
    id: string;
    email: string;
    monitorCount: number;
  }[];
  topUsersByCheckVolume: {
    id: string;
    email: string;
    checksCount: number;
  }[];
  recentSignups: {
    id: string;
    email: string;
    name: string | null;
    createdAt: string;
  }[];
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function StatCardSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-4 w-24" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-16" />
      </CardContent>
    </Card>
  );
}

function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} className="h-6 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/admin/stats");
        if (res.status === 401) {
          router.push("/admin");
          return;
        }
        const data = await res.json();
        setStats(data.stats);
        if (data.adminEmail) {
          setAdminEmail(data.adminEmail);
        }
      } catch {
        router.push("/admin");
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [router]);

  return (
    <div>
      <AdminHeader email={adminEmail} />

      <main className="p-6 max-w-7xl mx-auto space-y-8">
        {/* Navigation */}
        <div className="flex items-center gap-3">
          <Link href="/admin/users">
            <Button variant="outline" size="sm">
              <Users className="size-4" />
              Manage Users
            </Button>
          </Link>
          <Link href="/admin/audit">
            <Button variant="outline" size="sm">
              <FileText className="size-4" />
              Audit Log
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {loading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Users
                  </CardTitle>
                  <Users className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats?.totalUsers.toLocaleString() ?? 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Active Monitors
                  </CardTitle>
                  <Activity className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats?.activeMonitors.toLocaleString() ?? 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Checks Today
                  </CardTitle>
                  <Shield className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats?.checksToday.toLocaleString() ?? 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Alerts Today
                  </CardTitle>
                  <Bell className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats?.alertsToday.toLocaleString() ?? 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    DB Size
                  </CardTitle>
                  <Database className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatBytes(stats?.dbSizeBytes ?? 0)}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Top Users by Monitors */}
        <Card>
          <CardHeader>
            <CardTitle>Top Users by Monitors</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <TableSkeleton cols={3} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Monitors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.topUsersByMonitors.map((user, i) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-muted-foreground">
                        {i + 1}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="hover:underline"
                        >
                          {user.email}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right">
                        {user.monitorCount}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!stats?.topUsersByMonitors ||
                    stats.topUsersByMonitors.length === 0) && (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center text-muted-foreground py-4"
                      >
                        No data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Top Users by Check Volume */}
        <Card>
          <CardHeader>
            <CardTitle>Top Users by Check Volume (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <TableSkeleton cols={3} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Checks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.topUsersByCheckVolume.map((user, i) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-muted-foreground">
                        {i + 1}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="hover:underline"
                        >
                          {user.email}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right">
                        {user.checksCount.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!stats?.topUsersByCheckVolume ||
                    stats.topUsersByCheckVolume.length === 0) && (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center text-muted-foreground py-4"
                      >
                        No data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent Signups */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Signups</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <TableSkeleton cols={3} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.recentSignups.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="hover:underline"
                        >
                          {user.email}
                        </Link>
                      </TableCell>
                      <TableCell>{user.name || "-"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!stats?.recentSignups ||
                    stats.recentSignups.length === 0) && (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center text-muted-foreground py-4"
                      >
                        No data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
