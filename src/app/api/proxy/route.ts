import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { validateURL } from "@/lib/url-validator";
import axios, { AxiosError } from "axios";

const MAX_REQUEST_BODY_SIZE = 1 * 1024 * 1024; // 1 MB
const MAX_RESPONSE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_TIMEOUT = 60; // seconds
const RATE_LIMIT_PER_MINUTE = 60;

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit: 60 requests per minute per user
    const rateCheck = checkRateLimit(
      `proxy:${session.user.id}`,
      RATE_LIMIT_PER_MINUTE,
      60_000
    );
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Try again in ${Math.ceil(rateCheck.resetMs / 1000)}s.`,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil(rateCheck.resetMs / 1000)),
            "X-RateLimit-Limit": String(RATE_LIMIT_PER_MINUTE),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    const body = await request.json();
    const { url, method, headers, body: requestBody, timeout } = body;

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    if (!method) {
      return NextResponse.json(
        { error: "Method is required" },
        { status: 400 }
      );
    }

    // Validate URL — block internal/private addresses
    const urlCheck = await validateURL(url, { resolveDNS: true });
    if (!urlCheck.valid) {
      return NextResponse.json({ error: urlCheck.error }, { status: 400 });
    }

    // Check request body size
    if (requestBody) {
      const bodySize =
        typeof requestBody === "string"
          ? requestBody.length
          : JSON.stringify(requestBody).length;
      if (bodySize > MAX_REQUEST_BODY_SIZE) {
        return NextResponse.json(
          { error: "Request body exceeds 1 MB limit" },
          { status: 400 }
        );
      }
    }

    const timeoutSec = Math.min(Math.max(timeout || 30, 1), MAX_TIMEOUT);
    const timeoutMs = timeoutSec * 1000;
    const start = Date.now();

    try {
      const response = await axios({
        url: urlCheck.url,
        method: method.toLowerCase(),
        headers: headers || {},
        data: requestBody || undefined,
        timeout: timeoutMs,
        validateStatus: () => true,
        transformResponse: [(data: string) => data],
        maxRedirects: 5,
        maxContentLength: MAX_RESPONSE_SIZE,
        maxBodyLength: MAX_RESPONSE_SIZE,
      });

      const responseTime = Date.now() - start;

      let responseBody: unknown;
      try {
        responseBody = JSON.parse(response.data);
      } catch {
        responseBody = response.data;
      }

      const responseHeaders: Record<string, string> = {};
      for (const [key, value] of Object.entries(response.headers)) {
        if (typeof value === "string") {
          responseHeaders[key] = value;
        } else if (Array.isArray(value)) {
          responseHeaders[key] = value.join(", ");
        }
      }

      return NextResponse.json(
        {
          status: response.statusText,
          statusCode: response.status,
          headers: responseHeaders,
          body: responseBody,
          responseTime,
        },
        {
          headers: {
            "X-RateLimit-Limit": String(RATE_LIMIT_PER_MINUTE),
            "X-RateLimit-Remaining": String(rateCheck.remaining),
          },
        }
      );
    } catch (error) {
      const responseTime = Date.now() - start;

      if (error instanceof AxiosError) {
        if (error.code === "ECONNABORTED") {
          return NextResponse.json({
            status: "Timeout",
            statusCode: null,
            headers: {},
            body: null,
            responseTime,
            error: `Request timed out after ${timeoutSec} seconds`,
          });
        }

        if (error.code === "ERR_BAD_RESPONSE" && error.message.includes("maxContentLength")) {
          return NextResponse.json({
            status: "Error",
            statusCode: null,
            headers: {},
            body: null,
            responseTime,
            error: "Response exceeds 5 MB size limit",
          });
        }

        if (error.code === "ENOTFOUND" || error.code === "ECONNREFUSED") {
          return NextResponse.json({
            status: "Network Error",
            statusCode: null,
            headers: {},
            body: null,
            responseTime,
            error: `Network error: ${error.message}`,
          });
        }

        return NextResponse.json({
          status: "Error",
          statusCode: null,
          headers: {},
          body: null,
          responseTime,
          error: error.message,
        });
      }

      return NextResponse.json({
        status: "Error",
        statusCode: null,
        headers: {},
        body: null,
        responseTime,
        error:
          error instanceof Error ? error.message : "An unknown error occurred",
      });
    }
  } catch (error) {
    console.error("POST /api/proxy error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
