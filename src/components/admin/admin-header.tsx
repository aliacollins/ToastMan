"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminHeaderProps {
  email?: string;
}

export function AdminHeader({ email }: AdminHeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // proceed with redirect regardless
    }
    router.push("/admin");
  }

  return (
    <header className="bg-zinc-900 text-white border-b border-zinc-800">
      <div className="flex items-center justify-between h-14 px-6">
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-2 font-semibold tracking-tight"
        >
          <ShieldCheck className="size-5" />
          <span>Toastman Admin</span>
        </Link>
        <div className="flex items-center gap-4">
          {email && (
            <span className="text-sm text-zinc-400">{email}</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-zinc-300 hover:text-white hover:bg-zinc-800"
          >
            <LogOut className="size-4" />
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
