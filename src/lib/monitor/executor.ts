import axios from "axios";

export interface CheckResult {
  status: "UP" | "DOWN";
  responseTime: number;
  statusCode: number | null;
  error: string | null;
}

export async function executeCheck(params: {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: unknown;
  timeout: number;
  expectedStatus?: number;
}): Promise<CheckResult> {
  const { url, method, headers, body, timeout, expectedStatus = 200 } = params;
  const start = Date.now();

  try {
    const response = await axios({
      url,
      method: method.toLowerCase(),
      headers: headers || {},
      data: body || undefined,
      timeout: timeout * 1000,
      validateStatus: () => true, // don't throw on any status
    });

    const responseTime = Date.now() - start;
    const isUp = response.status === expectedStatus;

    return {
      status: isUp ? "UP" : "DOWN",
      responseTime,
      statusCode: response.status,
      error: isUp ? null : `Expected status ${expectedStatus}, got ${response.status}`,
    };
  } catch (error) {
    const responseTime = Date.now() - start;
    const message =
      error instanceof Error ? error.message : "Unknown error";

    return {
      status: "DOWN",
      responseTime,
      statusCode: null,
      error: message,
    };
  }
}
