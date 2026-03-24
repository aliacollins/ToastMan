"use client";

import { useState, useCallback } from "react";
import { Send, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { KeyValueEditor } from "./key-value-editor";
import {
  EnvironmentSelector,
  type Environment,
} from "./environment-selector";
import type { ApiResponse } from "./response-viewer";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD";
type BodyType = "none" | "json" | "form-data" | "raw";
type AuthType = "none" | "bearer" | "basic";

interface KeyValuePair {
  key: string;
  value: string;
}

interface RequestConfig {
  method: HttpMethod;
  url: string;
  headers: KeyValuePair[];
  params: KeyValuePair[];
  bodyType: BodyType;
  bodyContent: string;
  authType: AuthType;
  authToken: string;
  authUsername: string;
  authPassword: string;
}

interface RequestBuilderProps {
  onResponse: (response: ApiResponse | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onSaveToCollection?: (request: RequestConfig) => void;
}

const HTTP_METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
];

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET: "text-green-600",
  POST: "text-blue-600",
  PUT: "text-orange-600",
  PATCH: "text-yellow-600",
  DELETE: "text-red-600",
  HEAD: "text-purple-600",
};

function substituteVariables(
  text: string,
  variables: Record<string, string>
): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, varName: string) => {
    return variables[varName] ?? match;
  });
}

