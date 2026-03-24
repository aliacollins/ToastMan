"use client";

import { Fragment, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface AuditEntry {
  id: string;
  adminEmail: string;
  action: string;
  targetId: string | null;
  ip: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

interface AuditResponse {
  entries: AuditEntry[];
  total: number;
  page: number;
  totalPages: number;
  adminEmail?: string;
}

const ACTION_TYPES = [
  { value: "ALL", label: "All Actions" },
  { value: "admin_login", label: "Admin Login" },
  { value: "user_disabled", label: "User Disabled" },
  { value: "user_enabled", label: "User Enabled" },
  { value: "user_deleted", label: "User Deleted" },
];

const LIMIT = 50;

export default function AdminAuditPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [adminEmail, setAdminEmail] = useState("");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(
    new Set()
  );

  const fetchAudit = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: LIMIT.toString(),
      });
      if (actionFilter !== "ALL") params.set("action", actionFilter);

      const res = await fetch(`/api/admin/audit?${params}`);
      if (res.status === 401) {
        router.push("/admin");
        return;
      }

      const data: AuditResponse = await res.json();
      setEntries(data.entries);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      if (data.adminEmail) setAdminEmail(data.adminEmail);
    } catch {
      router.push("/admin");
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, router]);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  function toggleRow(id: string) {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function formatTimestamp(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString();
  }

  function formatActionLabel(action: string): string {
    return action
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  return (
    <div>
      <AdminHeader email={adminEmail} />

      <main className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Back link */}
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          Back to Dashboard
        </Link>

        <h1 className="text-2xl font-bold">Audit Log</h1>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <Select
            value={actionFilter}
            onValueChange={(val) => {
              setActionFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by action" />
            </SelectTrigger>
            <SelectContent>
              {ACTION_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">
            {total} entr{total !== 1 ? "ies" : "y"} total
          </span>
        </div>

        {/* Audit Table */}
        <div className="border rounded-lg">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-6 flex-1" />
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-28" />
                  <Skeleton className="h-6 w-8" />
                </div>
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead className="w-12">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <Fragment key={entry.id}>
                    <TableRow>
                      <TableCell className="text-muted-foreground text-xs">
                        {formatTimestamp(entry.createdAt)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {entry.adminEmail}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                          {formatActionLabel(entry.action)}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {entry.targetId ? (
                          <Link
                            href={`/admin/users/${entry.targetId}`}
                            className="hover:underline"
                          >
                            {entry.targetId.slice(0, 8)}...
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {entry.ip || "-"}
                      </TableCell>
                      <TableCell>
                        {entry.details &&
                        Object.keys(entry.details).length > 0 ? (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => toggleRow(entry.id)}
                          >
                            {expandedRows.has(entry.id) ? (
                              <ChevronUp className="size-3" />
                            ) : (
                              <ChevronDown className="size-3" />
                            )}
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-xs">
                            -
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                    {expandedRows.has(entry.id) && entry.details && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="bg-muted/50"
                        >
                          <pre className="text-xs font-mono whitespace-pre-wrap max-w-full overflow-x-auto p-2">
                            {JSON.stringify(entry.details, null, 2)}
                          </pre>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
                {entries.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-muted-foreground py-8"
                    >
                      No audit entries found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
