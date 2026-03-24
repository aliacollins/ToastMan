import { NextRequest, NextResponse } from "next/server";
import { authMiddleware } from "@/lib/auth/middleware";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes that don't need auth
  const publicRoutes = ["/", "/login", "/signup", "/status"];
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith("/status/")
  );
  const isApiAuthRoute = pathname.startsWith("/api/auth");
  const isApiCronRoute = pathname.startsWith("/api/cron");
  const isApiHealthRoute = pathname === "/api/health" || pathname === "/api/worker/health";
  const isAdminGate = pathname === "/admin";
  const isAdminAuthApi = pathname === "/api/admin/auth";

  if (isPublicRoute || isApiAuthRoute || isApiCronRoute || isApiHealthRoute) {
    return NextResponse.next();
  }

  // Admin routes: require regular auth first (admin session checked in the routes themselves)
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    // Allow the admin gate page and auth API without admin session (they handle their own checks)
    if (isAdminGate || isAdminAuthApi) {
      return authMiddleware(request); // still need to be logged in
    }
    return authMiddleware(request);
  }

  // Protect dashboard and API routes
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/")) {
    return authMiddleware(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