export function RequestBuilder({
  onResponse,
  onLoadingChange,
  onSaveToCollection,
}: RequestBuilderProps) {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [url, setUrl] = useState("");
  const [params, setParams] = useState<KeyValuePair[]>([]);
  const [headers, setHeaders] = useState<KeyValuePair[]>([]);
  const [bodyType, setBodyType] = useState<BodyType>("json");
  const [bodyContent, setBodyContent] = useState("");
  const [authType, setAuthType] = useState<AuthType>("none");
  const [authToken, setAuthToken] = useState("");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [selectedEnvId, setSelectedEnvId] = useState<string | null>(null);
  const [envVariables, setEnvVariables] = useState<Record<string, string>>({});

  const handleEnvSelect = useCallback(async (id: string | null) => {
    setSelectedEnvId(id);
    if (!id) {
      setEnvVariables({});
      return;
    }
    try {
      const res = await fetch(`/api/environments/${id}`);
      if (res.ok) {
        const env: Environment = await res.json();
        setEnvVariables(env.variables);
      }
    } catch {
      setEnvVariables({});
    }
  }, []);

  function buildFinalUrl(rawUrl: string, queryParams: KeyValuePair[]): string {
    let finalUrl = substituteVariables(rawUrl, envVariables);

    const activeParams = queryParams.filter((p) => p.key.trim() !== "");
    if (activeParams.length > 0) {
      const searchParams = new URLSearchParams();
      for (const p of activeParams) {
        searchParams.append(
          substituteVariables(p.key, envVariables),
          substituteVariables(p.value, envVariables)
        );
      }
      const separator = finalUrl.includes("?") ? "&" : "?";
      finalUrl += separator + searchParams.toString();
    }

    return finalUrl;
  }

  function buildHeaders(): Record<string, string> {
    const result: Record<string, string> = {};

    for (const h of headers) {
      if (h.key.trim()) {
        result[substituteVariables(h.key, envVariables)] = substituteVariables(
          h.value,
          envVariables
        );
      }
    }

    // Set content-type based on body type
    if (bodyType === "json" && method !== "GET" && method !== "HEAD") {
      if (!result["Content-Type"] && !result["content-type"]) {
        result["Content-Type"] = "application/json";
      }
    }

    // Add auth headers
    if (authType === "bearer" && authToken.trim()) {
      result["Authorization"] = `Bearer ${substituteVariables(
        authToken,
        envVariables
      )}`;
    } else if (
      authType === "basic" &&
      authUsername.trim()
    ) {
      const credentials = btoa(
        `${substituteVariables(authUsername, envVariables)}:${substituteVariables(
          authPassword,
          envVariables
        )}`
      );
      result["Authorization"] = `Basic ${credentials}`;
    }

    return result;
  }

  function buildBody(): string | undefined {
    if (
      method === "GET" ||
      method === "HEAD" ||
      bodyType === "none" ||
      !bodyContent.trim()
    ) {
      return undefined;
    }
    return substituteVariables(bodyContent, envVariables);
  }

  async function handleSend() {
    if (!url.trim()) return;

    onLoadingChange(true);
    onResponse(null);

    try {
      const finalUrl = buildFinalUrl(url, params);
      const finalHeaders = buildHeaders();
      const finalBody = buildBody();

      const res = await fetch("/api/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: finalUrl,
          method,
          headers: finalHeaders,
          body: finalBody,
        }),
      });

      const data = await res.json();

      onResponse({
        status: data.statusCode ?? 0,
        statusText: data.status ?? "Error",
        headers: data.headers ?? {},
        body: data.body,
        responseTime: data.responseTime ?? 0,
      });
    } catch (err) {
      onResponse({
        status: 0,
        statusText: "Network Error",
        headers: {},
        body:
          err instanceof Error
            ? err.message
            : "Failed to send request",
        responseTime: 0,
      });
    } finally {
      onLoadingChange(false);
    }
  }

  function handleSave() {
    onSaveToCollection?.({
      method,
      url,
      headers,
      params,
      bodyType,
      bodyContent,
      authType,
      authToken,
      authUsername,
      authPassword,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Method + URL + Send */}
      <div className="flex items-center gap-2">
        <Select
          value={method}
          onValueChange={(v) => setMethod(v as HttpMethod)}
        >
          <SelectTrigger className="w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HTTP_METHODS.map((m) => (
              <SelectItem key={m} value={m}>
                <span className={METHOD_COLORS[m]}>{m}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Enter request URL (e.g. https://api.example.com/data)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleSend();
            }
          }}
        />

        <Button onClick={handleSend} disabled={!url.trim()}>
          <Send className="size-4" />
          Send
        </Button>

        {onSaveToCollection && (
          <Button variant="outline" onClick={handleSave}>
            <Save className="size-4" />
            Save
          </Button>
        )}
      </div>

      {/* Environment Selector */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Environment:</span>
        <EnvironmentSelector
          selectedId={selectedEnvId}
          onSelect={handleEnvSelect}
        />
      </div>

      <Separator />

      {/* Tabs for Params, Headers, Body, Auth */}
      <Tabs defaultValue="params">
        <TabsList>
          <TabsTrigger value="params">
            Params
            {params.length > 0 && (
              <span className="ml-1 text-xs text-muted-foreground">
                ({params.length})
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="headers">
            Headers
            {headers.length > 0 && (
              <span className="ml-1 text-xs text-muted-foreground">
                ({headers.length})
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="body">Body</TabsTrigger>
          <TabsTrigger value="auth">Auth</TabsTrigger>
        </TabsList>

        <TabsContent value="params" className="pt-4">
          <KeyValueEditor
            pairs={params}
            onChange={setParams}
            addLabel="Add Parameter"
          />
        </TabsContent>

        <TabsContent value="headers" className="pt-4">
          <KeyValueEditor
            pairs={headers}
            onChange={setHeaders}
            addLabel="Add Header"
          />
        </TabsContent>

        <TabsContent value="body" className="pt-4">
          <div className="flex flex-col gap-3">
            <Select
              value={bodyType}
              onValueChange={(v) => setBodyType(v as BodyType)}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
                <SelectItem value="form-data">Form Data</SelectItem>
                <SelectItem value="raw">Raw</SelectItem>
              </SelectContent>
            </Select>

            {bodyType !== "none" && (
              <Textarea
                placeholder={
                  bodyType === "json"
                    ? '{\n  "key": "value"\n}'
                    : "Enter request body..."
                }
                value={bodyContent}
                onChange={(e) => setBodyContent(e.target.value)}
                className="min-h-[200px] font-mono text-sm"
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="auth" className="pt-4">
          <div className="flex flex-col gap-3">
            <Select
              value={authType}
              onValueChange={(v) => setAuthType(v as AuthType)}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Auth</SelectItem>
                <SelectItem value="bearer">Bearer Token</SelectItem>
                <SelectItem value="basic">Basic Auth</SelectItem>
              </SelectContent>
            </Select>

            {authType === "bearer" && (
              <Input
                placeholder="Enter bearer token"
                value={authToken}
                onChange={(e) => setAuthToken(e.target.value)}
                type="password"
              />
            )}

            {authType === "basic" && (
              <div className="flex flex-col gap-2">
                <Input
                  placeholder="Username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                />
                <Input
                  placeholder="Password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  type="password"
                />
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
