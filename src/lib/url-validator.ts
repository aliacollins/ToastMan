import { URL } from "url";
import dns from "dns/promises";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "[::1]",
  "::1",
  "metadata.google.internal",
  "169.254.169.254", // AWS/GCP metadata
]);

const BLOCKED_IP_RANGES = [
  /^127\./,               // Loopback
  /^10\./,                // Private class A
  /^172\.(1[6-9]|2\d|3[01])\./, // Private class B
  /^192\.168\./,          // Private class C
  /^0\./,                 // Current network
  /^169\.254\./,          // Link-local
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, // Carrier-grade NAT
  /^198\.1[89]\./,        // Benchmarking
  /^(fc|fd)/i,            // IPv6 ULA
  /^fe80/i,               // IPv6 link-local
];

function isBlockedIP(ip: string): boolean {
  return BLOCKED_IP_RANGES.some((pattern) => pattern.test(ip));
}

export interface URLValidationResult {
  valid: boolean;
  error?: string;
  url?: string; // Normalized URL
}

/**
 * Validate a URL for monitor/proxy use.
 * Blocks internal IPs, reserved ranges, and non-HTTP protocols.
 */
export async function validateURL(
  input: string,
  options: { resolveDNS?: boolean } = {}
): Promise<URLValidationResult> {
  // Normalize: add https:// if no protocol
  let urlStr = input.trim();
  if (!urlStr.match(/^https?:\/\//i)) {
    urlStr = `https://${urlStr}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  // Only allow http and https
  if (!["http:", "https:"].includes(parsed.protocol)) {
    return { valid: false, error: "Only HTTP and HTTPS URLs are allowed" };
  }

  // Check blocked hostnames
  const hostname = parsed.hostname.replace(/^\[|\]$/g, ""); // Strip IPv6 brackets
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { valid: false, error: "Internal/reserved addresses are not allowed" };
  }

  // Check if hostname is a blocked IP
  if (isBlockedIP(hostname)) {
    return { valid: false, error: "Internal/private IP addresses are not allowed" };
  }

  // Optional DNS resolution check to catch domains pointing to internal IPs
  if (options.resolveDNS) {
    try {
      const addresses = await dns.resolve4(hostname).catch(() => []);
      const addresses6 = await dns.resolve6(hostname).catch(() => []);
      const allIPs = [...addresses, ...addresses6];

      for (const ip of allIPs) {
        if (isBlockedIP(ip) || BLOCKED_HOSTNAMES.has(ip)) {
          return {
            valid: false,
            error: "Domain resolves to an internal/private IP address",
          };
        }
      }
    } catch {
      // DNS resolution failed — allow it (might be a valid external domain)
    }
  }

  return { valid: true, url: urlStr };
}

/**
 * Quick synchronous check (no DNS resolution).
 * Use for form validation. Full check with DNS is for actual requests.
 */
export function validateURLSync(input: string): URLValidationResult {
  let urlStr = input.trim();
  if (!urlStr.match(/^https?:\/\//i)) {
    urlStr = `https://${urlStr}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return { valid: false, error: "Only HTTP and HTTPS URLs are allowed" };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTNAMES.has(hostname) || isBlockedIP(hostname)) {
    return { valid: false, error: "Internal/reserved addresses are not allowed" };
  }

  return { valid: true, url: urlStr };
}
