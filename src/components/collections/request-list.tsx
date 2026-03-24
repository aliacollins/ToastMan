"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface RequestItem {
  id: string;
  name: string;
  url: string;
  method: string;
  sortOrder: number;
}

interface RequestListProps {
  requests: RequestItem[];
  collectionId: string;
  onUpdate: () => void;
}

const METHOD_COLORS: Record<string, string> = {
  GET: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  POST: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  PUT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  PATCH: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  DELETE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  HEAD: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
};

export function RequestList({
  requests,
  collectionId,
  onUpdate,
}: RequestListProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newRequest, setNewRequest] = useState({
    name: "",
    url: "",
    method: "GET",
  });

  async function handleAddRequest() {
    if (!newRequest.name || !newRequest.url) {
      toast.error("Name and URL are required");
      return;
    }

    setIsAdding(true);
    try {
      const res = await fetch(
        `/api/collections/${collectionId}/requests`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newRequest.name,
            url: newRequest.url,
            method: newRequest.method,
            sortOrder: requests.length,
          }),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add request");
      }

      toast.success("Request added");
      setNewRequest({ name: "", url: "", method: "GET" });
      setIsAddOpen(false);
      onUpdate();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add request"
      );
    } finally {
      setIsAdding(false);
    }
  }

  async function handleDelete(requestId: string) {
    try {
      const res = await fetch(
        `/api/collections/${collectionId}/requests?requestId=${requestId}`,
        { method: "DELETE" }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete request");
      }

      toast.success("Request deleted");
      onUpdate();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete request"
      );
    }
  }

  function truncateUrl(url: string, maxLength = 50) {
    if (url.length <= maxLength) return url;
    return url.substring(0, maxLength) + "...";
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 size-4" />
              Add Request
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Request</DialogTitle>
              <DialogDescription>
                Add a new API request to this collection.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="request-name">Name</Label>
                <Input
                  id="request-name"
                  value={newRequest.name}
                  onChange={(e) =>
                    setNewRequest((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="e.g., Get Users"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="request-url">URL</Label>
                <Input
                  id="request-url"
                  value={newRequest.url}
                  onChange={(e) =>
                    setNewRequest((prev) => ({
                      ...prev,
                      url: e.target.value,
                    }))
                  }
                  placeholder="https://api.example.com/users"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="request-method">Method</Label>
                <Select
                  value={newRequest.method}
                  onValueChange={(value) =>
                    setNewRequest((prev) => ({ ...prev, method: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                    <SelectItem value="HEAD">HEAD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsAddOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleAddRequest} disabled={isAdding}>
                {isAdding ? "Adding..." : "Add Request"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {requests.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          No requests yet. Add one to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {requests.map((request) => (
            <div
              key={request.id}
              className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <Badge
                  variant="outline"
                  className={`shrink-0 font-mono text-xs ${METHOD_COLORS[request.method] || ""}`}
                >
                  {request.method}
                </Badge>
                <div className="min-w-0">
                  <p className="truncate font-medium">{request.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {truncateUrl(request.url)}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => handleDelete(request.id)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
