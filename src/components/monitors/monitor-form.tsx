"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface HeaderPair {
  key: string;
  value: string;
}

interface MonitorFormData {
  name: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  interval: number;
  timeout: number;
  expectedStatus: number;
  isActive: boolean;
}

interface MonitorFormProps {
  initialData?: Partial<MonitorFormData>;
  onSubmit: (data: MonitorFormData) => Promise<void>;
  isLoading?: boolean;
}

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"] as const;

const INTERVAL_OPTIONS = [
  { label: "1 min", value: "60" },
  { label: "2 min", value: "120" },
  { label: "5 min", value: "300" },
  { label: "10 min", value: "600" },
  { label: "30 min", value: "1800" },
  { label: "1 hour", value: "3600" },
];

const TIMEOUT_OPTIONS = [5, 10, 15, 30, 60, 120];

function headersToArray(headers?: Record<string, string>): HeaderPair[] {
  if (!headers || Object.keys(headers).length === 0) {
    return [{ key: "", value: "" }];
  }
  return Object.entries(headers).map(([key, value]) => ({ key, value }));
}

function arrayToHeaders(pairs: HeaderPair[]): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const pair of pairs) {
    if (pair.key.trim()) {
      headers[pair.key.trim()] = pair.value;
    }
  }
  return headers;
}

export function MonitorForm({
  initialData,
  onSubmit,
  isLoading = false,
}: MonitorFormProps) {
  const [name, setName] = useState(initialData?.name ?? "");
  const [url, setUrl] = useState(initialData?.url ?? "");
  const [method, setMethod] = useState(initialData?.method ?? "GET");
  const [headers, setHeaders] = useState<HeaderPair[]>(
    headersToArray(initialData?.headers)
  );
  const [body, setBody] = useState(initialData?.body ?? "");
  const [interval, setInterval] = useState(
    String(initialData?.interval ?? 300)
  );
  const [timeout, setTimeout] = useState(
    String(initialData?.timeout ?? 30)
  );
  const [expectedStatus, setExpectedStatus] = useState(
    String(initialData?.expectedStatus ?? 200)
  );
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);

  const showBody = ["POST", "PUT", "PATCH"].includes(method);

  function addHeader() {
    setHeaders([...headers, { key: "", value: "" }]);
  }

  function removeHeader(index: number) {
    setHeaders(headers.filter((_, i) => i !== index));
  }

  function updateHeader(
    index: number,
    field: "key" | "value",
    val: string
  ) {
    const updated = [...headers];
    updated[index] = { ...updated[index], [field]: val };
    setHeaders(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmit({
      name,
      url,
      method,
      headers: arrayToHeaders(headers),
      body,
      interval: Number(interval),
      timeout: Number(timeout),
      expectedStatus: Number(expectedStatus),
      isActive,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          placeholder="My API Monitor"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="url">URL</Label>
        <Input
          id="url"
          placeholder="https://api.example.com/health"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="method">Method</Label>
        <Select value={method} onValueChange={setMethod}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select method" />
          </SelectTrigger>
          <SelectContent>
            {METHODS.map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Headers</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addHeader}
          >
            <Plus className="size-4" />
            Add Header
          </Button>
        </div>
        <div className="space-y-2">
          {headers.map((header, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                placeholder="Key"
                value={header.key}
                onChange={(e) => updateHeader(index, "key", e.target.value)}
                className="flex-1"
              />
              <Input
                placeholder="Value"
                value={header.value}
                onChange={(e) =>
                  updateHeader(index, "value", e.target.value)
                }
                className="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeHeader(index)}
                disabled={headers.length === 1}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {showBody && (
        <div className="space-y-2">
          <Label htmlFor="body">Body</Label>
          <Textarea
            id="body"
            placeholder='{"key": "value"}'
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="interval">Check Interval</Label>
          <Select value={interval} onValueChange={setInterval}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select interval" />
            </SelectTrigger>
            <SelectContent>
              {INTERVAL_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="timeout">Timeout</Label>
          <Select value={timeout} onValueChange={setTimeout}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select timeout" />
            </SelectTrigger>
            <SelectContent>
              {TIMEOUT_OPTIONS.map((t) => (
                <SelectItem key={t} value={String(t)}>
                  {t} seconds
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="expectedStatus">Expected Status Code</Label>
        <Input
          id="expectedStatus"
          type="number"
          min={100}
          max={599}
          value={expectedStatus}
          onChange={(e) => setExpectedStatus(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="isActive"
          checked={isActive}
          onCheckedChange={setIsActive}
        />
        <Label htmlFor="isActive">Active</Label>
      </div>

      <Button type="submit" disabled={isLoading} className="w-full">
        {isLoading ? "Saving..." : initialData ? "Update Monitor" : "Create Monitor"}
      </Button>
    </form>
  );
}
