"use client";

import { useEffect, useState } from "react";
import { Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { ChannelCard } from "@/components/alerts/channel-card";
import { ChannelForm } from "@/components/alerts/channel-form";

interface ChannelConfig {
  email?: string;
  webhookUrl?: string;
}

interface AlertChannel {
  id: string;
  name: string;
  type: "EMAIL" | "SLACK" | "DISCORD" | "WEBHOOK";
  config: ChannelConfig;
  isActive: boolean;
}

interface ChannelFormData {
  name: string;
  type: "EMAIL" | "SLACK" | "DISCORD" | "WEBHOOK";
  config: {
    email?: string;
    webhookUrl?: string;
  };
  isActive: boolean;
}

export default function AlertsPage() {
  const [channels, setChannels] = useState<AlertChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editChannel, setEditChannel] = useState<AlertChannel | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [deleteChannel, setDeleteChannel] = useState<AlertChannel | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function fetchChannels() {
    try {
      const res = await fetch("/api/alerts");
      if (res.ok) {
        const data = await res.json();
        setChannels(data);
      }
    } catch {
      toast.error("Failed to load alert channels");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchChannels();
  }, []);

  async function handleCreate(data: ChannelFormData) {
    setIsCreating(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create channel");
      }

      toast.success("Alert channel created");
      setIsCreateOpen(false);
      fetchChannels();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create channel"
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleUpdate(data: ChannelFormData) {
    if (!editChannel) return;

    setIsUpdating(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editChannel.id, ...data }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to update channel");
      }

      toast.success("Alert channel updated");
      setIsEditOpen(false);
      setEditChannel(null);
      fetchChannels();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update channel"
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDelete() {
    if (!deleteChannel) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/alerts?id=${deleteChannel.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete channel");
      }

      toast.success("Alert channel deleted");
      setIsDeleteOpen(false);
      setDeleteChannel(null);
      fetchChannels();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete channel"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function handleEditClick(channel: AlertChannel) {
    setEditChannel(channel);
    setIsEditOpen(true);
  }

  function handleDeleteClick(channel: AlertChannel) {
    setDeleteChannel(channel);
    setIsDeleteOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Alert Channels
          </h1>
          <p className="text-muted-foreground">
            Configure how you receive alert notifications
          </p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 size-4" />
              Add Channel
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Alert Channel</DialogTitle>
              <DialogDescription>
                Create a new channel to receive alert notifications.
              </DialogDescription>
            </DialogHeader>
            <ChannelForm onSubmit={handleCreate} isLoading={isCreating} />
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-lg border p-6">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : channels.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <Bell className="mb-4 size-12 text-muted-foreground" />
          <h3 className="text-lg font-medium">No alert channels</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Add a channel to start receiving alert notifications.
          </p>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 size-4" />
            Add Channel
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
            />
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Alert Channel</DialogTitle>
            <DialogDescription>
              Update the alert channel configuration.
            </DialogDescription>
          </DialogHeader>
          {editChannel && (
            <ChannelForm
              initialData={editChannel}
              onSubmit={handleUpdate}
              isLoading={isUpdating}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Alert Channel</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteChannel?.name}
              &quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteOpen(false)}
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
  );
}
