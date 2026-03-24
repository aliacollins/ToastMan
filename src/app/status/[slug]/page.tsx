import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";

// Cache for 30 seconds, stale-while-revalidate for 60s
export const revalidate = 30;

interface StatusPageProps {
  params: Promise<{ slug: string }>;
}

interface MonitorStatusInfo {
  id: string;
  name: string;
  lastStatus: "UP" | "DOWN" | "UNKNOWN";
  uptimePercentage: number;
}

async function getMonitorUptime(monitorId: string): Promise<number> {
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const checks = await prisma.monitorCheck.findMany({
    where: {
      monitorId,
      createdAt: { gte: since },
    },
    select: { status: true },
  });

  if (checks.length === 0) return 0;

  const upCount = checks.filter((c: { status: string }) => c.status === "UP").length;
  return Math.round((upCount / checks.length) * 10000) / 100;
}

export default async function PublicStatusPage({ params }: StatusPageProps) {
  const { slug } = await params;

  const statusPage = await prisma.statusPage.findUnique({
    where: { slug },
  });

  if (!statusPage || !statusPage.isPublic) {
    notFound();
  }

  const monitorIds = (statusPage.monitorIds as string[]) || [];

  let monitorStatuses: MonitorStatusInfo[] = [];

  if (monitorIds.length > 0) {
    const monitors = await prisma.monitor.findMany({
      where: { id: { in: monitorIds } },
      select: {
        id: true,
        name: true,
        lastStatus: true,
      },
    });

    monitorStatuses = await Promise.all(
      monitors.map(async (monitor: { id: string; name: string; lastStatus: string }) => ({
        id: monitor.id,
        name: monitor.name,
        lastStatus: monitor.lastStatus as "UP" | "DOWN" | "UNKNOWN",
        uptimePercentage: await getMonitorUptime(monitor.id),
      }))
    );
  }

  const allUp = monitorStatuses.length > 0 && monitorStatuses.every((m) => m.lastStatus === "UP");
  const anyDown = monitorStatuses.some((m) => m.lastStatus === "DOWN");

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-3xl px-4 py-12">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            {statusPage.title}
          </h1>
          {statusPage.description && (
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {statusPage.description}
            </p>
          )}
        </div>

        {/* Overall Status Banner */}
        <div
          className={`mb-8 rounded-lg p-4 text-center text-sm font-medium ${
            monitorStatuses.length === 0
              ? "bg-gray-100 text-gray-600 dark:bg-gray-900 dark:text-gray-400"
              : allUp
                ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                : anyDown
                  ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                  : "bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300"
          }`}
        >
          {monitorStatuses.length === 0
            ? "No monitors configured"
            : allUp
              ? "All Systems Operational"
              : anyDown
                ? "Some Systems Are Experiencing Issues"
                : "System Status: Checking"}
        </div>

        {/* Monitor List */}
        {monitorStatuses.length > 0 && (
          <div className="space-y-3">
            {monitorStatuses.map((monitor) => (
              <div
                key={monitor.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-block size-3 rounded-full ${
                      monitor.lastStatus === "UP"
                        ? "bg-green-500"
                        : monitor.lastStatus === "DOWN"
                          ? "bg-red-500"
                          : "bg-gray-400"
                    }`}
                  />
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {monitor.name}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className={`text-sm ${
                      monitor.lastStatus === "UP"
                        ? "text-green-600 dark:text-green-400"
                        : monitor.lastStatus === "DOWN"
                          ? "text-red-600 dark:text-red-400"
                          : "text-gray-500"
                    }`}
                  >
                    {monitor.lastStatus === "UP"
                      ? "Operational"
                      : monitor.lastStatus === "DOWN"
                        ? "Down"
                        : "Unknown"}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {monitor.uptimePercentage}% uptime
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-xs text-gray-400 dark:text-gray-600">
          Powered by Toastman
        </div>
      </div>
    </div>
  );
}
