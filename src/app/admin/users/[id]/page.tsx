"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  Trash2,
  Ban,
  UserCheck,
  Activity,
  Bell,
  Layers,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface UserDetail {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
  isDisabled: boolean;
  createdAt: string;
  monitorCount: number;
  collectionCount: number;
  checksLast24h: number;
  alertChannelCount: number;
}

export default function AdminUserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");

  // Disable dialog
  const [disableDialogOpen, setDisableDialogOpen] = useState(false);
  const [disableLoading, setDisableLoading] = useState(false);

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch(`/api/admin/users/${userId}`);
        if (res.status === 401) {
          router.push("/admin");
          return;
        }
        if (res.status === 404) {
          toast.error("User not found");
          router.push("/admin/users");
          return;
        }
        const data = await res.json();
        setUser(data.user);
        if (data.adminEmail) setAdminEmail(data.adminEmail);
      } catch {
        toast.error("Failed to load user details");
        router.push("/admin/users");
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, [userId, router]);

  async function handleToggleDisable() {
    if (!user) return;
    const newDisabled = !user.isDisabled;
    setDisableLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDisabled: newDisabled }),
      });
      if (res.status === 401) {
        router.push("/admin");
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update user");
      }
      toast.success(newDisabled ? "User disabled" : "User enabled");
      setUser((prev) =>
        prev ? { ...prev, isDisabled: newDisabled } : prev
      );
      setDisableDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update user");
    } finally {
      setDisableLoading(false);
    }
  }

  async function handleDelete() {
    if (deleteConfirmEmail !== user?.email) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        router.push("/admin");
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete user");
      }
      toast.success("User deleted permanently");
      router.push("/admin/users");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div>
      <AdminHeader email={adminEmail} />

      <main className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Back link */}
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          Back to Users
        </Link>

        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-8 w-64" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
          </div>
        ) : user ? (
          <>
            {/* User header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">{user.email}</h1>
                <p className="text-muted-foreground">
                  {user.name || "No name set"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {user.isDisabled ? (
                  <Badge variant="destructive">Disabled</Badge>
                ) : (
                  <Badge variant="outline">Active</Badge>
                )}
                {user.isAdmin && (
                  <Badge variant="default">Admin</Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* User Info Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">User Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Email</span>
                    <span className="font-medium">{user.email}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">
                      {user.name || "-"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <span className="font-medium">
                      {user.isDisabled ? "Disabled" : "Active"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Created</span>
                    <span className="font-medium">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Usage Stats Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Usage Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Activity className="size-4" />
                      Monitors
                    </div>
                    <span className="text-lg font-bold">
                      {user.monitorCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Layers className="size-4" />
                      Collections
                    </div>
                    <span className="text-lg font-bold">
                      {user.collectionCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <BarChart3 className="size-4" />
                      Checks (24h)
                    </div>
                    <span className="text-lg font-bold">
                      {user.checksLast24h.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Bell className="size-4" />
                      Alert Channels
                    </div>
                    <span className="text-lg font-bold">
                      {user.alertChannelCount}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Action Buttons */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant={user.isDisabled ? "outline" : "destructive"}
                    onClick={() => setDisableDialogOpen(true)}
                  >
                    {user.isDisabled ? (
                      <>
                        <UserCheck className="size-4" />
                        Enable User
                      </>
                    ) : (
                      <>
                        <Ban className="size-4" />
                        Disable User
                      </>
                    )}
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setDeleteConfirmEmail("");
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash2 className="size-4" />
                    Delete User
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            User not found.
          </div>
        )}
      </main>

      {/* Disable/Enable Dialog */}
      <Dialog open={disableDialogOpen} onOpenChange={setDisableDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {user?.isDisabled ? "Enable User" : "Disable User"}
            </DialogTitle>
            <DialogDescription>
              {user?.isDisabled
                ? `Re-enable ${user.email}? They will be able to log in again.`
                : `Disable ${user?.email}? They will be unable to log in or use the platform.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDisableDialogOpen(false)}
              disabled={disableLoading}
            >
              Cancel
            </Button>
            <Button
              variant={user?.isDisabled ? "default" : "destructive"}
              onClick={handleToggleDisable}
              disabled={disableLoading}
            >
              {disableLoading
                ? "Processing..."
                : user?.isDisabled
                  ? "Enable"
                  : "Disable"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">
              Delete User Permanently
            </DialogTitle>
            <DialogDescription>
              This action is irreversible. All user data including monitors,
              check history, and settings will be permanently deleted.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <p className="text-sm font-medium">
              Type <span className="font-mono text-destructive">{user?.email}</span> to confirm deletion:
            </p>
            <Label htmlFor="delete-confirm" className="sr-only">
              Confirm email
            </Label>
            <Input
              id="delete-confirm"
              type="text"
              placeholder="Enter user email to confirm"
              value={deleteConfirmEmail}
              onChange={(e) => setDeleteConfirmEmail(e.target.value)}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={
                deleteLoading || deleteConfirmEmail !== user?.email
              }
            >
              {deleteLoading
                ? "Deleting..."
                : "Delete User Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
