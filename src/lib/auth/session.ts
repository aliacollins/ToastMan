import { prisma } from "@/lib/db/prisma";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
}

export interface Session {
  user: SessionUser;
}

export async function getSession(): Promise<Session | null> {
  const authMode = process.env.AUTH_MODE || "jwt";

  if (authMode === "supabase") {
    return getSupabaseSession();
  }

  return getNextAuthSession();
}

async function getSupabaseSession(): Promise<Session | null> {
  const { createClient } = await import("@/lib/auth/supabase-server");
  const supabase = await createClient();
  const {
    data: { user: supabaseUser },
  } = await supabase.auth.getUser();

  if (!supabaseUser) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: supabaseUser.id },
    select: { id: true, email: true, name: true },
  });

  if (!dbUser) return null;

  return {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
    },
  };
}

async function getNextAuthSession(): Promise<Session | null> {
  const { auth } = await import("@/lib/auth/nextauth");
  const session = await auth();

  if (!session?.user?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true },
  });

  if (!dbUser) return null;

  return {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
    },
  };
}
