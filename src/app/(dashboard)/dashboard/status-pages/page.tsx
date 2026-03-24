"use client";

import { useEffect, useState, useCallback } from "react";
import { Globe, Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

interface StatusPage {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  monitorIds: string[];
  isPublic: boolean;
  createdAt: string;
}

interface Monitor {
  id: string;
  name: string;
  url: string;
  lastStatus: string;
}

export default function StatusPagesPage() {
  const [statusPages, setStatusPages] = useState<StatusPage[]>([]);
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editPage, setEditPage] = useState<StatusPage | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletePage, setDeletePage] = useState<StatusPage | null>(null);

  const [createForm, setCreateForm] = useState({
    title: "",
    slug: "",
    description: "",
    monitorIds: [] as string[],
  });

  const [editForm, setEditForm] = useState({
    title: "",
    slug: "",
    description: "",
    monitorIds: [] as string[],
  });

  const fetchData = useCallback(async () => {
    try {
      const [pagesRes, monitorsRes] = await Promise.all([
        fetch("/api/status-pages"),
        fetch("/api/monitors"),
      ]);

      if (pagesRes.ok) {
        const pagesData = await pagesRes.json();
        setStatusPages(pagesData);
      }

      if (pagesRes.status === 401) {
        return;
      }

      if (monitorsRes.ok) {
        const monitorsData = await monitorsRes.json();
        setMonitors(monitorsData);
      }

    } catch {
      toast.error("Failed to load status pages");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .substring(0, 100);
  }

  function handleTitleChange(title: string, target: "create" | "edit") {
    const slug = generateSlug(title);
    if (target === "create") {
      setCreateForm((prev) => ({ ...prev, title, slug }));
    } else {
      setEditForm((prev) => ({ ...prev, title, slug }));
    }
  }

  function toggleMonitor(
    monitorId: string,
    target: "create" | "edit"
  ) {
    if (target === "create") {
      setCreateForm((prev) => ({
        ...prev,
        monitorIds: prev.monitorIds.includes(monitorId)
          ? prev.monitorIds.filter((id) => id !== monitorId)
          : [...prev.monitorIds, monitorId],
      }));
    } else {
      setEditForm((prev) => ({
        ...prev,
        monitorIds: prev.monitorIds.includes(monitorId)
          ? prev.monitorIds.filter((id) => id !== monitorId)
          : [...prev.monitorIds, monitorId],
      }));
    }
  }

  async function handleCreate() {
    if (!createForm.title || !createForm.slug) {
      toast.error("Title and slug are required");
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/status-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: createForm.title,
          slug: createForm.slug,
          description: createForm.description || undefined,
          monitorIds: createForm.monitorIds,
          isPublic: true,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create status page");
      }

      toast.success("Status page created");
      setCreateForm({ title: "", slug: "", description: "", monitorIds: [] });
      setIsCreateOpen(false);
      fetchData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create status page"
      );
    } finally {
      setIsCreating(false);
    }
  }

  function openEdit(page: StatusPage) {
    setEditPage(page);
    setEditForm({
      title: page.title,
      slug: page.slug,
      description: page.description || "",
      monitorIds: page.monitorIds || [],
    });
    setIsEditOpen(true);
  }

  async function handleEdit() {
    if (!editPage || !editForm.title || !editForm.slug) {
      toast.error("Title and slug are required");
      return;
    }

    setIsUpdating(true);
    try {
      const res = await fetch("/api/status-pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editPage.id,
          title: editForm.title,
          slug: editForm.slug,
          description: editForm.description || undefined,
          monitorIds: editForm.monitorIds,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update status page");
      }

      toast.success("Status page updated");
      setIsEditOpen(false);
      setEditPage(null);
      fetchData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status page"
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDelete() {
    if (!deletePage) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/status-pages?id=${deletePage.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete status page");
      }

      toast.success("Status page deleted");
      setIsDeleteOpen(false);
      setDeletePage(null);
      fetchData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete status page"
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function MonitorCheckboxes({ target }: { target: "create" | "edit" }) {
    const selectedIds =
      target === "create" ? createForm.monitorIds : editForm.monitorIds;

    if (monitors.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          No monitors available. Create monitors first.
        </p>
      );
    }

    return (
      <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border p-3">
        {monitors.map((monitor) => (
          <label
            key={monitor.id}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="checkbox"
              checked={selectedIds.includes(monitor.id)}
              onChange={() => toggleMonitor(monitor.id, target)}
              className="rounded border-gray-300"
            />
            <span>{monitor.name}</span>
          </label>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Status Pages</h1>
          <p className="text-muted-foreground">
            Create public status pages for your services
          </p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 size-4" />
                Create Status Page
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Status Page</DialogTitle>
                <DialogDescription>
                  Create a public status page to share your service status.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sp-title">Title</Label>
                  <Input
                    id="sp-title"
                    value={createForm.title}
                    onChange={(e) =>
                      handleTitleChange(e.target.value, "create")
                    }
                    placeholder="e.g., Acme API Status"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sp-slug">Slug</Label>
                  <Input
                    id="sp-slug"
                    value={createForm.slug}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        slug: e.target.value,
                      }))
                    }
                    placeholder="acme-api-status"
                  />
                  <p className="text-xs text-muted-foreground">
                    Public URL: /status/{createForm.slug || "your-slug"}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sp-description">
                    Description (optional)
                  </Label>
                  <Input
                    id="sp-description"
                    value={createForm.description}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Current status of our services"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Monitors</Label>
                  <MonitorCheckboxes target="create" />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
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
      ) : statusPages.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <Globe className="mb-4 size-12 text-muted-foreground" />
          <h3 className="text-lg font-medium">No status pages yet</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Create a public status page to share your service status.
          </p>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 size-4" />
            Create Status Page
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {statusPages.map((page) => (
            <Card key={page.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{page.title}</CardTitle>
                    {page.description && (
                      <CardDescription className="line-clamp-2">
                        {page.description}
                      </CardDescription>
                    )}
                  </div>
                  <Badge variant={page.isPublic ? "default" : "secondary"}>
                    {page.isPublic ? "Public" : "Private"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Globe className="size-4" />
                  <span>/status/{page.slug}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {(page.monitorIds || []).length}{" "}
                  {(page.monitorIds || []).length === 1
                    ? "monitor"
                    : "monitors"}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                  >
                    <a
                      href={`/status/${page.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="mr-1 size-3" />
                      View
                    </a>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(page)}
                  >
                    <Pencil className="mr-1 size-3" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => {
                      setDeletePage(page);
                      setIsDeleteOpen(true);
                    }}
                  >
                    <Trash2 className="mr-1 size-3" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Status Page</DialogTitle>
            <DialogDescription>
              Update your status page configuration.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-sp-title">Title</Label>
              <Input
                id="edit-sp-title"
                value={editForm.title}
                onChange={(e) =>
                  handleTitleChange(e.target.value, "edit")
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-sp-slug">Slug</Label>
              <Input
                id="edit-sp-slug"
                value={editForm.slug}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    slug: e.target.value,
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                Public URL: /status/{editForm.slug || "your-slug"}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-sp-description">
                Description (optional)
              </Label>
              <Input
                id="edit-sp-description"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Monitors</Label>
              <MonitorCheckboxes target="edit" />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={isUpdating}>
              {isUpdating ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Status Page</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deletePage?.title}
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
