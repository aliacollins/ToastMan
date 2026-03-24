"use client";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export interface ApiResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: unknown;
  responseTime: number;
}

interface ResponseViewerProps {
  response: ApiResponse | null;
  isLoading: boolean;
}

function getStatusColor(status: number): string {
  if (status >= 200 && status < 300) return "bg-green-600 text-white";
  if (status >= 400 && status < 500) return "bg-yellow-600 text-white";
  if (status >= 500) return "bg-red-600 text-white";
  return "bg-gray-600 text-white";
}

function formatBody(body: unknown): string {
  if (body === null || body === undefined) return "";
  if (typeof body === "string") {
    // Try to parse and re-format as JSON
    try {
      const parsed = JSON.parse(body);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return body;
    }
  }
  return JSON.stringify(body, null, 2);
}

export function ResponseViewer({ response, isLoading }: ResponseViewerProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!response) {
    return (
      <div className="flex items-center justify-center rounded-md border border-dashed p-12">
        <p className="text-muted-foreground">
          Send a request to see the response
        </p>
      </div>
    );
  }

  const headerEntries = Object.entries(response.headers);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Badge className={getStatusColor(response.status)}>
          {response.status}
        </Badge>
        <span className="text-sm font-medium">{response.statusText}</span>
        <Badge variant="secondary">{response.responseTime}ms</Badge>
      </div>

      <Tabs defaultValue="body">
        <TabsList>
          <TabsTrigger value="body">Body</TabsTrigger>
          <TabsTrigger value="headers">
            Headers{" "}
            {headerEntries.length > 0 && (
              <span className="ml-1 text-xs text-muted-foreground">
                ({headerEntries.length})
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="body">
          <div className="max-h-[500px] overflow-auto rounded-md bg-muted p-4">
            <pre className="text-sm">
              <code>{formatBody(response.body)}</code>
            </pre>
          </div>
        </TabsContent>

        <TabsContent value="headers">
          {headerEntries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No headers</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Header</TableHead>
                  <TableHead>Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {headerEntries.map(([key, value]) => (
                  <TableRow key={key}>
                    <TableCell className="font-medium">{key}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {value}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
