"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MonitorForm } from "@/components/monitors/monitor-form";

export default function NewMonitorPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(data: {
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
    setIsLoading(true);
    try {
      const res = await fetch("/api/monitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.message || "Failed to create monitor");
      }

      toast.success("Monitor created successfully");
      router.push("/dashboard/monitors");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create monitor"
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/monitors">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Monitor</h1>
          <p className="text-muted-foreground">
            Set up a new API endpoint to monitor
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl">
        <MonitorForm onSubmit={handleSubmit} isLoading={isLoading} />
      </div>
    </div>
  );
}
