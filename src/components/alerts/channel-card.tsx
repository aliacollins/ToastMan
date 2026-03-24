"use client";

import { Pencil, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ChannelConfig {
  email?: string;
  webhookUrl?: string;
}

interface Channel {
  id: string;
  name: string;
  type: "EMAIL" | "SLACK" | "DISCORD" | "WEBHOOK";
  config: ChannelConfig;
  isActive: boolean;
}

interface ChannelCardProps {
  channel: Channel;
  onEdit: (channel: Channel) => void;
  onDelete: (channel: Channel) => void;
}

const TYPE_COLORS: Record<string, string> = {
  EMAIL: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  SLACK: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  DISCORD: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  WEBHOOK: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
};

function getConfigSummary(channel: Channel): string {
  const config = channel.config as ChannelConfig;
  if (channel.type === "EMAIL" && config.email) {
    return config.email;
  }
  if (config.webhookUrl) {
    const url = config.webhookUrl;
    if (url.length > 40) {
      return url.substring(0, 40) + "...";
    }
    return url;
  }
  return "No configuration";
}

export function ChannelCard({ channel, onEdit, onDelete }: ChannelCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-base">{channel.name}</CardTitle>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={TYPE_COLORS[channel.type] || ""}
            >
              {channel.type}
            </Badge>
            <span
              className={`inline-flex items-center gap-1 text-xs ${
                channel.isActive
                  ? "text-green-600 dark:text-green-400"
                  : "text-muted-foreground"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  channel.isActive ? "bg-green-500" : "bg-gray-400"
                }`}
              />
              {channel.isActive ? "Active" : "Inactive"}
            </span>
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => onEdit(channel)}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(channel)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <p className="truncate text-sm text-muted-foreground">
          {getConfigSummary(channel)}
        </p>
      </CardContent>
    </Card>
  );
}
