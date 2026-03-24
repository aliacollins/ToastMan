"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ChannelFormData {
  name: string;
  type: "EMAIL" | "SLACK" | "DISCORD" | "WEBHOOK";
  config: {
    email?: string;
    webhookUrl?: string;
  };
  isActive: boolean;
}

interface ChannelFormProps {
  initialData?: Partial<ChannelFormData>;
  onSubmit: (data: ChannelFormData) => void;
  isLoading?: boolean;
}

export function ChannelForm({
  initialData,
  onSubmit,
  isLoading,
}: ChannelFormProps) {
  const [formData, setFormData] = useState<ChannelFormData>({
    name: initialData?.name || "",
    type: initialData?.type || "EMAIL",
    config: initialData?.config || {},
    isActive: initialData?.isActive ?? true,
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        type: initialData.type || "EMAIL",
        config: initialData.config || {},
        isActive: initialData.isActive ?? true,
      });
    }
  }, [initialData]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(formData);
  }

  function getConfigValue(): string {
    if (formData.type === "EMAIL") {
      return formData.config.email || "";
    }
    return formData.config.webhookUrl || "";
  }

  function setConfigValue(value: string) {
    if (formData.type === "EMAIL") {
      setFormData((prev) => ({
        ...prev,
        config: { email: value },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        config: { webhookUrl: value },
      }));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="channel-name">Channel Name</Label>
        <Input
          id="channel-name"
          value={formData.name}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, name: e.target.value }))
          }
          placeholder="e.g., Team Email"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="channel-type">Channel Type</Label>
        <Select
          value={formData.type}
          onValueChange={(value: "EMAIL" | "SLACK" | "DISCORD" | "WEBHOOK") => {
            setFormData((prev) => ({
              ...prev,
              type: value,
              config: {},
            }));
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="EMAIL">Email</SelectItem>
            <SelectItem value="SLACK">Slack</SelectItem>
            <SelectItem value="DISCORD">Discord</SelectItem>
            <SelectItem value="WEBHOOK">Webhook</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        {formData.type === "EMAIL" ? (
          <>
            <Label htmlFor="channel-email">Email Address</Label>
            <Input
              id="channel-email"
              type="email"
              value={getConfigValue()}
              onChange={(e) => setConfigValue(e.target.value)}
              placeholder="alerts@example.com"
              required
            />
          </>
        ) : (
          <>
            <Label htmlFor="channel-webhook">
              {formData.type === "SLACK"
                ? "Slack Webhook URL"
                : formData.type === "DISCORD"
                  ? "Discord Webhook URL"
                  : "Webhook URL"}
            </Label>
            <Input
              id="channel-webhook"
              type="url"
              value={getConfigValue()}
              onChange={(e) => setConfigValue(e.target.value)}
              placeholder={
                formData.type === "SLACK"
                  ? "https://hooks.slack.com/services/..."
                  : formData.type === "DISCORD"
                    ? "https://discord.com/api/webhooks/..."
                    : "https://example.com/webhook"
              }
              required
            />
          </>
        )}
      </div>

      <div className="flex items-center justify-between rounded-lg border p-3">
        <div>
          <Label htmlFor="channel-active" className="cursor-pointer">
            Active
          </Label>
          <p className="text-sm text-muted-foreground">
            Receive alerts through this channel
          </p>
        </div>
        <Switch
          id="channel-active"
          checked={formData.isActive}
          onCheckedChange={(checked) =>
            setFormData((prev) => ({ ...prev, isActive: checked }))
          }
        />
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading
          ? "Saving..."
          : initialData
            ? "Save Changes"
            : "Create Channel"}
      </Button>
    </form>
  );
}
