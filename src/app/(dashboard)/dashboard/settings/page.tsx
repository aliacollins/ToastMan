"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Database, Server, Wifi, Cloud } from "lucide-react";

interface HealthStatus {
  appMode: string;
  authMode: string;
  database: string;
  redis: string;
  supabase: string;
}

function StatusDot({ status }: { status: string }) {
  const isUp = status === "connected" || status === "configured";
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${
        isUp ? "bg-green-500" : "bg-red-500"
      }`}
    />
  );
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and infrastructure
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Infrastructure Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              Infrastructure
            </CardTitle>
            <CardDescription>
              Connection status
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {health ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Mode</span>
                  <Badge variant="secondary">Self-Hosted</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Auth</span>
                  <Badge variant="outline">
                    {health.authMode === "supabase" ? "Supabase Auth" : "NextAuth (JWT)"}
                  </Badge>
                </div>
                <div className="space-y-2 pt-2 border-t">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Database className="h-4 w-4" />
                      PostgreSQL
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusDot status={health.database} />
                      {health.database}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Wifi className="h-4 w-4" />
                      Redis
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusDot status={health.redis} />
                      {health.redis}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Cloud className="h-4 w-4" />
                      Supabase
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusDot status={health.supabase} />
                      {health.supabase}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground pt-2">
                  Toggle modes by changing <code className="bg-muted px-1 rounded">AUTH_MODE</code> in your{" "}
                  <code className="bg-muted px-1 rounded">.env</code> file and restarting.
                </p>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">Loading...</div>
            )}
          </CardContent>
        </Card>

        {/* Account */}
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Your account information</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name</span>
                <span className="font-medium">
                  {session?.user?.name || "Not set"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">
                  {session?.user?.email || "Not set"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
