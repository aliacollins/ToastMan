"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { RequestBuilder } from "@/components/api-tester/request-builder";
import {
  ResponseViewer,
  type ApiResponse,
} from "@/components/api-tester/response-viewer";

export default function ApiTesterPage() {
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">API Tester</h1>
        <p className="text-muted-foreground">
          Build and send HTTP requests, inspect responses, and debug your APIs
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request</CardTitle>
        </CardHeader>
        <CardContent>
          <RequestBuilder
            onResponse={setResponse}
            onLoadingChange={setIsLoading}
          />
        </CardContent>
      </Card>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Response</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponseViewer response={response} isLoading={isLoading} />
        </CardContent>
      </Card>
    </div>
  );
}
